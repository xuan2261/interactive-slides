#!/usr/bin/env node
/**
 * packs.mjs — Pack & profile manifest loader, widget/pack detector, sentinel stripper,
 * and @@META@@ parser for interactive-slides v5.3.0+.
 *
 * Reads runtime/packs.json dynamically with a safe inline fallback matching the
 * canonical core (2 widgets) + universal pack (4 widgets, 2 interactive exercises) + DTSo pack (17 widgets, 3 interactive exercises).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_PROJECT_ROOT = path.resolve(__dirname, '..');

/** Strict BCP-47 language tag pattern (e.g., vi, en, en-US, zh-Hans, pt-BR) */
export const BCP47_LANG_RE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/i;

/** Safe fallback manifest when runtime/packs.json is absent or unreadable */
export const DEFAULT_PACKS_CONFIG = Object.freeze({
  schemaVersion: '1.0',
  packs: {
    core: {
      id: 'core',
      required: true,
      widgets: ['quiz', 'random-picker'],
      exerciseWidgets: [],
      legacySelectors: [
        '.quiz[data-question]',
        '.quiz[data-options]',
        '.random-picker',
        '.random-picker-widget'
      ],
      files: [
        'runtime/js/core/registry.js',
        'runtime/js/core/toolbar.js',
        'runtime/js/core/quiz-engine.js',
        'runtime/js/core/random-picker.js'
      ],
      css: ['runtime/css/components-core.css']
    },
    universal: {
      id: 'universal',
      required: false,
      widgets: [
        'match-order',
        'diagram-hotspot',
        'branching-scenario',
        'parametric-plot'
      ],
      exerciseWidgets: [
        'match-order',
        'branching-scenario'
      ],
      legacySelectors: [],
      files: [
        'runtime/js/widgets/universal/math-expr.js',
        'runtime/js/widgets/universal/match-order.js',
        'runtime/js/widgets/universal/diagram-hotspot.js',
        'runtime/js/widgets/universal/branching-scenario.js',
        'runtime/js/widgets/universal/parametric-plot.js'
      ],
      css: ['runtime/css/components-universal.css'],
      verifier: 'scripts/verifiers/universal.mjs'
    },
    dtso: {
      id: 'dtso',
      required: false,
      widgets: [
        'gate-simulator',
        'truth-table',
        'timing-diagram',
        'circuit-builder',
        'combined-circuit',
        'kmap',
        'number-converter',
        'code-converter',
        'boolean-demo',
        'boolean-steps',
        'ic-pinout',
        'gate-conversion',
        'conversion-exercise',
        'tt-exercise',
        'td-exercise',
        'ff-simulator',
        'counter-simulator'
      ],
      exerciseWidgets: [
        'conversion-exercise',
        'tt-exercise',
        'td-exercise'
      ],
      legacySelectors: [
        '.gate-container[data-gate]',
        '.gate-sim',
        '.truth-table-container[data-gate]',
        '.truth-table-widget',
        '.timing-diagram',
        '.timing-diagram-widget',
        '.circuit-builder',
        '.combined-circuit',
        '.circuit-demo',
        '.karnaugh-map',
        '.number-converter',
        '.code-converter',
        '.boolean-demo',
        '.boolean-steps',
        '.ic-pinout',
        '.gate-conversion',
        '.conversion-exercise',
        '.tt-exercise',
        '.td-exercise',
        '.truth-table-exercise',
        '.timing-diagram-exercise',
        '.ff-simulator',
        '.counter-simulator'
      ],
      files: [
        'runtime/js/widgets/dtso/logic-core.js',
        'runtime/js/widgets/dtso/quine-mccluskey.js',
        'runtime/js/widgets/dtso/gate-simulator.js',
        'runtime/js/widgets/dtso/timing-diagram.js',
        'runtime/js/widgets/dtso/circuit-builder.js',
        'runtime/js/widgets/dtso/combined-circuit.js',
        'runtime/js/widgets/dtso/karnaugh-map.js',
        'runtime/js/widgets/dtso/number-converter.js',
        'runtime/js/widgets/dtso/code-converter.js',
        'runtime/js/widgets/dtso/boolean-algebra.js',
        'runtime/js/widgets/dtso/ic-pinout.js',
        'runtime/js/widgets/dtso/gate-conversion.js',
        'runtime/js/widgets/dtso/conversion-exercise.js',
        'runtime/js/widgets/dtso/gate-exercise.js',
        'runtime/js/widgets/dtso/ff-simulator.js',
        'runtime/js/widgets/dtso/counter-simulator.js'
      ],
      css: ['runtime/css/components-dtso.css'],
      verifier: 'scripts/verifiers/dtso.mjs'
    }
  },
  profiles: {
    general: {
      id: 'general',
      defaultLang: 'vi',
      logo: 'none',
      requireKtbc: false,
      minQuizzes: 2
    },
    hvhq: {
      id: 'hvhq',
      defaultLang: 'vi',
      logo: 'hvhq',
      requireKtbc: true,
      minQuizzes: 3
    }
  }
});

