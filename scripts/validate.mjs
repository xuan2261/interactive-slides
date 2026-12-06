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
  isValidBcp47Lang,
  stripHtmlComments,
  getProfileConfig
} from './packs.mjs';

export { stripHtmlComments };

export const CANONICAL_WIDGETS = getCanonicalWidgets();

export const INTERACTIVE_EXERCISES = getExerciseWidgets();

const LEGACY_EXERCISE_CLASSES = [
  'conversion-exercise',
  'truth-table-exercise',
  'timing-diagram-exercise',
  'tt-exercise',
  'td-exercise'
];

const URL_ATTRS = new Set(['href', 'xlink:href', 'src', 'action', 'formaction', 'data', 'poster']);
const FORBIDDEN_SLIDE_TAGS = new Set(['script', 'iframe', 'object', 'embed', 'base']);

export function decodeHtmlEntities(str) {
  return String(str || '').replace(
    /&(quot|apos|lt|gt|amp|#(\d+)|#x([0-9a-fA-F]+));/g,
    (full, body, dec, hex) => {
      if (dec !== undefined) {
        const cp = parseInt(dec, 10);
        return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full;
      }
      if (hex !== undefined) {
        const cp = parseInt(hex, 16);
        return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full;
      }
      switch (body) {
        case 'quot': return '"';
        case 'apos': return "'";
        case 'lt': return '<';
        case 'gt': return '>';
        case 'amp': return '&';
        default: return full;
      }
    }
  );
}

/** Check whether an attribute URL value uses javascript:, vbscript:, or dangerous data: schemes */
function isDangerousUrl(val) {
  const decoded = String(val || '')
    .replace(/&(?:colon|tab|newline);/gi, (m) => (m.toLowerCase() === '&colon;' ? ':' : ' '))
    .replace(/&#(\d+);?/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);?/gi, (_, hex) => {
      const cp = parseInt(hex, 16);
      return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    });
  const norm = decodeHtmlEntities(decoded).replace(/[\x00-\x20]+/g, '');
  return /^(?:javascript|vbscript):/i.test(norm) || /^data:(?:text\/html|application\/xhtml)/i.test(norm);
}

/**
 * Parse HTML5 attributes from `s[start..end)` following the HTML5 tokenizer rules:
 * - Skips whitespace and `/` between attributes
 * - Reads attribute name (`[^\s=/>]+`, allowing leading `=` if malformed)
 * - Reads value after `=` as quoted ONLY if `"` or `'` immediately follows `=` (after optional ws);
 *   otherwise reads unquoted value until whitespace or `>`
 */
function parseHtml5AttrLoop(s, start, len, stopAtGt) {
  const attrs = {};
  const attrEntries = [];
  let selfClosing = false;
  let p = start;

  while (p < len) {
    let sawSlash = false;
    while (p < len && (s[p] === '/' || /\s/.test(s[p]))) {
      sawSlash = s[p] === '/';
      p++;
    }
    if (p >= len) break;
    if (stopAtGt && s[p] === '>') {
      selfClosing = sawSlash;
      p++;
      break;
    }

    const nameStart = p;
    while (p < len && (p === nameStart ? !/[\s/>]/.test(s[p]) : !/[\s=/>]/.test(s[p]))) {
      p++;
    }
    const attrName = s.slice(nameStart, p).toLowerCase();

    let attrVal = '';
    while (p < len && /\s/.test(s[p])) {
      p++;
    }
    if (p < len && s[p] === '=') {
      p++;
      while (p < len && /\s/.test(s[p])) {
        p++;
      }
      if (p < len && (s[p] === '"' || s[p] === "'")) {
        const quote = s[p++];
        const valStart = p;
        const closeQuote = s.indexOf(quote, p);
        if (closeQuote === -1) {
          attrVal = s.slice(valStart);
          p = len;
        } else {
          attrVal = s.slice(valStart, closeQuote);
          p = closeQuote + 1;
        }
      } else {
        const valStart = p;
        while (p < len && !/[\s>]/.test(s[p])) {
          p++;
        }
        attrVal = s.slice(valStart, p);
      }
    }

    if (attrName) {
      attrEntries.push([attrName, attrVal]);
      if (!Object.prototype.hasOwnProperty.call(attrs, attrName)) {
        attrs[attrName] = attrVal;
      }
    }
  }

  return { attrs, attrEntries, selfClosing, endPos: p };
}

