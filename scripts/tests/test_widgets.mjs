/**
 * Unit test suite for Digital Electronics (dtso) v5 widgets & pure logic modules.
 * Run with: node --test scripts/tests/test_widgets.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const DTSO_DIR = path.join(ROOT, 'runtime', 'js', 'widgets', 'dtso');
const UNIVERSAL_DIR = path.join(ROOT, 'runtime', 'js', 'widgets', 'universal');
const CORE_DIR = path.join(ROOT, 'runtime', 'js', 'core');
const REGISTRY_PATH = path.join(CORE_DIR, 'registry.js');

const ALL_UNIVERSAL_FILES = [
  'math-expr.js',
  'match-order.js',
  'diagram-hotspot.js',
  'branching-scenario.js',
  'parametric-plot.js'
];

const ALL_DTSO_FILES = [
  'logic-core.js',
  'quine-mccluskey.js',
  'karnaugh-map.js',
  'gate-simulator.js',
  'timing-diagram.js',
  'circuit-builder.js',
  'combined-circuit.js',
  'number-converter.js',
  'code-converter.js',
  'boolean-algebra.js',
  'ic-pinout.js',
  'gate-conversion.js',
  'conversion-exercise.js',
  'gate-exercise.js',
  'ff-simulator.js',
  'counter-simulator.js'
];

// Load unified registry, core, universal, and all 16 dtso widget files (browser-equivalent global load)
await import(pathToFileURL(REGISTRY_PATH).href);
for (const coreFile of ['quiz-engine.js', 'random-picker.js']) {
  const fullPath = path.join(CORE_DIR, coreFile);
  if (fs.existsSync(fullPath)) {
    await import(pathToFileURL(fullPath).href);
  }
}
for (const uFile of ALL_UNIVERSAL_FILES) {
  await import(pathToFileURL(path.join(UNIVERSAL_DIR, uFile)).href);
}
for (const fname of ALL_DTSO_FILES) {
  await import(pathToFileURL(path.join(DTSO_DIR, fname)).href);
}

const EduWidgets = globalThis.EduWidgets;
const EduMathExpr = globalThis.EduMathExpr;
const LogicCore = EduWidgets.LogicCore;
const QuineMcCluskey = EduWidgets.QuineMcCluskey;
const FFLogic = EduWidgets.FFLogic;
const CounterLogic = EduWidgets.CounterLogic;

/** Load a file in an isolated CommonJS sandbox to verify UMD `module.exports` */
function loadAsCommonJS(filePath) {
  const code = fs.readFileSync(filePath, 'utf8');
  const mod = { exports: {} };
  const sandbox = {
    module: mod,
    exports: mod.exports,
    console,
    BigInt
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: filePath });
  return { exports: mod.exports, root: sandbox };
}

/** Deterministic PRNG (Mulberry32) for reproducible randomized verification */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function popcount32(x) {
  let v = x >>> 0;
  let c = 0;
  while (v) {
    v &= (v - 1);
    c++;
  }
  return c;
}

/** Independent exact brute-force cover solver for verifying QuineMcCluskey.minimalCover */
function bruteForceMinimalCover(pis, targets, vars) {
  if (targets.length === 0) return { termCount: 0, totalLiterals: 0 };
  const T = targets.length;
  const fullMask = (1 << T) - 1;
  const piData = pis.map((pi) => {
    let cov = 0;
    for (let j = 0; j < T; j++) {
      if (QuineMcCluskey.covers(pi, targets[j])) cov |= (1 << j);
    }
    return { cov, lits: vars - popcount32(pi.mask) };
  }).filter((p) => p.cov !== 0);

  let bestTerms = Infinity;
  let bestLits = Infinity;

  // Recursive exact subset search (pruned only by strict bestTerms/bestLits)
  function dfs(idx, covered, count, lits) {
    if (covered === fullMask) {
      if (count < bestTerms || (count === bestTerms && lits < bestLits)) {
        bestTerms = count;
        bestLits = lits;
      }
      return;
    }
    if (count >= bestTerms) return;
    if (idx >= piData.length) return;

    // Check if remaining PIs can possibly cover the rest
    let unionRem = covered;
    for (let i = idx; i < piData.length; i++) unionRem |= piData[i].cov;
    if (unionRem !== fullMask) return;

    // Include piData[idx] if it covers at least one new target
    const nextCov = covered | piData[idx].cov;
    if (nextCov !== covered) {
      dfs(idx + 1, nextCov, count + 1, lits + piData[idx].lits);
    }
    // Exclude piData[idx]
    dfs(idx + 1, covered, count, lits);
  }

  dfs(0, 0, 0, 0);
  return { termCount: bestTerms, totalLiterals: bestLits };
}

/** Minimal DOM mock for mounting widget DOM verification in Node */
function createMiniDOM() {
  class MiniElement {
    constructor(tag) {
      this.tagName = String(tag).toUpperCase();
      this.children = [];
      this.attributes = {};
      this.dataset = {};
      this.style = {};
      this._textContent = '';
      this._innerHTML = '';
      this.listeners = {};
      this.parentElement = null;
      this.parentNode = null;
      this.isConnected = true;
      this.classList = {
        _set: new Set(),
        add: (...cls) => { cls.forEach((c) => this.classList._set.add(c)); this.attributes.class = [...this.classList._set].join(' '); },
        remove: (...cls) => { cls.forEach((c) => this.classList._set.delete(c)); this.attributes.class = [...this.classList._set].join(' '); },
        contains: (c) => this.classList._set.has(c),
        toggle: (c, force) => {
          const on = force === undefined ? !this.classList._set.has(c) : !!force;
          if (on) this.classList._set.add(c); else this.classList._set.delete(c);
          this.attributes.class = [...this.classList._set].join(' ');
        }
      };
    }
    set className(val) {
      this.classList._set = new Set(String(val || '').split(/\s+/).filter(Boolean));
      this.attributes.class = String(val || '');
    }
    get className() { return this.attributes.class || ''; }
    set textContent(val) { this._textContent = String(val); }
    get textContent() { return this._textContent; }
    set innerHTML(val) { this._innerHTML = String(val); this.children = []; }
    get innerHTML() { return this._innerHTML; }
    get firstChild() { return this.children[0] || null; }
    appendChild(child) {
      child.parentElement = this;
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    insertBefore(child, ref) {
      child.parentElement = this;
      child.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx < 0) this.children.push(child);
      else this.children.splice(idx, 0, child);
      return child;
    }
    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx >= 0) this.children.splice(idx, 1);
      child.parentElement = null;
      child.parentNode = null;
      return child;
    }
    setAttribute(k, v) {
      this.attributes[k] = String(v);
      if (k === 'class') this.className = String(v);
      if (k.startsWith('data-')) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        this.dataset[camel] = String(v);
      }
    }
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; }
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k); }
    addEventListener(ev, fn) {
      if (!this.listeners[ev]) this.listeners[ev] = [];
      this.listeners[ev].push(fn);
    }
    matches(selector) {
      return String(selector || '').split(',').some((part) => {
        const s = part.trim();
        if (!s) return false;
        let rest = s;
        const tagMatch = rest.match(/^([a-zA-Z][a-zA-Z0-9-]*)/);
        if (tagMatch) {
          if (this.tagName !== tagMatch[1].toUpperCase()) return false;
          rest = rest.slice(tagMatch[0].length);
        }
        const attrRe = /\[([a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]+)))?\]/g;
        let m;
        while ((m = attrRe.exec(rest)) !== null) {
          const attrName = m[1];
          const expected = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : m[4]);
          const actual = this.getAttribute(attrName);
          if (actual === null) return false;
          if (expected !== undefined && actual !== expected) return false;
        }
        rest = rest.replace(attrRe, '');
        const clsRe = /\.([a-zA-Z0-9_-]+)/g;
        while ((m = clsRe.exec(rest)) !== null) {
          if (!this.classList.contains(m[1])) return false;
        }
        return true;
      });
    }
    closest(selector) {
      let cur = this;
      while (cur) {
        if (cur.matches && cur.matches(selector)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    querySelectorAll(selector) {
      const out = [];
      const walk = (node) => {
        for (const ch of (node.children || [])) {
          if (ch.matches && ch.matches(selector)) out.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return out;
    }
    querySelector(selector) {
      const all = this.querySelectorAll(selector);
      return all.length > 0 ? all[0] : null;
    }
  }
  return {
    createElement: (tag) => new MiniElement(tag),
    createElementNS: (_ns, tag) => new MiniElement(tag)
  };
}

/* =========================================================================
 * 1. Architecture, IIFE Hygiene, UMD Exports & Canonical Registration Tests
 * ========================================================================= */

test('All 16 dtso files use IIFE wrapping with zero bare top-level class/let/const', () => {
  for (const fname of ALL_DTSO_FILES) {
    const src = fs.readFileSync(path.join(DTSO_DIR, fname), 'utf8');
    assert.match(
      src,
      /\(function\s*\(\s*root\s*\)\s*\{\s*['"]use strict['"];/,
      `${fname} must start with IIFE (function (root) { 'use strict';`
    );
    const lines = src.split('\n');
    for (let i = 0; i < lines.length; i++) {
      assert.doesNotMatch(
        lines[i],
        /^(class|let|const)\s+/,
        `${fname}:${i + 1} has bare top-level declaration: ${lines[i]}`
      );
    }
  }
});

test('All 17 canonical dtso widgets are registered on EduWidgets with complete metadata', () => {
  const expectedNames = [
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
  ];

  for (const name of expectedNames) {
    assert.equal(EduWidgets.has(name), true, `Widget "${name}" must be registered`);
    const meta = EduWidgets.getMeta(name);
    assert.ok(meta, `Widget "${name}" must have meta`);
    assert.equal(meta.group, 'dtso', `Widget "${name}" meta.group must be "dtso"`);
    assert.ok(typeof meta.title === 'string' && meta.title.length > 0, `Widget "${name}" needs title`);
    assert.ok(typeof meta.description === 'string' && meta.description.length > 0, `Widget "${name}" needs description`);
    assert.ok(meta.configExample !== undefined, `Widget "${name}" needs configExample`);
    assert.ok(meta.schema && typeof meta.schema === 'object', `Widget "${name}" needs meta.schema`);
  }

  // UMD + EduWidgets exports
  assert.equal(EduWidgets.LogicCore, LogicCore);
  assert.equal(EduWidgets.QuineMcCluskey, QuineMcCluskey);
  assert.equal(EduWidgets.FFLogic, FFLogic);
  assert.equal(EduWidgets.CounterLogic, CounterLogic);

  // Verify UMD module.exports in an isolated CommonJS sandbox
  const cjsLC = loadAsCommonJS(path.join(DTSO_DIR, 'logic-core.js')).exports;
  const cjsQM = loadAsCommonJS(path.join(DTSO_DIR, 'quine-mccluskey.js')).exports;
  const cjsFF = loadAsCommonJS(path.join(DTSO_DIR, 'ff-simulator.js')).exports;
  const cjsCnt = loadAsCommonJS(path.join(DTSO_DIR, 'counter-simulator.js')).exports;
  assert.equal(typeof cjsLC.computeGate, 'function');
  assert.equal(typeof cjsQM.solvePOS, 'function');
  assert.equal(typeof cjsFF.step, 'function');
  assert.equal(typeof cjsCnt.step, 'function');
});

test('ff-simulator.js and counter-simulator.js use CSS variables only (zero hardcoded hex)', () => {
  for (const fname of ['ff-simulator.js', 'counter-simulator.js']) {
    const src = fs.readFileSync(path.join(DTSO_DIR, fname), 'utf8');
    assert.doesNotMatch(
      src,
      /#[0-9a-fA-F]{3,8}\b/,
      `${fname} must not contain hardcoded hex colors`
    );
  }
});

test('boolean-algebra.js fixes Example 1 step 6 label to "Phần tử cưỡng bức (Null): 1 + X = 1", includes dual laws, and sanitizes rich HTML', () => {
  const src = fs.readFileSync(path.join(DTSO_DIR, 'boolean-algebra.js'), 'utf8');
  assert.ok(src.includes('Phần tử cưỡng bức (Null): 1 + X = 1'));
  assert.ok(!src.includes('Phần tử đồng nhất (Null): 1 + X = 1'));
  assert.ok(!src.includes('Nuốt: 1 + X = 1'));
  assert.ok(src.includes('Nuốt (dạng tích)'));
  assert.ok(src.includes('Giản ước (dạng tích)'));

  const prevDoc = globalThis.document;
  globalThis.document = createMiniDOM();
  try {
    const demoEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('boolean-demo', demoEl, { law: 'domination' }), true);
    assert.equal(demoEl.querySelectorAll('.ba-law-card').length, 2, 'domination must have both sum and product dual laws');

    const simpEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('boolean-demo', simpEl, { law: 'simplification' }), true);
    assert.equal(simpEl.querySelectorAll('.ba-law-card').length, 2, 'simplification must have both sum and product dual laws');

    const stepsEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('boolean-steps', stepsEl, {
      title: 'A + <span class="over">B</span><script>alert(1)</script><img src=x onerror=alert(2)>',
      steps: [
        { expr: '<span class="over" onclick="evil()">X</span><script>bad()</script>', law: 'Test <img src=x onerror=1>' }
      ]
    }), true);
    const titleNode = stepsEl.querySelector('.ba-steps-title');
    const stepNode = stepsEl.querySelector('.ba-step');
    assert.ok(titleNode.innerHTML.includes('<span class="over">B</span>'));
    assert.ok(!titleNode.innerHTML.includes('<script'));
    assert.ok(!titleNode.innerHTML.includes('<img'));
    assert.ok(!titleNode.innerHTML.includes('onerror'));
    assert.ok(stepNode.innerHTML.includes('<span class="over">X</span>'));
    assert.ok(!stepNode.innerHTML.includes('onclick'));
    assert.ok(!stepNode.innerHTML.includes('<script'));
    assert.ok(!stepNode.innerHTML.includes('<img'));
  } finally {
    globalThis.document = prevDoc;
  }
});

test('kmap DOM mount handles bai-2-2 POS, all-0/all-1 edge cases, trailing commas, and out-of-range warnings', () => {
  const prevDoc = globalThis.document;
  const prevWarn = console.warn;
  const warnings = [];
  globalThis.document = createMiniDOM();
  console.warn = (...args) => warnings.push(args.join(' '));
  try {
    // 1. bai-2-2 POS
    const el1 = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('kmap', el1, { vars: 3, mode: 'pos', maxterms: [3, 6], dontCares: [1] }), true);
    assert.ok(el1._kmapState.resultEl.innerHTML.includes('(A + <span class="over">C</span>)'));
    assert.ok(el1._kmapState.resultEl.innerHTML.includes('(<span class="over">A</span> + <span class="over">B</span> + C)'));

    // 2. Trailing comma "1,2," and out-of-range "99" safely ignored without adding minterm 0
    const el2 = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('kmap', el2, { vars: 2, mode: 'sop', minterms: '1,2,99,' }), true);
    assert.equal(el2._kmapState.values[0], 0, 'Trailing comma must NOT set cell 0 to 1');
    assert.ok(warnings.some((w) => w.includes('99')), 'Out-of-range index must emit console.warn');

    // 3. All-0 in POS mode -> Y = 0
    const el3 = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('kmap', el3, { vars: 2, mode: 'pos', maxterms: [0, 1, 2, 3] }), true);
    assert.equal(el3._kmapState.resultEl.innerHTML, '<strong>Y = </strong>0');

    // 4. All-1 in SOP mode -> Y = 1
    const el4 = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('kmap', el4, { vars: 2, mode: 'sop', minterms: [0, 1, 2, 3] }), true);
    assert.equal(el4._kmapState.resultEl.innerHTML, '<strong>Y = </strong>1');
  } finally {
    globalThis.document = prevDoc;
    console.warn = prevWarn;
  }
});

