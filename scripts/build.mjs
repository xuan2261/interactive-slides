#!/usr/bin/env node
/**
 * build.mjs — Zero-dependency offline bundler, marker merger, template builder,
 * and EduWidgets catalog generator for interactive-slides v5.
 *
 * Modes:
 *   1. Content markers -> offline HTML:
 *      node scripts/build.mjs --content <file.txt|md> --out <out.html> [--no-logo] [--no-katex|--auto-katex|--force-katex] [--assets-dir <dir>] [--allow-missing]
 *   2. Standalone HTML -> offline HTML:
 *      node scripts/build.mjs --src <slide.html> --out <out.html> [--no-katex|--auto-katex] [--assets-dir <dir>] [--allow-missing]
 *   3. Offline pre-inlined template (for GPTs/Gems):
 *      node scripts/build.mjs --template-out <TEMPLATE-offline.html> [--no-logo] [--allow-missing]
 *   4. Auto-generate references/widget-catalog.md from live EduWidgets registry:
 *      node scripts/build.mjs --generate-catalog [--out <references/widget-catalog.md>]
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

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
  avif: 'image/avif'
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
  return String(jsCode).replace(/<\/script/gi, '<\\/script');
}

/** Escape closing style tags safely when inlining CSS inside <style>...</style> */
function escapeInlineStyle(cssCode) {
  return String(cssCode).replace(/<\/style/gi, '<\\/style');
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
      if (/@@(?:TITLE|THEME_OVERRIDE|SLIDES)@@/.test(inner)) {
        return inner;
      }
    }
  }
  return text;
}

/**
 * Single-pass, order-independent marker parser for @@TITLE@@, @@THEME_OVERRIDE@@, @@SLIDES@@.
 * Missing optional markers are safe; missing or empty @@SLIDES@@ throws an Error.
 */
export function parseMarkers(rawContent) {
  const text = unwrapOuterCodeFence(rawContent);
  const markerRe = /@@(TITLE|THEME_OVERRIDE|SLIDES)@@/g;
  const matches = [];
  let m;
  while ((m = markerRe.exec(text)) !== null) {
    matches.push({ name: m[1], start: m.index, end: m.index + m[0].length });
  }

  const sections = {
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

  if (!sections.TITLE) {
    const h1Match = sections.SLIDES.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
    sections.TITLE = h1Match
      ? h1Match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
      : 'Bài giảng tương tác';
  }

  return {
    title: sections.TITLE,
    themeOverride: sections.THEME_OVERRIDE,
    slides: sections.SLIDES,
    foundMarkers: Array.from(found)
  };
}

/** Detect whether slide HTML uses KaTeX math delimiters or data-katex markers */
export function hasMathContent(html) {
  return /(?:\\\(|\\\[|\$\$|data-katex\b)/i.test(String(html || ''));
}

/** Single-pass placeholder injection preventing cascading replacement & $$ corruption */
export function applyTemplate(templateHtml, values) {
  return templateHtml.replace(
    /\{\{(TITLE|THEME_OVERRIDE|LOGO_HTML|SLIDES)\}\}/g,
    (full, key) => (Object.prototype.hasOwnProperty.call(values, key) ? values[key] : full)
  );
}

/** Parse HTML tag attributes into a lowercase key->value map */
function parseAttrs(attrString) {
  const attrs = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(attrString)) !== null) {
    const name = m[1].toLowerCase();
    const val = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : (m[4] !== undefined ? m[4] : ''));
    attrs[name] = val;
  }
  return attrs;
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

/** Strip KaTeX stylesheet & script tags */
export function stripKatexAssets(html) {
  let out = html.replace(/<link\b[^>]*>/gi, (tag) => {
    const attrs = parseAttrs(tag.slice(5, -1));
    if (attrs['data-katex-asset'] !== undefined || (attrs.href && /katex/i.test(attrs.href))) {
      return '';
    }
    return tag;
  });
  out = out.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (full, attrStr) => {
    const attrs = parseAttrs(attrStr);
    if (attrs['data-katex-asset'] !== undefined || (attrs.src && /katex/i.test(attrs.src))) {
      return '';
    }
    return full;
  });
  return out;
}

