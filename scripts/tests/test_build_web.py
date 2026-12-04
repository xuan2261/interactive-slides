#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Unit tests for scripts/build_web.py (pure Python 3 stdlib — zero third-party deps).

Covers:
  - Strict stdlib-only import audit via AST
  - Synthetic .pptx with <a:blipFill> PNG + 2-frame animated GIF89a
  - Raw media basename (image1.png) AND slide-indexed alias (slide-01-img-01.png, slide-02-img-01.gif)
  - Quote-aware <img src> replacement preserving data-src and alt="A > B"
  - </style> escape in @@THEME_OVERRIDE@@ & HTML escape in @@TITLE@@
  - KaTeX $$ preservation (single-pass injection)
  - Order-independent & fenced markers; missing @@SLIDES@@ exits 1
  - ZIP-bomb entry limit (>5000) & uncompressed size limit (>200 MB) rejected
  - --images-dir + Path.is_relative_to() traversal/symlink blocking + loud unresolved warning
  - Auto-discovery of ../assets/TEMPLATE-offline.html and --pptx auto
"""

from __future__ import annotations

import ast
import base64
import json
import os
import shutil
import struct
import subprocess
import sys
import tempfile
import unittest
import zipfile
import zlib
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPT_PATH = REPO_ROOT / "scripts" / "build_web.py"

MINIMAL_TEMPLATE = """<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <title>{{TITLE}}</title>
  <style id="theme-override">{{THEME_OVERRIDE}}</style>
</head>
<body>
  <div class="reveal"><div class="slides">
{{SLIDES}}
  </div></div>