/** Check whether a string is a valid BCP-47 language tag */
export function isValidBcp47Lang(lang) {
  return typeof lang === 'string' && BCP47_LANG_RE.test(lang.trim());
}

/** Deep-clone a JSON-safe object */
function cloneJson(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Load runtime/packs.json from projectRoot, falling back safely to DEFAULT_PACKS_CONFIG
 * if runtime/packs.json does not exist yet or cannot be read.
 */
export function loadPacksConfig(projectRoot = DEFAULT_PROJECT_ROOT) {
  const root = projectRoot ? path.resolve(projectRoot) : DEFAULT_PROJECT_ROOT;
  const packsJsonPath = path.join(root, 'runtime', 'packs.json');

  if (!fs.existsSync(packsJsonPath)) {
    return cloneJson(DEFAULT_PACKS_CONFIG);
  }

  try {
    const raw = fs.readFileSync(packsJsonPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.packs || typeof parsed.packs !== 'object') {
      return cloneJson(DEFAULT_PACKS_CONFIG);
    }

    const fallback = cloneJson(DEFAULT_PACKS_CONFIG);
    const mergedPacks = {};
    for (const [packId, def] of Object.entries(parsed.packs)) {
      if (!def || typeof def !== 'object') continue;
      const fb = fallback.packs[packId] || {};
      const mergedLegacySelectors = Array.from(
        new Set([
          ...(Array.isArray(def.legacySelectors) ? def.legacySelectors : []),
          ...(Array.isArray(fb.legacySelectors) ? fb.legacySelectors : [])
        ])
      );
      mergedPacks[packId] = {
        ...fb,
        ...def,
        id: def.id || packId,
        widgets: Array.isArray(def.widgets) ? def.widgets : (fb.widgets || []),
        exerciseWidgets: Array.isArray(def.exerciseWidgets) ? def.exerciseWidgets : (fb.exerciseWidgets || []),
        legacySelectors: mergedLegacySelectors,
        files: Array.isArray(def.files) ? def.files : (fb.files || []),
        css: Array.isArray(def.css) ? def.css : (fb.css || [])
      };
    }

    // Ensure core pack exists even if packs.json omitted it
    if (!mergedPacks.core) {
      mergedPacks.core = fallback.packs.core;
    }

    const mergedProfiles = { ...fallback.profiles };
    if (parsed.profiles && typeof parsed.profiles === 'object') {
      for (const [profId, def] of Object.entries(parsed.profiles)) {
        if (!def || typeof def !== 'object') continue;
        mergedProfiles[profId] = {
          ...(fallback.profiles[profId] || {}),
          ...def,
          id: def.id || profId
        };
      }
    }

    return {
      ...fallback,
      ...parsed,
      packs: mergedPacks,
      profiles: mergedProfiles
    };
  } catch {
    return cloneJson(DEFAULT_PACKS_CONFIG);
  }
}

/** Return profile configuration object for profileId (or null if unknown) */
export function getProfileConfig(profileId, projectRoot = DEFAULT_PROJECT_ROOT) {
  const cfg = loadPacksConfig(projectRoot);
  const profiles = cfg.profiles || {};
  const rawKey = String(profileId || '').trim();
  if (rawKey && Object.prototype.hasOwnProperty.call(profiles, rawKey)) {
    return profiles[rawKey];
  }
  const lowerKey = rawKey.toLowerCase();
  if (lowerKey && Object.prototype.hasOwnProperty.call(profiles, lowerKey)) {
    return profiles[lowerKey];
  }
  return null;
}

/** Return Set of all canonical widget IDs across core and every declared pack (23 currently) */
export function getCanonicalWidgets(projectRoot = DEFAULT_PROJECT_ROOT) {
  const cfg = loadPacksConfig(projectRoot);
  const widgets = new Set();
  for (const pack of Object.values(cfg.packs || {})) {
    if (!pack || !Array.isArray(pack.widgets)) continue;
    for (const w of pack.widgets) {
      const id = String(w || '').trim();
      if (id) widgets.add(id);
    }
  }
  return widgets;
}

/** Return Set of all interactive exercise widget IDs across all packs */
export function getExerciseWidgets(projectRoot = DEFAULT_PROJECT_ROOT) {
  const cfg = loadPacksConfig(projectRoot);
  const exercises = new Set();
  for (const pack of Object.values(cfg.packs || {})) {
    if (!pack || !Array.isArray(pack.exerciseWidgets)) continue;
    for (const w of pack.exerciseWidgets) {
      const id = String(w || '').trim();
      if (id) exercises.add(id);
    }
  }
  return exercises;
}

/**
 * Compile a simple CSS selector string (or comma-separated selector list, or bare class name)
 * into matchable compound descriptors: { tag, classes, attrs, bareClass }.
 */
function compileLegacySelectors(selectorList) {
  const compiled = [];
  for (const rawEntry of selectorList || []) {
    const parts = String(rawEntry || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    for (const part of parts) {
      // Take the last segment if descendant/child combinator is ever used
      const seg = part.split(/\s+|>|\+|~/).filter(Boolean).pop() || '';
      if (!seg) continue;

      // Bare class name without leading '.' or '[' (e.g. "karnaugh-map", "gate-sim")
      if (!seg.includes('.') && !seg.includes('[') && !seg.includes('#')) {
        compiled.push({
          tag: null,
          classes: [],
          attrs: [],
          bareToken: seg.toLowerCase()
        });
        continue;
      }

      let rest = seg;
      let tag = null;
      const tagMatch = rest.match(/^([a-zA-Z][a-zA-Z0-9-]*)/);
      if (tagMatch) {
        tag = tagMatch[1].toLowerCase();
        rest = rest.slice(tagMatch[0].length);
      }

      const classes = [];
      for (const cm of rest.matchAll(/\.([a-zA-Z_-][a-zA-Z0-9_-]*)/g)) {
        classes.push(cm[1]);
      }

      const attrs = [];
      for (const am of rest.matchAll(/\[\s*([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\]]+)))?\s*\]/g)) {
        const name = am[1].toLowerCase();
        const hasVal = am[2] !== undefined || am[3] !== undefined || am[4] !== undefined;
        const val = am[2] !== undefined ? am[2] : (am[3] !== undefined ? am[3] : (am[4] !== undefined ? am[4].trim() : null));
        attrs.push({ name, hasVal, val });
      }

      if (tag || classes.length > 0 || attrs.length > 0) {
        compiled.push({ tag, classes, attrs, bareToken: null });
      }
    }
  }
  return compiled;
}

