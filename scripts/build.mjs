#!/usr/bin/env node
/**
 * build.mjs — Zero-dependency offline bundler, marker merger, template builder,
 * and EduWidgets catalog generator for interactive-slides v5.
 *
 * Modes:
 *   1. Content markers -> offline HTML:
 *      node scripts/build.mjs --content <file.txt|md> --out <out.html> [--profile auto|general|hvhq] [--pack auto|all|none|dtso] [--logo none|hvhq|<path>] [--logo-alt <text>] [--lang <bcp47>] [--no-logo] [--no-katex|--auto-katex|--force-katex] [--assets-dir <dir>] [--allow-missing]
 *   2. Standalone HTML -> offline HTML:
 *      node scripts/build.mjs --src <slide.html> --out <out.html> [--no-katex|--auto-katex] [--assets-dir <dir>] [--allow-missing]
 *   3. Offline pre-inlined template (for GPTs/Gems/Web Skills):
 *      node scripts/build.mjs --template-out <TEMPLATE-offline.html> [--no-logo] [--allow-missing]
 *   4. Auto-generate references/widget-catalog.md from live EduWidgets registry:
 *      node scripts/build.mjs --generate-catalog [--out <references/widget-catalog.md>]
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { OPEN_TAG_RE, parseTagAttrs } from './validate.mjs';
import {
  loadPacksConfig,
  detectUsedPacks,
  detectHvhqContext,
  stripSentinelBlock,
  parseMetaBlock,
  isValidBcp47Lang
} from './packs.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const PROJECT_ROOT = path.resolve(__dirname, '..');
export const DEFAULT_TEMPLATE = path.join(PROJECT_ROOT, 'templates', 'deck.html');
export const DEFAULT_CATALOG_OUT = path.join(PROJECT_ROOT, 'references', 'widget-catalog.md');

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

/** Quote-aware regexes for specific HTML tags (handles > inside quoted attributes like alt="A -> B") */
const LINK_TAG_RE = /<link\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi;
const IMG_TAG_RE = /<img\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi;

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