test('circuit-builder DOM mount renders !(A*B) with overline and attaches handlers for omitted vars', () => {
  const prevDoc = globalThis.document;
  globalThis.document = createMiniDOM();
  try {
    const el = globalThis.document.createElement('div');
    // Deliberately omit B from inputs to verify AST variable extraction wires it anyway
    assert.equal(EduWidgets.mountElement('circuit-builder', el, { expr: '!(A*B)', inputs: ['A'] }), true);
    assert.equal(el._circuitState.outLabel.textContent, '1', '!(0*0) must start at Y=1');
    assert.ok(el._circuitState.inputNodes.B[0].circle.listeners.click.length > 0, 'Omitted var B must still get click handler');
    const wrapper = el.children[0];
    const exprDiv = wrapper.children[0];
    assert.equal(exprDiv.innerHTML, 'Y = <span class="over">(A·B)</span>');
  } finally {
    globalThis.document = prevDoc;
  }
});

/* =========================================================================
 * 2. All 7 Logic Gates Truth Tables + Initial Outputs for 0 / 00
 * ========================================================================= */

test('All 7 logic gates truth tables and initial outputs for all-zero inputs', () => {
  const expected2 = {
    AND:  [0, 0, 0, 1],
    OR:   [0, 1, 1, 1],
    NAND: [1, 1, 1, 0],
    NOR:  [1, 0, 0, 0],
    XOR:  [0, 1, 1, 0],
    XNOR: [1, 0, 0, 1]
  };
  const pairs = [[0, 0], [0, 1], [1, 0], [1, 1]];

  // NOT (1-input)
  assert.equal(LogicCore.computeGate('NOT', [0]), 1);
  assert.equal(LogicCore.computeGate('NOT', [1]), 0);

  // 2-input gates
  for (const [gate, table] of Object.entries(expected2)) {
    pairs.forEach((inp, idx) => {
      assert.equal(LogicCore.computeGate(gate, inp), table[idx], `${gate}(${inp}) mismatch`);
    });
  }

  // Initial output check for all-zero inputs (0 / 00)
  assert.equal(LogicCore.computeGate('NOT', [0]), 1);
  assert.equal(LogicCore.computeGate('NAND', [0, 0]), 1);
  assert.equal(LogicCore.computeGate('NOR', [0, 0]), 1);
  assert.equal(LogicCore.computeGate('XNOR', [0, 0]), 1);
  assert.equal(LogicCore.computeGate('AND', [0, 0]), 0);
  assert.equal(LogicCore.computeGate('OR', [0, 0]), 0);
  assert.equal(LogicCore.computeGate('XOR', [0, 0]), 0);

  // 3-input gates
  assert.equal(LogicCore.computeGate('AND', [1, 1, 1]), 1);
  assert.equal(LogicCore.computeGate('AND', [1, 0, 1]), 0);
  assert.equal(LogicCore.computeGate('NAND', [1, 1, 1]), 0);
  assert.equal(LogicCore.computeGate('NAND', [0, 0, 0]), 1);
  assert.equal(LogicCore.computeGate('XOR', [1, 1, 1]), 1);
  assert.equal(LogicCore.computeGate('XNOR', [1, 1, 1]), 0);
});

test('gate-simulator DOM mount sets initial output Y=1 for NOT/NAND/NOR/XNOR', () => {
  const prevDoc = globalThis.document;
  globalThis.document = createMiniDOM();
  try {
    const cases = [
      { gate: 'NOT', inputs: 1, expected: 1 },
      { gate: 'NAND', inputs: 2, expected: 1 },
      { gate: 'NOR', inputs: 2, expected: 1 },
      { gate: 'XNOR', inputs: 2, expected: 1 },
      { gate: 'AND', inputs: 2, expected: 0 },
      { gate: 'OR', inputs: 2, expected: 0 },
      { gate: 'XOR', inputs: 2, expected: 0 }
    ];
    for (const tc of cases) {
      const el = globalThis.document.createElement('div');
      const ok = EduWidgets.mountElement('gate-simulator', el, { gate: tc.gate, inputs: tc.inputs });
      assert.equal(ok, true);
      assert.equal(el._gateState.outputLabel.textContent, String(tc.expected), `${tc.gate} initial output label`);
      assert.equal(el._gateState.outWire.getAttribute('data-value'), String(tc.expected), `${tc.gate} initial wire`);
      assert.equal(el._gateState.outputEl.getAttribute('class'), `output-node node-${tc.expected}`, `${tc.gate} initial node class`);
    }
  } finally {
    globalThis.document = prevDoc;
  }
});

/* =========================================================================
 * 3. Quine-McCluskey Exact minimalCover vs Brute-Force (500 random 3-4 var)
 * ========================================================================= */

test('QuineMcCluskey exact minimalCover vs brute-force across 500 random 3-4 variable functions', () => {
  const rand = mulberry32(20261204);

  // Known cyclic-core torture cases first
  const fixedCases = [
    { vars: 4, ones: [0, 1, 2, 5, 6, 7, 8, 9, 10, 14], dcs: [] },
    { vars: 4, ones: [0, 1, 3, 7, 15, 14, 12, 8], dcs: [] }, // 8-cycle
    { vars: 4, ones: [0, 1, 2, 5, 6, 7, 8, 9, 10, 11, 14], dcs: [3, 4] },
    { vars: 3, ones: [1, 2, 3, 4, 5, 6], dcs: [] }, // 3-var 6-cycle
    { vars: 4, ones: [1, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15], dcs: [] }
  ];

  const cases = [...fixedCases];
  for (let i = 0; i < 500; i++) {
    const vars = i < 180 ? 3 : 4;
    const total = 1 << vars;
    const ones = [];
    const dcs = [];
    const pOne = 0.2 + rand() * 0.6;
    const pDc = rand() < 0.5 ? 0 : rand() * 0.25;
    for (let m = 0; m < total; m++) {
      const r = rand();
      if (r < pOne) ones.push(m);
      else if (r < pOne + pDc) dcs.push(m);
    }
    cases.push({ vars, ones, dcs });
  }

  let functionalErrors = 0;
  let suboptimalCount = 0;

  for (const tc of cases) {
    const { vars, ones, dcs } = tc;
    const total = 1 << vars;
    const onesSet = new Set(ones);
    const dcsSet = new Set(dcs);

    const pis = QuineMcCluskey.findPrimeImplicants(ones.concat(dcs), vars);
    const cover = QuineMcCluskey.minimalCover(pis, ones);

    // 1. Functional correctness check across all 2^vars truth-table rows
    for (let m = 0; m < total; m++) {
      const covered = cover.some((pi) => QuineMcCluskey.covers(pi, m));
      if (onesSet.has(m) && !covered) functionalErrors++;
      if (!onesSet.has(m) && !dcsSet.has(m) && covered) functionalErrors++;
    }

    // 2. Exact optimality check against independent brute-force
    const brute = bruteForceMinimalCover(pis, ones, vars);
    const coverLits = cover.reduce((acc, pi) => acc + (vars - popcount32(pi.mask)), 0);
    if (cover.length !== brute.termCount || coverLits !== brute.totalLiterals) {
      suboptimalCount++;
    }
  }

  assert.equal(functionalErrors, 0, 'Expected 0 functional errors across 500+ functions');
  assert.equal(suboptimalCount, 0, 'Expected 0 suboptimal covers across 500+ functions');
});

/* =========================================================================
 * 4. K-Map SOP & POS Equivalence (200 random + bai-2-2 POS + edge cases)
 * ========================================================================= */

