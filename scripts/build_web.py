#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_web.py — Zero-dependency Python 3 stdlib offline deck builder for
ChatGPT Code Interpreter, Gemini Python Sandbox, and local cross-platform use
(Interactive Slides v6.0.0).

Uses ONLY Python 3 standard library modules (NO python-pptx, NO Pillow, NO pip).

CLI:
  python3 build_web.py \\
    --content <content.md|txt> [<part2.md> ...] \\
    [--parts <part2.md> ...] \\
    [--template <TEMPLATE-offline.html>] \\
    --out <deck.html> \\
    [--pptx <file.pptx|auto>] \\
    [--images-dir <dir>] \\
    [--profile <auto|general|hvhq>] \\
    [--pack <auto|all|none|dtso|universal|dtso,universal>] \\
    [--logo <auto|none|hvhq|path>] \\
    [--logo-alt <text>] \\
    [--lang <bcp47>] \\
    [--no-katex] \\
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
import unicodedata
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any
from urllib.parse import unquote

# Ensure UTF-8 stdout/stderr on Windows consoles
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

MAX_ZIP_ENTRIES = 5000
MAX_ZIP_UNCOMPRESSED_BYTES = 200 * 1024 * 1024  # 200 MB
MAX_XML_ENTRY_BYTES = 5 * 1024 * 1024  # 5 MB per XML entry
MAX_LOGO_BYTES = 10 * 1024 * 1024  # 10 MB max custom logo size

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

DTSO_WIDGET_IDS: tuple[str, ...] = (
    "gate-simulator",
    "truth-table",
    "timing-diagram",
    "circuit-builder",
    "combined-circuit",
    "kmap",
    "number-converter",
    "code-converter",
    "boolean-demo",
    "boolean-steps",
    "ic-pinout",
    "gate-conversion",
    "conversion-exercise",
    "tt-exercise",
    "td-exercise",
    "ff-simulator",
    "counter-simulator",
)
DTSO_WIDGET_ID_SET: frozenset[str] = frozenset(DTSO_WIDGET_IDS)

UNIVERSAL_WIDGET_IDS: tuple[str, ...] = (
    "match-order",
    "diagram-hotspot",
    "branching-scenario",
    "parametric-plot",
)
UNIVERSAL_WIDGET_ID_SET: frozenset[str] = frozenset(UNIVERSAL_WIDGET_IDS)
VALID_PACK_TOKENS: frozenset[str] = frozenset(("auto", "all", "none", "dtso", "universal"))

DTSO_LEGACY_CLASSES: tuple[str, ...] = (
    "gate-sim",
    "truth-table-widget",
    "timing-diagram-widget",
    "timing-diagram",
    "circuit-builder",
    "circuit-demo",
    "combined-circuit",
    "karnaugh-map",
    "number-converter",
    "code-converter",
    "boolean-demo",
    "boolean-steps",
    "ic-pinout",
    "gate-conversion",
    "conversion-exercise",
    "tt-exercise",
    "td-exercise",
    "truth-table-exercise",
    "timing-diagram-exercise",
    "ff-simulator",
    "counter-simulator",
)
DTSO_LEGACY_CLASS_SET: frozenset[str] = frozenset(DTSO_LEGACY_CLASSES)

MARKER_RE = re.compile(r"@@(META|TITLE|THEME_OVERRIDE|SLIDES)@@")
TEMPLATE_PLACEHOLDER_RE = re.compile(r"\{\{(TITLE|THEME_OVERRIDE|SLIDES)\}\}")
LEFTOVER_MARKER_RE = re.compile(
    r"\{\{(?:TITLE|THEME_OVERRIDE|SLIDES|LOGO_HTML|LANG|BODY_CLASS)\}\}|@@(?:META|TITLE|THEME_OVERRIDE|SLIDES|QUIZ_ENGINE)@@"
)
BCP47_RE = re.compile(r"^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$")
MATH_DELIMITER_RE = re.compile(r"(?:\\\(|\\\[|\$\$|data-katex(?!-asset)\b)", re.IGNORECASE)
HVHQ_CONTEXT_RE = re.compile(
    r"(?:học\s+viện\s+hải\s+quân|\bhvhq\b|hvhq-logo|(?:^|[^A-Za-z0-9_])cđr\s*1(?![0-9]))",
    re.IGNORECASE,
)

_HTML_WS = frozenset(" \t\n\r\f")
COMMENT_END_RE = re.compile(r"--!?>")
RAW_SCRIPT_CLOSE_RE = re.compile(r"</script(?:[\s/][^>]*)?>", re.IGNORECASE)
RAW_STYLE_CLOSE_RE = re.compile(r"</style(?:[\s/][^>]*)?>", re.IGNORECASE)
DANGEROUS_URI_ATTRS = frozenset(("href", "xlink:href", "src", "action", "formaction", "data", "poster"))
DANGEROUS_URI_SCHEME_RE = re.compile(r"^(?:javascript|vbscript):", re.IGNORECASE)
DANGEROUS_DATA_URI_RE = re.compile(r"^data:(?:text/html|application/xhtml)", re.IGNORECASE)
FORBIDDEN_SLIDE_TAGS = frozenset(("script", "iframe", "object", "embed", "base"))

# Quote-aware HTML patterns (aligned with scripts/build.mjs & scripts/validate.mjs)
TAG_ATTRS_PATTERN = r'(?:"[^"]*"|\'[^\']*\'|[^>"\'])*'
BLOCK_SKIP_RE = re.compile(
    rf"(<!--[\s\S]*?-->|<script\b{TAG_ATTRS_PATTERN}>[\s\S]*?</script\s*>|<style\b{TAG_ATTRS_PATTERN}>[\s\S]*?</style\s*>)",
    re.IGNORECASE,
)
IMG_TAG_RE = re.compile(rf"<img\b({TAG_ATTRS_PATTERN})>", re.IGNORECASE)
OPEN_TAG_RE = re.compile(rf"<([a-zA-Z][a-zA-Z0-9:-]*)\b({TAG_ATTRS_PATTERN})>")
ATTR_PAIR_RE = re.compile(
    r"""([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?"""
)
ATTR_REPLACE_RE = re.compile(
    r"""(\s*)([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?"""
)
EXTERNAL_URL_RE = re.compile(r"^(?:https?:)?//", re.IGNORECASE)
CSS_URL_RE = re.compile(r"""url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)""", re.IGNORECASE)
CSS_IMPORT_RE = re.compile(
    r"""@import\s+(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s;)]+))""",
    re.IGNORECASE,
)
DTD_FORBIDDEN_RE = re.compile(r"<!\s*(?:DOCTYPE|ENTITY)\b", re.IGNORECASE)
XML_ENCODING_RE = re.compile(r"""encoding\s*=\s*["']([a-zA-Z0-9._-]+)["']""", re.IGNORECASE)
EVENT_HANDLER_ATTR_RE = re.compile(r"^on[a-z]+$", re.IGNORECASE)
H1_RE = re.compile(rf"<h1\b{TAG_ATTRS_PATTERN}>([\s\S]*?)</h1\s*>", re.IGNORECASE)

SVG_FORBIDDEN_ELEMENT_RE = re.compile(
    r"<\s*(?:script|foreignobject|iframe|object|embed)\b",
    re.IGNORECASE,
)
SVG_EVENT_HANDLER_RE = re.compile(r"\bon[a-z]+\s*=", re.IGNORECASE)
SVG_DANGEROUS_SCHEME_RE = re.compile(r"(?:javascript|vbscript)\s*:", re.IGNORECASE)
SVG_DANGEROUS_DATA_RE = re.compile(r"data\s*:\s*(?:text/html|application/xhtml)", re.IGNORECASE)
SVG_URL_ATTR_RE = re.compile(
    r"""(?:^|[\s<"'/;])(xlink:href|href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))""",
    re.IGNORECASE,
)

# Side registry of unsafe SVGs detected by load_images_dir(), keyed by resolved root Path
_BLOCKED_DIR_SVGS: dict[Path, set[str]] = {}


def _find_html_comment_end(text: str, start: int) -> int:
    """Given index at '<!--', return exclusive end index per HTML5 comment rules."""
    n = len(text)
    body_start = start + 4
    if body_start >= n:
        return n
    if text[body_start] == ">":
        return body_start + 1
    if text.startswith("->", body_start):
        return body_start + 2
    m = COMMENT_END_RE.search(text, body_start)
    return m.end() if m else n


def strip_html_comments(text: str) -> str:
    """Strip HTML5 comments including abrupt (<!-->, <!--->, --!>) and unclosed (<!--) comments in O(N)."""
    s = str(text or "")
    out: list[str] = []
    i = 0
    n = len(s)
    while i < n:
        idx = s.find("<!--", i)
        if idx == -1:
            out.append(s[i:])
            break
        out.append(s[i:idx])
        i = _find_html_comment_end(s, idx)
    return "".join(out)


