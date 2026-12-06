#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
qa.py — Strict offline headless browser QA runner for interactive-slides v6.0.

Verifies in headless Chromium (Playwright):
  1. Strict offline mode: aborts ALL http://* and https://* requests and fails on any attempt.
  2. Zero console errors, zero uncaught page errors, zero local 404s.
  3. Reveal.js initializes properly and steps through ALL slides & fragments without error.
  4. Real 28px geometric verification on EVERY slide:
     - Horizontal overflow (scrollWidth <= 1285 and clientWidth <= 1285)
     - Broken <img> check (complete && naturalWidth > 0, including .hvhq-logo)
     - Zero .widget-error and zero .katex-error elements
     - Zero bounding-box overlap between .hvhq-logo and <h2> on non-cover slides
  5. Visible plugin buttons check (Menu / Pen / Chalkboard icons width > 0 & height > 0)
     and keyboard smoke test for B (chalkboard), C (notes canvas), M (menu) with 0 errors.
  6. Interactive widget smoke checks: first quiz option -> .quiz-badge;
     first random-picker spin button -> .rp-display.rp-done;
     and (when present) match-order, diagram-hotspot, branching-scenario, parametric-plot.
  7. Real 56px geometric verification by clicking the real `A+` toolbar button until 56px:
     - rect.height <= 725, rect.width <= 1285, scrollWidth <= clientWidth + 20
     - Whenever scrollHeight > clientHeight + 8, sets el.scrollTop = 100 and asserts el.scrollTop > 0.

CLI:
  python3 scripts/qa.py <deck.html> [--screenshots-dir <dir>] [--json-out <file.json>]
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parents[1]

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass


def _format_deck_path(deck_path: Path) -> str:
    """Return a workspace-relative POSIX path when inside PROJECT_ROOT, else basename (no host path leaks)."""
    resolved = deck_path.resolve()
    try:
        return resolved.relative_to(PROJECT_ROOT).as_posix()
    except ValueError:
        return resolved.name


