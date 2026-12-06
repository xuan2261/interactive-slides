#!/usr/bin/env node
/**
 * verifiers/universal.mjs — Universal multi-subject widget & formula verifier pack
 * for interactive-slides v6.0.0+.
 *
 * Uses runtime/js/widgets/universal/math-expr.js (EduMathExpr) to verify:
 *   1. Cloze quizzes (`type: "cloze"`): placeholder `{{...}}` count vs blanks/answers,
 *      non-empty accepted answers, and numeric tolerance sanity.
 *   2. Formula-verified quizzes (`verify.kind === "formula"`): safe expression parsing
 *      and numeric agreement within tolerance (supports comma decimals like "9,81").
 *   3. `match-order`: valid mode (`match` / `order`), bounded item/pair counts (2..12),
 *      and non-empty items/pairs.
 *   4. `diagram-hotspot`: `hotspots` array (>= 1), `[0, 100]` percentage bounds,
 *      non-empty labels, non-empty `detail` when `mode !== 'quiz'`, unique optional `id`s.
 *   5. `branching-scenario`: `start` in `nodes`, `>= 2` nodes, non-empty `text`,
 *      valid `choices[].label` & `choices[].next`, and BFS-reachable terminal/outcome node.
 *   6. `parametric-plot`: valid `xRange`/`yRange`, safe `params`, `>= 1` curves parsing and
 *      yielding `>= 2` finite values across 21 samples, plus valid optional `markers` & `readout`.
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { decodeHtmlEntities, scanHtmlTags } from '../validate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const MATH_EXPR_PATH = path.join(PROJECT_ROOT, 'runtime', 'js', 'widgets', 'universal', 'math-expr.js');

export const UNIVERSAL_WIDGETS = new Set([
  'match-order',
  'diagram-hotspot',
  'branching-scenario',
  'parametric-plot'
]);

const WIDGET_LABEL_NAMES = {
  'match-order': 'MatchOrder',
  'diagram-hotspot': 'DiagramHotspot',
  'branching-scenario': 'BranchingScenario',
  'parametric-plot': 'ParametricPlot'
};

let _mathExprCache = null;

/**
 * Lazily load EduMathExpr ({ parse, evaluate, isSafeIdent, ALLOWED_FUNCTIONS })
 * from runtime/js/widgets/universal/math-expr.js via createRequire (cached),
 * with clean ESM/VM fallback when the repo uses `"type": "module"`.
 */
export function loadMathExprEngine() {
  if (_mathExprCache) return _mathExprCache;
  if (!fs.existsSync(MATH_EXPR_PATH)) return null;

  try {
    const req = createRequire(import.meta.url);
    const loaded = req(MATH_EXPR_PATH);
    if (loaded && typeof loaded.parse === 'function' && typeof loaded.evaluate === 'function') {
      _mathExprCache = loaded;
      return _mathExprCache;
    }
  } catch {
    // Fall through when package.json sets "type": "module" (Node <22.12 ERR_REQUIRE_ESM)
  }

  if (globalThis.EduMathExpr && typeof globalThis.EduMathExpr.parse === 'function') {
    _mathExprCache = globalThis.EduMathExpr;
    return _mathExprCache;
  }

  try {
    const code = fs.readFileSync(MATH_EXPR_PATH, 'utf8');
    const mod = { exports: {} };
    const sharedRoot = { EduWidgets: {} };
    const sandbox = {
      module: mod,
      exports: mod.exports,
      window: sharedRoot,
      globalThis: sharedRoot,
      Math,
      Number,
      String,
      Boolean,
      Array,
      Object,
      RegExp
    };
    vm.runInNewContext(code, sandbox, { filename: 'math-expr.js' });
    const engine =
      (mod.exports && typeof mod.exports.parse === 'function' ? mod.exports : null) ||
      sharedRoot.EduMathExpr ||
      sharedRoot.EduWidgets.MathExpr ||
      null;
    if (engine && typeof engine.parse === 'function' && typeof engine.evaluate === 'function') {
      _mathExprCache = engine;
      return _mathExprCache;
    }
  } catch (err) {
    console.warn(`[verifiers/universal] WARN: could not load math-expr.js (${err.message})`);
  }

  return null;
}

/** Check if value is a non-empty string or finite primitive value */
function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

/** Check whether a value is a non-null plain JSON object */
function isPlainObject(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

/**
 * Parse a strict finite numeric value from a number or numeric string
 * (supporting single comma decimals like "9,81" and Unicode minus "−").
 * Returns NaN for non-numeric or empty values.
 */
export function parseStrictNumeric(val) {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : NaN;
  }
  if (typeof val === 'string') {
    let s = val.trim().replace(/\u2212/g, '-');
    if (!s) return NaN;
    if (!s.includes('.') && s.indexOf(',') !== -1 && s.indexOf(',') === s.lastIndexOf(',')) {
      s = s.replace(',', '.');
    }
    if (!/^[-+]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(s)) {
      return NaN;
    }
    const num = Number(s);
    return Number.isFinite(num) ? num : NaN;
  }
  return NaN;
}