/** Check whether a parsed HTML element matches a compiled legacy selector descriptor */
function matchesSelectorDescriptor(tag, classesSet, attrs, desc) {
  if (desc.bareToken) {
    return classesSet.has(desc.bareToken) || tag === desc.bareToken;
  }
  if (desc.tag && tag !== desc.tag) return false;
  for (const cls of desc.classes) {
    if (!classesSet.has(cls)) return false;
  }
  for (const a of desc.attrs) {
    if (!Object.prototype.hasOwnProperty.call(attrs, a.name)) return false;
    if (a.hasVal && attrs[a.name] !== a.val) return false;
  }
  return true;
}

/**
 * Strip HTML5 comments in O(N) time, handling abrupt comments (<!-->, <!--->),
 * normal/bang comments (<!--...--!?>), and unclosed comments (<!--...EOF).
 */
export function stripHtmlComments(html) {
  const s = String(html || '');
  if (!s.includes('<!--')) return s;
  let out = '';
  let i = 0;
  while (i < s.length) {
    const start = s.indexOf('<!--', i);
    if (start === -1) {
      out += s.slice(i);
      break;
    }
    out += s.slice(i, start);
    const after = start + 4;
    if (s.startsWith('>', after)) {
      i = after + 1;
    } else if (s.startsWith('->', after)) {
      i = after + 2;
    } else {
      const closeNormal = s.indexOf('-->', after);
      const closeBang = s.indexOf('--!>', after);
      let closeEnd = -1;
      if (closeNormal !== -1 && (closeBang === -1 || closeNormal <= closeBang)) {
        closeEnd = closeNormal + 3;
      } else if (closeBang !== -1) {
        closeEnd = closeBang + 4;
      }
      if (closeEnd === -1) {
        i = s.length;
        break;
      }
      i = closeEnd;
    }
  }
  return out;
}

