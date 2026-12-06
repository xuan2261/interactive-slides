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
import importlib.util
import json
import os
import shutil
import struct
import subprocess
import sys
import tempfile
import unicodedata
import unittest
import zipfile
import zlib
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPT_PATH = REPO_ROOT / "scripts" / "build_web.py"


def _load_build_web_module():
    spec = importlib.util.spec_from_file_location("build_web_mod", SCRIPT_PATH)
    assert spec is not None and spec.loader is not None
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


BUILD_WEB = _load_build_web_module()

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

    def test_bounded_xml_reads_reject_forged_header_and_oversized_xml_bombs(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")
            content_path = root / "content.md"
            content_path.write_text("@@SLIDES@@\n<section><h1>XML Bomb Test</h1></section>\n", encoding="utf-8")

            huge_xml = (
                '<?xml version="1.0" encoding="UTF-8"?>'
                '<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
                + (" " * (6 * 1024 * 1024))
                + "</p:presentation>"
            )
            pres_rels = (
                '<?xml version="1.0" encoding="UTF-8"?>'
                '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>'
            )

            # 1. Honest oversized XML (> 5 MB per-XML entry cap, even though total ZIP is < 200 MB)
            oversized_pptx = root / "oversized-xml.pptx"
            with zipfile.ZipFile(oversized_pptx, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                zf.writestr("ppt/presentation.xml", huge_xml)
                zf.writestr("ppt/_rels/presentation.xml.rels", pres_rels)
            proc1 = self._run_cli(
                "--content",
                str(content_path),
                "--template",
                str(tpl_path),
                "--pptx",
                str(oversized_pptx),
                "--out",
                str(root / "out1.html"),
            )
            self.assertEqual(proc1.returncode, 1)
            self.assertIn("safety limit", proc1.stderr.lower())

            # 2. Oversized slide1.xml (> 5 MB per-XML cap during slide XML walk)
            png_bytes = _make_png_bytes((1, 2, 3, 255))
            oversized_slide_pptx = root / "oversized-slide.pptx"
            with zipfile.ZipFile(oversized_slide_pptx, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                zf.writestr(
                    "ppt/slides/slide1.xml",
                    '<?xml version="1.0" encoding="UTF-8"?><p:sld>'
                    + (" " * (6 * 1024 * 1024))
                    + "</p:sld>",
                )
                zf.writestr(
                    "ppt/slides/_rels/slide1.xml.rels",
                    '<?xml version="1.0" encoding="UTF-8"?>'
                    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                    '<Relationship Id="rId1" Target="../media/image1.png"/>'
                    "</Relationships>",
                )
                zf.writestr("ppt/media/image1.png", png_bytes)
            proc_slide = self._run_cli(
                "--content",
                str(content_path),
                "--template",
                str(tpl_path),
                "--pptx",
                str(oversized_slide_pptx),
                "--out",
                str(root / "out-slide.html"),
            )
            self.assertEqual(proc_slide.returncode, 1)
            self.assertIn("safety limit", proc_slide.stderr.lower())

            # 3. Forged-header XML bomb: LFH + CDH uncompressed_size forged to 50 bytes while stream expands to 6 MB
            raw = bytearray(oversized_pptx.read_bytes())
            target_name = b"ppt/presentation.xml"
            lfh_idx = raw.find(b"PK\x03\x04")
            self.assertNotEqual(lfh_idx, -1)
            struct.pack_into("<I", raw, lfh_idx + 22, 50)
            cd_idx = raw.find(b"PK\x01\x02")
            patched_cd = False
            while cd_idx != -1:
                nlen = struct.unpack_from("<H", raw, cd_idx + 28)[0]
                if raw[cd_idx + 46 : cd_idx + 46 + nlen] == target_name:
                    struct.pack_into("<I", raw, cd_idx + 24, 50)
                    patched_cd = True
                    break
                cd_idx = raw.find(b"PK\x01\x02", cd_idx + 4)
            self.assertTrue(patched_cd, "Expected to patch CDH uncompressed size for ppt/presentation.xml")

            forged_pptx = root / "forged-xml-bomb.pptx"
            forged_pptx.write_bytes(raw)
            proc2 = self._run_cli(
                "--content",
                str(content_path),
                "--template",
                str(tpl_path),
                "--pptx",
                str(forged_pptx),
                "--out",
                str(root / "out2.html"),
            )
            self.assertEqual(proc2.returncode, 1)
            err_low = proc2.stderr.lower()
            self.assertTrue(
                "safety limit" in err_low or "bad crc" in err_low,
                msg=f"Expected safety limit or CRC rejection for forged XML bomb, got: {proc2.stderr}",
            )

            # 4. Direct _read_zip_bounded check: enforces strict cap on XML entry
            with zipfile.ZipFile(oversized_pptx, "r") as zf:
                with self.assertRaises(ValueError) as ctx:
                    BUILD_WEB._read_zip_bounded(
                        zf, "ppt/presentation.xml", budget_remaining=10_000_000, max_bytes=1024
                    )
                self.assertIn("safety limit", str(ctx.exception).lower())

    def test_safe_parse_xml_blocks_utf8_and_utf16_doctype_and_entity_xxe(self) -> None:
        xxe_xml = '<?xml version="1.0"?><!DOCTYPE foo [<!ENTITY a "HELLO">]><root>&a;</root>'
        doctype_only = '<?xml version="1.0"?><!doctype bar><root/>'
        valid_xml = '<?xml version="1.0" encoding="UTF-16"?><root><item id="1"/></root>'

        # Raw UTF-8
        self.assertIsNone(BUILD_WEB._safe_parse_xml(xxe_xml.encode("utf-8")))
        self.assertIsNone(BUILD_WEB._safe_parse_xml(doctype_only.encode("utf-8")))

        # UTF-16LE with BOM & without BOM
        self.assertIsNone(BUILD_WEB._safe_parse_xml(xxe_xml.encode("utf-16")))
        self.assertIsNone(BUILD_WEB._safe_parse_xml(xxe_xml.encode("utf-16-le")))
        self.assertIsNone(BUILD_WEB._safe_parse_xml(doctype_only.encode("utf-16-le")))

        # UTF-16BE with BOM & without BOM
        self.assertIsNone(BUILD_WEB._safe_parse_xml(b"\xfe\xff" + xxe_xml.encode("utf-16-be")))
        self.assertIsNone(BUILD_WEB._safe_parse_xml(xxe_xml.encode("utf-16-be")))
        self.assertIsNone(BUILD_WEB._safe_parse_xml(doctype_only.encode("utf-16-be")))

        # Valid UTF-16 XML without DOCTYPE/ENTITY still parses cleanly
        parsed_le = BUILD_WEB._safe_parse_xml(valid_xml.encode("utf-16"))
        self.assertIsNotNone(parsed_le)
        self.assertEqual(parsed_le.tag, "root")
        parsed_be = BUILD_WEB._safe_parse_xml(b"\xfe\xff" + valid_xml.encode("utf-16-be"))
        self.assertIsNotNone(parsed_be)
        self.assertEqual(parsed_be.tag, "root")

    def test_self_check_flags_inline_script_iframe_event_handlers_and_external_css_url(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")

            hazards_md = root / "hazards.md"
            hazards_md.write_text(
                "@@TITLE@@\nXSS & Offline Guard Test\n"
                "@@THEME_OVERRIDE@@\n"
                'body { background: url("https://evil.example/bg.png"); }\n'
                "@@SLIDES@@\n"
                "<section>\n"
                "  <script>alert('xss')</script>\n"
                '  <iframe src="https://evil.example/frame"></iframe>\n'
                '  <img src="data:image/png;base64,AAAA" alt="x" onerror=alert(1)>\n'
                '  <div style="background-image: url(https://evil.example/inline.png)">Hi</div>\n'
                "  <img src=https://evil.example/unquoted.png alt=\"u\">\n"
                "</section>\n",
                encoding="utf-8",
            )
            proc = self._run_cli(
                "--content",
                str(hazards_md),
                "--template",
                str(tpl_path),
                "--out",
                str(root / "hazards.html"),
                "--strict",
            )
            self.assertEqual(proc.returncode, 1)
            summary = json.loads(proc.stdout)
            self.assertFalse(summary["ok"])
            self.assertIn("<script>", summary["forbidden_tags"])
            self.assertIn("<iframe>", summary["forbidden_tags"])
            self.assertTrue(any("onerror" in t for t in summary["forbidden_tags"]), msg=summary["forbidden_tags"])
            self.assertTrue(any("https://evil.example/bg.png" in u for u in summary["external_urls"]))
            self.assertTrue(any("https://evil.example/inline.png" in u for u in summary["external_urls"]))
            self.assertTrue(any("https://evil.example/unquoted.png" in u for u in summary["external_urls"]))
            self.assertIn("WARNING", proc.stderr)

    def test_unquoted_src_with_slash_self_closing_and_tight_quotes_replace_cleanly(self) -> None:
        png_bytes = _make_png_bytes((40, 180, 90, 255))
        expected_uri = "data:image/png;base64," + base64.b64encode(png_bytes).decode("ascii")

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")

            img_dir = root / "assets_dir"
            (img_dir / "sub").mkdir(parents=True)
            (img_dir / "sub" / "pic.png").write_bytes(png_bytes)

            content_path = root / "content.md"
            content_path.write_text(
                "@@TITLE@@\nUnquoted Attr Test\n@@SLIDES@@\n"
                "<section>\n"
                '  <img src=sub/pic.png alt="unquoted">\n'
                "  <img src=sub/pic.png/>\n"
                "  <img src=sub/pic.png />\n"
                '  <img alt="a"src="sub/pic.png">\n'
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
                "--strict",
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            summary = json.loads(proc.stdout)
            self.assertTrue(summary["ok"], msg=summary)
            self.assertEqual(summary["inlined_images"], 4)
            self.assertEqual(summary["unresolved_images"], [])

            out_html = out_path.read_text(encoding="utf-8")
            self.assertEqual(out_html.count(expected_uri), 4)
            self.assertNotIn("/pic.png", out_html)
            self.assertIn(f'<img src="{expected_uri}"/>', out_html)
            self.assertIn(f'<img src="{expected_uri}" />', out_html)

    def test_pptx_auto_skips_office_lockfiles_and_dotfiles(self) -> None:
        png_bytes = _make_png_bytes((15, 95, 220, 255))
        gif_bytes = _make_animated_gif_bytes()

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")

            work_dir = root / "work"
            work_dir.mkdir()
            # '~$' (U+007E) sorts BEFORE 'Đ' (U+0110), simulating Office temp lock file
            (work_dir / "~$Đề_cương.pptx").write_bytes(b"NOT A REAL ZIP LOCK FILE")
            (work_dir / "._hidden.pptx").write_bytes(b"APPLE DOUBLE")
            real_pptx = work_dir / "Đề_cương.pptx"
            _create_synthetic_pptx(real_pptx, png_bytes, gif_bytes)

            content_path = work_dir / "content.md"
            content_path.write_text(
                "@@TITLE@@\nLockfile Skip Test\n@@SLIDES@@\n"
                '<section><img src="image1.png" alt="Real PPTX image"></section>\n',
                encoding="utf-8",
            )
            out_path = work_dir / "out.html"
            proc = self._run_cli(
                "--content",
                str(content_path),
                "--template",
                str(tpl_path),
                "--pptx",
                "auto",
                "--out",
                str(out_path),
                "--strict",
                cwd=work_dir,
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            summary = json.loads(proc.stdout)
            self.assertTrue(summary["ok"], msg=summary)
            self.assertEqual(summary["inlined_images"], 1)
            self.assertTrue(summary["pptx"]["pptx_path"].endswith("Đề_cương.pptx"))

    def test_url_encoded_and_nfd_vietnamese_image_filenames_resolve_cleanly(self) -> None:
        png_nfc = _make_png_bytes((200, 120, 10, 255))
        png_nfd = _make_png_bytes((10, 120, 200, 255))
        png_secret = _make_png_bytes((255, 0, 0, 255))

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")
            (root / "secret.png").write_bytes(png_secret)

            img_dir = root / "images"
            img_dir.mkdir()
            nfc_name = unicodedata.normalize("NFC", "Hình_1_Cổng_AND.png")
            nfd_name = unicodedata.normalize("NFD", "Bìa_Kmap.png")
            (img_dir / nfc_name).write_bytes(png_nfc)
            (img_dir / nfd_name).write_bytes(png_nfd)

            nfd_ref_for_nfc_file = unicodedata.normalize("NFD", "Hình_1_Cổng_AND.png")
            nfc_ref_for_nfd_file = unicodedata.normalize("NFC", "Bìa_Kmap.png")

            content_path = root / "content.md"
            content_path.write_text(
                "@@TITLE@@\nVietnamese Filename Test\n@@SLIDES@@\n"
                "<section>\n"
                '  <img src="H%C3%ACnh_1_C%E1%BB%95ng_AND.png" alt="URL-encoded Vietnamese">\n'
                f'  <img src="{nfd_ref_for_nfc_file}" alt="NFD ref to NFC file">\n'
                f'  <img src="{nfc_ref_for_nfd_file}" alt="NFC ref to NFD file">\n'
                '  <img src="%2e%2e/secret.png" alt="URL-encoded traversal blocked">\n'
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
            self.assertEqual(summary["inlined_images"], 3, msg=summary)
            self.assertEqual(summary["unresolved_images"], [], msg=summary)
            self.assertIn("%2e%2e/secret.png", summary["blocked_images"])
            self.assertFalse(summary["ok"])
            out_html = out_path.read_text(encoding="utf-8")
            self.assertIn(base64.b64encode(png_nfc).decode("ascii"), out_html)
            self.assertIn(base64.b64encode(png_nfd).decode("ascii"), out_html)
            self.assertNotIn(base64.b64encode(png_secret).decode("ascii"), out_html)

    def _make_sentinel_template(self) -> str:
        katex_pad = "/* katex-font-data */" + ("x" * 20_000)
        univ_pad = "/* universal-widget-bundle */" + ("u" * 12_000)
        dtso_pad = "/* dtso-widget-bundle */" + ("y" * 15_000)
        return (
            "<!doctype html>\n"
            '<html lang="vi">\n'
            "<head>\n"
            '  <meta charset="utf-8">\n'
            "  <title>{{TITLE}}</title>\n"
            "  <!-- ASSET:katex:START -->\n"
            f"  <style>.katex-display {{ font-size: 1em; }} {katex_pad}</style>\n"
            "  <!-- ASSET:katex:END -->\n"
            "  <!-- PACK:universal:START -->\n"
            f"  <style>.pp-wrapper {{ display: flex; }} {univ_pad}</style>\n"
            "  <!-- PACK:universal:END -->\n"
            "  <!-- PACK:dtso:START -->\n"
            f"  <style>.kmap-table {{ border: 1px solid; }} {dtso_pad}</style>\n"
            "  <!-- PACK:dtso:END -->\n"
            '  <style id="theme-override">{{THEME_OVERRIDE}}</style>\n'
            "</head>\n"
            '<body class="has-deck-logo">\n'
            '  <!-- PROFILE:logo:START --><img class="deck-logo hvhq-logo" src="data:image/png;base64,AAAA" alt="Logo HVHQ"><!-- PROFILE:logo:END -->\n'
            '  <div class="reveal"><div class="slides">\n'
            "{{SLIDES}}\n"
            "  </div></div>\n"
            "  <!-- ASSET:katex:START -->\n"
            "  <script>window.katex = {}; window.renderMathInElement = function(){};</script>\n"
            "  <!-- ASSET:katex:END -->\n"
            "  <!-- PACK:universal:START -->\n"
            "  <script>window.EduMathExpr = {};</script>\n"
            "  <!-- PACK:universal:END -->\n"
            "  <!-- PACK:dtso:START -->\n"
            "  <script>window.QuineMcCluskey = {}; window.FFLogic = {};</script>\n"
            "  <!-- PACK:dtso:END -->\n"
            "</body>\n"
            "</html>\n"
        )

    def test_meta_marker_parsing_and_invalid_json_rejected(self) -> None:
        # 1. Valid @@META@@ JSON object
        raw_meta = (
            "@@META@@\n"
            '{"lang":"en","profile":"general","packs":["auto"],"logo":"none"}\n'
            "@@TITLE@@\n"
            "Macroeconomics 101\n"
            "@@SLIDES@@\n"
            "<section><h1>Macroeconomics 101</h1></section>\n"
        )
        parsed = BUILD_WEB.parse_markers(raw_meta)
        self.assertEqual(
            parsed["meta"],
            {"lang": "en", "profile": "general", "packs": ["auto"], "logo": "none"},
        )
        self.assertEqual(parsed["title"], "Macroeconomics 101")

        # 2. 3-marker file without @@META@@ defaults to {}
        parsed_legacy = BUILD_WEB.parse_markers("@@TITLE@@\nLegacy\n@@SLIDES@@\n<section><h1>Legacy</h1></section>")
        self.assertEqual(parsed_legacy["meta"], {})

        # 3. Malformed JSON in @@META@@ raises clear ValueError
        with self.assertRaises(ValueError) as ctx_bad:
            BUILD_WEB.parse_markers("@@META@@\n{broken json}\n@@SLIDES@@\n<section><h1>X</h1></section>")
        self.assertIn("@@META@@", str(ctx_bad.exception))

        # 4. Non-object JSON in @@META@@ raises clear ValueError
        with self.assertRaises(ValueError) as ctx_arr:
            BUILD_WEB.parse_markers("@@META@@\n[1, 2, 3]\n@@SLIDES@@\n<section><h1>X</h1></section>")
        self.assertIn("JSON object", str(ctx_arr.exception))

    def test_auto_strip_katex_dtso_logo_on_non_stem_and_preserve_dtso_when_used(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_html = self._make_sentinel_template()
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(tpl_html, encoding="utf-8")

            # A. Non-STEM general deck -> auto-strips KaTeX, Universal, DTSo pack, and HVHQ logo
            econ_md = root / "econ.md"
            econ_md.write_text(
                "@@META@@\n"
                '{"lang":"en","profile":"general","packs":["auto"],"logo":"none"}\n'
                "@@TITLE@@\n"
                "Supply and Demand\n"
                "@@SLIDES@@\n"
                "<section>\n"
                "  <h1>Supply and Demand</h1>\n"
                '  <div data-widget="quiz" data-config=\'{"type":"tf","question":"Price clears the market.","correct":true,"explanation":"Yes."}\'></div>\n'
                '  <aside class="notes">Economics intro.</aside>\n'
                "</section>\n",
                encoding="utf-8",
            )
            econ_out = root / "econ.html"
            proc_econ = self._run_cli(
                "--content", str(econ_md),
                "--template", str(tpl_path),
                "--out", str(econ_out),
                "--strict",
            )
            self.assertEqual(proc_econ.returncode, 0, msg=proc_econ.stderr)
            econ_summary = json.loads(proc_econ.stdout)
            self.assertTrue(econ_summary["ok"], msg=econ_summary)
            self.assertEqual(econ_summary["lang"], "en")
            self.assertEqual(econ_summary["profile"], "general")
            self.assertFalse(econ_summary["keep_katex"])
            self.assertFalse(econ_summary["keep_universal"])
            self.assertFalse(econ_summary["keep_dtso"])
            self.assertEqual(econ_summary["logo_mode"], "none")
            # Significant size drop vs full sentinel template
            self.assertLess(econ_summary["out_size_bytes"], len(tpl_html.encode("utf-8")) - 42_000)

            econ_html = econ_out.read_text(encoding="utf-8")
            self.assertIn('<html lang="en">', econ_html)
            self.assertIn('<body class="">', econ_html)
            self.assertNotIn("PACK:universal", econ_html)
            self.assertNotIn("EduMathExpr", econ_html)
            self.assertNotIn(".pp-wrapper", econ_html)
            self.assertNotIn("PACK:dtso", econ_html)
            self.assertNotIn("QuineMcCluskey", econ_html)
            self.assertNotIn(".kmap-table", econ_html)
            self.assertNotIn("ASSET:katex", econ_html)
            self.assertNotIn("window.katex", econ_html)
            self.assertNotIn("hvhq-logo", econ_html)
            self.assertNotIn("has-deck-logo", econ_html)

            # B. DTSo deck -> preserves DTSo pack, KaTeX (math present), and HVHQ logo automatically
            dtso_md = root / "dtso.md"
            dtso_md.write_text(
                "@@TITLE@@\n"
                "Bìa Karnaugh 3 biến\n"
                "@@SLIDES@@\n"
                "<section>\n"
                "  <h1>Bìa Karnaugh</h1>\n"
                "  <p>Hàm \\(Y = A + B\\)</p>\n"
                '  <div data-widget="kmap" data-config=\'{"vars":3,"minterms":[1,3,5,7]}\'></div>\n'
                '  <aside class="notes">Minh họa rút gọn K-map.</aside>\n'
                "</section>\n",
                encoding="utf-8",
            )
            dtso_out = root / "dtso.html"
            proc_dtso = self._run_cli(
                "--content", str(dtso_md),
                "--template", str(tpl_path),
                "--out", str(dtso_out),
                "--strict",
            )
            self.assertEqual(proc_dtso.returncode, 0, msg=proc_dtso.stderr)
            dtso_summary = json.loads(proc_dtso.stdout)
            self.assertTrue(dtso_summary["ok"], msg=dtso_summary)
            self.assertTrue(dtso_summary["keep_dtso"])
            self.assertTrue(dtso_summary["keep_katex"])
            self.assertEqual(dtso_summary["profile"], "hvhq")
            self.assertEqual(dtso_summary["logo_mode"], "hvhq")

            dtso_html = dtso_out.read_text(encoding="utf-8")
            self.assertIn("QuineMcCluskey", dtso_html)
            self.assertIn("window.katex", dtso_html)
            self.assertIn("hvhq-logo", dtso_html)
            self.assertIn("has-deck-logo", dtso_html)
            self.assertGreater(dtso_summary["out_size_bytes"], econ_summary["out_size_bytes"] + 30_000)

            # Legacy DTSo class detection check
            self.assertTrue(BUILD_WEB.uses_dtso_pack('<section><div class="karnaugh-map"></div></section>'))
            self.assertFalse(BUILD_WEB.uses_dtso_pack('<section><div data-widget="quiz" data-config="{}"></div></section>'))

    def test_cli_lang_en_logo_none_custom_logo_and_no_katex(self) -> None:
        png_logo = _make_png_bytes((12, 34, 56, 255))
        expected_logo_uri = "data:image/png;base64," + base64.b64encode(png_logo).decode("ascii")

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(self._make_sentinel_template(), encoding="utf-8")
            logo_file = root / "uni-logo.png"
            logo_file.write_bytes(png_logo)

            md_path = root / "physics.md"
            md_path.write_text(
                "@@TITLE@@\n"
                "Bài giảng Học viện Hải quân — Cơ học\n"
                "@@SLIDES@@\n"
                "<section><h1>Kinematics</h1><p>$$F = m \\cdot a$$</p></section>\n",
                encoding="utf-8",
            )

            # 1. --lang en --logo none --no-katex overrides auto-detection
            out_none = root / "out-none.html"
            proc1 = self._run_cli(
                "--content", str(md_path),
                "--template", str(tpl_path),
                "--out", str(out_none),
                "--lang", "en",
                "--logo", "none",
                "--no-katex",
                "--strict",
            )
            self.assertEqual(proc1.returncode, 0, msg=proc1.stderr)
            s1 = json.loads(proc1.stdout)
            self.assertEqual(s1["lang"], "en")
            self.assertEqual(s1["logo_mode"], "none")
            self.assertFalse(s1["keep_katex"])
            html1 = out_none.read_text(encoding="utf-8")
            self.assertIn('<html lang="en">', html1)
            self.assertIn('<body class="">', html1)
            self.assertNotIn("hvhq-logo", html1)
            self.assertNotIn("window.katex", html1)

            # 2. --logo <custom.png> embeds base64 deck-logo and sets has-deck-logo
            out_custom = root / "out-custom.html"
            proc2 = self._run_cli(
                "--content", str(md_path),
                "--template", str(tpl_path),
                "--out", str(out_custom),
                "--lang", "en-US",
                "--logo", str(logo_file),
                "--strict",
            )
            self.assertEqual(proc2.returncode, 0, msg=proc2.stderr)
            s2 = json.loads(proc2.stdout)
            self.assertEqual(s2["lang"], "en-US")
            self.assertEqual(s2["logo_mode"], "custom")
            html2 = out_custom.read_text(encoding="utf-8")
            self.assertIn('<html lang="en-US">', html2)
            self.assertIn('<body class="has-deck-logo">', html2)
            self.assertIn(f'<img class="deck-logo" src="{expected_logo_uri}" alt="Logo">', html2)
            self.assertNotIn("hvhq-logo", html2)

            # 3. Invalid BCP-47 --lang exits 1
            proc_bad_lang = self._run_cli(
                "--content", str(md_path),
                "--template", str(tpl_path),
                "--out", str(root / "bad-lang.html"),
                "--lang", "invalid lang!",
            )
            self.assertEqual(proc_bad_lang.returncode, 1)
            self.assertIn("BCP-47", proc_bad_lang.stderr)

    def test_self_check_catches_malformed_widget_data_config_json(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(MINIMAL_TEMPLATE, encoding="utf-8")

            bad_json_md = root / "bad-widget.md"
            bad_json_md.write_text(
                "@@TITLE@@\nMalformed Widget JSON\n@@SLIDES@@\n"
                "<section>\n"
                "  <h1>Broken Quiz</h1>\n"
                '  <div data-widget="quiz" data-config=\'{"type":"mcq", broken_key}\'></div>\n'
                "</section>\n",
                encoding="utf-8",
            )
            out_path = root / "bad-widget.html"
            proc = self._run_cli(
                "--content", str(bad_json_md),
                "--template", str(tpl_path),
                "--out", str(out_path),
                "--strict",
            )
            self.assertEqual(proc.returncode, 1)
            summary = json.loads(proc.stdout)
            self.assertFalse(summary["ok"])
            self.assertEqual(len(summary["invalid_widget_configs"]), 1, msg=summary)
            self.assertIn("quiz", summary["invalid_widget_configs"][0])
            self.assertIn("WARNING", proc.stderr)

    def test_v531_security_gates_h1_h2_m1_l1_l3_and_multipart_chunks(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(self._make_sentinel_template(), encoding="utf-8")

            # 1. H1 + M1: HTML5 abrupt comments, unquoted attr quote-injection, dangerous URI, active tags
            evil_slides = (
                '<section><!--><script>window.x=1;</script><!-- -->'
                '<img title=a"b src=x alt="a" onerror=window.y=1>'
                '<a href="javascript:alert(1)">bad</a>'
                '<object data="x"></object><embed src="y"><base href="/">'
                '<meta http-equiv="refresh" content="0;url=https://evil.example"></section>'
            )
            chk_evil = BUILD_WEB.self_check_html(
                f"<html><body>{evil_slides}</body></html>",
                evil_slides,
                {"inlined_images": 0, "already_data_uri_images": 0, "unresolved_images": [], "blocked_images": []},
            )
            self.assertFalse(chk_evil["ok"])
            joined_evil = " ".join(chk_evil["forbidden_tags"])
            for tok in ("<script>", "onerror=", "javascript:", "<object>", "<embed>", "<base>", "http-equiv"):
                self.assertIn(tok, joined_evil, msg=f"Missing {tok} in {chk_evil['forbidden_tags']}")

            # M1: valid quiz mentioning "<section>" inside JSON data-config MUST pass!
            m1_slides = (
                '<section><h1>OK</h1>'
                '<div data-widget="quiz" data-config=\'{"type":"mcq","question":"Thẻ <section> là gì?","options":["A","B"],"correct":0,"explanation":"Ok"}\'></div>'
                "</section>"
            )
            chk_m1 = BUILD_WEB.self_check_html(
                f"<html><body>{m1_slides}</body></html>",
                m1_slides,
                {"inlined_images": 0, "already_data_uri_images": 0, "unresolved_images": [], "blocked_images": []},
            )
            self.assertTrue(chk_m1["ok"], msg=chk_m1)
            self.assertEqual(chk_m1["slides"], 1)

            # 2. H2: malicious SVG blocked as custom logo, in --images-dir, and in PPTX
            bad_svg_onload = b'<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect/></svg>'
            bad_svg_utf16 = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'.encode("utf-16-le")
            bad_svg_logo = root / "evil.svg"
            bad_svg_logo.write_bytes(bad_svg_onload)
            with self.assertRaises(ValueError):
                BUILD_WEB.load_custom_logo_data_uri(bad_svg_logo)

            bad_svg_logo_u16 = root / "evil-u16.svg"
            bad_svg_logo_u16.write_bytes(bad_svg_utf16)
            with self.assertRaises(ValueError):
                BUILD_WEB.load_custom_logo_data_uri(bad_svg_logo_u16)

            img_dir = root / "pics"
            img_dir.mkdir()
            (img_dir / "bad.svg").write_bytes(bad_svg_onload)
            (img_dir / "safe.svg").write_text(
                '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
                encoding="utf-8",
            )
            dir_map, img_root = BUILD_WEB.load_images_dir(img_dir)
            inlined, stats = BUILD_WEB.inline_slide_images(
                '<img src="bad.svg" alt="bad"><img src="safe.svg" alt="safe">',
                dir_map,
                images_root=img_root,
            )
            self.assertEqual(stats["inlined_images"], 1)
            self.assertEqual(stats["blocked_images"], ["bad.svg"])
            self.assertNotIn("data:image/svg+xml", inlined.split('alt="bad"')[0])

            # 3. L1 (logoAlt + whitespace lang) + L3 (<code>$$x$$</code> ignored) + Multi-part --content / --parts
            part1 = root / "part1.md"
            part2 = root / "part2.md"
            part1.write_text(
                "@@META@@\n"
                '{"lang":"   ","profile":"general","packs":["auto"],"logo":"hvhq","logoAlt":"Custom <Brand> & Logo"}\n'
                "@@TITLE@@\n"
                "Multi-part Course\n"
                "@@SLIDES@@\n"
                "<section><h1>Part 1</h1><p>Use <code>$$not_math$$</code> verbatim.</p></section>\n",
                encoding="utf-8",
            )
            part2.write_text(
                "```html\n"
                "<section><h2>Part 2</h2><p>Summary takeaways</p></section>\n"
                "```\n",
                encoding="utf-8",
            )
            out_mp = root / "multipart.html"
            proc_mp = self._run_cli(
                "--content", str(part1),
                "--parts", str(part2),
                "--template", str(tpl_path),
                "--out", str(out_mp),
                "--strict",
            )
            self.assertEqual(proc_mp.returncode, 0, msg=proc_mp.stderr)
            s_mp = json.loads(proc_mp.stdout)
            self.assertTrue(s_mp["ok"], msg=s_mp)
            self.assertEqual(s_mp["lang"], "vi")
            self.assertEqual(s_mp["slides"], 2)
            self.assertEqual(s_mp["parts_merged"], 2)
            self.assertFalse(s_mp["keep_katex"], msg="<code>$$not_math$$</code> must not enable KaTeX")
            mp_html = out_mp.read_text(encoding="utf-8")
            self.assertIn('alt="Custom &lt;Brand&gt; &amp; Logo"', mp_html)
            self.assertIn("Part 2", mp_html)

    def test_v6_universal_pack_tree_shaking_profile_invariant_and_cloze(self) -> None:
        self.assertTrue(
            BUILD_WEB.uses_universal_pack(
                '<section><div data-widget="parametric-plot" data-config="{}"></div></section>'
            )
        )
        self.assertFalse(
            BUILD_WEB.uses_universal_pack(
                '<!-- <div data-widget="match-order" data-config="{}"></div> -->'
                '<section><div data-widget="quiz" data-config="{}"></div></section>'
            )
        )
        self.assertEqual(BUILD_WEB.parse_pack_option("dtso,universal"), {"dtso", "universal"})
        with self.assertRaises(ValueError):
            BUILD_WEB.parse_pack_option("bogus")

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tpl_path = root / "TEMPLATE-offline.html"
            tpl_path.write_text(self._make_sentinel_template(), encoding="utf-8")

            law_md = root / "law.md"
            law_md.write_text(
                "@@META@@\n"
                '{"lang":"vi","profile":"general","packs":["auto"],"logo":"none"}\n'
                "@@TITLE@@\n"
                "Pháp luật Hợp đồng\n"
                "@@SLIDES@@\n"
                "<section><h1>Pháp luật Hợp đồng</h1><aside class=\"notes\">Intro</aside></section>\n"
                "<section>\n"
                "  <h2>Tình huống &amp; Điền khuyết</h2>\n"
                '  <div data-widget="branching-scenario" data-config=\'{"start":"s1","nodes":{"s1":{"text":"A","choices":[{"label":"Go","next":"s2"}]},"s2":{"text":"Done","outcome":"optimal"}}}\'></div>\n'
                '  <div data-widget="quiz" data-config=\'{"type":"cloze","question":"Điều {{blank}} BLDS.","blanks":[{"answers":["117"]}],"explanation":"Ok"}\'></div>\n'
                '  <aside class="notes">Case</aside>\n'
                "</section>\n",
                encoding="utf-8",
            )
            out_law = root / "law.html"
            proc_law = self._run_cli(
                "--content", str(law_md),
                "--template", str(tpl_path),
                "--out", str(out_law),
                "--strict",
            )
            self.assertEqual(proc_law.returncode, 0, msg=proc_law.stderr)
            summary = json.loads(proc_law.stdout)
            self.assertTrue(summary["ok"], msg=summary)
            self.assertTrue(summary["keep_universal"])
            self.assertTrue(summary["detected_universal"])
            self.assertFalse(summary["keep_dtso"])
            self.assertFalse(summary["keep_katex"])
            self.assertEqual(summary["profile"], "general")
            self.assertEqual(summary["logo_mode"], "none")

            law_html = out_law.read_text(encoding="utf-8")
            self.assertIn("EduMathExpr", law_html)
            self.assertIn(".pp-wrapper", law_html)
            self.assertNotIn("QuineMcCluskey", law_html)
            self.assertNotIn("hvhq-logo", law_html)

            # Invalid --pack exits 1
            proc_bad_pack = self._run_cli(
                "--content", str(law_md),
                "--template", str(tpl_path),
                "--out", str(root / "bad-pack.html"),
                "--pack", "unknown_pack",
            )
            self.assertEqual(proc_bad_pack.returncode, 1)


if __name__ == "__main__":
    unittest.main()