/** Strip outer markdown code fence only if the entire file is wrapped and contains @@ markers */
function unwrapOuterCodeFence(raw) {
  let text = String(raw || '').replace(/^\uFEFF/, '');
  const trimmed = text.trim();
  if (trimmed.startsWith('```') && trimmed.endsWith('```')) {
    const firstNl = trimmed.indexOf('\n');
    const lastFence = trimmed.lastIndexOf('```');
    if (firstNl !== -1 && lastFence > firstNl) {
      const inner = trimmed.slice(firstNl + 1, lastFence);
      if (/@@(?:META|TITLE|THEME_OVERRIDE|SLIDES)@@/.test(inner)) {
        return inner;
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
  const text = unwrapOuterCodeFence(rawContent);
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
 * Detect whether slide/body HTML uses KaTeX math delimiters or data-katex markers.
 * Strips <head>, <link>, <script>, <style>, and comments so data-katex-asset="true" never false-positives.
 */
export function hasMathContent(html) {
  const cleaned = String(html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<head\b(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/head\s*>/gi, '')
    .replace(/<script\b(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<style\b(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/style\s*>/gi, '')
    .replace(LINK_TAG_RE, '');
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
  const prefix = tagHeader[0];
  const rest = tagHtml.slice(prefix.length);
  const attrRe = /(\s+)([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`/]+))?/g;
  let replaced = false;
  const updatedRest = rest.replace(attrRe, (full, ws, name) => {
    if (!replaced && name.toLowerCase() === targetAttr.toLowerCase()) {
      replaced = true;
      return `${ws}${name}="${newVal}"`;
    }
    return full;
  });
  return prefix + updatedRest;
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

/** Strip KaTeX stylesheet & script tags cleanly (quote-aware, skips HTML comments) */
export function stripKatexAssets(html) {
  const tokenRe =
    /(<!--[\s\S]*?-->)|<link\b((?:"[^"]*"|'[^']*'|[^>"'])*)>|<script\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/script\s*>/gi;
  return String(html || '').replace(tokenRe, (full, comment, linkAttrs, scriptAttrs) => {
    if (comment) return full;
    if (linkAttrs !== undefined) {
      const attrs = parseTagAttrs(linkAttrs);
      if (attrs['data-katex-asset'] !== undefined || (attrs.href && /katex/i.test(attrs.href))) {
        return '';
      }
      return full;
    }
    if (scriptAttrs !== undefined) {
      const attrs = parseTagAttrs(scriptAttrs);
      if (attrs['data-katex-asset'] !== undefined || (attrs.src && /katex/i.test(attrs.src))) {
        return '';
      }
      return full;
    }
    return full;
  });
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

/**
 * Replace HTML tags outside HTML comments, <script> blocks, and <style> blocks.
 * Prevents accidental matching inside comments, already-inlined JS strings, or CSS.
 */
function transformOutsideScriptStyle(html, transformer) {
  const blockRe =
    /(<!--[\s\S]*?-->|<script\b(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/script\s*>|<style\b(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/style\s*>)/gi;
  let result = '';
  let lastIndex = 0;
  let m;
  while ((m = blockRe.exec(html)) !== null) {
    result += transformer(html.slice(lastIndex, m.index));
    result += m[0];
    lastIndex = m.index + m[0].length;
  }
  result += transformer(html.slice(lastIndex));
  return result;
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
    const mime = MIME_MAP[ext] || 'application/octet-stream';
    const b64 = fs.readFileSync(resolved).toString('base64');
    stats.cssAssetsInlined = (stats.cssAssetsInlined || 0) + 1;
    return `url("data:${mime};base64,${b64}")`;
  });
}

/**
 * Inline all local CSS (<link rel="stylesheet"> + relative url()), local <img>, and local <script src> into HTML.
 * Order: CSS -> Images -> Scripts (so inlined JS strings are never scanned as HTML).
 * Skips HTML comments and preserves non-src attributes such as data-src.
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

  // 1. Inline CSS <link ... rel="stylesheet" ... href="..."> (quote-aware, comment-safe)
  let html = transformOutsideScriptStyle(htmlInput, (chunk) =>
    chunk.replace(LINK_TAG_RE, (full, attrStr) => {
      const attrs = parseTagAttrs(attrStr);
      const rel = (attrs.rel || '').toLowerCase().split(/\s+/);
      if (!rel.includes('stylesheet') || !attrs.href) return full;
      if (isExternalOrDataUrl(attrs.href)) return full;

      const resolved = resolveAssetPath(attrs.href, uniqueSearchDirs, resolveOpts);
      if (!resolved) {
        missing.push({ type: 'css', ref: attrs.href });
        return allowMissing ? `<!-- missing: ${attrs.href} -->` : full;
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
      return `<style>\n${escapeInlineStyle(cssWithAssets)}\n</style>`;
    })
  );

  // 2. Inline images <img ... src="..."> (quote-aware, comment-safe, preserves data-src)
  html = transformOutsideScriptStyle(html, (chunk) =>
    chunk.replace(IMG_TAG_RE, (full, attrStr) => {
      const attrs = parseTagAttrs(attrStr);
      if (!attrs.src || isExternalOrDataUrl(attrs.src)) return full;

      const resolved = resolveAssetPath(attrs.src, uniqueSearchDirs, resolveOpts);
      if (!resolved) {
        missing.push({ type: 'image', ref: attrs.src });
        return full;
      }
      const ext = path.extname(resolved).toLowerCase().replace('.', '');
      const mime = MIME_MAP[ext] || 'application/octet-stream';
      const b64 = fs.readFileSync(resolved).toString('base64');
      const dataUri = `data:${mime};base64,${b64}`;
      stats.imgInlined++;

      return replaceHtmlAttr(full, 'src', dataUri);
    })
  );

  // 3. Inline JS <script ... src="...">...</script> (skips HTML comments, <style>, and inline <script> bodies)
  const jsPassRe =
    /(<!--[\s\S]*?-->)|(<style\b(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/style\s*>)|<script\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/script\s*>/gi;
  html = html.replace(jsPassRe, (full, comment, styleBlock, attrStr) => {
    if (comment || styleBlock) return full;
    const attrs = parseTagAttrs(attrStr);
    if (!attrs.src || isExternalOrDataUrl(attrs.src)) return full;

    const resolved = resolveAssetPath(attrs.src, uniqueSearchDirs, resolveOpts);
    if (!resolved) {
      missing.push({ type: 'js', ref: attrs.src });
      return allowMissing ? `<!-- missing: ${attrs.src} -->` : full;
    }
    const js = fs.readFileSync(resolved, 'utf8');
    stats.jsInlined++;
    return `<script>\n${escapeInlineScript(js)}\n</script>`;
  });

  // Reference OPEN_TAG_RE to document shared quote-aware contract
  void OPEN_TAG_RE;

  return { html, missing, stats };
}

const VALID_PROFILES = new Set(['auto', 'general', 'hvhq']);
const VALID_PACK_MODES = new Set(['auto', 'all', 'none', 'dtso']);

/** Update `<html ... lang="...">` when a template does not use `{{LANG}}` */
function ensureHtmlLang(html, lang) {
  return String(html || '').replace(/<html\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/i, (full, attrStr) => {
    const attrs = parseTagAttrs(attrStr);
    if (Object.prototype.hasOwnProperty.call(attrs, 'lang')) {
      return replaceHtmlAttr(full, 'lang', escapeHtml(lang));
    }
    return `<html lang="${escapeHtml(lang)}"${attrStr}>`;
  });
}

/** Add `bodyClass` onto `<body ...>` when a template does not use `{{BODY_CLASS}}` */
function ensureBodyClass(html, bodyClass) {
  if (!bodyClass) return html;
  return String(html || '').replace(/<body\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/i, (full, attrStr) => {
    const attrs = parseTagAttrs(attrStr);
    if (Object.prototype.hasOwnProperty.call(attrs, 'class')) {
      const existing = (attrs.class || '').split(/\s+/).filter(Boolean);
      const merged = Array.from(new Set([...existing, ...bodyClass.split(/\s+/).filter(Boolean)])).join(' ');
      return replaceHtmlAttr(full, 'class', escapeHtml(merged));
    }
    return `<body class="${escapeHtml(bodyClass)}"${attrStr}>`;
  });
}

/** Resolve whether DTSo pack assets should be included based on CLI `--pack`, `meta.packs`, and auto-detection */
function resolveIncludeDtso(packOption, metaPacks, usedPacks) {
  const packMode = String(packOption || 'auto').toLowerCase().trim();
  if (!VALID_PACK_MODES.has(packMode)) {
    throw new Error(`Invalid --pack value "${packOption}": expected auto, all, none, or dtso.`);
  }

  if (packMode === 'all' || packMode === 'dtso') return true;
  if (packMode === 'none') return false;

  // packMode === 'auto': check @@META@@ `packs` if supplied
  if (metaPacks !== undefined && metaPacks !== null) {
    const normalizedList = (Array.isArray(metaPacks) ? metaPacks : [metaPacks])
      .map((p) => String(p || '').toLowerCase().trim())
      .filter(Boolean);
    if (normalizedList.includes('all') || normalizedList.includes('dtso')) return true;
    if (normalizedList.includes('none') || (Array.isArray(metaPacks) && normalizedList.length === 0)) return false;
    if (normalizedList.includes('auto')) return usedPacks.has('dtso');
    return false;
  }

  return usedPacks.has('dtso');
}

/** Build a deck from a marker content file (--content mode) */
export function buildFromContent(options) {
  const {
    contentPath,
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

  const rawContent = fs.readFileSync(contentPath, 'utf8');
  const parsed = parseMarkers(rawContent);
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

  // 2. Detect used subject packs & resolve DTSo inclusion
  const usedPacks = detectUsedPacks(parsed.slides, PROJECT_ROOT);
  const includeDtso = resolveIncludeDtso(pack, meta.packs, usedPacks);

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
  const contentDir = path.dirname(path.resolve(contentPath));
  const templateDir = path.dirname(path.resolve(templatePath));
  const resolvedAssetsDir = assetsDir ? path.resolve(assetsDir) : null;

  const searchDirs = [resolvedAssetsDir, contentDir, templateDir, PROJECT_ROOT].filter(Boolean);
  const allowedRoots = [resolvedAssetsDir, contentDir, templateDir, PROJECT_ROOT].filter(Boolean);

  // 5. Resolve logoHtml & bodyClass
  const logoSpec = noLogo ? 'none' : (cliLogoTrim !== null ? cliLogoTrim : metaLogoTrim);
  const logoSpecLower = logoSpec ? logoSpec.toLowerCase() : null;
  const effectiveLogoAlt =
    (logoAlt !== undefined && logoAlt !== null && String(logoAlt).trim()) ||
    (meta.logoAlt !== undefined && meta.logoAlt !== null && String(meta.logoAlt).trim()) ||
    '';

  let logoHtml = '';
  let bodyClass = '';

  if (logoSpecLower === 'none') {
    logoHtml = '';
    bodyClass = '';
  } else if (logoSpec && logoSpecLower !== 'hvhq') {
    // Custom logo path (must resolve safely within allowedRoots unless allowExternalPaths)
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
      const altText = effectiveLogoAlt || 'Logo';
      logoHtml = `<img class="deck-logo" src="${escapeHtml(resolvedLogo)}" alt="${escapeHtml(altText)}">`;
      bodyClass = 'has-deck-logo';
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
  const keepKatex = !noKatex && (forceKatex || !autoKatex || hasMathContent(parsed.slides));
  if (!keepKatex) {
    templateHtml = stripSentinelBlock(templateHtml, 'ASSET', 'katex');
    templateHtml = stripKatexAssets(templateHtml);
  }
  if (!includeDtso) {
    templateHtml = stripSentinelBlock(templateHtml, 'PACK', 'dtso');
  }
  if (logoHtml === '') {
    templateHtml = stripSentinelBlock(templateHtml, 'PROFILE', 'logo');
  }

  // 7. Single-pass template composition (+ fallback for legacy templates without {{LANG}}/{{BODY_CLASS}})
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
  if (!hasBodyClassPlaceholder && bodyClass) {
    composed = ensureBodyClass(composed, bodyClass);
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
  const keepKatex = !noKatex && (!autoKatex || hasMathContent(html));
  if (!keepKatex) {
    html = stripSentinelBlock(html, 'ASSET', 'katex');
    html = stripKatexAssets(html);
  }

  const usedPacks = detectUsedPacks(html, PROJECT_ROOT);
  const includeDtso = resolveIncludeDtso(pack, undefined, usedPacks);
  if (!includeDtso) {
    html = stripSentinelBlock(html, 'PACK', 'dtso');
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

  return { ...result, keepKatex, includeDtso };
}

/**
 * Build a pre-inlined self-contained offline template (--template-out mode).
 * Embeds ALL CSS/JS/KaTeX/Logo while keeping {{TITLE}}, {{THEME_OVERRIDE}}, {{SLIDES}}
 * AND all sentinel comments (ASSET:katex, PACK:dtso, PROFILE:logo) intact so web builders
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
  if (!hasBodyClassPlaceholder && bodyClass) {
    prepared = ensureBodyClass(prepared, bodyClass);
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
 * Load all registered widgets from runtime/js/core and runtime/js/widgets/dtso
 * and generate references/widget-catalog.md (strictly <= 220 lines).
 */
export function generateCatalog(outPath = DEFAULT_CATALOG_OUT) {
  const sandbox = createWidgetSandbox();
  const context = vm.createContext(sandbox);

  const coreDir = path.join(PROJECT_ROOT, 'runtime', 'js', 'core');
  const dtsoDir = path.join(PROJECT_ROOT, 'runtime', 'js', 'widgets', 'dtso');

  // Exact dependency load order
  const orderedFiles = [
    path.join(coreDir, 'registry.js'),
    path.join(coreDir, 'quiz-engine.js'),
    path.join(coreDir, 'random-picker.js'),
    path.join(dtsoDir, 'logic-core.js'),
    path.join(dtsoDir, 'quine-mccluskey.js')
  ];

  // Append non-core pack JS files declared in runtime/packs.json (if any)
  const packsCfg = loadPacksConfig(PROJECT_ROOT);
  for (const [packId, packDef] of Object.entries(packsCfg.packs || {})) {
    if (packId === 'core' || !packDef || !Array.isArray(packDef.files)) continue;
    for (const relFile of packDef.files) {
      const absFile = path.resolve(PROJECT_ROOT, relFile);
      if (!orderedFiles.includes(absFile)) orderedFiles.push(absFile);
    }
  }

  if (fs.existsSync(dtsoDir)) {
    const dtsoFiles = fs.readdirSync(dtsoDir)
      .filter((f) => f.endsWith('.js'))
      .sort()
      .map((f) => path.join(dtsoDir, f));
    for (const f of dtsoFiles) {
      if (!orderedFiles.includes(f)) orderedFiles.push(f);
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

  // Group entries cleanly: core first, then others sorted
  const groups = new Map();
  for (const item of entries) {
    const grp = item.meta.group || 'general';
    if (!groups.has(grp)) groups.set(grp, []);
    groups.get(grp).push(item);
  }
  const orderedGroupKeys = Array.from(groups.keys()).sort((a, b) => {
    if (a === 'core') return -1;
    if (b === 'core') return 1;
    return a.localeCompare(b);
  });

  const lines = [
    '# EduWidgets Catalog (v5.1 — Auto-Generated)',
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
    '- Tối đa **1 bài tập tương tác** (`conversion-exercise`, `tt-exercise`, `td-exercise`) trên mỗi `<section>`.',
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

/** Simple CLI flag parser (zero deps, supports both --flag value and --flag=value) */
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
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        const key = token.slice(2, eqIdx);
        args[key] = token.slice(eqIdx + 1);
        continue;
      }
      const key = token.slice(2);
      const next = argv[i + 1];
      if (boolFlags.has(key)) {
        args[key] = true;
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

function printUsage() {
  console.log(`Usage:
  node scripts/build.mjs --content <file.txt|md> --out <out.html> [--profile auto|general|hvhq] [--pack auto|all|none|dtso] [--logo none|hvhq|<path>] [--logo-alt <text>] [--lang <bcp47>] [--no-logo] [--no-katex|--auto-katex|--force-katex] [--assets-dir <dir>] [--allow-missing] [--allow-external-paths]
  node scripts/build.mjs --src <slide.html> --out <out.html> [--pack auto|all|none|dtso] [--no-katex|--auto-katex] [--assets-dir <dir>] [--allow-missing] [--allow-external-paths]
  node scripts/build.mjs --template-out <TEMPLATE-offline.html> [--lang <bcp47>] [--no-logo] [--allow-missing] [--allow-external-paths]
  node scripts/build.mjs --generate-catalog [--out <references/widget-catalog.md>]`);
}

async function runCli() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || Object.keys(args).length === 1) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  try {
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

    if (args.content) {
      if (!args.out) throw new Error('--out <out.html> is required with --content');
      const outPath = path.resolve(args.out);
      const res = buildFromContent({
        contentPath: path.resolve(args.content),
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
        `Built deck: ${outPath} (${sizeKB} KB | Profile:${res.profile} | Lang:${res.lang} | DTSo:${res.includeDtso ? 'on' : 'off'} | KaTeX:${res.keepKatex ? 'on' : 'off'} | CSS:${res.stats.cssInlined} JS:${res.stats.jsInlined} IMG:${res.stats.imgInlined})`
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
        `Built deck from src: ${outPath} (${sizeKB} KB | DTSo:${res.includeDtso ? 'on' : 'off'} | KaTeX:${res.keepKatex ? 'on' : 'off'} | CSS:${res.stats.cssInlined} JS:${res.stats.jsInlined} IMG:${res.stats.imgInlined})`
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
