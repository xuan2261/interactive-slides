#!/usr/bin/env node
/**
 * check_logic.mjs — Mathematical & Digital Electronics logic verifier for interactive-slides v5.
 *
 * Uses runtime/js/widgets/dtso/logic-core.js and quine-mccluskey.js to verify:
 *   1. Every kmap widget (data-widget="kmap" & .karnaugh-map): vars in {2,3,4}, valid bounds,
 *      zero overlap between minterms/maxterms and dontCares, canonical SOP/POS check.
 *   2. Every <table class="truth-table"> paired with a Boolean expression on the same <section>.
 *   3. Every conversion-exercise widget: valid digits for source radix (+ optional answer check).
 *   4. Every quiz with explicit `verify` metadata OR auto-detected radix conversion question.
 *
 * CLI:
 *   node scripts/check_logic.mjs <deck.html> [--json]
 *
 * Exits 0 on 0 contradictions, exits 1 on any mathematical/logical error.
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  decodeHtmlEntities,
  parseTagAttrs,
  OPEN_TAG_RE,
  stripScriptAndStyleBodies,
  extractLeafSections
} from './validate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

/** Load UMD script cleanly in an isolated VM sandbox (works under "type": "module") */
function loadUmdModule(filePath, sharedRoot) {
  if (!fs.existsSync(filePath)) return null;
  const code = fs.readFileSync(filePath, 'utf8');
  const mod = { exports: {} };
  const sandbox = {
    module: mod,
    exports: mod.exports,
    window: sharedRoot,
    globalThis: sharedRoot,
    EduWidgets: sharedRoot.EduWidgets,
    console,
    Math,
    BigInt,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    RegExp,
    parseInt,
    parseFloat,
    isNaN,
    isFinite
  };
  vm.runInNewContext(code, sandbox, { filename: path.basename(filePath) });
  return mod.exports && Object.keys(mod.exports).length > 0 ? mod.exports : null;
}

/** Load LogicCore & QuineMcCluskey from runtime/js/widgets/dtso/ gracefully */
function loadLogicEngines() {
  const logicPath = path.join(PROJECT_ROOT, 'runtime', 'js', 'widgets', 'dtso', 'logic-core.js');
  const qmPath = path.join(PROJECT_ROOT, 'runtime', 'js', 'widgets', 'dtso', 'quine-mccluskey.js');

  const sharedRoot = { EduWidgets: {} };
  let LogicCore = null;
  let QuineMcCluskey = null;

  try {
    LogicCore = loadUmdModule(logicPath, sharedRoot) || sharedRoot.EduWidgets.LogicCore || null;
  } catch (err) {
    console.warn(`[check_logic] WARN: could not load logic-core.js (${err.message})`);
  }
  try {
    QuineMcCluskey = loadUmdModule(qmPath, sharedRoot) || sharedRoot.EduWidgets.QuineMcCluskey || null;
  } catch (err) {
    console.warn(`[check_logic] WARN: could not load quine-mccluskey.js (${err.message})`);
  }

  return { LogicCore, QuineMcCluskey };
}

const { LogicCore, QuineMcCluskey } = loadLogicEngines();