test('K-Map bai-2-2 POS case: vars=3, maxterms=[3,6], dontCares=[1] -> (A + C\')·(A\' + B\' + C)', () => {
  const res = QuineMcCluskey.solvePOS([3, 6], [1], 3, ['A', 'B', 'C']);
  assert.equal(res.isConst, false);
  assert.equal(res.terms.length, 2);

  // Expected clauses with overlines
  const expectedClauses = new Set([
    '(A + <span class="over">C</span>)',
    '(<span class="over">A</span> + <span class="over">B</span> + C)'
  ]);
  assert.deepEqual(new Set(res.terms), expectedClauses);

  // Ensure it NEVER produces broken SOP-wrapped clauses
  assert.ok(!res.html.includes('(<span class="over">A</span><span class="over">C</span>)'));
  assert.ok(res.html.includes(' · '));

  // Verify functional truth table for all 8 inputs (0 on 3,6; 1 on 0,2,4,5,7; dc on 1)
  const ast = LogicCore.parseBooleanExpr(res.expr);
  for (let m = 0; m < 8; m++) {
    const env = { A: (m >> 2) & 1, B: (m >> 1) & 1, C: m & 1 };
    const val = LogicCore.evalBooleanAst(ast, env);
    if (m === 3 || m === 6) assert.equal(val, 0, `maxterm ${m} must evaluate to 0`);
    else if (m !== 1) assert.equal(val, 1, `non-maxterm ${m} must evaluate to 1`);
  }
});

test('K-Map all-0 and all-1 edge cases in BOTH SOP and POS modes', () => {
  // All 0s (3 vars)
  assert.equal(QuineMcCluskey.solveSOP([], [], 3).html, '0');
  assert.equal(QuineMcCluskey.solvePOS([0, 1, 2, 3, 4, 5, 6, 7], [], 3).html, '0');

  // Zeros + don't-cares with 0 ones -> Y = 0 in BOTH modes
  assert.equal(QuineMcCluskey.solveSOP([], [1, 5], 3).html, '0');
  assert.equal(QuineMcCluskey.solvePOS([0, 2, 3, 4, 6, 7], [1, 5], 3).html, '0');

  // All 1s (3 vars)
  assert.equal(QuineMcCluskey.solveSOP([0, 1, 2, 3, 4, 5, 6, 7], [], 3).html, '1');
  assert.equal(QuineMcCluskey.solvePOS([], [], 3).html, '1');

  // Ones + don't-cares with 0 zeros -> Y = 1 in BOTH modes
  assert.equal(QuineMcCluskey.solveSOP([0, 2, 3, 4, 6, 7], [1, 5], 3).html, '1');
  assert.equal(QuineMcCluskey.solvePOS([], [1, 5], 3).html, '1');
});

test('K-Map SOP & POS brute-force equivalence across 200 random 2-4 variable functions', () => {
  const rand = mulberry32(987654321);
  const names4 = ['A', 'B', 'C', 'D'];

  for (let i = 0; i < 200; i++) {
    const vars = i < 40 ? 2 : (i < 120 ? 3 : 4);
    const total = 1 << vars;
    const varNames = names4.slice(0, vars);
    const ones = [];
    const zeros = [];
    const dcs = [];

    const pOne = rand();
    const pDc = rand() < 0.5 ? 0 : rand() * 0.25;
    for (let m = 0; m < total; m++) {
      const r = rand();
      if (r < pDc) dcs.push(m);
      else if (rand() < pOne) ones.push(m);
      else zeros.push(m);
    }

    const sop = QuineMcCluskey.solveSOP(ones, dcs, vars, varNames);
    const pos = QuineMcCluskey.solvePOS(zeros, dcs, vars, varNames);

    const sopAst = LogicCore.parseBooleanExpr(sop.expr);
    const posAst = LogicCore.parseBooleanExpr(pos.expr);

    for (let m = 0; m < total; m++) {
      const env = {};
      for (let b = 0; b < vars; b++) {
        env[varNames[b]] = (m >> (vars - 1 - b)) & 1;
      }
      const vSop = LogicCore.evalBooleanAst(sopAst, env);
      const vPos = LogicCore.evalBooleanAst(posAst, env);

      if (ones.includes(m)) {
        assert.equal(vSop, 1, `SOP failed on one-minterm ${m} (case ${i}, expr=${sop.expr})`);
        assert.equal(vPos, 1, `POS failed on one-minterm ${m} (case ${i}, expr=${pos.expr})`);
      } else if (zeros.includes(m)) {
        assert.equal(vSop, 0, `SOP failed on zero-maxterm ${m} (case ${i}, expr=${sop.expr})`);
        assert.equal(vPos, 0, `POS failed on zero-maxterm ${m} (case ${i}, expr=${pos.expr})`);
      }
    }
  }
});

/* =========================================================================
 * 5. BCD / Excess-3 / Gray Code Conversions
 * ========================================================================= */

test('BCD and Excess-3 conversions for all integers 0..99', () => {
  assert.equal(LogicCore.toBCD(0), '0000');
  assert.equal(LogicCore.toBCD(9), '1001');
  assert.equal(LogicCore.toBCD(25), '0010 0101');
  assert.equal(LogicCore.toBCD(99), '1001 1001');

  assert.equal(LogicCore.toXS3(0), '0011');
  assert.equal(LogicCore.toXS3(9), '1100');
  assert.equal(LogicCore.toXS3(25), '0101 1000');
  assert.equal(LogicCore.toXS3(99), '1100 1100');

  for (let n = 0; n <= 99; n++) {
    const digits = String(n).split('').map(Number);
    const expectedBCD = digits.map((d) => d.toString(2).padStart(4, '0')).join(' ');
    const expectedXS3 = digits.map((d) => (d + 3).toString(2).padStart(4, '0')).join(' ');
    assert.equal(LogicCore.toBCD(n), expectedBCD, `toBCD(${n})`);
    assert.equal(LogicCore.toXS3(n), expectedXS3, `toXS3(${n})`);
  }
});

test('Gray code 4-bit cyclic adjacency (0..15) and binToGray/grayToBin round-trip', () => {
  const grays = [];
  for (let n = 0; n < 16; n++) {
    const g = LogicCore.toGray(n);
    assert.equal(g.length, 4, `toGray(${n}) must be 4 bits`);
    grays.push(g);
  }
  assert.equal(new Set(grays).size, 16, 'All 16 4-bit Gray codes must be unique');

  // Check Hamming distance === 1 for every adjacent pair (including 15 -> 0 wrap)
  for (let i = 0; i < 16; i++) {
    const a = grays[i];
    const b = grays[(i + 1) % 16];
    let diff = 0;
    for (let k = 0; k < 4; k++) {
      if (a[k] !== b[k]) diff++;
    }
    assert.equal(diff, 1, `Gray(${i})=${a} and Gray(${(i + 1) % 16})=${b} must differ by 1 bit`);
  }

  // Round-trip binToGray <-> grayToBin on all 6-bit binary numbers
  for (let n = 0; n < 64; n++) {
    const bin = n.toString(2).padStart(6, '0');
    const gray = LogicCore.binToGray(bin);
    const back = LogicCore.grayToBin(gray);
    assert.equal(back, bin, `Round-trip failed for ${bin} -> ${gray} -> ${back}`);
  }

  // Slide examples from bai-2-1
  assert.equal(LogicCore.binToGray('110100'), '101110');
  assert.equal(LogicCore.binToGray('10111'), '11100');
  assert.equal(LogicCore.grayToBin('10110'), '11011');
  assert.equal(LogicCore.grayToBin('11001'), '10001');
});

/* =========================================================================
 * 6. Boolean AST Parser, Evaluator, HTML Renderer & Variable Extractor
 * ========================================================================= */

test('Boolean AST parser, evaluator, HTML renderer and variable extraction', () => {
  // !(A*B) -> <span class="over">(A·B)</span>
  const nandAst = LogicCore.parseBooleanExpr('!(A*B)');
  assert.equal(LogicCore.astToHTML(nandAst), '<span class="over">(A·B)</span>');
  assert.deepEqual(LogicCore.extractVars(nandAst), ['A', 'B']);
  assert.equal(LogicCore.evalBooleanAst(nandAst, { A: 0, B: 0 }), 1);
  assert.equal(LogicCore.evalBooleanAst(nandAst, { A: 0, B: 1 }), 1);
  assert.equal(LogicCore.evalBooleanAst(nandAst, { A: 1, B: 0 }), 1);
  assert.equal(LogicCore.evalBooleanAst(nandAst, { A: 1, B: 1 }), 0);

  // !(A+B) -> <span class="over">(A + B)</span>
  const norAst = LogicCore.parseBooleanExpr('!(A+B)');
  assert.equal(LogicCore.astToHTML(norAst), '<span class="over">(A + B)</span>');
  assert.equal(LogicCore.evalBooleanAst(norAst, { A: 0, B: 0 }), 1);
  assert.equal(LogicCore.evalBooleanAst(norAst, { A: 0, B: 1 }), 0);
  assert.equal(LogicCore.evalBooleanAst(norAst, { A: 1, B: 0 }), 0);
  assert.equal(LogicCore.evalBooleanAst(norAst, { A: 1, B: 1 }), 0);

  // !A*B+A*!B (XOR)
  const xorAst = LogicCore.parseBooleanExpr('!A*B+A*!B');
  assert.equal(LogicCore.astToHTML(xorAst), '<span class="over">A</span>·B + A·<span class="over">B</span>');
  assert.equal(LogicCore.evalBooleanAst(xorAst, { A: 0, B: 0 }), 0);
  assert.equal(LogicCore.evalBooleanAst(xorAst, { A: 0, B: 1 }), 1);
  assert.equal(LogicCore.evalBooleanAst(xorAst, { A: 1, B: 0 }), 1);
  assert.equal(LogicCore.evalBooleanAst(xorAst, { A: 1, B: 1 }), 0);

  // Combining overline X̄
  const xBarAst = LogicCore.parseBooleanExpr('X\u0304');
  assert.equal(LogicCore.astToHTML(xBarAst), '<span class="over">X</span>');
  assert.deepEqual(LogicCore.extractVars(xBarAst), ['X']);
  assert.equal(LogicCore.evalBooleanAst(xBarAst, { X: 0 }), 1);
  assert.equal(LogicCore.evalBooleanAst(xBarAst, { X: 1 }), 0);

  // Multi-variable expression extraction
  const multiAst = LogicCore.parseBooleanExpr('!(C*A) + D*!B');
  assert.deepEqual(LogicCore.extractVars(multiAst), ['A', 'B', 'C', 'D']);
});

/* =========================================================================
 * 7. All 5 Flip-Flop Types (RS-NOR, RS-NAND, D, JK, T)
 * ========================================================================= */

