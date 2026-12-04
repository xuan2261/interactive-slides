#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Unit tests for scripts/extract_source.py (synthetic PPTX/blipFill/GIF/ZIP-bomb + Markdown + optional real PPTX)."""

from __future__ import annotations

import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Inches

REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPT_PATH = REPO_ROOT / "scripts" / "extract_source.py"
SAMPLE_DIR_ENV = os.environ.get("INTERACTIVE_SLIDES_SAMPLE_DIR", "").strip()
SAMPLE_DIR = Path(SAMPLE_DIR_ENV) if SAMPLE_DIR_ENV else None


def _make_png_bytes(color: tuple[int, int, int, int] = (0, 184, 212, 255), size: tuple[int, int] = (64, 48)) -> bytes:
    buf = io.BytesIO()
    Image.new("RGBA", size, color).save(buf, format="PNG")
    return buf.getvalue()


def _make_animated_gif_bytes() -> bytes:
    f1 = Image.new("RGB", (32, 32), (255, 0, 0))
    f2 = Image.new("RGB", (32, 32), (0, 255, 0))
    buf = io.BytesIO()
    f1.save(buf, format="GIF", save_all=True, append_images=[f2], duration=150, loop=0)
    return buf.getvalue()


def _create_synthetic_pptx(dest: Path) -> None:
    """Create a synthetic 3-slide PPTX with picture + table + notes, <a:blipFill> AutoShape, and 2-frame animated GIF."""
    prs = Presentation()
    blank_layout = prs.slide_layouts[6]

    # Slide 1: Title textbox + regular PNG picture + 2x2 table + speaker notes
    s1 = prs.slides.add_slide(blank_layout)
    tb = s1.shapes.add_textbox(Inches(0.5), Inches(0.3), Inches(8), Inches(0.8))
    tb.text_frame.text = "Bài 1: Synthetic PPTX"
    s1.shapes.add_picture(io.BytesIO(_make_png_bytes((20, 100, 220, 255), (80, 60))), Inches(0.5), Inches(1.5))
    tbl = s1.shapes.add_table(2, 2, Inches(3.0), Inches(1.5), Inches(4.0), Inches(1.5)).table
    tbl.cell(0, 0).text = "A"
    tbl.cell(0, 1).text = "Y"
    tbl.cell(1, 0).text = "1"
    tbl.cell(1, 1).text = "0"
    s1.notes_slide.notes_text_frame.text = "Ghi chú giảng viên slide 1"

    # Slide 2: AutoShape with <a:blipFill><a:blip r:embed="..."/></a:blipFill> inside <p:spPr> + text
    s2 = prs.slides.add_slide(blank_layout)
    rect = s2.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(1.0), Inches(1.0), Inches(4.0), Inches(2.5))
    rect.text_frame.text = "Hình trong AutoShape blipFill"
    _img_part, rid = s2.part.get_or_add_image_part(io.BytesIO(_make_png_bytes((230, 65, 115, 255), (120, 90))))
    sp_pr = rect._element.spPr
    # Remove any default solidFill before attaching blipFill
    for child in list(sp_pr):
        if child.tag.endswith("Fill"):
            sp_pr.remove(child)
    blip_fill = OxmlElement("a:blipFill")
    blip = OxmlElement("a:blip")
    blip.set(qn("r:embed"), rid)
    blip_fill.append(blip)
    stretch = OxmlElement("a:stretch")
    stretch.append(OxmlElement("a:fillRect"))
    blip_fill.append(stretch)
    sp_pr.append(blip_fill)

    # Slide 3: 2-frame animated GIF picture
    s3 = prs.slides.add_slide(blank_layout)
    tb3 = s3.shapes.add_textbox(Inches(0.5), Inches(0.3), Inches(8), Inches(0.8))
    tb3.text_frame.text = "Slide GIF động"
    s3.shapes.add_picture(io.BytesIO(_make_animated_gif_bytes()), Inches(1.0), Inches(1.5))

    prs.save(str(dest))


