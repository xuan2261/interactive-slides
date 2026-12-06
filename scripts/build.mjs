#!/usr/bin/env node
/**
 * build.mjs — Zero-dependency offline bundler, marker merger, template builder,
 * and EduWidgets catalog generator for interactive-slides v5.
 *
 * Modes:
 *   1. Content markers -> offline HTML:
 *      node scripts/build.mjs --content <file.txt|md> --out <out.html> [--profile auto|general|hvhq] [--pack auto|all|none|dtso|universal|dtso,universal] [--logo none|hvhq|<path>] [--logo-alt <text>] [--lang <bcp47>] [--no-logo] [--no-katex|--auto-katex|--force-katex] [--assets-dir <dir>] [--allow-missing]
 *   2. Standalone HTML -> offline HTML:
 *      node scripts/build.mjs --src <slide.html> --out <out.html> [--pack auto|all|none|dtso|universal|dtso,universal] [--no-katex|--auto-katex] [--assets-dir <dir>] [--allow-missing]
 *   3. Offline pre-inlined template (for GPTs/Gems/Web Skills):
 *      node scripts/build.mjs --template-out <TEMPLATE-offline.html> [--no-logo] [--allow-missing]
 *   4. Auto-generate references/widget-catalog.md from live EduWidgets registry:
 *      node scripts/build.mjs --generate-catalog [--out <references/widget-catalog.md>]
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { OPEN_TAG_RE, parseTagAttrs, scanHtmlTags, extractSlidesRegion } from './validate.mjs';
import {
  loadPacksConfig,
  detectUsedPacks,
  detectHvhqContext,
  resolveIncludedPacks,
  stripSentinelBlock,
  stripHtmlComments,
  parseMetaBlock,
  isValidBcp47Lang
} from './packs.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const PROJECT_ROOT = path.resolve(__dirname, '..');
export const DEFAULT_TEMPLATE = path.join(PROJECT_ROOT, 'templates', 'deck.html');
export const DEFAULT_CATALOG_OUT = path.join(PROJECT_ROOT, 'references', 'widget-catalog.md');

export const IMG_EXT_ALLOWLIST = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ico', 'bmp', 'avif']);
export const LOGO_EXT_ALLOWLIST = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg']);
export const MAX_LOGO_BYTES = 10 * 1024 * 1024;

const MIME_MAP = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  ico: 'image/x-icon',
  bmp: 'image/bmp',
  avif: 'image/avif',
  woff2: 'font/woff2',
  woff: 'font/woff',
  ttf: 'font/ttf',
  otf: 'font/otf',
  eot: 'application/vnd.ms-fontobject'
};

/** Escape HTML text for <title> */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Escape closing script tags safely when inlining JS inside <script>...</script> */
export function escapeInlineScript(jsCode) {
  return String(jsCode || '').replace(/<\/script/gi, '<\\/script');
}

/** Escape closing style tags safely when inlining CSS inside <style>...</style> */
export function escapeInlineStyle(cssCode) {
  return String(cssCode || '').replace(/<\/style/gi, '<\\/style');
}