test('All 5 Flip-Flop types across every input and current-state combination', () => {
  // 1. RS-NOR (active-high)
  for (const Q of [0, 1]) {
    const hold = FFLogic.step('RS-NOR', { Q }, { S: 0, R: 0 });
    assert.equal(hold.Q, Q);
    assert.equal(hold.Qn, 1 - Q);
    assert.equal(hold.invalid, false);
    assert.equal(hold.code, 'hold');

    const reset = FFLogic.step('RS-NOR', { Q }, { S: 0, R: 1 });
    assert.equal(reset.Q, 0);
    assert.equal(reset.Qn, 1);
    assert.equal(reset.invalid, false);
    assert.equal(reset.code, 'reset');

    const set = FFLogic.step('RS-NOR', { Q }, { S: 1, R: 0 });
    assert.equal(set.Q, 1);
    assert.equal(set.Qn, 0);
    assert.equal(set.invalid, false);
    assert.equal(set.code, 'set');

    const forb = FFLogic.step('RS-NOR', { Q }, { S: 1, R: 1 });
    assert.equal(forb.invalid, true);
    assert.equal(forb.Q, 0);
    assert.equal(forb.Qn, 0);
    assert.equal(forb.code, 'forbidden');
  }

  // 2. RS-NAND (active-low S̄, R̄)
  for (const Q of [0, 1]) {
    const forb = FFLogic.step('RS-NAND', { Q }, { Sn: 0, Rn: 0 });
    assert.equal(forb.invalid, true);
    assert.equal(forb.Q, 1);
    assert.equal(forb.Qn, 1);
    assert.equal(forb.code, 'forbidden');

    const set = FFLogic.step('RS-NAND', { Q }, { Sn: 0, Rn: 1 });
    assert.equal(set.Q, 1);
    assert.equal(set.Qn, 0);
    assert.equal(set.invalid, false);
    assert.equal(set.code, 'set');

    const reset = FFLogic.step('RS-NAND', { Q }, { Sn: 1, Rn: 0 });
    assert.equal(reset.Q, 0);
    assert.equal(reset.Qn, 1);
    assert.equal(reset.invalid, false);
    assert.equal(reset.code, 'reset');

    const hold = FFLogic.step('RS-NAND', { Q }, { Sn: 1, Rn: 1 });
    assert.equal(hold.Q, Q);
    assert.equal(hold.Qn, 1 - Q);
    assert.equal(hold.invalid, false);
    assert.equal(hold.code, 'hold');
  }

  // 3. D Flip-Flop
  for (const Q of [0, 1]) {
    for (const D of [0, 1]) {
      const res = FFLogic.step('D', { Q }, { D });
      assert.equal(res.Q, D);
      assert.equal(res.Qn, 1 - D);
      assert.equal(res.invalid, false);
    }
  }

  // 4. JK Flip-Flop: Q_{n+1} = J*!Q + !K*Q
  for (const Q of [0, 1]) {
    for (const J of [0, 1]) {
      for (const K of [0, 1]) {
        const res = FFLogic.step('JK', { Q }, { J, K });
        const expectedQ = (J & (1 - Q)) | ((1 - K) & Q);
        assert.equal(res.Q, expectedQ, `JK(Q=${Q},J=${J},K=${K})`);
        assert.equal(res.Qn, 1 - expectedQ);
        assert.equal(res.invalid, false);
      }
    }
  }

  // 5. T Flip-Flop: Q_{n+1} = T XOR Q
  for (const Q of [0, 1]) {
    for (const T of [0, 1]) {
      const res = FFLogic.step('T', { Q }, { T });
      assert.equal(res.Q, T ^ Q, `T(Q=${Q},T=${T})`);
      assert.equal(res.Qn, 1 - (T ^ Q));
      assert.equal(res.invalid, false);
    }
  }
});

/* =========================================================================
 * 8. Counter Sequences (Mod-4 up, Mod-8 up, Mod-10 BCD up, 5->0 down)
 * ========================================================================= */

test('Counter sequences: mod-4 up, mod-8 up, mod-10 BCD up, and 5->0 down', () => {
  // Mod-4 up (2-bit)
  const mod4 = { bits: 2, direction: 'up', modulus: 4 };
  assert.deepEqual(CounterLogic.sequence(mod4, 6), [0, 1, 2, 3, 0, 1, 2]);
  assert.equal(CounterLogic.step(mod4, 3), 0);

  // Mod-8 up (3-bit)
  const mod8 = { bits: 3, direction: 'up', modulus: 8 };
  assert.deepEqual(CounterLogic.sequence(mod8, 9), [0, 1, 2, 3, 4, 5, 6, 7, 0, 1]);
  assert.equal(CounterLogic.step(mod8, 7), 0);

  // Mod-10 BCD up (4-bit)
  const mod10 = { bits: 4, direction: 'up', modulus: 10 };
  assert.deepEqual(CounterLogic.sequence(mod10, 11), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1]);
  assert.equal(CounterLogic.step(mod10, 9), 0);

  // 5 -> 0 down counter (3-bit)
  const down50 = { bits: 3, direction: 'down', start: 5, end: 0 };
  assert.equal(CounterLogic.initialValue(down50), 5);
  assert.deepEqual(CounterLogic.sequence(down50, 8), [5, 4, 3, 2, 1, 0, 5, 4, 3]);
  assert.equal(CounterLogic.step(down50, 0), 5);
  assert.equal(CounterLogic.step(down50, 5), 4);

  // Bit decomposition helper [Q0, Q1, Q2, ...]
  assert.deepEqual(CounterLogic.toBits(5, 3), [1, 0, 1]);
  assert.deepEqual(CounterLogic.toBits(9, 4), [1, 0, 0, 1]);
});

/* =========================================================================
 * 9. All 17 Widgets Mount Smoke Test + Drag-Drop Cleanup Regression Test
 * ========================================================================= */

test('All 17 dtso widgets mount cleanly with their meta.configExample and drag-drop cleans up state', () => {
  const prevDoc = globalThis.document;
  const dom = createMiniDOM();
  // Add querySelectorAll support for code-converter 7-seg lookup
  const origCreate = dom.createElementNS;
  dom.createElementNS = (ns, tag) => {
    const el = origCreate(ns, tag);
    el.querySelectorAll = (sel) => {
      if (sel === '.cc-segment') return el.children.filter((c) => c.classList.contains('cc-segment'));
      return [];
    };
    return el;
  };
  globalThis.document = dom;
  try {
    for (const name of EduWidgets.list()) {
      const meta = EduWidgets.getMeta(name);
      if (!meta || meta.group !== 'dtso') continue;
      const el = globalThis.document.createElement('div');
      const ok = EduWidgets.mountElement(name, el, meta.configExample || {});
      assert.equal(ok, true, `Widget "${name}" failed to mount with configExample`);
    }

    // Verify conversion-exercise dragend clears wrapper._dragChip & drop ignores placed chips
    const ceEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('conversion-exercise', ceEl, { type: 'bin2hex', value: '10101111', mode: 'drag' }), true);
    const ceWrap = ceEl.children[0];
    // Find chip and drop zone recursively
    function findByClass(node, cls, acc = []) {
      if (node.classList && node.classList.contains(cls)) acc.push(node);
      for (const ch of (node.children || [])) findByClass(ch, cls, acc);
      return acc;
    }
    const ceChips = findByClass(ceWrap, 'ce-chip');
    const ceDzs = findByClass(ceWrap, 'ce-drop-zone');
    assert.ok(ceChips.length > 0 && ceDzs.length > 0);
    const fakeEvt = { preventDefault() {}, stopPropagation() {}, dataTransfer: { setData() {} } };
    // Simulate dragstart -> dragend without drop
    ceChips[0].listeners.dragstart[0](fakeEvt);
    assert.equal(ceWrap._dragChip, ceChips[0]);
    ceChips[0].listeners.dragend[0](fakeEvt);
    assert.equal(ceWrap._dragChip, null, 'conversion-exercise dragend must clear wrapper._dragChip');
    // Simulate placing chip 0, then trying to drop already-placed chip 0 onto dz[1]
    ceChips[0].listeners.dragstart[0](fakeEvt);
    ceDzs[0].listeners.drop[0](fakeEvt);
    assert.equal(ceChips[0].classList.contains('ce-chip-placed'), true);
    ceWrap._dragChip = ceChips[0]; // force stale ref
    ceDzs[1].listeners.drop[0](fakeEvt);
    assert.equal(ceDzs[1]._placedChip || null, null, 'drop must ignore already-placed chip');

    // Verify gate-exercise dragend clears wrapper._dragChip & drop ignores placed chips
    const geEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('tt-exercise', geEl, { gate: 'AND' }), true);
    const geWrap = geEl.children[0];
    const geChips = findByClass(geWrap, 'ge-chip');
    const geDzs = findByClass(geWrap, 'ge-drop');
    assert.ok(geChips.length > 0 && geDzs.length > 0);
    geChips[0].listeners.dragstart[0](fakeEvt);
    assert.equal(geWrap._dragChip, geChips[0]);
    geChips[0].listeners.dragend[0](fakeEvt);
    assert.equal(geWrap._dragChip, null, 'gate-exercise dragend must clear wrapper._dragChip');
    geChips[0].listeners.dragstart[0](fakeEvt);
    geDzs[0].listeners.drop[0](fakeEvt);
    assert.equal(geChips[0].classList.contains('ge-chip-placed'), true);
    geWrap._dragChip = geChips[0];
    geDzs[1].listeners.drop[0](fakeEvt);
    assert.equal(geDzs[1]._placedChip || null, null, 'gate-exercise drop must ignore already-placed chip');
  } finally {
    globalThis.document = prevDoc;
  }
});

/* =========================================================================
 * 10. v5.1.0 Hardening & Core Widget Regression Tests
 * ========================================================================= */

test('logic-core v5.1: string bit normalization, underscore identifiers (A_1), and unbalanced expr errors', () => {
  // String '0'/'1' & boolean normalization
  assert.equal(LogicCore.computeGate('AND', ['0', '0']), 0);
  assert.equal(LogicCore.computeGate('AND', ['1', '0']), 0);
  assert.equal(LogicCore.computeGate('AND', ['1', '1']), 1);
  assert.equal(LogicCore.computeGate('AND', [true, '1', 1]), 1);
  assert.equal(LogicCore.computeGate('OR', ['0', '0']), 0);
  assert.equal(LogicCore.computeGate('OR', ['0', '1']), 1);
  assert.equal(LogicCore.computeGate('NOT', ['0']), 1);
  assert.equal(LogicCore.computeGate('NOT', ['1']), 0);
  assert.equal(LogicCore.computeGate('NAND', ['0', '0']), 1);

  // Underscore identifier A_1 must parse as a single variable, NOT A * 1
  const ast = LogicCore.parseBooleanExpr('A_1 + B_2');
  assert.deepEqual(LogicCore.extractVars(ast), ['A_1', 'B_2']);
  assert.equal(ast.op, 'OR');
  assert.equal(ast.args[0].op, 'VAR');
  assert.equal(ast.args[0].name, 'A_1');
  assert.equal(LogicCore.evalBooleanAst(ast, { A_1: 0, B_2: 0 }), 0);
  assert.equal(LogicCore.evalBooleanAst(ast, { A_1: 1, B_2: 0 }), 1);
  assert.equal(LogicCore.evalBooleanAst(ast, { A_1: '0', B_2: '0' }), 0);

  // Trailing / unbalanced tokens must throw clear Errors
  assert.throws(() => LogicCore.parseBooleanExpr('A)+B'), /Unexpected/i);
  assert.throws(() => LogicCore.parseBooleanExpr('(A+B'), /parenthesis|closing/i);
  assert.throws(() => LogicCore.parseBooleanExpr(')A'), /Unexpected/i);
});