/** Find the end index of an HTML5 comment starting at `start` (which points to `<!--`) */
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

/**
 * Strip HTML5 comments AND <script>...</script> AND <style>...</style> blocks
 * in true document order (O(N), quote-aware for opening tag attributes).
 */
function stripCommentsScriptsStyles(html) {
  const s = String(html || '');
  if (!s) return '';
  if (!/<(?:script|style)\b/i.test(s) && !s.includes('<!--')) return s;

  const len = s.length;
  let out = '';
  let i = 0;

  while (i < len) {
    const lt = s.indexOf('<', i);
    if (lt === -1) {
      out += s.slice(i);
      break;
    }
    out += s.slice(i, lt);

    if (s.startsWith('<!--', lt)) {
      i = findHtml5CommentEnd(s, lt);
      continue;
    }

    if (lt + 1 < len && (s[lt + 1] === '!' || s[lt + 1] === '?')) {
      const gt = s.indexOf('>', lt + 2);
      const end = gt === -1 ? len : gt + 1;
      out += s.slice(lt, end);
      i = end;
      continue;
    }

    if (lt + 1 < len && s[lt + 1] === '/') {
      if (lt + 2 < len && /[A-Za-z]/.test(s[lt + 2])) {
        const gt = s.indexOf('>', lt + 2);
        const end = gt === -1 ? len : gt + 1;
        out += s.slice(lt, end);
        i = end;
      } else {
        out += '</';
        i = lt + 2;
      }
      continue;
    }

    if (lt + 1 < len && /[A-Za-z]/.test(s[lt + 1])) {
      let p = lt + 1;
      while (p < len && !/[\s/>]/.test(s[p])) p++;
      const tagLower = s.slice(lt + 1, p).toLowerCase();

      // Parse opening tag attributes using HTML5 attribute state machine
      const attrs = {};
      while (p < len) {
        while (p < len && (s[p] === '/' || /\s/.test(s[p]))) p++;
        if (p >= len) break;
        if (s[p] === '>') {
          p++;
          break;
        }
        const nameStart = p;
        while (p < len && (p === nameStart ? !/[\s/>]/.test(s[p]) : !/[\s=/>]/.test(s[p]))) p++;
        const attrName = s.slice(nameStart, p).toLowerCase();
        while (p < len && /\s/.test(s[p])) p++;
        let attrVal = '';
        if (p < len && s[p] === '=') {
          p++;
          while (p < len && /\s/.test(s[p])) p++;
          if (p < len && (s[p] === '"' || s[p] === "'")) {
            const q = s[p++];
            const valStart = p;
            const qEnd = s.indexOf(q, p);
            if (qEnd === -1) {
              attrVal = s.slice(valStart);
              p = len;
            } else {
              attrVal = s.slice(valStart, qEnd);
              p = qEnd + 1;
            }
          } else {
            const valStart = p;
            while (p < len && !/[\s>]/.test(s[p])) p++;
            attrVal = s.slice(valStart, p);
          }
        }
        if (attrName && !Object.prototype.hasOwnProperty.call(attrs, attrName)) {
          attrs[attrName] = attrVal;
        }
      }

      if (tagLower === 'script' || tagLower === 'style') {
        const closeRe = tagLower === 'script' ? /<\/script\s*>/gi : /<\/style\s*>/gi;
        closeRe.lastIndex = p;
        const cm = closeRe.exec(s);
        i = cm ? cm.index + cm[0].length : len;
      } else {
        out += s.slice(lt, p);
        i = p;
      }
      continue;
    }

    out += '<';
    i = lt + 1;
  }

  return out;
}

