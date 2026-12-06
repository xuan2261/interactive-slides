#!/usr/bin/env node
/**
 * check_logic.mjs — Pluggable quiz & subject-pack mathematical/logic verifier runner
 * for interactive-slides v5.3.0+.
 *
 * Always runs:
 *   - Universal Quiz Sanity Verifier (MCQ/TF in-range `correct`, non-empty `fill` answers/correct,
 *     `cloze` placeholder/blank matching, and finite numeric target validation when `tolerance` is specified).
 *
 * Automatically activates subject verifiers when matching pack widgets or markers appear:
 *   - `universal` (`scripts/verifiers/universal.mjs`): `cloze`, `verify.kind="formula"`,
 *     `match-order`, `diagram-hotspot`, `branching-scenario`, `parametric-plot`.
 *   - `dtso` (`scripts/verifiers/dtso.mjs`): K-map, truth tables, conversion exercises,
 *     DTSo quiz `verify` (`gate`, `radix`, `expr`, `kmap`, `ff`), and auto-radix quizzes.
 *
 * CLI:
 *   node scripts/check_logic.mjs <deck.html> [--json]
 *
 * Exits 0 on 0 contradictions, exits 1 on any mathematical/logical error.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  decodeHtmlEntities,
  stripScriptAndStyleBodies,
  extractLeafSections,
  stripHtmlComments,
  scanHtmlTags
} from './validate.mjs';
import { detectUsedPacks } from './packs.mjs';
import {
  dtsoVerifier,
  compileExtendedBooleanOps,
  normalizeBooleanHtmlToExpr,
  normalizeRadix,
  isValidForRadix,
  convertRadix,
  computeFlipFlopNextState,
  detectRadixQuiz,
  extractClaimedOutputBit
} from './verifiers/dtso.mjs';
import {
  universalVerifier,
  inspectClozeQuizConfig,
  extractMcqNumericTarget
} from './verifiers/universal.mjs';

// Re-export all DTSo verification helpers for 100% backward compatibility
export {
  compileExtendedBooleanOps,
  normalizeBooleanHtmlToExpr,
  normalizeRadix,
  isValidForRadix,
  convertRadix,
  computeFlipFlopNextState,
  detectRadixQuiz,
  extractClaimedOutputBit
};

/** Default registered subject-pack verifiers (extensible for future domain packs) */
export const DEFAULT_VERIFIERS = [universalVerifier, dtsoVerifier];

/** Parse a finite numeric target from a number or numeric string (supporting single comma decimals like "9,81") */
function isFiniteNumericTarget(val) {
  if (typeof val === 'number') return Number.isFinite(val);
  if (typeof val === 'string') {
    let trimmed = val.trim();
    if (!trimmed) return false;
    if (!trimmed.includes('.') && trimmed.indexOf(',') !== -1 && trimmed.indexOf(',') === trimmed.lastIndexOf(',')) {
      trimmed = trimmed.replace(',', '.');
    }
    return Number.isFinite(Number(trimmed));
  }
  return false;
}

