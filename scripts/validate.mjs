#!/usr/bin/env node
/**
 * validate.mjs — Static structural, offline, schema, and pedagogical validator
 * for interactive-slides v5.
 *
 * CLI:
 *   node scripts/validate.mjs <deck.html> [--profile auto|general|hvhq] [--min-quizzes 3] [--json] [--strict] [--outline <outline.json>]
 *
 * Exits 0 if 0 errors, exits 1 if >= 1 error.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  getCanonicalWidgets,
  getExerciseWidgets,
  detectUsedPacks,
  isValidBcp47Lang
} from './packs.mjs';

export const CANONICAL_WIDGETS = getCanonicalWidgets();

export const INTERACTIVE_EXERCISES = getExerciseWidgets();

const LEGACY_EXERCISE_CLASSES = [
  'conversion-exercise',
  'truth-table-exercise',
  'timing-diagram-exercise',
  'tt-exercise',
  'td-exercise'
];

export function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

export function parseTagAttrs(attrString) {
  const attrs = {};
  const cleaned = String(attrString || '').replace(/\/\s*$/, '');
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    const name = m[1].toLowerCase();
    const val = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : (m[4] !== undefined ? m[4] : ''));
    attrs[name] = val;
  }
  return attrs;
}

/** Quote-aware opening HTML tag regex (handles > inside quoted attributes like data-config or alt="A -> B") */
export const OPEN_TAG_RE = /<([a-zA-Z][a-zA-Z0-9-]*)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;