/** O(N) HTML5 opening-tag scanner (skips HTML5 comments, <script>, and <style> bodies) */
function scanOpenTagsLocal(html) {
  const s = String(html || '');
  const len = s.length;
  const result = [];
  let i = 0;

  while (i < len) {
    const lt = s.indexOf('<', i);
    if (lt === -1) break;

    if (s.startsWith('<!--', lt)) {
      i = findHtml5CommentEnd(s, lt);
      continue;
    }
    if (lt + 1 < len && (s[lt + 1] === '!' || s[lt + 1] === '?')) {
      const gt = s.indexOf('>', lt + 2);
      i = gt === -1 ? len : gt + 1;
      continue;
    }
    if (lt + 1 < len && s[lt + 1] === '/') {
      if (lt + 2 < len && /[A-Za-z]/.test(s[lt + 2])) {
        const gt = s.indexOf('>', lt + 2);
        i = gt === -1 ? len : gt + 1;
      } else {
        i = lt + 2;
      }
      continue;
    }
    if (lt + 1 < len && /[A-Za-z]/.test(s[lt + 1])) {
      let p = lt + 1;
      while (p < len && !/[\s/>]/.test(s[p])) p++;
      const tag = s.slice(lt + 1, p).toLowerCase();
      const attrs = {};
      while (p < len) {
        while (p < len && (s[p] === '/' || /\s/.test(s[p]))) p++;
        if (p >= len) break;
        if (s[p] === '>') {
          p++;
          break;
        }
        const nameStart = p;
        while (p < len && (p === nameStart ? !/[\s/>]/.test(s[p]) : !/[\s=/>]/.test(s[p]))) p++;
        const attrName = s.slice(nameStart, p).toLowerCase();
        while (p < len && /\s/.test(s[p])) p++;
        let attrVal = '';
        if (p < len && s[p] === '=') {
          p++;
          while (p < len && /\s/.test(s[p])) p++;
          if (p < len && (s[p] === '"' || s[p] === "'")) {
            const q = s[p++];
            const valStart = p;
            const qEnd = s.indexOf(q, p);
            if (qEnd === -1) {
              attrVal = s.slice(valStart);
              p = len;
            } else {
              attrVal = s.slice(valStart, qEnd);
              p = qEnd + 1;
            }
          } else {
            const valStart = p;
            while (p < len && !/[\s>]/.test(s[p])) p++;
            attrVal = s.slice(valStart, p);
          }
        }
        if (attrName && !Object.prototype.hasOwnProperty.call(attrs, attrName)) {
          attrs[attrName] = attrVal;
        }
      }
      result.push({ tag, attrs });
      if (tag === 'script' || tag === 'style') {
        const closeRe = tag === 'script' ? /<\/script\s*>/gi : /<\/style\s*>/gi;
        closeRe.lastIndex = p;
        const cm = closeRe.exec(s);
        i = cm ? cm.index + cm[0].length : len;
      } else {
        i = p;
      }
      continue;
    }
    i = lt + 1;
  }

  return result;
}

/**
 * Detect which optional subject packs are used in slide HTML by inspecting BOTH
 * canonical `data-widget="<id>"` attributes AND each pack's `legacySelectors`.
 * Excludes the always-loaded `core` pack.
 * Returns Set<string> of pack IDs (e.g. Set { 'dtso' } or empty Set {}).
 */