/** Collect all canonical `[data-widget="quiz"]` and legacy `.quiz` definitions using HTML5-aware scanHtmlTags */
function collectQuizzes(htmlInput) {
  const quizzes = [];
  let quizCount = 0;

  for (const t of scanHtmlTags(htmlInput, { skipRawText: true })) {
    if (t.isClose) continue;
    const attrs = t.attrs;
    const wName = (attrs['data-widget'] || '').trim();
    const classes = (attrs.class || '').split(/\s+/).filter(Boolean);

    if (wName === 'quiz') {
      if (attrs['data-config'] === undefined) continue;
      let cfg;
      try {
        cfg = JSON.parse(decodeHtmlEntities(attrs['data-config']));
      } catch {
        // JSON syntax errors are reported by validate.mjs
        continue;
      }
      if (cfg && typeof cfg === 'object' && !Array.isArray(cfg)) {
        quizCount++;
        quizzes.push({ label: `Quiz #${quizCount}`, cfg, legacy: false });
      }
    } else if (!wName && classes.includes('quiz') && (attrs['data-question'] !== undefined || attrs['data-options'] !== undefined)) {
      quizCount++;
      let opts;
      if (attrs['data-options'] !== undefined) {
        try {
          opts = JSON.parse(decodeHtmlEntities(attrs['data-options']));
        } catch {
          opts = [];
        }
      }
      const legacyType = (attrs['data-type'] || 'mcq').toLowerCase().trim();
      let legacyCorrect;
      if (legacyType === 'fill') {
        legacyCorrect = attrs['data-answer'] !== undefined ? attrs['data-answer'] : attrs['data-correct'];
      } else if (legacyType === 'tf') {
        const rawC = String(attrs['data-correct'] ?? '').trim().toLowerCase();
        if (rawC === 'true') legacyCorrect = true;
        else if (rawC === 'false') legacyCorrect = false;
        else if (/^-?\d+$/.test(rawC)) legacyCorrect = parseInt(rawC, 10);
        else legacyCorrect = NaN;
      } else {
        const rawC = String(attrs['data-correct'] ?? '').trim();
        legacyCorrect = /^-?\d+$/.test(rawC) ? parseInt(rawC, 10) : NaN;
      }

      const cfg = {
        type: legacyType,
        question: decodeHtmlEntities(attrs['data-question'] || ''),
        correct: legacyCorrect
      };
      if (opts !== undefined) {
        cfg.options = opts;
      }
      quizzes.push({ label: `Legacy Quiz #${quizCount}`, cfg, legacy: true });
    }
  }

  return quizzes;
}

/**
 * Universal Quiz Sanity Verifier (runs on every deck regardless of subject pack):
 *   - MCQ: `options` array (>= 2) and integer `correct` in `0..options.length - 1`.
 *   - TF: `correct` is boolean or integer in `0..1` (and `options` length === 2 when supplied).
 *   - Fill: non-empty `answers` array or non-empty `correct`.
 *   - Cloze: `question` or `template` has >= 1 `{{...}}` placeholder matching `blanks`/`answers` count,
 *     non-empty accepted answers per blank, and per-blank/top-level numeric `tolerance` sanity.
 *   - Tolerance: when numeric `tolerance` is present (top-level or inside `verify`),
 *     `tolerance` must be finite and `>= 0` and target answer(s) must include a finite numeric target.
 */