/** Decode character references in SVG attribute/URI contexts safely */
function decodeSvgEntities(text) {
  return String(text || '')
    .replace(/&(?:colon|tab|newline);/gi, (m) => (m.toLowerCase() === '&colon;' ? ':' : ' '))
    .replace(/&#(\d+);?/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);?/gi, (_, hex) => {
      const cp = parseInt(hex, 16);
      return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'");
}

/**
 * Inspect SVG bytes across UTF-8, NUL-stripped (UTF-16/UTF-32), UTF-16LE, and UTF-16BE views.
 * Rejects active scripting, DOCTYPE/ENTITY, event handlers, dangerous URI schemes,
 * and external http(s):// / // references in href, xlink:href, src, CSS url(), or @import.
 */
export function assertSafeSvgBytes(rawBytes, label = 'SVG') {
  const buf = Buffer.isBuffer(rawBytes)
    ? rawBytes
    : rawBytes instanceof Uint8Array
      ? Buffer.from(rawBytes)
      : Buffer.from(String(rawBytes || ''), 'utf8');

  const views = [];
  views.push(buf.toString('utf8'));

  const nonNull = [];
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] !== 0x00) nonNull.push(buf[i]);
  }
  views.push(Buffer.from(nonNull).toString('utf8'));

  if (buf.length >= 2) {
    const evenLen = buf.length - (buf.length % 2);
    const leSlice = buf.subarray(0, evenLen);
    views.push(leSlice.toString('utf16le'));
    const beCopy = Buffer.from(leSlice);
    beCopy.swap16();
    views.push(beCopy.toString('utf16le'));
  }

  const structuralPatterns = [
    { re: /<!\s*(?:DOCTYPE|ENTITY)\b/i, reason: 'DOCTYPE/ENTITY declarations are forbidden' },
    { re: /<\s*(?:script|foreignobject|iframe|object|embed)\b/i, reason: 'active/embedded HTML elements are forbidden' },
    { re: /(?:^|[^A-Za-z0-9_-])on[a-z]+\s*=/i, reason: 'inline event handlers are forbidden' }
  ];
  const uriAndCssPatterns = [
    { re: /(?:javascript|vbscript)\s*:/i, reason: 'javascript:/vbscript: URIs are forbidden' },
    { re: /data\s*:\s*(?:text\/html|application\/xhtml)/i, reason: 'HTML/XHTML data URIs are forbidden' },
    {
      re: /(?:^|[\s"'/>])(?:xlink:)?href\s*=\s*(?:"\s*(?:https?:)?\/\/|'\s*(?:https?:)?\/\/|\s*(?:https?:)?\/\/)/i,
      reason: 'external href/xlink:href URLs are forbidden (offline-first)'
    },
    {
      re: /(?:^|[\s"'/>])src\s*=\s*(?:"\s*(?:https?:)?\/\/|'\s*(?:https?:)?\/\/|\s*(?:https?:)?\/\/)/i,
      reason: 'external src URLs are forbidden (offline-first)'
    },
    {
      re: /url\(\s*(?:"\s*(?:https?:)?\/\/|'\s*(?:https?:)?\/\/|(?:https?:)?\/\/)/i,
      reason: 'external CSS url() references are forbidden (offline-first)'
    },
    {
      re: /@import\s+(?:url\(\s*)?(?:"\s*(?:https?:)?\/\/|'\s*(?:https?:)?\/\/|(?:https?:)?\/\/)/i,
      reason: 'external CSS @import references are forbidden (offline-first)'
    }
  ];

  for (const view of views) {
    for (const { re, reason } of structuralPatterns) {
      if (re.test(view)) {
        throw new Error(`Security: unsafe SVG ${label} (${reason}).`);
      }
    }
    const decodedView = decodeSvgEntities(view);
    for (const candidate of [view, decodedView]) {
      for (const { re, reason } of uriAndCssPatterns) {
        if (re.test(candidate)) {
          throw new Error(`Security: unsafe SVG ${label} (${reason}).`);
        }
      }
    }
  }
}

/** Strip outer markdown code fence when the entire file is wrapped */
function unwrapOuterCodeFence(raw, { requireMarkers = true } = {}) {
  const text = String(raw || '').replace(/^\uFEFF/, '');
  const trimmed = text.trim();
  if (trimmed.startsWith('```') && trimmed.endsWith('```')) {
    const firstNl = trimmed.indexOf('\n');
    const lastFence = trimmed.lastIndexOf('```');
    if (firstNl !== -1 && lastFence > firstNl) {
      const fenceHeader = trimmed.slice(3, firstNl).trim();
      const beforeClose = trimmed.slice(0, lastFence);
      const endsOnOwnLine = beforeClose.endsWith('\n') || beforeClose.endsWith('\r');
      const inner = trimmed.slice(firstNl + 1, lastFence);
      if (!fenceHeader.includes('<') && (requireMarkers || endsOnOwnLine || !inner.includes('```'))) {
        if (!requireMarkers || /@@(?:META|TITLE|THEME_OVERRIDE|SLIDES)@@/.test(inner)) {
          return inner;
        }
      }
    }
  }
  return text;
}

/**
 * Single-pass, order-independent marker parser for optional @@META@@, @@TITLE@@,
 * @@THEME_OVERRIDE@@, and required @@SLIDES@@.
 * Missing optional markers are safe (`meta` defaults to `{}`); missing or empty @@SLIDES@@ throws an Error.
 */
export function parseMarkers(rawContent) {
  const text = unwrapOuterCodeFence(rawContent, { requireMarkers: true });
  const markerRe = /@@(META|TITLE|THEME_OVERRIDE|SLIDES)@@/g;
  const matches = [];
  let m;
  while ((m = markerRe.exec(text)) !== null) {
    matches.push({ name: m[1], start: m.index, end: m.index + m[0].length });
  }

  const sections = {
    META: '',
    TITLE: '',
    THEME_OVERRIDE: '',
    SLIDES: ''
  };
  const found = new Set();

  for (let i = 0; i < matches.length; i++) {
    const curr = matches[i];
    const next = matches[i + 1];
    const body = text.slice(curr.end, next ? next.start : text.length).trim();
    sections[curr.name] = body;
    found.add(curr.name);
  }

  if (found.has('META')) {
    // Validate @@META@@ before checking @@SLIDES@@ so malformed META always reports clearly
    parseMetaBlock(sections.META);
  }

  if (!found.has('SLIDES') || !sections.SLIDES) {
    throw new Error('Missing required @@SLIDES@@ marker (or empty slide content).');
  }

  const meta = found.has('META') ? parseMetaBlock(sections.META) : {};

  if (!sections.TITLE) {
    const h1Match = sections.SLIDES.match(/<h1\b(?:"[^"]*"|'[^']*'|[^>"'])*>([\s\S]*?)<\/h1\s*>/i);
    sections.TITLE = h1Match
      ? h1Match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
      : 'Bài giảng tương tác';
  }

  return {
    meta,
    title: sections.TITLE,
    themeOverride: sections.THEME_OVERRIDE,
    slides: sections.SLIDES,
    foundMarkers: Array.from(found)
  };
}

/** Alias for parseMarkers */
export const parseContentMarkers = parseMarkers;

/**
 * Merge multiple content part strings (Part 1 parsed via parseMarkers; each subsequent part parsed
 * via parseMarkers if it has @@SLIDES@@, or unwrapped via unwrapOuterCodeFence and appended as raw slides).
 */
export function mergeContentParts(rawParts) {
  if (!Array.isArray(rawParts) || rawParts.length === 0) {
    throw new Error('mergeContentParts requires a non-empty array of content parts.');
  }

  const merged = parseMarkers(rawParts[0]);
  const foundMarkersSet = new Set(merged.foundMarkers || []);

  for (let idx = 1; idx < rawParts.length; idx++) {
    const partNum = idx + 1;
    const raw = String(rawParts[idx] ?? '');
    const unwrapped = unwrapOuterCodeFence(raw, { requireMarkers: false });

    if (!unwrapped.trim()) {
      throw new Error(`Content part #${partNum} is empty.`);
    }

    if (/@@META@@/.test(unwrapped) && !/@@SLIDES@@/.test(unwrapped)) {
      const metaStart = unwrapped.indexOf('@@META@@') + '@@META@@'.length;
      const restAfterMeta = unwrapped.slice(metaStart);
      const nextMarkerMatch = restAfterMeta.match(/@@(?:META|TITLE|THEME_OVERRIDE|SLIDES)@@/);
      const rawMetaBody = nextMarkerMatch ? restAfterMeta.slice(0, nextMarkerMatch.index) : restAfterMeta;
      parseMetaBlock(rawMetaBody);
      throw new Error(`Content part #${partNum} has @@META@@ without @@SLIDES@@.`);
    }

    if (/@@SLIDES@@/.test(unwrapped)) {
      const next = parseMarkers(raw);
      if (!next.slides || !next.slides.trim()) {
        throw new Error(`Content part #${partNum} has empty @@SLIDES@@.`);
      }
      merged.slides += '\n' + next.slides;
      if (next.themeOverride) {
        merged.themeOverride = merged.themeOverride
          ? `${merged.themeOverride}\n${next.themeOverride}`
          : next.themeOverride;
      }
      if (next.meta && Object.keys(next.meta).length > 0) {
        merged.meta = { ...merged.meta, ...next.meta };
      }
      for (const mk of next.foundMarkers || []) {
        foundMarkersSet.add(mk);
      }
    } else {
      const nextSlides = unwrapped.trim();
      if (!nextSlides) {
        throw new Error(`Content part #${partNum} is empty.`);
      }
      merged.slides += '\n' + nextSlides;
    }
  }

  merged.foundMarkers = Array.from(foundMarkersSet);
  return merged;
}

/**
 * Detect whether slide/body HTML uses KaTeX math delimiters or data-katex markers.
 * Strips <head>, <link>, <script>, <style>, <pre>, <code>, and HTML5 comments.
 */
export function hasMathContent(html) {
  const s = String(html || '');
  if (!s) return false;
  const tags = scanHtmlTags(s, { skipRawText: true });
  const skipRanges = [];
  const stackDepth = { head: 0, pre: 0, code: 0 };
  const openStart = { head: -1, pre: -1, code: -1 };

  for (const t of tags) {
    if (!t.isClose) {
      if ((t.tag === 'script' || t.tag === 'style') && t.rawEnd !== undefined) {
        skipRanges.push([t.start, t.rawEnd]);
      } else if (t.tag === 'link') {
        skipRanges.push([t.start, t.end]);
      } else if (t.tag === 'head' || t.tag === 'pre' || t.tag === 'code') {
        if (stackDepth[t.tag] === 0) openStart[t.tag] = t.start;
        stackDepth[t.tag]++;
      }
    } else if (t.tag === 'head' || t.tag === 'pre' || t.tag === 'code') {
      if (stackDepth[t.tag] > 0) {
        stackDepth[t.tag]--;
        if (stackDepth[t.tag] === 0 && openStart[t.tag] !== -1) {
          skipRanges.push([openStart[t.tag], t.end]);
          openStart[t.tag] = -1;
        }
      }
    }
  }
  for (const tagName of ['head', 'pre', 'code']) {
    if (stackDepth[tagName] > 0 && openStart[tagName] !== -1) {
      skipRanges.push([openStart[tagName], s.length]);
    }
  }

  skipRanges.sort((a, b) => a[0] - b[0]);
  let kept = '';
  let cursor = 0;
  for (const [rs, re] of skipRanges) {
    if (re <= cursor) continue;
    if (rs > cursor) kept += s.slice(cursor, rs);
    cursor = re;
  }
  if (cursor < s.length) kept += s.slice(cursor);

  const cleaned = stripHtmlComments(kept);
  return /(?:\\\(|\\\[|\$\$|data-katex(?!-asset)\b)/i.test(cleaned);
}

/** Single-pass placeholder injection preventing cascading replacement & $$ corruption */
export function applyTemplate(templateHtml, values) {
  return templateHtml.replace(
    /\{\{(LANG|BODY_CLASS|TITLE|THEME_OVERRIDE|LOGO_HTML|SLIDES)\}\}/g,
    (full, key) => (Object.prototype.hasOwnProperty.call(values, key) ? values[key] : full)
  );
}

/** Replace a single exact HTML attribute value on an opening tag without touching data-src or quoted values */
function replaceHtmlAttr(tagHtml, targetAttr, newVal) {
  const tagHeader = tagHtml.match(/^<[a-zA-Z][a-zA-Z0-9-]*/);
  if (!tagHeader) return tagHtml;
  const endMatch = tagHtml.match(/(\s*\/\s*>|\s*>)$/);
  if (!endMatch) return tagHtml;
  const prefix = tagHeader[0];
  const suffix = endMatch[0];
  const middle = tagHtml.slice(prefix.length, tagHtml.length - suffix.length);
  const attrRe = /(\s*)([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;
  let replaced = false;
  const updatedMiddle = middle.replace(attrRe, (full, ws, name) => {
    if (!replaced && name.toLowerCase() === targetAttr.toLowerCase()) {
      replaced = true;
      return `${ws}${name}="${newVal}"`;
    }
    return full;
  });
  return prefix + updatedMiddle + suffix;
}

/** Apply sorted non-overlapping `[start, end, replacement]` edits to `str` */
function applySpans(str, edits) {
  if (!edits || edits.length === 0) return str;
  const sorted = [...edits].sort((a, b) => a[0] - b[0]);
  let out = '';
  let cursor = 0;
  for (const [start, end, rep] of sorted) {
    if (start < cursor) continue;
    out += str.slice(cursor, start) + rep;
    cursor = end;
  }
  out += str.slice(cursor);
  return out;
}

/** Check if URL is external or already data URI */
function isExternalOrDataUrl(url) {
  const u = String(url || '').trim();
  return (
    u.startsWith('data:') ||
    u.startsWith('http://') ||
    u.startsWith('https://') ||
    u.startsWith('//') ||
    u.startsWith('blob:') ||
    u.startsWith('#')
  );
}

/** Strip KaTeX stylesheet & script tags cleanly (HTML5-comment-safe via scanHtmlTags) */
export function stripKatexAssets(html) {
  const s = String(html || '');
  const edits = [];
  for (const t of scanHtmlTags(s, { skipRawText: true })) {
    if (t.isClose) continue;
    if (t.tag === 'link') {
      if (t.attrs['data-katex-asset'] !== undefined || (t.attrs.href && /katex/i.test(t.attrs.href))) {
        edits.push([t.start, t.end, '']);
      }
    } else if (t.tag === 'script' && t.rawEnd !== undefined && t.closeStart < t.rawEnd) {
      if (t.attrs['data-katex-asset'] !== undefined || (t.attrs.src && /katex/i.test(t.attrs.src))) {
        edits.push([t.start, t.rawEnd, '']);
      }
    }
  }
  return applySpans(s, edits);
}

function safeRealpath(p) {
  const resolved = path.resolve(p);
  try {
    return fs.existsSync(resolved) ? fs.realpathSync(resolved) : resolved;
  } catch {
    return resolved;
  }
}

function isWithinAllowedRoots(candidatePath, allowedRoots) {
  const realCand = safeRealpath(candidatePath);
  for (const root of allowedRoots) {
    if (!root) continue;
    const realRoot = safeRealpath(root);
    const rel = path.relative(realRoot, realCand);
    if (rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))) {
      return true;
    }
  }
  return false;
}

/**
 * Resolve a local asset path across candidate base directories while enforcing allowed root boundaries.
 * Rejects path traversal outside allowedRoots unless allowExternalPaths is explicitly true.
 */
export function resolveAssetPath(refPath, searchDirs, options = {}) {
  const {
    allowedRoots = searchDirs,
    allowExternalPaths = false
  } = options;

  const cleanRef = String(refPath || '').split(/[?#]/)[0].trim();
  if (!cleanRef) return null;

  const normalizedRoots = Array.from(new Set((allowedRoots || []).filter(Boolean).map((d) => path.resolve(d))));

  if (path.isAbsolute(cleanRef)) {
    if (!allowExternalPaths && !isWithinAllowedRoots(cleanRef, normalizedRoots)) {
      throw new Error(
        `Security: path traversal blocked — asset "${refPath}" resolves outside allowed directories (pass --allow-external-paths to override).`
      );
    }
    return fs.existsSync(cleanRef) && fs.statSync(cleanRef).isFile() ? cleanRef : null;
  }

  let hadInRootCandidate = false;
  let outsideExistingCandidate = null;
  let hadOutsideCandidate = false;

  for (const dir of searchDirs) {
    if (!dir) continue;
    const candidate = path.resolve(dir, cleanRef);
    const inside = allowExternalPaths || isWithinAllowedRoots(candidate, normalizedRoots);
    if (inside) {
      hadInRootCandidate = true;
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    } else {
      hadOutsideCandidate = true;
      if (!outsideExistingCandidate && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        outsideExistingCandidate = candidate;
      }
    }
  }

  if (!allowExternalPaths && (outsideExistingCandidate || (hadOutsideCandidate && !hadInRootCandidate))) {
    throw new Error(
      `Security: path traversal blocked — asset "${refPath}" resolves outside allowed directories (pass --allow-external-paths to override).`
    );
  }

  return null;
}

/** Inline relative CSS url(...) assets relative to the CSS file's directory (skipping data:/http(s): & comments) */
function inlineCssUrls(cssText, cssDir, ctx) {
  const { uniqueSearchDirs, allowedRoots, allowExternalPaths, missing, stats } = ctx;
  const cssTokenRe = /(\/\*[\s\S]*?\*\/)|url\(\s*(?:"([^"]+)"|'([^']+)'|([^)"'\s]+))\s*\)/gi;

  return String(cssText || '').replace(cssTokenRe, (full, comment, q1, q2, q3) => {
    if (comment) return full;
    const rawUrl = (q1 ?? q2 ?? q3 ?? '').trim();
    if (!rawUrl || isExternalOrDataUrl(rawUrl)) return full;

    const cssSearchDirs = Array.from(new Set([cssDir, ...uniqueSearchDirs].filter(Boolean)));
    const resolved = resolveAssetPath(rawUrl, cssSearchDirs, { allowedRoots, allowExternalPaths });
    if (!resolved) {
      missing.push({ type: 'css-asset', ref: rawUrl });
      return full;
    }
    const ext = path.extname(resolved).toLowerCase().replace('.', '');
    const rawBytes = fs.readFileSync(resolved);
    if (ext === 'svg') {
      assertSafeSvgBytes(rawBytes, `CSS url("${rawUrl}")`);
    }
    const mime = MIME_MAP[ext] || 'application/octet-stream';
    const b64 = rawBytes.toString('base64');
    stats.cssAssetsInlined = (stats.cssAssetsInlined || 0) + 1;
    return `url("data:${mime};base64,${b64}")`;
  });
}

/**
 * Inline all local CSS (<link rel="stylesheet"> + relative url()), local <img>, and local <script src> into HTML.
 * Order: CSS -> Images -> Scripts (so inlined JS strings are never scanned as HTML).
 * Skips HTML5 comments and preserves non-src attributes such as data-src.
 * Returns { html, missing, stats }.
 */
export function inlineHtmlAssets(htmlInput, options = {}) {
  const {
    baseDir = PROJECT_ROOT,
    searchDirs = [],
    allowedRoots = null,
    allowMissing = false,
    allowExternalPaths = false
  } = options;

  const uniqueSearchDirs = Array.from(new Set([baseDir, ...searchDirs, PROJECT_ROOT].filter(Boolean)));
  const effectiveAllowedRoots = allowedRoots
    ? Array.from(new Set(allowedRoots.filter(Boolean)))
    : uniqueSearchDirs;

  const missing = [];
  const stats = { cssInlined: 0, cssAssetsInlined: 0, imgInlined: 0, jsInlined: 0 };
  const resolveOpts = { allowedRoots: effectiveAllowedRoots, allowExternalPaths };

  // 1. Inline CSS <link ... rel="stylesheet" ... href="..."> (HTML5-safe, comment-safe)
  let html = String(htmlInput || '');
  const cssEdits = [];
  for (const t of scanHtmlTags(html, { skipRawText: true })) {
    if (t.isClose || t.tag !== 'link') continue;
    const rel = (t.attrs.rel || '').toLowerCase().split(/\s+/);
    if (!rel.includes('stylesheet') || !t.attrs.href) continue;
    if (isExternalOrDataUrl(t.attrs.href)) continue;

    const resolved = resolveAssetPath(t.attrs.href, uniqueSearchDirs, resolveOpts);
    if (!resolved) {
      missing.push({ type: 'css', ref: t.attrs.href });
      if (allowMissing) cssEdits.push([t.start, t.end, `<!-- missing: ${t.attrs.href} -->`]);
      continue;
    }
    const rawCss = fs.readFileSync(resolved, 'utf8');
    const cssWithAssets = inlineCssUrls(rawCss, path.dirname(resolved), {
      uniqueSearchDirs,
      allowedRoots: effectiveAllowedRoots,
      allowExternalPaths,
      missing,
      stats
    });
    stats.cssInlined++;
    cssEdits.push([t.start, t.end, `<style>\n${escapeInlineStyle(cssWithAssets)}\n</style>`]);
  }
  html = applySpans(html, cssEdits);

  // 2. Inline images <img ... src="..."> (HTML5-safe, comment-safe, enforces IMG_EXT_ALLOWLIST & SVG safety)
  const imgEdits = [];
  for (const t of scanHtmlTags(html, { skipRawText: true })) {
    if (t.isClose || t.tag !== 'img') continue;
    if (!t.attrs.src || isExternalOrDataUrl(t.attrs.src)) continue;

    const resolved = resolveAssetPath(t.attrs.src, uniqueSearchDirs, resolveOpts);
    if (!resolved) {
      missing.push({ type: 'image', ref: t.attrs.src });
      continue;
    }
    const ext = path.extname(resolved).toLowerCase().replace(/^\./, '');
    if (!IMG_EXT_ALLOWLIST.has(ext)) {
      throw new Error(
        `Security: disallowed image extension ".${ext || '(none)'}" for <img src="${t.attrs.src}"> (allowed: ${Array.from(IMG_EXT_ALLOWLIST).join(', ')}).`
      );
    }
    const rawBytes = fs.readFileSync(resolved);
    if (ext === 'svg') {
      assertSafeSvgBytes(rawBytes, `<img src="${t.attrs.src}">`);
    }
    const mime = MIME_MAP[ext] || 'application/octet-stream';
    const dataUri = `data:${mime};base64,${rawBytes.toString('base64')}`;
    stats.imgInlined++;

    imgEdits.push([t.start, t.end, replaceHtmlAttr(t.raw, 'src', dataUri)]);
  }
  html = applySpans(html, imgEdits);

  // 3. Inline JS <script ... src="...">...</script> (skips HTML5 comments, <style>, and inline <script> bodies)
  const jsEdits = [];
  for (const t of scanHtmlTags(html, { skipRawText: true })) {
    if (t.isClose || t.tag !== 'script') continue;
    if (t.rawEnd === undefined || t.closeStart >= t.rawEnd) continue;
    if (!t.attrs.src || isExternalOrDataUrl(t.attrs.src)) continue;

    const resolved = resolveAssetPath(t.attrs.src, uniqueSearchDirs, resolveOpts);
    if (!resolved) {
      missing.push({ type: 'js', ref: t.attrs.src });
      if (allowMissing) jsEdits.push([t.start, t.rawEnd, `<!-- missing: ${t.attrs.src} -->`]);
      continue;
    }
    const js = fs.readFileSync(resolved, 'utf8');
    stats.jsInlined++;
    jsEdits.push([t.start, t.rawEnd, `<script>\n${escapeInlineScript(js)}\n</script>`]);
  }
  html = applySpans(html, jsEdits);

  // Reference OPEN_TAG_RE & parseTagAttrs to preserve shared contract
  void OPEN_TAG_RE;
  void parseTagAttrs;

  return { html, missing, stats };
}

const VALID_PROFILES = new Set(['auto', 'general', 'hvhq']);

/** Collect all optional pack IDs declared in runtime/packs.json (plus canonical dtso/universal) */
function getOptionalPackIds(projectRoot = PROJECT_ROOT) {
  const packsCfg = loadPacksConfig(projectRoot);
  return Array.from(
    new Set([
      'dtso',
      'universal',
      ...Object.entries(packsCfg.packs || {})
        .filter(([k, p]) => p && k !== 'core' && p.required !== true && p.always !== true)
        .map(([k, p]) => String(p.id || k).toLowerCase().trim())
    ])
  );
}

/** Update `<html ... lang="...">` when a template does not use `{{LANG}}` */
function ensureHtmlLang(html, lang) {
  const s = String(html || '');
  const htmlTag = scanHtmlTags(s, { skipRawText: true }).find((t) => !t.isClose && t.tag === 'html');
  if (!htmlTag) return s;
  let replacement;
  if (Object.prototype.hasOwnProperty.call(htmlTag.attrs, 'lang')) {
    replacement = replaceHtmlAttr(htmlTag.raw, 'lang', escapeHtml(lang));
  } else {
    replacement = `<html lang="${escapeHtml(lang)}"${htmlTag.raw.slice(5)}`;
  }
  return s.slice(0, htmlTag.start) + replacement + s.slice(htmlTag.end);
}

/** Add or strip `has-deck-logo` on `<body ...>` cleanly */
export function setBodyDeckLogoClass(html, enabled) {
  const s = String(html || '');
  const bodyTag = scanHtmlTags(s, { skipRawText: true }).find((t) => !t.isClose && t.tag === 'body');
  if (!bodyTag) return s;
  const attrs = bodyTag.attrs;
  const existing = (attrs.class || '').split(/\s+/).filter(Boolean);
  let replacement;
  if (enabled) {
    const merged = Array.from(new Set([...existing, 'has-deck-logo'])).join(' ');
    if (Object.prototype.hasOwnProperty.call(attrs, 'class')) {
      replacement = replaceHtmlAttr(bodyTag.raw, 'class', escapeHtml(merged));
    } else {
      replacement = `<body class="${escapeHtml(merged)}"${bodyTag.raw.slice(5)}`;
    }
  } else {
    if (!Object.prototype.hasOwnProperty.call(attrs, 'class')) {
      return s;
    }
    const filtered = existing.filter((c) => c !== 'has-deck-logo');
    replacement = replaceHtmlAttr(bodyTag.raw, 'class', escapeHtml(filtered.join(' ')));
  }
  return s.slice(0, bodyTag.start) + replacement + s.slice(bodyTag.end);
}

/** Build a deck from one or more marker content files (--content / --parts mode) */
export function buildFromContent(options) {
  const {
    contentPath,
    partsPaths = [],
    templatePath = DEFAULT_TEMPLATE,
    outPath,
    noLogo = false,
    noKatex = false,
    forceKatex = false,
    autoKatex = true,
    assetsDir = null,
    allowMissing = false,
    allowExternalPaths = false,
    profile = 'auto',
    pack = 'auto',
    logo = undefined,
    logoAlt = undefined,
    lang = undefined
  } = options;

  const primaryPaths = Array.isArray(contentPath)
    ? contentPath
    : (contentPath ? [contentPath] : []);
  const extraParts = Array.isArray(partsPaths)
    ? partsPaths
    : (partsPaths ? [partsPaths] : []);
  const allContentPaths = [...primaryPaths, ...extraParts].filter(Boolean);
  if (allContentPaths.length === 0) {
    throw new Error('No content file path provided (expected contentPath or partsPaths).');
  }

  const rawParts = allContentPaths.map((p) => fs.readFileSync(p, 'utf8'));
  const parsed = rawParts.length === 1 ? parseMarkers(rawParts[0]) : mergeContentParts(rawParts);
  const meta = parsed.meta || {};
  let templateHtml = fs.readFileSync(templatePath, 'utf8');

  // 1. Validate & resolve language (BCP-47)
  const rawLang =
    lang !== undefined && lang !== null && String(lang).trim() !== ''
      ? String(lang).trim()
      : (meta.lang !== undefined && meta.lang !== null && String(meta.lang).trim() !== ''
          ? String(meta.lang).trim()
          : 'vi');
  if (!isValidBcp47Lang(rawLang)) {
    throw new Error(`Invalid BCP-47 language tag "${rawLang}" (expected e.g. "vi", "en", "en-US").`);
  }
  const effectiveLang = rawLang;

  // 2. Detect used subject packs & resolve optional pack inclusion
  const optionalPackIds = getOptionalPackIds(PROJECT_ROOT);
  const usedPacks = detectUsedPacks(parsed.slides, PROJECT_ROOT);
  const includedPacks = resolveIncludedPacks(pack, meta.packs, usedPacks, optionalPackIds);
  const includeDtso = includedPacks.has('dtso');
  const includeUniversal = includedPacks.has('universal');

  // 3. Validate & resolve profile
  const cliProfile = String(profile || 'auto').toLowerCase().trim();
  if (!VALID_PROFILES.has(cliProfile)) {
    throw new Error(`Invalid --profile value "${profile}": expected auto, general, or hvhq.`);
  }
  const metaProfile =
    meta.profile !== undefined && meta.profile !== null && String(meta.profile).trim() !== ''
      ? String(meta.profile).toLowerCase().trim()
      : 'auto';
  if (!VALID_PROFILES.has(metaProfile)) {
    throw new Error(`Invalid @@META@@ profile "${meta.profile}": expected auto, general, or hvhq.`);
  }

  const cliLogoTrim = logo !== undefined && logo !== null && String(logo).trim() !== '' ? String(logo).trim() : null;
  const metaLogoTrim =
    meta.logo !== undefined && meta.logo !== null && String(meta.logo).trim() !== ''
      ? String(meta.logo).trim()
      : null;

  let effectiveProfile;
  if (cliProfile !== 'auto') {
    effectiveProfile = cliProfile;
  } else if (metaProfile !== 'auto') {
    effectiveProfile = metaProfile;
  } else if (noLogo || (cliLogoTrim && cliLogoTrim.toLowerCase() === 'none')) {
    effectiveProfile = 'general';
  } else if (usedPacks.has('dtso') || detectHvhqContext(parsed.title, parsed.slides)) {
    effectiveProfile = 'hvhq';
  } else {
    effectiveProfile = 'general';
  }

  // 4. Prepare search directories & allowed roots before resolving custom logo
  const contentDirs = allContentPaths.map((p) => path.dirname(path.resolve(p)));
  const templateDir = path.dirname(path.resolve(templatePath));
  const resolvedAssetsDir = assetsDir ? path.resolve(assetsDir) : null;

  const searchDirs = Array.from(new Set([resolvedAssetsDir, ...contentDirs, templateDir, PROJECT_ROOT].filter(Boolean)));
  const allowedRoots = Array.from(new Set([resolvedAssetsDir, ...contentDirs, templateDir, PROJECT_ROOT].filter(Boolean)));

  // 5. Resolve logoHtml & bodyClass
  const logoSpec = noLogo ? 'none' : (cliLogoTrim !== null ? cliLogoTrim : metaLogoTrim);
  const logoSpecLower = logoSpec ? logoSpec.toLowerCase() : null;
  const effectiveLogoAlt =
    (logoAlt !== undefined && logoAlt !== null && String(logoAlt).trim()) ||
    (meta.logoAlt !== undefined && meta.logoAlt !== null && String(meta.logoAlt).trim()) ||
    '';

  let logoHtml = '';
  let bodyClass = '';
  let isCustomLogo = false;

  if (logoSpecLower === 'none') {
    logoHtml = '';
    bodyClass = '';
  } else if (logoSpec && logoSpecLower !== 'hvhq' && logoSpecLower !== 'auto') {
    // Custom logo path (must resolve safely within allowedRoots unless allowExternalPaths, and satisfy extension/size/SVG policy)
    if (/^(?:https?:)?\/\//i.test(logoSpec)) {
      throw new Error(`External logo URL forbidden (offline-first): "${logoSpec}"`);
    }
    const resolvedLogo = resolveAssetPath(logoSpec, searchDirs, { allowedRoots, allowExternalPaths });
    if (!resolvedLogo) {
      if (!allowMissing) {
        const err = new Error(`Build aborted: 1 missing asset(s):\n  - [logo] ${logoSpec}`);
        err.missing = [{ type: 'logo', ref: logoSpec }];
        throw err;
      }
      logoHtml = '';
      bodyClass = '';
    } else {
      const ext = path.extname(resolvedLogo).toLowerCase().replace(/^\./, '');
      if (!LOGO_EXT_ALLOWLIST.has(ext)) {
        throw new Error(
          `Security: disallowed logo file extension ".${ext || '(none)'}" for "${logoSpec}" (allowed: ${Array.from(LOGO_EXT_ALLOWLIST).join(', ')}).`
        );
      }
      const stat = fs.statSync(resolvedLogo);
      if (stat.size > MAX_LOGO_BYTES) {
        throw new Error(`Security: logo file "${logoSpec}" exceeds max size (${stat.size} > ${MAX_LOGO_BYTES} bytes).`);
      }
      if (ext === 'svg') {
        assertSafeSvgBytes(fs.readFileSync(resolvedLogo), `logo "${logoSpec}"`);
      }
      const altText = effectiveLogoAlt || 'Logo';
      logoHtml = `<img class="deck-logo" src="${escapeHtml(resolvedLogo)}" alt="${escapeHtml(altText)}">`;
      bodyClass = 'has-deck-logo';
      isCustomLogo = true;
    }
  } else if (effectiveProfile === 'hvhq' || logoSpecLower === 'hvhq') {
    const altText = effectiveLogoAlt || 'Logo Học viện Hải quân';
    logoHtml = `<img class="deck-logo hvhq-logo" src="../runtime/vendor/logo-hvhq.png" alt="${escapeHtml(altText)}">`;
    bodyClass = 'has-deck-logo';
  } else {
    logoHtml = '';
    bodyClass = '';
  }

  // 6. Strip unused sentinel blocks BEFORE inlineHtmlAssets() to avoid inlining unused assets
  const metaPacksNormalized =
    meta.packs !== undefined && meta.packs !== null
      ? (Array.isArray(meta.packs) ? meta.packs : [meta.packs])
          .map((p) => String(p || '').toLowerCase().trim())
          .filter(Boolean)
      : null;
  const keepKatex =
    !noKatex &&
    (forceKatex ||
      meta.katex === true ||
      (metaPacksNormalized?.includes('katex') ?? false) ||
      (meta.katex !== false && (!autoKatex || hasMathContent(parsed.slides))));
  if (!keepKatex) {
    templateHtml = stripSentinelBlock(templateHtml, 'ASSET', 'katex');
    templateHtml = stripKatexAssets(templateHtml);
  }
  for (const packId of optionalPackIds) {
    if (!includedPacks.has(packId)) {
      templateHtml = stripSentinelBlock(templateHtml, 'PACK', packId);
    }
  }
  if (logoHtml === '') {
    templateHtml = stripSentinelBlock(templateHtml, 'PROFILE', 'logo');
  } else if (!templateHtml.includes('{{LOGO_HTML}}') && isCustomLogo) {
    templateHtml = templateHtml.replace(
      /(<!--\s*PROFILE:logo:START\s*-->)[\s\S]*?(<!--\s*PROFILE:logo:END\s*-->)/,
      (_, startMark, endMark) => `${startMark}${logoHtml}${endMark}`
    );
  }

  // 7. Single-pass template composition (+ fallback for legacy/offline templates without {{LANG}}/{{BODY_CLASS}})
  const hasLangPlaceholder = templateHtml.includes('{{LANG}}');
  const hasBodyClassPlaceholder = templateHtml.includes('{{BODY_CLASS}}');

  let composed = applyTemplate(templateHtml, {
    LANG: escapeHtml(effectiveLang),
    BODY_CLASS: escapeHtml(bodyClass),
    TITLE: escapeHtml(parsed.title),
    THEME_OVERRIDE: escapeInlineStyle(parsed.themeOverride),
    LOGO_HTML: logoHtml,
    SLIDES: parsed.slides
  });

  if (!hasLangPlaceholder) {
    composed = ensureHtmlLang(composed, effectiveLang);
  }
  if (!hasBodyClassPlaceholder) {
    composed = setBodyDeckLogoClass(composed, Boolean(bodyClass));
  }

  const result = inlineHtmlAssets(composed, {
    baseDir: templateDir,
    searchDirs,
    allowedRoots,
    allowMissing,
    allowExternalPaths
  });

  if (result.missing.length > 0 && !allowMissing) {
    const err = new Error(
      `Build aborted: ${result.missing.length} missing asset(s):\n` +
      result.missing.map((m) => `  - [${m.type}] ${m.ref}`).join('\n')
    );
    err.missing = result.missing;
    throw err;
  }

  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, result.html, 'utf8');
  }

  return {
    ...result,
    parsed,
    keepKatex,
    includeDtso,
    includeUniversal,
    includedPacks: Array.from(includedPacks),
    profile: effectiveProfile,
    lang: effectiveLang,
    usedPacks: Array.from(usedPacks)
  };
}

/** Build an offline deck from a standalone HTML source file (--src mode) */
export function buildFromSrc(options) {
  const {
    srcPath,
    outPath,
    noKatex = false,
    autoKatex = false,
    pack = 'all',
    assetsDir = null,
    allowMissing = false,
    allowExternalPaths = false
  } = options;

  let html = fs.readFileSync(srcPath, 'utf8');
  const slidesRegion = extractSlidesRegion(html);
  const keepKatex = !noKatex && (!autoKatex || hasMathContent(html));
  const optionalPackIds = getOptionalPackIds(PROJECT_ROOT);
  const usedPacks = detectUsedPacks(slidesRegion ? slidesRegion.innerHtml : html, PROJECT_ROOT);
  const includedPacks = resolveIncludedPacks(pack, undefined, usedPacks, optionalPackIds);
  const includeDtso = includedPacks.has('dtso');
  const includeUniversal = includedPacks.has('universal');

  if (slidesRegion) {
    let prefix = html.slice(0, slidesRegion.start);
    const slidesInner = html.slice(slidesRegion.start, slidesRegion.end);
    let suffix = html.slice(slidesRegion.end);

    if (!keepKatex) {
      prefix = stripKatexAssets(stripSentinelBlock(prefix, 'ASSET', 'katex'));
      suffix = stripKatexAssets(stripSentinelBlock(suffix, 'ASSET', 'katex'));
    }
    for (const packId of optionalPackIds) {
      if (!includedPacks.has(packId)) {
        prefix = stripSentinelBlock(prefix, 'PACK', packId);
        suffix = stripSentinelBlock(suffix, 'PACK', packId);
      }
    }
    html = prefix + slidesInner + suffix;
  } else {
    if (!keepKatex) {
      html = stripSentinelBlock(html, 'ASSET', 'katex');
      html = stripKatexAssets(html);
    }
    for (const packId of optionalPackIds) {
      if (!includedPacks.has(packId)) {
        html = stripSentinelBlock(html, 'PACK', packId);
      }
    }
  }

  const srcDir = path.dirname(path.resolve(srcPath));
  const resolvedAssetsDir = assetsDir ? path.resolve(assetsDir) : null;
  const searchDirs = [srcDir, resolvedAssetsDir, PROJECT_ROOT].filter(Boolean);
  const allowedRoots = [resolvedAssetsDir, srcDir, PROJECT_ROOT].filter(Boolean);

  const result = inlineHtmlAssets(html, {
    baseDir: srcDir,
    searchDirs,
    allowedRoots,
    allowMissing,
    allowExternalPaths
  });

  if (result.missing.length > 0 && !allowMissing) {
    const err = new Error(
      `Build aborted: ${result.missing.length} missing asset(s):\n` +
      result.missing.map((m) => `  - [${m.type}] ${m.ref}`).join('\n')
    );
    err.missing = result.missing;
    throw err;
  }

  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, result.html, 'utf8');
  }

  return {
    ...result,
    keepKatex,
    includeDtso,
    includeUniversal,
    includedPacks: Array.from(includedPacks),
    usedPacks: Array.from(usedPacks)
  };
}

/**
 * Build a pre-inlined self-contained offline template (--template-out mode).
 * Embeds ALL CSS/JS/KaTeX/Logo while keeping {{TITLE}}, {{THEME_OVERRIDE}}, {{SLIDES}}
 * AND all sentinel comments (ASSET:katex, PACK:dtso, PACK:universal, PROFILE:logo) intact so web builders
 * (build_web.py / merge.html) can strip packs/KaTeX/logo and swap lang/body class at merge time.
 */
export function buildOfflineTemplate(options) {
  const {
    templatePath = DEFAULT_TEMPLATE,
    outPath,
    noLogo = false,
    lang = 'vi',
    allowMissing = false,
    allowExternalPaths = false
  } = options;

  const effectiveLang = String(lang || 'vi').trim();
  if (!isValidBcp47Lang(effectiveLang)) {
    throw new Error(`Invalid BCP-47 language tag "${lang}" (expected e.g. "vi", "en", "en-US").`);
  }

  const templateHtml = fs.readFileSync(templatePath, 'utf8');
  const logoHtml = noLogo
    ? ''
    : '<img class="deck-logo hvhq-logo" src="../runtime/vendor/logo-hvhq.png" alt="Logo Học viện Hải quân">';
  const bodyClass = noLogo ? '' : 'has-deck-logo';

  // Substitute ONLY {{LANG}}, {{BODY_CLASS}}, and {{LOGO_HTML}},
  // preserving {{TITLE}}, {{THEME_OVERRIDE}}, {{SLIDES}} and all sentinel comments intact!
  const hasLangPlaceholder = templateHtml.includes('{{LANG}}');
  const hasBodyClassPlaceholder = templateHtml.includes('{{BODY_CLASS}}');

  let prepared = applyTemplate(templateHtml, {
    LANG: escapeHtml(effectiveLang),
    BODY_CLASS: escapeHtml(bodyClass),
    LOGO_HTML: logoHtml
  });

  if (!hasLangPlaceholder) {
    prepared = ensureHtmlLang(prepared, effectiveLang);
  }
  if (!hasBodyClassPlaceholder) {
    prepared = setBodyDeckLogoClass(prepared, Boolean(bodyClass));
  }

  const templateDir = path.dirname(path.resolve(templatePath));

  const result = inlineHtmlAssets(prepared, {
    baseDir: templateDir,
    searchDirs: [templateDir, PROJECT_ROOT],
    allowedRoots: [templateDir, PROJECT_ROOT],
    allowMissing,
    allowExternalPaths
  });

  if (result.missing.length > 0 && !allowMissing) {
    const err = new Error(
      `Template build aborted: ${result.missing.length} missing asset(s):\n` +
      result.missing.map((m) => `  - [${m.type}] ${m.ref}`).join('\n')
    );
    err.missing = result.missing;
    throw err;
  }

  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, result.html, 'utf8');
  }

  return result;
}

/** Create a minimal browser-like VM sandbox to load runtime JS and read EduWidgets metadata */
function createWidgetSandbox() {
  const noop = () => {};
  const fakeEl = () => ({
    className: '',
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    style: {},
    dataset: {},
    innerHTML: '',
    textContent: '',
    setAttribute: noop,
    getAttribute: () => null,
    hasAttribute: () => false,
    appendChild: noop,
    addEventListener: noop,
    querySelector: () => null,
    querySelectorAll: () => []
  });

  const fakeDoc = {
    readyState: 'complete',
    documentElement: fakeEl(),
    body: fakeEl(),
    head: fakeEl(),
    createElement: fakeEl,
    createElementNS: fakeEl,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: noop
  };

  const sandbox = {
    console,
    Math,
    BigInt,
    JSON,
    Object,
    Array,
    Number,
    String,
    Boolean,
    RegExp,
    Date,
    Map,
    Set,
    WeakSet,
    WeakMap,
    Promise,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    setTimeout: () => 0,
    clearTimeout: noop,
    setInterval: () => 0,
    clearInterval: noop,
    requestAnimationFrame: noop,
    document: fakeDoc,
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    getComputedStyle: () => ({ fontSize: '28px', getPropertyValue: () => '' })
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  return sandbox;
}

/** Format a widget's meta.schema (or fallback from configExample) concisely for markdown tables */
function formatWidgetSchema(meta) {
  const esc = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
  const schema = meta && meta.schema;

  if (typeof schema === 'string' && schema.trim()) {
    return esc(schema);
  }
  if (Array.isArray(schema) && schema.length > 0) {
    return esc(schema.map((item) => (typeof item === 'string' ? item : JSON.stringify(item))).join('; '));
  }
  if (schema && typeof schema === 'object') {
    const props = schema.properties && typeof schema.properties === 'object' ? schema.properties : schema;
    const reqSet = new Set(Array.isArray(schema.required) ? schema.required : []);
    const entries = Object.entries(props);
    if (entries.length === 0) return '— (không cần tham số)';
    return entries
      .map(([key, spec]) => {
        if (typeof spec === 'string') {
          return `\`${key}\`: ${esc(spec)}`;
        }
        if (spec && typeof spec === 'object') {
          const reqMark = spec.required || reqSet.has(key) ? '*' : '';
          const typeStr = Array.isArray(spec.enum)
            ? spec.enum.map((v) => JSON.stringify(v)).join('\\|')
            : esc(spec.type || 'any');
          const defStr = spec.default !== undefined ? ` = ${esc(JSON.stringify(spec.default))}` : '';
          const descStr = spec.description || spec.desc ? ` — ${esc(spec.description || spec.desc)}` : '';
          return `\`${key}\`${reqMark}: ${typeStr}${defStr}${descStr}`;
        }
        return `\`${key}\`: ${esc(spec)}`;
      })
      .join('; ');
  }

  const example = (meta && (meta.configExample || meta.example)) || {};
  const keys = Object.keys(example);
  if (keys.length === 0) return '— (không cần tham số)';
  return keys
    .map((k) => {
      const v = example[k];
      const t = Array.isArray(v) ? 'array' : typeof v;
      return `\`${k}\`: ${t}`;
    })
    .join('; ');
}

/**
 * Load all registered widgets from runtime/js/core and runtime/js/widgets/*
 * and generate references/widget-catalog.md (strictly <= 220 lines).
 */
export function generateCatalog(outPath = DEFAULT_CATALOG_OUT) {
  const sandbox = createWidgetSandbox();
  const context = vm.createContext(sandbox);

  const coreDir = path.join(PROJECT_ROOT, 'runtime', 'js', 'core');
  const universalDir = path.join(PROJECT_ROOT, 'runtime', 'js', 'widgets', 'universal');
  const dtsoDir = path.join(PROJECT_ROOT, 'runtime', 'js', 'widgets', 'dtso');

  // Exact dependency load order (registry & shared math/logic engines first)
  const orderedFiles = [
    path.join(coreDir, 'registry.js'),
    path.join(coreDir, 'quiz-engine.js'),
    path.join(coreDir, 'random-picker.js'),
    path.join(universalDir, 'math-expr.js'),
    path.join(dtsoDir, 'logic-core.js'),
    path.join(dtsoDir, 'quine-mccluskey.js')
  ];

  // Append core and non-core pack JS files declared in runtime/packs.json in pack order
  const packsCfg = loadPacksConfig(PROJECT_ROOT);
  const coreFiles = packsCfg.packs?.core?.files;
  if (Array.isArray(coreFiles)) {
    for (const relFile of coreFiles) {
      const absFile = path.resolve(PROJECT_ROOT, relFile);
      if (!orderedFiles.includes(absFile)) orderedFiles.push(absFile);
    }
  }
  for (const [packId, packDef] of Object.entries(packsCfg.packs || {})) {
    if (packId === 'core' || !packDef || !Array.isArray(packDef.files)) continue;
    for (const relFile of packDef.files) {
      const absFile = path.resolve(PROJECT_ROOT, relFile);
      if (!orderedFiles.includes(absFile)) orderedFiles.push(absFile);
    }
  }

  for (const dir of [universalDir, dtsoDir]) {
    if (fs.existsSync(dir)) {
      const dirFiles = fs.readdirSync(dir)
        .filter((f) => f.endsWith('.js'))
        .sort()
        .map((f) => path.join(dir, f));
      for (const f of dirFiles) {
        if (!orderedFiles.includes(f)) orderedFiles.push(f);
      }
    }
  }

  const loaded = [];
  const loadErrors = [];
  for (const filePath of orderedFiles) {
    if (!fs.existsSync(filePath)) continue;
    try {
      const code = fs.readFileSync(filePath, 'utf8');
      vm.runInContext(code, context, { filename: path.relative(PROJECT_ROOT, filePath) });
      loaded.push(path.basename(filePath));
    } catch (err) {
      loadErrors.push({ file: path.basename(filePath), error: err.message });
    }
  }

  const registry = sandbox.EduWidgets;
  if (!registry || typeof registry.list !== 'function') {
    throw new Error('EduWidgets registry failed to initialize in catalog generator.');
  }

  const names = registry.list();
  const entries = names.map((name) => ({
    name,
    meta: registry.getMeta(name) || {}
  }));

  // Group entries cleanly: core -> universal -> dtso -> others alphabetically
  const groups = new Map();
  for (const item of entries) {
    const grp = item.meta.group || 'general';
    if (!groups.has(grp)) groups.set(grp, []);
    groups.get(grp).push(item);
  }
  const GROUP_ORDER = { core: 0, universal: 1, dtso: 2 };
  const orderedGroupKeys = Array.from(groups.keys()).sort((a, b) => {
    const oa = Object.prototype.hasOwnProperty.call(GROUP_ORDER, a) ? GROUP_ORDER[a] : 999;
    const ob = Object.prototype.hasOwnProperty.call(GROUP_ORDER, b) ? GROUP_ORDER[b] : 999;
    if (oa !== ob) return oa - ob;
    return a.localeCompare(b);
  });

  const lines = [
    '# EduWidgets Catalog (v6.0 — Auto-Generated)',
    '',
    '> Nguồn chân lý duy nhất sinh tự động bởi `node scripts/build.mjs --generate-catalog`. Không sửa tay.',
    '',
    '## Cú pháp chuẩn duy nhất',
    '',
    '```html',
    '<div data-widget="<id>" data-config=\'{"key":"value"}\'></div>',
    '```',
    '',
    '- Giá trị `data-config` phải là **JSON hợp lệ** (dùng dấu nháy kép cho key/string; bọc thuộc tính bằng dấu nháy đơn `\'...\'`).',
    '- Tối đa **1 bài tập tương tác** (`match-order`, `branching-scenario`, `conversion-exercise`, `tt-exercise`, `td-exercise`) trên mỗi `<section>`.',
    '',
    `## Bảng tổng hợp (${entries.length} widgets)`,
    '',
    '| ID (`data-widget`) | Nhóm | Tên hiển thị | Mô tả ngắn |',
    '|---|---|---|---|'
  ];

  for (const grp of orderedGroupKeys) {
    for (const { name, meta } of groups.get(grp)) {
      const title = String(meta.title || name).replace(/\|/g, '\\|');
      const desc = String(meta.description || '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
      lines.push(`| \`${name}\` | \`${grp}\` | ${title} | ${desc} |`);
    }
  }

  lines.push(
    '',
    '## Schema thuộc tính (`data-config`)',
    '',
    '| ID (`data-widget`) | Thuộc tính (`meta.schema`) |',
    '|---|---|'
  );

  for (const grp of orderedGroupKeys) {
    for (const { name, meta } of groups.get(grp)) {
      lines.push(`| \`${name}\` | ${formatWidgetSchema(meta)} |`);
    }
  }

  lines.push('', '## Ví dụ cấu hình JSON (`data-config`)', '');

  for (const grp of orderedGroupKeys) {
    lines.push(`### Nhóm \`${grp}\``, '');
    for (const { name, meta } of groups.get(grp)) {
      const example = meta.configExample || meta.example || {};
      const jsonStr = JSON.stringify(example);
      lines.push(`- **\`${name}\`** — \`<div data-widget="${name}" data-config='${jsonStr}'></div>\``);
    }
    lines.push('');
  }

  // Enforce <= 220 lines cleanly
  let markdown = lines.join('\n').trimEnd() + '\n';
  const rawLines = markdown.split('\n');
  if (rawLines.length > 220) {
    markdown = rawLines.slice(0, 219).join('\n') + '\n';
  }

  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, markdown, 'utf8');
  }

  return { markdown, count: entries.length, lineCount: markdown.split('\n').length, loaded, loadErrors };
}

/** Simple CLI flag parser (zero deps, supports --flag value, --flag=value, and repeated --content/--parts) */
function parseArgs(argv) {
  const args = { _: [] };
  const boolFlags = new Set([
    'no-logo',
    'no-katex',
    'auto-katex',
    'force-katex',
    'allow-missing',
    'allow-external-paths',
    'generate-catalog',
    'help'
  ]);
  const multiFlags = new Set(['content', 'parts']);
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        const key = token.slice(2, eqIdx);
        const val = token.slice(eqIdx + 1);
        if (multiFlags.has(key)) {
          if (!Array.isArray(args[key])) args[key] = [];
          args[key].push(val);
        } else {
          args[key] = val;
        }
        continue;
      }
      const key = token.slice(2);
      const next = argv[i + 1];
      if (boolFlags.has(key)) {
        args[key] = true;
      } else if (multiFlags.has(key)) {
        if (next === undefined || next.startsWith('--')) {
          throw new Error(`Missing value for --${key}`);
        }
        if (!Array.isArray(args[key])) args[key] = [];
        args[key].push(next);
        i++;
      } else if (next !== undefined && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

/** Expand a --parts flag value (splits by comma only when the literal path does not exist) */
function expandPartsValue(val) {
  const s = String(val || '').trim();
  if (!s) return [];
  if (s.includes(',') && !fs.existsSync(path.resolve(s))) {
    return s.split(',').map((p) => p.trim()).filter(Boolean);
  }
  return [s];
}

function printUsage() {
  console.log(`Usage:
  node scripts/build.mjs --content <file.txt|md> [--content <part2.md> ...] [--parts <part2.md,part3.md>] --out <out.html> [--profile auto|general|hvhq] [--pack auto|all|none|dtso|universal|dtso,universal] [--logo none|hvhq|<path>] [--logo-alt <text>] [--lang <bcp47>] [--no-logo] [--no-katex|--auto-katex|--force-katex] [--assets-dir <dir>] [--allow-missing] [--allow-external-paths]
  node scripts/build.mjs --src <slide.html> --out <out.html> [--pack auto|all|none|dtso|universal|dtso,universal] [--no-katex|--auto-katex] [--assets-dir <dir>] [--allow-missing] [--allow-external-paths]
  node scripts/build.mjs --template-out <TEMPLATE-offline.html> [--lang <bcp47>] [--no-logo] [--allow-missing] [--allow-external-paths]
  node scripts/build.mjs --generate-catalog [--out <references/widget-catalog.md>]`);
}

async function runCli() {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (args.help || Object.keys(args).length === 1) {
      printUsage();
      process.exit(args.help ? 0 : 1);
    }

    if (args['generate-catalog']) {
      const outPath = args.out ? path.resolve(args.out) : DEFAULT_CATALOG_OUT;
      const res = generateCatalog(outPath);
      if (res.loadErrors.length > 0) {
        for (const e of res.loadErrors) {
          console.warn(`WARN loading ${e.file}: ${e.error}`);
        }
      }
      console.log(`Generated catalog: ${outPath} (${res.count} widgets, ${res.lineCount} lines)`);
      return;
    }

    if (args['template-out']) {
      const outPath = path.resolve(args['template-out']);
      const res = buildOfflineTemplate({
        templatePath: args.template ? path.resolve(args.template) : DEFAULT_TEMPLATE,
        outPath,
        noLogo: Boolean(args['no-logo']),
        lang: args.lang || 'vi',
        allowMissing: Boolean(args['allow-missing']),
        allowExternalPaths: Boolean(args['allow-external-paths'])
      });
      const sizeKB = (Buffer.byteLength(res.html, 'utf8') / 1024).toFixed(1);
      console.log(
        `Built offline template: ${outPath} (${sizeKB} KB | CSS:${res.stats.cssInlined} JS:${res.stats.jsInlined} IMG:${res.stats.imgInlined})`
      );
      return;
    }

    const contentList = Array.isArray(args.content) ? args.content : (args.content ? [args.content] : []);
    const partsList = (Array.isArray(args.parts) ? args.parts : (args.parts ? [args.parts] : [])).flatMap(expandPartsValue);
    if (contentList.length > 0 || partsList.length > 0) {
      if (!args.out) throw new Error('--out <out.html> is required with --content');
      const outPath = path.resolve(args.out);
      const res = buildFromContent({
        contentPath: contentList.map((p) => path.resolve(p)),
        partsPaths: partsList.map((p) => path.resolve(p)),
        templatePath: args.template ? path.resolve(args.template) : DEFAULT_TEMPLATE,
        outPath,
        noLogo: Boolean(args['no-logo']),
        logo: args.logo,
        logoAlt: args['logo-alt'],
        profile: args.profile || 'auto',
        pack: args.pack || 'auto',
        lang: args.lang,
        noKatex: Boolean(args['no-katex']),
        forceKatex: Boolean(args['force-katex']),
        autoKatex: args['force-katex'] ? false : true,
        assetsDir: args['assets-dir'] || null,
        allowMissing: Boolean(args['allow-missing']),
        allowExternalPaths: Boolean(args['allow-external-paths'])
      });
      const sizeKB = (Buffer.byteLength(res.html, 'utf8') / 1024).toFixed(1);
      console.log(
        `Built deck: ${outPath} (${sizeKB} KB | Profile:${res.profile} | Lang:${res.lang} | DTSo:${res.includeDtso ? 'on' : 'off'} | Universal:${res.includeUniversal ? 'on' : 'off'} | KaTeX:${res.keepKatex ? 'on' : 'off'} | CSS:${res.stats.cssInlined} JS:${res.stats.jsInlined} IMG:${res.stats.imgInlined})`
      );
      return;
    }

    if (args.src) {
      if (!args.out) throw new Error('--out <out.html> is required with --src');
      const outPath = path.resolve(args.out);
      const res = buildFromSrc({
        srcPath: path.resolve(args.src),
        outPath,
        pack: args.pack || 'all',
        noKatex: Boolean(args['no-katex']),
        autoKatex: Boolean(args['auto-katex']),
        assetsDir: args['assets-dir'] || null,
        allowMissing: Boolean(args['allow-missing']),
        allowExternalPaths: Boolean(args['allow-external-paths'])
      });
      const sizeKB = (Buffer.byteLength(res.html, 'utf8') / 1024).toFixed(1);
      console.log(
        `Built deck from src: ${outPath} (${sizeKB} KB | DTSo:${res.includeDtso ? 'on' : 'off'} | Universal:${res.includeUniversal ? 'on' : 'off'} | KaTeX:${res.keepKatex ? 'on' : 'off'} | CSS:${res.stats.cssInlined} JS:${res.stats.jsInlined} IMG:${res.stats.imgInlined})`
      );
      return;
    }

    printUsage();
    process.exit(1);
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli();
}