/** Resolve a local asset path across candidate base directories */
function resolveAssetPath(refPath, searchDirs) {
  const cleanRef = refPath.split(/[?#]/)[0];
  if (path.isAbsolute(cleanRef) && fs.existsSync(cleanRef) && fs.statSync(cleanRef).isFile()) {
    return cleanRef;
  }
  for (const dir of searchDirs) {
    if (!dir) continue;
    const candidate = path.resolve(dir, cleanRef);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

/**
 * Replace HTML tags outside existing inline <script> and <style> bodies.
 * Prevents accidental matching inside already-inlined JS strings or CSS.
 */
function transformOutsideScriptStyle(html, transformer) {
  const blockRe = /(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/gi;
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

/**
 * Inline all local CSS (<link rel="stylesheet">), local <img>, and local <script src> into HTML.
 * Order: CSS -> Images -> Scripts (so inlined JS strings are never scanned as HTML).
 * Returns { html, missing, stats }.
 */
export function inlineHtmlAssets(htmlInput, options = {}) {
  const {
    baseDir = PROJECT_ROOT,
    searchDirs = [],
    allowMissing = false
  } = options;

  const uniqueSearchDirs = Array.from(new Set([baseDir, ...searchDirs, PROJECT_ROOT].filter(Boolean)));
  const missing = [];
  const stats = { cssInlined: 0, imgInlined: 0, jsInlined: 0 };

  // 1. Inline CSS <link ... rel="stylesheet" ... href="..."> (attribute-order-independent)
  let html = transformOutsideScriptStyle(htmlInput, (chunk) =>
    chunk.replace(/<link\b([^>]*?)\/?>/gi, (full, attrStr) => {
      const attrs = parseAttrs(attrStr);
      const rel = (attrs.rel || '').toLowerCase().split(/\s+/);
      if (!rel.includes('stylesheet') || !attrs.href) return full;
      if (isExternalOrDataUrl(attrs.href)) return full;

      const resolved = resolveAssetPath(attrs.href, uniqueSearchDirs);
      if (!resolved) {
        missing.push({ type: 'css', ref: attrs.href });
        return allowMissing ? `<!-- missing: ${attrs.href} -->` : full;
      }
      const css = fs.readFileSync(resolved, 'utf8');
      stats.cssInlined++;
      return `<style>\n${escapeInlineStyle(css)}\n</style>`;
    })
  );

  // 2. Inline images <img ... src="..."> (attribute-order-independent)
  html = transformOutsideScriptStyle(html, (chunk) =>
    chunk.replace(/<img\b([^>]*?)\/?>/gi, (full, attrStr) => {
      const attrs = parseAttrs(attrStr);
      if (!attrs.src || isExternalOrDataUrl(attrs.src)) return full;

      const resolved = resolveAssetPath(attrs.src, uniqueSearchDirs);
      if (!resolved) {
        missing.push({ type: 'image', ref: attrs.src });
        return full;
      }
      const ext = path.extname(resolved).toLowerCase().replace('.', '');
      const mime = MIME_MAP[ext] || 'application/octet-stream';
      const b64 = fs.readFileSync(resolved).toString('base64');
      const dataUri = `data:${mime};base64,${b64}`;
      stats.imgInlined++;

      // Replace only the src attribute value cleanly
      return full.replace(
        /(\bsrc\s*=\s*)(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+)/i,
        (_, prefix) => `${prefix}"${dataUri}"`
      );
    })
  );

  // 3. Inline JS <script ... src="...">...</script> (attribute-order-independent)
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (full, attrStr) => {
    const attrs = parseAttrs(attrStr);
    if (!attrs.src || isExternalOrDataUrl(attrs.src)) return full;

    const resolved = resolveAssetPath(attrs.src, uniqueSearchDirs);
    if (!resolved) {
      missing.push({ type: 'js', ref: attrs.src });
      return allowMissing ? `<!-- missing: ${attrs.src} -->` : full;
    }
    const js = fs.readFileSync(resolved, 'utf8');
    stats.jsInlined++;
    return `<script>\n${escapeInlineScript(js)}\n</script>`;
  });

  return { html, missing, stats };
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
    allowMissing = false
  } = options;

  const rawContent = fs.readFileSync(contentPath, 'utf8');
  const parsed = parseMarkers(rawContent);
  let templateHtml = fs.readFileSync(templatePath, 'utf8');

  const keepKatex = !noKatex && (forceKatex || !autoKatex || hasMathContent(parsed.slides));
  if (!keepKatex) {
    templateHtml = stripKatexAssets(templateHtml);
  }

  const logoHtml = noLogo
    ? ''
    : '<img class="hvhq-logo" src="../runtime/vendor/logo-hvhq.png" alt="Logo Học viện Hải quân">';

  const composed = applyTemplate(templateHtml, {
    TITLE: escapeHtml(parsed.title),
    THEME_OVERRIDE: parsed.themeOverride,
    LOGO_HTML: logoHtml,
    SLIDES: parsed.slides
  });

  const searchDirs = [
    assetsDir ? path.resolve(assetsDir) : null,
    path.dirname(path.resolve(contentPath)),
    path.dirname(path.resolve(templatePath)),
    PROJECT_ROOT
  ].filter(Boolean);

  const result = inlineHtmlAssets(composed, {
    baseDir: path.dirname(path.resolve(templatePath)),
    searchDirs,
    allowMissing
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

  return { ...result, parsed, keepKatex };
}

/** Build an offline deck from a standalone HTML source file (--src mode) */
export function buildFromSrc(options) {
  const {
    srcPath,
    outPath,
    noKatex = false,
    autoKatex = false,
    assetsDir = null,
    allowMissing = false
  } = options;

  let html = fs.readFileSync(srcPath, 'utf8');
  if (noKatex || (autoKatex && !hasMathContent(html))) {
    html = stripKatexAssets(html);
  }

  const searchDirs = [
    path.dirname(path.resolve(srcPath)),
    assetsDir ? path.resolve(assetsDir) : null,
    PROJECT_ROOT
  ].filter(Boolean);

  const result = inlineHtmlAssets(html, {
    baseDir: path.dirname(path.resolve(srcPath)),
    searchDirs,
    allowMissing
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

  return result;
}

/**
 * Build a pre-inlined self-contained offline template (--template-out mode).
 * Embeds ALL CSS/JS/KaTeX/Logo while keeping {{TITLE}}, {{THEME_OVERRIDE}}, {{SLIDES}} intact.
 */
export function buildOfflineTemplate(options) {
  const {
    templatePath = DEFAULT_TEMPLATE,
    outPath,
    noLogo = false,
    allowMissing = false
  } = options;

  const templateHtml = fs.readFileSync(templatePath, 'utf8');
  const logoHtml = noLogo
    ? ''
    : '<img class="hvhq-logo" src="../runtime/vendor/logo-hvhq.png" alt="Logo Học viện Hải quân">';

  // Substitute ONLY {{LOGO_HTML}}, preserving {{TITLE}}, {{THEME_OVERRIDE}}, {{SLIDES}}
  const prepared = templateHtml.replace(/\{\{LOGO_HTML\}\}/g, () => logoHtml);

  const result = inlineHtmlAssets(prepared, {
    baseDir: path.dirname(path.resolve(templatePath)),
    searchDirs: [path.dirname(path.resolve(templatePath)), PROJECT_ROOT],
    allowMissing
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

/**
 * Load all registered widgets from runtime/js/core and runtime/js/widgets/dtso
 * and generate references/widget-catalog.md (strictly <= 300 lines).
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
    '# EduWidgets Catalog (v5 — Auto-Generated)',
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

  // Enforce <= 300 lines cleanly
  let markdown = lines.join('\n').trimEnd() + '\n';
  const lineCount = markdown.split('\n').length;
  if (lineCount > 300) {
    markdown = markdown.split('\n').slice(0, 298).join('\n') + '\n';
  }

  if (outPath) {
    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    fs.writeFileSync(outPath, markdown, 'utf8');
  }

  return { markdown, count: entries.length, lineCount: markdown.split('\n').length, loaded, loadErrors };
}

/** Simple CLI flag parser (zero deps) */
function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (
        ['no-logo', 'no-katex', 'auto-katex', 'force-katex', 'allow-missing', 'generate-catalog', 'help'].includes(key)
      ) {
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
  node scripts/build.mjs --content <file.txt|md> --out <out.html> [--no-logo] [--no-katex|--auto-katex|--force-katex] [--assets-dir <dir>] [--allow-missing]
  node scripts/build.mjs --src <slide.html> --out <out.html> [--no-katex|--auto-katex] [--assets-dir <dir>] [--allow-missing]
  node scripts/build.mjs --template-out <TEMPLATE-offline.html> [--no-logo] [--allow-missing]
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
        allowMissing: Boolean(args['allow-missing'])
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
        noKatex: Boolean(args['no-katex']),
        forceKatex: Boolean(args['force-katex']),
        autoKatex: args['force-katex'] ? false : true,
        assetsDir: args['assets-dir'] || null,
        allowMissing: Boolean(args['allow-missing'])
      });
      const sizeKB = (Buffer.byteLength(res.html, 'utf8') / 1024).toFixed(1);
      console.log(
        `Built deck: ${outPath} (${sizeKB} KB | KaTeX:${res.keepKatex ? 'on' : 'off'} | CSS:${res.stats.cssInlined} JS:${res.stats.jsInlined} IMG:${res.stats.imgInlined})`
      );
      return;
    }

    if (args.src) {
      if (!args.out) throw new Error('--out <out.html> is required with --src');
      const outPath = path.resolve(args.out);
      const res = buildFromSrc({
        srcPath: path.resolve(args.src),
        outPath,
        noKatex: Boolean(args['no-katex']),
        autoKatex: Boolean(args['auto-katex']),
        assetsDir: args['assets-dir'] || null,
        allowMissing: Boolean(args['allow-missing'])
      });
      const sizeKB = (Buffer.byteLength(res.html, 'utf8') / 1024).toFixed(1);
      console.log(
        `Built deck from src: ${outPath} (${sizeKB} KB | CSS:${res.stats.cssInlined} JS:${res.stats.jsInlined} IMG:${res.stats.imgInlined})`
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
