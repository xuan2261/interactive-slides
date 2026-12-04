#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_web.py — Zero-dependency Python 3 stdlib offline deck builder for
ChatGPT Code Interpreter, Gemini Python Sandbox, and local cross-platform use
(Interactive Slides v5.2.0).

Uses ONLY Python 3 standard library modules (NO python-pptx, NO Pillow, NO pip).

CLI:
  python3 build_web.py \\
    --content <content.md|txt> \\
    [--template <TEMPLATE-offline.html>] \\
    --out <deck.html> \\
    [--pptx <file.pptx|auto>] \\
    [--images-dir <dir>] \\
    [--strict]
"""

from __future__ import annotations

import argparse
import base64
import html
import json
import posixpath
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any

# Ensure UTF-8 stdout/stderr on Windows consoles
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

MAX_ZIP_ENTRIES = 5000
MAX_ZIP_UNCOMPRESSED_BYTES = 200 * 1024 * 1024  # 200 MB

REL_EMBED_ATTR = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed"
REL_ID_ATTR = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"

MIME_BY_EXT: dict[str, str] = {
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "gif": "image/gif",
    "webp": "image/webp",
    "svg": "image/svg+xml",
}

MARKER_RE = re.compile(r"@@(TITLE|THEME_OVERRIDE|SLIDES)@@")
TEMPLATE_PLACEHOLDER_RE = re.compile(r"\{\{(TITLE|THEME_OVERRIDE|SLIDES)\}\}")
LEFTOVER_MARKER_RE = re.compile(
    r"\{\{(?:TITLE|THEME_OVERRIDE|SLIDES|LOGO_HTML)\}\}|@@(?:TITLE|THEME_OVERRIDE|SLIDES|QUIZ_ENGINE)@@"
)

# Quote-aware HTML patterns (aligned with scripts/build.mjs & scripts/validate.mjs)
TAG_ATTRS_PATTERN = r'(?:"[^"]*"|\'[^\']*\'|[^>"\'])*'
BLOCK_SKIP_RE = re.compile(
    rf"(<!--[\s\S]*?-->|<script\b{TAG_ATTRS_PATTERN}>[\s\S]*?</script\s*>|<style\b{TAG_ATTRS_PATTERN}>[\s\S]*?</style\s*>)",
    re.IGNORECASE,
)
IMG_TAG_RE = re.compile(rf"<img\b({TAG_ATTRS_PATTERN})>", re.IGNORECASE)
ATTR_PAIR_RE = re.compile(
    r"""([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?"""
)
ATTR_REPLACE_RE = re.compile(
    r"""(\s+)([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`/]+))?"""
)
HTML_TOKEN_EXT_RE = re.compile(
    rf"(<!--[\s\S]*?-->)"
    rf"|(<style\b{TAG_ATTRS_PATTERN}>[\s\S]*?</style\s*>)"
    rf"|<script\b({TAG_ATTRS_PATTERN})>(?:[\s\S]*?</script\s*>)?"
    rf"|<link\b({TAG_ATTRS_PATTERN})>"
    rf"|<img\b({TAG_ATTRS_PATTERN})>",
    re.IGNORECASE,
)
H1_RE = re.compile(rf"<h1\b{TAG_ATTRS_PATTERN}>([\s\S]*?)</h1\s*>", re.IGNORECASE)


def unwrap_outer_code_fence(raw: str) -> str:
    """Strip an outer markdown code fence only if the entire payload is fenced and contains @@ markers."""
    text = str(raw or "").lstrip("\ufeff")
    trimmed = text.strip()
    if trimmed.startswith("```") and trimmed.endswith("```"):
        first_nl = trimmed.find("\n")
        last_fence = trimmed.rfind("```")
        if first_nl != -1 and last_fence > first_nl:
            inner = trimmed[first_nl + 1 : last_fence]
            if MARKER_RE.search(inner):
                return inner
    return text


def parse_markers(raw_content: str) -> dict[str, Any]:
    """
    Order-independent single-pass parser for @@TITLE@@, @@THEME_OVERRIDE@@, @@SLIDES@@.
    Mirrors scripts/build.mjs::parseMarkers exactly. Raises ValueError if @@SLIDES@@ is missing/empty.
    """
    text = unwrap_outer_code_fence(raw_content)
    matches = list(MARKER_RE.finditer(text))

    sections: dict[str, str] = {
        "TITLE": "",
        "THEME_OVERRIDE": "",
        "SLIDES": "",
    }
    found: list[str] = []
    found_set: set[str] = set()

    for idx, curr in enumerate(matches):
        name = curr.group(1)
        nxt = matches[idx + 1] if idx + 1 < len(matches) else None
        body = text[curr.end() : (nxt.start() if nxt else len(text))].strip()
        sections[name] = body
        if name not in found_set:
            found_set.add(name)
            found.append(name)

    if "SLIDES" not in found_set or not sections["SLIDES"]:
        raise ValueError("Missing required @@SLIDES@@ marker (or empty slide content).")

    if not sections["TITLE"]:
        h1_match = H1_RE.search(sections["SLIDES"])
        if h1_match:
            clean_h1 = re.sub(r"<[^>]+>", "", h1_match.group(1))
            sections["TITLE"] = re.sub(r"\s+", " ", clean_h1).strip() or "Bài giảng tương tác"
        else:
            sections["TITLE"] = "Bài giảng tương tác"

    return {
        "title": sections["TITLE"],
        "theme_override": sections["THEME_OVERRIDE"],
        "slides": sections["SLIDES"],
        "found_markers": found,
    }


def escape_inline_style(css_code: str) -> str:
    """Safely escape closing </style tags (case-insensitive) inside inline <style> blocks."""
    return re.sub(r"</style", r"<\/style", str(css_code or ""), flags=re.IGNORECASE)


def parse_tag_attrs(attr_str: str) -> dict[str, str]:
    """Parse HTML opening tag attributes into a lowercase key -> value dictionary."""
    attrs: dict[str, str] = {}
    cleaned = re.sub(r"/\s*$", "", str(attr_str or ""))
    for m in ATTR_PAIR_RE.finditer(cleaned):
        key = m.group(1).lower()
        val = m.group(2) if m.group(2) is not None else (
            m.group(3) if m.group(3) is not None else (
                m.group(4) if m.group(4) is not None else ""
            )
        )
        attrs[key] = val
    return attrs


def replace_img_src_attr(tag_html: str, new_src: str) -> str:
    """Replace ONLY the exact `src` attribute on an `<img ...>` tag, preserving `data-src` and others."""
    hdr = re.match(r"^<img\b", tag_html, re.IGNORECASE)
    if not hdr:
        return tag_html
    prefix = hdr.group(0)
    rest = tag_html[len(prefix) :]
    replaced = False

    def _repl(match: re.Match[str]) -> str:
        nonlocal replaced
        ws, name = match.group(1), match.group(2)
        if not replaced and name.lower() == "src":
            replaced = True
            return f'{ws}{name}="{new_src}"'
        return match.group(0)

    return prefix + ATTR_REPLACE_RE.sub(_repl, rest)


def _is_external_or_special_url(url: str) -> bool:
    u = str(url or "").strip().lower()
    return (
        u.startswith("data:")
        or u.startswith("http://")
        or u.startswith("https://")
        or u.startswith("//")
        or u.startswith("blob:")
        or u.startswith("#")
    )


def _safe_parse_xml(raw_bytes: bytes) -> ET.Element | None:
    """Parse OOXML bytes safely with stdlib ElementTree, rejecting DTD entity declarations."""
    if b"<!ENTITY" in raw_bytes or b"<!entity" in raw_bytes:
        return None
    try:
        return ET.fromstring(raw_bytes)
    except ET.ParseError:
        return None


def _resolve_ooxml_target(base_dir: str, target: str) -> str:
    """Resolve an OOXML relationship Target relative to base_dir into a normalized POSIX ZIP path."""
    t = str(target or "").replace("\\", "/").strip()
    if not t:
        return ""
    if t.startswith("/"):
        return posixpath.normpath(t.lstrip("/"))
    return posixpath.normpath(posixpath.join(base_dir, t))


def _natural_id_key(rid: str) -> tuple[int, str]:
    m = re.search(r"(\d+)$", rid)
    return (int(m.group(1)) if m else 10**9, rid)


def _discover_pptx_slide_order(
    zf: zipfile.ZipFile,
    name_map: dict[str, str],
) -> list[tuple[int, str, int]]:
    """
    Return ordered list of (presentation_slide_num, slide_xml_zip_path_lower, file_slide_num).
    Uses ppt/presentation.xml + ppt/_rels/presentation.xml.rels when present, falling back to
    numeric sorting of ppt/slides/slideN.xml / slideN.xml.rels.
    """
    ordered: list[tuple[int, str, int]] = []
    pres_key = "ppt/presentation.xml"
    pres_rels_key = "ppt/_rels/presentation.xml.rels"

    if pres_key in name_map and pres_rels_key in name_map:
        pres_root = _safe_parse_xml(zf.read(name_map[pres_key]))
        rels_root = _safe_parse_xml(zf.read(name_map[pres_rels_key]))
        if pres_root is not None and rels_root is not None:
            rid_to_target: dict[str, str] = {}
            for rel in rels_root.iter():
                if rel.tag.endswith("Relationship"):
                    rid = rel.get("Id")
                    target = rel.get("Target")
                    if rid and target and (rel.get("TargetMode") or "").lower() != "external":
                        rid_to_target[rid] = _resolve_ooxml_target("ppt", target).lower()

            slide_idx = 0
            for elem in pres_root.iter():
                if elem.tag.endswith("sldId"):
                    rid = elem.get(REL_ID_ATTR) or elem.get("r:id") or elem.get("id")
                    if not rid or rid not in rid_to_target:
                        continue
                    slide_path = rid_to_target[rid]
                    slide_idx += 1
                    m_num = re.search(r"slide(\d+)\.xml$", slide_path)
                    file_num = int(m_num.group(1)) if m_num else slide_idx
                    ordered.append((slide_idx, slide_path, file_num))

    if ordered:
        return ordered

    # Fallback: scan ppt/slides/slideN.xml and ppt/slides/_rels/slideN.xml.rels numerically
    found_nums: dict[int, str] = {}
    for low_name in name_map:
        m_slide = re.match(r"^ppt/slides/slide(\d+)\.xml$", low_name)
        if m_slide:
            n = int(m_slide.group(1))
            found_nums[n] = low_name
            continue
        m_rel = re.match(r"^ppt/slides/_rels/slide(\d+)\.xml\.rels$", low_name)
        if m_rel:
            n = int(m_rel.group(1))
            found_nums.setdefault(n, f"ppt/slides/slide{n}.xml")

    for idx, file_num in enumerate(sorted(found_nums.keys()), start=1):
        ordered.append((idx, found_nums[file_num], file_num))

    return ordered


def _read_zip_bounded(zf: zipfile.ZipFile, member: str, budget_remaining: int) -> bytes:
    """Read a ZIP member while enforcing a strict cumulative uncompressed byte budget."""
    with zf.open(member, "r") as fh:
        data = fh.read(budget_remaining + 1)
    if len(data) > budget_remaining:
        raise ValueError(
            f"PPTX ZIP safety limit exceeded while reading {member} (> {MAX_ZIP_UNCOMPRESSED_BYTES} bytes)."
        )
    return data


def extract_pptx_media(pptx_path: Path) -> tuple[dict[str, str], dict[str, Any]]:
    """
    Extract all supported ppt/media/* images from a .pptx ZIP archive using Python stdlib only.
    Enforces ZIP safety limits (<= 5000 entries, <= 200 MB uncompressed).
    Preserves animated GIF bytes verbatim.
    Maps BOTH raw media basenames (e.g. image1.png) AND slide-indexed aliases
    (slide-NN-img-MM.ext from ppt/slides/_rels/slideN.xml.rels + slideN.xml order).
    """
    pptx_path = Path(pptx_path)
    if not pptx_path.is_file():
        raise FileNotFoundError(f"PPTX file not found: {pptx_path}")

    try:
        zf = zipfile.ZipFile(pptx_path, "r")
    except zipfile.BadZipFile as exc:
        raise ValueError(f"Invalid PPTX/ZIP archive: {pptx_path} ({exc})") from exc

    with zf:
        infos = zf.infolist()
        if len(infos) > MAX_ZIP_ENTRIES:
            raise ValueError(
                f"PPTX ZIP safety limit exceeded: {len(infos)} entries > {MAX_ZIP_ENTRIES}."
            )
        total_uncompressed = sum(max(0, info.file_size) for info in infos)
        if total_uncompressed > MAX_ZIP_UNCOMPRESSED_BYTES:
            raise ValueError(
                f"PPTX ZIP safety limit exceeded: {total_uncompressed} uncompressed bytes "
                f"> {MAX_ZIP_UNCOMPRESSED_BYTES}."
            )

        budget = MAX_ZIP_UNCOMPRESSED_BYTES
        name_map: dict[str, str] = {}
        media_by_path: dict[str, tuple[str, str, int, str]] = {}
        image_map: dict[str, str] = {}
        gif_count = 0

        for info in infos:
            norm = posixpath.normpath(info.filename.replace("\\", "/")).lstrip("/")
            low = norm.lower()
            name_map[low] = info.filename

            if not low.startswith("ppt/media/") or info.is_dir():
                continue
            base = posixpath.basename(norm)
            if "." not in base:
                continue
            ext = base.rsplit(".", 1)[-1].lower()
            mime = MIME_BY_EXT.get(ext)
            if not mime:
                continue

            raw_bytes = _read_zip_bounded(zf, info.filename, budget)
            budget -= len(raw_bytes)
            b64 = base64.b64encode(raw_bytes).decode("ascii")
            data_uri = f"data:{mime};base64,{b64}"
            if ext == "gif":
                gif_count += 1

            media_by_path[low] = (ext, data_uri, len(raw_bytes), base)

            # Raw media basename & path aliases
            low_base = base.lower()
            image_map[low_base] = data_uri
            image_map[low] = data_uri
            image_map[f"media/{low_base}"] = data_uri
            image_map[f"images/{low_base}"] = data_uri

        # Build slide-indexed aliases (slide-NN-img-MM.ext) using slide rels + XML order
        slide_aliases_created = 0
        slides = _discover_pptx_slide_order(zf, name_map)

        for slide_num, slide_xml_low, file_num in slides:
            slide_base = posixpath.basename(slide_xml_low)
            rels_low = f"ppt/slides/_rels/{slide_base}.rels"
            if rels_low not in name_map:
                continue

            rels_root = _safe_parse_xml(zf.read(name_map[rels_low]))
            if rels_root is None:
                continue

            rid_to_media: dict[str, str] = {}
            for rel in rels_root.iter():
                if not rel.tag.endswith("Relationship"):
                    continue
                if (rel.get("TargetMode") or "").lower() == "external":
                    continue
                rid = rel.get("Id")
                target = rel.get("Target")
                if not rid or not target:
                    continue
                resolved = _resolve_ooxml_target("ppt/slides", target).lower()
                if resolved in media_by_path:
                    rid_to_media[rid] = resolved

            if not rid_to_media:
                continue

            # Walk slide XML in document order so <p:pic>, <a:blipFill>, and grouped shapes align
            ordered_media: list[str] = []
            seen_rids: set[str] = set()
            if slide_xml_low in name_map:
                slide_root = _safe_parse_xml(zf.read(name_map[slide_xml_low]))
                if slide_root is not None:
                    for elem in slide_root.iter():
                        rid = elem.get(REL_EMBED_ATTR)
                        if not rid:
                            for k, v in elem.attrib.items():
                                if k.endswith("}embed") or k == "r:embed":
                                    rid = v
                                    break
                        if rid and rid in rid_to_media and rid not in seen_rids:
                            seen_rids.add(rid)
                            ordered_media.append(rid_to_media[rid])

            # Append any remaining image relationships from .rels sorted by rId number
            for rid in sorted(rid_to_media.keys(), key=_natural_id_key):
                if rid not in seen_rids:
                    seen_rids.add(rid)
                    ordered_media.append(rid_to_media[rid])

            for img_idx, media_low in enumerate(ordered_media, start=1):
                ext, data_uri, _size, _orig_base = media_by_path[media_low]
                canonical_ext = "jpg" if ext == "jpeg" else ext
                alias_names = {
                    f"slide-{slide_num:02d}-img-{img_idx:02d}.{ext}",
                    f"slide-{slide_num:02d}-img-{img_idx:02d}.{canonical_ext}",
                }
                if file_num != slide_num:
                    alias_names.add(f"slide-{file_num:02d}-img-{img_idx:02d}.{ext}")
                    alias_names.add(f"slide-{file_num:02d}-img-{img_idx:02d}.{canonical_ext}")

                for alias in alias_names:
                    if alias not in image_map:
                        slide_aliases_created += 1
                    image_map.setdefault(alias, data_uri)
                    image_map.setdefault(f"images/{alias}", data_uri)

    meta = {
        "pptx_path": str(pptx_path),
        "raw_media_count": len(media_by_path),
        "slide_aliases_count": slide_aliases_created,
        "gif_count": gif_count,
    }
    return image_map, meta


def load_images_dir(images_dir: Path) -> tuple[dict[str, str], Path]:
    """
    Load all supported images inside images_dir with strict .is_relative_to() symlink/path guard.
    """
    root = Path(images_dir).resolve()
    if not root.is_dir():
        raise FileNotFoundError(f"Images directory not found: {images_dir}")

    dir_map: dict[str, str] = {}
    root_name = root.name.lower()

    for candidate in sorted(root.rglob("*")):
        try:
            resolved = candidate.resolve()
        except OSError:
            continue
        # Block symlinks escaping --images-dir
        if not resolved.is_relative_to(root):
            continue
        if not resolved.is_file():
            continue
        ext = resolved.suffix.lower().lstrip(".")
        mime = MIME_BY_EXT.get(ext)
        if not mime:
            continue

        raw_bytes = resolved.read_bytes()
        data_uri = f"data:{mime};base64,{base64.b64encode(raw_bytes).decode('ascii')}"
        rel_posix = resolved.relative_to(root).as_posix().lower()
        base = resolved.name.lower()

        dir_map[rel_posix] = data_uri
        dir_map[f"{root_name}/{rel_posix}"] = data_uri
        dir_map.setdefault(base, data_uri)
        dir_map.setdefault(f"images/{base}", data_uri)

    return dir_map, root


def _has_traversal_or_abs(clean_posix_src: str) -> bool:
    if not clean_posix_src:
        return False
    if clean_posix_src.startswith("/") or re.match(r"^[a-zA-Z]:", clean_posix_src):
        return True
    parts = [p for p in clean_posix_src.split("/") if p]
    return ".." in parts


def inline_slide_images(
    slides_html: str,
    image_map: dict[str, str],
    images_root: Path | None = None,
) -> tuple[str, dict[str, Any]]:
    """
    Replace matching local `<img ... src="...">` inside `@@SLIDES@@` with base64 data URIs.
    - Quote-aware, comment-safe, skips `<script>`/`<style>` blocks.
    - Preserves `data-src` and all other attributes untouched.
    - Blocks path traversal outside `--images-dir` using `Path.is_relative_to()`.
    """
    inlined_count = 0
    already_data_count = 0
    unresolved: list[str] = []
    blocked: list[str] = []

    def _process_img(match: re.Match[str]) -> str:
        nonlocal inlined_count, already_data_count
        full_tag = match.group(0)
        attr_str = match.group(1)
        attrs = parse_tag_attrs(attr_str)
        raw_src = (attrs.get("src") or "").strip()
        if not raw_src:
            return full_tag
        if raw_src.lower().startswith("data:"):
            already_data_count += 1
            return full_tag
        if _is_external_or_special_url(raw_src):
            return full_tag

        clean = re.split(r"[?#]", raw_src, maxsplit=1)[0].strip().replace("\\", "/")
        while clean.startswith("./"):
            clean = clean[2:]

        # Strict path traversal guard using Path.is_relative_to()
        if _has_traversal_or_abs(clean):
            if images_root is not None:
                try:
                    raw_path = Path(clean)
                    cand = raw_path.resolve() if raw_path.is_absolute() else (images_root / clean).resolve()
                except OSError:
                    blocked.append(raw_src)
                    return full_tag
                if not cand.is_relative_to(images_root):
                    blocked.append(raw_src)
                    return full_tag
                ext = cand.suffix.lower().lstrip(".")
                mime = MIME_BY_EXT.get(ext)
                if cand.is_file() and mime:
                    b64 = base64.b64encode(cand.read_bytes()).decode("ascii")
                    inlined_count += 1
                    return replace_img_src_attr(full_tag, f"data:{mime};base64,{b64}")
                unresolved.append(raw_src)
                return full_tag
            blocked.append(raw_src)
            return full_tag

        # Direct lookup in loaded image_map (exact normalized relative path, then basename)
        low = clean.lower()
        data_uri = image_map.get(low)
        if data_uri is None:
            base = posixpath.basename(low)
            data_uri = image_map.get(base)

        if data_uri is not None:
            inlined_count += 1
            return replace_img_src_attr(full_tag, data_uri)

        unresolved.append(raw_src)
        return full_tag

    # Transform only outside HTML comments, <script>, and <style> blocks
    parts: list[str] = []
    last_idx = 0
    for block in BLOCK_SKIP_RE.finditer(slides_html):
        chunk = slides_html[last_idx : block.start()]
        parts.append(IMG_TAG_RE.sub(_process_img, chunk))
        parts.append(block.group(0))
        last_idx = block.end()
    parts.append(IMG_TAG_RE.sub(_process_img, slides_html[last_idx:]))

    return "".join(parts), {
        "inlined_images": inlined_count,
        "already_data_uri_images": already_data_count,
        "unresolved_images": unresolved,
        "blocked_images": blocked,
    }


def apply_template(template_html: str, values: dict[str, str]) -> str:
    """Single-pass placeholder injection (never mangles KaTeX `$$` or backslashes)."""
    return TEMPLATE_PLACEHOLDER_RE.sub(lambda m: values[m.group(1)], template_html)


def self_check_html(
    final_html: str,
    slides_html: str,
    image_stats: dict[str, Any],
) -> dict[str, Any]:
    """
    Run built-in self-check on generated offline HTML:
      - 0 leftover {{...}} / @@...@@ markers
      - 0 external http(s):// (or //) URLs in <script src>, <link href>, <img src>
      - slide count, section balance, quiz/widget counts, inlined/unresolved/blocked images
    """
    leftover_markers = sorted(set(LEFTOVER_MARKER_RE.findall(final_html)))

    external_urls: list[str] = []
    for m in HTML_TOKEN_EXT_RE.finditer(final_html):
        comment, style_blk, script_attrs, link_attrs, img_attrs = m.groups()
        if comment or style_blk:
            continue
        if script_attrs is not None:
            src = (parse_tag_attrs(script_attrs).get("src") or "").strip()
            if re.match(r"^(?:https?:)?//", src, re.IGNORECASE):
                external_urls.append(f"<script src=\"{src}\">")
        elif link_attrs is not None:
            href = (parse_tag_attrs(link_attrs).get("href") or "").strip()
            if re.match(r"^(?:https?:)?//", href, re.IGNORECASE):
                external_urls.append(f"<link href=\"{href}\">")
        elif img_attrs is not None:
            src = (parse_tag_attrs(img_attrs).get("src") or "").strip()
            if re.match(r"^(?:https?:)?//", src, re.IGNORECASE):
                external_urls.append(f"<img src=\"{src}\">")

    slides_no_comments = re.sub(r"<!--[\s\S]*?-->", "", slides_html)
    open_sections = len(re.findall(r"<section\b", slides_no_comments, re.IGNORECASE))
    close_sections = len(re.findall(r"</section\s*>", slides_no_comments, re.IGNORECASE))
    quiz_count = len(re.findall(r"""data-widget\s*=\s*(?:"quiz"|'quiz')""", slides_no_comments, re.IGNORECASE))
    widget_count = len(re.findall(r"\bdata-widget\s*=", slides_no_comments, re.IGNORECASE))

    unresolved = list(image_stats.get("unresolved_images") or [])
    blocked = list(image_stats.get("blocked_images") or [])
    warnings: list[str] = []

    if leftover_markers:
        warnings.append(f"Leftover template/content markers found: {', '.join(leftover_markers)}")
    if external_urls:
        warnings.append(f"External http(s) URLs found in script/link/img: {', '.join(external_urls)}")
    if open_sections != close_sections:
        warnings.append(
            f"Unbalanced <section> tags: {open_sections} opening vs {close_sections} closing."
        )
    if blocked:
        warnings.append(f"Blocked {len(blocked)} path-traversal image reference(s): {', '.join(blocked)}")
    if unresolved:
        warnings.append(f"Unresolved <img src> reference(s) ({len(unresolved)}): {', '.join(unresolved)}")

    ok = (
        len(leftover_markers) == 0
        and len(external_urls) == 0
        and len(blocked) == 0
        and open_sections == close_sections
    )

    return {
        "ok": ok,
        "leftover_markers": leftover_markers,
        "external_urls": external_urls,
        "slides": open_sections,
        "close_sections": close_sections,
        "quizzes": quiz_count,
        "widgets": widget_count,
        "inlined_images": int(image_stats.get("inlined_images", 0)),
        "already_data_uri_images": int(image_stats.get("already_data_uri_images", 0)),
        "unresolved_images": unresolved,
        "blocked_images": blocked,
        "warnings": warnings,
    }


def discover_template(script_file: Path | None = None) -> Path | None:
    """Auto-discover TEMPLATE-offline.html relative to __file__, CWD, or /mnt/data."""
    base = (Path(script_file) if script_file else Path(__file__)).resolve().parent
    candidates = [
        base.parent / "assets" / "TEMPLATE-offline.html",
        base / "TEMPLATE-offline.html",
        Path.cwd() / "TEMPLATE-offline.html",
        Path.cwd() / "assets" / "TEMPLATE-offline.html",
        Path("/mnt/data/TEMPLATE-offline.html"),
        base.parent / "exports" / "gpts" / "TEMPLATE-offline.html",
    ]
    for cand in candidates:
        if cand.is_file():
            return cand
    return None


def discover_pptx(search_dirs: list[Path] | None = None) -> Path | None:
    """Auto-discover a .pptx file in /mnt/data first, then CWD."""
    dirs = search_dirs if search_dirs is not None else [Path("/mnt/data"), Path.cwd()]
    for d in dirs:
        try:
            if not d.is_dir():
                continue
            matches = sorted(p for p in d.iterdir() if p.is_file() and p.suffix.lower() == ".pptx")
            if matches:
                return matches[0]
        except OSError:
            continue
    return None


def build_web_deck(
    content_path: Path,
    out_path: Path,
    template_path: Path | None = None,
    pptx_path: str | Path | None = None,
    images_dir: Path | None = None,
) -> dict[str, Any]:
    """Build a self-contained offline HTML5 deck and return a structured JSON-ready summary."""
    content_file = Path(content_path)
    if not content_file.is_file():
        raise FileNotFoundError(f"Content file not found: {content_file}")

    resolved_template = Path(template_path) if template_path else discover_template()
    if resolved_template is None or not resolved_template.is_file():
        raise FileNotFoundError(
            "TEMPLATE-offline.html not found. Pass --template <path> or place it at ../assets/TEMPLATE-offline.html."
        )

    raw_content = content_file.read_text(encoding="utf-8")
    parsed = parse_markers(raw_content)

    image_map: dict[str, str] = {}
    pptx_meta: dict[str, Any] | None = None
    images_root: Path | None = None

    # 1. Load images from PPTX if provided (or auto-discovered when --pptx auto)
    if pptx_path is not None:
        pptx_str = str(pptx_path).strip()
        if pptx_str.lower() == "auto":
            discovered = discover_pptx()
            if discovered is not None:
                pptx_imgs, pptx_meta = extract_pptx_media(discovered)
                image_map.update(pptx_imgs)
        elif pptx_str:
            pptx_imgs, pptx_meta = extract_pptx_media(Path(pptx_str))
            image_map.update(pptx_imgs)

    # 2. Load images from --images-dir if provided (overrides/extends pptx map)
    if images_dir is not None:
        dir_imgs, images_root = load_images_dir(Path(images_dir))
        image_map.update(dir_imgs)

    # 3. Inline matching <img src> inside @@SLIDES@@
    inlined_slides, img_stats = inline_slide_images(parsed["slides"], image_map, images_root=images_root)

    # 4. Single-pass template injection
    template_html = resolved_template.read_text(encoding="utf-8")
    final_html = apply_template(
        template_html,
        {
            "TITLE": html.escape(parsed["title"], quote=True),
            "THEME_OVERRIDE": escape_inline_style(parsed["theme_override"]),
            "SLIDES": inlined_slides,
        },
    )

    # 5. Write output HTML
    out_file = Path(out_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    out_file.write_text(final_html, encoding="utf-8")

    # 6. Run built-in self-check
    check = self_check_html(final_html, inlined_slides, img_stats)

    return {
        "ok": check["ok"],
        "title": parsed["title"],
        "out_path": str(out_file),
        "out_size_bytes": out_file.stat().st_size,
        "out_size_kb": round(out_file.stat().st_size / 1024.0, 1),
        "template_path": str(resolved_template),
        "pptx": pptx_meta,
        "slides": check["slides"],
        "quizzes": check["quizzes"],
        "widgets": check["widgets"],
        "inlined_images": check["inlined_images"],
        "already_data_uri_images": check["already_data_uri_images"],
        "unresolved_images": check["unresolved_images"],
        "blocked_images": check["blocked_images"],
        "leftover_markers": check["leftover_markers"],
        "external_urls": check["external_urls"],
        "warnings": check["warnings"],
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Zero-dependency Python 3 stdlib builder for Interactive Slides v5.2 offline HTML5 decks."
    )
    parser.add_argument("--content", required=True, help="Path to 3-marker content file (.md/.txt/.html)")
    parser.add_argument(
        "--template",
        default=None,
        help="Path to TEMPLATE-offline.html (auto-discovered relative to script if omitted)",
    )
    parser.add_argument("--out", required=True, help="Output offline HTML file path")
    parser.add_argument(
        "--pptx",
        default=None,
        help="Optional .pptx path to extract ppt/media/* images, or 'auto' to auto-discover in /mnt/data or CWD",
    )
    parser.add_argument(
        "--images-dir",
        default=None,
        help="Optional local directory containing image files to inline",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit non-zero if any self-check warning or unresolved image remains",
    )
    args = parser.parse_args(argv)

    try:
        summary = build_web_deck(
            content_path=Path(args.content),
            out_path=Path(args.out),
            template_path=Path(args.template) if args.template else None,
            pptx_path=args.pptx,
            images_dir=Path(args.images_dir) if args.images_dir else None,
        )
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print(json.dumps(summary, ensure_ascii=False, indent=2))

    if summary["unresolved_images"]:
        print(
            f"WARNING: {len(summary['unresolved_images'])} unresolved <img src> reference(s) remain in output HTML: "
            + ", ".join(summary["unresolved_images"]),
            file=sys.stderr,
        )
    if summary["blocked_images"]:
        print(
            f"WARNING: {len(summary['blocked_images'])} path-traversal image reference(s) were BLOCKED: "
            + ", ".join(summary["blocked_images"]),
            file=sys.stderr,
        )
    if summary["leftover_markers"]:
        print(
            "WARNING: Leftover template/content markers detected: " + ", ".join(summary["leftover_markers"]),
            file=sys.stderr,
        )
    if summary["external_urls"]:
        print(
            "WARNING: External http(s) URLs detected in script/link/img: " + ", ".join(summary["external_urls"]),
            file=sys.stderr,
        )

    if args.strict and (not summary["ok"] or summary["unresolved_images"]):
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