export function verifyUniversalQuizzes(quizzes) {
  const errors = [];
  const checks = [];
  const hasNonEmpty = (a) => a !== null && a !== undefined && String(a).trim().length > 0;

  for (const { label, cfg } of quizzes) {
    if (!cfg || typeof cfg !== 'object') continue;
    const type = cfg.type === undefined ? 'mcq' : String(cfg.type).toLowerCase().trim();
    let clozeInfo = null;

    if (type === 'mcq') {
      if (!Array.isArray(cfg.options) || cfg.options.length < 2) {
        errors.push(`${label} [quiz-sanity]: mcq "options" must be an array with at least 2 items.`);
      } else if (
        typeof cfg.correct !== 'number' ||
        !Number.isInteger(cfg.correct) ||
        cfg.correct < 0 ||
        cfg.correct >= cfg.options.length
      ) {
        errors.push(
          `${label} [quiz-sanity]: mcq "correct" index (${JSON.stringify(cfg.correct)}) is out of range [0, ${cfg.options.length - 1}].`
        );
      }
    } else if (type === 'tf') {
      const optsProvided = cfg.options !== undefined;
      const optsLen = Array.isArray(cfg.options) ? cfg.options.length : 2;
      if (optsProvided && (!Array.isArray(cfg.options) || cfg.options.length !== 2)) {
        errors.push(`${label} [quiz-sanity]: tf "options" when provided must have exactly 2 items.`);
      }
      const validBool = typeof cfg.correct === 'boolean';
      const validIdx =
        typeof cfg.correct === 'number' &&
        Number.isInteger(cfg.correct) &&
        cfg.correct >= 0 &&
        cfg.correct < optsLen;
      if (!validBool && !validIdx) {
        errors.push(
          `${label} [quiz-sanity]: tf "correct" (${JSON.stringify(cfg.correct)}) must be boolean or an in-range index (0..${Math.max(optsLen - 1, 1)}).`
        );
      }
    } else if (type === 'fill') {
      const hasAnswer =
        hasNonEmpty(cfg.correct) ||
        (Array.isArray(cfg.answers) && cfg.answers.some(hasNonEmpty));
      if (!hasAnswer) {
        errors.push(`${label} [quiz-sanity]: fill quiz must provide a non-empty "answers" array or "correct" value.`);
      }
    } else if (type === 'cloze') {
      clozeInfo = inspectClozeQuizConfig(cfg);
      if (!clozeInfo.hasText) {
        errors.push(`${label} [quiz-sanity]: cloze quiz must provide a non-empty "question" or "template".`);
      }
      if (clozeInfo.hasQuestionTypeErr) {
        errors.push(`${label} [quiz-sanity]: cloze "question" must be a string.`);
      }
      if (clozeInfo.hasTemplateTypeErr) {
        errors.push(`${label} [quiz-sanity]: cloze "template" must be a string.`);
      }
      if (clozeInfo.placeholderCount < 1) {
        errors.push(`${label} [quiz-sanity]: cloze "question" or "template" must contain at least 1 "{{...}}" placeholder.`);
      }
      if (!clozeInfo.hasRawBlanks || !clozeInfo.blanksIsArray) {
        errors.push(`${label} [quiz-sanity]: cloze quiz must provide a "blanks" or "answers" array.`);
      } else {
        if (clozeInfo.placeholderCount > 0 && clozeInfo.blanks.length !== clozeInfo.placeholderCount) {
          errors.push(
            `${label} [quiz-sanity]: cloze blank count (${clozeInfo.blanks.length}) must match placeholder count (${clozeInfo.placeholderCount}).`
          );
        }
        for (const blank of clozeInfo.blanks) {
          if (blank.accepted.length === 0) {
            errors.push(`${label} [quiz-sanity]: cloze blank[${blank.index}] must have at least 1 non-empty accepted answer.`);
          }
          const hasPerBlankTol = blank.tolerance !== undefined && blank.tolerance !== null;
          const hasTopTol = cfg.tolerance !== undefined && cfg.tolerance !== null;
          const effTol = hasPerBlankTol ? blank.tolerance : (hasTopTol ? cfg.tolerance : undefined);
          if (effTol !== undefined) {
            const tolField = hasPerBlankTol ? `blanks[${blank.index}].tolerance` : 'tolerance';
            if (typeof effTol !== 'number' || !Number.isFinite(effTol) || effTol < 0) {
              errors.push(
                `${label} [quiz-sanity]: "${tolField}" must be a finite number >= 0 (got ${JSON.stringify(effTol)}).`
              );
            } else if (!blank.accepted.some(isFiniteNumericTarget)) {
              errors.push(
                `${label} [quiz-sanity]: "${tolField}"=${effTol} on blank[${blank.index}] requires a finite numeric target answer (got ${JSON.stringify(blank.accepted)}).`
              );
            }
          }
        }
      }
      if (cfg.tolerance !== undefined && cfg.tolerance !== null && (!clozeInfo.blanksIsArray || clozeInfo.blanks.length === 0)) {
        if (typeof cfg.tolerance !== 'number' || !Number.isFinite(cfg.tolerance) || cfg.tolerance < 0) {
          errors.push(
            `${label} [quiz-sanity]: "tolerance" must be a finite number >= 0 (got ${JSON.stringify(cfg.tolerance)}).`
          );
        }
      }
    }

    // Numeric tolerance sanity check (top-level `cfg.tolerance` or `cfg.verify.tolerance`)
    const tolSources = [];
    if (type !== 'cloze' && cfg.tolerance !== undefined && cfg.tolerance !== null) {
      tolSources.push({ field: 'tolerance', value: cfg.tolerance, targetPool: null });
    }
    if (cfg.verify && typeof cfg.verify === 'object' && cfg.verify.tolerance !== undefined && cfg.verify.tolerance !== null) {
      const vPool = cfg.verify.expected !== undefined ? [cfg.verify.expected] : null;
      tolSources.push({ field: 'verify.tolerance', value: cfg.verify.tolerance, targetPool: vPool });
    }

    const isFormulaMcq =
      type === 'mcq' &&
      cfg.verify &&
      typeof cfg.verify === 'object' &&
      String(cfg.verify.kind || '').toLowerCase().trim() === 'formula';

    for (const src of tolSources) {
      if (typeof src.value !== 'number' || !Number.isFinite(src.value) || src.value < 0) {
        errors.push(
          `${label} [quiz-sanity]: "${src.field}" must be a finite number >= 0 (got ${JSON.stringify(src.value)}).`
        );
        continue;
      }

      let targets = src.targetPool;
      if (!targets) {
        if (type === 'fill') {
          targets = Array.isArray(cfg.answers) && cfg.answers.length > 0
            ? cfg.answers
            : (cfg.correct !== undefined ? [cfg.correct] : []);
        } else if (type === 'cloze') {
          targets = clozeInfo ? clozeInfo.blanks.flatMap((b) => b.accepted) : [];
        } else if (type === 'mcq' && Array.isArray(cfg.options) && Number.isInteger(cfg.correct)) {
          targets = cfg.options[cfg.correct] !== undefined ? [cfg.options[cfg.correct]] : [];
        } else {
          targets = cfg.correct !== undefined ? [cfg.correct] : [];
        }
      }

      const hasNumericTarget = targets.some((t) =>
        isFiniteNumericTarget(t) || (isFormulaMcq && Number.isFinite(extractMcqNumericTarget(t)))
      );
      if (!hasNumericTarget) {
        errors.push(
          `${label} [quiz-sanity]: "${src.field}"=${src.value} requires a finite numeric target answer (got ${JSON.stringify(targets)}).`
        );
      }
    }

    checks.push({ kind: 'quiz:sanity', label, type });
  }

  return { checks, errors };
}