</body>
</html>
"""


def _make_png_bytes(rgba: tuple[int, int, int, int] = (0, 184, 212, 255)) -> bytes:
    """Create a valid minimal 1x1 RGBA PNG using Python stdlib only."""
    def _chunk(ctype: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(ctype + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + ctype + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", 1, 1, 8, 6, 0, 0, 0)
    raw_scanline = b"\x00" + bytes(rgba)
    idat = zlib.compress(raw_scanline)
    return (
        b"\x89PNG\r\n\x1a\n"
        + _chunk(b"IHDR", ihdr)
        + _chunk(b"IDAT", idat)
        + _chunk(b"IEND", b"")
    )


def _make_animated_gif_bytes() -> bytes:
    """Create a valid minimal 2-frame 1x1 animated GIF89a with NETSCAPE2.0 loop block using stdlib only."""
    return (
        b"GIF89a"
        # Logical Screen Descriptor: 1x1, GCT flag=1, 2 colors (size=0 -> 2 entries)
        b"\x01\x00\x01\x00\x80\x00\x00"
        # Global Color Table: color 0 = red, color 1 = green
        b"\xff\x00\x00\x00\xff\x00"
        # NETSCAPE2.0 Application Extension (infinite loop)
        b"\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00"
        # Frame 1: Graphic Control Extension (delay 15 = 150ms) + Image Descriptor + LZW data (index 0)
        b"\x21\xf9\x04\x04\x0f\x00\x00\x00"
        b"\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00"
        b"\x02\x02\x44\x01\x00"
        # Frame 2: Graphic Control Extension (delay 15 = 150ms) + Image Descriptor + LZW data (index 1)
        b"\x21\xf9\x04\x04\x0f\x00\x00\x00"
        b"\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00"
        b"\x02\x02\x4c\x01\x00"
        # Trailer
        b"\x3b"
    )


def _create_synthetic_pptx(dest: Path, png_bytes: bytes, gif_bytes: bytes) -> None:
    """Create a valid synthetic 2-slide .pptx using pure zipfile:
    - Slide 1: AutoShape <a:blipFill><a:blip r:embed="rId1"/></a:blipFill> -> ppt/media/image1.png
    - Slide 2: Picture <p:pic><p:blipFill><a:blip r:embed="rId2"/></p:blipFill></p:pic> -> ppt/media/image2.gif
    """
    content_types = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Default Extension="png" ContentType="image/png"/>'
        '<Default Extension="gif" ContentType="image/gif"/>'
        "</Types>"
    )
    presentation_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
        ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        '<p:sldIdLst>'
        '<p:sldId id="256" r:id="rId1"/>'
        '<p:sldId id="257" r:id="rId2"/>'
        "</p:sldIdLst>"
        "</p:presentation>"
    )
    presentation_rels = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>'
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide2.xml"/>'
        "</Relationships>"
    )
    slide1_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
        ' xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"'
        ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        "<p:cSld><p:spTree>"
        "<p:sp><p:spPr>"
        '<a:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></a:blipFill>'
        "</p:spPr></p:sp>"
        "</p:spTree></p:cSld></p:sld>"
    )
    slide1_rels = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/>'
        "</Relationships>"
    )
    slide2_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
        ' xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"'
        ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        "<p:cSld><p:spTree>"
        "<p:pic><p:blipFill>"
        '<a:blip r:embed="rId2"/>'
        "</p:blipFill></p:pic>"
        "</p:spTree></p:cSld></p:sld>"
    )
    slide2_rels = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image2.gif"/>'
        "</Relationships>"
    )

    with zipfile.ZipFile(dest, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("ppt/presentation.xml", presentation_xml)
        zf.writestr("ppt/_rels/presentation.xml.rels", presentation_rels)
        zf.writestr("ppt/slides/slide1.xml", slide1_xml)
        zf.writestr("ppt/slides/_rels/slide1.xml.rels", slide1_rels)
        zf.writestr("ppt/slides/slide2.xml", slide2_xml)
        zf.writestr("ppt/slides/_rels/slide2.xml.rels", slide2_rels)
        zf.writestr("ppt/media/image1.png", png_bytes)
        zf.writestr("ppt/media/image2.gif", gif_bytes)


class TestBuildWeb(unittest.TestCase):
    def _run_cli(self, *args: str, cwd: Path | None = None) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [sys.executable, str(SCRIPT_PATH), *args],
            capture_output=True,
            text=True,
            encoding="utf-8",
            cwd=str(cwd) if cwd else None,
            check=False,
        )

    def test_zero_third_party_imports_stdlib_only(self) -> None:
        source = SCRIPT_PATH.read_text(encoding="utf-8")
        tree = ast.parse(source, filename=str(SCRIPT_PATH))
        stdlib = set(sys.stdlib_module_names)
        imported: set[str] = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    imported.add(alias.name.split(".")[0])
            elif isinstance(node, ast.ImportFrom):
                if node.level == 0 and node.module:
                    imported.add(node.module.split(".")[0])

        non_stdlib = sorted(m for m in imported if m not in stdlib)
        self.assertEqual(
            non_stdlib,
            [],
            f"build_web.py must ONLY import Python stdlib modules; found non-stdlib: {non_stdlib}",
        )
        self.assertNotIn("pptx", imported)
        self.assertNotIn("PIL", imported)

    def test_pptx_blipfill_aliases_animated_gif_escapes_and_katex(self) -> None:
        png_bytes = _make_png_bytes((20, 140, 230, 255))
        gif_bytes = _make_animated_gif_bytes()
        expected_png_uri = "data:image/png;base64," + base64.b64encode(png_bytes).decode("ascii")
        expected_gif_uri = "data:image/gif;base64," + base64.b64encode(gif_bytes).decode("ascii")

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            pptx_path = root / "lesson.pptx"
            _create_synthetic_pptx(pptx_path, png_bytes, gif_bytes)

            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")

            content_path = root / "content.md"
            content_path.write_text(
                "@@TITLE@@\n"
                'Bài 2.1: Cổng Logic <A & "B">\n'
                "@@THEME_OVERRIDE@@\n"
                ":root { --accent: #00b8d4; }\n"
                "</STYLE><script>alert(1)</script>\n"
                "@@SLIDES@@\n"
                "<section>\n"
                "  <h1>Cổng NAND &amp; Định lý De Morgan</h1>\n"
                '  <img class="diagram-img" src="image1.png" data-src="keep-data-src.png" alt="A > B">\n'
                '  <img class="diagram-img" src="slide-01-img-01.png" alt="Alias slide 1">\n'
                "  <p>$$Y = \\overline{A \\cdot B} = \\bar{A} + \\bar{B}$$</p>\n"
                "  <p>\\(25_{10} = 11001_2\\)</p>\n"
                "  <aside class=\"notes\">Lời giảng slide 1.</aside>\n"
                "</section>\n"
                "<section>\n"
                "  <h2>Mô phỏng Proteus GIF động</h2>\n"
                '  <img class="diagram-img" src="slide-02-img-01.gif" alt="GIF 2 khung hình">\n'
                "  <div data-widget=\"quiz\" data-config='{\"type\":\"mcq\",\"question\":\"NAND(1,1)=?\",\"options\":[\"0\",\"1\"],\"correct\":0,\"explanation\":\"0\"}'></div>\n"
                "  <aside class=\"notes\">Lời giảng slide 2.</aside>\n"
                "</section>\n",
                encoding="utf-8",
            )
            out_path = root / "deck-offline.html"

            proc = self._run_cli(
                "--content",
                str(content_path),
                "--template",
                str(tpl_path),
                "--pptx",
                str(pptx_path),
                "--out",
                str(out_path),
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            summary = json.loads(proc.stdout)
            self.assertTrue(summary["ok"], msg=summary)
            self.assertEqual(summary["slides"], 2)
            self.assertEqual(summary["quizzes"], 1)
            self.assertEqual(summary["inlined_images"], 3)
            self.assertEqual(summary["unresolved_images"], [])
            self.assertEqual(summary["leftover_markers"], [])
            self.assertEqual(summary["external_urls"], [])

            out_html = out_path.read_text(encoding="utf-8")
            # Escaped TITLE and THEME_OVERRIDE
            self.assertIn("<title>Bài 2.1: Cổng Logic &lt;A &amp; &quot;B&quot;&gt;</title>", out_html)
            self.assertNotIn("</STYLE><script>", out_html)
            self.assertIn("<\\/style><script>", out_html)

            # Both raw basename (image1.png) and slide-indexed alias (slide-01-img-01.png) inlined
            self.assertEqual(out_html.count(expected_png_uri), 2)
            # data-src preserved untouched
            self.assertIn('data-src="keep-data-src.png"', out_html)
            self.assertIn('alt="A > B"', out_html)

            # Animated GIF preserved byte-for-byte as data:image/gif;base64,...
            self.assertIn(f'src="{expected_gif_uri}"', out_html)
            decoded_gif = base64.b64decode(expected_gif_uri.split(",", 1)[1])
            self.assertEqual(decoded_gif, gif_bytes)
            self.assertTrue(decoded_gif.startswith(b"GIF89a"))
            self.assertIn(b"NETSCAPE2.0", decoded_gif)
            self.assertEqual(decoded_gif.count(b"\x21\xf9\x04"), 2)

            # KaTeX $$ and backslashes preserved verbatim
            self.assertIn("$$Y = \\overline{A \\cdot B} = \\bar{A} + \\bar{B}$$", out_html)
            self.assertIn("\\(25_{10} = 11001_2\\)", out_html)

            # Zero leftover placeholders
            self.assertNotIn("{{TITLE}}", out_html)
            self.assertNotIn("{{THEME_OVERRIDE}}", out_html)
            self.assertNotIn("{{SLIDES}}", out_html)

    def test_missing_slides_marker_exits_1_and_order_independent_works(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")

            # Missing @@SLIDES@@ -> exit 1
            bad_content = root / "bad.md"
            bad_content.write_text("@@TITLE@@\nNo slides here\n", encoding="utf-8")
            out_bad = root / "bad.html"
            proc_bad = self._run_cli(
                "--content", str(bad_content), "--template", str(tpl_path), "--out", str(out_bad)
            )
            self.assertEqual(proc_bad.returncode, 1)
            self.assertIn("@@SLIDES@@", proc_bad.stderr)
            self.assertFalse(out_bad.exists())

            # Order-independent + fenced markdown wrapper succeeds
            fenced = root / "fenced.md"
            fenced.write_text(
                "```html\n"
                "@@SLIDES@@\n"
                "<section><h1>Reversed Order</h1><aside class=\"notes\">Note</aside></section>\n"
                "@@TITLE@@\n"
                "Custom Reversed Title\n"
                "```\n",
                encoding="utf-8",
            )
            out_ok = root / "ok.html"
            proc_ok = self._run_cli(
                "--content", str(fenced), "--template", str(tpl_path), "--out", str(out_ok)
            )
            self.assertEqual(proc_ok.returncode, 0, msg=proc_ok.stderr)
            self.assertIn("<title>Custom Reversed Title</title>", out_ok.read_text(encoding="utf-8"))

    def test_zip_bomb_entry_limit_and_uncompressed_limit_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")
            content_path = root / "content.md"
            content_path.write_text("@@SLIDES@@\n<section><h1>Test</h1></section>\n", encoding="utf-8")

            # 1. Entry count > 5000 rejected
            bomb_entries = root / "bomb-entries.pptx"
            with zipfile.ZipFile(bomb_entries, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                for i in range(5005):
                    zf.writestr(f"e{i}.txt", "")
            proc1 = self._run_cli(
                "--content",
                str(content_path),
                "--template",
                str(tpl_path),
                "--pptx",
                str(bomb_entries),
                "--out",
                str(root / "out1.html"),
            )
            self.assertEqual(proc1.returncode, 1)
            self.assertIn("safety limit", proc1.stderr.lower())

            # 2. Uncompressed size > 200 MB rejected (highly compressible zeros)
            bomb_size = root / "bomb-size.pptx"
            zero_chunk = b"\x00" * (21 * 1024 * 1024)  # 21 MB x 10 = 210 MB uncompressed
            with zipfile.ZipFile(bomb_size, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                for i in range(10):
                    zf.writestr(f"ppt/media/pad{i}.bin", zero_chunk)
            proc2 = self._run_cli(
                "--content",
                str(content_path),
                "--template",
                str(tpl_path),
                "--pptx",
                str(bomb_size),
                "--out",
                str(root / "out2.html"),
            )
            self.assertEqual(proc2.returncode, 1)
            self.assertIn("safety limit", proc2.stderr.lower())

    def test_images_dir_traversal_guard_and_unresolved_warning(self) -> None:
        png_ok = _make_png_bytes((0, 200, 100, 255))
        png_secret = _make_png_bytes((255, 0, 0, 255))

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            # Secret file OUTSIDE images_dir
            secret_file = root / "secret.png"
            secret_file.write_bytes(png_secret)

            img_dir = root / "images"
            img_dir.mkdir()
            (img_dir / "diagram.png").write_bytes(png_ok)

            # Create symlink escaping img_dir if supported on OS
            symlink_created = False
            try:
                (img_dir / "escape-link.png").symlink_to(secret_file)
                symlink_created = True
            except OSError:
                pass

            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")

            content_path = root / "content.md"
            extra_symlink_tag = (
                '<img src="escape-link.png" alt="symlink escape">\n' if symlink_created else ""
            )
            content_path.write_text(
                "@@TITLE@@\nSecurity Test\n@@SLIDES@@\n"
                "<section>\n"
                '  <img src="diagram.png" alt="Valid diagram">\n'
                '  <img src="../secret.png" alt="Traversal attempt">\n'
                f"  {extra_symlink_tag}"
                '  <img src="missing-file.png" alt="Missing">\n'
                "</section>\n",
                encoding="utf-8",
            )
            out_path = root / "out.html"
            proc = self._run_cli(
                "--content",
                str(content_path),
                "--template",
                str(tpl_path),
                "--images-dir",
                str(img_dir),
                "--out",
                str(out_path),
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            summary = json.loads(proc.stdout)
            self.assertEqual(summary["inlined_images"], 1)
            self.assertIn("../secret.png", summary["blocked_images"])
            self.assertIn("missing-file.png", summary["unresolved_images"])
            if symlink_created:
                self.assertIn("escape-link.png", summary["unresolved_images"])
            self.assertIn("WARNING", proc.stderr)
            out_html = out_path.read_text(encoding="utf-8")
            self.assertNotIn(base64.b64encode(png_secret).decode("ascii"), out_html)
            self.assertIn(base64.b64encode(png_ok).decode("ascii"), out_html)

    def test_auto_discover_template_and_pptx_auto(self) -> None:
        png_bytes = _make_png_bytes((100, 50, 200, 255))
        gif_bytes = _make_animated_gif_bytes()

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "scripts").mkdir()
            (root / "assets").mkdir()
            copied_script = root / "scripts" / "build_web.py"
            shutil.copy2(SCRIPT_PATH, copied_script)
            (root / "assets" / "TEMPLATE-offline.html").write_text(MINIMAL_TEMPLATE, encoding="utf-8")

            work_dir = root / "work"
            work_dir.mkdir()
            _create_synthetic_pptx(work_dir / "lecture.pptx", png_bytes, gif_bytes)
            content_path = work_dir / "content.md"
            content_path.write_text(
                "@@TITLE@@\nAuto Discover\n@@SLIDES@@\n"
                '<section><img src="image1.png" alt="Auto"></section>\n',
                encoding="utf-8",
            )
            out_path = work_dir / "deck.html"

            proc = subprocess.run(
                [
                    sys.executable,
                    str(copied_script),
                    "--content",
                    str(content_path),
                    "--pptx",
                    "auto",
                    "--out",
                    str(out_path),
                ],
                capture_output=True,
                text=True,
                encoding="utf-8",
                cwd=str(work_dir),
                check=False,
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            summary = json.loads(proc.stdout)
            self.assertTrue(summary["ok"])
            self.assertEqual(summary["inlined_images"], 1)
            self.assertEqual(summary["unresolved_images"], [])

    def test_self_check_detects_external_urls_and_builds_with_real_template(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")
            bad_ext = root / "ext.md"
            bad_ext.write_text(
                "@@TITLE@@\nExternal URL Test\n@@SLIDES@@\n"
                '<section><img src="https://example.com/pic.png" alt="ext">'
                '<script src="https://cdn.example.com/x.js"></script></section>\n',
                encoding="utf-8",
            )
            proc = self._run_cli(
                "--content",
                str(bad_ext),
                "--template",
                str(tpl_path),
                "--out",
                str(root / "ext.html"),
                "--strict",
            )
            self.assertEqual(proc.returncode, 1)
            summary = json.loads(proc.stdout)
            self.assertFalse(summary["ok"])
            self.assertEqual(len(summary["external_urls"]), 2)
            self.assertIn("WARNING", proc.stderr)

            # End-to-end build with real bundled TEMPLATE-offline.html if exported
            real_tpl = (
                REPO_ROOT
                / "exports"
                / "gemini-skill"
                / "interactive-slides"
                / "assets"
                / "TEMPLATE-offline.html"
            )
            if real_tpl.is_file():
                good_md = root / "good.md"
                good_md.write_text(
                    "@@TITLE@@\nReal Template Smoke\n@@SLIDES@@\n"
                    '<section class="slide-center"><h1>Demo</h1>'
                    "<p>$$A + \\overline{A} = 1$$</p>"
                    '<aside class="notes">Note</aside></section>\n',
                    encoding="utf-8",
                )
                real_out = root / "real-deck.html"
                proc_real = self._run_cli(
                    "--content",
                    str(good_md),
                    "--template",
                    str(real_tpl),
                    "--out",
                    str(real_out),
                    "--strict",
                )
                self.assertEqual(proc_real.returncode, 0, msg=proc_real.stderr)
                real_summary = json.loads(proc_real.stdout)
                self.assertTrue(real_summary["ok"])
                self.assertEqual(real_summary["leftover_markers"], [])
                self.assertEqual(real_summary["external_urls"], [])
                self.assertGreater(real_summary["out_size_bytes"], 500_000)


if __name__ == "__main__":
    unittest.main()