test('conversion-exercise & gate-exercise v5.1: whitespace/underscore stripping, radix validation, XSS escape, and drag+click chip-lock unlock', () => {
  const prevDoc = globalThis.document;
  globalThis.document = createMiniDOM();
  const fakeEvt = { preventDefault() {}, stopPropagation() {}, dataTransfer: { setData() {} } };

  try {
    // 1. bin2hex("1011 1100") -> ['B', 'C'] (NOT ['1','3','C']) in both drag and input modes
    const ceDrag = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('conversion-exercise', ceDrag, { type: 'bin2hex', value: '1011 1100', mode: 'drag' }), true);
    const dragDzs = ceDrag.querySelectorAll('.ce-drop-zone');
    assert.deepEqual(dragDzs.map((d) => d.dataset.correct), ['B', 'C']);
    assert.deepEqual(ceDrag.children[0]._correctAnswers, ['B', 'C']);

    const ceUnder = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('conversion-exercise', ceUnder, { type: 'bin2hex', value: '1011_1100', mode: 'input' }), true);
    assert.deepEqual(ceUnder.children[0]._correctAnswers, ['B', 'C']);

    // 2. Empty / whitespace / invalid radix / XSS payload safely renders .widget-error
    const invalidConfigs = [
      { type: 'bin2hex', value: '', mode: 'drag' },
      { type: 'bin2hex', value: '   ', mode: 'drag' },
      { type: 'bin2hex', value: '10201', mode: 'drag' },
      { type: 'oct2bin', value: '89', mode: 'input' },
      { type: 'hex2bin', value: 'XYZ', mode: 'drag' },
      { type: 'bin2hex', value: '<img src=x onerror=alert(1)>', mode: 'drag' },
      { type: 'unknown', value: '1010', mode: 'drag' }
    ];
    for (const badCfg of invalidConfigs) {
      const el = globalThis.document.createElement('div');
      assert.equal(EduWidgets.mountElement('conversion-exercise', el, badCfg), true);
      const errBox = el.querySelector('.widget-error');
      assert.ok(errBox, `Expected .widget-error for invalid config ${JSON.stringify(badCfg)}`);
      assert.equal(el.querySelectorAll('.ce-chip').length, 0);
    }

    // 3. conversion-exercise drag+click chip-lock fix & Reset cleanup
    const ceLockEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('conversion-exercise', ceLockEl, { type: 'bin2hex', value: '1011 1100', mode: 'drag' }), true);
    const ceWrap = ceLockEl.children[0];
    const ceChips = ceLockEl.querySelectorAll('.ce-chip');
    const ceDzs = ceLockEl.querySelectorAll('.ce-drop-zone');

    // Click chip 0 (select), then drag & drop chip 0 onto dz[0]
    ceChips[0].listeners.click[0](fakeEvt);
    assert.equal(ceWrap._selectedChip, ceChips[0]);
    assert.equal(ceChips[0].classList.contains('ce-chip-selected'), true);
    ceChips[0].listeners.dragstart[0](fakeEvt);
    ceDzs[0].listeners.drop[0](fakeEvt);
    assert.equal(ceWrap._selectedChip, null, 'drop must clear wrapper._selectedChip when selected chip is dropped');
    assert.equal(ceChips[0].classList.contains('ce-chip-selected'), false);
    assert.equal(ceDzs[0]._placedChip, ceChips[0]);
    // Clicking filled dz[0] must now cleanly return chip 0 (no lock!)
    ceDzs[0].listeners.click[0](fakeEvt);
    assert.equal(ceDzs[0]._placedChip, null, 'clicking filled drop zone must unlock and return chip');
    assert.equal(ceChips[0].classList.contains('ce-chip-placed'), false);

    // Select chip 1, then click Reset -> clears _selectedChip and .ce-chip-selected
    ceChips[1].listeners.click[0](fakeEvt);
    assert.equal(ceWrap._selectedChip, ceChips[1]);
    const ceResetBtn = ceLockEl.querySelector('.ce-reset-btn');
    assert.ok(ceResetBtn);
    ceResetBtn.listeners.click[0](fakeEvt);
    assert.equal(ceWrap._selectedChip, null);
    assert.equal(ceChips[1].classList.contains('ce-chip-selected'), false);

    // 4. gate-exercise drag+click chip-lock fix & Reset cleanup
    const geLockEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('tt-exercise', geLockEl, { gate: 'NAND' }), true);
    const geWrap = geLockEl.children[0];
    const geChips = geLockEl.querySelectorAll('.ge-chip');
    const geDzs = geLockEl.querySelectorAll('.ge-drop');

    geChips[0].listeners.click[0](fakeEvt);
    assert.equal(geWrap._selectedChip, geChips[0]);
    geChips[0].listeners.dragstart[0](fakeEvt);
    geDzs[0].listeners.drop[0](fakeEvt);
    assert.equal(geWrap._selectedChip, null, 'gate-exercise drop must clear wrapper._selectedChip');
    assert.equal(geChips[0].classList.contains('ge-chip-selected'), false);
    geDzs[0].listeners.click[0](fakeEvt);
    assert.equal(geDzs[0]._placedChip, null, 'gate-exercise clicking filled dz must return chip');

    geChips[1].listeners.click[0](fakeEvt);
    const geResetBtn = geLockEl.querySelector('.ge-reset-btn');
    assert.ok(geResetBtn);
    geResetBtn.listeners.click[0](fakeEvt);
    assert.equal(geWrap._selectedChip, null);
    assert.equal(geChips[1].classList.contains('ge-chip-selected'), false);
  } finally {
    globalThis.document = prevDoc;
  }
});

test('timing-diagram v5.1: 10-step patternA without patternB runs with 0 errors and stops on Reveal slidechanged', () => {
  const prevDoc = globalThis.document;
  const prevReveal = globalThis.Reveal;
  const slideListeners = [];
  globalThis.document = createMiniDOM();
  globalThis.Reveal = {
    on: (ev, fn) => { if (ev === 'slidechanged') slideListeners.push(fn); }
  };

  let el;
  try {
    const section = globalThis.document.createElement('section');
    section.className = 'present';
    el = globalThis.document.createElement('div');
    section.appendChild(el);

    const patA = [0, 1, 0, 1, 1, 0, 0, 1, 1, 0];
    assert.equal(EduWidgets.mountElement('timing-diagram', el, { gate: 'AND', patternA: patA, speedMs: 200 }), true);
    assert.equal(el._timingState.periods, 10);
    assert.equal(el._timingState.patterns.B.length, 10);
    assert.deepEqual(el._timingState.patterns.B, [0, 1, 0, 1, 0, 1, 0, 1, 0, 1]);

    // Step through all 10 steps + 1 wrap step with zero errors
    for (let i = 0; i < 10; i++) {
      assert.equal(el._timingState.stepForward(), true, `step ${i} must succeed`);
    }
    assert.equal(el._timingState.stepForward(), false, 'step 10 must stop cleanly');

    // Start playing, then leave slide -> Reveal slidechanged must stopTimer()
    const playBtn = el.querySelectorAll('.td-play-btn')[0];
    playBtn.listeners.click[0]();
    assert.equal(el._timingState.playing, true);
    assert.notEqual(el._timingState.timer, null);

    section.classList.remove('present');
    slideListeners.forEach((fn) => fn());
    assert.equal(el._timingState.playing, false, 'slidechanged off-slide must stop timing-diagram playback');
    assert.equal(el._timingState.timer, null, 'slidechanged off-slide must clear timing-diagram interval');
  } finally {
    if (el && el._timingState && el._timingState.stopTimer) el._timingState.stopTimer();
    globalThis.document = prevDoc;
    globalThis.Reveal = prevReveal;
  }
});

test('counter-simulator v5.1: modulus bit inference, down direction inference, down+modulus+start, and Reveal slidechanged cleanup', () => {
  // 1. { modulus: 10 } without bits -> 4-bit Mod-10 (0..9)
  const mod10Auto = CounterLogic.normalizeConfig({ modulus: 10 });
  assert.equal(mod10Auto.bits, 4);
  assert.equal(mod10Auto.modulus, 10);
  assert.equal(mod10Auto.lo, 0);
  assert.equal(mod10Auto.hi, 9);
  assert.deepEqual(CounterLogic.sequence({ modulus: 10 }, 11), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1]);

  // 2. { bits: 3, start: 5, end: 0 } without direction -> infers down (5 -> 0)
  const inferredDown = CounterLogic.normalizeConfig({ bits: 3, start: 5, end: 0 });
  assert.equal(inferredDown.direction, 'down');
  assert.deepEqual(CounterLogic.sequence({ bits: 3, start: 5, end: 0 }, 7), [5, 4, 3, 2, 1, 0, 5, 4]);

  // 3. { direction: 'down', modulus: 6, start: 7 } without end -> 7..2
  const downModStart = CounterLogic.normalizeConfig({ direction: 'down', modulus: 6, start: 7 });
  assert.equal(downModStart.hi, 7);
  assert.equal(downModStart.lo, 2);
  assert.equal(downModStart.modulus, 6);
  assert.deepEqual(CounterLogic.sequence({ direction: 'down', modulus: 6, start: 7 }, 7), [7, 6, 5, 4, 3, 2, 7, 6]);

  // 4. Reveal slidechanged stops auto-run timer
  const prevDoc = globalThis.document;
  const prevReveal = globalThis.Reveal;
  const slideListeners = [];
  globalThis.document = createMiniDOM();
  globalThis.Reveal = {
    on: (ev, fn) => { if (ev === 'slidechanged') slideListeners.push(fn); }
  };
  let el;
  try {
    const section = globalThis.document.createElement('section');
    section.className = 'present';
    el = globalThis.document.createElement('div');
    section.appendChild(el);

    assert.equal(EduWidgets.mountElement('counter-simulator', el, { modulus: 10, speedMs: 200 }), true);
    const autoBtn = el.querySelectorAll('.seq-btn')[1];
    autoBtn.listeners.click[0]();
    assert.notEqual(el._counterState.timer, null);

    section.classList.remove('present');
    slideListeners.forEach((fn) => fn());
    assert.equal(el._counterState.timer, null, 'slidechanged off-slide must clear counter-simulator auto timer');
  } finally {
    if (el && el._counterState && el._counterState.stopAuto) el._counterState.stopAuto();
    globalThis.document = prevDoc;
    globalThis.Reveal = prevReveal;
  }
});