def scan_html_tags(html_text: str, skip_raw_text: bool = True) -> list[dict[str, Any]]:
    """
    Deterministic O(N) HTML5 tag tokenizer.
    - Skips HTML5 comments (<!-->, <!--->, <!--...--!?>, unclosed <!--) and <!...>/<?...>.
    - Tokenizes <tag ...> and </tag> using an HTML5 attribute loop:
      * skips whitespace and '/' between attributes (catching <img/onerror=...> and <img alt="a"onerror=...>)
      * reads quoted "..."/'...' ONLY if first non-ws char after '=' is a quote
      * reads unquoted values until whitespace or '>' (defeating <img title=a"b src=x alt="a" onerror=...>)
    - Emits {tag, is_close, attrs, attr_entries, start, end}.
    - When skip_raw_text=True and opening <script>/<style>, skips to matching </script\\s*>/</style\\s*>.
    """
    s = str(html_text or "")
    n = len(s)
    tokens: list[dict[str, Any]] = []
    i = 0

    while i < n:
        lt = s.find("<", i)
        if lt == -1:
            break

        if s.startswith("<!--", lt):
            i = _find_html_comment_end(s, lt)
            continue

        if lt + 1 >= n:
            break

        nxt = s[lt + 1]
        if nxt in ("!", "?"):
            gt = s.find(">", lt + 2)
            i = gt + 1 if gt != -1 else n
            continue

        is_close = nxt == "/"
        pos = lt + 2 if is_close else lt + 1
        if pos >= n or not (s[pos].isascii() and s[pos].isalpha()):
            i = lt + 1
            continue

        tag_start = pos
        while pos < n and s[pos] not in _HTML_WS and s[pos] not in (">", "/"):
            pos += 1
        tag_name = s[tag_start:pos].lower()

        attrs: dict[str, str] = {}
        attr_entries: list[tuple[str, str]] = []
        closed_tag = False

        while pos < n:
            while pos < n and (s[pos] in _HTML_WS or s[pos] == "/"):
                pos += 1
            if pos >= n:
                break
            if s[pos] == ">":
                pos += 1
                closed_tag = True
                break

            name_start = pos
            if s[pos] == "=":
                pos += 1
            while pos < n and s[pos] not in _HTML_WS and s[pos] not in ("=", ">", "/"):
                pos += 1
            attr_name = s[name_start:pos].lower()

            while pos < n and s[pos] in _HTML_WS:
                pos += 1

            attr_val = ""
            if pos < n and s[pos] == "=":
                pos += 1
                while pos < n and s[pos] in _HTML_WS:
                    pos += 1
                if pos >= n:
                    break
                ch = s[pos]
                if ch == '"' or ch == "'":
                    pos += 1
                    close_q = s.find(ch, pos)
                    if close_q == -1:
                        pos = n
                        break
                    attr_val = s[pos:close_q]
                    pos = close_q + 1
                elif ch != ">":
                    val_start = pos
                    while pos < n and s[pos] not in _HTML_WS and s[pos] != ">":
                        pos += 1
                    attr_val = s[val_start:pos]

            if attr_name:
                attr_entries.append((attr_name, attr_val))
                attrs.setdefault(attr_name, attr_val)

        if not closed_tag:
            i = n
            break

        tokens.append(
            {
                "tag": tag_name,
                "is_close": is_close,
                "attrs": attrs,
                "attr_entries": attr_entries,
                "start": lt,
                "end": pos,
            }
        )

        if skip_raw_text and not is_close and tag_name in ("script", "style"):
            close_re = RAW_SCRIPT_CLOSE_RE if tag_name == "script" else RAW_STYLE_CLOSE_RE
            cm = close_re.search(s, pos)
            i = cm.end() if cm else n
        else:
            i = pos

    return tokens


def _normalize_uri_for_scheme_check(raw_val: str) -> str:
    decoded = html.unescape(str(raw_val or ""))
    return re.sub(r"[\x00-\x20]+", "", decoded)


def unwrap_outer_code_fence(raw: str, allow_section_only: bool = False) -> str:
    """Strip an outer markdown code fence only if the entire payload is fenced and contains @@ markers (or <section> when allowed)."""
    text = str(raw or "").lstrip("\ufeff")
    trimmed = text.strip()
    if trimmed.startswith("```") and trimmed.endswith("```"):
        first_nl = trimmed.find("\n")
        last_fence = trimmed.rfind("```")
        if first_nl != -1 and last_fence > first_nl:
            inner = trimmed[first_nl + 1 : last_fence]
            if MARKER_RE.search(inner) or (allow_section_only and re.search(r"<section\b", inner, re.IGNORECASE)):
                return inner
    return text


