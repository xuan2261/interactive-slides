#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
qa.py — Strict offline headless browser QA runner for interactive-slides v5.

Verifies in headless Chromium (Playwright):
  1. Strict offline mode: aborts ALL http://* and https://* requests and fails on any attempt.
  2. Zero console errors, zero uncaught page errors, zero local 404s.
  3. Reveal.js initializes properly and steps through ALL slides & fragments without error.
  4. Interactive widget smoke checks: clicks first quiz option -> verifies .quiz-badge;
     clicks random-picker spin button (if present) -> verifies .rp-display updates.
  5. Font-size scaling to 56px: verifies overflow-y: auto / .slide-overflow engages
     without horizontal overflow (scrollWidth <= clientWidth + 20).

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

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass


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
    widget_checks: dict[str, Any] = {
        "quiz": {"present": False, "passed": True},
        "random_picker": {"present": False, "passed": True},
    }
    font_scale_checks: list[dict[str, Any]] = []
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
            page.wait_for_timeout(200)
            total_slides = int(page.evaluate("() => Reveal.getTotalSlides()"))

            # Step through ALL slides & fragments
            max_steps = max(total_slides * 15 + 50, 100)
            seen_coords: set[tuple[int, int]] = set()
            slide_shot_counter = 0

            while steps_taken < max_steps:
                indices = page.evaluate("() => Reveal.getIndices()")
                coord = (int(indices.get("h", 0)), int(indices.get("v", 0)))
                if coord not in seen_coords:
                    seen_coords.add(coord)
                    unique_slides_visited.append(coord)
                    if screenshots_dir is not None:
                        slide_shot_counter += 1
                        shot_path = screenshots_dir / f"slide-{slide_shot_counter:02d}.png"
                        page.screenshot(path=str(shot_path))
                        screenshots_saved.append(shot_path.name)

                has_next = bool(
                    page.evaluate(
                        """() => {
                            const routes = Reveal.availableRoutes();
                            const frags = Reveal.availableFragments();
                            return Boolean(routes.right || routes.down || frags.next);
                        }"""
                    )
                )
                if not has_next:
                    break

                page.evaluate("() => Reveal.next()")
                page.wait_for_timeout(35)
                steps_taken += 1

            # Interactive Widget Test 1: First Quiz (.quiz .quiz-option -> .quiz-badge)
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
                page.evaluate(
                    "({h, v}) => Reveal.slide(h, v, 99)",
                    quiz_target,
                )
                page.wait_for_timeout(120)
                first_opt = page.locator(".reveal .slides section.present .quiz .quiz-option").first
                try:
                    first_opt.click(timeout=3_000)
                    page.wait_for_selector(
                        ".reveal .slides section.present .quiz .quiz-badge",
                        timeout=3_000,
                    )
                    badge_text = page.locator(".reveal .slides section.present .quiz .quiz-badge").first.inner_text()
                    widget_checks["quiz"]["passed"] = True
                    widget_checks["quiz"]["badge_text"] = badge_text.strip()
                except Exception as exc:
                    widget_checks["quiz"]["passed"] = False
                    widget_checks["quiz"]["error"] = str(exc)

            # Interactive Widget Test 2: First Random Picker (.rp-spin-btn -> .rp-display)
            rp_target = page.evaluate(
                """() => {
                    const btn = document.querySelector('.reveal .slides section .rp-spin-btn');
                    if (!btn) return null;
                    const sec = btn.closest('section');
                    const idx = Reveal.getIndices(sec);
                    return { h: idx.h || 0, v: idx.v || 0 };
                }"""
            )
            if rp_target is not None:
                widget_checks["random_picker"]["present"] = True
                page.evaluate(
                    "({h, v}) => Reveal.slide(h, v, 99)",
                    rp_target,
                )
                page.wait_for_timeout(120)
                try:
                    page.locator(".reveal .slides section.present .rp-spin-btn").first.click(timeout=3_000)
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

            # Font-Size Scaling Test (56px) on sample slides
            if unique_slides_visited:
                n_vis = len(unique_slides_visited)
                sample_indices = sorted(set([0, n_vis // 4, n_vis // 2, (3 * n_vis) // 4, n_vis - 1]))
                sample_coords = [unique_slides_visited[i] for i in sample_indices]

                orig_font = page.evaluate(
                    "() => document.querySelector('.reveal') ? document.querySelector('.reveal').style.fontSize : ''"
                )
                page.evaluate("() => { const r = document.querySelector('.reveal'); if (r) r.style.fontSize = '56px'; }")

                for h, v in sample_coords:
                    page.evaluate("([h, v]) => Reveal.slide(h, v, 99)", [h, v])
                    page.evaluate(
                        """() => {
                            if (window.EduToolbar && typeof window.EduToolbar.checkSlideOverflow === 'function') {
                                window.EduToolbar.checkSlideOverflow();
                            }
                        }"""
                    )
                    page.wait_for_timeout(80)
                    metrics = page.evaluate(
                        """() => {
                            let cur = document.querySelector('.reveal .slides section.present');
                            if (!cur) return null;
                            const nested = cur.querySelector('section.present');
                            if (nested) cur = nested;
                            const cs = getComputedStyle(cur);
                            return {
                                scrollWidth: cur.scrollWidth,
                                clientWidth: cur.clientWidth,
                                scrollHeight: cur.scrollHeight,
                                clientHeight: cur.clientHeight,
                                overflowY: cs.overflowY,
                                hasOverflowClass: cur.classList.contains('slide-overflow')
                            };
                        }"""
                    )
                    if metrics:
                        horiz_ok = metrics["scrollWidth"] <= metrics["clientWidth"] + 20
                        vert_overflow = metrics["scrollHeight"] > metrics["clientHeight"] + 8
                        scroll_ok = (not vert_overflow) or (
                            metrics["overflowY"] in ("auto", "scroll") and metrics["hasOverflowClass"]
                        )
                        font_scale_checks.append({
                            "slide": [h, v],
                            "horizontal_ok": horiz_ok,
                            "vertical_scroll_ok": scroll_ok,
                            "metrics": metrics,
                        })

                page.evaluate(
                    "(fs) => { const r = document.querySelector('.reveal'); if (r) r.style.fontSize = fs; }",
                    orig_font,
                )

        browser.close()

    font_scale_passed = all(c["horizontal_ok"] and c["vertical_scroll_ok"] for c in font_scale_checks)
    widgets_passed = widget_checks["quiz"]["passed"] and widget_checks["random_picker"]["passed"]
    ok = (
        reveal_ready
        and len(console_errors) == 0
        and len(page_errors) == 0
        and len(external_requests) == 0
        and len(local_404s) == 0
        and widgets_passed
        and font_scale_passed
    )

    return {
        "ok": ok,
        "deck": str(deck_path.resolve()),
        "reveal_ready": reveal_ready,
        "total_slides": total_slides,
        "unique_slides_visited": len(unique_slides_visited),
        "steps_taken": steps_taken,
        "console_errors": console_errors,
        "page_errors": page_errors,
        "external_requests": external_requests,
        "local_404s": local_404s,
        "widget_checks": widget_checks,
        "font_scale_56px": {
            "passed": font_scale_passed,
            "samples": font_scale_checks,
        },
        "screenshots_saved": screenshots_saved,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Strict offline Playwright QA runner for interactive-slides v5.")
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