test('ff-simulator v5.1: RS-NAND default {} -> Hold, consistent eqHtml, and initialQ="0" -> 0', () => {
  // RS-NAND default inputs {} -> Hold (Sn=1, Rn=1) instead of Forbidden
  const hold0 = FFLogic.step('RS-NAND', { Q: 0 }, {});
  assert.equal(hold0.code, 'hold');
  assert.equal(hold0.invalid, false);
  assert.equal(hold0.Q, 0);
  assert.equal(hold0.Qn, 1);

  const hold1 = FFLogic.step('RS-NAND', { Q: 1 }, {});
  assert.equal(hold1.code, 'hold');
  assert.equal(hold1.invalid, false);
  assert.equal(hold1.Q, 1);
  assert.equal(hold1.Qn, 0);

  // Equation HTML consistent with active-low S̄, R̄
  assert.ok(FFLogic.META['RS-NAND'].eqHtml.includes('S=<span class="over">S̄</span>'));
  assert.ok(FFLogic.META['RS-NAND'].eqHtml.includes('R=<span class="over">R̄</span>'));

  // String initialQ: "0" must NOT be truthy
  const prevDoc = globalThis.document;
  globalThis.document = createMiniDOM();
  try {
    const el0 = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('ff-simulator', el0, { type: 'RS-NAND', initialQ: '0' }), true);
    assert.equal(el0._ffState.Q, 0, 'initialQ: "0" must initialize Q to 0');
    assert.equal(el0._ffState.Qn, 1);

    const el1 = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('ff-simulator', el1, { type: 'JK', initialQ: '1' }), true);
    assert.equal(el1._ffState.Q, 1, 'initialQ: "1" must initialize Q to 1');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('gate-simulator v5.1: 3-input & 4-input wire Y inside [cy-20, cy+20], 2-column section sync, and truth-table hidden:false', () => {
  const prevDoc = globalThis.document;
  globalThis.document = createMiniDOM();
  try {
    for (const inputs of [3, 4]) {
      const el = globalThis.document.createElement('div');
      assert.equal(EduWidgets.mountElement('gate-simulator', el, { gate: 'NAND', inputs }), true);
      const cy = el._gateState.cy;
      assert.equal(el._gateState.inputNodes.length, inputs);
      for (const node of el._gateState.inputNodes) {
        const y1 = Number(node.wire.getAttribute('y1'));
        const y2 = Number(node.wire.getAttribute('y2'));
        assert.ok(y1 >= cy - 20 && y1 <= cy + 20, `${inputs}-input wire y1=${y1} must be inside [${cy - 20}, ${cy + 20}]`);
        assert.ok(y2 >= cy - 20 && y2 <= cy + 20, `${inputs}-input wire y2=${y2} must be inside [${cy - 20}, ${cy + 20}]`);
      }
    }

    // 2-column sync across sibling columns within the same <section> + hidden:false contract
    const section = globalThis.document.createElement('section');
    const col1 = globalThis.document.createElement('div');
    const col2 = globalThis.document.createElement('div');
    const gateEl = globalThis.document.createElement('div');
    const ttEl = globalThis.document.createElement('div');
    col1.appendChild(gateEl);
    col2.appendChild(ttEl);
    section.appendChild(col1);
    section.appendChild(col2);

    assert.equal(EduWidgets.mountElement('truth-table', ttEl, { gate: 'NAND', inputs: 2, hidden: false }), true);
    assert.equal(ttEl._truthTableState.table.style.display, '', 'hidden:false must show truth-table initially');
    assert.equal(ttEl._truthTableState.button.textContent, '▲ Ẩn bảng trạng thái');

    const ttDefault = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('truth-table', ttDefault, { gate: 'NAND', inputs: 2 }), true);
    assert.equal(ttDefault._truthTableState.table.style.display, 'none', 'default truth-table must start hidden');
    assert.equal(ttDefault._truthTableState.button.textContent, '▶ Hiện bảng trạng thái');

    assert.equal(EduWidgets.mountElement('gate-simulator', gateEl, { gate: 'NAND', inputs: 2 }), true);
    // Toggle input A -> inputs become [1, 0] ("10") -> sibling truth table in col2 highlights row "10"
    gateEl._gateState.inputNodes[0].circle.listeners.click[0]();
    const rows = ttEl._truthTableState.table.querySelectorAll('tr');
    const activeRows = rows.filter((r) => r.classList.contains('active'));
    assert.equal(activeRows.length, 1);
    assert.equal(activeRows[0].dataset.inputs, '10', '2-column gate-simulator must sync active row across section');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('karnaugh-map v5.1: binary vs gray indexing equivalence, legacy data-var-names, XSS escaping, and ic-pinout DIP notch sweep', () => {
  const prevDoc = globalThis.document;
  globalThis.document = createMiniDOM();
  try {
    // 1. indexing: 'binary' vs 'gray' equivalence on 3-var and 4-var maps
    const kmGray = globalThis.document.createElement('div');
    const kmBin = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('kmap', kmGray, { vars: 4, minterms: [0, 2, 5, 7, 8, 10, 13, 15], indexing: 'gray' }), true);
    assert.equal(EduWidgets.mountElement('kmap', kmBin, { vars: 4, minterms: [0, 2, 5, 7, 8, 10, 13, 15], indexing: 'binary' }), true);

    assert.deepEqual(kmGray._kmapState.colLabels, ['00', '01', '11', '10']);
    assert.deepEqual(kmBin._kmapState.colLabels, ['00', '01', '10', '11']);
    assert.deepEqual(kmBin._kmapState.rowLabels, ['00', '01', '10', '11']);
    assert.equal(kmBin._kmapState.resultEl.innerHTML, kmGray._kmapState.resultEl.innerHTML, 'Binary and Gray K-maps must yield identical simplified result');

    // 2. XSS escaping on varNames in both K-map corner and QuineMcCluskey.piToTerm / piToSum
    const xssNames = ['<img src=x onerror=1>', 'B"C', 'D'];
    const kmXss = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('kmap', kmXss, { vars: 3, minterms: [1, 5], varNames: xssNames }), true);
    assert.ok(!kmXss._kmapState.corner.innerHTML.includes('<img'), 'K-map corner header must escape HTML in varNames');
    assert.ok(kmXss._kmapState.corner.innerHTML.includes('&lt;img'), 'K-map corner header must contain escaped &lt;img');
    assert.ok(!kmXss._kmapState.resultEl.innerHTML.includes('<img'), 'K-map SOP result must escape varNames');

    const posXss = QuineMcCluskey.solvePOS([3, 6], [1], 3, xssNames);
    assert.ok(!posXss.html.includes('<img'), 'QuineMcCluskey.solvePOS must escape varNames');
    assert.ok(posXss.html.includes('&lt;img'), 'QuineMcCluskey.solvePOS must contain escaped &lt;img');

    // 3. Legacy parser supports BOTH data-var-names and data-vars-names
    const legacySpec = EduWidgets._widgets.kmap;
    const legacy1 = globalThis.document.createElement('div');
    legacy1.setAttribute('data-vars', '3');
    legacy1.setAttribute('data-var-names', 'X,Y,Z');
    assert.deepEqual(legacySpec.parseLegacy(legacy1).varNames, ['X', 'Y', 'Z']);

    const legacy2 = globalThis.document.createElement('div');
    legacy2.setAttribute('data-vars', '3');
    legacy2.setAttribute('data-vars-names', 'P,Q,R');
    assert.deepEqual(legacySpec.parseLegacy(legacy2).varNames, ['P', 'Q', 'R']);

    // 4. ic-pinout DIP notch curves inward (A 8,8 0 0,0)
    const icEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('ic-pinout', icEl, { ic: '7400' }), true);
    const notch = icEl.querySelector('.ic-notch');
    assert.ok(notch, 'ic-pinout must render .ic-notch path');
    assert.ok(notch.getAttribute('d').includes('A 8,8 0 0,0'), 'DIP notch must sweep inward with A 8,8 0 0,0');
  } finally {
    globalThis.document = prevDoc;
  }
});

test('Core widgets v5.1: random-picker 23 non-repeating spins + reset, quiz-engine legacy TF, and registry unknown widget isolation', () => {
  const prevDoc = globalThis.document;
  const origSetTimeout = globalThis.setTimeout;
  const origClearTimeout = globalThis.clearTimeout;
  globalThis.document = createMiniDOM();

  try {
    // 1. Registry unknown widget isolation: returns false, does not throw, renders .widget-error
    const unknownEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('non-existent-widget-xyz', unknownEl, {}), false);
    const errNode = unknownEl.querySelector('.widget-error');
    assert.ok(errNode, 'Unknown widget must render .widget-error placeholder');
    assert.ok(errNode.textContent.includes('non-existent-widget-xyz'));

    // 2. random-picker: 23 non-repeating spins (decelerating setTimeout chain) + exhaustion + reset
    if (EduWidgets.has('random-picker')) {
      const timers = new Map();
      let nextId = 1;
      globalThis.setTimeout = (fn) => {
        const id = nextId++;
        timers.set(id, fn);
        return id;
      };
      globalThis.clearTimeout = (id) => { timers.delete(id); };

      const rpEl = globalThis.document.createElement('div');
      assert.equal(EduWidgets.mountElement('random-picker', rpEl, { max: 23 }), true);
      const spinBtn = rpEl.querySelector('.rp-spin-btn');
      const resetBtn = rpEl.querySelector('.rp-reset-btn');
      const display = rpEl.querySelector('.rp-display');

      const seen = new Set();
      for (let i = 0; i < 23; i++) {
        spinBtn.listeners.click[0]();
        let guard = 0;
        while (timers.size > 0 && guard++ < 40) {
          for (const [id, fn] of [...timers.entries()]) {
            if (timers.has(id)) {
              timers.delete(id);
              fn();
            }
          }
        }
        const picked = parseInt(display.textContent, 10);
        assert.ok(picked >= 1 && picked <= 23, `Picked value ${picked} out of range 1..23`);
        assert.equal(seen.has(picked), false, `Duplicate student number picked: ${picked}`);
        seen.add(picked);
      }
      assert.equal(seen.size, 23, 'Must pick all 23 unique students without repeating');

      // 24th spin shows done state
      spinBtn.listeners.click[0]();
      assert.equal(display.textContent, '✓ Hết!');

      // Reset clears history & allows spinning again (and mid-spin reset cancels pending setTimeout via clearTimeout)
      resetBtn.listeners.click[0]();
      assert.equal(display.textContent, '?');
      spinBtn.listeners.click[0]();
      assert.ok(timers.size > 0, 'Spin must schedule pending setTimeout step');
      resetBtn.listeners.click[0]();
      assert.equal(timers.size, 0, 'Reset mid-spin must cancel pending setTimeout');
      assert.equal(display.textContent, '?');

      spinBtn.listeners.click[0]();
      let guard = 0;
      while (timers.size > 0 && guard++ < 40) {
        for (const [id, fn] of [...timers.entries()]) {
          if (timers.has(id)) {
            timers.delete(id);
            fn();
          }
        }
      }
      const afterReset = parseInt(display.textContent, 10);
      assert.ok(afterReset >= 1 && afterReset <= 23, 'Spin after reset must produce valid number 1..23');

      globalThis.setTimeout = origSetTimeout;
      globalThis.clearTimeout = origClearTimeout;
    }

    // 3. quiz-engine legacy TF parsing & mount
    if (EduWidgets.has('quiz')) {
      const quizSpec = EduWidgets._widgets.quiz;
      const tfLegacyEl = globalThis.document.createElement('div');
      tfLegacyEl.className = 'quiz';
      tfLegacyEl.setAttribute('data-type', 'tf');
      tfLegacyEl.setAttribute('data-question', 'NAND(0,0) = 0?');
      tfLegacyEl.setAttribute('data-correct', 'false');
      tfLegacyEl.setAttribute('data-explanation', 'NAND(0,0) = 1');

      const parsedCfg = quizSpec.parseLegacy(tfLegacyEl);
      assert.equal(parsedCfg.type, 'tf');
      assert.equal(parsedCfg.correct, 1, 'Legacy TF data-correct="false" must map to option index 1 (Sai)');
      assert.equal(EduWidgets.mountElement('quiz', tfLegacyEl, parsedCfg), true);

      const opts = tfLegacyEl.querySelectorAll('.quiz-option');
      assert.equal(opts.length, 2, 'TF quiz must default to 2 options (Đúng / Sai)');
      // Click option 1 ("Sai") -> marked correct
      opts[1].listeners.click[0]();
      assert.equal(opts[1].classList.contains('correct'), true);
    }
  } finally {
    globalThis.setTimeout = origSetTimeout;
    globalThis.clearTimeout = origClearTimeout;
    globalThis.document = prevDoc;
  }
});

/* =========================================================================
 * 11. v5.3.0 Multi-Subject Core Tests: i18n, Quiz Tolerance & Picker Items
 * ========================================================================= */