export function parseTagAttrs(attrString) {
  if (attrString && typeof attrString === 'object' && !Array.isArray(attrString)) {
    return { ...attrString };
  }
  const s = String(attrString || '');
  return parseHtml5AttrLoop(s, 0, s.length, false).attrs;
}

/** Quote-aware opening HTML tag regex (kept exported for compatibility) */
export const OPEN_TAG_RE = /<([a-zA-Z][a-zA-Z0-9-]*)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;

/** Find HTML5 comment end index starting at `<!--` */
function findHtml5CommentEnd(s, start) {
  const after = start + 4;
  if (s.startsWith('>', after)) return after + 1;
  if (s.startsWith('->', after)) return after + 2;
  const closeNormal = s.indexOf('-->', after);
  const closeBang = s.indexOf('--!>', after);
  if (closeNormal !== -1 && (closeBang === -1 || closeNormal <= closeBang)) {
    return closeNormal + 3;
  }
  if (closeBang !== -1) {
    return closeBang + 4;
  }
  return s.length;
}

/** Internal O(N) HTML5 tag & comment scanner */
function scanHtmlTagsInternal(html, { skipRawText = true } = {}) {
  const s = String(html || '');
  const len = s.length;
  const tags = [];
  const comments = [];
  let i = 0;

  while (i < len) {
    const lt = s.indexOf('<', i);
    if (lt === -1) break;

    // 1. HTML5 comments: <!-->, <!--->, <!--...--!?>, or unclosed <!-- to EOF
    if (s.startsWith('<!--', lt)) {
      const cEnd = findHtml5CommentEnd(s, lt);
      comments.push([lt, cEnd]);
      i = cEnd;
      continue;
    }

    // 2. DOCTYPE / bogus comment <!...> or processing instruction <?...>
    if (lt + 1 < len && (s[lt + 1] === '!' || s[lt + 1] === '?')) {
      const gt = s.indexOf('>', lt + 2);
      i = gt === -1 ? len : gt + 1;
      continue;
    }

    // 3. Closing tag </name...>
    if (lt + 1 < len && s[lt + 1] === '/') {
      if (lt + 2 < len && /[A-Za-z]/.test(s[lt + 2])) {
        let p = lt + 2;
        while (p < len && !/[\s/>]/.test(s[p])) {
          p++;
        }
        const rawTag = s.slice(lt + 2, p);
        const tag = rawTag.toLowerCase();
        const gt = s.indexOf('>', p);
        const end = gt === -1 ? len : gt + 1;
        tags.push({
          tag,
          rawTag,
          isClose: true,
          selfClosing: false,
          attrs: {},
          attrEntries: [],
          start: lt,
          end,
          raw: s.slice(lt, end)
        });
        i = end;
      } else {
        i = lt + 2;
      }
      continue;
    }

    // 4. Opening tag <name ...>
    if (lt + 1 < len && /[A-Za-z]/.test(s[lt + 1])) {
      let p = lt + 1;
      while (p < len && !/[\s/>]/.test(s[p])) {
        p++;
      }
      const rawTag = s.slice(lt + 1, p);
      const tag = rawTag.toLowerCase();
      const parsed = parseHtml5AttrLoop(s, p, len, true);
      const end = parsed.endPos;
      const token = {
        tag,
        rawTag,
        isClose: false,
        selfClosing: parsed.selfClosing,
        attrs: parsed.attrs,
        attrEntries: parsed.attrEntries,
        start: lt,
        end,
        raw: s.slice(lt, end)
      };
      tags.push(token);
      i = end;

      if (skipRawText && (tag === 'script' || tag === 'style')) {
        const closeRe = tag === 'script' ? /<\/script\s*>/gi : /<\/style\s*>/gi;
        closeRe.lastIndex = i;
        const cm = closeRe.exec(s);
        if (cm) {
          token.rawBody = s.slice(i, cm.index);
          token.closeStart = cm.index;
          token.rawEnd = cm.index + cm[0].length;
          i = token.rawEnd;
        } else {
          token.rawBody = s.slice(i);
          token.closeStart = len;
          token.rawEnd = len;
          i = len;
        }
      }
      continue;
    }

    // Plain '<' in text
    i = lt + 1;
  }

  return { tags, comments };
}