def run_qa(
    deck_path: Path,
    screenshots_dir: Path | None = None,
    viewport_width: int = 1280,
    viewport_height: int = 720,
) -> dict[str, Any]:
    """Run full offline browser QA against an interactive-slides HTML deck."""
    if not deck_path.exists() or not deck_path.is_file():
        raise FileNotFoundError(f"Deck file not found: {deck_path}")

    from playwright.sync_api import sync_playwright  # type: ignore

    console_errors: list[dict[str, Any]] = []
    page_errors: list[str] = []
    external_requests: list[str] = []
    local_404s: list[dict[str, Any]] = []

    layout_28px_issues: list[dict[str, Any]] = []
    widget_error_total = 0
    katex_error_total = 0
    broken_images_all: list[dict[str, Any]] = []
    logo_overlaps_all: list[dict[str, Any]] = []
    logo_indent_leaks_all: list[dict[str, Any]] = []

    plugin_buttons_report: dict[str, Any] = {"passed": True, "checked": []}
    plugin_smoke_report: dict[str, Any] = {"tested": ["B", "C", "M"], "passed": True, "errors_added": 0}

    widget_checks: dict[str, Any] = {
        "quiz": {"present": False, "passed": True},
        "random_picker": {"present": False, "passed": True},
        "match_order": {"present": False, "passed": True},
        "diagram_hotspot": {"present": False, "passed": True},
        "branching_scenario": {"present": False, "passed": True},
        "parametric_plot": {"present": False, "passed": True},
    }
    font_scale_checks: list[dict[str, Any]] = []
    font_scale_achieved_px = 28.0
    font_scale_used_toolbar = False
    screenshots_saved: list[str] = []

    if screenshots_dir is not None:
        screenshots_dir.mkdir(parents=True, exist_ok=True)

    file_uri = deck_path.resolve().as_uri()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": viewport_width, "height": viewport_height})

        # Strict offline firewall: abort ALL http:// and https:// requests
        def block_external(route: Any) -> None:
            url = route.request.url
            if url not in external_requests:
                external_requests.append(url)
            route.abort("blockedbyclient")

        context.route(re.compile(r"^https?://", re.IGNORECASE), block_external)
        page = context.new_page()

        page.on(
            "console",
            lambda msg: console_errors.append({
                "type": msg.type,
                "text": msg.text,
                "location": msg.location,
            })
            if msg.type == "error"
            else None,
        )
        page.on("pageerror", lambda err: page_errors.append(str(err)))

        def on_request_failed(req: Any) -> None:
            url = req.url
            failure = req.failure or ""
            if re.match(r"^https?://", url, re.IGNORECASE):
                if url not in external_requests:
                    external_requests.append(url)
            else:
                local_404s.append({"url": url, "failure": failure})

        page.on("requestfailed", on_request_failed)

        page.goto(file_uri, wait_until="load", timeout=30_000)

        # Wait for Reveal.js initialization
        try:
            page.wait_for_function(
                "() => typeof window.Reveal !== 'undefined' && typeof window.Reveal.isReady === 'function' && window.Reveal.isReady()",
                timeout=8_000,
            )
            reveal_ready = True
        except Exception:
            reveal_ready = False

        total_slides = 0
        steps_taken = 0
        unique_slides_visited: list[tuple[int, int]] = []

        if reveal_ready:
            page.wait_for_timeout(250)
            total_slides = int(page.evaluate("() => Reveal.getTotalSlides()"))

            # Check global .deck-logo / .hvhq-logo image load integrity (if present)
            logos_broken = page.evaluate(
                """() => {
                    const broken = [];
                    document.querySelectorAll('img.deck-logo, img.hvhq-logo').forEach((logo) => {
                        if (!logo.complete || logo.naturalWidth === 0) {
                            broken.push({
                                slide: 'global',
                                alt: logo.alt || 'deck-logo',
                                src: (logo.getAttribute('src') || '').slice(0, 60)
                            });
                        }
                    });
                    return broken;
                }"""
            )
            for lb in logos_broken:
                broken_images_all.append(lb)

            # Check global .widget-error and .katex-error counts across full DOM
            dom_error_counts = page.evaluate(
                """() => ({
                    widgetErrors: document.querySelectorAll('.widget-error').length,
                    katexErrors: document.querySelectorAll('.katex-error').length
                })"""
            )
            widget_error_total = int(dom_error_counts["widgetErrors"])
            katex_error_total = int(dom_error_counts["katexErrors"])

            # Check visible plugin buttons (Menu / Pen / Chalkboard icons must have width > 0 and height > 0)
            btn_info = page.evaluate(
                """() => {
                    const checked = [];
                    const checkEl = (name, selector) => {
                        const el = document.querySelector(selector);
                        if (!el) return;
                        const r = el.getBoundingClientRect();
                        checked.push({
                            name,
                            selector,
                            width: Math.round(r.width * 10) / 10,
                            height: Math.round(r.height * 10) / 10,
                            visible: r.width > 0 && r.height > 0
                        });
                    };
                    if (document.querySelector('.slide-menu-button')) {
                        checkEl('menu-icon', '.slide-menu-button i, .slide-menu-button a, .slide-menu-button');
                    }
                    if (document.querySelector('#customcontrols')) {
                        const icons = document.querySelectorAll('#customcontrols ul > li button i, #customcontrols ul > li button');
                        const seenBtns = new Set();
                        document.querySelectorAll('#customcontrols ul > li button').forEach((btn, idx) => {
                            const icon = btn.querySelector('i') || btn;
                            const r = icon.getBoundingClientRect();
                            const label = btn.getAttribute('title') || ('customcontrol-' + idx);
                            if (!seenBtns.has(label)) {
                                seenBtns.add(label);
                                checked.push({
                                    name: label,
                                    selector: '#customcontrols ul > li button',
                                    width: Math.round(r.width * 10) / 10,
                                    height: Math.round(r.height * 10) / 10,
                                    visible: r.width > 0 && r.height > 0
                                });
                            }
                        });
                        void icons;
                    }
                    return checked;
                }"""
            )
            plugin_buttons_report = {
                "checked": btn_info,
                "passed": all(item["visible"] for item in btn_info),
            }

            # Step through ALL slides & fragments
            max_steps = max(total_slides * 15 + 50, 100)
            seen_coords: set[tuple[int, int]] = set()
            inspected_coords: set[tuple[int, int]] = set()
            slide_shot_counter = 0

            def inspect_current_slide_28px(coord: tuple[int, int]) -> None:
                nonlocal slide_shot_counter
                if coord in inspected_coords:
                    return
                inspected_coords.add(coord)
                h, v = coord
                is_cover = (h == 0 and v == 0)

                if screenshots_dir is not None:
                    slide_shot_counter += 1
                    shot_path = screenshots_dir / f"slide-{slide_shot_counter:02d}.png"
                    page.screenshot(path=str(shot_path))
                    screenshots_saved.append(shot_path.name)

                m = page.evaluate(
                    """(isCover) => {
                        let cur = document.querySelector('.reveal .slides section.present');
                        if (!cur) return null;
                        const nested = cur.querySelector('section.present');
                        if (nested) cur = nested;

                        const brokenImgs = [];
                        cur.querySelectorAll('img').forEach((img) => {
                            if (!img.complete || img.naturalWidth === 0) {
                                brokenImgs.push({
                                    alt: img.alt || '',
                                    src: (img.getAttribute('src') || '').slice(0, 60)
                                });
                            }
                        });

                        let logoOverlap = null;
                        let logoIndentLeak = null;
                        if (!isCover) {
                            const logo = document.querySelector('.deck-logo, .hvhq-logo');
                            const h2s = Array.from(cur.querySelectorAll('h2'));
                            if (logo) {
                                const lr = logo.getBoundingClientRect();
                                if (lr.width > 0 && lr.height > 0) {
                                    for (const h2 of h2s) {
                                        const hr = h2.getBoundingClientRect();
                                        if (hr.width <= 0 || hr.height <= 0) continue;
                                        const overlapW = Math.min(lr.right, hr.right) - Math.max(lr.left, hr.left);
                                        const overlapH = Math.min(lr.bottom, hr.bottom) - Math.max(lr.top, hr.top);
                                        if (overlapW > 1 && overlapH > 1) {
                                            logoOverlap = {
                                                h2: (h2.textContent || '').trim().slice(0, 60),
                                                overlapW: Math.round(overlapW),
                                                overlapH: Math.round(overlapH)
                                            };
                                            break;
                                        }
                                    }
                                }
                            } else if (!cur.classList.contains('slide-center')) {
                                // No logo present: non-cover <h2> must NOT retain wasted logo margin-left >= 50px
                                for (const h2 of h2s) {
                                    const hr = h2.getBoundingClientRect();
                                    if (hr.width <= 0 || hr.height <= 0) continue;
                                    const cs = getComputedStyle(h2);
                                    const ml = parseFloat(cs.marginLeft) || 0;
                                    const mr = parseFloat(cs.marginRight) || 0;
                                    if (ml >= 50 && Math.abs(ml - mr) > 2) {
                                        logoIndentLeak = {
                                            h2: (h2.textContent || '').trim().slice(0, 60),
                                            marginLeftPx: Math.round(ml * 10) / 10
                                        };
                                        break;
                                    }
                                }
                            }
                        }

                        return {
                            scrollWidth: cur.scrollWidth,
                            clientWidth: cur.clientWidth,
                            scrollHeight: cur.scrollHeight,
                            clientHeight: cur.clientHeight,
                            brokenImgs,
                            widgetErrors: cur.querySelectorAll('.widget-error').length,
                            katexErrors: cur.querySelectorAll('.katex-error').length,
                            logoOverlap,
                            logoIndentLeak
                        };
                    }""",
                    is_cover,
                )
                if not m:
                    return

                horiz_ok = m["scrollWidth"] <= 1285 and m["clientWidth"] <= 1285
                if not horiz_ok:
                    layout_28px_issues.append({
                        "slide": [h, v],
                        "issue": "horizontal_overflow_28px",
                        "scrollWidth": m["scrollWidth"],
                        "clientWidth": m["clientWidth"],
                    })
                for bim in m["brokenImgs"]:
                    broken_images_all.append({"slide": [h, v], **bim})
                if m["logoOverlap"] is not None:
                    logo_overlaps_all.append({"slide": [h, v], **m["logoOverlap"]})
                if m["logoIndentLeak"] is not None:
                    logo_indent_leaks_all.append({"slide": [h, v], **m["logoIndentLeak"]})

            while steps_taken < max_steps:
                indices = page.evaluate("() => Reveal.getIndices()")
                coord = (int(indices.get("h", 0)), int(indices.get("v", 0)))
                if coord not in seen_coords:
                    seen_coords.add(coord)
                    unique_slides_visited.append(coord)

                route_info = page.evaluate(
                    """() => {
                        const routes = Reveal.availableRoutes();
                        const frags = Reveal.availableFragments();
                        return {
                            hasNext: Boolean(routes.right || routes.down || frags.next),
                            hasNextFrag: Boolean(frags.next)
                        };
                    }"""
                )

                # Inspect the slide once all fragments on this slide have been revealed
                if not route_info["hasNextFrag"]:
                    inspect_current_slide_28px(coord)

                if not route_info["hasNext"]:
                    break

                page.evaluate("() => Reveal.next()")
                page.wait_for_timeout(35)
                steps_taken += 1

            # Plugin keyboard smoke tests: B (chalkboard), C (notes canvas), M (menu) with 0 errors
            page.evaluate("() => Reveal.slide(0, 0)")
            page.wait_for_timeout(100)
            err_before = len(console_errors) + len(page_errors)
            for key in ("b", "b", "c", "c", "m", "m"):
                page.keyboard.press(key)
                page.wait_for_timeout(120)
            err_after = len(console_errors) + len(page_errors)
            plugin_smoke_report = {
                "tested": ["B", "C", "M"],
                "passed": err_after == err_before,
                "errors_added": err_after - err_before,
            }

            # Interactive Widget Test 1: First Quiz (.quiz .quiz-option -> non-empty .quiz-badge; works for vi & en)
            quiz_target = page.evaluate(
                """() => {
                    const opt = document.querySelector('.reveal .slides section .quiz .quiz-option');
                    if (!opt) return null;
                    const sec = opt.closest('section');
                    const idx = Reveal.getIndices(sec);
                    return { h: idx.h || 0, v: idx.v || 0 };
                }"""
            )
            if quiz_target is not None:
                widget_checks["quiz"]["present"] = True
                page.evaluate("({h, v}) => Reveal.slide(h, v, 99)", quiz_target)
                page.wait_for_timeout(120)
                first_opt = page.locator(".reveal .slides section.present .quiz .quiz-option").first
                try:
                    first_opt.click(timeout=3_000)
                    page.wait_for_selector(
                        ".reveal .slides section.present .quiz .quiz-badge",
                        timeout=3_000,
                    )
                    badge_text = (
                        page.locator(".reveal .slides section.present .quiz .quiz-badge")
                        .first.inner_text()
                        .strip()
                    )
                    widget_checks["quiz"]["passed"] = len(badge_text) > 0
                    widget_checks["quiz"]["badge_text"] = badge_text
                except Exception as exc:
                    widget_checks["quiz"]["passed"] = False
                    widget_checks["quiz"]["error"] = str(exc)

            # Interactive Widget Test 2: First Random Picker (.rp-spin-btn or QUAY SỐ/PICK button -> .rp-display.rp-done)
            rp_target = page.evaluate(
                """() => {
                    let btn = document.querySelector('.reveal .slides section .rp-spin-btn');
                    if (!btn) {
                        btn = Array.from(document.querySelectorAll('.reveal .slides section .rp-wrapper button')).find(
                            (b) => /QUAY\\s*SỐ|PICK|SPIN/i.test(b.textContent || '')
                        ) || null;
                    }
                    if (!btn) return null;
                    const sec = btn.closest('section');
                    const idx = Reveal.getIndices(sec);
                    return { h: idx.h || 0, v: idx.v || 0 };
                }"""
            )
            if rp_target is not None:
                widget_checks["random_picker"]["present"] = True
                page.evaluate("({h, v}) => Reveal.slide(h, v, 99)", rp_target)
                page.wait_for_timeout(120)
                try:
                    spin_loc = page.locator(".reveal .slides section.present .rp-spin-btn")
                    if spin_loc.count() > 0:
                        spin_loc.first.click(timeout=3_000)
                    else:
                        page.locator(
                            ".reveal .slides section.present .rp-wrapper button",
                            has_text=re.compile(r"QUAY\s*SỐ|PICK|SPIN", re.IGNORECASE),
                        ).first.click(timeout=3_000)
                    page.wait_for_selector(
                        ".reveal .slides section.present .rp-display.rp-done",
                        timeout=4_000,
                    )
                    picked_val = page.locator(".reveal .slides section.present .rp-display").first.inner_text().strip()
                    widget_checks["random_picker"]["passed"] = picked_val != "?" and len(picked_val) > 0
                    widget_checks["random_picker"]["picked"] = picked_val
                except Exception as exc:
                    widget_checks["random_picker"]["passed"] = False
                    widget_checks["random_picker"]["error"] = str(exc)

            # Interactive Widget Test 3: Match / Order (.mo-wrapper)
            mo_target = page.evaluate(
                """() => {
                    const el = document.querySelector('.reveal .slides section .mo-wrapper');
                    if (!el) return null;
                    const sec = el.closest('section');
                    const idx = Reveal.getIndices(sec);
                    return { h: idx.h || 0, v: idx.v || 0 };
                }"""
            )
            if mo_target is not None:
                widget_checks["match_order"]["present"] = True
                page.evaluate("({h, v}) => Reveal.slide(h, v, 99)", mo_target)
                page.wait_for_timeout(120)
                err_before = len(console_errors) + len(page_errors)
                try:
                    mo_wrap = page.locator(".reveal .slides section.present").last.locator(".mo-wrapper").first
                    left_items = mo_wrap.locator('.mo-left-item, .mo-item[data-col="left"]')
                    right_items = mo_wrap.locator('.mo-right-item, .mo-item[data-col="right"], [data-col="right"]')
                    check_btn = mo_wrap.locator(".mo-check-btn")
                    down_btns = mo_wrap.locator(".mo-move-down:not([disabled]), .mo-down-btn:not([disabled])")
                    up_btns = mo_wrap.locator(".mo-move-up:not([disabled]), .mo-up-btn:not([disabled])")

                    if left_items.count() > 0 and right_items.count() > 0:
                        left_items.first.click(timeout=3_000)
                        right_items.first.click(timeout=3_000)
                        if check_btn.count() > 0 and check_btn.first.is_disabled():
                            pair_count = min(left_items.count(), right_items.count())
                            for idx_p in range(1, pair_count):
                                left_items.nth(idx_p).click(timeout=2_000)
                                right_items.nth(idx_p).click(timeout=2_000)
                        if check_btn.count() > 0:
                            check_btn.first.click(timeout=3_000)
                    elif down_btns.count() > 0 or up_btns.count() > 0:
                        if down_btns.count() > 0:
                            down_btns.first.click(timeout=3_000)
                        else:
                            up_btns.first.click(timeout=3_000)
                        if check_btn.count() > 0:
                            check_btn.first.click(timeout=3_000)
                    elif mo_wrap.locator(".mo-move-up, .mo-move-down, .mo-up-btn, .mo-down-btn").count() > 0:
                        mo_wrap.locator(".mo-move-up, .mo-move-down, .mo-up-btn, .mo-down-btn").first.click(timeout=3_000)
                        if check_btn.count() > 0:
                            check_btn.first.click(timeout=3_000)
                    else:
                        raise RuntimeError("No interactive controls found inside .mo-wrapper")

                    page.wait_for_timeout(100)
                    mo_state = page.evaluate(
                        """() => {
                            let cur = document.querySelector('.reveal .slides section.present');
                            if (cur && cur.querySelector('section.present')) cur = cur.querySelector('section.present');
                            const w = cur ? cur.querySelector('.mo-wrapper') : null;
                            if (!w) return { ok: false, feedback: '', widgetErrors: 0 };
                            const fb = w.querySelector('.mo-feedback, .mo-result, .mo-badge, .mo-status, .mo-score, .mo-msg, .mo-summary, .quiz-badge, [role="status"], [aria-live]');
                            let fbText = '';
                            if (fb) {
                                const cs = getComputedStyle(fb);
                                if (cs.display !== 'none' && cs.visibility !== 'hidden') {
                                    fbText = (fb.textContent || '').trim();
                                }
                            }
                            const hasStateClass = w.querySelectorAll('.mo-correct, .mo-wrong, .mo-result-correct, .mo-result-wrong, .correct, .wrong').length > 0;
                            const widgetErrors = w.querySelectorAll('.widget-error').length;
                            return {
                                ok: (fbText.length > 0 || hasStateClass) && widgetErrors === 0,
                                feedback: fbText,
                                widgetErrors
                            };
                        }"""
                    )
                    err_after = len(console_errors) + len(page_errors)
                    widget_checks["match_order"]["passed"] = bool(mo_state["ok"]) and (err_after == err_before)
                    if mo_state["feedback"]:
                        widget_checks["match_order"]["feedback"] = mo_state["feedback"]
                    if err_after != err_before:
                        widget_checks["match_order"]["errors_added"] = err_after - err_before
                except Exception as exc:
                    widget_checks["match_order"]["passed"] = False
                    widget_checks["match_order"]["error"] = str(exc)

            # Interactive Widget Test 4: Diagram Hotspot (.dh-wrapper -> click .dh-pin -> active pin or detail callout)
            dh_target = page.evaluate(
                """() => {
                    const el = document.querySelector('.reveal .slides section .dh-wrapper');
                    if (!el) return null;
                    const sec = el.closest('section');
                    const idx = Reveal.getIndices(sec);
                    return { h: idx.h || 0, v: idx.v || 0 };
                }"""
            )
            if dh_target is not None:
                widget_checks["diagram_hotspot"]["present"] = True
                page.evaluate("({h, v}) => Reveal.slide(h, v, 99)", dh_target)
                page.wait_for_timeout(120)
                err_before = len(console_errors) + len(page_errors)
                try:
                    dh_before = page.evaluate(
                        """() => {
                            let cur = document.querySelector('.reveal .slides section.present');
                            if (cur && cur.querySelector('section.present')) cur = cur.querySelector('section.present');
                            const w = cur ? cur.querySelector('.dh-wrapper') : null;
                            const detEls = w ? Array.from(w.querySelectorAll('.dh-callout, .dh-detail, .dh-feedback')) : [];
                            const detailText = detEls
                                .filter((el) => {
                                    const cs = getComputedStyle(el);
                                    return cs.display !== 'none' && cs.visibility !== 'hidden';
                                })
                                .map((el) => (el.textContent || '').trim())
                                .filter(Boolean)
                                .join(' | ');
                            return {
                                detailText,
                                hasActive: Boolean(w && w.querySelector('.dh-pin.dh-pin-active, .dh-pin.active, .dh-pin.dh-pin-correct, .dh-pin.dh-pin-wrong'))
                            };
                        }"""
                    )
                    dh_wrap = page.locator(".reveal .slides section.present").last.locator(".dh-wrapper").first
                    dh_wrap.locator(".dh-pin").first.click(timeout=3_000)
                    page.wait_for_timeout(100)
                    dh_after = page.evaluate(
                        """() => {
                            let cur = document.querySelector('.reveal .slides section.present');
                            if (cur && cur.querySelector('section.present')) cur = cur.querySelector('section.present');
                            const w = cur ? cur.querySelector('.dh-wrapper') : null;
                            if (!w) return { hasActive: false, detailText: '', detailVisible: false, widgetErrors: 0 };
                            const detEls = Array.from(w.querySelectorAll('.dh-callout, .dh-detail, .dh-feedback'));
                            const visibleTexts = detEls
                                .filter((el) => {
                                    const cs = getComputedStyle(el);
                                    return cs.display !== 'none' && cs.visibility !== 'hidden';
                                })
                                .map((el) => (el.textContent || '').trim())
                                .filter(Boolean);
                            const detailText = visibleTexts.join(' | ');
                            const detailVisible = visibleTexts.length > 0;
                            return {
                                hasActive: Boolean(w.querySelector('.dh-pin.dh-pin-active, .dh-pin.active, .dh-pin.dh-pin-correct, .dh-pin.dh-pin-wrong')),
                                detailText,
                                detailVisible,
                                widgetErrors: w.querySelectorAll('.widget-error').length
                            };
                        }"""
                    )
                    err_after = len(console_errors) + len(page_errors)
                    detail_updated = (
                        len(dh_after["detailText"]) > 0
                        and dh_after["detailVisible"]
                        and dh_after["detailText"] != dh_before["detailText"]
                    )
                    widget_checks["diagram_hotspot"]["passed"] = (
                        (dh_after["hasActive"] or detail_updated)
                        and dh_after["widgetErrors"] == 0
                        and err_after == err_before
                    )
                    if dh_after["detailText"]:
                        widget_checks["diagram_hotspot"]["detail_text"] = dh_after["detailText"][:120]
                    if err_after != err_before:
                        widget_checks["diagram_hotspot"]["errors_added"] = err_after - err_before
                except Exception as exc:
                    widget_checks["diagram_hotspot"]["passed"] = False
                    widget_checks["diagram_hotspot"]["error"] = str(exc)

            # Interactive Widget Test 5: Branching Scenario (.bs-wrapper -> click choice -> content or breadcrumbs update)
            bs_target = page.evaluate(
                """() => {
                    const el = document.querySelector('.reveal .slides section .bs-wrapper');
                    if (!el) return null;
                    const sec = el.closest('section');
                    const idx = Reveal.getIndices(sec);
                    return { h: idx.h || 0, v: idx.v || 0 };
                }"""
            )
            if bs_target is not None:
                widget_checks["branching_scenario"]["present"] = True
                page.evaluate("({h, v}) => Reveal.slide(h, v, 99)", bs_target)
                page.wait_for_timeout(120)
                err_before = len(console_errors) + len(page_errors)
                try:
                    bs_before = page.evaluate(
                        """() => {
                            let cur = document.querySelector('.reveal .slides section.present');
                            if (cur && cur.querySelector('section.present')) cur = cur.querySelector('section.present');
                            const w = cur ? cur.querySelector('.bs-wrapper') : null;
                            if (!w) return { wrapperText: '', breadcrumbText: '', nodeAttr: '' };
                            const bc = w.querySelector('.bs-breadcrumbs, .bs-breadcrumb');
                            const nodeEl = w.querySelector('[data-node-id]');
                            return {
                                wrapperText: (w.textContent || '').trim(),
                                breadcrumbText: bc ? (bc.textContent || '').trim() : '',
                                nodeAttr: w.getAttribute('data-node') || w.getAttribute('data-current-node') || (nodeEl ? (nodeEl.getAttribute('data-node-id') || '') : '')
                            };
                        }"""
                    )
                    bs_wrap = page.locator(".reveal .slides section.present").last.locator(".bs-wrapper").first
                    bs_wrap.locator(".bs-choice-btn, .bs-choice").first.click(timeout=3_000)
                    page.wait_for_timeout(100)
                    bs_after = page.evaluate(
                        """() => {
                            let cur = document.querySelector('.reveal .slides section.present');
                            if (cur && cur.querySelector('section.present')) cur = cur.querySelector('section.present');
                            const w = cur ? cur.querySelector('.bs-wrapper') : null;
                            if (!w) return { wrapperText: '', breadcrumbText: '', nodeAttr: '', widgetErrors: 0 };
                            const bc = w.querySelector('.bs-breadcrumbs, .bs-breadcrumb');
                            const nodeEl = w.querySelector('[data-node-id]');
                            return {
                                wrapperText: (w.textContent || '').trim(),
                                breadcrumbText: bc ? (bc.textContent || '').trim() : '',
                                nodeAttr: w.getAttribute('data-node') || w.getAttribute('data-current-node') || (nodeEl ? (nodeEl.getAttribute('data-node-id') || '') : ''),
                                widgetErrors: w.querySelectorAll('.widget-error').length
                            };
                        }"""
                    )
                    err_after = len(console_errors) + len(page_errors)
                    updated = (
                        bs_after["wrapperText"] != bs_before["wrapperText"]
                        or bs_after["breadcrumbText"] != bs_before["breadcrumbText"]
                        or bs_after["nodeAttr"] != bs_before["nodeAttr"]
                    )
                    widget_checks["branching_scenario"]["passed"] = (
                        updated
                        and len(bs_after["wrapperText"]) > 0
                        and bs_after["widgetErrors"] == 0
                        and err_after == err_before
                    )
                    if bs_after["breadcrumbText"]:
                        widget_checks["branching_scenario"]["breadcrumb"] = bs_after["breadcrumbText"][:120]
                    if err_after != err_before:
                        widget_checks["branching_scenario"]["errors_added"] = err_after - err_before
                except Exception as exc:
                    widget_checks["branching_scenario"]["passed"] = False
                    widget_checks["branching_scenario"]["error"] = str(exc)

            # Interactive Widget Test 6: Parametric Plot (.pp-wrapper -> range input -> valid SVG curve paths)
            pp_target = page.evaluate(
                """() => {
                    const el = document.querySelector('.reveal .slides section .pp-wrapper');
                    if (!el) return null;
                    const sec = el.closest('section');
                    const idx = Reveal.getIndices(sec);
                    return { h: idx.h || 0, v: idx.v || 0 };
                }"""
            )
            if pp_target is not None:
                widget_checks["parametric_plot"]["present"] = True
                page.evaluate("({h, v}) => Reveal.slide(h, v, 99)", pp_target)
                page.wait_for_timeout(120)
                err_before = len(console_errors) + len(page_errors)
                try:
                    pp_res = page.evaluate(
                        """() => {
                            let cur = document.querySelector('.reveal .slides section.present');
                            if (cur && cur.querySelector('section.present')) cur = cur.querySelector('section.present');
                            const w = cur ? cur.querySelector('.pp-wrapper') : null;
                            if (!w) return { found: false };
                            const firstPath = w.querySelector('.pp-curve-path, .pp-curve');
                            const dBefore = firstPath ? (firstPath.getAttribute('d') || '').trim() : '';
                            const slider = w.querySelector('input[type="range"]');
                            let hadSlider = false;
                            let nextValStr = null;
                            if (slider) {
                                hadSlider = true;
                                const curVal = parseFloat(slider.value);
                                const minVal = slider.min !== '' ? parseFloat(slider.min) : 0;
                                const maxVal = slider.max !== '' ? parseFloat(slider.max) : 10;
                                let nextVal = curVal;
                                if (Number.isFinite(maxVal) && Math.abs(curVal - maxVal) > 1e-9) {
                                    nextVal = maxVal;
                                } else if (Number.isFinite(minVal) && Math.abs(curVal - minVal) > 1e-9) {
                                    nextVal = minVal;
                                } else {
                                    nextVal = Number.isFinite(curVal) ? curVal + 1 : 1;
                                }
                                nextValStr = String(nextVal);
                                slider.value = nextValStr;
                                slider.dispatchEvent(new Event('input', { bubbles: true }));
                            }
                            return { found: true, hadSlider, dBefore, nextValStr };
                        }"""
                    )
                    page.wait_for_timeout(80)
                    pp_after = page.evaluate(
                        """() => {
                            let cur = document.querySelector('.reveal .slides section.present');
                            if (cur && cur.querySelector('section.present')) cur = cur.querySelector('section.present');
                            const w = cur ? cur.querySelector('.pp-wrapper') : null;
                            if (!w) return { pathCount: 0, allValid: false, dAfter: '', widgetErrors: 0 };
                            const paths = Array.from(w.querySelectorAll('.pp-curve-path, .pp-curve'));
                            const ds = paths.map((p) => (p.getAttribute('d') || '').trim());
                            const isValidD = (d) => (
                                d.length > 0 &&
                                /^[Mm]\\s*[-+\\d.]/.test(d) &&
                                !/NaN|Infinity|undefined|null/i.test(d)
                            );
                            return {
                                pathCount: ds.length,
                                allValid: ds.length > 0 && ds.every(isValidD),
                                dAfter: ds[0] || '',
                                widgetErrors: w.querySelectorAll('.widget-error').length
                            };
                        }"""
                    )
                    err_after = len(console_errors) + len(page_errors)
                    widget_checks["parametric_plot"]["passed"] = (
                        bool(pp_res.get("found"))
                        and bool(pp_after["allValid"])
                        and pp_after["widgetErrors"] == 0
                        and err_after == err_before
                    )
                    widget_checks["parametric_plot"]["path_count"] = pp_after["pathCount"]
                    widget_checks["parametric_plot"]["had_slider"] = bool(pp_res.get("hadSlider"))
                    if pp_res.get("hadSlider"):
                        widget_checks["parametric_plot"]["path_changed"] = (
                            pp_after["dAfter"] != pp_res.get("dBefore", "")
                        )
                    if err_after != err_before:
                        widget_checks["parametric_plot"]["errors_added"] = err_after - err_before
                except Exception as exc:
                    widget_checks["parametric_plot"]["passed"] = False
                    widget_checks["parametric_plot"]["error"] = str(exc)

            # Real 56px Geometric Verification (click real A+ toolbar button until 56px!)
            if unique_slides_visited:
                n_vis = len(unique_slides_visited)
                sample_indices = sorted(set([0, n_vis // 4, n_vis // 2, (3 * n_vis) // 4, n_vis - 1]))
                sample_coords = [unique_slides_visited[i] for i in sample_indices]

                page.evaluate("() => Reveal.slide(0, 0)")
                page.wait_for_timeout(80)

                orig_font = page.evaluate(
                    "() => document.querySelector('.reveal') ? document.querySelector('.reveal').style.fontSize : ''"
                )

                # Click the real A+ toolbar button repeatedly until 56px
                a_plus_btn = page.locator(".toolbar button", has_text="A+")
                if a_plus_btn.count() > 0:
                    font_scale_used_toolbar = True
                    for _ in range(25):
                        cur_fs = float(
                            page.evaluate(
                                "() => parseFloat(getComputedStyle(document.querySelector('.reveal')).fontSize) || 28"
                            )
                        )
                        if cur_fs >= 56.0:
                            break
                        a_plus_btn.first.click(timeout=2_000)
                        page.wait_for_timeout(30)
                else:
                    page.evaluate(
                        "() => { const r = document.querySelector('.reveal'); if (r) r.style.fontSize = '56px'; }"
                    )

                font_scale_achieved_px = float(
                    page.evaluate(
                        "() => parseFloat(getComputedStyle(document.querySelector('.reveal')).fontSize) || 28"
                    )
                )

                for h, v in sample_coords:
                    page.evaluate("([h, v]) => Reveal.slide(h, v, 99)", [h, v])
                    page.wait_for_timeout(120)
                    metrics = page.evaluate(
                        """() => {
                            let cur = document.querySelector('.reveal .slides section.present');
                            if (!cur) return null;
                            const nested = cur.querySelector('section.present');
                            if (nested) cur = nested;
                            const rect = cur.getBoundingClientRect();
                            const cs = getComputedStyle(cur);
                            const needsScroll = cur.scrollHeight > cur.clientHeight + 8;
                            let scrollTopAfter = 0;
                            if (needsScroll) {
                                cur.scrollTop = 0;
                                cur.scrollTop = 100;
                                scrollTopAfter = cur.scrollTop;
                                cur.scrollTop = 0;
                            }
                            return {
                                rectWidth: Math.round(rect.width * 10) / 10,
                                rectHeight: Math.round(rect.height * 10) / 10,
                                scrollWidth: cur.scrollWidth,
                                clientWidth: cur.clientWidth,
                                scrollHeight: cur.scrollHeight,
                                clientHeight: cur.clientHeight,
                                overflowY: cs.overflowY,
                                hasOverflowClass: cur.classList.contains('slide-overflow'),
                                needsScroll,
                                scrollTopAfter
                            };
                        }"""
                    )
                    if metrics:
                        rect_ok = metrics["rectHeight"] <= 725 and metrics["rectWidth"] <= 1285
                        horiz_ok = metrics["scrollWidth"] <= metrics["clientWidth"] + 20
                        scroll_ok = (not metrics["needsScroll"]) or (metrics["scrollTopAfter"] > 0)
                        font_scale_checks.append({
                            "slide": [h, v],
                            "rect_ok": rect_ok,
                            "horizontal_ok": horiz_ok,
                            "vertical_scroll_ok": scroll_ok,
                            "metrics": metrics,
                        })

                page.evaluate(
                    "(fs) => { const r = document.querySelector('.reveal'); if (r) r.style.fontSize = fs; }",
                    orig_font,
                )

        browser.close()

    layout_28px_passed = (
        len(layout_28px_issues) == 0
        and len(broken_images_all) == 0
        and widget_error_total == 0
        and katex_error_total == 0
        and len(logo_overlaps_all) == 0
        and len(logo_indent_leaks_all) == 0
    )
    plugins_passed = plugin_buttons_report["passed"] and plugin_smoke_report["passed"]
    font_scale_passed = (
        (not font_scale_checks or font_scale_achieved_px >= 55.5)
        and all(c["rect_ok"] and c["horizontal_ok"] and c["vertical_scroll_ok"] for c in font_scale_checks)
    )
    widgets_passed = (
        widget_checks["quiz"]["passed"]
        and widget_checks["random_picker"]["passed"]
        and widget_checks["match_order"]["passed"]
        and widget_checks["diagram_hotspot"]["passed"]
        and widget_checks["branching_scenario"]["passed"]
        and widget_checks["parametric_plot"]["passed"]
    )
    ok = (
        reveal_ready
        and len(console_errors) == 0
        and len(page_errors) == 0
        and len(external_requests) == 0
        and len(local_404s) == 0
        and layout_28px_passed
        and plugins_passed
        and widgets_passed
        and font_scale_passed
    )

    return {
        "ok": ok,
        "deck": _format_deck_path(deck_path),
        "reveal_ready": reveal_ready,
        "total_slides": total_slides,
        "unique_slides_visited": len(unique_slides_visited),
        "steps_taken": steps_taken,
        "console_errors": console_errors,
        "page_errors": page_errors,
        "external_requests": external_requests,
        "local_404s": local_404s,
        "layout_28px": {
            "passed": layout_28px_passed,
            "horizontal_overflows": layout_28px_issues,
            "broken_images": broken_images_all,
            "widget_errors": widget_error_total,
            "katex_errors": katex_error_total,
            "logo_h2_overlaps": logo_overlaps_all,
            "logo_indent_leaks": logo_indent_leaks_all,
        },
        "plugin_checks": {
            "passed": plugins_passed,
            "buttons": plugin_buttons_report,
            "shortcuts_smoke": plugin_smoke_report,
        },
        "widget_checks": widget_checks,
        "font_scale_56px": {
            "passed": font_scale_passed,
            "achieved_px": font_scale_achieved_px,
            "used_toolbar_button": font_scale_used_toolbar,
            "samples": font_scale_checks,
        },
        "screenshots_saved": screenshots_saved,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Strict offline Playwright QA runner for interactive-slides v5.1.")
    parser.add_argument("deck", help="Path to built HTML deck")
    parser.add_argument("--screenshots-dir", default=None, help="Optional directory to save per-slide PNG screenshots")
    parser.add_argument("--json-out", default=None, help="Optional path to write JSON QA report")
    args = parser.parse_args(argv)

    try:
        report = run_qa(
            deck_path=Path(args.deck).resolve(),
            screenshots_dir=Path(args.screenshots_dir).resolve() if args.screenshots_dir else None,
        )
    except Exception as exc:
        err_report = {"ok": False, "error": str(exc)}
        print(json.dumps(err_report, ensure_ascii=False, indent=2))
        return 1

    output_json = json.dumps(report, ensure_ascii=False, indent=2)
    if args.json_out:
        out_p = Path(args.json_out).resolve()
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_text(output_json, encoding="utf-8")

    print(output_json)
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