test('EduWidgets.i18n v5.3: lang="en" renders English UI on quiz & random-picker while lang="vi" keeps exact Vietnamese strings', () => {
  const prevDoc = globalThis.document;
  const origSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn) => { fn(); return 0; };

  function makeLangDoc(langCode) {
    const dom = createMiniDOM();
    dom.documentElement = {
      lang: langCode,
      getAttribute: (k) => (k === 'lang' ? dom.documentElement.lang : null)
    };
    return dom;
  }

  try {
    // 1. English (lang="en")
    globalThis.document = makeLangDoc('en');
    assert.equal(EduWidgets.getLang(), 'en');

    const enQuizEl = globalThis.document.createElement('div');
    assert.equal(
      EduWidgets.mountElement('quiz', enQuizEl, {
        type: 'fill',
        question: 'Capital of France?',
        answers: ['Paris'],
        explanation: 'Paris is the capital of France.'
      }),
      true
    );
    const enSubmit = enQuizEl.querySelector('.quiz-fill-submit');
    const enInput = enQuizEl.querySelector('.quiz-fill-input');
    assert.equal(enSubmit.textContent, 'Check');

    // Wrong answer -> Retry button in English
    enInput.value = 'Lyon';
    enSubmit.listeners.click[0]();
    const enWrongBadge = enQuizEl.querySelector('.quiz-badge-wrong');
    const enRetryBtn = enQuizEl.querySelector('.quiz-retry-btn');
    assert.ok(enWrongBadge && enWrongBadge.textContent.includes('✗ Incorrect!'));
    assert.ok(enRetryBtn && enRetryBtn.textContent.includes('Retry'));

    // Click Retry -> re-renders -> enter correct answer -> "✓ Correct!"
    enRetryBtn.listeners.click[0]();
    const enInput2 = enQuizEl.querySelector('.quiz-fill-input');
    const enSubmit2 = enQuizEl.querySelector('.quiz-fill-submit');
    enInput2.value = 'Paris';
    enSubmit2.listeners.click[0]();
    const enOkBadge = enQuizEl.querySelector('.quiz-badge-correct');
    assert.equal(enOkBadge.textContent, '✓ Correct!');

    // TF default options in English
    const enTfEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('quiz', enTfEl, { type: 'tf', question: 'Earth orbits the Sun.', correct: true, explanation: 'True.' }), true);
    const enTfOpts = enTfEl.querySelectorAll('.quiz-option');
    assert.ok(enTfOpts[0].children[1].innerHTML.includes('True'));
    assert.ok(enTfOpts[1].children[1].innerHTML.includes('False'));

    // random-picker in English
    const enPickerEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('random-picker', enPickerEl, { max: 12 }), true);
    assert.ok(enPickerEl.querySelector('.rp-spin-btn').textContent.includes('PICK'));
    assert.ok(enPickerEl.querySelector('.rp-reset-btn').textContent.includes('Reset'));

    // 2. Vietnamese (lang="vi") keeps exact Vietnamese strings
    globalThis.document = makeLangDoc('vi');
    assert.equal(EduWidgets.getLang(), 'vi');

    const viQuizEl = globalThis.document.createElement('div');
    assert.equal(
      EduWidgets.mountElement('quiz', viQuizEl, {
        type: 'fill',
        question: 'Thủ đô Việt Nam?',
        answers: ['Hà Nội'],
        explanation: 'Hà Nội là thủ đô.'
      }),
      true
    );
    const viSubmit = viQuizEl.querySelector('.quiz-fill-submit');
    const viInput = viQuizEl.querySelector('.quiz-fill-input');
    assert.equal(viSubmit.textContent, 'Kiểm tra');

    viInput.value = 'Sai';
    viSubmit.listeners.click[0]();
    assert.ok(viQuizEl.querySelector('.quiz-badge-wrong').textContent.includes('✗ Chưa đúng!'));
    const viRetry = viQuizEl.querySelector('.quiz-retry-btn');
    assert.equal(viRetry.textContent, '↻ Làm lại');

    viRetry.listeners.click[0]();
    viQuizEl.querySelector('.quiz-fill-input').value = 'Hà Nội';
    viQuizEl.querySelector('.quiz-fill-submit').listeners.click[0]();
    assert.equal(viQuizEl.querySelector('.quiz-badge-correct').textContent, '✓ Chính xác!');

    const viPickerEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('random-picker', viPickerEl, { max: 23 }), true);
    assert.equal(viPickerEl.querySelector('.rp-spin-btn').textContent, '🎲 QUAY SỐ');
    assert.equal(viPickerEl.querySelector('.rp-reset-btn').textContent, '↺ Đặt lại');
  } finally {
    globalThis.setTimeout = origSetTimeout;
    globalThis.document = prevDoc;
  }
});

test('quiz v5.3: numeric fill tolerance accepts values within |x - expected| <= tolerance and rejects outside or non-numeric', () => {
  const prevDoc = globalThis.document;
  const origSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn) => { fn(); return 0; };
  const dom = createMiniDOM();
  dom.documentElement = { lang: 'en', getAttribute: (k) => (k === 'lang' ? 'en' : null) };
  globalThis.document = dom;

  try {
    function runFillAttempt(userVal) {
      const el = globalThis.document.createElement('div');
      assert.equal(
        EduWidgets.mountElement('quiz', el, {
          type: 'fill',
          question: 'Standard gravity g (m/s^2):',
          answers: ['9.81'],
          tolerance: 0.05,
          explanation: 'g = 9.81 m/s^2.'
        }),
        true
      );
      const input = el.querySelector('.quiz-fill-input');
      const btn = el.querySelector('.quiz-fill-submit');
      input.value = userVal;
      btn.listeners.click[0]();
      return {
        correct: input.classList.contains('correct'),
        wrong: input.classList.contains('wrong'),
        hasRetry: Boolean(el.querySelector('.quiz-retry-btn'))
      };
    }

    // Accepted: exact, within tolerance, exact boundary, and decimal-comma notation
    assert.deepEqual(runFillAttempt('9.81'), { correct: true, wrong: false, hasRetry: false });
    assert.deepEqual(runFillAttempt('9.84'), { correct: true, wrong: false, hasRetry: false });
    assert.deepEqual(runFillAttempt('9.76'), { correct: true, wrong: false, hasRetry: false });
    assert.deepEqual(runFillAttempt('9,80'), { correct: true, wrong: false, hasRetry: false });

    // Rejected: outside tolerance and non-numeric
    assert.deepEqual(runFillAttempt('9.90'), { correct: false, wrong: true, hasRetry: true });
    assert.deepEqual(runFillAttempt('9.70'), { correct: false, wrong: true, hasRetry: true });
    assert.deepEqual(runFillAttempt('not-a-number'), { correct: false, wrong: true, hasRetry: true });
  } finally {
    globalThis.setTimeout = origSetTimeout;
    globalThis.document = prevDoc;
  }
});

test('random-picker v5.3: custom items ["Team A", "Team B", "Team C"] non-repeating spin, exhaustion, and reset', () => {
  const prevDoc = globalThis.document;
  const origSetTimeout = globalThis.setTimeout;
  const origClearTimeout = globalThis.clearTimeout;
  const dom = createMiniDOM();
  dom.documentElement = { lang: 'en', getAttribute: (k) => (k === 'lang' ? 'en' : null) };
  globalThis.document = dom;

  const timers = new Map();
  let nextId = 1;
  globalThis.setTimeout = (fn) => {
    const id = nextId++;
    timers.set(id, fn);
    return id;
  };
  globalThis.clearTimeout = (id) => { timers.delete(id); };

  try {
    const teams = ['Team A', 'Team B', 'Team C'];
    const rpEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('random-picker', rpEl, { items: teams }), true);

    assert.equal(rpEl.querySelector('.rp-max-input'), null, 'Items mode should not render numeric max input');
    const spinBtn = rpEl.querySelector('.rp-spin-btn');
    const resetBtn = rpEl.querySelector('.rp-reset-btn');
    const display = rpEl.querySelector('.rp-display');
    assert.ok(display.classList.contains('rp-display-text'));
    assert.ok(spinBtn.textContent.includes('PICK'));
    assert.ok(resetBtn.textContent.includes('Reset'));

    const seen = new Set();
    for (let i = 0; i < teams.length; i++) {
      spinBtn.listeners.click[0]();
      let guard = 0;
      while (timers.size > 0 && guard++ < 40) {
        for (const [id, fn] of [...timers.entries()]) {
          if (timers.has(id)) {
            timers.delete(id);
            fn();
          }
        }
      }
      const picked = display.textContent;
      assert.ok(teams.includes(picked), `Unexpected picked item: ${picked}`);
      assert.equal(seen.has(picked), false, `Duplicate item picked before reset: ${picked}`);
      seen.add(picked);
    }
    assert.equal(seen.size, 3, 'Must pick all 3 unique teams without repeating');

    // 4th spin -> exhausted state
    spinBtn.listeners.click[0]();
    assert.equal(display.textContent, '✓ Done!');

    // Reset clears picked items and allows spinning again
    resetBtn.listeners.click[0]();
    assert.equal(display.textContent, '?');
    assert.equal(rpEl.querySelector('.rp-history').textContent, '');

    spinBtn.listeners.click[0]();
    let guard = 0;
    while (timers.size > 0 && guard++ < 40) {
      for (const [id, fn] of [...timers.entries()]) {
        if (timers.has(id)) {
          timers.delete(id);
          fn();
        }
      }
    }
    assert.ok(teams.includes(display.textContent), 'Spin after reset must pick a valid team');
  } finally {
    globalThis.setTimeout = origSetTimeout;
    globalThis.clearTimeout = origClearTimeout;
    globalThis.document = prevDoc;
  }
});

test('Core & DTSO widgets v5.3.1: quiz fill empty answers fallback (M2), R-key reveal on fill, localized controls tooltips, and white text on red chip 0', () => {
  const prevDoc = globalThis.document;
  const dom = createMiniDOM();
  dom.documentElement = { lang: 'en', getAttribute: (k) => (k === 'lang' ? 'en' : null) };
  globalThis.document = dom;

  try {
    // 1. M2: fill quiz with answers: [] must fall back to `correct`
    const m2El = globalThis.document.createElement('div');
    assert.equal(
      EduWidgets.mountElement('quiz', m2El, {
        type: 'fill',
        question: 'Binary of 5:',
        answers: [],
        correct: '101',
        explanation: '5 = 4 + 1 = 101.'
      }),
      true
    );
    const m2Input = m2El.querySelector('.quiz-fill-input');
    const m2Submit = m2El.querySelector('.quiz-fill-submit');
    m2Input.value = '101';
    m2Submit.listeners.click[0]();
    assert.equal(m2Input.classList.contains('correct'), true, 'Empty answers: [] must accept cfg.correct');

    // 2. R-key reveal (`_quizReveal`) on fill quiz
    const rEl = globalThis.document.createElement('div');
    assert.equal(
      EduWidgets.mountElement('quiz', rEl, {
        type: 'fill',
        question: 'Speed of light in vacuum (10^8 m/s)?',
        answers: ['3.0'],
        explanation: 'c ≈ 3.0 × 10^8 m/s.'
      }),
      true
    );
    rEl._quizReveal();
    const rInput = rEl.querySelector('.quiz-fill-input');
    const rSubmit = rEl.querySelector('.quiz-fill-submit');
    const rBadge = rEl.querySelector('.quiz-badge-correct');
    const rExp = rEl.querySelector('.quiz-explanation');
    assert.equal(rInput.value, '3.0');
    assert.equal(rInput.disabled, true);
    assert.equal(rSubmit.disabled, true);
    assert.equal(rInput.classList.contains('correct'), true);
    assert.ok(rBadge && rBadge.textContent.includes('✓ Correct!') && rBadge.textContent.includes('3.0'));
    assert.equal(rExp.classList.contains('visible'), true);
    // Calling _quizReveal a second time is idempotent
    rEl._quizReveal();
    assert.equal(rEl.querySelectorAll('.quiz-badge').length, 1);

    // 3. Localized Chalkboard/Pen control tooltips in registry
    assert.equal(EduWidgets.t('controls.pen'), 'Toggle slide annotation pen (C)');
    assert.equal(EduWidgets.t('controls.chalkboard'), 'Toggle chalkboard (B)');
    dom.documentElement.lang = 'vi';
    assert.equal(EduWidgets.t('controls.pen'), 'Bật/tắt bút ghi chú trên slide (C)');
    assert.equal(EduWidgets.t('controls.chalkboard'), 'Bật/tắt bảng đen (B)');

    // 4. gate-exercise chip "0" uses crisp white text (#ffffff) on red background in both pool and dropzone
    const geEl = globalThis.document.createElement('div');
    assert.equal(EduWidgets.mountElement('tt-exercise', geEl, { gate: 'NAND' }), true);
    const chip0 = geEl.querySelectorAll('.ge-chip').find((c) => c.dataset.value === '0');
    assert.ok(chip0, 'Expected chip with value 0');
    assert.equal(chip0.style.color, '#ffffff');
    const dz0 = geEl.querySelector('.ge-drop');
    chip0.listeners.click[0]({ stopPropagation() {} });
    dz0.listeners.click[0]({ stopPropagation() {} });
    assert.equal(dz0.style.color, '#ffffff');
  } finally {
    globalThis.document = prevDoc;
  }
});

/* =========================================================================
 * 12. v6.0.0 Universal Pack: Hygiene, EduMathExpr Security, Cloze & 4 Widgets
 * ========================================================================= */

