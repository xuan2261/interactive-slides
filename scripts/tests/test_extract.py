#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Unit tests for scripts/extract_source.py against real PPTX decks and Markdown."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPT_PATH = REPO_ROOT / "scripts" / "extract_source.py"
SAMPLE_DIR = Path("/home/antigravity/Skill_Slide/CDSo_Slides")
BAI_2_5 = SAMPLE_DIR / "Bai_2_5.pptx"
BAI_2_1 = SAMPLE_DIR / "Bai_2_1.pptx"


class TestExtractSource(unittest.TestCase):
    def _run_cli(self, *args: str) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [sys.executable, str(SCRIPT_PATH), *args],
            capture_output=True,
            text=True,
            check=False,
        )

    @unittest.skipUnless(BAI_2_5.exists(), "Sample Bai_2_5.pptx not present")
    def test_extract_bai_2_5_pptx(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "out_2_5"
            proc = self._run_cli("--input", str(BAI_2_5), "--out-dir", str(out_dir), "--max-width", "1200")
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)

            outline_path = out_dir / "outline.json"
            self.assertTrue(outline_path.exists(), "outline.json should be written")
            data = json.loads(outline_path.read_text(encoding="utf-8"))

            self.assertEqual(data["source_type"], "pptx")
            self.assertGreater(data["slide_count"], 20)
            self.assertEqual(data["slide_count"], len(data["slides"]))
            self.assertGreater(data["image_count"], 0)
            self.assertGreater(data["browser_compatible_image_count"], 0)
            self.assertGreater(data["table_count"], 0)

            # Confirm recursive GROUP shape image extraction succeeded (Bai_2_5 has images in groups)
            all_images = [im for s in data["slides"] for im in s["images"]]
            self.assertTrue(any(im.get("in_group") for im in all_images), "Should extract images inside GROUP shapes")

            # Confirm speaker notes & tables structure
            has_notes = any(bool(s.get("notes")) for s in data["slides"])
            self.assertTrue(has_notes, "Bai_2_5.pptx should have speaker notes extracted")

            all_tables = [t for s in data["slides"] for t in s["tables"]]
            self.assertGreater(len(all_tables), 0)
            self.assertIsInstance(all_tables[0]["rows"], list)
            self.assertIsInstance(all_tables[0]["rows"][0], list)

            # Verify every saved image exists on disk and obeys max_width
            for im in all_images:
                img_file = out_dir / im["rel_path"]
                self.assertTrue(img_file.exists(), f"Missing extracted image: {img_file}")
                if im.get("browser_compatible") and im.get("width"):
                    self.assertLessEqual(im["width"], 1200)
                    with Image.open(img_file) as pil_im:
                        self.assertEqual(pil_im.size, (im["width"], im["height"]))

    @unittest.skipUnless(BAI_2_1.exists(), "Sample Bai_2_1.pptx not present")
    def test_extract_bai_2_1_pptx(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "out_2_1"
            proc = self._run_cli("--input", str(BAI_2_1), "--out-dir", str(out_dir))
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)

            data = json.loads((out_dir / "outline.json").read_text(encoding="utf-8"))
            self.assertGreater(data["slide_count"], 20)
            self.assertGreater(data["image_count"], 0)
            self.assertGreater(data["table_count"], 0)

            all_images = [im for s in data["slides"] for im in s["images"]]
            self.assertTrue(any(im.get("in_group") for im in all_images), "Should extract images inside GROUP shapes")
            for im in all_images:
                self.assertTrue((out_dir / im["rel_path"]).exists())

    def test_extract_markdown_hr_and_tables(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            md_file = Path(tmp) / "lecture.md"
            md_file.write_text(
                "# Bài 1: Hệ đếm\n\n"
                "- Hệ nhị phân\n"
                "  - Cơ số 2\n"
                "<!-- note: Nhấn mạnh trọng số vị trí -->\n\n"
                "---\n\n"
                "## Bảng chuyển đổi\n\n"
                "| Dec | Bin |\n"
                "|---|---|\n"
                "| 0 | 0000 |\n"
                "| 5 | 0101 |\n",
                encoding="utf-8",
            )
            out_dir = Path(tmp) / "md_out"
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

    def test_extract_missing_input_fails_cleanly(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            proc = self._run_cli("--input", str(Path(tmp) / "does-not-exist.pptx"), "--out-dir", str(Path(tmp) / "out"))
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("ERROR", proc.stderr)


if __name__ == "__main__":
    unittest.main()