/** Normalize HTML Boolean markup (e.g. <span class="over">A</span>, Unicode subscripts) into LogicCore syntax */
export function normalizeBooleanHtmlToExpr(htmlStr) {
  let s = String(htmlStr || '');
  // Convert nested/simple <span class="over">...</span> to !(...)
  for (let i = 0; i < 4; i++) {
    const next = s.replace(/<span\b[^>]*class=["'][^"']*\bover\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi, '!($1)');
    if (next === s) break;
    s = next;
  }
  // Convert LaTeX \overline{X} or \bar{X}
  s = s.replace(/\\(?:overline|bar)\{([^{}]+)\}/g, '!($1)');
  s = s.replace(/\\cdot/g, '*');
  s = s.replace(/\\oplus/g, '^');
  s = s.replace(/\\neg|\\lnot/g, '!');
  // Strip remaining HTML tags
  s = decodeHtmlEntities(s.replace(/<[^>]+>/g, ' '));
  // Normalize Unicode math operators & words
  s = s
    .replace(/\bNAND\b/gi, ' NAND ')
    .replace(/\bNOR\b/gi, ' NOR ')
    .replace(/\bXNOR\b/gi, ' XNOR ')
    .replace(/\bXOR\b/gi, ' ^ ')
    .replace(/\bAND\b/gi, ' * ')
    .replace(/\bOR\b/gi, ' + ')
    .replace(/\bNOT\b/gi, ' ! ')
    .replace(/[·•×⋅]/g, '*')
    .replace(/⊕/g, '^')
    .replace(/[¬]/g, '!')
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

/** Normalize radix label to canonical code: bin|oct|dec|hex|gray|bcd|xs3 */
export function normalizeRadix(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  if (['2', 'bin', 'binary', 'nhị phân', 'nhi phan', 'hệ 2', 'he 2'].includes(s)) return 'bin';
  if (['8', 'oct', 'octal', 'bát phân', 'bat phan', 'hệ 8', 'he 8'].includes(s)) return 'oct';
  if (['10', 'dec', 'decimal', 'thập phân', 'thap phan', 'hệ 10', 'he 10'].includes(s)) return 'dec';
  if (['16', 'hex', 'hexadecimal', 'thập lục phân', 'thap luc phan', 'hệ 16', 'he 16'].includes(s)) return 'hex';
  if (['gray', 'mã gray', 'ma gray'].includes(s)) return 'gray';
  if (['bcd', '8421', 'bcd 8421', 'mã bcd', 'ma bcd'].includes(s)) return 'bcd';
  if (['xs3', 'excess-3', 'excess3', 'quá 3', 'qua 3'].includes(s)) return 'xs3';
  return null;
}

/** Validate string digits for a given canonical radix */
export function isValidForRadix(value, radix) {
  const raw = String(value ?? '').trim();
  if (!raw) return false;
  const compact = raw.replace(/[\s_]+/g, '');

  switch (radix) {
    case 'bin':
      return /^[01]+(?:\.[01]+)?$/.test(compact.replace(/^0b/i, ''));
    case 'oct':
      return /^[0-7]+(?:\.[0-7]+)?$/.test(compact.replace(/^0o/i, ''));
    case 'dec':
      return /^[0-9]+(?:\.[0-9]+)?$/.test(compact);
    case 'hex':
      return /^[0-9a-fA-F]+(?:\.[0-9a-fA-F]+)?$/.test(compact.replace(/^0x/i, ''));
    case 'gray':
      return /^[01]+$/.test(compact);
    case 'bcd': {
      const bits = compact;
      if (!/^[01]+$/.test(bits) || bits.length % 4 !== 0) return false;
      for (let i = 0; i < bits.length; i += 4) {
        if (parseInt(bits.slice(i, i + 4), 2) > 9) return false;
      }
      return true;
    }
    case 'xs3': {
      const bits = compact;
      if (!/^[01]+$/.test(bits) || bits.length % 4 !== 0) return false;
      for (let i = 0; i < bits.length; i += 4) {
        const v = parseInt(bits.slice(i, i + 4), 2);
        if (v < 3 || v > 12) return false;
      }
      return true;
    }
    default:
      return false;
  }
}

/** Parse positive integer or fractional number from base 2/8/10/16 */
function parseBaseNumber(str, base) {
  let clean = String(str).trim().replace(/[\s_]+/g, '');
  if (base === 2) clean = clean.replace(/^0b/i, '');
  if (base === 8) clean = clean.replace(/^0o/i, '');
  if (base === 16) clean = clean.replace(/^0x/i, '');

  const parts = clean.split('.');
  if (parts.length > 2) return null;
  const intVal = parseInt(parts[0], base);
  if (!Number.isFinite(intVal)) return null;

  if (parts.length === 1) {
    return { isFraction: false, intVal, numVal: intVal, bitLen: parts[0].length };
  }
  let frac = 0;
  for (let i = 0; i < parts[1].length; i++) {
    const d = parseInt(parts[1][i], base);
    if (!Number.isFinite(d)) return null;
    frac += d / Math.pow(base, i + 1);
  }
  return { isFraction: true, intVal, numVal: intVal + frac, bitLen: parts[0].length };
}

/** Format fractional decimal value in target base (up to 8 fractional digits) */
function formatBaseFraction(numVal, base, maxFracDigits = 8) {
  const intPart = Math.floor(numVal);
  let frac = numVal - intPart;
  const intStr = intPart.toString(base).toUpperCase();
  if (frac < 1e-12) return intStr;

  let fracStr = '';
  for (let i = 0; i < maxFracDigits && frac > 1e-10; i++) {
    frac *= base;
    const d = Math.floor(frac + 1e-12);
    fracStr += d.toString(base).toUpperCase();
    frac -= d;
  }
  return fracStr ? `${intStr}.${fracStr}` : intStr;
}

/** Convert between bin, oct, dec, hex, gray, bcd, xs3 */
export function convertRadix(value, fromRadix, toRadix) {
  const from = normalizeRadix(fromRadix);
  const to = normalizeRadix(toRadix);
  if (!from || !to || !isValidForRadix(value, from)) return null;

  const baseOf = { bin: 2, oct: 8, dec: 10, hex: 16 };
  const compact = String(value).trim().replace(/[\s_]+/g, '');

  // Handle Gray <-> Binary directly to preserve bit width
  if (from === 'bin' && to === 'gray') {
    const cleanBin = compact.replace(/^0b/i, '');
    return LogicCore ? LogicCore.binToGray(cleanBin) : null;
  }
  if (from === 'gray' && to === 'bin') {
    return LogicCore ? LogicCore.grayToBin(compact) : null;
  }

  // Convert source to numeric value
  let decInt = null;
  let numVal = null;
  let isFraction = false;

  if (baseOf[from]) {
    const parsed = parseBaseNumber(compact, baseOf[from]);
    if (!parsed) return null;
    decInt = parsed.intVal;
    numVal = parsed.numVal;
    isFraction = parsed.isFraction;
  } else if (from === 'gray') {
    const binStr = LogicCore ? LogicCore.grayToBin(compact) : null;
    if (!binStr) return null;
    decInt = parseInt(binStr, 2);
    numVal = decInt;
  } else if (from === 'bcd') {
    let decStr = '';
    for (let i = 0; i < compact.length; i += 4) {
      decStr += String(parseInt(compact.slice(i, i + 4), 2));
    }
    decInt = parseInt(decStr, 10);
    numVal = decInt;
  } else if (from === 'xs3') {
    let decStr = '';
    for (let i = 0; i < compact.length; i += 4) {
      decStr += String(parseInt(compact.slice(i, i + 4), 2) - 3);
    }
    decInt = parseInt(decStr, 10);
    numVal = decInt;
  }

  if (numVal === null) return null;

  if (baseOf[to]) {
    return isFraction
      ? formatBaseFraction(numVal, baseOf[to])
      : decInt.toString(baseOf[to]).toUpperCase();
  }
  if (to === 'gray') {
    const binStr = decInt.toString(2);
    return LogicCore ? LogicCore.binToGray(binStr) : null;
  }
  if (to === 'bcd') {
    return LogicCore ? LogicCore.toBCD(decInt) : null;
  }
  if (to === 'xs3') {
    return LogicCore ? LogicCore.toXS3(decInt) : null;
  }
  return null;
}

/** Normalize an answer string for numeric/radix comparison (strips subscripts, base labels, HTML) */
function extractComparableTokens(answerHtml, radix) {
  let plain = decodeHtmlEntities(String(answerHtml || '').replace(/<[^>]+>/g, ''));
  // Convert Unicode subscript digits to ASCII markers or strip trailing base subscripts
  plain = plain.replace(/[\u2080-\u2089]+/g, (sub) => {
    const ascii = sub.replace(/[\u2080-\u2089]/g, (c) => String(c.charCodeAt(0) - 0x2080));
    return `_${ascii}`;
  });
  plain = plain.replace(/\\(\(|\))|\$/g, '');
  // Strip base wrappers like (10110)_2, 10110_2, 10110(2), 10110 (hệ 10), 0x1A, 0b101
  const stripped = plain
    .replace(/\(([^()]+)\)\s*_?\s*(?:2|8|10|16|bin|oct|dec|hex|gray|bcd)/gi, '$1')
    .replace(/\b(?:hệ|base)\s*(?:2|8|10|16)\b/gi, '')
    .replace(/\(\s*(?:nhị phân|bát phân|thập phân|thập lục phân|gray|bcd|xs3)\s*\)/gi, '')
    .replace(/[_]\s*(?:2|8|10|16)\b/g, '')
    .replace(/0[xX]([0-9a-fA-F]+)/g, '$1')
    .replace(/0[bB]([01]+)/g, '$1')
    .replace(/0[oO]([0-7]+)/g, '$1')
    .trim();

  const compact = stripped.replace(/\s+/g, '').toUpperCase();
  const compactNoLeadZero =
    radix === 'bin' || radix === 'oct' || radix === 'dec' || radix === 'hex'
      ? compact.replace(/^0+(?=[0-9A-F])/, '')
      : compact;

  return { raw: plain.trim().toUpperCase(), compact, compactNoLeadZero };
}

function answersMatchRadix(optionText, expected, toRadix) {
  const expCompact = String(expected).replace(/\s+/g, '').toUpperCase();
  const expNoZero =
    toRadix === 'bin' || toRadix === 'oct' || toRadix === 'dec' || toRadix === 'hex'
      ? expCompact.replace(/^0+(?=[0-9A-F])/, '')
      : expCompact;

  const cand = extractComparableTokens(optionText, toRadix);
  if (cand.compact === expCompact || cand.compactNoLeadZero === expNoZero) return true;

  // Also check if exact token appears isolated inside a sentence like "Kết quả là 10110"
  const escaped = expNoZero.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tokenRe = new RegExp(`(^|[^0-9A-F])0*${escaped}([^0-9A-F]|$)`, 'i');
  if (tokenRe.test(cand.compact)) return true;

  // For fractional numbers compare numerically within 1e-4
  const baseMap = { bin: 2, oct: 8, dec: 10, hex: 16 };
  if (baseMap[toRadix] && expCompact.includes('.')) {
    const pExp = parseBaseNumber(expCompact, baseMap[toRadix]);
    const pCand = parseBaseNumber(cand.compact, baseMap[toRadix]);
    if (pExp && pCand && Math.abs(pExp.numVal - pCand.numVal) < 1e-3) return true;
  }

  return false;
}

/** Check whether two Boolean expressions are truth-table equivalent on all non-DC minterms */
function areExpressionsEquivalentOnKmap(exprStr, vars, varNames, onesSet, dcsSet) {
  if (!LogicCore) return true;
  const normalized = normalizeBooleanHtmlToExpr(exprStr);
  const ast = LogicCore.parseBooleanExpr(normalized);
  const names = Array.isArray(varNames) && varNames.length >= vars
    ? varNames
    : ['A', 'B', 'C', 'D'].slice(0, vars);

  const total = 1 << vars;
  for (let m = 0; m < total; m++) {
    if (dcsSet.has(m)) continue;
    const env = {};
    for (let i = 0; i < vars; i++) {
      const bit = (m >> (vars - 1 - i)) & 1;
      env[names[i].toUpperCase()] = bit;
    }
    const got = LogicCore.evalBooleanAst(ast, env);
    const expected = onesSet.has(m) ? 1 : 0;
    if (got !== expected) {
      return { ok: false, failedMinterm: m, env, expected, got };
    }
  }
  return { ok: true };
}

/** Compute next state Q(t+1) for standard Flip-Flops (SR/RS, JK, D, T) */
function computeFlipFlopNextState(ffType, inputs, qCurr) {
  const ff = String(ffType || '').toUpperCase().trim();
  const q = Number(qCurr) ? 1 : 0;
  const inp = {};
  for (const [k, v] of Object.entries(inputs || {})) {
    inp[k.toUpperCase()] = Number(v) ? 1 : 0;
  }

  if (ff === 'D') return inp.D;
  if (ff === 'T') return inp.T ? (q ^ 1) : q;
  if (ff === 'JK') {
    const j = inp.J ?? 0;
    const k = inp.K ?? 0;
    if (j === 0 && k === 0) return q;
    if (j === 0 && k === 1) return 0;
    if (j === 1 && k === 0) return 1;
    return q ^ 1;
  }
  if (ff === 'SR' || ff === 'RS') {
    const s = inp.S ?? 0;
    const r = inp.R ?? 0;
    if (s === 0 && r === 0) return q;
    if (s === 0 && r === 1) return 0;
    if (s === 1 && r === 0) return 1;
    return 'INVALID';
  }
  return null;
}

/** Auto-detect unambiguous radix conversion questions in quiz text */
function detectRadixQuiz(questionHtml) {
  let q = decodeHtmlEntities(String(questionHtml || '').replace(/<[^>]+>/g, ''));
  // Convert Unicode subscripts ₂ ₈ ₁₀ ₁₆ to _2 _8 _10 _16
  q = q.replace(/[\u2080-\u2089]+/g, (sub) => {
    const ascii = sub.replace(/[\u2080-\u2089]/g, (c) => String(c.charCodeAt(0) - 0x2080));
    return `_${ascii}`;
  });
  q = q.replace(/\\(\(|\))|\$/g, '').replace(/\s+/g, ' ').trim();

  // Pattern 1: "(10110)_2" or "10110_2" ... "= ?_10" / "sang hệ 10" / "sang thập phân"
  const explicitBaseVal = q.match(/(?:\(([0-9A-Fa-f.]+)\)|([0-9A-Fa-f.]+))\s*_\s*(2|8|10|16)\b/);
  const hexPrefixVal = !explicitBaseVal ? q.match(/\b0[xX]([0-9A-Fa-f]+)\b/) : null;
  const binPrefixVal = !explicitBaseVal && !hexPrefixVal ? q.match(/\b0[bB]([01]+)\b/) : null;

  let value = null;
  let fromRadix = null;
  let rest = q;

  if (explicitBaseVal) {
    value = explicitBaseVal[1] || explicitBaseVal[2];
    fromRadix = normalizeRadix(explicitBaseVal[3]);
    rest = q.slice(explicitBaseVal.index + explicitBaseVal[0].length);
  } else if (hexPrefixVal) {
    value = hexPrefixVal[1];
    fromRadix = 'hex';
    rest = q.slice(hexPrefixVal.index + hexPrefixVal[0].length);
  } else if (binPrefixVal) {
    value = binPrefixVal[1];
    fromRadix = 'bin';
    rest = q.slice(binPrefixVal.index + binPrefixVal[0].length);
  } else {
    // Pattern 2: "số nhị phân 10110" / "số thập phân 25" / "số bát phân 37" / "số thập lục phân 2A"
    const verbal = q.match(
      /\b(?:nhị phân|bát phân|thập phân|thập lục phân|hệ\s*(?:2|8|10|16)|binary|octal|decimal|hex(?:adecimal)?|gray)\s+([0-9A-Fa-f]+(?:\.[0-9A-Fa-f]+)?)\b/i
    );
    if (verbal) {
      const labelMatch = verbal[0].slice(0, verbal[0].length - verbal[1].length).trim();
      fromRadix = normalizeRadix(labelMatch);
      value = verbal[1];
      rest = q.slice(verbal.index + verbal[0].length);
    }
  }

  if (!value || !fromRadix || !isValidForRadix(value, fromRadix)) return null;

  // Detect target radix in remaining text
  let toRadix = null;
  const targetSub = rest.match(/\?\s*_\s*(2|8|10|16)\b/);
  if (targetSub) {
    toRadix = normalizeRadix(targetSub[1]);
  } else {
    const targetVerbal = rest.match(
      /(?:sang|thành|trong|to|in|=)\s+(?:số\s+|mã\s+|hệ\s+đếm\s+|hệ\s+)?(nhị phân|bát phân|thập phân|thập lục phân|hệ\s*(?:2|8|10|16)|binary|octal|decimal|hex(?:adecimal)?|gray|bcd(?:\s*8421)?|excess-?3|xs3)\b/i
    );
    if (targetVerbal) {
      toRadix = normalizeRadix(targetVerbal[1]);
    }
  }

  if (!toRadix || toRadix === fromRadix) return null;
  return { from: fromRadix, to: toRadix, value };
}

/** Verify a single K-map widget config */
function verifyKmap(cfg, label, errors, checks) {
  const vars = Number(cfg.vars);
  if (![2, 3, 4].includes(vars)) {
    errors.push(`${label}: K-map "vars" must be 2, 3, or 4 (got ${JSON.stringify(cfg.vars)}).`);
    return;
  }

  const maxIdx = (1 << vars) - 1;
  const parseStrictIndices = (raw, fieldName) => {
    if (raw === undefined || raw === null || raw === '') return [];
    const arr = Array.isArray(raw) ? raw : String(raw).split(',').map((x) => x.trim()).filter(Boolean);
    const out = [];
    for (const item of arr) {
      const n = typeof item === 'number' ? item : (/^-?\d+$/.test(String(item).trim()) ? parseInt(String(item).trim(), 10) : NaN);
      if (!Number.isInteger(n) || n < 0 || n > maxIdx) {
        errors.push(`${label}: ${fieldName} index ${JSON.stringify(item)} out of range [0, ${maxIdx}] for ${vars} variables.`);
      } else {
        out.push(n);
      }
    }
    return out;
  };

  const ones = parseStrictIndices(cfg.minterms ?? cfg.ones, 'minterms');
  const zeros = parseStrictIndices(cfg.maxterms ?? cfg.zeros, 'maxterms');
  const dcs = parseStrictIndices(cfg.dontCares ?? cfg.dontcares ?? cfg.dc, 'dontCares');

  const onesSet = new Set(ones);
  const zerosSet = new Set(zeros);
  const dcsSet = new Set(dcs);

  // Overlap checks
  for (const m of onesSet) {
    if (dcsSet.has(m)) {
      errors.push(`${label}: index ${m} appears in BOTH minterms/ones and dontCares.`);
    }
    if (zerosSet.has(m)) {
      errors.push(`${label}: index ${m} appears in BOTH minterms/ones and maxterms/zeros.`);
    }
  }
  for (const m of zerosSet) {
    if (dcsSet.has(m)) {
      errors.push(`${label}: index ${m} appears in BOTH maxterms/zeros and dontCares.`);
    }
  }

  const totalCells = 1 << vars;
  const mode = String(cfg.mode || (zeros.length > 0 && ones.length === 0 ? 'pos' : 'sop')).toLowerCase();

  let effectiveOnes = ones;
  let effectiveZeros = zeros;
  if (mode === 'pos' && ones.length === 0) {
    effectiveOnes = [];
    for (let i = 0; i < totalCells; i++) {
      if (!zerosSet.has(i) && !dcsSet.has(i)) effectiveOnes.push(i);
    }
  } else if (zeros.length === 0) {
    effectiveZeros = [];
    for (let i = 0; i < totalCells; i++) {
      if (!onesSet.has(i) && !dcsSet.has(i)) effectiveZeros.push(i);
    }
  }

  const varNames = Array.isArray(cfg.varNames) ? cfg.varNames : ['A', 'B', 'C', 'D'].slice(0, vars);
  let sopExpr = null;
  let posExpr = null;
  if (QuineMcCluskey) {
    sopExpr = QuineMcCluskey.solveSOP(effectiveOnes, dcs, vars, varNames).expr;
    posExpr = QuineMcCluskey.solvePOS(effectiveZeros, dcs, vars, varNames).expr;
  }

  const expectedExpr = cfg.expected || cfg.answer || cfg.solution || cfg.expression;
  if (expectedExpr && LogicCore) {
    const eq = areExpressionsEquivalentOnKmap(expectedExpr, vars, varNames, new Set(effectiveOnes), dcsSet);
    if (!eq.ok) {
      errors.push(
        `${label}: provided expression "${expectedExpr}" does NOT match K-map at minterm m${eq.failedMinterm} (expected ${eq.expected}, got ${eq.got}; canonical SOP=${sopExpr}, POS=${posExpr}).`
      );
    }
  }

  checks.push({
    kind: 'kmap',
    label,
    vars,
    mode,
    canonicalSOP: sopExpr,
    canonicalPOS: posExpr
  });
}

/** Verify <table class="truth-table"> elements inside a leaf <section> */
function verifyTruthTablesInSection(sec, slideNum, errors, checks) {
  if (!LogicCore) return;

  const secAttrs = parseTagAttrs(sec.attrs || '');
  const secVerifyExpr = secAttrs['data-verify-expr'] ? decodeHtmlEntities(secAttrs['data-verify-expr']) : null;

  for (const tblMatch of sec.innerHtml.matchAll(/<table\b([^>]*)>([\s\S]*?)<\/table>/gi)) {
    const tblAttrs = parseTagAttrs(tblMatch[1]);
    const classes = (tblAttrs.class || '').split(/\s+/);
    if (!classes.includes('truth-table')) continue;

    // Determine paired expression
    let exprRaw = tblAttrs['data-verify-expr']
      ? decodeHtmlEntities(tblAttrs['data-verify-expr'])
      : secVerifyExpr;

    if (!exprRaw) {
      // Look for detectable `Y = ...` or `F = ...` outside the table in the same section
      const secWithoutTable = sec.innerHtml.replace(tblMatch[0], '');
      const exprMatch = secWithoutTable.match(
        /\b([YFQ])\s*=\s*([^<;\n]+?(?:<span\b[^>]*class=["'][^"']*\bover\b[^"']*["'][^>]*>[\s\S]*?<\/span>[^<;\n]*)*)(?=<\/|;|,|\s{2,}|$)/i
      );
      if (exprMatch) {
        exprRaw = exprMatch[2];
      }
    }

    if (!exprRaw) continue;

    const normalizedExpr = normalizeBooleanHtmlToExpr(exprRaw);
    const ast = LogicCore.parseBooleanExpr(normalizedExpr);
    const astVars = LogicCore.extractVars(ast);
    if (astVars.length === 0) continue;

    // Parse table rows
    const rows = [];
    for (const trMatch of tblMatch[2].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [];
      for (const cellMatch of trMatch[1].matchAll(/<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)) {
        cells.push(decodeHtmlEntities(cellMatch[1].replace(/<[^>]+>/g, '')).trim());
      }
      if (cells.length > 0) rows.push(cells);
    }
    if (rows.length < 2) continue;

    const headers = rows[0].map((h) => h.replace(/\s+/g, '').toUpperCase());
    const inputColMap = {};
    for (const v of astVars) {
      const idx = headers.indexOf(v.toUpperCase());
      if (idx !== -1) inputColMap[v] = idx;
    }
    if (Object.keys(inputColMap).length !== astVars.length) continue;

    // Identify output column (Y, F, Q, or last column)
    let outIdx = headers.findIndex((h) => ['Y', 'F', 'Q', 'OUT', 'OUTPUT'].includes(h) || /^[YFQ]=/.test(h));
    if (outIdx === -1) outIdx = headers.length - 1;
    if (Object.values(inputColMap).includes(outIdx)) continue;

    let rowsVerified = 0;
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      if (row.length <= outIdx) continue;
      const env = {};
      let validBinaryRow = true;
      for (const [v, cIdx] of Object.entries(inputColMap)) {
        const cellVal = row[cIdx];
        if (cellVal !== '0' && cellVal !== '1') {
          validBinaryRow = false;
          break;
        }
        env[v] = parseInt(cellVal, 10);
      }
      const outCell = row[outIdx];
      if (!validBinaryRow || (outCell !== '0' && outCell !== '1')) continue;

      rowsVerified++;
      const expected = LogicCore.evalBooleanAst(ast, env);
      const actual = parseInt(outCell, 10);
      if (expected !== actual) {
        errors.push(
          `Slide #${slideNum} truth-table row ${r} (${JSON.stringify(env)}) for expr "${normalizedExpr}": table has ${actual}, expected ${expected}.`
        );
      }
    }

    checks.push({
      kind: 'truth-table',
      slide: slideNum,
      expr: normalizedExpr,
      rowsVerified
    });
  }
}

/** Verify conversion-exercise widget */
function verifyConversionExercise(cfg, label, errors, checks) {
  let fromRaw = cfg.from ?? cfg.fromBase ?? cfg.sourceBase ?? cfg.baseFrom;
  let toRaw = cfg.to ?? cfg.toBase ?? cfg.targetBase ?? cfg.baseTo;
  if ((fromRaw === undefined || toRaw === undefined) && typeof cfg.type === 'string') {
    const typeMatch = cfg.type.trim().match(/^([a-z0-9]+)2([a-z0-9]+)$/i);
    if (typeMatch) {
      if (fromRaw === undefined) fromRaw = typeMatch[1];
      if (toRaw === undefined) toRaw = typeMatch[2];
    }
  }
  const val = cfg.value ?? cfg.input ?? cfg.number;

  const from = normalizeRadix(fromRaw);
  const to = toRaw !== undefined ? normalizeRadix(toRaw) : null;

  if (!from) {
    if (fromRaw !== undefined) {
      errors.push(`${label}: unrecognized source radix ${JSON.stringify(fromRaw)}.`);
    }
    return;
  }

  if (val !== undefined && val !== null && String(val).trim() !== '') {
    if (!isValidForRadix(val, from)) {
      errors.push(`${label}: value "${val}" is NOT valid for source radix "${from}".`);
      return;
    }

    const expectedVal = to ? convertRadix(val, from, to) : null;
    const providedAnswer = cfg.answer ?? cfg.expected;
    if (providedAnswer !== undefined && expectedVal !== null) {
      if (!answersMatchRadix(String(providedAnswer), expectedVal, to)) {
        errors.push(
          `${label}: provided answer "${providedAnswer}" does not match ${val} (${from} -> ${to}) = "${expectedVal}".`
        );
      }
    }
    checks.push({ kind: 'conversion-exercise', label, from, to, value: String(val), expected: expectedVal });
  }
}

/** Verify a quiz's answer against explicit `verify` metadata or auto-detected radix conversion */
function verifyQuizLogic(cfg, label, errors, checks) {
  if (!cfg || typeof cfg !== 'object') return;
  const type = String(cfg.type || 'mcq').toLowerCase();

  let markedAnswer = null;
  if (type === 'mcq' && Array.isArray(cfg.options) && Number.isInteger(cfg.correct)) {
    markedAnswer = cfg.options[cfg.correct];
  } else if (type === 'fill') {
    markedAnswer = Array.isArray(cfg.answers) && cfg.answers.length > 0 ? cfg.answers[0] : cfg.correct;
  } else if (type === 'tf') {
    const opts = Array.isArray(cfg.options) && cfg.options.length === 2 ? cfg.options : ['Đúng', 'Sai'];
    const idx = typeof cfg.correct === 'boolean' ? (cfg.correct ? 0 : 1) : cfg.correct;
    markedAnswer = opts[idx];
  }

  if (markedAnswer === undefined || markedAnswer === null) return;
  const ansStr = String(markedAnswer);

  // Case 1: Explicit `verify` object
  if (cfg.verify && typeof cfg.verify === 'object') {
    const v = cfg.verify;
    const kind = String(v.kind || '').toLowerCase();

    if (kind === 'gate' && LogicCore) {
      const expected = String(LogicCore.computeGate(v.gate, v.inputs));
      const cleanAns = decodeHtmlEntities(ansStr.replace(/<[^>]+>/g, '')).trim();
      if (!new RegExp(`(^|[^0-9])${expected}([^0-9]|$)`).test(cleanAns)) {
        errors.push(`${label} [verify:gate]: ${v.gate}(${JSON.stringify(v.inputs)}) = ${expected}, but marked answer is "${cleanAns}".`);
      }
      checks.push({ kind: 'quiz:gate', label, expected });
      return;
    }

    if (kind === 'radix') {
      const from = normalizeRadix(v.from);
      const to = normalizeRadix(v.to);
      const expected = convertRadix(v.value, from, to);
      if (expected === null) {
        errors.push(`${label} [verify:radix]: invalid conversion spec ${JSON.stringify(v)}.`);
      } else if (!answersMatchRadix(ansStr, expected, to)) {
        errors.push(`${label} [verify:radix]: ${v.value} (${from}->${to}) = "${expected}", but marked answer is "${ansStr}".`);
      }
      checks.push({ kind: 'quiz:radix', label, from, to, value: v.value, expected });
      return;
    }

    if (kind === 'expr' && LogicCore) {
      const ast = LogicCore.parseBooleanExpr(normalizeBooleanHtmlToExpr(v.expr));
      const expected = String(LogicCore.evalBooleanAst(ast, v.inputs || {}));
      const cleanAns = decodeHtmlEntities(ansStr.replace(/<[^>]+>/g, '')).trim();
      if (!new RegExp(`(^|[^0-9])${expected}([^0-9]|$)`).test(cleanAns)) {
        errors.push(`${label} [verify:expr]: ${v.expr} at ${JSON.stringify(v.inputs)} = ${expected}, but marked answer is "${cleanAns}".`);
      }
      checks.push({ kind: 'quiz:expr', label, expr: v.expr, expected });
      return;
    }

    if (kind === 'kmap' && LogicCore) {
      const vars = Number(v.vars);
      const dcsSet = new Set(v.dontCares || []);
      let onesSet;
      if (Array.isArray(v.minterms || v.ones)) {
        onesSet = new Set(v.minterms || v.ones);
      } else if (Array.isArray(v.maxterms || v.zeros)) {
        const zerosSet = new Set(v.maxterms || v.zeros);
        onesSet = new Set();
        for (let m = 0; m < (1 << vars); m++) {
          if (!zerosSet.has(m) && !dcsSet.has(m)) onesSet.add(m);
        }
      } else {
        onesSet = new Set();
      }
      const eq = areExpressionsEquivalentOnKmap(ansStr, vars, v.varNames, onesSet, dcsSet);
      if (!eq.ok) {
        errors.push(
          `${label} [verify:kmap]: marked answer "${ansStr}" fails truth-table equivalence at m${eq.failedMinterm} (expected ${eq.expected}, got ${eq.got}).`
        );
      }
      checks.push({ kind: 'quiz:kmap', label, vars });
      return;
    }

    if (kind === 'ff') {
      const expected = computeFlipFlopNextState(v.ff, v.inputs, v.q);
      const cleanAns = decodeHtmlEntities(ansStr.replace(/<[^>]+>/g, '')).trim().toLowerCase();
      if (expected === 'INVALID') {
        if (!/cấm|không xác định|invalid|forbidden|tránh/.test(cleanAns)) {
          errors.push(`${label} [verify:ff]: ${v.ff}(${JSON.stringify(v.inputs)}, Q=${v.q}) is INVALID/Cấm, but marked answer is "${ansStr}".`);
        }
      } else if (expected !== null) {
        if (!new RegExp(`(^|[^0-9])${expected}([^0-9]|$)`).test(cleanAns)) {
          errors.push(`${label} [verify:ff]: ${v.ff}(${JSON.stringify(v.inputs)}, Q=${v.q}) -> Q(t+1) = ${expected}, but marked answer is "${ansStr}".`);
        }
      }
      checks.push({ kind: 'quiz:ff', label, ff: v.ff, expected });
      return;
    }
  }

  // Case 2: Auto-detect radix conversion quiz question
  if (cfg.question) {
    const detected = detectRadixQuiz(cfg.question);
    if (detected) {
      const expected = convertRadix(detected.value, detected.from, detected.to);
      if (expected !== null) {
        if (!answersMatchRadix(ansStr, expected, detected.to)) {
          errors.push(
            `${label} [auto-radix]: "${detected.value}" (${detected.from} -> ${detected.to}) = "${expected}", but marked answer is "${ansStr}".`
          );
        }
        checks.push({
          kind: 'quiz:auto-radix',
          label,
          from: detected.from,
          to: detected.to,
          value: detected.value,
          expected
        });
      }
    }
  }
}

/**
 * Run all logic verifications on an HTML deck.
 * @param {string} html
 */
export function checkDeckLogic(html) {
  const errors = [];
  const checks = [];

  const htmlNoBodies = stripScriptAndStyleBodies(html);
  const htmlNoComments = htmlNoBodies.replace(/<!--[\s\S]*?-->/g, '');
  const sections = extractLeafSections(htmlNoBodies);

  // 1. Scan widgets globally (kmap, conversion-exercise, quiz) + legacy adapters
  let kmapCount = 0;
  let convCount = 0;
  let quizCount = 0;

  for (const m of htmlNoComments.matchAll(OPEN_TAG_RE)) {
    const attrs = parseTagAttrs(m[2]);
    const wName = (attrs['data-widget'] || '').trim();
    const classes = (attrs.class || '').split(/\s+/).filter(Boolean);

    let cfg = null;
    if (attrs['data-config'] !== undefined) {
      try {
        cfg = JSON.parse(decodeHtmlEntities(attrs['data-config']));
      } catch {
        // JSON syntax errors are reported by validate.mjs
        continue;
      }
    }

    if (wName === 'kmap' && cfg) {
      kmapCount++;
      verifyKmap(cfg, `KMap #${kmapCount}`, errors, checks);
    } else if (!wName && classes.includes('karnaugh-map')) {
      kmapCount++;
      verifyKmap(
        {
          vars: attrs['data-vars'] !== undefined ? Number(attrs['data-vars']) : 4,
          mode: attrs['data-mode'],
          minterms: attrs['data-minterms'] ?? attrs['data-ones'],
          maxterms: attrs['data-maxterms'] ?? attrs['data-zeros'],
          dontCares: attrs['data-dc'] ?? attrs['data-dontcares']
        },
        `Legacy KMap #${kmapCount}`,
        errors,
        checks
      );
    } else if (wName === 'conversion-exercise' && cfg) {
      convCount++;
      verifyConversionExercise(cfg, `ConversionExercise #${convCount}`, errors, checks);
    } else if (!wName && classes.includes('conversion-exercise')) {
      convCount++;
      verifyConversionExercise(
        {
          type: attrs['data-type'],
          from: attrs['data-from'],
          to: attrs['data-to'],
          value: attrs['data-value'],
          answer: attrs['data-answer']
        },
        `Legacy ConversionExercise #${convCount}`,
        errors,
        checks
      );
    } else if (wName === 'quiz' && cfg) {
      quizCount++;
      verifyQuizLogic(cfg, `Quiz #${quizCount}`, errors, checks);
    } else if (!wName && classes.includes('quiz') && attrs['data-question']) {
      quizCount++;
      let opts = [];
      try {
        opts = JSON.parse(decodeHtmlEntities(attrs['data-options'] || '[]'));
      } catch {
        opts = [];
      }
      const legacyType = (attrs['data-type'] || 'mcq').toLowerCase();
      verifyQuizLogic(
        {
          type: legacyType,
          question: decodeHtmlEntities(attrs['data-question'] || ''),
          options: opts,
          correct: legacyType === 'fill' ? (attrs['data-answer'] || attrs['data-correct']) : parseInt(attrs['data-correct'] || '0', 10)
        },
        `Legacy Quiz #${quizCount}`,
        errors,
        checks
      );
    }
  }

  // 2. Verify <table class="truth-table"> in each leaf <section>
  sections.forEach((sec, idx) => {
    verifyTruthTablesInSection(sec, idx + 1, errors, checks);
  });

  return {
    ok: errors.length === 0,
    enginesLoaded: {
      LogicCore: Boolean(LogicCore),
      QuineMcCluskey: Boolean(QuineMcCluskey)
    },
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
    console.log(`[check_logic] ${status} — ${path.basename(absDeck)} (${report.checksCount} check(s), ${report.errors.length} error(s))`);
    for (const e of report.errors) console.error(`  [ERROR] ${e}`);
  }

  process.exit(report.ok ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli();
}