test('Universal v6.0 files use IIFE wrapping, zero hardcoded hex, zero eval/Function, and register metadata', () => {
  for (const fname of ALL_UNIVERSAL_FILES) {
    const src = fs.readFileSync(path.join(UNIVERSAL_DIR, fname), 'utf8');
    assert.match(
      src,
      /\(function\s*\(\s*root\s*\)\s*\{\s*['"]use strict['"];/,
      `${fname} must start with IIFE (function (root) { 'use strict';`
    );
    assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b/, `${fname} must not contain hardcoded hex colors`);
    assert.doesNotMatch(src, /\b(?:eval|Function)\s*\(/, `${fname} must not invoke eval() or Function()`);
    const lines = src.split('\n');
    for (let i = 0; i < lines.length; i++) {
      assert.doesNotMatch(
        lines[i],
        /^(class|let|const)\s+/,
        `${fname}:${i + 1} has bare top-level declaration: ${lines[i]}`
      );
    }
  }

  for (const id of ['match-order', 'diagram-hotspot', 'branching-scenario', 'parametric-plot']) {
    assert.equal(EduWidgets.has(id), true, `Universal widget "${id}" must be registered`);
    const meta = EduWidgets.getMeta(id);
    assert.equal(meta.group, 'universal');
    assert.ok(meta.title && meta.description && meta.schema && meta.configExample);
  }
});

test('EduMathExpr v6.0 safely evaluates math expressions and blocks prototype/global/eval injection', () => {
  const cjsMath = loadAsCommonJS(path.join(UNIVERSAL_DIR, 'math-expr.js')).exports;
  assert.equal(typeof cjsMath.parse, 'function');
  assert.equal(typeof cjsMath.evaluate, 'function');

  // Precedence, right-assoc power, unary minus, scientific notation, implicit multiplication, constants & functions
  assert.equal(EduMathExpr.evaluate('2^3^2', {}), 512);
  assert.equal(EduMathExpr.evaluate('-x^2', { x: 3 }), -9);
  assert.ok(Math.abs(EduMathExpr.evaluate('1.5e-2 + 2x + 3(x+1)', { x: 2 }) - 13.015) < 1e-12);
  assert.ok(Math.abs(EduMathExpr.evaluate('2*pi*sqrt(m/k)', { m: 1, k: 16 }) - Math.PI / 2) < 1e-12);
  assert.ok(Math.abs(EduMathExpr.evaluate('A*sin(w*t)', { A: 2, w: Math.PI / 2, t: 1 }) - 2) < 1e-12);
  assert.ok(Number.isNaN(EduMathExpr.evaluate('1 / x', { x: 0 })), 'Division by zero must return NaN');
  assert.ok(Number.isNaN(EduMathExpr.evaluate('sqrt(-1)', {})), 'sqrt(-1) must return NaN');

  // Security blocks: prototype keys, globals, eval/Function, disallowed funcs, oversized expr & deep nesting
  for (const bad of [
    '__proto__',
    'constructor',
    'prototype',
    'window',
    'globalThis',
    'process',
    'eval(1)',
    'Function("return 1")',
    'alert(1)',
    'toString(x)'
  ]) {
    assert.throws(() => EduMathExpr.parse(bad), /Forbidden|Disallowed/i, `Must block "${bad}"`);
  }
  assert.throws(() => EduMathExpr.parse('x+' .repeat(260) + '1'), /maximum length/i);
  assert.throws(() => EduMathExpr.parse('('.repeat(45) + '1' + ')'.repeat(45)), /recursion depth/i);
  assert.ok(Number.isNaN(EduMathExpr.evaluate('toString + 1', {})), 'Unbound prototype property must not resolve');
});

test('Core quiz type="cloze" grades multi-blank answers with tolerance, retry, i18n, and R-key reveal', () => {
  const prevDoc = globalThis.document;
  const origSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn) => { fn(); return 0; };
  const dom = createMiniDOM();
  dom.documentElement = { lang: 'en', getAttribute: (k) => (k === 'lang' ? dom.documentElement.lang : null) };
  globalThis.document = dom;

  try {
    const el = dom.createElement('div');
    const cfg = {
      type: 'cloze',
      question: 'At {{blank}}, gravity is g = {{blank}} m/s^2.',
      blanks: [
        { answers: ['sea level'] },
        { answers: ['9.81'], tolerance: 0.05 }
      ],
      explanation: 'Standard g at sea level is 9.81 m/s^2.'
    };
    assert.equal(EduWidgets.mountElement('quiz', el, cfg), true);
    const inputs = el.querySelectorAll('.quiz-cloze-input');
    const submit = el.querySelector('.quiz-cloze-submit');
    assert.equal(inputs.length, 2);
    assert.equal(submit.textContent, 'Check all');

    // Wrong 1st blank + close comma-decimal 2nd blank
    inputs[0].value = 'mountain';
    inputs[1].value = '9,80';
    submit.listeners.click[0]();
    assert.equal(inputs[0].classList.contains('wrong'), true);
    assert.equal(inputs[1].classList.contains('correct'), true);
    assert.ok(el.querySelector('.quiz-badge-wrong'));
    const retry = el.querySelector('.quiz-retry-btn');
    assert.ok(retry && retry.textContent.includes('Retry'));

    // Retry and reveal via R-key handler `_quizReveal`
    retry.listeners.click[0]();
    el._quizReveal();
    const rInputs = el.querySelectorAll('.quiz-cloze-input');
    assert.equal(rInputs[0].value, 'sea level');
    assert.equal(rInputs[1].value, '9.81');
    assert.equal(rInputs[0].disabled, true);
    assert.ok(el.querySelector('.quiz-badge-correct'));
  } finally {
    globalThis.setTimeout = origSetTimeout;
    globalThis.document = prevDoc;
  }
});

test('Universal widgets v6.0: match-order, diagram-hotspot, branching-scenario & parametric-plot DOM behaviors', () => {
  const prevDoc = globalThis.document;
  const dom = createMiniDOM();
  dom.documentElement = { lang: 'vi', getAttribute: (k) => (k === 'lang' ? 'vi' : null) };
  globalThis.document = dom;

  try {
    // 1. match-order (match mode & order mode)
    const moMatch = dom.createElement('div');
    const pairs = [
      { left: 'Cầu co giãn', right: '|Ed| > 1' },
      { left: 'Cầu ít co giãn', right: '|Ed| < 1' },
      { left: 'Hàng thứ cấp', right: 'EI < 0' }
    ];
    assert.equal(EduWidgets.mountElement('match-order', moMatch, { mode: 'match', pairs }), true);
    const leftBtns = moMatch.querySelectorAll('.mo-left-item');
    const rightBtns = moMatch.querySelectorAll('.mo-right-item');
    assert.equal(leftBtns.length, 3);
    assert.equal(rightBtns.length, 3);
    // Initial shuffle must not equal identity slot mapping
    assert.ok(rightBtns.some((rb, idx) => !rb.querySelector('.mo-item-text').innerHTML.includes(pairs[idx].right.replace('<', '&lt;'))));
    // Reveal displays all 3 correct pairs
    moMatch._widgetReveal();
    assert.ok(moMatch.querySelector('.mo-result-correct'));

    const moOrder = dom.createElement('div');
    const orderItems = ['Bước 1', 'Bước 2', 'Bước 3'];
    assert.equal(EduWidgets.mountElement('match-order', moOrder, { mode: 'order', items: orderItems }), true);
    const initOrder = moOrder.querySelectorAll('.mo-order-row').map((r) => Number(r.dataset.origIndex));
    assert.notDeepEqual(initOrder, [0, 1, 2], 'Order mode must start shuffled');
    moOrder._widgetReveal();
    assert.deepEqual(
      moOrder.querySelectorAll('.mo-order-row').map((r) => Number(r.dataset.origIndex)),
      [0, 1, 2]
    );

    // 2. diagram-hotspot: slot-content preservation + explore + quiz modes
    const dhExplore = dom.createElement('div');
    const svgSlot = dom.createElement('svg');
    dhExplore.appendChild(svgSlot);
    assert.equal(EduWidgets.mountElement('diagram-hotspot', dhExplore, {
      mode: 'explore',
      title: 'Test Diagram',
      hotspots: [
        { id: 'a', x: 25, y: 40, label: 'Điểm A', detail: 'Chi tiết A' },
        { id: 'b', x: 75, y: 60, label: 'Điểm B', detail: 'Chi tiết B' }
      ]
    }), true);
    const stage = dhExplore.querySelector('.dh-stage');
    assert.ok(stage.children.includes(svgSlot), 'diagram-hotspot must preserve child SVG inside .dh-stage');
    const pins = dhExplore.querySelectorAll('.dh-pin');
    assert.equal(pins[0].style.left, '25%');
    assert.equal(pins[0].style.top, '40%');
    pins[0].listeners.click[0]();
    assert.equal(pins[0].classList.contains('dh-pin-active'), true);
    assert.ok(dhExplore.querySelector('.dh-counter').textContent.includes('1/2'));

    // 3. branching-scenario: navigation, feedback, Back, Restart & Reveal
    const bsEl = dom.createElement('div');
    assert.equal(EduWidgets.mountElement('branching-scenario', bsEl, {
      title: 'Kịch bản quyết định',
      start: 's1',
      nodes: {
        s1: {
          badge: 'Khởi đầu',
          text: 'Chọn hướng xử lý',
          choices: [
            { label: 'Đáp án chuẩn', next: 's2', feedback: 'Tốt!' },
            { label: 'Đáp án sai', next: 'bad', feedback: 'Cẩn thận!' }
          ]
        },
        s2: { badge: 'Kết thúc', text: 'Thành công', outcome: 'optimal' },
        bad: { badge: 'Rủi ro', text: 'Thất bại', outcome: 'risk' }
      }
    }), true);
    bsEl.querySelectorAll('.bs-choice-btn')[0].listeners.click[0]();
    assert.ok(bsEl.querySelector('.bs-outcome-optimal'));
    assert.equal(bsEl.querySelectorAll('.bs-crumb').length, 2);
    bsEl._widgetReveal();
    assert.ok(bsEl.querySelector('.bs-reveal-hint').textContent.includes('Đáp án chuẩn'));
    bsEl.querySelector('.bs-back-btn').listeners.click[0]();
    assert.equal(bsEl.querySelectorAll('.bs-crumb').length, 1);

    // 4. parametric-plot: SVG curve rendering, slider update & reset (0 eval)
    const ppEl = dom.createElement('div');
    assert.equal(EduWidgets.mountElement('parametric-plot', ppEl, {
      title: 'Linear & Sine',
      xRange: [0, 10],
      yRange: [0, 20],
      params: [{ name: 'a', label: 'Slope', min: 1, max: 3, step: 0.5, value: 1 }],
      curves: [{ expr: 'a * x', label: 'y = ax', color: 'accent' }],
      markers: [{ xExpr: '5', yExpr: 'a * 5', label: 'Mid' }],
      readout: [{ label: 'MidY', expr: 'a * 5', decimals: 1 }]
    }), true);
    const pathEl = ppEl.querySelector('.pp-curve');
    const initD = pathEl.getAttribute('d');
    assert.ok(initD.startsWith('M ') && initD.includes(' L '), 'Expected sampled SVG path');
    assert.equal(ppEl.querySelector('.pp-readout-val').textContent, '5.0');

    const slider = ppEl.querySelector('.pp-slider-input');
    slider.value = '2';
    slider.listeners.input[0]();
    assert.notEqual(pathEl.getAttribute('d'), initD, 'Curve SVG path must update when slider moves');
    assert.equal(ppEl.querySelector('.pp-readout-val').textContent, '10.0');

    ppEl.querySelector('.pp-reset-btn').listeners.click[0]();
    assert.equal(pathEl.getAttribute('d'), initD, 'Reset button must restore initial curve');
    assert.equal(ppEl.querySelector('.pp-readout-val').textContent, '5.0');
  } finally {
    globalThis.document = prevDoc;
  }
});