/**
 * Deterministic O(N) HTML5 tag tokenizer.
 * Skips HTML5 comments (<!-->, <!--->, <!--...--!?>, unclosed <!--) and parses tags/attributes.
 */
export function scanHtmlTags(html, { skipRawText = true } = {}) {
  return scanHtmlTagsInternal(html, { skipRawText }).tags;
}

/** Slice `src[start..end)` while excluding any overlapping `[cStart, cEnd)` comment spans */
function sliceWithoutCommentSpans(src, start, end, comments) {
  if (comments.length === 0) return src.slice(start, end);
  let out = '';
  let cursor = start;
  for (let idx = 0; idx < comments.length; idx++) {
    const [cs, ce] = comments[idx];
    if (ce <= start) continue;
    if (cs >= end) break;
    if (cs > cursor) {
      out += src.slice(cursor, cs);
    }
    if (ce > cursor) {
      cursor = ce;
    }
    if (cursor >= end) break;
  }
  if (cursor < end) {
    out += src.slice(cursor, end);
  }
  return out;
}

/** Keep opening <script ...> and <style ...> tags, strip their inner code bodies (HTML5-safe) */
export function stripScriptAndStyleBodies(html) {
  const s = String(html || '');
  const tags = scanHtmlTags(s, { skipRawText: true });
  let out = '';
  let cursor = 0;
  for (const t of tags) {
    if (!t.isClose && (t.tag === 'script' || t.tag === 'style') && t.closeStart !== undefined) {
      if (t.end > cursor) {
        out += s.slice(cursor, t.end);
      }
      cursor = t.closeStart;
    }
  }
  out += s.slice(cursor);
  return out;
}

/**
 * Locate `<div class="slides">...</div>` via scanHtmlTags and track `<div>`/`</div>` nesting.
 * Returns `{ start, end, outerStart, outerEnd, innerHtml }` or `null` if not found.
 */
export function extractSlidesRegion(html) {
  const s = String(html || '');
  const tags = scanHtmlTags(s, { skipRawText: true });
  let depth = 0;
  let innerStart = -1;
  let outerStart = -1;

  for (const t of tags) {
    if (t.tag !== 'div') continue;
    if (depth === 0) {
      if (!t.isClose) {
        const classes = (t.attrs.class || '').split(/\s+/).filter(Boolean);
        if (classes.includes('slides')) {
          depth = 1;
          innerStart = t.end;
          outerStart = t.start;
        }
      }
    } else {
      if (!t.isClose) {
        depth++;
      } else {
        depth--;
        if (depth === 0) {
          return {
            start: innerStart,
            end: t.start,
            outerStart,
            outerEnd: t.end,
            innerHtml: s.slice(innerStart, t.start)
          };
        }
      }
    }
  }

  if (depth > 0 && innerStart !== -1) {
    return {
      start: innerStart,
      end: s.length,
      outerStart,
      outerEnd: s.length,
      innerHtml: s.slice(innerStart)
    };
  }

  return null;
}

/** Extract all leaf <section> slides using scanHtmlTags and proper nesting stack */
export function extractLeafSections(htmlNoScripts) {
  const clean = String(htmlNoScripts || '');
  const { tags, comments } = scanHtmlTagsInternal(clean, { skipRawText: true });
  const stack = [];
  const allSections = [];

  for (const t of tags) {
    if (t.tag !== 'section') continue;
    if (!t.isClose) {
      const rawTail = t.raw.slice(1 + t.rawTag.length);
      const rawAttrs = rawTail.endsWith('>') ? rawTail.slice(0, -1) : rawTail;
      const node = {
        attrs: rawAttrs,
        attrMap: t.attrs,
        attrEntries: t.attrEntries,
        openStart: t.start,
        contentStart: t.end,
        hasChildSection: false
      };
      if (stack.length > 0) {
        stack[stack.length - 1].hasChildSection = true;
      }
      stack.push(node);
    } else if (stack.length > 0) {
      const node = stack.pop();
      node.contentEnd = t.start;
      node.closeEnd = t.end;
      node.innerHtml = sliceWithoutCommentSpans(clean, node.contentStart, node.contentEnd, comments);
      node.outerHtml = sliceWithoutCommentSpans(clean, node.openStart, node.closeEnd, comments);
      allSections.push(node);
    }
  }

  // Sort by source order and return only leaf sections
  return allSections
    .filter((s) => !s.hasChildSection)
    .sort((a, b) => a.openStart - b.openStart);
}

