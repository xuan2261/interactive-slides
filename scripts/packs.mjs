#!/usr/bin/env node
/**
 * packs.mjs — Pack & profile manifest loader, widget/pack detector, sentinel stripper,
 * and @@META@@ parser for interactive-slides v5.3.0+.
 *
 * Reads runtime/packs.json dynamically with a safe inline fallback matching the
 * canonical core (2 widgets) + DTSo pack (17 widgets, 3 interactive exercises).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_PROJECT_ROOT = path.resolve(__dirname, '..');

/** Strict BCP-47 language tag pattern (e.g., vi, en, en-US, zh-Hans, pt-BR) */
export const BCP47_LANG_RE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/i;

/** Quote-aware opening HTML tag scanner (self-contained to avoid circular imports) */
const TAG_OPEN_RE = /<([a-zA-Z][a-zA-Z0-9-]*)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
const ATTR_PAIR_RE = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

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
      requireKtbc: false
    },
    hvhq: {
      id: 'hvhq',
      defaultLang: 'vi',
      logo: 'hvhq',
      requireKtbc: true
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

    return {
      ...fallback,
      ...parsed,
      packs: mergedPacks,
      profiles: {
        ...fallback.profiles,
        ...(parsed.profiles && typeof parsed.profiles === 'object' ? parsed.profiles : {})
      }
    };
  } catch {
    return cloneJson(DEFAULT_PACKS_CONFIG);
  }
}

/** Return Set of all canonical widget IDs across core and every declared pack (19 currently) */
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

/** Parse HTML opening tag attributes into lowercase key -> value map */
function parseAttrsLocal(attrString) {
  const attrs = {};
  const cleaned = String(attrString || '').replace(/\/\s*$/, '');
  ATTR_PAIR_RE.lastIndex = 0;
  let m;
  while ((m = ATTR_PAIR_RE.exec(cleaned)) !== null) {
    const name = m[1].toLowerCase();
    const val = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : (m[4] !== undefined ? m[4] : ''));
    attrs[name] = val;
  }
  return attrs;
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

  // Strip comments, <script>, and <style> bodies so commented-out or JS strings never false-trigger
  const cleaned = String(slidesHtml)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<style\b(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/style\s*>/gi, '');

  TAG_OPEN_RE.lastIndex = 0;
  let m;
  while ((m = TAG_OPEN_RE.exec(cleaned)) !== null) {
    const tag = m[1].toLowerCase();
    const attrs = parseAttrsLocal(m[2]);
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
  const combined = `${String(title || '')}\n${String(slidesHtml || '')}`.normalize('NFC');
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