export function detectUsedPacks(slidesHtml, projectRoot = DEFAULT_PROJECT_ROOT) {
  const cfg = loadPacksConfig(projectRoot);
  const used = new Set();
  if (!slidesHtml) return used;

  // Prepare matchers for every non-core pack
  const packMatchers = [];
  for (const [packId, pack] of Object.entries(cfg.packs || {})) {
    if (packId === 'core' || pack.required === true || pack.always === true) continue;
    packMatchers.push({
      id: packId,
      widgets: new Set((pack.widgets || []).map((w) => String(w || '').trim()).filter(Boolean)),
      selectors: compileLegacySelectors(pack.legacySelectors || [])
    });
  }
  if (packMatchers.length === 0) return used;

  // Strip HTML5 comments, <script>, and <style> bodies so commented-out or JS strings never false-trigger
  const cleaned = stripHtmlComments(stripCommentsScriptsStyles(slidesHtml));

  for (const { tag, attrs } of scanOpenTagsLocal(cleaned)) {
    const widgetId = (attrs['data-widget'] || '').trim();
    const classList = (attrs.class || '').split(/\s+/).filter(Boolean);
    const classesSet = new Set(classList);

    for (const pm of packMatchers) {
      if (used.has(pm.id)) continue;

      if (widgetId && pm.widgets.has(widgetId)) {
        used.add(pm.id);
        continue;
      }

      for (const desc of pm.selectors) {
        if (matchesSelectorDescriptor(tag, classesSet, attrs, desc)) {
          used.add(pm.id);
          break;
        }
      }
    }

    if (used.size === packMatchers.length) break;
  }

  return used;
}

/**
 * Detect whether the deck title or slides reference Học viện Hải quân (HVHQ) context.
 * Returns true if text mentions "Học viện Hải quân", "HVHQ", "hvhq-logo", or "CĐR1".
 */
export function detectHvhqContext(title, slidesHtml) {
  const cleanedSlides = stripCommentsScriptsStyles(slidesHtml);
  const combined = `${String(title || '')}\n${cleanedSlides}`.normalize('NFC');
  if (!combined.trim()) return false;
  return (
    /học\s+viện\s+hải\s+quân/i.test(combined) ||
    /\bhvhq\b/i.test(combined) ||
    /hvhq-logo/i.test(combined) ||
    /(?:^|[^A-Za-z0-9_])cđr\s*1(?![0-9])/i.test(combined)
  );
}

/** Escape regex special characters */
function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Remove ALL occurrences of `<!-- KIND:NAME:START -->...<!-- KIND:NAME:END -->` (case-sensitive).
 * Cleans surrounding line whitespace neatly when sentinel blocks sit on their own lines.
 */
export function stripSentinelBlock(html, kind, name) {
  const input = String(html || '');
  if (!kind || !name) return input;

  const k = escapeRegExp(kind);
  const n = escapeRegExp(name);
  const blockCore = `<!--\\s*${k}:${n}:START\\s*-->[\\s\\S]*?<!--\\s*${k}:${n}:END\\s*-->`;

  // 1. Sentinel block starting at beginning of document on its own line(s)
  const startOfDocRe = new RegExp(`^[ \\t]*${blockCore}[ \\t]*(?:\\r?\\n)?`, 'g');
  // 2. Sentinel block occupying one or more full lines after a newline (preserving the preceding newline)
  const ownLinesRe = new RegExp(`\\r?\\n[ \\t]*${blockCore}[ \\t]*(?=\\r?\\n|$)`, 'g');
  // 3. Inline sentinel block embedded within a line alongside other content
  const inlineRe = new RegExp(blockCore, 'g');

  return input
    .replace(startOfDocRe, '')
    .replace(ownLinesRe, '')
    .replace(inlineRe, '');
}

/**
 * Safely parse an optional @@META@@ JSON block into a plain object.
 * Returns `{}` if empty/absent. Throws a clear Error if JSON is malformed or not a JSON object.
 */