def parse_markers(raw_content: str) -> dict[str, Any]:
    """
    Order-independent single-pass parser for @@META@@ (optional), @@TITLE@@,
    @@THEME_OVERRIDE@@, and @@SLIDES@@.
    Mirrors scripts/build.mjs::parseMarkers. Raises ValueError if @@SLIDES@@ is
    missing/empty or if @@META@@ contains invalid JSON.
    """
    text = unwrap_outer_code_fence(raw_content)
    matches = list(MARKER_RE.finditer(text))

    sections: dict[str, str] = {
        "META": "",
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

    meta: dict[str, Any] = {}
    if "META" in found_set and sections["META"]:
        meta_raw = sections["META"].strip()
        if meta_raw.startswith("```") and meta_raw.endswith("```"):
            first_nl = meta_raw.find("\n")
            last_fence = meta_raw.rfind("```")
            if first_nl != -1 and last_fence > first_nl:
                meta_raw = meta_raw[first_nl + 1 : last_fence].strip()
        if meta_raw:
            try:
                parsed_meta = json.loads(meta_raw)
            except json.JSONDecodeError as exc:
                raise ValueError(
                    f"Invalid JSON in @@META@@ marker: {exc.msg} (line {exc.lineno}, col {exc.colno})."
                ) from exc
            if not isinstance(parsed_meta, dict):
                raise ValueError(
                    'Invalid @@META@@ marker: expected a JSON object (e.g. {"lang":"en","profile":"general"}).'
                )
            meta = parsed_meta

    if not sections["TITLE"]:
        h1_match = H1_RE.search(sections["SLIDES"])
        if h1_match:
            clean_h1 = re.sub(r"<[^>]+>", "", h1_match.group(1))
            sections["TITLE"] = re.sub(r"\s+", " ", clean_h1).strip() or "Bài giảng tương tác"
        else:
            sections["TITLE"] = "Bài giảng tương tác"

    return {
        "meta": meta,
        "title": sections["TITLE"],
        "theme_override": sections["THEME_OVERRIDE"],
        "slides": sections["SLIDES"],
        "found_markers": found,
    }


def merge_content_parts(raw_parts: list[str]) -> dict[str, Any]:
    """
    Merge 1 or more marker content parts into a single parsed content dictionary.
    - Part 1 is parsed with parse_markers().
    - Parts 2..N append @@SLIDES@@ (or unwrapped raw <section> HTML if no @@SLIDES@@ marker)
      and concatenate any @@THEME_OVERRIDE@@ CSS.
    """
    if not raw_parts:
        raise ValueError("At least one content part is required.")

    base = parse_markers(raw_parts[0])
    theme_chunks: list[str] = [base["theme_override"]] if base.get("theme_override") else []
    slide_chunks: list[str] = [base["slides"]]

    for idx, raw_part in enumerate(raw_parts[1:], start=2):
        unwrapped = unwrap_outer_code_fence(raw_part, allow_section_only=True).strip()
        if not unwrapped:
            raise ValueError(f"Content part #{idx} is empty.")

        if MARKER_RE.search(unwrapped):
            parsed_part = parse_markers(unwrapped)
            part_slides = parsed_part["slides"].strip()
            part_theme = (parsed_part.get("theme_override") or "").strip()
        else:
            if not re.search(r"<section\b", unwrapped, re.IGNORECASE):
                raise ValueError(
                    f"Content part #{idx} must contain @@SLIDES@@ marker or at least one <section> tag."
                )
            part_slides = unwrapped
            part_theme = ""

        if part_slides:
            slide_chunks.append(part_slides)
        if part_theme:
            theme_chunks.append(part_theme)

    return {
        "meta": base["meta"],
        "title": base["title"],
        "theme_override": "\n".join(theme_chunks),
        "slides": "\n".join(slide_chunks),
        "found_markers": base["found_markers"],
        "parts_count": len(raw_parts),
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


def _replace_img_src_attr_checked(tag_html: str, new_src: str) -> tuple[str, bool]:
    """Replace ONLY the exact `src` attribute on an `<img ...>` tag using deterministic HTML5 attr scan."""
    hdr = re.match(r"^<img(?=\s|/|>)", tag_html, re.IGNORECASE)
    if not hdr:
        return tag_html, False

    s = tag_html
    n = len(s)
    pos = hdr.end()
    while pos < n:
        while pos < n and (s[pos] in _HTML_WS or s[pos] == "/"):
            pos += 1
        if pos >= n or s[pos] == ">":
            break

        name_start = pos
        if s[pos] == "=":
            pos += 1
        while pos < n and s[pos] not in _HTML_WS and s[pos] not in ("=", ">", "/"):
            pos += 1
        orig_name = s[name_start:pos]
        attr_name = orig_name.lower()

        while pos < n and s[pos] in _HTML_WS:
            pos += 1

        val_end = pos
        if pos < n and s[pos] == "=":
            pos += 1
            while pos < n and s[pos] in _HTML_WS:
                pos += 1
            if pos < n:
                ch = s[pos]
                if ch == '"' or ch == "'":
                    pos += 1
                    close_q = s.find(ch, pos)
                    if close_q == -1:
                        return tag_html, False
                    pos = close_q + 1
                    val_end = pos
                elif ch != ">":
                    while pos < n and s[pos] not in _HTML_WS and s[pos] != ">":
                        pos += 1
                    val_end = pos
                    # Preserve trailing '/>' on unquoted self-closing <img src=sub/pic.png/>
                    if pos < n and s[pos] == ">" and val_end > name_start and s[val_end - 1] == "/":
                        val_end -= 1
                else:
                    val_end = pos

        if attr_name == "src":
            sep = "" if (name_start > hdr.end() and s[name_start - 1] in _HTML_WS) else " "
            updated = s[:name_start] + sep + f'{orig_name}="{new_src}"' + s[val_end:]
            return updated, True

    return tag_html, False


def replace_img_src_attr(tag_html: str, new_src: str) -> str:
    """Replace ONLY the exact `src` attribute on an `<img ...>` tag, preserving `data-src` and others."""
    updated, _replaced = _replace_img_src_attr_checked(tag_html, new_src)
    return updated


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


def _normalize_image_key(raw_path: str) -> str:
    """Normalize an image path/filename for lookup: URL-unquote, POSIX slashes, Unicode NFC, lowercase."""
    text = unquote(str(raw_path or "")).strip().replace("\\", "/")
    while text.startswith("./"):
        text = text[2:]
    return unicodedata.normalize("NFC", text).lower()


def _has_forbidden_dtd(raw_bytes: bytes) -> bool:
    """Detect <!DOCTYPE or <!ENTITY in raw ASCII/UTF-8 bytes as well as UTF-16/UTF-32/declared encodings."""
    if not raw_bytes:
        return False

    raw_upper = raw_bytes.upper()
    if b"<!ENTITY" in raw_upper or b"<!DOCTYPE" in raw_upper:
        return True

    # NUL-stripped quick check catches UTF-16LE/BE & UTF-32LE/BE even without BOM or with odd padding
    if b"\x00" in raw_bytes:
        stripped = raw_bytes.replace(b"\x00", b"")
        stripped_upper = stripped.upper()
        if b"<!ENTITY" in stripped_upper or b"<!DOCTYPE" in stripped_upper:
            return True

    decoded_views: list[str] = []
    if raw_bytes.startswith((b"\xff\xfe\x00\x00", b"\x00\x00\xfe\xff")):
        decoded_views.append(raw_bytes.decode("utf-32", errors="ignore"))
    elif raw_bytes.startswith((b"\xff\xfe", b"\xfe\xff")):
        decoded_views.append(raw_bytes.decode("utf-16", errors="ignore"))
    elif b"\x00" in raw_bytes:
        for enc in ("utf-16-le", "utf-16-be", "utf-32-le", "utf-32-be"):
            try:
                decoded_views.append(raw_bytes.decode(enc, errors="ignore"))
            except LookupError:
                pass
    decoded_views.append(raw_bytes.decode("utf-8", errors="ignore"))

    # Also check any XML-declared encoding (e.g. iso-8859-1, utf-16le, etc.)
    extra_encs: set[str] = set()
    for view in decoded_views:
        if DTD_FORBIDDEN_RE.search(view):
            return True
        m_enc = XML_ENCODING_RE.search(view[:512])
        if m_enc:
            extra_encs.add(m_enc.group(1).strip().lower())

    for enc in extra_encs:
        if enc in ("utf-8", "utf8", "utf-16", "utf-16-le", "utf-16-be", "utf-32", "utf-32-le", "utf-32-be"):
            continue
        try:
            if DTD_FORBIDDEN_RE.search(raw_bytes.decode(enc, errors="ignore")):
                return True
        except (LookupError, UnicodeError):
            continue

    return False


def _safe_parse_xml(raw_bytes: bytes) -> ET.Element | None:
    """Parse OOXML bytes safely with stdlib ElementTree, rejecting DTD/ENTITY across UTF-8 & UTF-16/32."""
    if _has_forbidden_dtd(raw_bytes):
        return None
    try:
        return ET.fromstring(raw_bytes)
    except ET.ParseError:
        return None


def _svg_views(raw_bytes: bytes) -> list[str]:
    """Decode raw SVG bytes across UTF-8, NUL-stripped ASCII/UTF-8, UTF-16LE/BE, UTF-32, and declared encoding."""
    if not raw_bytes:
        return []
    views: list[str] = []
    seen: set[str] = set()

    def _add(val: str) -> None:
        if val and val not in seen:
            seen.add(val)
            views.append(val)

    _add(raw_bytes.decode("utf-8", errors="ignore"))
    if b"\x00" in raw_bytes:
        _add(raw_bytes.replace(b"\x00", b"").decode("utf-8", errors="ignore"))

    for enc in ("utf-16", "utf-16-le", "utf-16-be", "utf-32", "utf-32-le", "utf-32-be"):
        try:
            _add(raw_bytes.decode(enc, errors="ignore"))
        except (LookupError, UnicodeError):
            continue

    extra_encs: set[str] = set()
    for view in list(views):
        m_enc = XML_ENCODING_RE.search(view[:512])
        if m_enc:
            extra_encs.add(m_enc.group(1).strip().lower())
    for enc in extra_encs:
        if enc in ("utf-8", "utf8", "utf-16", "utf-16-le", "utf-16-be", "utf-32", "utf-32-le", "utf-32-be"):
            continue
        try:
            _add(raw_bytes.decode(enc, errors="ignore"))
        except (LookupError, UnicodeError):
            continue

    return views


def is_safe_svg_bytes(raw_bytes: bytes) -> tuple[bool, str]:
    """
    Validate SVG bytes across multiple encodings.
    Rejects DTD/ENTITY, <script>/<foreignObject>/<iframe>/<object>/<embed>, inline on*= handlers,
    javascript:/vbscript:/data:text/html schemes, and external URLs in href/xlink:href/src/CSS url()/@import,
    while preserving standard xmlns="http://www.w3.org/2000/svg" and xmlns:xlink="http://www.w3.org/1999/xlink".
    """
    for view in _svg_views(raw_bytes):
        if DTD_FORBIDDEN_RE.search(view):
            return False, "contains forbidden <!DOCTYPE> or <!ENTITY> declaration"
        if SVG_FORBIDDEN_ELEMENT_RE.search(view):
            return False, "contains forbidden <script>/<foreignObject>/<iframe>/<object>/<embed> element"
        if SVG_EVENT_HANDLER_RE.search(view):
            return False, "contains inline on*= event handler"
        if SVG_DANGEROUS_SCHEME_RE.search(view):
            return False, "contains javascript: or vbscript: URI"
        if SVG_DANGEROUS_DATA_RE.search(view):
            return False, "contains data:text/html or data:application/xhtml URI"

        for tok in scan_html_tags(view, skip_raw_text=False):
            if tok["is_close"]:
                continue
            tname = tok["tag"]
            if tname in ("script", "foreignobject", "iframe", "object", "embed"):
                return False, f"contains forbidden <{tname}> element"
            for an, av in tok["attr_entries"]:
                if EVENT_HANDLER_ATTR_RE.match(an):
                    return False, f"contains inline event handler {an}="
                if an in ("href", "xlink:href", "src"):
                    norm_av = _normalize_uri_for_scheme_check(av)
                    if EXTERNAL_URL_RE.match(norm_av):
                        return False, f"contains external URL in SVG {an}"
                    if DANGEROUS_URI_SCHEME_RE.match(norm_av) or DANGEROUS_DATA_URI_RE.match(norm_av):
                        return False, f"contains dangerous URI scheme in SVG {an}"

        for m in SVG_URL_ATTR_RE.finditer(view):
            attr_name = m.group(1).lower()
            raw_val = m.group(2) if m.group(2) is not None else (
                m.group(3) if m.group(3) is not None else (m.group(4) or "")
            )
            norm_val = _normalize_uri_for_scheme_check(raw_val)
            if EXTERNAL_URL_RE.match(norm_val):
                return False, f"contains external URL in SVG {attr_name}"
            if DANGEROUS_URI_SCHEME_RE.match(norm_val) or DANGEROUS_DATA_URI_RE.match(norm_val):
                return False, f"contains dangerous URI scheme in SVG {attr_name}"

        for css_source in (view, html.unescape(view)):
            for um in CSS_URL_RE.finditer(css_source):
                raw_u = um.group(1) or um.group(2) or um.group(3) or ""
                norm_u = _normalize_uri_for_scheme_check(raw_u).strip("\"'")
                if EXTERNAL_URL_RE.match(norm_u):
                    return False, "contains external URL in SVG CSS url()"
                if DANGEROUS_URI_SCHEME_RE.match(norm_u) or DANGEROUS_DATA_URI_RE.match(norm_u):
                    return False, "contains dangerous URI in SVG CSS url()"
            for im in CSS_IMPORT_RE.finditer(css_source):
                raw_imp = im.group(1) or im.group(2) or im.group(3) or ""
                norm_imp = _normalize_uri_for_scheme_check(raw_imp).strip("\"'")
                if EXTERNAL_URL_RE.match(norm_imp):
                    return False, "contains external URL in SVG CSS @import"
                if DANGEROUS_URI_SCHEME_RE.match(norm_imp) or DANGEROUS_DATA_URI_RE.match(norm_imp):
                    return False, "contains dangerous URI in SVG CSS @import"

    return True, ""


def assert_safe_svg_bytes(raw_bytes: bytes, label: str = "svg") -> None:
    """Raise ValueError if raw SVG bytes fail multi-encoding security checks."""
    ok, reason = is_safe_svg_bytes(raw_bytes)
    if not ok:
        raise ValueError(f"Unsafe SVG rejected ({label}): {reason}")


def _resolve_ooxml_target(base_dir: str, target: str) -> str:
    """Resolve an OOXML relationship Target relative to base_dir into a normalized POSIX ZIP path."""
    t = unquote(str(target or "")).replace("\\", "/").strip()
    if not t:
        return ""
    if t.startswith("/"):
        return posixpath.normpath(t.lstrip("/"))
    return posixpath.normpath(posixpath.join(base_dir, t))


def _natural_id_key(rid: str) -> tuple[int, str]:
    m = re.search(r"(\d+)$", rid)
    return (int(m.group(1)) if m else 10**9, rid)


def _read_zip_bounded(
    zf: zipfile.ZipFile,
    member: str | zipfile.ZipInfo,
    budget_remaining: int,
    max_bytes: int | None = None,
) -> bytes:
    """Read a ZIP member in bounded chunks, enforcing per-entry and cumulative uncompressed byte caps."""
    limit = budget_remaining if max_bytes is None else min(budget_remaining, max_bytes)
    if limit < 0:
        limit = 0
    member_name = member.filename if isinstance(member, zipfile.ZipInfo) else str(member)
    chunks: list[bytes] = []
    total = 0
    chunk_size = 65536
    with zf.open(member, "r") as fh:
        while True:
            to_read = min(chunk_size, limit + 1 - total)
            if to_read <= 0:
                break
            chunk = fh.read(to_read)
            if not chunk:
                break
            chunks.append(chunk)
            total += len(chunk)
            if total > limit:
                cap_desc = (
                    f"{max_bytes} bytes per entry"
                    if max_bytes is not None and max_bytes <= budget_remaining
                    else f"{MAX_ZIP_UNCOMPRESSED_BYTES} bytes total"
                )
                raise ValueError(
                    f"PPTX ZIP safety limit exceeded while reading {member_name} (> {cap_desc})."
                )
    return b"".join(chunks)


def _discover_pptx_slide_order(
    zf: zipfile.ZipFile,
    name_map: dict[str, str],
    budget_state: list[int] | None = None,
) -> list[tuple[int, str, int]]:
    """
    Return ordered list of (presentation_slide_num, slide_xml_zip_path_lower, file_slide_num).
    Uses ppt/presentation.xml + ppt/_rels/presentation.xml.rels when present (via bounded reads),
    falling back to numeric sorting of ppt/slides/slideN.xml / slideN.xml.rels.
    """
    if budget_state is None:
        budget_state = [MAX_ZIP_UNCOMPRESSED_BYTES]

    ordered: list[tuple[int, str, int]] = []
    pres_key = "ppt/presentation.xml"
    pres_rels_key = "ppt/_rels/presentation.xml.rels"

    if pres_key in name_map and pres_rels_key in name_map:
        pres_bytes = _read_zip_bounded(
            zf, name_map[pres_key], budget_state[0], max_bytes=MAX_XML_ENTRY_BYTES
        )
        budget_state[0] -= len(pres_bytes)
        rels_bytes = _read_zip_bounded(
            zf, name_map[pres_rels_key], budget_state[0], max_bytes=MAX_XML_ENTRY_BYTES
        )
        budget_state[0] -= len(rels_bytes)
        pres_root = _safe_parse_xml(pres_bytes)
        rels_root = _safe_parse_xml(rels_bytes)
        if pres_root is not None and rels_root is not None:
            rid_to_target: dict[str, str] = {}
            for rel in rels_root.iter():
                if rel.tag.endswith("Relationship"):
                    rid = rel.get("Id")
                    target = rel.get("Target")
                    if rid and target and (rel.get("TargetMode") or "").lower() != "external":
                        rid_to_target[rid] = _normalize_image_key(_resolve_ooxml_target("ppt", target))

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


class _ImageMap(dict):
    """dict subclass carrying optional blocked_svg_keys metadata without altering dict/tuple signatures."""

    def __init__(self, *args: Any, blocked_svg_keys: set[str] | None = None, **kwargs: Any) -> None:
        super().__init__(*args, **kwargs)
        self.blocked_svg_keys: set[str] = set(blocked_svg_keys or ())


def extract_pptx_media(pptx_path: Path) -> tuple[dict[str, str], dict[str, Any]]:
    """
    Extract all supported ppt/media/* images from a .pptx ZIP archive using Python stdlib only.
    Enforces ZIP safety limits (<= 5000 entries, <= 200 MB uncompressed total, <= 5 MB per XML)
    and multi-encoding SVG sanitization (unsafe SVGs are excluded and recorded in meta['blocked_svg_keys']).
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

        budget_state = [MAX_ZIP_UNCOMPRESSED_BYTES]
        name_map: dict[str, str] = {}
        media_by_path: dict[str, tuple[str, str, int, str]] = {}
        unsafe_media_by_path: dict[str, str] = {}
        blocked_svg_keys: set[str] = set()
        image_map = _ImageMap()
        gif_count = 0

        for info in infos:
            norm = posixpath.normpath(info.filename.replace("\\", "/")).lstrip("/")
            low = _normalize_image_key(norm)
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

            raw_bytes = _read_zip_bounded(zf, info, budget_state[0])
            budget_state[0] -= len(raw_bytes)
            low_base = _normalize_image_key(base)

            if ext == "svg":
                ok_svg, _reason = is_safe_svg_bytes(raw_bytes)
                if not ok_svg:
                    unsafe_media_by_path[low] = ext
                    blocked_svg_keys.update(
                        {
                            low_base,
                            low,
                            f"media/{low_base}",
                            f"images/{low_base}",
                            f"img/{low_base}",
                        }
                    )
                    continue

            b64 = base64.b64encode(raw_bytes).decode("ascii")
            data_uri = f"data:{mime};base64,{b64}"
            if ext == "gif":
                gif_count += 1

            media_by_path[low] = (ext, data_uri, len(raw_bytes), base)

            # Raw media basename & path aliases (NFC + lowercase)
            image_map[low_base] = data_uri
            image_map[low] = data_uri
            image_map[f"media/{low_base}"] = data_uri
            image_map[f"images/{low_base}"] = data_uri
            image_map[f"img/{low_base}"] = data_uri

        # Build slide-indexed aliases (slide-NN-img-MM.ext) using bounded XML reads
        slide_aliases_created = 0
        slides = _discover_pptx_slide_order(zf, name_map, budget_state=budget_state)

        for slide_num, slide_xml_low, file_num in slides:
            slide_base = posixpath.basename(slide_xml_low)
            rels_low = f"ppt/slides/_rels/{slide_base}.rels"
            if rels_low not in name_map:
                continue

            rels_bytes = _read_zip_bounded(
                zf, name_map[rels_low], budget_state[0], max_bytes=MAX_XML_ENTRY_BYTES
            )
            budget_state[0] -= len(rels_bytes)
            rels_root = _safe_parse_xml(rels_bytes)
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
                resolved = _normalize_image_key(_resolve_ooxml_target("ppt/slides", target))
                if resolved in media_by_path or resolved in unsafe_media_by_path:
                    rid_to_media[rid] = resolved

            if not rid_to_media:
                continue

            # Walk slide XML in document order so <p:pic>, <a:blipFill>, <v:imagedata>, and groups align
            ordered_media: list[str] = []
            seen_rids: set[str] = set()
            if slide_xml_low in name_map:
                slide_bytes = _read_zip_bounded(
                    zf, name_map[slide_xml_low], budget_state[0], max_bytes=MAX_XML_ENTRY_BYTES
                )
                budget_state[0] -= len(slide_bytes)
                slide_root = _safe_parse_xml(slide_bytes)
                if slide_root is not None:
                    for elem in slide_root.iter():
                        rid = elem.get(REL_EMBED_ATTR)
                        if not rid:
                            for k, v in elem.attrib.items():
                                if k.endswith("}embed") or k == "r:embed":
                                    rid = v
                                    break
                        if not rid and elem.tag.lower().endswith("imagedata"):
                            rid = elem.get(REL_ID_ATTR) or elem.get("r:id")
                            if not rid:
                                for k, v in elem.attrib.items():
                                    if k.endswith("}id") or k == "r:id":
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
                if media_low in unsafe_media_by_path:
                    u_ext = unsafe_media_by_path[media_low]
                    u_aliases = {
                        f"slide-{slide_num:02d}-img-{img_idx:02d}.{u_ext}",
                    }
                    if file_num != slide_num:
                        u_aliases.add(f"slide-{file_num:02d}-img-{img_idx:02d}.{u_ext}")
                    for u_alias in u_aliases:
                        blocked_svg_keys.update({u_alias, f"images/{u_alias}", f"img/{u_alias}"})
                    continue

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
                    image_map.setdefault(f"img/{alias}", data_uri)

    image_map.blocked_svg_keys = set(blocked_svg_keys)
    meta = {
        "pptx_path": str(pptx_path),
        "raw_media_count": len(media_by_path),
        "slide_aliases_count": slide_aliases_created,
        "gif_count": gif_count,
        "blocked_svg_keys": sorted(blocked_svg_keys),
    }
    return image_map, meta


def load_images_dir(
    images_dir: Path,
    blocked_keys: set[str] | None = None,
) -> tuple[dict[str, str], Path]:
    """
    Load all supported images inside images_dir with strict .is_relative_to() symlink/path guard
    and multi-encoding SVG sanitization.
    Keys are Unicode NFC normalized and lowercased so NFD/NFC Vietnamese filenames match seamlessly.
    """
    root = Path(images_dir).resolve()
    if not root.is_dir():
        raise FileNotFoundError(f"Images directory not found: {images_dir}")

    local_blocked: set[str] = set()
    dir_map = _ImageMap()
    root_name = unicodedata.normalize("NFC", root.name).lower()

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
        rel_posix = unicodedata.normalize("NFC", resolved.relative_to(root).as_posix()).lower()
        base = unicodedata.normalize("NFC", resolved.name).lower()

        if ext == "svg":
            ok_svg, _reason = is_safe_svg_bytes(raw_bytes)
            if not ok_svg:
                local_blocked.add(rel_posix)
                local_blocked.add(f"{root_name}/{rel_posix}")
                if base not in dir_map:
                    local_blocked.update({base, f"images/{base}", f"img/{base}"})
                continue

        data_uri = f"data:{mime};base64,{base64.b64encode(raw_bytes).decode('ascii')}"
        dir_map[rel_posix] = data_uri
        dir_map[f"{root_name}/{rel_posix}"] = data_uri
        dir_map.setdefault(base, data_uri)
        dir_map.setdefault(f"images/{base}", data_uri)
        dir_map.setdefault(f"img/{base}", data_uri)

    dir_map.blocked_svg_keys = set(local_blocked)
    _BLOCKED_DIR_SVGS[root] = set(local_blocked)
    if blocked_keys is not None:
        blocked_keys.update(local_blocked)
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
    blocked_svg_keys: set[str] | frozenset[str] | list[str] | tuple[str, ...] | None = None,
) -> tuple[str, dict[str, Any]]:
    """
    Replace matching local `<img ... src="...">` inside `@@SLIDES@@` with base64 data URIs.
    - Deterministic HTML5 comment-safe, skips `<script>`/`<style>` blocks via scan_html_tags().
    - Handles unquoted paths with `/` (e.g. `src=sub/pic.png` and `src=sub/pic.png/`), URL-encoded
      filenames, and NFC/NFD Vietnamese filenames cleanly.
    - Preserves `data-src` and all other attributes untouched.
    - Blocks path traversal outside `--images-dir` using `Path.is_relative_to()` and unsafe SVGs.
    """
    inlined_count = 0
    already_data_count = 0
    unresolved: list[str] = []
    blocked: list[str] = []

    effective_blocked: set[str] = {_normalize_image_key(k) for k in (blocked_svg_keys or ())}
    if hasattr(image_map, "blocked_svg_keys"):
        effective_blocked.update(
            _normalize_image_key(k) for k in getattr(image_map, "blocked_svg_keys")
        )
    if images_root is not None and images_root in _BLOCKED_DIR_SVGS:
        effective_blocked.update(_BLOCKED_DIR_SVGS[images_root])

    def _process_img_token(full_tag: str, attrs: dict[str, str]) -> str:
        nonlocal inlined_count, already_data_count
        raw_src = html.unescape(attrs.get("src") or "").strip()
        if not raw_src:
            return full_tag
        if raw_src.lower().startswith("data:"):
            already_data_count += 1
            return full_tag
        if _is_external_or_special_url(raw_src):
            return full_tag

        # Handle unquoted self-closing <img src=sub/pic.png/> where '/' was part of unquoted attr token
        if (
            raw_src.endswith("/")
            and full_tag.rstrip().endswith("/>")
            and not re.search(r"""src\s*=\s*["']""", full_tag, re.IGNORECASE)
        ):
            raw_src_clean = raw_src.rstrip("/")
        else:
            raw_src_clean = raw_src

        clean_raw = re.split(r"[?#]", raw_src_clean, maxsplit=1)[0].strip().replace("\\", "/")
        clean_unquoted = unquote(clean_raw).replace("\\", "/")
        while clean_raw.startswith("./"):
            clean_raw = clean_raw[2:]
        while clean_unquoted.startswith("./"):
            clean_unquoted = clean_unquoted[2:]

        # Strict path traversal guard (check BOTH raw and URL-unquoted paths)
        if _has_traversal_or_abs(clean_raw) or _has_traversal_or_abs(clean_unquoted):
            if images_root is not None:
                try:
                    raw_path = Path(clean_unquoted)
                    cand = (
                        raw_path.resolve()
                        if raw_path.is_absolute()
                        else (images_root / clean_unquoted).resolve()
                    )
                except OSError:
                    blocked.append(raw_src)
                    return full_tag
                if not cand.is_relative_to(images_root):
                    blocked.append(raw_src)
                    return full_tag
                ext = cand.suffix.lower().lstrip(".")
                mime = MIME_BY_EXT.get(ext)
                if cand.is_file() and mime:
                    cand_bytes = cand.read_bytes()
                    if ext == "svg" and not is_safe_svg_bytes(cand_bytes)[0]:
                        blocked.append(raw_src)
                        return full_tag
                    b64 = base64.b64encode(cand_bytes).decode("ascii")
                    updated, was_replaced = _replace_img_src_attr_checked(
                        full_tag, f"data:{mime};base64,{b64}"
                    )
                    if was_replaced:
                        inlined_count += 1
                        return updated
                else:
                    rel_key = _normalize_image_key(cand.relative_to(images_root).as_posix())
                    mapped = image_map.get(rel_key)
                    if mapped is not None:
                        updated, was_replaced = _replace_img_src_attr_checked(full_tag, mapped)
                        if was_replaced:
                            inlined_count += 1
                            return updated
                    if rel_key in effective_blocked:
                        blocked.append(raw_src)
                        return full_tag
                unresolved.append(raw_src)
                return full_tag
            blocked.append(raw_src)
            return full_tag

        # Direct lookup in loaded image_map (URL-unquoted + Unicode NFC normalized path, then basename)
        low = _normalize_image_key(clean_raw)
        data_uri = image_map.get(low)
        base = posixpath.basename(low)
        if data_uri is None:
            data_uri = image_map.get(base)
            # Unambiguous image-extension fallback (e.g. .webp/.jpg vs raw PPTX .jpeg/.png)
            if data_uri is None and "." in base:
                stem, ext = base.rsplit(".", 1)
                if ext in MIME_BY_EXT:
                    matched_uris: set[str] = set()
                    for alt_ext in MIME_BY_EXT:
                        cand_uri = image_map.get(f"{stem}.{alt_ext}")
                        if cand_uri is not None:
                            matched_uris.add(cand_uri)
                    if len(matched_uris) == 1:
                        data_uri = next(iter(matched_uris))

        if data_uri is not None:
            updated, was_replaced = _replace_img_src_attr_checked(full_tag, data_uri)
            if was_replaced:
                inlined_count += 1
                return updated

        if low in effective_blocked or base in effective_blocked:
            blocked.append(raw_src)
            return full_tag

        if images_root is not None:
            try:
                cand = (images_root / clean_unquoted).resolve()
                if (
                    cand.is_relative_to(images_root)
                    and cand.is_file()
                    and cand.suffix.lower() == ".svg"
                    and not is_safe_svg_bytes(cand.read_bytes())[0]
                ):
                    blocked.append(raw_src)
                    return full_tag
            except OSError:
                pass

        unresolved.append(raw_src)
        return full_tag

    # Transform only <img> tokens outside HTML5 comments, <script>, and <style> blocks
    parts: list[str] = []
    last_idx = 0
    for tok in scan_html_tags(slides_html, skip_raw_text=True):
        if tok["tag"] != "img" or tok["is_close"]:
            continue
        parts.append(slides_html[last_idx : tok["start"]])
        full_tag = slides_html[tok["start"] : tok["end"]]
        parts.append(_process_img_token(full_tag, tok["attrs"]))
        last_idx = tok["end"]
    parts.append(slides_html[last_idx:])

    return "".join(parts), {
        "inlined_images": inlined_count,
        "already_data_uri_images": already_data_count,
        "unresolved_images": unresolved,
        "blocked_images": blocked,
    }


def apply_template(template_html: str, values: dict[str, str]) -> str:
    """Single-pass placeholder injection (never mangles KaTeX `$$` or backslashes)."""
    return TEMPLATE_PLACEHOLDER_RE.sub(lambda m: values[m.group(1)], template_html)


def strip_sentinel_blocks(html_text: str, kind: str, name: str) -> str:
    """Remove all <!-- KIND:NAME:START -->...<!-- KIND:NAME:END --> sentinel blocks cleanly."""
    pattern = re.compile(
        rf"[ \t]*<!--\s*{re.escape(kind)}:{re.escape(name)}:START\s*-->[\s\S]*?"
        rf"<!--\s*{re.escape(kind)}:{re.escape(name)}:END\s*-->[ \t]*\r?\n?"
    )
    return pattern.sub("", str(html_text or ""))


def replace_sentinel_block(html_text: str, kind: str, name: str, replacement: str) -> tuple[str, int]:
    """Replace <!-- KIND:NAME:START -->...<!-- KIND:NAME:END --> blocks with replacement."""
    pattern = re.compile(
        rf"<!--\s*{re.escape(kind)}:{re.escape(name)}:START\s*-->[\s\S]*?"
        rf"<!--\s*{re.escape(kind)}:{re.escape(name)}:END\s*-->"
    )
    return pattern.subn(lambda _m: replacement, str(html_text or ""))


def _strip_ignored_blocks(html_text: str, strip_code_pre: bool = False) -> str:
    """
    Remove HTML5 comments (including abrupt/unclosed) and <script>/<style> blocks
    (plus <code>/<pre> blocks when strip_code_pre=True) in deterministic O(N).
    """
    s = str(html_text or "")
    n = len(s)
    out: list[str] = []
    i = 0

    while i < n:
        lt = s.find("<", i)
        if lt == -1:
            out.append(s[i:])
            break
        out.append(s[i:lt])

        if s.startswith("<!--", lt):
            i = _find_html_comment_end(s, lt)
            continue

        if lt + 1 < n and s[lt + 1].isascii() and s[lt + 1].isalpha():
            pos = lt + 1
            while pos < n and s[pos] not in _HTML_WS and s[pos] not in (">", "/"):
                pos += 1
            tname = s[lt + 1 : pos].lower()
            if tname in ("script", "style") or (strip_code_pre and tname in ("code", "pre")):
                closed = False
                while pos < n:
                    while pos < n and (s[pos] in _HTML_WS or s[pos] == "/"):
                        pos += 1
                    if pos >= n:
                        break
                    if s[pos] == ">":
                        pos += 1
                        closed = True
                        break
                    if s[pos] == "=":
                        pos += 1
                    while pos < n and s[pos] not in _HTML_WS and s[pos] not in ("=", ">", "/"):
                        pos += 1
                    while pos < n and s[pos] in _HTML_WS:
                        pos += 1
                    if pos < n and s[pos] == "=":
                        pos += 1
                        while pos < n and s[pos] in _HTML_WS:
                            pos += 1
                        if pos >= n:
                            break
                        ch = s[pos]
                        if ch == '"' or ch == "'":
                            cq = s.find(ch, pos + 1)
                            if cq == -1:
                                pos = n
                                break
                            pos = cq + 1
                        elif ch != ">":
                            while pos < n and s[pos] not in _HTML_WS and s[pos] != ">":
                                pos += 1
                if not closed:
                    i = n
                    break
                if tname in ("script", "style"):
                    close_re = RAW_SCRIPT_CLOSE_RE if tname == "script" else RAW_STYLE_CLOSE_RE
                    cm = close_re.search(s, pos)
                    i = cm.end() if cm else n
                    continue
                close_re = re.compile(rf"<(/?){tname}(?:[\s/][^>]*)?>", re.IGNORECASE)
                depth = 1
                cur = pos
                while cur < n and depth > 0:
                    m = close_re.search(s, cur)
                    if not m:
                        cur = n
                        break
                    depth += -1 if m.group(1) == "/" else 1
                    cur = m.end()
                i = cur
                continue

        out.append("<")
        i = lt + 1

    return "".join(out)


def has_math_delimiters(slides_html: str) -> bool:
    """Return True if slides HTML contains KaTeX delimiters (\\(, \\[, $$) or data-katex markers outside comments/script/style/code/pre."""
    cleaned = _strip_ignored_blocks(str(slides_html or ""), strip_code_pre=True)
    return bool(MATH_DELIMITER_RE.search(cleaned))


def uses_dtso_pack(slides_html: str) -> bool:
    """Return True if slides HTML uses any of the 17 DTSo canonical widgets or legacy DTSo classes."""
    for tok in scan_html_tags(slides_html, skip_raw_text=True):
        if tok["is_close"]:
            continue
        attrs = tok["attrs"]
        w_id = (attrs.get("data-widget") or "").strip().lower()
        if w_id in DTSO_WIDGET_ID_SET:
            return True
        cls_val = attrs.get("class") or ""
        if cls_val:
            tokens = set(cls_val.split())
            if tokens & DTSO_LEGACY_CLASS_SET:
                return True
            if "data-gate" in attrs and ({"gate-container", "truth-table-container"} & tokens):
                return True
    return False


def uses_universal_pack(slides_html: str) -> bool:
    """Return True if slides HTML uses any of the 4 Universal Pack canonical widgets."""
    for tok in scan_html_tags(slides_html, skip_raw_text=True):
        if tok["is_close"]:
            continue
        attrs = tok["attrs"]
        w_id = (attrs.get("data-widget") or "").strip().lower()
        if w_id in UNIVERSAL_WIDGET_ID_SET:
            return True
    return False


def parse_pack_option(pack: str | None) -> frozenset[str]:
    """Parse --pack value supporting single tokens or comma-separated combinations (e.g. 'dtso,universal')."""
    if pack is None:
        return frozenset(("auto",))
    raw = str(pack).strip().lower()
    if not raw:
        raise ValueError(
            f"Invalid --pack value: {pack!r} (expected auto|all|none|dtso|universal or comma-separated combination)."
        )
    parts = [part.strip() for part in raw.split(",")]
    if any(not part or part not in VALID_PACK_TOKENS for part in parts):
        raise ValueError(
            f"Invalid --pack value: {pack!r} (expected auto|all|none|dtso|universal or comma-separated combination)."
        )
    token_set = frozenset(parts)
    if "none" in token_set and len(token_set) > 1:
        raise ValueError(
            f"Invalid --pack combination: {pack!r} ('none' cannot be combined with other pack tokens)."
        )
    return token_set


def uses_hvhq_context(title: str, slides_html: str) -> bool:
    """Return True if title or slides HTML explicitly reference Học viện Hải quân / HVHQ."""
    cleaned_slides = _strip_ignored_blocks(str(slides_html or ""), strip_code_pre=False)
    combined = unicodedata.normalize("NFC", f"{title or ''}\n{cleaned_slides}")
    return bool(HVHQ_CONTEXT_RE.search(combined))


def validate_lang_tag(lang: str) -> str:
    """Validate a BCP-47 language tag (e.g. 'vi', 'en', 'en-US', 'zh-Hans')."""
    cleaned = str(lang or "").strip()
    if not cleaned or not BCP47_RE.match(cleaned):
        raise ValueError(
            f"Invalid BCP-47 language tag: {lang!r} (expected e.g. 'vi', 'en', 'en-US', 'zh-Hans')."
        )
    return cleaned


def set_html_lang(html_text: str, lang_code: str) -> str:
    """Set or replace the lang attribute on the root <html> tag."""
    safe_lang = html.escape(lang_code, quote=True)

    def _repl(match: re.Match[str]) -> str:
        attr_str = match.group(1)
        found_lang = False

        def _attr_repl(am: re.Match[str]) -> str:
            nonlocal found_lang
            ws, name = am.group(1), am.group(2)
            if not found_lang and name.lower() == "lang":
                found_lang = True
                sep = ws if ws else " "
                return f'{sep}{name}="{safe_lang}"'
            return am.group(0)

        new_attrs = ATTR_REPLACE_RE.sub(_attr_repl, attr_str)
        if not found_lang:
            new_attrs = f'{new_attrs} lang="{safe_lang}"'
        return f"<html{new_attrs}>"

    return re.sub(rf"<html\b({TAG_ATTRS_PATTERN})>", _repl, html_text, count=1, flags=re.IGNORECASE)


def set_body_deck_logo_class(html_text: str, enabled: bool) -> str:
    """Ensure `has-deck-logo` is present (if enabled) or absent (if disabled) on the <body> tag."""
    body_re = re.compile(rf"<body\b({TAG_ATTRS_PATTERN})>", re.IGNORECASE)
    replaced_body = False

    def _transform_body(match: re.Match[str]) -> str:
        nonlocal replaced_body
        if replaced_body:
            return match.group(0)
        replaced_body = True
        attr_str = match.group(1)
        attrs = parse_tag_attrs(attr_str)
        has_class_attr = "class" in attrs
        tokens = [t for t in (attrs.get("class") or "").split() if t and t != "{{BODY_CLASS}}"]
        if enabled:
            if "has-deck-logo" not in tokens:
                tokens.append("has-deck-logo")
        else:
            tokens = [t for t in tokens if t != "has-deck-logo"]

        new_class_val = " ".join(tokens)
        if has_class_attr:
            found_cls = False

            def _cls_repl(am: re.Match[str]) -> str:
                nonlocal found_cls
                ws, name = am.group(1), am.group(2)
                if not found_cls and name.lower() == "class":
                    found_cls = True
                    sep = ws if ws else " "
                    return f'{sep}{name}="{new_class_val}"'
                return am.group(0)

            updated_attrs = ATTR_REPLACE_RE.sub(_cls_repl, attr_str)
            return f"<body{updated_attrs}>"

        if enabled:
            return f'<body{attr_str} class="{new_class_val}">'
        return match.group(0)

    parts: list[str] = []
    last_idx = 0
    for block in BLOCK_SKIP_RE.finditer(html_text):
        chunk = html_text[last_idx : block.start()]
        if not replaced_body:
            chunk = body_re.sub(_transform_body, chunk, count=1)
        parts.append(chunk)
        parts.append(block.group(0))
        last_idx = block.end()
    tail = html_text[last_idx:]
    if not replaced_body:
        tail = body_re.sub(_transform_body, tail, count=1)
    parts.append(tail)
    return "".join(parts)


def _set_img_alt_attr(tag_html: str, new_alt: str) -> str:
    """Set or replace alt="..." on an <img ...> tag with HTML-escaped new_alt."""
    safe_alt = html.escape(new_alt, quote=True)
    hdr = re.match(r"^<img\b", tag_html, re.IGNORECASE)
    if not hdr:
        return tag_html
    if re.search(r"""\balt\s*=""", tag_html, re.IGNORECASE):
        rest = tag_html[hdr.end() :]
        end_m = re.search(r"(\s*/\s*>|\s*>)$", rest)
        suffix = end_m.group(1) if end_m else ">"
        body = rest[: len(rest) - len(suffix)] if end_m else rest
        replaced = False

        def _repl(am: re.Match[str]) -> str:
            nonlocal replaced
            ws, name = am.group(1), am.group(2)
            if not replaced and name.lower() == "alt":
                replaced = True
                sep = ws if ws else " "
                return f'{sep}{name}="{safe_alt}"'
            return am.group(0)

        return hdr.group(0) + ATTR_REPLACE_RE.sub(_repl, body) + suffix
    return re.sub(r"(\s*/?\s*>)$", rf' alt="{safe_alt}"\1', tag_html, count=1)


def load_custom_logo_data_uri(logo_path: Path) -> str:
    """Safely read a local custom logo file, validate MIME type & size & SVG safety, and return a base64 data URI."""
    p = Path(logo_path).resolve()
    if not p.is_file():
        raise FileNotFoundError(f"Custom logo file not found: {logo_path}")
    ext = p.suffix.lower().lstrip(".")
    mime = MIME_BY_EXT.get(ext)
    if not mime:
        raise ValueError(
            f"Unsupported custom logo image format {p.suffix!r} (supported: {', '.join(sorted(MIME_BY_EXT))})."
        )
    size = p.stat().st_size
    if size > MAX_LOGO_BYTES:
        raise ValueError(f"Custom logo file exceeds safety limit ({size} bytes > {MAX_LOGO_BYTES} bytes).")
    raw_bytes = p.read_bytes()
    if ext == "svg":
        assert_safe_svg_bytes(raw_bytes, str(logo_path))
    b64 = base64.b64encode(raw_bytes).decode("ascii")
    return f"data:{mime};base64,{b64}"


def self_check_html(
    final_html: str,
    slides_html: str,
    image_stats: dict[str, Any],
) -> dict[str, Any]:
    """
    Run built-in self-check on generated offline HTML using deterministic HTML5 tag scanning:
      - 0 leftover {{...}} / @@...@@ markers
      - 0 external http(s):// (or //) URLs in <script src>, <link href>, <img src>, <iframe src>,
        <video>/<audio>/<source>, CSS <style> url()/@import, and inline style="..." url()
      - 0 forbidden inline <script>, <iframe>, <object>, <embed>, <base>, <meta http-equiv>,
        srcdoc, on*= event handlers, or dangerous URI schemes inside @@SLIDES@@
      - valid JSON object syntax on every [data-widget][data-config] attribute
      - slide count, section balance, quiz/widget counts, inlined/unresolved/blocked images
    """
    leftover_markers = sorted(set(LEFTOVER_MARKER_RE.findall(final_html)))

    external_urls: list[str] = []
    for tok in scan_html_tags(final_html, skip_raw_text=True):
        if tok["is_close"]:
            continue
        tag = tok["tag"]
        if tag == "style":
            m_close = RAW_STYLE_CLOSE_RE.search(final_html, tok["end"])
            style_body = final_html[tok["end"] : (m_close.start() if m_close else len(final_html))]
            css_no_comments = re.sub(r"/\*[\s\S]*?\*/", "", style_body)
            for im in CSS_IMPORT_RE.finditer(css_no_comments):
                target = (im.group(1) or im.group(2) or im.group(3) or "").strip()
                target_norm = re.sub(r"[\x00-\x20]+", "", target)
                if EXTERNAL_URL_RE.match(target_norm):
                    external_urls.append(f'css @import "{target}"')
            for um in CSS_URL_RE.finditer(css_no_comments):
                u = (um.group(1) or um.group(2) or um.group(3) or "").strip()
                u_norm = re.sub(r"[\x00-\x20]+", "", u)
                if EXTERNAL_URL_RE.match(u_norm):
                    external_urls.append(f'css url("{u}")')

        for attr_name, attr_val in tok["attr_entries"]:
            val_decoded = html.unescape(attr_val).strip()
            val_norm = re.sub(r"[\x00-\x20]+", "", val_decoded)
            if tag == "script" and attr_name == "src" and EXTERNAL_URL_RE.match(val_norm):
                external_urls.append(f'<script src="{val_decoded}">')
            elif tag == "link" and attr_name == "href" and EXTERNAL_URL_RE.match(val_norm):
                external_urls.append(f'<link href="{val_decoded}">')
            elif tag == "img" and attr_name == "src" and EXTERNAL_URL_RE.match(val_norm):
                external_urls.append(f'<img src="{val_decoded}">')
            elif tag == "iframe" and attr_name == "src" and EXTERNAL_URL_RE.match(val_norm):
                external_urls.append(f'<iframe src="{val_decoded}">')
            elif tag in ("video", "audio", "source") and attr_name in ("src", "poster") and EXTERNAL_URL_RE.match(val_norm):
                external_urls.append(f'<{tag} {attr_name}="{val_decoded}">')

    forbidden_tags: list[str] = []
    invalid_widget_configs: list[str] = []
    open_sections = 0
    close_sections = 0
    quiz_count = 0
    widget_count = 0

    for tok in scan_html_tags(slides_html, skip_raw_text=False):
        tag = tok["tag"]
        if tag == "section":
            if tok["is_close"]:
                close_sections += 1
            else:
                open_sections += 1
        if tok["is_close"]:
            continue

        attrs = tok["attrs"]
        attr_entries = tok["attr_entries"]

        if tag in FORBIDDEN_SLIDE_TAGS:
            forbidden_tags.append(f"<{tag}>")
        elif tag == "meta" and any(an == "http-equiv" for an, _av in attr_entries):
            forbidden_tags.append("<meta http-equiv>")

        if "data-widget" in attrs:
            widget_count += 1
            if (attrs.get("data-widget") or "").strip().lower() == "quiz":
                quiz_count += 1

        if "data-widget" in attrs and "data-config" in attrs:
            w_name = (attrs.get("data-widget") or "").strip() or tag
            raw_cfg = html.unescape(attrs.get("data-config") or "")
            if raw_cfg.strip():
                try:
                    parsed_cfg = json.loads(raw_cfg)
                    if not isinstance(parsed_cfg, dict):
                        invalid_widget_configs.append(
                            f'data-widget="{w_name}": data-config must be a JSON object'
                        )
                except json.JSONDecodeError as exc:
                    invalid_widget_configs.append(
                        f'data-widget="{w_name}": invalid JSON in data-config ({exc.msg} at col {exc.colno})'
                    )

        for attr_name, attr_val in attr_entries:
            if EVENT_HANDLER_ATTR_RE.match(attr_name) or attr_name == "srcdoc":
                forbidden_tags.append(f"<{tag} {attr_name}=...>")
            if attr_name in DANGEROUS_URI_ATTRS:
                norm_uri = _normalize_uri_for_scheme_check(attr_val)
                if DANGEROUS_URI_SCHEME_RE.match(norm_uri) or DANGEROUS_DATA_URI_RE.match(norm_uri):
                    forbidden_tags.append(f"<{tag} {attr_name}={norm_uri[:32]}>")
            if attr_name == "style" and attr_val:
                decoded_style = html.unescape(attr_val)
                for um in CSS_URL_RE.finditer(decoded_style):
                    u = (um.group(1) or um.group(2) or um.group(3) or "").strip()
                    u_norm = re.sub(r"[\x00-\x20]+", "", u)
                    if EXTERNAL_URL_RE.match(u_norm):
                        external_urls.append(f'inline style url("{u}")')
                    elif DANGEROUS_URI_SCHEME_RE.match(u_norm) or DANGEROUS_DATA_URI_RE.match(u_norm):
                        forbidden_tags.append(f"<{tag} style=url({u_norm[:32]})>")

    unresolved = list(image_stats.get("unresolved_images") or [])
    blocked = list(image_stats.get("blocked_images") or [])
    warnings: list[str] = []

    if leftover_markers:
        warnings.append(f"Leftover template/content markers found: {', '.join(leftover_markers)}")
    if external_urls:
        warnings.append(f"External http(s) URLs found in script/link/img/css: {', '.join(external_urls)}")
    if forbidden_tags:
        warnings.append(f"Forbidden inline tag(s) or event handler(s) in @@SLIDES@@: {', '.join(forbidden_tags)}")
    if invalid_widget_configs:
        warnings.append(
            f"Malformed widget data-config JSON ({len(invalid_widget_configs)}): {'; '.join(invalid_widget_configs)}"
        )
    if open_sections != close_sections:
        warnings.append(
            f"Unbalanced <section> tags: {open_sections} opening vs {close_sections} closing."
        )
    if blocked:
        warnings.append(f"Blocked {len(blocked)} unsafe or path-traversal image reference(s): {', '.join(blocked)}")
    if unresolved:
        warnings.append(f"Unresolved <img src> reference(s) ({len(unresolved)}): {', '.join(unresolved)}")

    ok = (
        len(leftover_markers) == 0
        and len(external_urls) == 0
        and len(forbidden_tags) == 0
        and len(invalid_widget_configs) == 0
        and len(blocked) == 0
        and open_sections == close_sections
    )

    return {
        "ok": ok,
        "leftover_markers": leftover_markers,
        "external_urls": external_urls,
        "forbidden_tags": forbidden_tags,
        "invalid_widget_configs": invalid_widget_configs,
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
    """Auto-discover a .pptx file in /mnt/data first, then CWD (skipping Office ~$ lock files & dotfiles)."""
    dirs = search_dirs if search_dirs is not None else [Path("/mnt/data"), Path.cwd()]
    for d in dirs:
        try:
            if not d.is_dir():
                continue
            matches = sorted(
                p
                for p in d.iterdir()
                if p.is_file()
                and p.suffix.lower() == ".pptx"
                and not p.name.startswith("~$")
                and not p.name.startswith(".")
            )
            if matches:
                return matches[0]
        except OSError:
            continue
    return None


def build_web_deck(
    content_path: Path | list[Path],
    out_path: Path,
    template_path: Path | None = None,
    pptx_path: str | Path | None = None,
    images_dir: Path | None = None,
    profile: str = "auto",
    pack: str = "auto",
    logo: str = "auto",
    lang: str | None = None,
    no_katex: bool = False,
    parts_paths: list[Path] | None = None,
    logo_alt: str | None = None,
) -> dict[str, Any]:
    """Build a self-contained offline HTML5 deck (from 1 or more part files) and return a JSON-ready summary."""
    if isinstance(content_path, (list, tuple)):
        primary_paths = [Path(p) for p in content_path]
    else:
        primary_paths = [Path(content_path)]
    extra_paths = [Path(p) for p in (parts_paths or ())]
    all_part_paths = primary_paths + extra_paths
    if not all_part_paths:
        raise ValueError("At least one content file must be provided.")
    for part_p in all_part_paths:
        if not part_p.is_file():
            raise FileNotFoundError(f"Content file not found: {part_p}")
    content_file = all_part_paths[0]

    resolved_template = Path(template_path) if template_path else discover_template()
    if resolved_template is None or not resolved_template.is_file():
        raise FileNotFoundError(
            "TEMPLATE-offline.html not found. Pass --template <path> or place it at ../assets/TEMPLATE-offline.html."
        )

    raw_parts = [p.read_text(encoding="utf-8") for p in all_part_paths]
    parsed = merge_content_parts(raw_parts)
    meta: dict[str, Any] = parsed.get("meta") or {}

    image_map: dict[str, str] = {}
    blocked_svg_keys: set[str] = set()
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
                blocked_svg_keys.update(pptx_meta.get("blocked_svg_keys") or [])
        elif pptx_str:
            pptx_imgs, pptx_meta = extract_pptx_media(Path(pptx_str))
            image_map.update(pptx_imgs)
            blocked_svg_keys.update(pptx_meta.get("blocked_svg_keys") or [])

    # 2. Load images from --images-dir if provided (overrides/extends pptx map)
    if images_dir is not None:
        dir_blocked: set[str] = set()
        dir_imgs, images_root = load_images_dir(Path(images_dir), blocked_keys=dir_blocked)
        image_map.update(dir_imgs)
        blocked_svg_keys.update(dir_blocked)

    # 3. Inline matching <img src> inside @@SLIDES@@
    inlined_slides, img_stats = inline_slide_images(
        parsed["slides"],
        image_map,
        images_root=images_root,
        blocked_svg_keys=blocked_svg_keys,
    )

    # 4. Resolve multi-subject options (lang, KaTeX, DTSo/Universal packs, profile, logo)
    cli_lang = str(lang).strip() if lang is not None else ""
    raw_meta_lang = str(meta.get("lang") or "").strip()
    raw_lang = cli_lang or raw_meta_lang or "vi"
    effective_lang = validate_lang_tag(raw_lang)

    has_math = has_math_delimiters(inlined_slides)
    detected_dtso = uses_dtso_pack(inlined_slides)
    detected_universal = uses_universal_pack(inlined_slides)
    detected_hvhq = uses_hvhq_context(parsed["title"], inlined_slides)

    cli_pack_set = parse_pack_option(pack)

    raw_meta_packs = meta.get("packs")
    meta_packs: list[str] | None
    if isinstance(raw_meta_packs, str):
        meta_packs = [tok.strip().lower() for tok in raw_meta_packs.split(",") if tok.strip()]
    elif isinstance(raw_meta_packs, list):
        meta_packs = [
            tok.strip().lower()
            for item in raw_meta_packs
            for tok in str(item).split(",")
            if tok.strip()
        ]
    else:
        meta_packs = None

    if no_katex:
        keep_katex = False
    elif meta.get("katex") is False:
        keep_katex = False
    elif meta.get("katex") is True or (meta_packs is not None and "katex" in meta_packs):
        keep_katex = True
    else:
        keep_katex = has_math

    if "all" in cli_pack_set:
        keep_dtso = True
        keep_universal = True
    elif cli_pack_set == frozenset(("none",)):
        keep_dtso = False
        keep_universal = False
    elif cli_pack_set == frozenset(("auto",)):
        if meta_packs is not None:
            if "dtso" in meta_packs or "all" in meta_packs:
                keep_dtso = True
            elif "auto" in meta_packs:
                keep_dtso = detected_dtso
            else:
                keep_dtso = False

            if "universal" in meta_packs or "all" in meta_packs:
                keep_universal = True
            elif "auto" in meta_packs:
                keep_universal = detected_universal
            else:
                keep_universal = False
        else:
            keep_dtso = detected_dtso
            keep_universal = detected_universal
    else:
        keep_dtso = ("dtso" in cli_pack_set) or ("auto" in cli_pack_set and detected_dtso)
        keep_universal = ("universal" in cli_pack_set) or ("auto" in cli_pack_set and detected_universal)

    cli_profile = str(profile or "auto").strip().lower()
    if cli_profile not in ("auto", "general", "hvhq"):
        raise ValueError(f"Invalid --profile value: {profile!r} (expected auto|general|hvhq).")

    meta_profile = str(meta.get("profile") or "").strip().lower()
    if cli_profile != "auto":
        effective_profile = cli_profile
    elif meta_profile in ("general", "hvhq"):
        effective_profile = meta_profile
    else:
        effective_profile = "hvhq" if (detected_dtso or detected_hvhq) else "general"

    cli_logo = str(logo or "auto").strip()
    from_cli_logo = cli_logo.lower() != "auto"
    meta_logo = str(meta.get("logo") or "").strip() if meta.get("logo") is not None else ""
    raw_logo = cli_logo if from_cli_logo else (meta_logo if meta_logo else "auto")
    raw_logo_low = raw_logo.lower()

    cli_logo_alt = str(logo_alt).strip() if logo_alt is not None else ""
    meta_logo_alt = str(meta.get("logoAlt") or "").strip() if meta.get("logoAlt") is not None else ""
    effective_logo_alt = cli_logo_alt or meta_logo_alt

    # 5. Smart sentinel stripping & metadata updates BEFORE injecting @@SLIDES@@
    template_html = resolved_template.read_text(encoding="utf-8")

    if not keep_katex:
        template_html = strip_sentinel_blocks(template_html, "ASSET", "katex")

    if not keep_dtso:
        template_html = strip_sentinel_blocks(template_html, "PACK", "dtso")

    if not keep_universal:
        template_html = strip_sentinel_blocks(template_html, "PACK", "universal")

    if raw_logo_low == "none" or (raw_logo_low == "auto" and effective_profile != "hvhq"):
        template_html = strip_sentinel_blocks(template_html, "PROFILE", "logo")
        template_html = set_body_deck_logo_class(template_html, False)
        effective_logo_mode = "none"
    elif raw_logo_low == "hvhq" or (raw_logo_low == "auto" and effective_profile == "hvhq"):
        has_logo_slot = bool(
            re.search(
                r"<!--\s*PROFILE:logo:START\s*-->|<img\b[^>]*\b(?:hvhq-logo|deck-logo)\b",
                template_html,
                re.IGNORECASE,
            )
        )
        if has_logo_slot:
            template_html = set_body_deck_logo_class(template_html, True)
            if effective_logo_alt:
                for tok in scan_html_tags(template_html, skip_raw_text=True):
                    if tok["is_close"] or tok["tag"] != "img":
                        continue
                    cls_tokens = (tok["attrs"].get("class") or "").split()
                    if "hvhq-logo" in cls_tokens or "deck-logo" in cls_tokens:
                        orig_img = template_html[tok["start"] : tok["end"]]
                        updated_img = _set_img_alt_attr(orig_img, effective_logo_alt)
                        template_html = (
                            template_html[: tok["start"]]
                            + updated_img
                            + template_html[tok["end"] :]
                        )
                        break
        effective_logo_mode = "hvhq"
    else:
        if not from_cli_logo:
            # Guard against path traversal when custom logo path comes from @@META@@
            clean_meta_logo = raw_logo.replace("\\", "/")
            if _has_traversal_or_abs(clean_meta_logo):
                raise ValueError(f"Blocked unsafe custom logo path in @@META@@: {raw_logo!r}")
            content_root = content_file.parent.resolve()
            resolved_logo_path = (content_root / clean_meta_logo).resolve()
            if not resolved_logo_path.is_relative_to(content_root):
                raise ValueError(f"Blocked custom logo escaping content directory: {raw_logo!r}")
        else:
            resolved_logo_path = Path(raw_logo)

        logo_data_uri = load_custom_logo_data_uri(resolved_logo_path)
        custom_alt = effective_logo_alt or "Logo"
        custom_logo_img = f'<img class="deck-logo" src="{logo_data_uri}" alt="{html.escape(custom_alt, quote=True)}">'
        template_html, n_replaced = replace_sentinel_block(template_html, "PROFILE", "logo", custom_logo_img)
        if n_replaced == 0:
            template_html = re.sub(
                rf"(<body\b{TAG_ATTRS_PATTERN}>)",
                lambda bm: f"{bm.group(1)}\n  {custom_logo_img}",
                template_html,
                count=1,
                flags=re.IGNORECASE,
            )
        template_html = set_body_deck_logo_class(template_html, True)
        effective_logo_mode = "custom"

    template_html = set_html_lang(template_html, effective_lang)

    # 6. Single-pass template injection
    final_html = apply_template(
        template_html,
        {
            "TITLE": html.escape(parsed["title"], quote=True),
            "THEME_OVERRIDE": escape_inline_style(parsed["theme_override"]),
            "SLIDES": inlined_slides,
        },
    )

    # 7. Write output HTML
    out_file = Path(out_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    out_file.write_text(final_html, encoding="utf-8")

    # 8. Run built-in self-check
    check = self_check_html(final_html, inlined_slides, img_stats)

    kept_packs: list[str] = []
    if keep_dtso:
        kept_packs.append("dtso")
    if keep_universal:
        kept_packs.append("universal")

    return {
        "ok": check["ok"],
        "title": parsed["title"],
        "lang": effective_lang,
        "profile": effective_profile,
        "logo_mode": effective_logo_mode,
        "keep_katex": keep_katex,
        "keep_dtso": keep_dtso,
        "detected_dtso": detected_dtso,
        "keep_universal": keep_universal,
        "detected_universal": detected_universal,
        "packs": kept_packs,
        "parts_merged": len(all_part_paths),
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
        "forbidden_tags": check["forbidden_tags"],
        "invalid_widget_configs": check["invalid_widget_configs"],
        "warnings": check["warnings"],
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Zero-dependency Python 3 stdlib builder for Interactive Slides offline HTML5 decks."
    )
    parser.add_argument(
        "--content",
        nargs="+",
        required=True,
        help="Path(s) to marker content file(s) (.md/.txt/.html); pass multiple part files in order to merge",
    )
    parser.add_argument(
        "--parts",
        nargs="+",
        default=None,
        help="Optional extra content part files (part2.md part3.md ...) to append after --content",
    )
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
        "--profile",
        default="auto",
        choices=["auto", "general", "hvhq"],
        help="Deck profile: auto (detect HVHQ/DTSo vs general), general, or hvhq (default: auto)",
    )
    parser.add_argument(
        "--pack",
        default="auto",
        help="Widget pack bundling mode: auto (tree-shake unused packs), all, none, dtso, universal, or comma-separated (e.g. dtso,universal) (default: auto)",
    )
    parser.add_argument(
        "--logo",
        default="auto",
        help="Logo mode: auto, none, hvhq, or path to a custom logo image (.png/.svg/.jpg/.webp)",
    )
    parser.add_argument(
        "--logo-alt",
        default=None,
        help="Optional custom alt text for the deck logo (overrides @@META@@.logoAlt and default alt)",
    )
    parser.add_argument(
        "--lang",
        default=None,
        help="Override document BCP-47 language tag on <html lang='...'> (e.g. vi, en, en-US)",
    )
    parser.add_argument(
        "--no-katex",
        action="store_true",
        help="Force-strip KaTeX CSS/JS assets even if math delimiters are present",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit non-zero if any self-check warning or unresolved image remains",
    )
    args = parser.parse_args(argv)

    try:
        summary = build_web_deck(
            content_path=[Path(p) for p in args.content],
            parts_paths=[Path(p) for p in args.parts] if args.parts else None,
            out_path=Path(args.out),
            template_path=Path(args.template) if args.template else None,
            pptx_path=args.pptx,
            images_dir=Path(args.images_dir) if args.images_dir else None,
            profile=args.profile,
            pack=args.pack,
            logo=args.logo,
            logo_alt=args.logo_alt,
            lang=args.lang,
            no_katex=args.no_katex,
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
            f"WARNING: {len(summary['blocked_images'])} unsafe/path-traversal image reference(s) were BLOCKED: "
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
            "WARNING: External http(s) URLs detected in script/link/img/css: "
            + ", ".join(summary["external_urls"]),
            file=sys.stderr,
        )
    if summary["forbidden_tags"]:
        print(
            "WARNING: Forbidden inline tag(s) or event handler(s) detected in @@SLIDES@@: "
            + ", ".join(summary["forbidden_tags"]),
            file=sys.stderr,
        )
    if summary["invalid_widget_configs"]:
        print(
            "WARNING: Malformed widget data-config JSON detected in @@SLIDES@@: "
            + "; ".join(summary["invalid_widget_configs"]),
            file=sys.stderr,
        )

    if args.strict and (not summary["ok"] or summary["unresolved_images"]):
        return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