/**
 * Extract a single standalone numeric target from an MCQ option string
 * (supports HTML tags, KaTeX delimiters, unit tokens like "9,81 m/s^2" or "19.62 N",
 * and comma decimals). Returns NaN if 0 or >= 2 distinct numbers appear.
 */
export function extractMcqNumericTarget(rawOption) {
  if (typeof rawOption === 'number') {
    return Number.isFinite(rawOption) ? rawOption : NaN;
  }
  if (typeof rawOption !== 'string') return NaN;

  let text = rawOption;
  // Strip unit/variable exponents & subscripts attached to letters (e.g. m/s<sup>2</sup>, m/s^2, v<sub>0</sub>)
  text = text.replace(
    /([A-Za-z\u00C0-\u024F\u1E00-\u1EFF°])\s*(?:<sup>\s*[-+\u2212]?\d+\s*<\/sup>|\^\s*\{?\s*[-+\u2212]?\d+\s*\}?)/gi,
    '$1'
  );
  text = text.replace(
    /([A-Za-z\u00C0-\u024F\u1E00-\u1EFF])\s*(?:<sub>\s*[A-Za-z0-9]+\s*<\/sub>|_\s*\{?\s*[A-Za-z0-9]+\s*\}?)/gi,
    '$1'
  );
  text = decodeHtmlEntities(text.replace(/<[^>]+>/g, ' '));
  text = text
    .replace(/\\text\s*\{([^{}]*)\}/g, '$1')
    .replace(/\\(\(|\)|\[|\])|\$\$?/g, ' ')
    .replace(/[\u00B2\u00B3\u00B9\u2070-\u2079\u207B\u207A]/g, '')
    .replace(/\u2212/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return NaN;

  const direct = parseStrictNumeric(text);
  if (Number.isFinite(direct)) return direct;

  const tokens = text.match(
    /(?<![A-Za-z0-9_.])[-+]?(?:\d+(?:[.,]\d+)?|\.\d+)(?:[eE][-+]?\d+)?(?![0-9_.,])/g
  );
  if (!tokens || tokens.length !== 1) return NaN;

  return parseStrictNumeric(tokens[0]);
}

/**
 * Extract `{{...}}` placeholder count and normalized blank definitions for a `cloze` quiz.
 * Supports `blanks` or `answers` arrays whose items can be:
 *   - objects `{ answers|accepted|answer|correct|value, tolerance? }`
 *   - arrays of accepted answers
 *   - primitive strings/numbers
 */
export function inspectClozeQuizConfig(cfg) {
  const qStr = typeof cfg.question === 'string' ? cfg.question : '';
  const tStr = typeof cfg.template === 'string' ? cfg.template : '';
  const hasQuestionTypeErr = cfg.question !== undefined && typeof cfg.question !== 'string';
  const hasTemplateTypeErr = cfg.template !== undefined && typeof cfg.template !== 'string';

  const placeholderSource = /\{\{[^{}]*\}\}/.test(tStr)
    ? tStr
    : (/\{\{[^{}]*\}\}/.test(qStr) ? qStr : (tStr || qStr));
  const placeholders = Array.from(placeholderSource.matchAll(/\{\{([^{}]*)\}\}/g));

  const hasRawBlanks = cfg.blanks !== undefined || cfg.answers !== undefined;
  const rawBlanks = cfg.blanks !== undefined ? cfg.blanks : cfg.answers;
  const blanksIsArray = Array.isArray(rawBlanks);

  const blanks = blanksIsArray
    ? rawBlanks.map((entry, index) => {
        let rawAccepted = [];
        let tolerance;
        if (isPlainObject(entry)) {
          if (Array.isArray(entry.answers)) rawAccepted = entry.answers;
          else if (Array.isArray(entry.accepted)) rawAccepted = entry.accepted;
          else if (entry.answer !== undefined && entry.answer !== null) rawAccepted = [entry.answer];
          else if (entry.correct !== undefined && entry.correct !== null) rawAccepted = [entry.correct];
          else if (entry.value !== undefined && entry.value !== null) rawAccepted = [entry.value];
          if (entry.tolerance !== undefined) tolerance = entry.tolerance;
        } else if (Array.isArray(entry)) {
          rawAccepted = entry;
        } else if (entry !== null && entry !== undefined) {
          rawAccepted = [entry];
        }

        const accepted = rawAccepted.filter(
          (a) => a !== null && a !== undefined && String(a).trim().length > 0
        );
        return { index, accepted, tolerance };
      })
    : [];

  return {
    hasText: Boolean(qStr.trim() || tStr.trim()),
    hasQuestionTypeErr,
    hasTemplateTypeErr,
    placeholderCount: placeholders.length,
    hasRawBlanks,
    blanksIsArray,
    blanks
  };
}

/** Collect all universal widgets (`match-order`, `diagram-hotspot`, `branching-scenario`, `parametric-plot`) */
export function collectUniversalWidgets(html) {
  const results = [];
  const counts = {
    'match-order': 0,
    'diagram-hotspot': 0,
    'branching-scenario': 0,
    'parametric-plot': 0
  };

  for (const t of scanHtmlTags(String(html || ''), { skipRawText: true })) {
    if (t.isClose) continue;
    const widget = (t.attrs['data-widget'] || '').trim();
    if (!UNIVERSAL_WIDGETS.has(widget)) continue;

    counts[widget] = (counts[widget] || 0) + 1;
    const label = `${WIDGET_LABEL_NAMES[widget] || widget} #${counts[widget]}`;

    if (t.attrs['data-config'] === undefined) {
      results.push({ widget, label, cfg: {}, parseError: null });
      continue;
    }

    try {
      const parsed = JSON.parse(decodeHtmlEntities(t.attrs['data-config']));
      if (!isPlainObject(parsed)) {
        results.push({ widget, label, cfg: null, parseError: 'data-config must be a JSON object' });
      } else {
        results.push({ widget, label, cfg: parsed, parseError: null });
      }
    } catch (err) {
      results.push({ widget, label, cfg: null, parseError: err.message });
    }
  }

  return results;
}

/** Verify a `cloze` quiz config */
function verifyClozeQuiz(cfg, label, errors, checks) {
  const info = inspectClozeQuizConfig(cfg);
  if (!info.hasText) {
    errors.push(`${label} [universal]: cloze quiz must provide a non-empty "question" or "template".`);
  }
  if (info.hasQuestionTypeErr) {
    errors.push(`${label} [universal]: cloze "question" must be a string.`);
  }
  if (info.hasTemplateTypeErr) {
    errors.push(`${label} [universal]: cloze "template" must be a string.`);
  }
  if (info.placeholderCount < 1) {
    errors.push(`${label} [universal]: cloze "question" or "template" must contain at least 1 "{{...}}" placeholder.`);
  }

  if (!info.hasRawBlanks || !info.blanksIsArray) {
    errors.push(`${label} [universal]: cloze quiz must provide a "blanks" or "answers" array.`);
  } else {
    if (info.placeholderCount > 0 && info.blanks.length !== info.placeholderCount) {
      errors.push(
        `${label} [universal]: cloze blank count (${info.blanks.length}) must match placeholder count (${info.placeholderCount}).`
      );
    }
    for (const blank of info.blanks) {
      if (blank.accepted.length === 0) {
        errors.push(`${label} [universal]: cloze blank[${blank.index}] must have at least 1 non-empty accepted answer.`);
      }
      const hasPerBlankTol = blank.tolerance !== undefined && blank.tolerance !== null;
      const hasTopTol = cfg.tolerance !== undefined && cfg.tolerance !== null;
      const effTol = hasPerBlankTol ? blank.tolerance : (hasTopTol ? cfg.tolerance : undefined);

      if (effTol !== undefined) {
        const tolSource = hasPerBlankTol ? `blanks[${blank.index}].tolerance` : 'tolerance';
        if (typeof effTol !== 'number' || !Number.isFinite(effTol) || effTol < 0) {
          errors.push(
            `${label} [universal]: cloze "${tolSource}" must be a finite number >= 0 (got ${JSON.stringify(effTol)}).`
          );
        } else if (!blank.accepted.some((a) => Number.isFinite(parseStrictNumeric(a)))) {
          errors.push(
            `${label} [universal]: cloze blank[${blank.index}] has "${tolSource}"=${effTol} and requires a finite numeric accepted target (got ${JSON.stringify(blank.accepted)}).`
          );
        }
      }
    }
  }

  if (cfg.tolerance !== undefined && cfg.tolerance !== null) {
    if (typeof cfg.tolerance !== 'number' || !Number.isFinite(cfg.tolerance) || cfg.tolerance < 0) {
      if (!info.blanksIsArray || info.blanks.length === 0) {
        errors.push(
          `${label} [universal]: cloze "tolerance" must be a finite number >= 0 (got ${JSON.stringify(cfg.tolerance)}).`
        );
      }
    }
  }

  checks.push({
    kind: 'quiz:cloze',
    label,
    placeholders: info.placeholderCount,
    blanks: info.blanks.length
  });
}

/** Verify a quiz with `verify.kind === 'formula'` */
function verifyFormulaQuiz(cfg, label, engine, errors, checks) {
  const v = cfg.verify;
  if (!engine) {
    errors.push(`${label} [universal]: cannot verify formula without math-expr engine.`);
    return;
  }

  if (!isNonEmptyString(v.expr)) {
    errors.push(`${label} [universal]: verify.kind="formula" requires a non-empty string "expr".`);
    return;
  }

  const env = Object.create(null);
  if (v.vars !== undefined) {
    if (!isPlainObject(v.vars)) {
      errors.push(`${label} [universal]: verify.vars must be a plain object when provided.`);
      return;
    }
    for (const [key, rawVal] of Object.entries(v.vars)) {
      if (!engine.isSafeIdent(key)) {
        errors.push(`${label} [universal]: verify.vars contains invalid or forbidden identifier "${key}".`);
        return;
      }
      const num = parseStrictNumeric(rawVal);
      if (!Number.isFinite(num)) {
        errors.push(
          `${label} [universal]: verify.vars["${key}"] must be a finite number (got ${JSON.stringify(rawVal)}).`
        );
        return;
      }
      env[key] = num;
    }
  }

  let expected;
  try {
    const ast = engine.parse(v.expr);
    expected = engine.evaluate(ast, env);
  } catch (err) {
    errors.push(`${label} [universal]: verify.expr "${v.expr}" failed to parse/evaluate (${err.message}).`);
    return;
  }

  if (typeof expected !== 'number' || !Number.isFinite(expected)) {
    errors.push(`${label} [universal]: verify.expr "${v.expr}" evaluated to non-finite result (${expected}).`);
    return;
  }

  const rawTol =
    v.tolerance !== undefined && v.tolerance !== null
      ? v.tolerance
      : (cfg.tolerance !== undefined && cfg.tolerance !== null ? cfg.tolerance : 1e-6);
  if (typeof rawTol !== 'number' || !Number.isFinite(rawTol) || rawTol < 0) {
    errors.push(`${label} [universal]: formula tolerance must be a finite number >= 0 (got ${JSON.stringify(rawTol)}).`);
    return;
  }

  const type = cfg.type === undefined ? 'mcq' : String(cfg.type).toLowerCase().trim();
  let rawTargets = [];
  let numericTargets = [];

  if (type === 'fill') {
    rawTargets =
      Array.isArray(cfg.answers) && cfg.answers.length > 0
        ? cfg.answers
        : (cfg.correct !== undefined && cfg.correct !== null ? [cfg.correct] : []);
    numericTargets = rawTargets.map(parseStrictNumeric).filter(Number.isFinite);
  } else if (type === 'mcq') {
    if (Array.isArray(cfg.options) && Number.isInteger(cfg.correct) && cfg.options[cfg.correct] !== undefined) {
      rawTargets = [cfg.options[cfg.correct]];
      const extracted = extractMcqNumericTarget(cfg.options[cfg.correct]);
      if (Number.isFinite(extracted)) numericTargets = [extracted];
    }
  } else if (type === 'cloze') {
    const clozeInfo = inspectClozeQuizConfig(cfg);
    if (clozeInfo.blanks.length === 1) {
      rawTargets = clozeInfo.blanks[0].accepted;
      numericTargets = rawTargets.map(parseStrictNumeric).filter(Number.isFinite);
    }
  }

  if (numericTargets.length === 0) {
    errors.push(
      `${label} [universal]: verify.kind="formula" (${v.expr} = ${expected}) requires a finite numeric target answer (got ${JSON.stringify(rawTargets)}).`
    );
    return;
  }

  const matched = numericTargets.some((t) => Math.abs(t - expected) <= rawTol);
  if (!matched) {
    errors.push(
      `${label} [universal]: verify.kind="formula" (${v.expr}) evaluated to ${expected} (tol=${rawTol}), which mismatches marked target(s) ${JSON.stringify(numericTargets)}.`
    );
  }

  checks.push({
    kind: 'quiz:formula',
    label,
    expr: v.expr,
    expected,
    tolerance: rawTol
  });
}

/** Verify `match-order` widget */
function verifyMatchOrder(cfg, label, errors, checks) {
  const mode =
    cfg.mode !== undefined
      ? String(cfg.mode).toLowerCase().trim()
      : (Array.isArray(cfg.pairs) ? 'match' : 'order');

  if (mode !== 'match' && mode !== 'order') {
    errors.push(`${label} [universal]: match-order "mode" must be "match" or "order" (got ${JSON.stringify(cfg.mode)}).`);
    return;
  }

  if (mode === 'match') {
    if (!Array.isArray(cfg.pairs) || cfg.pairs.length < 2 || cfg.pairs.length > 12) {
      errors.push(`${label} [universal]: match-order (mode="match") requires a "pairs" array of 2 to 12 items.`);
      return;
    }
    cfg.pairs.forEach((pair, i) => {
      if (!isPlainObject(pair)) {
        errors.push(`${label} [universal]: match-order pairs[${i}] must be an object with "left" and "right".`);
        return;
      }
      if (!isNonEmptyString(pair.left)) {
        errors.push(`${label} [universal]: match-order pairs[${i}].left must be a non-empty string.`);
      }
      if (!isNonEmptyString(pair.right)) {
        errors.push(`${label} [universal]: match-order pairs[${i}].right must be a non-empty string.`);
      }
    });
    checks.push({ kind: 'match-order', label, mode, count: cfg.pairs.length });
    return;
  }

  if (!Array.isArray(cfg.items) || cfg.items.length < 2 || cfg.items.length > 12) {
    errors.push(`${label} [universal]: match-order (mode="order") requires an "items" array of 2 to 12 items.`);
    return;
  }
  cfg.items.forEach((item, i) => {
    let valid = false;
    if (typeof item === 'string') {
      valid = item.trim().length > 0;
    } else if (typeof item === 'number') {
      valid = Number.isFinite(item);
    } else if (isPlainObject(item)) {
      valid = isNonEmptyString(item.label) || isNonEmptyString(item.text) || isNonEmptyString(item.value);
    }
    if (!valid) {
      errors.push(`${label} [universal]: match-order items[${i}] must be a non-empty string or value.`);
    }
  });

  checks.push({ kind: 'match-order', label, mode, count: cfg.items.length });
}

/** Verify `diagram-hotspot` widget */
function verifyDiagramHotspot(cfg, label, errors, checks) {
  const mode = typeof cfg.mode === 'string' ? cfg.mode.toLowerCase().trim() : 'explore';
  if (!Array.isArray(cfg.hotspots) || cfg.hotspots.length < 1) {
    errors.push(`${label} [universal]: diagram-hotspot requires a non-empty "hotspots" array (>= 1 item).`);
    return;
  }

  const seenIds = new Set();
  cfg.hotspots.forEach((hs, i) => {
    if (!isPlainObject(hs)) {
      errors.push(`${label} [universal]: diagram-hotspot hotspots[${i}] must be an object.`);
      return;
    }
    if (typeof hs.x !== 'number' || !Number.isFinite(hs.x) || hs.x < 0 || hs.x > 100) {
      errors.push(`${label} [universal]: diagram-hotspot hotspots[${i}].x must be a finite number in [0, 100] (got ${JSON.stringify(hs.x)}).`);
    }
    if (typeof hs.y !== 'number' || !Number.isFinite(hs.y) || hs.y < 0 || hs.y > 100) {
      errors.push(`${label} [universal]: diagram-hotspot hotspots[${i}].y must be a finite number in [0, 100] (got ${JSON.stringify(hs.y)}).`);
    }
    if (!isNonEmptyString(hs.label)) {
      errors.push(`${label} [universal]: diagram-hotspot hotspots[${i}].label must be a non-empty string.`);
    }
    if (mode !== 'quiz' && !isNonEmptyString(hs.detail)) {
      errors.push(`${label} [universal]: diagram-hotspot hotspots[${i}].detail must be a non-empty string when mode !== "quiz".`);
    }
    if (hs.id !== undefined && hs.id !== null) {
      const idStr = String(hs.id).trim();
      if (!idStr) {
        errors.push(`${label} [universal]: diagram-hotspot hotspots[${i}].id must be non-empty when provided.`);
      } else if (seenIds.has(idStr)) {
        errors.push(`${label} [universal]: diagram-hotspot duplicate hotspot id "${idStr}".`);
      } else {
        seenIds.add(idStr);
      }
    }
  });

  checks.push({ kind: 'diagram-hotspot', label, mode, count: cfg.hotspots.length });
}

/** Verify `branching-scenario` widget (including BFS terminal reachability check) */
function verifyBranchingScenario(cfg, label, errors, checks) {
  if (!isPlainObject(cfg.nodes)) {
    errors.push(`${label} [universal]: branching-scenario requires a plain object "nodes".`);
    return;
  }

  const nodeKeys = Object.keys(cfg.nodes);
  if (nodeKeys.length < 2) {
    errors.push(`${label} [universal]: branching-scenario "nodes" must have at least 2 keys (got ${nodeKeys.length}).`);
  }

  const hasValidStart =
    isNonEmptyString(cfg.start) && Object.prototype.hasOwnProperty.call(cfg.nodes, cfg.start);
  if (!hasValidStart) {
    errors.push(
      `${label} [universal]: branching-scenario "start" (${JSON.stringify(cfg.start)}) must be a non-empty key present in "nodes".`
    );
  }

  for (const nodeId of nodeKeys) {
    const node = cfg.nodes[nodeId];
    if (!isPlainObject(node)) {
      errors.push(`${label} [universal]: branching-scenario nodes["${nodeId}"] must be an object.`);
      continue;
    }
    if (!isNonEmptyString(node.text)) {
      errors.push(`${label} [universal]: branching-scenario nodes["${nodeId}"].text must be a non-empty string.`);
    }
    if (node.choices !== undefined) {
      if (!Array.isArray(node.choices)) {
        errors.push(`${label} [universal]: branching-scenario nodes["${nodeId}"].choices must be an array.`);
      } else {
        node.choices.forEach((ch, ci) => {
          if (!isPlainObject(ch)) {
            errors.push(`${label} [universal]: branching-scenario nodes["${nodeId}"].choices[${ci}] must be an object.`);
            return;
          }
          if (!isNonEmptyString(ch.label)) {
            errors.push(
              `${label} [universal]: branching-scenario nodes["${nodeId}"].choices[${ci}].label must be a non-empty string.`
            );
          }
          if (typeof ch.next !== 'string' || !Object.prototype.hasOwnProperty.call(cfg.nodes, ch.next)) {
            errors.push(
              `${label} [universal]: branching-scenario nodes["${nodeId}"].choices[${ci}].next (${JSON.stringify(ch.next)}) must reference an existing key in "nodes".`
            );
          }
        });
      }
    }
  }

  let reachableTerminals = 0;
  if (hasValidStart) {
    const visited = new Set([cfg.start]);
    const queue = [cfg.start];
    while (queue.length > 0) {
      const currId = queue.shift();
      const node = cfg.nodes[currId];
      if (!isPlainObject(node)) continue;
      const choices = Array.isArray(node.choices) ? node.choices : [];
      const isTerminal = Boolean(node.outcome) || choices.length === 0;
      if (isTerminal) {
        reachableTerminals++;
      }
      for (const ch of choices) {
        if (
          ch &&
          typeof ch.next === 'string' &&
          Object.prototype.hasOwnProperty.call(cfg.nodes, ch.next) &&
          !visited.has(ch.next)
        ) {
          visited.add(ch.next);
          queue.push(ch.next);
        }
      }
    }

    if (reachableTerminals < 1) {
      errors.push(
        `${label} [universal]: branching-scenario has 0 reachable terminal/outcome nodes from start="${cfg.start}" (possible cycle with no ending).`
      );
    }
  }

  checks.push({
    kind: 'branching-scenario',
    label,
    nodeCount: nodeKeys.length,
    reachableTerminals
  });
}

/** Validate a 2-element finite [min, max] range with min < max */
function isValidRange(range) {
  return (
    Array.isArray(range) &&
    range.length === 2 &&
    typeof range[0] === 'number' &&
    typeof range[1] === 'number' &&
    Number.isFinite(range[0]) &&
    Number.isFinite(range[1]) &&
    range[0] < range[1]
  );
}

/** Parse and evaluate an expression string via EduMathExpr with safe null-prototype env */
function evalExprWithEnv(engine, expr, env) {
  const ast = engine.parse(expr);
  return engine.evaluate(ast, env);
}

/** Verify `parametric-plot` widget */
function verifyParametricPlot(cfg, label, engine, errors, checks) {
  if (!engine) {
    errors.push(`${label} [universal]: cannot verify parametric-plot without math-expr engine.`);
    return;
  }

  const xRangeValid = isValidRange(cfg.xRange);
  const yRangeValid = isValidRange(cfg.yRange);
  if (!xRangeValid) {
    errors.push(
      `${label} [universal]: parametric-plot "xRange" must be [min, max] with finite numbers and min < max (got ${JSON.stringify(cfg.xRange)}).`
    );
  }
  if (!yRangeValid) {
    errors.push(
      `${label} [universal]: parametric-plot "yRange" must be [min, max] with finite numbers and min < max (got ${JSON.stringify(cfg.yRange)}).`
    );
  }

  const paramEnv = Object.create(null);
  if (cfg.params !== undefined) {
    if (!Array.isArray(cfg.params)) {
      errors.push(`${label} [universal]: parametric-plot "params" must be an array.`);
    } else {
      const seenParams = new Set();
      cfg.params.forEach((p, i) => {
        if (!isPlainObject(p)) {
          errors.push(`${label} [universal]: parametric-plot params[${i}] must be an object.`);
          return;
        }
        if (typeof p.name !== 'string' || !engine.isSafeIdent(p.name)) {
          errors.push(
            `${label} [universal]: parametric-plot params[${i}].name (${JSON.stringify(p.name)}) is invalid or forbidden.`
          );
        } else if (seenParams.has(p.name)) {
          errors.push(`${label} [universal]: parametric-plot duplicate param name "${p.name}".`);
        } else {
          seenParams.add(p.name);
        }

        const minOk = typeof p.min === 'number' && Number.isFinite(p.min);
        const maxOk = typeof p.max === 'number' && Number.isFinite(p.max);
        if (!minOk || !maxOk || p.min >= p.max) {
          errors.push(
            `${label} [universal]: parametric-plot params[${i}] requires finite min < max (got min=${JSON.stringify(p.min)}, max=${JSON.stringify(p.max)}).`
          );
        }
        if (typeof p.step !== 'number' || !Number.isFinite(p.step) || p.step <= 0) {
          errors.push(
            `${label} [universal]: parametric-plot params[${i}].step must be a finite number > 0 (got ${JSON.stringify(p.step)}).`
          );
        }
        if (
          typeof p.value !== 'number' ||
          !Number.isFinite(p.value) ||
          (minOk && maxOk && (p.value < p.min || p.value > p.max))
        ) {
          errors.push(
            `${label} [universal]: parametric-plot params[${i}].value (${JSON.stringify(p.value)}) must lie within [min, max].`
          );
        } else if (typeof p.name === 'string' && engine.isSafeIdent(p.name)) {
          paramEnv[p.name] = p.value;
        }
      });
    }
  }

  let curvesCount = 0;
  if (!Array.isArray(cfg.curves) || cfg.curves.length < 1) {
    errors.push(`${label} [universal]: parametric-plot requires a non-empty "curves" array (>= 1 curve).`);
  } else {
    curvesCount = cfg.curves.length;
    cfg.curves.forEach((curve, i) => {
      if (!isPlainObject(curve) || !isNonEmptyString(curve.expr)) {
        errors.push(`${label} [universal]: parametric-plot curves[${i}].expr must be a non-empty string.`);
        return;
      }
      let ast;
      try {
        ast = engine.parse(curve.expr);
      } catch (err) {
        errors.push(
          `${label} [universal]: parametric-plot curves[${i}].expr "${curve.expr}" parse error (${err.message}).`
        );
        return;
      }

      if (xRangeValid) {
        const [xMin, xMax] = cfg.xRange;
        let finiteCount = 0;
        let lastEvalError = null;
        const setX = !Object.prototype.hasOwnProperty.call(paramEnv, 'x');
        const setT = !Object.prototype.hasOwnProperty.call(paramEnv, 't');
        for (let s = 0; s < 21; s++) {
          const x = xMin + ((xMax - xMin) * s) / 20;
          const env = Object.assign(Object.create(null), paramEnv);
          if (setX) env.x = x;
          if (setT) env.t = x;
          try {
            const y = engine.evaluate(ast, env);
            if (typeof y === 'number' && Number.isFinite(y)) {
              finiteCount++;
            }
          } catch (err) {
            lastEvalError = err.message;
          }
        }
        if (finiteCount < 2) {
          const reason = lastEvalError ? ` (eval error: ${lastEvalError})` : '';
          errors.push(
            `${label} [universal]: parametric-plot curves[${i}].expr "${curve.expr}" yielded only ${finiteCount}/21 finite values across xRange [${xMin}, ${xMax}] (need >= 2)${reason}.`
          );
        }
      }
    });
  }

  const xMid = xRangeValid ? (cfg.xRange[0] + cfg.xRange[1]) / 2 : 0;

  if (cfg.markers !== undefined && cfg.markers !== null) {
    if (!Array.isArray(cfg.markers)) {
      errors.push(`${label} [universal]: parametric-plot "markers" must be an array when provided.`);
    } else {
      cfg.markers.forEach((marker, i) => {
        if (!isPlainObject(marker)) {
          errors.push(`${label} [universal]: parametric-plot markers[${i}] must be an object.`);
          return;
        }
        let mx = NaN;
        if (marker.xExpr !== undefined && marker.xExpr !== null) {
          if (!isNonEmptyString(marker.xExpr) && typeof marker.xExpr !== 'number') {
            errors.push(`${label} [universal]: parametric-plot markers[${i}].xExpr must be a non-empty expression string.`);
          } else {
            const env = Object.assign(Object.create(null), paramEnv);
            if (!Object.prototype.hasOwnProperty.call(env, 'x')) env.x = xMid;
            if (!Object.prototype.hasOwnProperty.call(env, 't')) env.t = env.x;
            try {
              mx = typeof marker.xExpr === 'number' ? marker.xExpr : evalExprWithEnv(engine, marker.xExpr, env);
              if (typeof mx !== 'number' || !Number.isFinite(mx)) {
                errors.push(
                  `${label} [universal]: parametric-plot markers[${i}].xExpr "${marker.xExpr}" evaluated to non-finite value.`
                );
              }
            } catch (err) {
              errors.push(
                `${label} [universal]: parametric-plot markers[${i}].xExpr "${marker.xExpr}" error (${err.message}).`
              );
            }
          }
        } else if (marker.x !== undefined && marker.x !== null) {
          if (typeof marker.x !== 'number' || !Number.isFinite(marker.x)) {
            errors.push(`${label} [universal]: parametric-plot markers[${i}].x must be a finite number.`);
          } else {
            mx = marker.x;
          }
        }

        if (marker.yExpr !== undefined && marker.yExpr !== null) {
          if (!isNonEmptyString(marker.yExpr) && typeof marker.yExpr !== 'number') {
            errors.push(`${label} [universal]: parametric-plot markers[${i}].yExpr must be a non-empty expression string.`);
          } else {
            const env = Object.assign(Object.create(null), paramEnv);
            if (!Object.prototype.hasOwnProperty.call(env, 'x')) {
              env.x = Number.isFinite(mx) ? mx : xMid;
            }
            if (!Object.prototype.hasOwnProperty.call(env, 't')) {
              env.t = env.x;
            }
            try {
              const my = typeof marker.yExpr === 'number' ? marker.yExpr : evalExprWithEnv(engine, marker.yExpr, env);
              if (typeof my !== 'number' || !Number.isFinite(my)) {
                errors.push(
                  `${label} [universal]: parametric-plot markers[${i}].yExpr "${marker.yExpr}" evaluated to non-finite value.`
                );
              }
            } catch (err) {
              errors.push(
                `${label} [universal]: parametric-plot markers[${i}].yExpr "${marker.yExpr}" error (${err.message}).`
              );
            }
          }
        } else if (marker.y !== undefined && marker.y !== null) {
          if (typeof marker.y !== 'number' || !Number.isFinite(marker.y)) {
            errors.push(`${label} [universal]: parametric-plot markers[${i}].y must be a finite number.`);
          }
        }
      });
    }
  }

  if (cfg.readout !== undefined && cfg.readout !== null) {
    const readoutEntries = Array.isArray(cfg.readout) ? cfg.readout : [cfg.readout];
    readoutEntries.forEach((ro, i) => {
      const prefix = Array.isArray(cfg.readout) ? `readout[${i}]` : 'readout';
      let exprVal;
      if (typeof ro === 'string') {
        exprVal = ro;
      } else if (isPlainObject(ro)) {
        exprVal = ro.expr;
      } else {
        errors.push(`${label} [universal]: parametric-plot ${prefix} must be an object with "expr" or a string.`);
        return;
      }
      if (!isNonEmptyString(exprVal)) {
        errors.push(`${label} [universal]: parametric-plot ${prefix}.expr must be a non-empty string.`);
        return;
      }
      const env = Object.assign(Object.create(null), paramEnv);
      if (!Object.prototype.hasOwnProperty.call(env, 'x')) env.x = xMid;
      if (!Object.prototype.hasOwnProperty.call(env, 't')) env.t = env.x;
      try {
        const res = evalExprWithEnv(engine, exprVal, env);
        if (typeof res !== 'number' || !Number.isFinite(res)) {
          errors.push(
            `${label} [universal]: parametric-plot ${prefix}.expr "${exprVal}" evaluated to non-finite value.`
          );
        }
      } catch (err) {
        errors.push(
          `${label} [universal]: parametric-plot ${prefix}.expr "${exprVal}" error (${err.message}).`
        );
      }
    });
  }

  checks.push({ kind: 'parametric-plot', label, curvesCount });
}

/** Determine whether the universal verifier should run for the given deck context */
export function shouldRunUniversal(ctx) {
  if (!ctx || typeof ctx !== 'object') return false;
  if (ctx.usedPacks && typeof ctx.usedPacks.has === 'function' && ctx.usedPacks.has('universal')) {
    return true;
  }

  const quizzes = Array.isArray(ctx.quizzes) ? ctx.quizzes : [];
  for (const q of quizzes) {
    const cfg = q && q.cfg;
    if (!cfg || typeof cfg !== 'object') continue;
    const type = typeof cfg.type === 'string' ? cfg.type.toLowerCase().trim() : '';
    if (type === 'cloze') return true;
    if (
      cfg.verify &&
      typeof cfg.verify === 'object' &&
      String(cfg.verify.kind || '').toLowerCase().trim() === 'formula'
    ) {
      return true;
    }
  }

  const htmlInput = ctx.htmlNoComments ?? ctx.html ?? '';
  if (htmlInput && collectUniversalWidgets(htmlInput).length > 0) {
    return true;
  }

  return false;
}

/** Run all universal widget, cloze, and formula verification checks */
export function verifyUniversalPack(ctx) {
  const htmlInput = ctx.htmlNoComments ?? ctx.html ?? '';
  const quizzes = Array.isArray(ctx.quizzes) ? ctx.quizzes : [];
  const errors = [];
  const checks = [];

  const widgets = collectUniversalWidgets(htmlInput);
  const needsMath =
    widgets.some((w) => w.widget === 'parametric-plot') ||
    quizzes.some(
      (q) =>
        q &&
        q.cfg &&
        q.cfg.verify &&
        typeof q.cfg.verify === 'object' &&
        String(q.cfg.verify.kind || '').toLowerCase().trim() === 'formula'
    );
  const mathExpr = needsMath ? loadMathExprEngine() : null;

  // 1. Verify quizzes (`cloze` and `verify.kind === 'formula'`)
  for (const q of quizzes) {
    const cfg = q && q.cfg;
    if (!cfg || typeof cfg !== 'object') continue;
    const label = q.label || 'Quiz';
    const type = typeof cfg.type === 'string' ? cfg.type.toLowerCase().trim() : 'mcq';

    if (type === 'cloze') {
      verifyClozeQuiz(cfg, label, errors, checks);
    }
    if (
      cfg.verify &&
      typeof cfg.verify === 'object' &&
      String(cfg.verify.kind || '').toLowerCase().trim() === 'formula'
    ) {
      verifyFormulaQuiz(cfg, label, mathExpr, errors, checks);
    }
  }

  // 2. Verify universal widgets
  for (const item of widgets) {
    if (item.parseError) {
      errors.push(`${item.label} [universal]: invalid data-config (${item.parseError}).`);
      continue;
    }
    if (item.widget === 'match-order') {
      verifyMatchOrder(item.cfg, item.label, errors, checks);
    } else if (item.widget === 'diagram-hotspot') {
      verifyDiagramHotspot(item.cfg, item.label, errors, checks);
    } else if (item.widget === 'branching-scenario') {
      verifyBranchingScenario(item.cfg, item.label, errors, checks);
    } else if (item.widget === 'parametric-plot') {
      verifyParametricPlot(item.cfg, item.label, mathExpr, errors, checks);
    }
  }

  return {
    id: 'universal',
    enginesLoaded: {
      MathExpr: Boolean(mathExpr)
    },
    checks,
    errors
  };
}

export const universalVerifier = {
  id: 'universal',
  shouldRun: shouldRunUniversal,
  run: verifyUniversalPack
};