/**
 * Run universal quiz sanity verification plus all applicable pluggable subject-pack verifiers.
 * @param {string} html
 * @param {object} [options] { verifiers?: Array<{ id, shouldRun, run }> }
 */
export function checkDeckLogic(html, options = {}) {
  const verifiers = Array.isArray(options.verifiers) ? options.verifiers : DEFAULT_VERIFIERS;
  const errors = [];
  const checks = [];
  const verifiersRun = ['universal-quiz'];
  const enginesLoaded = {
    LogicCore: false,
    QuineMcCluskey: false,
    FFLogic: false
  };

  const htmlNoBodies = stripScriptAndStyleBodies(html);
  const htmlNoComments = stripHtmlComments(htmlNoBodies);
  const sections = extractLeafSections(htmlNoBodies);
  const quizzes = collectQuizzes(html);
  const usedPacks = detectUsedPacks(html);

  // 1. Always run Universal Quiz Sanity Verifier
  const universal = verifyUniversalQuizzes(quizzes);
  checks.push(...universal.checks);
  errors.push(...universal.errors);

  // 2. Automatically run applicable subject-pack verifiers
  const ctx = { html, htmlNoBodies, htmlNoComments, sections, quizzes, usedPacks };
  for (const verifier of verifiers) {
    if (!verifier || typeof verifier.run !== 'function') continue;
    const active = typeof verifier.shouldRun === 'function' ? verifier.shouldRun(ctx) : true;
    if (!active) continue;

    verifiersRun.push(verifier.id || 'custom');
    const res = verifier.run(ctx);
    if (res && Array.isArray(res.checks)) checks.push(...res.checks);
    if (res && Array.isArray(res.errors)) errors.push(...res.errors);
    if (res && res.enginesLoaded && typeof res.enginesLoaded === 'object') {
      Object.assign(enginesLoaded, res.enginesLoaded);
    }
  }

  return {
    ok: errors.length === 0,
    verifiersRun,
    enginesLoaded,
    checksCount: checks.length,
    checks,
    errors
  };
}

function runCli() {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const deckPath = args.find((a) => !a.startsWith('--'));

  if (args.includes('--help') || !deckPath) {
    console.log('Usage: node scripts/check_logic.mjs <deck.html> [--json]');
    process.exit(args.includes('--help') ? 0 : 1);
  }

  const absDeck = path.resolve(deckPath);
  if (!fs.existsSync(absDeck)) {
    console.error(`ERROR: Deck file not found: ${absDeck}`);
    process.exit(1);
  }

  const html = fs.readFileSync(absDeck, 'utf8');
  const report = checkDeckLogic(html);

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const status = report.ok ? 'PASS' : 'FAIL';
    console.log(
      `[check_logic] ${status} — ${path.basename(absDeck)} (${report.checksCount} check(s), ${report.errors.length} error(s), verifiers: ${report.verifiersRun.join(', ')})`
    );
    for (const e of report.errors) console.error(`  [ERROR] ${e}`);
  }

  process.exit(report.ok ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli();
}