/** Keep opening <script ...> and <style ...> tags, strip their inner code bodies (quote-aware) */
export function stripScriptAndStyleBodies(html) {
  return String(html || '')
    .replace(/<script\b((?:"[^"]*"|'[^']*'|[^>"'])*)>[\s\S]*?<\/script\s*>/gi, '<script$1></script>')
    .replace(/<style\b((?:"[^"]*"|'[^']*'|[^>"'])*)>[\s\S]*?<\/style\s*>/gi, '<style$1></style>');
}

/** Extract all leaf <section> slides using a quote-aware tag scanner and proper nesting stack */
export function extractLeafSections(htmlNoScripts) {
  const clean = String(htmlNoScripts || '').replace(/<!--[\s\S]*?-->/g, '');
  // Consume ALL HTML tags quote-aware so "<section>...</section>" inside data-config never fools nesting
  const tokenRe = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  const stack = [];
  const allSections = [];
  let m;

  while ((m = tokenRe.exec(clean)) !== null) {
    if (m[2].toLowerCase() !== 'section') continue;
    const isClose = m[1] === '/';
    if (!isClose) {
      const node = {
        attrs: m[3] || '',
        openStart: m.index,
        contentStart: m.index + m[0].length,
        hasChildSection: false
      };
      if (stack.length > 0) {
        stack[stack.length - 1].hasChildSection = true;
      }
      stack.push(node);
    } else if (stack.length > 0) {
      const node = stack.pop();
      node.contentEnd = m.index;
      node.closeEnd = m.index + m[0].length;
      node.innerHtml = clean.slice(node.contentStart, node.contentEnd);
      node.outerHtml = clean.slice(node.openStart, node.closeEnd);
      allSections.push(node);
    }
  }

  // Sort by source order and return only leaf sections
  return allSections
    .filter((s) => !s.hasChildSection)
    .sort((a, b) => a.openStart - b.openStart);
}

/** Validate a quiz configuration object (canonical or legacy) */
function validateQuizConfig(cfg, label, errors) {
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) {
    errors.push(`${label}: config must be a JSON object.`);
    return;
  }

  // Default type to 'mcq' when omitted (matches quiz-engine.js & authoring-contract.md)
  const type =
    cfg.type === undefined
      ? 'mcq'
      : (typeof cfg.type === 'string' ? cfg.type.toLowerCase().trim() : '');
  if (!['mcq', 'tf', 'fill'].includes(type)) {
    errors.push(`${label}: "type" must be one of "mcq", "tf", "fill" (got ${JSON.stringify(cfg.type)}).`);
    return;
  }

  if (typeof cfg.question !== 'string' || !cfg.question.trim()) {
    errors.push(`${label}: "question" must be a non-empty string.`);
  }

  if (type === 'mcq') {
    if (!Array.isArray(cfg.options) || cfg.options.length < 2 || cfg.options.length > 6) {
      errors.push(`${label}: mcq "options" must be an array of 2 to 6 items.`);
    } else {
      cfg.options.forEach((opt, i) => {
        if (typeof opt !== 'string' || !opt.trim()) {
          errors.push(`${label}: mcq option[${i}] must be a non-empty string.`);
        }
      });
      if (
        typeof cfg.correct !== 'number' ||
        !Number.isInteger(cfg.correct) ||
        cfg.correct < 0 ||
        cfg.correct >= cfg.options.length
      ) {
        errors.push(
          `${label}: mcq "correct" must be an integer in 0..${cfg.options.length - 1} (got ${JSON.stringify(cfg.correct)}).`
        );
      }
    }
  } else if (type === 'tf') {
    const validBool = typeof cfg.correct === 'boolean';
    const validIdx = Number.isInteger(cfg.correct) && (cfg.correct === 0 || cfg.correct === 1);
    if (!validBool && !validIdx) {
      errors.push(`${label}: tf "correct" must be boolean or 0|1 (got ${JSON.stringify(cfg.correct)}).`);
    }
    if (cfg.options !== undefined && (!Array.isArray(cfg.options) || cfg.options.length !== 2)) {
      errors.push(`${label}: tf "options" when provided must have exactly 2 items.`);
    }
  } else if (type === 'fill') {
    const hasNonEmptyAnswer = (a) => a !== null && a !== undefined && String(a).trim().length > 0;
    const hasAnswer =
      hasNonEmptyAnswer(cfg.correct) ||
      (Array.isArray(cfg.answers) && cfg.answers.some(hasNonEmptyAnswer));
    if (!hasAnswer) {
      errors.push(`${label}: fill quiz must provide a non-empty "correct" value or "answers" array.`);
    }
  }

  if (typeof cfg.explanation !== 'string' || !cfg.explanation.trim()) {
    errors.push(`${label}: "explanation" must be a non-empty string.`);
  }
}

/**
 * Run all validation checks against an HTML deck string.
 * @param {string} html
 * @param {object} options { minQuizzes?: number, strict?: boolean, outlinePath?: string, profile?: 'auto'|'general'|'hvhq' }
 */
export function validateDeck(html, options = {}) {
  const {
    minQuizzes = 3,
    strict = false,
    outlinePath = null,
    profile = 'auto'
  } = options;

  const requestedProfile = String(profile || 'auto').toLowerCase().trim();
  if (!['auto', 'general', 'hvhq'].includes(requestedProfile)) {
    throw new Error(`Invalid profile "${profile}": expected "auto", "general", or "hvhq".`);
  }

  const errors = [];
  const warnings = [];

  const htmlNoBodies = stripScriptAndStyleBodies(html);
  const htmlNoComments = htmlNoBodies.replace(/<!--[\s\S]*?-->/g, '');
  const sections = extractLeafSections(htmlNoBodies);

  // 1. Quote-aware scan of ALL tags for offline violations, <html> lang, <meta viewport>, .hvhq-logo, and <img> alt
  const externalRe = /^(?:https?:)?\/\//i;
  let htmlTagFound = false;
  let htmlLang = '';
  let viewportCount = 0;
  let imgIndex = 0;
  let hasHvhqLogo = false;

  for (const m of htmlNoComments.matchAll(OPEN_TAG_RE)) {
    const tag = m[1].toLowerCase();
    const attrs = parseTagAttrs(m[2]);
    const tagClasses = (attrs.class || '').split(/\s+/).filter(Boolean);
    if (tagClasses.includes('hvhq-logo')) {
      hasHvhqLogo = true;
    }

    if (tag === 'html') {
      htmlTagFound = true;
      htmlLang = attrs.lang || '';
    } else if (tag === 'meta') {
      if ((attrs.name || '').toLowerCase() === 'viewport') {
        viewportCount++;
      }
    } else if (tag === 'script') {
      if (attrs.src && externalRe.test(attrs.src.trim())) {
        errors.push(`External script URL forbidden (offline-first): <script src="${attrs.src}">`);
      }
    } else if (tag === 'link') {
      if (attrs.href && externalRe.test(attrs.href.trim())) {
        errors.push(`External link URL forbidden (offline-first): <link href="${attrs.href}">`);
      }
    } else if (tag === 'img') {
      imgIndex++;
      if (attrs.src && externalRe.test(attrs.src.trim())) {
        errors.push(`External image URL forbidden (offline-first): <img src="${attrs.src}">`);
      }
      if (!attrs.alt || !attrs.alt.trim()) {
        const srcPreview = (attrs.src || '').slice(0, 60);
        errors.push(`Image #${imgIndex} is missing a non-empty alt attribute (src="${srcPreview}").`);
      }
    } else if (tag === 'iframe') {
      if (attrs.src && externalRe.test(attrs.src.trim())) {
        errors.push(`External iframe URL forbidden (offline-first): <iframe src="${attrs.src}">`);
      }
    } else if (tag === 'video' || tag === 'audio' || tag === 'source') {
      if (attrs.src && externalRe.test(attrs.src.trim())) {
        errors.push(`External ${tag} URL forbidden (offline-first): <${tag} src="${attrs.src}">`);
      }
      if (attrs.poster && externalRe.test(attrs.poster.trim())) {
        errors.push(`External ${tag} poster URL forbidden (offline-first): <${tag} poster="${attrs.poster}">`);
      }
    }

    // Check inline style="..." for external url(https?:...)
    if (attrs.style) {
      for (const um of attrs.style.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)/gi)) {
        const u = (um[1] ?? um[2] ?? um[3] ?? '').trim();
        if (externalRe.test(u)) {
          errors.push(`External CSS url() in inline style forbidden (offline-first): url("${u}")`);
        }
      }
    }
  }

  // 1b. Check CSS @import and url(https?:...) inside <style> blocks (skipping HTML & CSS comments)
  const htmlNoScriptBodies = String(html || '').replace(
    /<script\b((?:"[^"]*"|'[^']*'|[^>"'])*)>[\s\S]*?<\/script\s*>/gi,
    '<script$1></script>'
  );
  const styleBlockRe = /(<!--[\s\S]*?-->)|<style\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/style\s*>/gi;
  for (const sm of htmlNoScriptBodies.matchAll(styleBlockRe)) {
    if (sm[1]) continue; // skip HTML comments
    const cssNoComments = String(sm[3] || '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const im of cssNoComments.matchAll(/@import\s+(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s;)]+))/gi)) {
      const target = (im[1] ?? im[2] ?? im[3] ?? '').trim();
      if (externalRe.test(target)) {
        errors.push(`External CSS @import forbidden (offline-first): @import "${target}"`);
      }
    }
    for (const um of cssNoComments.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)/gi)) {
      const u = (um[1] ?? um[2] ?? um[3] ?? '').trim();
      if (externalRe.test(u)) {
        errors.push(`External CSS url() forbidden (offline-first): url("${u}")`);
      }
    }
  }

  // 2. Zero leftover template markers
  const markers = [
    '{{LANG}}',
    '{{BODY_CLASS}}',
    '{{TITLE}}',
    '{{THEME_OVERRIDE}}',
    '{{LOGO_HTML}}',
    '{{SLIDES}}',
    '@@META@@',
    '@@TITLE@@',
    '@@THEME_OVERRIDE@@',
    '@@SLIDES@@',
    '@@QUIZ_ENGINE@@',
    '<!-- missing:'
  ];
  // Check body-stripped HTML PLUS the raw <style id="theme-override"> block
  const themeStyleMatch = html.match(
    /<style\b(?:"[^"]*"|'[^']*'|[^>"'])*\bid\s*=\s*["']theme-override["'](?:"[^"]*"|'[^']*'|[^>"'])*>([\s\S]*?)<\/style\s*>/i
  );
  const markerSearchSpace = htmlNoBodies + '\n' + (themeStyleMatch ? themeStyleMatch[1] : '');
  for (const mk of markers) {
    if (markerSearchSpace.includes(mk)) {
      errors.push(`Leftover template marker detected: "${mk}"`);
    }
  }

  // 3. Valid BCP-47 <html lang="..."> and single <meta name="viewport">
  if (!htmlTagFound) {
    errors.push('Missing <html> root tag.');
  } else if (!isValidBcp47Lang(htmlLang)) {
    errors.push(
      `Root <html> must declare a valid BCP-47 lang attribute (e.g. "vi", "en", "en-US"; found lang=${JSON.stringify(htmlLang)}).`
    );
  }

  if (viewportCount !== 1) {
    errors.push(`Expected exactly 1 <meta name="viewport"> tag, found ${viewportCount}.`);
  }

  // 4 & 5. Canonical [data-widget], [data-config] JSON, quiz validation & legacy .quiz
  const widgetsFound = {};
  let quizCount = 0;

  for (const m of htmlNoComments.matchAll(OPEN_TAG_RE)) {
    const attrs = parseTagAttrs(m[2]);
    const hasWidget = Object.prototype.hasOwnProperty.call(attrs, 'data-widget');
    const hasConfig = Object.prototype.hasOwnProperty.call(attrs, 'data-config');
    const classes = (attrs.class || '').split(/\s+/).filter(Boolean);

    let parsedCfg = null;
    let configValid = true;
    if (hasConfig) {
      const rawJson = decodeHtmlEntities(attrs['data-config']);
      try {
        parsedCfg = JSON.parse(rawJson);
      } catch (err) {
        configValid = false;
        const wName = hasWidget ? attrs['data-widget'] : m[1];
        errors.push(`Invalid JSON in data-config for "${wName}": ${err.message}`);
      }
    }

    if (hasWidget) {
      const wName = (attrs['data-widget'] || '').trim();
      if (!CANONICAL_WIDGETS.has(wName)) {
        errors.push(`Unknown widget data-widget="${wName}" (not in canonical ${CANONICAL_WIDGETS.size}-widget registry).`);
      } else {
        widgetsFound[wName] = (widgetsFound[wName] || 0) + 1;
      }

      if (wName === 'quiz') {
        quizCount++;
        if (!hasConfig) {
          errors.push(`Quiz #${quizCount} ([data-widget="quiz"]) is missing required data-config JSON.`);
        } else if (configValid) {
          validateQuizConfig(parsedCfg, `Quiz #${quizCount}`, errors);
        }
      }
    } else if (classes.includes('quiz') && (attrs['data-options'] !== undefined || attrs['data-question'] !== undefined)) {
      // Legacy .quiz[data-options] / .quiz[data-type="tf"] validation
      quizCount++;
      const legacyType = (attrs['data-type'] || 'mcq').toLowerCase().trim();
      let legacyOpts = undefined;
      let optsOk = true;
      if (attrs['data-options'] !== undefined) {
        try {
          legacyOpts = JSON.parse(decodeHtmlEntities(attrs['data-options']));
        } catch (err) {
          errors.push(`Legacy Quiz #${quizCount}: invalid JSON in data-options (${err.message}).`);
          optsOk = false;
        }
      }
      if (optsOk) {
        let legacyCorrect;
        if (legacyType === 'fill') {
          legacyCorrect = attrs['data-answer'] !== undefined ? attrs['data-answer'] : (attrs['data-correct'] || '');
        } else if (legacyType === 'tf') {
          const rawC = (attrs['data-correct'] || '').trim().toLowerCase();
          if (rawC === 'true') legacyCorrect = true;
          else if (rawC === 'false') legacyCorrect = false;
          else if (/^\d+$/.test(rawC)) legacyCorrect = parseInt(rawC, 10);
          else legacyCorrect = NaN;
        } else {
          legacyCorrect =
            attrs['data-correct'] !== undefined && /^\d+$/.test(attrs['data-correct'].trim())
              ? parseInt(attrs['data-correct'], 10)
              : NaN;
        }

        const legacyCfg = {
          type: legacyType,
          question: decodeHtmlEntities(attrs['data-question'] || ''),
          correct: legacyCorrect,
          explanation: decodeHtmlEntities(attrs['data-explanation'] || '')
        };
        if (legacyOpts !== undefined) {
          legacyCfg.options = legacyOpts;
        }
        validateQuizConfig(legacyCfg, `Legacy Quiz #${quizCount}`, errors);
      }
    }
  }

  // 6. Quiz count >= minQuizzes
  if (quizCount < minQuizzes) {
    const msg = `Quiz count is ${quizCount}, below recommended minimum ${minQuizzes}.`;
    if (strict) {
      errors.push(msg);
    } else {
      warnings.push(msg);
    }
  }

  // 7. Per-section checks: security (<script>/<iframe>/on*=), max 1 interactive exercise, & speaker notes
  sections.forEach((sec, idx) => {
    const slideNum = idx + 1;
    let exerciseCount = 0;
    let hasSpeakerNotes = false;

    const secAttrs = parseTagAttrs(sec.attrs || '');
    for (const attrName of Object.keys(secAttrs)) {
      if (/^on[a-z]+$/i.test(attrName)) {
        errors.push(
          `Slide #${slideNum}: inline event handler attribute "${attrName}" on <section> is forbidden (security policy).`
        );
      }
    }

    for (const m of sec.innerHtml.matchAll(OPEN_TAG_RE)) {
      const tag = m[1].toLowerCase();
      const attrs = parseTagAttrs(m[2]);
      const wName = (attrs['data-widget'] || '').trim();
      const classes = (attrs.class || '').split(/\s+/).filter(Boolean);

      if (tag === 'script') {
        errors.push(`Slide #${slideNum}: <script> tag is forbidden inside <section> (security policy).`);
      } else if (tag === 'iframe') {
        errors.push(`Slide #${slideNum}: <iframe> tag is forbidden inside <section> (security/offline policy).`);
      }
      for (const attrName of Object.keys(attrs)) {
        if (/^on[a-z]+$/i.test(attrName)) {
          errors.push(
            `Slide #${slideNum}: inline event handler attribute "${attrName}" on <${tag}> is forbidden inside <section> (security policy).`
          );
        }
      }

      if (INTERACTIVE_EXERCISES.has(wName)) {
        exerciseCount++;
      } else if (!wName && LEGACY_EXERCISE_CLASSES.some((c) => classes.includes(c))) {
        exerciseCount++;
      }
      if (tag === 'aside' && classes.includes('notes')) {
        hasSpeakerNotes = true;
      }
    }
    if (exerciseCount > 1) {
      errors.push(
        `Slide #${slideNum} has ${exerciseCount} interactive exercises (max 1 per <section>: conversion-exercise / tt-exercise / td-exercise).`
      );
    }
    if (idx > 0 && !hasSpeakerNotes) {
      const msg = `Slide #${slideNum} is missing speaker notes (<aside class="notes">).`;
      if (strict) {
        errors.push(msg);
      } else {
        warnings.push(msg);
      }
    }
  });

  // 9. No hardcoded hex colors inside inline style="..." on <section> content (except inside <svg>)
  const hexColorRe = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
  sections.forEach((sec, idx) => {
    const slideNum = idx + 1;
    // Strip <svg ...>...</svg> blocks inside section
    const noSvg = sec.outerHtml.replace(/<svg\b[\s\S]*?<\/svg>/gi, '');
    for (const m of noSvg.matchAll(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
      const styleVal = m[1] !== undefined ? m[1] : m[2];
      const hexMatches = styleVal.match(hexColorRe);
      if (hexMatches && hexMatches.length > 0) {
        errors.push(
          `Slide #${slideNum}: hardcoded hex color (${hexMatches.join(', ')}) in inline style="${styleVal.slice(0, 80)}" — use CSS variables (var(--accent), etc.).`
        );
      }
    }
  });

  // Resolve effective validation profile:
  // 'auto' -> 'hvhq' if HTML has .hvhq-logo, any DTSo widget/legacy selector, or "Học viện Hải quân"; else 'general'.
  const fullSlidesText = sections.map((s) => s.innerHtml).join('\n');
  const usedPacks = detectUsedPacks(fullSlidesText);
  const hasHvhqText = /học\s+viện\s+hải\s+quân/i.test(htmlNoComments.normalize('NFC'));
  const resolvedProfile =
    requestedProfile !== 'auto'
      ? requestedProfile
      : (hasHvhqLogo || usedPacks.has('dtso') || hasHvhqText ? 'hvhq' : 'general');

  // 10. Pedagogical structure checks (warnings in default mode, promoted to errors under --strict)
  const pushPedagogy = (msg) => {
    if (strict) errors.push(msg);
    else warnings.push(msg);
  };

  if (sections.length === 0) {
    errors.push('Deck contains 0 <section> slides.');
  } else {
    const firstSlide = sections[0].innerHtml;
    if (!/<h1\b/i.test(firstSlide)) {
      pushPedagogy('Pedagogy: first slide is missing an <h1> title heading.');
    }

    // HVHQ-only check: KTBC / random-picker is NOT required in 'general' profile
    if (resolvedProfile === 'hvhq') {
      const hasKtbc =
        Boolean(widgetsFound['random-picker']) ||
        /class=["'][^"']*random-picker/i.test(fullSlidesText) ||
        /kiểm\s+tra\s+bài\s+cũ|\bKTBC\b/i.test(fullSlidesText.normalize('NFC'));
      if (!hasKtbc) {
        pushPedagogy('Pedagogy: no random-picker widget or "Kiểm tra bài cũ" (KTBC) slide detected.');
      }
    }

    const tailHtml = sections.slice(-2).map((s) => s.innerHtml).join('\n').normalize('NFC');
    const hasSummary =
      /tổng\s+kết|tóm\s+tắt|ghi\s+nhớ|kết\s+luận|ôn\s+tập|hướng\s+dẫn\s+nghiên\s+cứu|\bsummary\b|key\s+takeaways|\bconclusion\b|\brecap\b|\breview\b/i.test(
        tailHtml
      );
    if (!hasSummary) {
      pushPedagogy(
        'Pedagogy: no summary slide ("Tổng kết" / "Tóm tắt" / "Ghi nhớ" / "Summary" / "Key Takeaways") detected near end of deck.'
      );
    }
  }

  // 11. Optional --outline <outline.json> source coverage check (including <!-- replaced-image: ... -->)
  let outlineCoverage = null;
  if (outlinePath) {
    const absOutline = path.resolve(outlinePath);
    if (!fs.existsSync(absOutline)) {
      errors.push(`Outline file not found: ${absOutline}`);
    } else {
      const outline = JSON.parse(fs.readFileSync(absOutline, 'utf8'));
      const sourceSlideCount = Number(outline.slide_count || (outline.slides ? outline.slides.length : 0));
      const slideRatio = sourceSlideCount > 0 ? +(sections.length / sourceSlideCount).toFixed(2) : 1;

      if (sourceSlideCount > 0 && slideRatio < 0.5) {
        const msg = `Outline coverage: deck has ${sections.length} slides vs ${sourceSlideCount} source slides (ratio ${slideRatio} < 0.50).`;
        if (strict) {
          errors.push(msg);
        } else {
          warnings.push(msg);
        }
      }

      // Collect explicit <!-- replaced-image: <filename> (...) --> declarations in the deck
      const replacedDeclared = new Set();
      for (const rm of String(html || '').matchAll(/<!--\s*replaced-image\s*:\s*([^\s(,;>]+)(?:[\s\S]*?)-->/gi)) {
        const ref = rm[1].trim().replace(/\\/g, '/');
        if (ref) {
          replacedDeclared.add(ref);
          replacedDeclared.add(path.basename(ref));
        }
      }

      // Collect all browser-compatible images from outline
      const expectedImgs = [];
      for (const s of outline.slides || []) {
        for (const im of s.images || []) {
          if (im.browser_compatible !== false && im.filename) {
            expectedImgs.push(im);
          }
        }
      }

      const outlineDir = path.dirname(absOutline);
      const missingImgs = [];
      const coveredImgs = [];
      const replacedImgs = [];

      for (const im of expectedImgs) {
        const fname = im.filename;
        const relNorm = (im.rel_path || '').replace(/\\/g, '/');

        let covered = false;
        if (replacedDeclared.has(fname) || (relNorm && replacedDeclared.has(relNorm))) {
          covered = true;
          replacedImgs.push(fname);
        } else if (htmlNoComments.includes(fname) || (relNorm && htmlNoComments.includes(relNorm))) {
          covered = true;
        }

        // Also check base64 match if image was inlined by build.mjs
        if (!covered && im.rel_path) {
          const diskImg = path.resolve(outlineDir, im.rel_path);
          if (fs.existsSync(diskImg)) {
            const b64Sample = fs.readFileSync(diskImg).toString('base64').slice(0, 96);
            if (b64Sample.length >= 32 && htmlNoComments.includes(b64Sample)) {
              covered = true;
            }
          }
        }
        if (covered) {
          coveredImgs.push(fname);
        } else {
          missingImgs.push(fname);
        }
      }

      outlineCoverage = {
        sourceSlides: sourceSlideCount,
        deckSlides: sections.length,
        slideRatio,
        expectedImages: expectedImgs.length,
        coveredImages: coveredImgs.length,
        replacedImages: replacedImgs,
        missingImages: missingImgs
      };

      if (missingImgs.length > 0) {
        const msg = `Outline image coverage: ${missingImgs.length}/${expectedImgs.length} extracted image(s) not referenced or accounted for: ${missingImgs.slice(0, 8).join(', ')}${missingImgs.length > 8 ? ' ...' : ''}`;
        if (strict) {
          errors.push(msg);
        } else {
          warnings.push(msg);
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    profile: resolvedProfile,
    lang: htmlLang,
    stats: {
      slides: sections.length,
      quizzes: quizCount,
      widgets: widgetsFound,
      images: imgIndex
    },
    outlineCoverage,
    errors,
    warnings
  };
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === '--json' || t === '--strict' || t === '--help') {
      args[t.slice(2)] = true;
    } else if (t.startsWith('--') && t.includes('=')) {
      const eq = t.indexOf('=');
      args[t.slice(2, eq)] = t.slice(eq + 1);
    } else if (t.startsWith('--') && argv[i + 1] !== undefined) {
      args[t.slice(2)] = argv[++i];
    } else {
      args._.push(t);
    }
  }
  return args;
}

function runCli() {
  const args = parseArgs(process.argv.slice(2));
  const deckPath = args._[0];
  if (args.help || !deckPath) {
    console.log(
      'Usage: node scripts/validate.mjs <deck.html> [--profile auto|general|hvhq] [--min-quizzes 3] [--json] [--strict] [--outline <outline.json>]'
    );
    process.exit(args.help ? 0 : 1);
  }

  const absDeck = path.resolve(deckPath);
  if (!fs.existsSync(absDeck)) {
    console.error(`ERROR: Deck file not found: ${absDeck}`);
    process.exit(1);
  }

  const html = fs.readFileSync(absDeck, 'utf8');
  const minQuizzes = args['min-quizzes'] !== undefined ? parseInt(args['min-quizzes'], 10) : 3;
  let report;
  try {
    report = validateDeck(html, {
      minQuizzes: Number.isFinite(minQuizzes) ? minQuizzes : 3,
      strict: Boolean(args.strict),
      outlinePath: args.outline || null,
      profile: args.profile || 'auto'
    });
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const status = report.ok ? 'PASS' : 'FAIL';
    console.log(`[validate] ${status} — ${path.basename(absDeck)} (profile=${report.profile}, lang=${report.lang || 'none'})`);
    console.log(
      `  Slides: ${report.stats.slides} | Quizzes: ${report.stats.quizzes} | Images: ${report.stats.images} | Errors: ${report.errors.length} | Warnings: ${report.warnings.length}`
    );
    if (report.outlineCoverage) {
      const oc = report.outlineCoverage;
      console.log(
        `  Outline coverage: slides ${oc.deckSlides}/${oc.sourceSlides} (${oc.slideRatio}x), images ${oc.coveredImages}/${oc.expectedImages}`
      );
    }
    for (const e of report.errors) console.error(`  [ERROR] ${e}`);
    for (const w of report.warnings) console.warn(`  [WARN]  ${w}`);
  }

  process.exit(report.ok ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli();
}