export function parseMetaBlock(rawJsonStr) {
  if (rawJsonStr === undefined || rawJsonStr === null) return {};
  let text = String(rawJsonStr).replace(/^\uFEFF/, '').trim();
  if (!text) return {};

  // Allow optional fenced ```json ... ``` inside @@META@@
  if (text.startsWith('```') && text.endsWith('```')) {
    const firstNl = text.indexOf('\n');
    const lastFence = text.lastIndexOf('```');
    if (firstNl !== -1 && lastFence > firstNl) {
      text = text.slice(firstNl + 1, lastFence).trim();
    }
  }
  if (!text) return {};

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new Error(`Invalid JSON in @@META@@ block: ${err.message}`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(
      'Invalid @@META@@ block: expected a JSON object (e.g. {"lang":"en","profile":"general","packs":["auto"],"logo":"none"}).'
    );
  }

  return parsed;
}

/**
 * Resolve which optional subject packs should be included given `--pack` option,
 * optional `@@META@@` `packs`, auto-detected `usedPacks`, and optional `availablePackIds`.
 * Supports `'auto'`, `'all'`, `'none'`, single pack IDs (`'dtso'`, `'universal'`),
 * or comma-separated lists (e.g. `'dtso,universal'`). Throws a clear Error on unknown pack names.
 * @returns {Set<string>}
 */
export function resolveIncludedPacks(packOption, metaPacks, usedPacks, availablePackIds) {
  let availableSet;
  if (availablePackIds !== undefined && availablePackIds !== null) {
    availableSet = new Set(
      Array.from(availablePackIds)
        .map((id) => String(id || '').toLowerCase().trim())
        .filter((id) => id && id !== 'core')
    );
  } else {
    const cfg = loadPacksConfig(DEFAULT_PROJECT_ROOT);
    availableSet = new Set();
    for (const srcPacks of [DEFAULT_PACKS_CONFIG.packs, cfg.packs]) {
      for (const [packId, pack] of Object.entries(srcPacks || {})) {
        if (!pack || packId === 'core' || pack.required === true || pack.always === true) continue;
        availableSet.add(String(pack.id || packId).toLowerCase().trim());
      }
    }
  }

  const usedSet = new Set();
  if (usedPacks) {
    for (const p of usedPacks) {
      const norm = String(p || '').toLowerCase().trim();
      if (norm && availableSet.has(norm)) usedSet.add(norm);
    }
  }

  const rawOption =
    packOption === undefined || packOption === null || String(packOption).trim() === ''
      ? 'auto'
      : String(packOption);
  const tokens = rawOption
    .split(',')
    .map((s) => s.toLowerCase().trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    throw new Error(
      `Invalid --pack value "${packOption}": expected auto, all, none, or pack IDs (${Array.from(availableSet).join(', ')}).`
    );
  }

  if (tokens.length === 1 && tokens[0] === 'all') {
    return new Set(availableSet);
  }
  if (tokens.length === 1 && tokens[0] === 'none') {
    return new Set();
  }

  if (tokens.length === 1 && tokens[0] === 'auto') {
    if (metaPacks !== undefined && metaPacks !== null) {
      const metaList = (Array.isArray(metaPacks) ? metaPacks : String(metaPacks).split(','))
        .map((p) => String(p || '').toLowerCase().trim())
        .filter(Boolean);
      if (metaList.length === 0) {
        return new Set();
      }
      const out = new Set();
      for (const item of metaList) {
        if (item === 'all') {
          for (const id of availableSet) out.add(id);
        } else if (item === 'none') {
          return new Set();
        } else if (item === 'auto') {
          for (const id of usedSet) out.add(id);
        } else if (item === 'katex') {
          continue;
        } else if (availableSet.has(item)) {
          out.add(item);
        } else {
          throw new Error(
            `Unknown pack "${item}" in @@META@@ packs (available: ${Array.from(availableSet).join(', ')}; or auto, all, none).`
          );
        }
      }
      return out;
    }
    return new Set(usedSet);
  }

  const result = new Set();
  for (const tok of tokens) {
    if (tok === 'all') {
      for (const id of availableSet) result.add(id);
    } else if (tok === 'auto') {
      for (const id of usedSet) result.add(id);
    } else if (availableSet.has(tok)) {
      result.add(tok);
    } else {
      throw new Error(
        `Unknown pack "${tok}" in --pack "${packOption}" (available: ${Array.from(availableSet).join(', ')}; or auto, all, none).`
      );
    }
  }
  return result;
}

