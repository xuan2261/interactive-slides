#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
extract_source.py - Universal source extractor for interactive-slides v5.

Supports:
  - .pptx (python-pptx + Pillow): extracts EVERY slide's index, title, text blocks
    (bullets with indent levels), tables (2D arrays), speaker notes, OLE equation
    metadata, and ALL images recursively including inside GROUP shapes and picture
    placeholders. Optimizes raster images to PNG/WebP (max width 1600px, preserving
    transparency) into <out-dir>/images/slide-NN-img-MM.<ext>.
  - .pdf (PyMuPDF/fitz with graceful fallback to pdftotext/pdfimages CLI).
  - .md  (splits on --- or ## headings into structured outline.json).

CLI:
  python3 scripts/extract_source.py --input <file.pptx|file.pdf|file.md> --out-dir <dir> [--max-width 1600]
"""

from __future__ import annotations

import argparse
import io
import json
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path
from typing import Any

MAX_ZIP_ENTRIES = 5000
MAX_ZIP_UNCOMPRESSED_BYTES = 200 * 1024 * 1024  # 200 MB
MAX_GROUP_DEPTH = 16
REL_EMBED_ATTR = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed"

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass


CONTENT_TYPE_EXT = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/bmp": "bmp",
    "image/tiff": "tiff",
    "image/svg+xml": "svg",
    "image/x-wmf": "wmf",
    "image/wmf": "wmf",
    "image/x-emf": "emf",
    "image/emf": "emf",
}


def has_transparency(img: Any) -> bool:
    """Detect whether a Pillow Image carries meaningful transparency."""
    if img.mode in ("RGBA", "LA", "PA"):
        alpha = img.getchannel("A")
        extrema = alpha.getextrema()
        return extrema is not None and extrema[0] < 255
    if img.mode == "P" and "transparency" in img.info:
        return True
    return False


def try_convert_vector_to_png(blob: bytes, ext: str) -> bytes | None:
    """Attempt to convert WMF/EMF blobs to PNG if LibreOffice or ImageMagick exists."""
    converter = shutil.which("soffice") or shutil.which("libreoffice")
    if converter:
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / f"input.{ext}"
            src.write_bytes(blob)
            try:
                subprocess.run(
                    [converter, "--headless", "--convert-to", "png", "--outdir", tmp, str(src)],
                    check=True,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=20,
                )
                out_png = Path(tmp) / "input.png"
                if out_png.exists():
                    return out_png.read_bytes()
            except Exception:
                pass

    magick = shutil.which("magick") or (shutil.which("convert") if sys.platform != "win32" else None)
    if magick:
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / f"input.{ext}"
            dst = Path(tmp) / "output.png"
            src.write_bytes(blob)
            try:
                subprocess.run(
                    [magick, str(src), str(dst)],
                    check=True,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=20,
                )
                if dst.exists():
                    return dst.read_bytes()
            except Exception:
                pass
    return None


def optimize_and_save_image(
    blob: bytes,
    content_type: str,
    images_dir: Path,
    slide_idx: int,
    img_idx: int,
    max_width: int = 1600,
    fmt: str = "auto",
) -> dict[str, Any]:
    """Optimize an extracted image blob and save to <images_dir>/slide-NN-img-MM.<ext>."""
    images_dir.mkdir(parents=True, exist_ok=True)
    stem = f"slide-{slide_idx:02d}-img-{img_idx:02d}"
    ct = (content_type or "").lower().strip()
    orig_ext = CONTENT_TYPE_EXT.get(ct, "bin")

    # Handle SVG directly (already web-native vector)
    if orig_ext == "svg":
        out_path = images_dir / f"{stem}.svg"
        out_path.write_bytes(blob)
        return {
            "filename": out_path.name,
            "rel_path": f"images/{out_path.name}",
            "content_type": "image/svg+xml",
            "width": None,
            "height": None,
            "size_bytes": len(blob),
            "browser_compatible": True,
        }

    # Handle WMF / EMF via optional system converter
    if orig_ext in ("wmf", "emf"):
        converted = try_convert_vector_to_png(blob, orig_ext)
        if converted:
            blob = converted
            ct = "image/png"
            orig_ext = "png"
        else:
            out_path = images_dir / f"{stem}.{orig_ext}"
            out_path.write_bytes(blob)
            return {
                "filename": out_path.name,
                "rel_path": f"images/{out_path.name}",
                "content_type": ct or f"image/x-{orig_ext}",
                "width": None,
                "height": None,
                "size_bytes": len(blob),
                "browser_compatible": False,
                "warning": (
                    f"Format '{orig_ext}' is not supported natively in browsers; "
                    "recreate as inline SVG/widget or convert with LibreOffice."
                ),
            }

    try:
        from PIL import Image, features  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "Pillow is required for image optimization. Install with: pip install Pillow"
        ) from exc

    try:
        with Image.open(io.BytesIO(blob)) as im:
            # Preserve multi-frame animated GIFs directly instead of freezing frame 0
            is_gif = orig_ext == "gif" or (im.format or "").upper() == "GIF"
            if is_gif and getattr(im, "is_animated", False) and getattr(im, "n_frames", 1) > 1:
                orig_w, orig_h = im.size
                n_frames = int(getattr(im, "n_frames", 1))
                out_path = images_dir / f"{stem}.gif"
                out_path.write_bytes(blob)
                return {
                    "filename": out_path.name,
                    "rel_path": f"images/{out_path.name}",
                    "content_type": "image/gif",
                    "width": orig_w,
                    "height": orig_h,
                    "size_bytes": len(blob),
                    "browser_compatible": True,
                    "animated": True,
                    "frames": n_frames,
                }

            # Take first frame if animated WebP/other format
            if getattr(im, "is_animated", False):
                im.seek(0)
            im.load()

            orig_w, orig_h = im.size
            transparent = has_transparency(im)

            if max_width > 0 and orig_w > max_width:
                new_h = max(1, int(round(orig_h * (max_width / float(orig_w)))))
                resample = getattr(Image, "Resampling", Image).LANCZOS
                im = im.resize((max_width, new_h), resample)

            final_w, final_h = im.size
            webp_ok = features.check("webp")

            if fmt == "webp" and webp_ok:
                target_ext = "webp"
            elif fmt == "png":
                target_ext = "png"
            else:
                # auto: PNG for transparency & lossless graphics; WebP for JPEGs / large opaque photos
                if transparent:
                    target_ext = "png"
                elif webp_ok and (orig_ext in ("jpg", "jpeg") or len(blob) > 180_000):
                    target_ext = "webp"
                else:
                    target_ext = "png"

            out_path = images_dir / f"{stem}.{target_ext}"
            if target_ext == "png":
                save_im = im.convert("RGBA") if transparent else (
                    im.convert("RGB") if im.mode not in ("RGB", "L", "P") else im
                )
                save_im.save(out_path, format="PNG", optimize=True)
                out_ct = "image/png"
            else:
                save_im = im.convert("RGBA") if transparent else im.convert("RGB")
                save_im.save(out_path, format="WEBP", quality=85, method=4)
                out_ct = "image/webp"

            return {
                "filename": out_path.name,
                "rel_path": f"images/{out_path.name}",
                "content_type": out_ct,
                "width": final_w,
                "height": final_h,
                "size_bytes": out_path.stat().st_size,
                "browser_compatible": True,
            }
    except Image.DecompressionBombError:
        raise
    except Exception as exc:
        # Fallback: save raw bytes without crashing extraction
        fallback_ext = orig_ext if orig_ext != "bin" else "bin"
        out_path = images_dir / f"{stem}.{fallback_ext}"
        out_path.write_bytes(blob)
        return {
            "filename": out_path.name,
            "rel_path": f"images/{out_path.name}",
            "content_type": ct or "application/octet-stream",
            "width": None,
            "height": None,
            "size_bytes": len(blob),
            "browser_compatible": fallback_ext in ("png", "jpg", "jpeg", "gif", "webp", "svg"),
            "warning": f"Pillow could not decode image ({exc}); saved raw bytes.",
        }


def _extract_shape_image(shape: Any) -> tuple[bytes, str] | None:
    """Safely extract image blob & content_type from Picture or Picture Placeholder."""
    from pptx.enum.shapes import MSO_SHAPE_TYPE  # type: ignore

    # Standard picture shape or placeholder containing an image
    is_picture = shape.shape_type == MSO_SHAPE_TYPE.PICTURE
    has_img_attr = hasattr(shape, "image")
    if is_picture or has_img_attr:
        try:
            img = shape.image
            if img is not None and img.blob:
                return img.blob, (img.content_type or "application/octet-stream")
        except (AttributeError, ValueError, KeyError, NotImplementedError):
            pass
    return None


def _extract_ole_preview_type(shape: Any, slide_part: Any) -> str | None:
    """Inspect embedded OLE object (e.g. MathType equation) preview content type."""
    try:
        blips = shape._element.xpath('.//*[local-name()="blip"]')
        for blip in blips:
            rid = blip.get(REL_EMBED_ATTR)
            if rid and rid in slide_part.rels:
                return slide_part.related_part(rid).content_type
    except Exception:
        pass
    return None


def _check_pptx_zip_safety(input_path: Path) -> None:
    """Reject ZIP bombs (>5000 entries or >200 MB uncompressed) before opening PPTX."""
    with zipfile.ZipFile(str(input_path), "r") as zf:
        infos = zf.infolist()
        if len(infos) > MAX_ZIP_ENTRIES:
            raise ValueError(
                f"PPTX archive exceeds safety limit: {len(infos)} entries > {MAX_ZIP_ENTRIES}"
            )
        total_uncompressed = sum(max(0, int(info.file_size)) for info in infos)
        if total_uncompressed > MAX_ZIP_UNCOMPRESSED_BYTES:
            raise ValueError(
                f"PPTX archive exceeds safety limit: {total_uncompressed} bytes > {MAX_ZIP_UNCOMPRESSED_BYTES}"
            )


def _extract_blips_from_nodes(
    blips: list[Any],
    slide_part: Any,
    shape_key: Any,
    seen_shape_blips: set[tuple[Any, str]],
    seen_slide_rids: set[str],
    skip_rids: set[str] | None = None,
) -> list[tuple[str, bytes, str]]:
    """Resolve embedded <a:blip r:embed="..."> image blobs with per-slide deduplication."""
    results: list[tuple[str, bytes, str]] = []
    for blip in blips:
        try:
            rid = blip.get(REL_EMBED_ATTR)
            if not rid or rid not in slide_part.rels:
                continue
            if skip_rids is not None and rid in skip_rids:
                continue
            dedup_key = (shape_key, rid)
            if dedup_key in seen_shape_blips:
                continue
            rel = slide_part.rels[rid]
            if getattr(rel, "is_external", False):
                continue
            part = slide_part.related_part(rid)
            blob = getattr(part, "blob", None)
            ct = (getattr(part, "content_type", None) or "").lower().strip()
            if not blob:
                continue
            if not (ct.startswith("image/") or ct in CONTENT_TYPE_EXT):
                continue
            seen_shape_blips.add(dedup_key)
            seen_slide_rids.add(rid)
            results.append((rid, blob, ct or "application/octet-stream"))
        except Exception:
            continue
    return results


def extract_pptx(input_path: Path, out_dir: Path, max_width: int = 1600, fmt: str = "auto") -> dict[str, Any]:
    """Extract all content, tables, notes, and images (including GROUPs & <a:blipFill>) from PPTX."""
    try:
        from pptx import Presentation  # type: ignore
        from pptx.enum.shapes import MSO_SHAPE_TYPE  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "python-pptx is required to extract .pptx files. Install with: pip install python-pptx Pillow"
        ) from exc

    _check_pptx_zip_safety(input_path)

    prs = Presentation(str(input_path))
    images_dir = out_dir / "images"
    slides_out: list[dict[str, Any]] = []
    total_images = 0
    total_browser_images = 0
    total_tables = 0
    total_ole = 0

    for slide_idx, slide in enumerate(prs.slides, 1):
        title_shape = None
        try:
            title_shape = slide.shapes.title
        except Exception:
            title_shape = None

        slide_title = ""
        if title_shape is not None and title_shape.has_text_frame:
            slide_title = re.sub(r"\s+", " ", title_shape.text_frame.text).strip()

        text_blocks: list[dict[str, Any]] = []
        tables: list[dict[str, Any]] = []
        images: list[dict[str, Any]] = []
        ole_objects: list[dict[str, Any]] = []
        seen_shape_blips: set[tuple[Any, str]] = set()
        seen_slide_rids: set[str] = set()
        ole_rids: set[str] = set()
        img_counter = 0

        def record_image(blob: bytes, content_type: str, shape_name: str, in_group: bool, source: str = "picture") -> None:
            nonlocal img_counter, total_images, total_browser_images
            img_counter += 1
            saved = optimize_and_save_image(
                blob=blob,
                content_type=content_type,
                images_dir=images_dir,
                slide_idx=slide_idx,
                img_idx=img_counter,
                max_width=max_width,
                fmt=fmt,
            )
            saved["shape_name"] = shape_name
            saved["in_group"] = in_group
            if source != "picture":
                saved["extraction_source"] = source
            images.append(saved)
            total_images += 1
            if saved.get("browser_compatible"):
                total_browser_images += 1

        def walk_shapes(shapes: Any, in_group: bool = False, depth: int = 0) -> None:
            nonlocal total_tables, total_ole

            for shape in shapes:
                stype = shape.shape_type
                shape_key = getattr(shape, "shape_id", id(shape))

                # 1. Recurse into GROUP shapes (capped at MAX_GROUP_DEPTH <= 16)
                if stype == MSO_SHAPE_TYPE.GROUP:
                    # Extract any blipFill directly on the group properties itself
                    try:
                        grp_blips = shape._element.xpath('./*[local-name()="grpSpPr"]//*[local-name()="blip"]')
                    except Exception:
                        grp_blips = []
                    for _rid, blob, ct in _extract_blips_from_nodes(
                        grp_blips, slide.part, shape_key, seen_shape_blips, seen_slide_rids
                    ):
                        record_image(blob, ct, shape.name, in_group, source="blipFill")
                    if depth < MAX_GROUP_DEPTH:
                        walk_shapes(shape.shapes, in_group=True, depth=depth + 1)
                    continue

                # 2. Embedded OLE objects (e.g., MathType equations)
                if stype == MSO_SHAPE_TYPE.EMBEDDED_OLE_OBJECT:
                    preview_ct = _extract_ole_preview_type(shape, slide.part)
                    try:
                        for b in shape._element.xpath('.//*[local-name()="blip"]'):
                            rid = b.get(REL_EMBED_ATTR)
                            if rid:
                                ole_rids.add(rid)
                                seen_shape_blips.add((shape_key, rid))
                    except Exception:
                        pass
                    ole_objects.append({
                        "shape_name": shape.name,
                        "in_group": in_group,
                        "preview_content_type": preview_ct,
                    })
                    total_ole += 1
                    continue

                # 3. Images: Picture shapes, Picture Placeholders, AND <a:blipFill> on ANY shape
                is_pure_picture = stype == MSO_SHAPE_TYPE.PICTURE
                extracted_via_picture = False
                img_data = _extract_shape_image(shape)
                if img_data is not None:
                    blob, content_type = img_data
                    try:
                        pic_blips = shape._element.xpath('.//*[local-name()="blip"]')
                        for b in pic_blips:
                            rid = b.get(REL_EMBED_ATTR)
                            if rid:
                                seen_shape_blips.add((shape_key, rid))
                                seen_slide_rids.add(rid)
                    except Exception:
                        pass
                    record_image(blob, content_type, shape.name, in_group, source="picture")
                    extracted_via_picture = True

                # Walk <a:blip> inside shape XML (recovers <a:blipFill> on AutoShapes/placeholders/etc.)
                try:
                    shape_blips = shape._element.xpath('.//*[local-name()="blip"]')
                except Exception:
                    shape_blips = []
                for _rid, blob, ct in _extract_blips_from_nodes(
                    shape_blips, slide.part, shape_key, seen_shape_blips, seen_slide_rids
                ):
                    record_image(blob, ct, shape.name, in_group, source="blipFill")

                if is_pure_picture and extracted_via_picture:
                    continue

                # 4. Tables as 2D arrays
                if getattr(shape, "has_table", False):
                    rows_data = [
                        [re.sub(r"\s+", " ", cell.text).strip() for cell in row.cells]
                        for row in shape.table.rows
                    ]
                    tables.append({
                        "shape_name": shape.name,
                        "in_group": in_group,
                        "rows": rows_data,
                    })
                    total_tables += 1
                    continue

                # 5. Text frames (bullets with indent levels)
                if getattr(shape, "has_text_frame", False):
                    bullets = []
                    for para in shape.text_frame.paragraphs:
                        text = para.text.strip()
                        if not text:
                            continue
                        is_bold = any(bool(run.font.bold) for run in para.runs)
                        is_italic = any(bool(run.font.italic) for run in para.runs)
                        bullets.append({
                            "text": text,
                            "level": int(para.level or 0),
                            "bold": is_bold,
                            "italic": is_italic,
                        })
                    if bullets:
                        is_title = title_shape is not None and shape.shape_id == title_shape.shape_id
                        text_blocks.append({
                            "shape_name": shape.name,
                            "in_group": in_group,
                            "is_title": is_title,
                            "bullets": bullets,
                        })

        walk_shapes(slide.shapes, in_group=False, depth=0)

        # Also recover slide background / non-shape blipFills missed by slide.shapes
        try:
            bg_blips = slide._element.xpath('.//*[local-name()="bg"]//*[local-name()="blip"]')
        except Exception:
            bg_blips = []
        for _rid, blob, ct in _extract_blips_from_nodes(
            bg_blips, slide.part, "slide-bg", seen_shape_blips, seen_slide_rids, skip_rids=ole_rids
        ):
            record_image(blob, ct, "slide-background", False, source="slide-bg")

        try:
            all_slide_blips = slide._element.xpath('.//*[local-name()="blip"]')
        except Exception:
            all_slide_blips = []
        skip_already = seen_slide_rids | ole_rids
        for _rid, blob, ct in _extract_blips_from_nodes(
            all_slide_blips, slide.part, "slide-xml", seen_shape_blips, seen_slide_rids, skip_rids=skip_already
        ):
            record_image(blob, ct, "slide-blip", False, source="blipFill")

        # Fallback title from first text block if slide.shapes.title was empty
        if not slide_title:
            for tb in text_blocks:
                if tb["bullets"]:
                    slide_title = tb["bullets"][0]["text"]
                    break

        notes_text = ""
        if slide.has_notes_slide and slide.notes_slide.notes_text_frame:
            notes_text = slide.notes_slide.notes_text_frame.text.strip()

        slides_out.append({
            "index": slide_idx,
            "title": slide_title,
            "text_blocks": text_blocks,
            "tables": tables,
            "images": images,
            "ole_objects": ole_objects,
            "notes": notes_text,
        })

    return {
        "source_file": str(input_path.name),
        "source_type": "pptx",
        "slide_count": len(slides_out),
        "image_count": total_images,
        "browser_compatible_image_count": total_browser_images,
        "table_count": total_tables,
        "ole_count": total_ole,
        "slides": slides_out,
    }


def extract_pdf(input_path: Path, out_dir: Path, max_width: int = 1600, fmt: str = "auto") -> dict[str, Any]:
    """Extract PDF pages using PyMuPDF (fitz) or fallback to pdftotext/pdfimages CLI."""
    images_dir = out_dir / "images"

    # Strategy 1: PyMuPDF (fitz)
    try:
        import fitz  # type: ignore

        doc = fitz.open(str(input_path))
        slides_out: list[dict[str, Any]] = []
        total_images = 0
        total_browser_images = 0
        total_tables = 0

        for page_idx, page in enumerate(doc, 1):
            raw_text = page.get_text("text") or ""
            lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
            title = lines[0] if lines else f"Trang {page_idx}"
            bullets = [{"text": ln, "level": 0, "bold": i == 0, "italic": False} for i, ln in enumerate(lines)]
            text_blocks = [{"shape_name": f"page-{page_idx}", "is_title": False, "bullets": bullets}] if bullets else []

            tables: list[dict[str, Any]] = []
            if hasattr(page, "find_tables"):
                try:
                    found = page.find_tables()
                    for t_idx, tbl in enumerate(found.tables, 1):
                        rows = [[(c or "").strip() for c in row] for row in tbl.extract()]
                        if rows:
                            tables.append({"shape_name": f"table-{t_idx}", "rows": rows})
                            total_tables += 1
                except Exception:
                    pass

            images: list[dict[str, Any]] = []
            seen_xrefs: set[int] = set()
            img_counter = 0
            for img_info in page.get_images(full=True):
                xref = img_info[0]
                if xref in seen_xrefs:
                    continue
                seen_xrefs.add(xref)
                try:
                    extracted = doc.extract_image(xref)
                    blob = extracted["image"]
                    ext = (extracted.get("ext") or "png").lower()
                    ct = f"image/{'jpeg' if ext == 'jpg' else ext}"
                    img_counter += 1
                    saved = optimize_and_save_image(
                        blob=blob,
                        content_type=ct,
                        images_dir=images_dir,
                        slide_idx=page_idx,
                        img_idx=img_counter,
                        max_width=max_width,
                        fmt=fmt,
                    )
                    saved["shape_name"] = f"pdf-xref-{xref}"
                    saved["in_group"] = False
                    images.append(saved)
                    total_images += 1
                    if saved.get("browser_compatible"):
                        total_browser_images += 1
                except Exception:
                    continue

            slides_out.append({
                "index": page_idx,
                "title": title,
                "text_blocks": text_blocks,
                "tables": tables,
                "images": images,
                "ole_objects": [],
                "notes": "",
            })

        return {
            "source_file": str(input_path.name),
            "source_type": "pdf",
            "extractor": "pymupdf",
            "slide_count": len(slides_out),
            "image_count": total_images,
            "browser_compatible_image_count": total_browser_images,
            "table_count": total_tables,
            "ole_count": 0,
            "slides": slides_out,
        }
    except ImportError:
        pass

    # Strategy 2: poppler CLI fallback (pdftotext + pdfimages)
    pdftotext_bin = shutil.which("pdftotext")
    pdfimages_bin = shutil.which("pdfimages")
    if not pdftotext_bin:
        raise RuntimeError(
            "Cannot extract PDF: neither 'pymupdf' (fitz) nor 'pdftotext' is installed.\n"
            "Fix: run `pip install pymupdf` OR `sudo apt-get install -y poppler-utils`."
        )

    proc = subprocess.run(
        [pdftotext_bin, "-enc", "UTF-8", str(input_path), "-"],
        check=True,
        capture_output=True,
        text=True,
        timeout=30,
    )
    pages = proc.stdout.split("\f")
    if pages and not pages[-1].strip():
        pages = pages[:-1]

    images_by_page: dict[int, list[dict[str, Any]]] = {}
    extracted_images_all: list[dict[str, Any]] = []
    if pdfimages_bin:
        with tempfile.TemporaryDirectory() as tmp:
            prefix = Path(tmp) / "img"
            subprocess.run(
                [pdfimages_bin, "-p", "-png", str(input_path), str(prefix)],
                check=False,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=30,
            )
            per_page_counter: dict[int, int] = {}
            for img_file in sorted(Path(tmp).glob("img-*")):
                # pdfimages -p emits img-PPP-NNN.png (1-based page number PPP)
                pm = re.match(r"^img-(\d+)-(\d+)\.", img_file.name)
                page_num = max(1, int(pm.group(1))) if pm else 1
                per_page_counter[page_num] = per_page_counter.get(page_num, 0) + 1
                img_idx = per_page_counter[page_num]
                saved = optimize_and_save_image(
                    blob=img_file.read_bytes(),
                    content_type="image/png",
                    images_dir=images_dir,
                    slide_idx=page_num,
                    img_idx=img_idx,
                    max_width=max_width,
                    fmt=fmt,
                )
                saved["shape_name"] = img_file.name
                saved["in_group"] = False
                images_by_page.setdefault(page_num, []).append(saved)
                extracted_images_all.append(saved)

    num_pages = max(len(pages), max(images_by_page.keys(), default=0))
    slides_out = []
    for page_idx in range(1, num_pages + 1):
        page_text = pages[page_idx - 1] if page_idx - 1 < len(pages) else ""
        lines = [ln.strip() for ln in page_text.splitlines() if ln.strip()]
        title = lines[0] if lines else f"Trang {page_idx}"
        bullets = [{"text": ln, "level": 0, "bold": i == 0, "italic": False} for i, ln in enumerate(lines)]
        slides_out.append({
            "index": page_idx,
            "title": title,
            "text_blocks": [{"shape_name": f"page-{page_idx}", "is_title": False, "bullets": bullets}] if bullets else [],
            "tables": [],
            "images": images_by_page.get(page_idx, []),
            "ole_objects": [],
            "notes": "",
        })

    return {
        "source_file": str(input_path.name),
        "source_type": "pdf",
        "extractor": "poppler-cli",
        "slide_count": len(slides_out),
        "image_count": len(extracted_images_all),
        "browser_compatible_image_count": sum(1 for im in extracted_images_all if im.get("browser_compatible")),
        "table_count": 0,
        "ole_count": 0,
        "slides": slides_out,
    }


def _split_markdown_sections(md_text: str) -> list[str]:
    """Split Markdown into slide chunks on --- rules (preferred) or ## headings."""
    lines = md_text.splitlines()
    # First detect whether top-level --- separators exist outside code fences
    in_fence = False
    hr_indices: list[int] = []
    for idx, line in enumerate(lines):
        stripped = line.strip()
        if stripped.startswith("```"):
            in_fence = not in_fence
            continue
        if not in_fence and re.match(r"^-{3,}$", stripped):
            hr_indices.append(idx)

    if hr_indices:
        chunks: list[str] = []
        start = 0
        for hr_idx in hr_indices:
            chunk = "\n".join(lines[start:hr_idx]).strip()
            if chunk:
                chunks.append(chunk)
            start = hr_idx + 1
        tail = "\n".join(lines[start:]).strip()
        if tail:
            chunks.append(tail)
        return chunks

    # Fallback: split on ## headings (outside code fences)
    chunks = []
    current: list[str] = []
    in_fence = False
    for line in lines:
        stripped = line.strip()
        if stripped.startswith("```"):
            in_fence = not in_fence
        if not in_fence and re.match(r"^##\s+", line) and current:
            chunk = "\n".join(current).strip()
            if chunk:
                chunks.append(chunk)
            current = [line]
        else:
            current.append(line)
    if current:
        chunk = "\n".join(current).strip()
        if chunk:
            chunks.append(chunk)
    return chunks


def extract_markdown(input_path: Path, out_dir: Path, max_width: int = 1600, fmt: str = "auto") -> dict[str, Any]:
    """Extract structured slides from a Markdown outline (.md)."""
    text = input_path.read_text(encoding="utf-8")
    raw_sections = _split_markdown_sections(text)
    images_dir = out_dir / "images"

    slides_out: list[dict[str, Any]] = []
    total_images = 0
    total_browser_images = 0
    total_tables = 0

    img_re = re.compile(r"!\[([^\]]*)\]\(([^)]+)\)")
    note_re = re.compile(r"<!--\s*note:\s*(.*?)\s*-->", re.IGNORECASE | re.DOTALL)

    for slide_idx, section in enumerate(raw_sections, 1):
        notes_parts = [m.group(1).strip() for m in note_re.finditer(section)]
        cleaned = note_re.sub("", section)

        title = ""
        bullets: list[dict[str, Any]] = []
        tables: list[dict[str, Any]] = []
        images: list[dict[str, Any]] = []
        img_counter = 0

        lines = cleaned.splitlines()
        i = 0
        while i < len(lines):
            line = lines[i]
            stripped = line.strip()

            if not stripped:
                i += 1
                continue

            # Heading
            h_match = re.match(r"^(#{1,3})\s+(.+)$", stripped)
            if h_match:
                heading_text = h_match.group(2).strip()
                if not title:
                    title = heading_text
                else:
                    bullets.append({"text": heading_text, "level": 0, "bold": True, "italic": False})
                i += 1
                continue

            # Markdown table
            if stripped.startswith("|") and i + 1 < len(lines) and re.match(r"^\|[\s:|-]+\|?$", lines[i + 1].strip()):
                rows: list[list[str]] = []
                header_cells = [c.strip() for c in stripped.strip("|").split("|")]
                rows.append(header_cells)
                i += 2  # skip separator row
                while i < len(lines) and lines[i].strip().startswith("|"):
                    row_cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                    rows.append(row_cells)
                    i += 1
                tables.append({"shape_name": f"md-table-{len(tables) + 1}", "rows": rows})
                total_tables += 1
                continue

            # Image references
            base_dir = input_path.parent.resolve()
            for m in img_re.finditer(line):
                alt_text = m.group(1).strip()
                raw_src = m.group(2)
                src = raw_src.strip().split()[0].strip("<>").replace("\\", "/") if raw_src.strip() else ""
                if not src:
                    continue
                if re.match(r"^(?:https?:|data:|//)", src, re.IGNORECASE):
                    images.append({
                        "filename": Path(src).name,
                        "rel_path": src,
                        "alt": alt_text,
                        "shape_name": src,
                        "in_group": False,
                        "browser_compatible": False,
                        "warning": "External or data URI image skipped by offline extractor.",
                    })
                    total_images += 1
                    continue

                local_img = (base_dir / src).resolve()
                if not local_img.is_relative_to(base_dir):
                    images.append({
                        "filename": Path(src).name,
                        "rel_path": src,
                        "alt": alt_text,
                        "shape_name": src,
                        "in_group": False,
                        "browser_compatible": False,
                        "blocked": True,
                        "warning": f"Blocked path traversal outside markdown directory: {src}",
                    })
                    total_images += 1
                    continue

                if local_img.exists() and local_img.is_file():
                    img_counter += 1
                    ext = local_img.suffix.lower().lstrip(".")
                    ct = f"image/{'jpeg' if ext == 'jpg' else ('svg+xml' if ext == 'svg' else ext)}"
                    saved = optimize_and_save_image(
                        blob=local_img.read_bytes(),
                        content_type=ct,
                        images_dir=images_dir,
                        slide_idx=slide_idx,
                        img_idx=img_counter,
                        max_width=max_width,
                        fmt=fmt,
                    )
                    saved["alt"] = alt_text
                    saved["shape_name"] = src
                    saved["in_group"] = False
                    images.append(saved)
                    total_images += 1
                    if saved.get("browser_compatible"):
                        total_browser_images += 1
                else:
                    images.append({
                        "filename": Path(src).name,
                        "rel_path": src,
                        "alt": alt_text,
                        "shape_name": src,
                        "in_group": False,
                        "browser_compatible": False,
                        "warning": "Referenced image file not found on disk next to markdown file.",
                    })
                    total_images += 1

            # Speaker note line prefix ("Note:" / "Ghi chú:")
            if re.match(r"^(?:Note|Ghi chú)\s*:\s*", stripped, re.IGNORECASE):
                notes_parts.append(re.sub(r"^(?:Note|Ghi chú)\s*:\s*", "", stripped, flags=re.IGNORECASE))
                i += 1
                continue

            # Bullet / numbered list item
            b_match = re.match(r"^(\s*)(?:[-*+]|\d+\.)\s+(.+)$", line)
            if b_match:
                indent_spaces = len(b_match.group(1).replace("\t", "  "))
                level = indent_spaces // 2
                body = img_re.sub("", b_match.group(2)).strip()
                if body:
                    bullets.append({
                        "text": body,
                        "level": level,
                        "bold": body.startswith("**") and body.endswith("**"),
                        "italic": False,
                    })
            else:
                body = img_re.sub("", stripped).strip()
                if body:
                    bullets.append({"text": body, "level": 0, "bold": False, "italic": False})
            i += 1

        if not title and bullets:
            title = bullets[0]["text"]

        slides_out.append({
            "index": slide_idx,
            "title": title,
            "text_blocks": [{"shape_name": f"md-section-{slide_idx}", "is_title": False, "bullets": bullets}] if bullets else [],
            "tables": tables,
            "images": images,
            "ole_objects": [],
            "notes": "\n".join(notes_parts).strip(),
        })

    return {
        "source_file": str(input_path.name),
        "source_type": "md",
        "slide_count": len(slides_out),
        "image_count": total_images,
        "browser_compatible_image_count": total_browser_images,
        "table_count": total_tables,
        "ole_count": 0,
        "slides": slides_out,
    }


def extract_source(input_path: Path, out_dir: Path, max_width: int = 1600, fmt: str = "auto") -> dict[str, Any]:
    """Dispatch extraction by file extension and write <out_dir>/outline.json."""
    if not input_path.exists() or not input_path.is_file():
        raise FileNotFoundError(f"Input file not found: {input_path}")

    out_dir.mkdir(parents=True, exist_ok=True)
    ext = input_path.suffix.lower()

    if ext == ".pptx":
        outline = extract_pptx(input_path, out_dir, max_width=max_width, fmt=fmt)
    elif ext == ".pdf":
        outline = extract_pdf(input_path, out_dir, max_width=max_width, fmt=fmt)
    elif ext in (".md", ".markdown", ".txt"):
        outline = extract_markdown(input_path, out_dir, max_width=max_width, fmt=fmt)
    else:
        raise ValueError(f"Unsupported input format '{ext}'. Supported: .pptx, .pdf, .md")

    outline_path = out_dir / "outline.json"
    outline_path.write_text(json.dumps(outline, ensure_ascii=False, indent=2), encoding="utf-8")
    return outline


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Extract slides, text, tables, notes, and images from PPTX/PDF/MD into outline.json."
    )
    parser.add_argument("--input", required=True, help="Path to source file (.pptx, .pdf, or .md)")
    parser.add_argument("--out-dir", required=True, help="Directory to write outline.json and images/")
    parser.add_argument("--max-width", type=int, default=1600, help="Maximum width for optimized images (default: 1600)")
    parser.add_argument(
        "--format",
        choices=("auto", "png", "webp"),
        default="auto",
        help="Image output format (default: auto - PNG for alpha/diagrams, WebP for photos)",
    )
    args = parser.parse_args(argv)

    try:
        outline = extract_source(
            input_path=Path(args.input).resolve(),
            out_dir=Path(args.out_dir).resolve(),
            max_width=args.max_width,
            fmt=args.format,
        )
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print(
        f"Extracted {outline['source_file']} ({outline['source_type']}): "
        f"{outline['slide_count']} slides, "
        f"{outline['image_count']} images ({outline['browser_compatible_image_count']} web-ready), "
        f"{outline['table_count']} tables -> {Path(args.out_dir) / 'outline.json'}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