/** Extract top-level <section> outer ranges when <div class="slides"> is absent */
function extractTopLevelSectionRanges(html) {
  const s = String(html || '');
  const tags = scanHtmlTags(s, { skipRawText: true });
  const ranges = [];
  let depth = 0;
  let openStart = -1;

  for (const t of tags) {
    if (t.tag !== 'section') continue;
    if (!t.isClose) {
      if (depth === 0) openStart = t.start;
      depth++;
    } else if (depth > 0) {
      depth--;
      if (depth === 0) {
        ranges.push({ baseOffset: openStart, html: s.slice(openStart, t.end) });
        openStart = -1;
      }
    }
  }
  if (depth > 0 && openStart !== -1) {
    ranges.push({ baseOffset: openStart, html: s.slice(openStart) });
  }
  return ranges;
}

/** Extract non-empty accepted answer values from a single cloze blank entry */
function extractClozeBlankAnswers(entry) {
  let raw = [];
  if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
    if (Array.isArray(entry.answers)) raw = entry.answers;
    else if (Array.isArray(entry.accepted)) raw = entry.accepted;
    else if (entry.answer !== undefined && entry.answer !== null) raw = [entry.answer];
    else if (entry.correct !== undefined && entry.correct !== null) raw = [entry.correct];
    else if (entry.value !== undefined && entry.value !== null) raw = [entry.value];
  } else if (Array.isArray(entry)) {
    raw = entry;
  } else if (entry !== null && entry !== undefined) {
    raw = [entry];
  }
  return raw.filter((a) => a !== null && a !== undefined && String(a).trim().length > 0);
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
  if (!['mcq', 'tf', 'fill', 'cloze'].includes(type)) {
    errors.push(`${label}: "type" must be one of "mcq", "tf", "fill", "cloze" (got ${JSON.stringify(cfg.type)}).`);
    return;
  }

  if (type === 'cloze') {
    const qStr = typeof cfg.question === 'string' ? cfg.question : '';
    const tStr = typeof cfg.template === 'string' ? cfg.template : '';
    if (cfg.question !== undefined && typeof cfg.question !== 'string') {
      errors.push(`${label}: cloze "question" must be a string when provided.`);
    }
    if (cfg.template !== undefined && typeof cfg.template !== 'string') {
      errors.push(`${label}: cloze "template" must be a string when provided.`);
    }
    if (!qStr.trim() && !tStr.trim()) {
      errors.push(`${label}: cloze quiz must provide a non-empty "question" or "template" string.`);
    }
    const placeholderSource = /\{\{[^{}]*\}\}/.test(tStr)
      ? tStr
      : (/\{\{[^{}]*\}\}/.test(qStr) ? qStr : (tStr || qStr));
    const placeholders = Array.from(placeholderSource.matchAll(/\{\{([^{}]*)\}\}/g));
    if (placeholders.length < 1) {
      errors.push(`${label}: cloze "question" or "template" must contain at least 1 "{{...}}" placeholder.`);
    }

    const rawBlanks = cfg.blanks !== undefined ? cfg.blanks : cfg.answers;
    if (!Array.isArray(rawBlanks)) {
      errors.push(`${label}: cloze quiz must provide a "blanks" or "answers" array.`);
    } else {
      if (placeholders.length > 0 && rawBlanks.length !== placeholders.length) {
        errors.push(
          `${label}: cloze blank count (${rawBlanks.length}) must match "{{...}}" placeholder count (${placeholders.length}).`
        );
      }
      rawBlanks.forEach((blank, i) => {
        if (extractClozeBlankAnswers(blank).length === 0) {
          errors.push(`${label}: cloze blank[${i}] must have at least 1 non-empty accepted answer.`);
        }
      });
    }
  } else {
    if (typeof cfg.question !== 'string' || !cfg.question.trim()) {
      errors.push(`${label}: "question" must be a non-empty string.`);
    }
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

  if (cfg.verify !== undefined && (cfg.verify === null || typeof cfg.verify !== 'object' || Array.isArray(cfg.verify))) {
    errors.push(`${label}: "verify" when provided must be a JSON object.`);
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
    minQuizzes = undefined,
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
  const src = String(html || '');
  const canonicalWidgets = getCanonicalWidgets();
  const interactiveExercises = getExerciseWidgets();

  const tags = scanHtmlTags(src, { skipRawText: true });
  const htmlNoBodies = stripScriptAndStyleBodies(src);
  const htmlNoComments = stripHtmlComments(htmlNoBodies);
  const sections = extractLeafSections(htmlNoBodies);
  const slidesRegionObj = extractSlidesRegion(src);

  // 1. HTML5-aware scan of ALL tags for offline violations, <html> lang, <meta viewport>, .hvhq-logo, <img> alt, and attribute security
  const externalRe = /^(?:https?:)?\/\//i;
  let htmlTagFound = false;
  let htmlLang = '';
  let viewportCount = 0;
  let imgIndex = 0;
  let hasHvhqLogo = false;
  const reportedAttrSecurity = new Set();

  for (const t of tags) {
    if (t.isClose) continue;
    const tag = t.tag;
    const attrs = t.attrs;

    for (const [k, v] of t.attrEntries) {
      if (k === 'class') {
        const clsList = v.split(/\s+/).filter(Boolean);
        if (clsList.includes('hvhq-logo')) {
          hasHvhqLogo = true;
        }
      }
      if (/^on[a-z]/i.test(k)) {
        const key = `${t.start}:on:${k}`;
        if (!reportedAttrSecurity.has(key)) {
          reportedAttrSecurity.add(key);
          errors.push(`Inline event handler attribute "${k}" on <${tag}> is forbidden (security policy).`);
        }
      } else if (k === 'srcdoc') {
        const key = `${t.start}:srcdoc`;
        if (!reportedAttrSecurity.has(key)) {
          reportedAttrSecurity.add(key);
          errors.push(`Attribute "srcdoc" on <${tag}> is forbidden (security policy).`);
        }
      }
      if (URL_ATTRS.has(k) && isDangerousUrl(v)) {
        const key = `${t.start}:url:${k}`;
        if (!reportedAttrSecurity.has(key)) {
          reportedAttrSecurity.add(key);
          errors.push(`Dangerous URL scheme in ${k}="${v.slice(0, 60)}" on <${tag}> is forbidden (security policy).`);
        }
      }
      if (k === 'style') {
        for (const um of v.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)/gi)) {
          const u = (um[1] ?? um[2] ?? um[3] ?? '').trim();
          if (externalRe.test(u)) {
            errors.push(`External CSS url() in inline style forbidden (offline-first): url("${u}")`);
          }
        }
      }
    }

    if (tag === 'html') {
      htmlTagFound = true;
      htmlLang = attrs.lang || '';
    } else if (tag === 'meta') {
      if ((attrs.name || '').toLowerCase() === 'viewport') {
        viewportCount++;
      }
    } else if (tag === 'script') {
      for (const [k, v] of t.attrEntries) {
        if (k === 'src' && v && externalRe.test(v.trim())) {
          errors.push(`External script URL forbidden (offline-first): <script src="${v}">`);
        }
      }
    } else if (tag === 'link') {
      for (const [k, v] of t.attrEntries) {
        if (k === 'href' && v && externalRe.test(v.trim())) {
          errors.push(`External link URL forbidden (offline-first): <link href="${v}">`);
        }
      }
    } else if (tag === 'img') {
      imgIndex++;
      for (const [k, v] of t.attrEntries) {
        if (k === 'src' && v && externalRe.test(v.trim())) {
          errors.push(`External image URL forbidden (offline-first): <img src="${v}">`);
        }
      }
      if (!attrs.alt || !attrs.alt.trim()) {
        const srcPreview = (attrs.src || '').slice(0, 60);
        errors.push(`Image #${imgIndex} is missing a non-empty alt attribute (src="${srcPreview}").`);
      }
    } else if (tag === 'iframe') {
      for (const [k, v] of t.attrEntries) {
        if (k === 'src' && v && externalRe.test(v.trim())) {
          errors.push(`External iframe URL forbidden (offline-first): <iframe src="${v}">`);
        }
      }
    } else if (tag === 'video' || tag === 'audio' || tag === 'source') {
      for (const [k, v] of t.attrEntries) {
        if (k === 'src' && v && externalRe.test(v.trim())) {
          errors.push(`External ${tag} URL forbidden (offline-first): <${tag} src="${v}">`);
        }
        if (k === 'poster' && v && externalRe.test(v.trim())) {
          errors.push(`External ${tag} poster URL forbidden (offline-first): <${tag} poster="${v}">`);
        }
      }
    } else if (tag === 'embed' || tag === 'object' || tag === 'base') {
      for (const [k, v] of t.attrEntries) {
        if (
          ((tag === 'embed' && k === 'src') ||
            (tag === 'object' && k === 'data') ||
            (tag === 'base' && k === 'href')) &&
          v &&
          externalRe.test(v.trim())
        ) {
          errors.push(`External ${tag} URL forbidden (offline-first): <${tag} ${k}="${v}">`);
        }
      }
    }
  }

  // 1b. Check CSS @import and url(https?:...) inside <style> blocks (HTML5-comment-aware via scanHtmlTags)
  for (const t of tags) {
    if (t.isClose || t.tag !== 'style') continue;
    const cssNoComments = String(t.rawBody || '').replace(/\/\*[\s\S]*?\*\//g, '');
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
  const themeOverrideBodies = tags
    .filter((t) => !t.isClose && t.tag === 'style' && t.attrs.id === 'theme-override')
    .map((t) => t.rawBody || '')
    .join('\n');
  const markerSearchSpace = htmlNoBodies + '\n' + themeOverrideBodies;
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

  for (const t of tags) {
    if (t.isClose) continue;
    const attrs = t.attrs;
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
        const wName = hasWidget ? attrs['data-widget'] : t.tag;
        errors.push(`Invalid JSON in data-config for "${wName}": ${err.message}`);
      }
    }

    if (hasWidget) {
      const wName = (attrs['data-widget'] || '').trim();
      if (!canonicalWidgets.has(wName)) {
        errors.push(`Unknown widget data-widget="${wName}" (not in canonical ${canonicalWidgets.size}-widget registry).`);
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

  // Resolve effective validation profile FIRST (used for M5 profile-aware minQuizzes & pedagogy):
  // 'auto' -> 'hvhq' if HTML has .hvhq-logo, any DTSo widget/legacy selector, or "Học viện Hải quân"; else 'general'.
  const fullSlidesText = sections.map((s) => s.innerHtml).join('\n');
  const usedPacks = detectUsedPacks(fullSlidesText);
  const hasHvhqText = /học\s+viện\s+hải\s+quân/i.test(htmlNoComments.normalize('NFC'));
  const resolvedProfile =
    requestedProfile !== 'auto'
      ? requestedProfile
      : (hasHvhqLogo || usedPacks.has('dtso') || hasHvhqText ? 'hvhq' : 'general');

  // 6. Quiz count >= effectiveMinQuizzes (profile-aware when omitted)
  const effectiveMinQuizzes =
    minQuizzes !== undefined && minQuizzes !== null
      ? minQuizzes
      : (getProfileConfig(resolvedProfile)?.minQuizzes ?? (resolvedProfile === 'general' ? 2 : 3));

  if (quizCount < effectiveMinQuizzes) {
    const msg = `Quiz count is ${quizCount}, below recommended minimum ${effectiveMinQuizzes}.`;
    if (strict) {
      errors.push(msg);
    } else {
      warnings.push(msg);
    }
  }

  // 7. Security scan across the entire slides region (including parent/leaf <section> & inter-section markup)
  //    plus per-leaf-section exercise & speaker notes checks
  const slideSecurityRegions = slidesRegionObj
    ? [{ baseOffset: slidesRegionObj.start, html: slidesRegionObj.innerHtml }]
    : extractTopLevelSectionRanges(src);
  if (slideSecurityRegions.length === 0 && fullSlidesText) {
    slideSecurityRegions.push({ baseOffset: -1, html: fullSlidesText });
  }

  for (const region of slideSecurityRegions) {
    for (const t of scanHtmlTags(region.html, { skipRawText: false })) {
      if (t.isClose) continue;
      const absStart = region.baseOffset >= 0 ? region.baseOffset + t.start : -1;
      const tag = t.tag;

      if (FORBIDDEN_SLIDE_TAGS.has(tag)) {
        errors.push(`<${tag}> tag is forbidden inside slides (security policy).`);
      } else if (tag === 'meta' && t.attrEntries.some(([k]) => k === 'http-equiv')) {
        errors.push(`<meta http-equiv> tag is forbidden inside slides (security policy).`);
      }

      for (const [attrName, attrVal] of t.attrEntries) {
        if (/^on[a-z]/i.test(attrName)) {
          const key = absStart >= 0 ? `${absStart}:on:${attrName}` : null;
          if (!key || !reportedAttrSecurity.has(key)) {
            if (key) reportedAttrSecurity.add(key);
            errors.push(
              `Inline event handler attribute "${attrName}" on <${tag}> is forbidden inside slides (security policy).`
            );
          }
        } else if (attrName === 'srcdoc') {
          const key = absStart >= 0 ? `${absStart}:srcdoc` : null;
          if (!key || !reportedAttrSecurity.has(key)) {
            if (key) reportedAttrSecurity.add(key);
            errors.push(`Attribute "srcdoc" on <${tag}> is forbidden inside slides (security policy).`);
          }
        }

        if (URL_ATTRS.has(attrName) && isDangerousUrl(attrVal)) {
          const key = absStart >= 0 ? `${absStart}:url:${attrName}` : null;
          if (!key || !reportedAttrSecurity.has(key)) {
            if (key) reportedAttrSecurity.add(key);
            errors.push(
              `Dangerous URL scheme in ${attrName}="${attrVal.slice(0, 60)}" on <${tag}> is forbidden inside slides (security policy).`
            );
          }
        }
      }
    }
  }

  sections.forEach((sec, idx) => {
    const slideNum = idx + 1;
    let exerciseCount = 0;
    let hasSpeakerNotes = false;

    for (const t of scanHtmlTags(sec.innerHtml, { skipRawText: true })) {
      if (t.isClose) continue;
      const wName = (t.attrs['data-widget'] || '').trim();
      const classes = (t.attrs.class || '').split(/\s+/).filter(Boolean);

      if (interactiveExercises.has(wName)) {
        exerciseCount++;
      } else if (!wName && LEGACY_EXERCISE_CLASSES.some((c) => classes.includes(c))) {
        exerciseCount++;
      }
      if (t.tag === 'aside' && classes.includes('notes')) {
        hasSpeakerNotes = true;
      }
    }
    if (exerciseCount > 1) {
      const exerciseList = Array.from(interactiveExercises).join(' / ');
      errors.push(
        `Slide #${slideNum} has ${exerciseCount} interactive exercises (max 1 per <section>: ${exerciseList}).`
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
    let svgDepth = 0;
    for (const t of scanHtmlTags(sec.outerHtml, { skipRawText: false })) {
      if (t.tag === 'svg') {
        if (!t.isClose && !t.selfClosing) svgDepth++;
        else if (t.isClose && svgDepth > 0) svgDepth--;
        continue;
      }
      if (svgDepth > 0 || t.isClose) continue;
      for (const [k, v] of t.attrEntries) {
        if (k !== 'style') continue;
        const hexMatches = v.match(hexColorRe);
        if (hexMatches && hexMatches.length > 0) {
          errors.push(
            `Slide #${slideNum}: hardcoded hex color (${hexMatches.join(', ')}) in inline style="${v.slice(0, 80)}" — use CSS variables (var(--accent), etc.).`
          );
        }
      }
    }
  });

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
      for (const rm of src.matchAll(/<!--\s*replaced-image\s*:\s*([^\s(,;>]+)(?:[\s\S]*?)-->/gi)) {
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
      'Usage: node scripts/validate.mjs <deck.html> [--profile auto|general|hvhq] [--min-quizzes <n>] [--json] [--strict] [--outline <outline.json>]'
    );
    process.exit(args.help ? 0 : 1);
  }

  const absDeck = path.resolve(deckPath);
  if (!fs.existsSync(absDeck)) {
    console.error(`ERROR: Deck file not found: ${absDeck}`);
    process.exit(1);
  }

  const html = fs.readFileSync(absDeck, 'utf8');
  let minQuizzes = undefined;
  if (args['min-quizzes'] !== undefined) {
    const parsedMin = parseInt(args['min-quizzes'], 10);
    if (Number.isFinite(parsedMin)) {
      minQuizzes = parsedMin;
    }
  }
  let report;
  try {
    report = validateDeck(html, {
      minQuizzes,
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