class TestExtractSource(unittest.TestCase):
    def _run_cli(self, *args: str) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [sys.executable, str(SCRIPT_PATH), *args],
            capture_output=True,
            text=True,
            check=False,
        )

    def test_synthetic_pptx_blipfill_and_animated_gif(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            pptx_path = Path(tmp) / "synthetic.pptx"
            out_dir = Path(tmp) / "out"
            _create_synthetic_pptx(pptx_path)

            proc = self._run_cli("--input", str(pptx_path), "--out-dir", str(out_dir))
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)

            data = json.loads((out_dir / "outline.json").read_text(encoding="utf-8"))
            self.assertEqual(data["source_type"], "pptx")
            self.assertEqual(data["slide_count"], 3)
            self.assertEqual(data["image_count"], 3)
            self.assertEqual(data["browser_compatible_image_count"], 3)
            self.assertEqual(data["table_count"], 1)

            # Slide 1: picture + table + notes
            s1 = data["slides"][0]
            self.assertEqual(s1["title"], "Bài 1: Synthetic PPTX")
            self.assertEqual(s1["notes"], "Ghi chú giảng viên slide 1")
            self.assertEqual(len(s1["images"]), 1)
            self.assertTrue((out_dir / s1["images"][0]["rel_path"]).exists())

            # Slide 2: <a:blipFill> on AutoShape recovered AND text preserved
            s2 = data["slides"][1]
            self.assertEqual(len(s2["images"]), 1, "Must extract <a:blipFill> image from AutoShape")
            self.assertEqual(s2["images"][0].get("extraction_source"), "blipFill")
            self.assertEqual(s2["images"][0]["width"], 120)
            self.assertEqual(s2["images"][0]["height"], 90)
            self.assertTrue((out_dir / s2["images"][0]["rel_path"]).exists())
            self.assertIn("blipFill", s2["title"])

            # Slide 3: 2-frame animated GIF preserved as .gif without freezing to PNG
            s3 = data["slides"][2]
            self.assertEqual(len(s3["images"]), 1)
            gif_meta = s3["images"][0]
            self.assertTrue(gif_meta["filename"].endswith(".gif"), f"Expected .gif, got {gif_meta['filename']}")
            self.assertTrue(gif_meta.get("animated"), "Animated GIF must be flagged animated=True")
            self.assertEqual(gif_meta.get("frames"), 2)
            gif_file = out_dir / gif_meta["rel_path"]
            self.assertTrue(gif_file.exists())
            with Image.open(gif_file) as pil_gif:
                self.assertTrue(getattr(pil_gif, "is_animated", False))
                self.assertEqual(getattr(pil_gif, "n_frames", 1), 2)

    def test_pptx_zip_bomb_entry_limit_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bomb_pptx = Path(tmp) / "bomb.pptx"
            with zipfile.ZipFile(str(bomb_pptx), "w", compression=zipfile.ZIP_DEFLATED) as zf:
                for i in range(5005):
                    zf.writestr(f"e{i}.txt", "")

            out_dir = Path(tmp) / "out_bomb"
            proc = self._run_cli("--input", str(bomb_pptx), "--out-dir", str(out_dir))
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("safety limit", proc.stderr.lower())

    def test_extract_markdown_windows_paths_traversal_block_and_missing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            # Secret file outside markdown subdirectory
            outside_img = root / "outside-secret.png"
            outside_img.write_bytes(_make_png_bytes((255, 0, 0, 255), (16, 16)))

            md_dir = root / "lesson"
            (md_dir / "images").mkdir(parents=True)
            (md_dir / "images" / "fig1.png").write_bytes(_make_png_bytes((0, 200, 100, 255), (40, 30)))

            md_file = md_dir / "lecture.md"
            md_file.write_text(
                "# Bài 1: Hệ đếm\n\n"
                "- Hệ nhị phân\n"
                "  - Cơ số 2\n"
                '![Hình hợp lệ Windows](images\\fig1.png "Chú thích")\n'
                "![Cố gắng vượt thư mục](../outside-secret.png)\n"
                "![Ảnh thiếu](images/missing.png)\n"
                "<!-- note: Nhấn mạnh trọng số vị trí -->\n\n"
                "---\n\n"
                "## Bảng chuyển đổi\n\n"
                "| Dec | Bin |\n"
                "|---|---|\n"
                "| 0 | 0000 |\n"
                "| 5 | 0101 |\n",
                encoding="utf-8",
            )
            out_dir = root / "md_out"
            proc = self._run_cli("--input", str(md_file), "--out-dir", str(out_dir))
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)

            data = json.loads((out_dir / "outline.json").read_text(encoding="utf-8"))
            self.assertEqual(data["source_type"], "md")
            self.assertEqual(data["slide_count"], 2)
            self.assertEqual(data["table_count"], 1)
            self.assertEqual(data["slides"][0]["title"], "Bài 1: Hệ đếm")
            self.assertEqual(data["slides"][0]["notes"], "Nhấn mạnh trọng số vị trí")
            bullets = data["slides"][0]["text_blocks"][0]["bullets"]
            self.assertEqual(bullets[1]["level"], 1)
            self.assertEqual(data["slides"][1]["tables"][0]["rows"][2], ["5", "0101"])

            imgs = data["slides"][0]["images"]
            self.assertEqual(len(imgs), 3)
            # 1. Valid Windows-backslash path extracted cleanly
            self.assertTrue(imgs[0]["browser_compatible"])
            self.assertTrue((out_dir / imgs[0]["rel_path"]).exists())
            # 2. Traversal blocked & NOT copied
            self.assertFalse(imgs[1]["browser_compatible"])
            self.assertTrue(imgs[1].get("blocked"))
            self.assertIn("traversal", imgs[1].get("warning", "").lower())
            # 3. Missing file flagged browser_compatible=False
            self.assertFalse(imgs[2]["browser_compatible"])
            # Only 1 file should be copied into out_dir/images/
            saved_files = list((out_dir / "images").glob("*"))
            self.assertEqual(len(saved_files), 1)
            self.assertEqual(data["browser_compatible_image_count"], 1)

    def test_extract_missing_input_fails_cleanly(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            proc = self._run_cli("--input", str(Path(tmp) / "does-not-exist.pptx"), "--out-dir", str(Path(tmp) / "out"))
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("ERROR", proc.stderr)

    @unittest.skipUnless(
        SAMPLE_DIR is not None and (SAMPLE_DIR / "Bai_2_1.pptx").exists(),
        "Set INTERACTIVE_SLIDES_SAMPLE_DIR to run optional real PPTX verification",
    )
    def test_optional_real_pptx_env_gated(self) -> None:
        assert SAMPLE_DIR is not None
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "out_2_1"
            proc = self._run_cli("--input", str(SAMPLE_DIR / "Bai_2_1.pptx"), "--out-dir", str(out_dir))
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            data = json.loads((out_dir / "outline.json").read_text(encoding="utf-8"))
            self.assertGreater(data["slide_count"], 20)
            # S02 uses <a:blipFill> on AutoShape — must be recovered!
            self.assertGreaterEqual(len(data["slides"][1]["images"]), 1)


if __name__ == "__main__":
    unittest.main()
