/**
 * LogicCore - Shared pure logic engine for Digital Electronics widgets (v5).
 * Provides gate evaluation, number/code conversions (BCD, XS3, Gray),
 * and Boolean expression parsing/evaluation/HTML rendering/variable extraction.
 *
 * UMD: attaches to `EduWidgets.LogicCore` and exports via `module.exports` for Node tests.
 */
(function (root) {
  'use strict';

  function toBit(v) {
    return (v === 1 || v === '1' || v === true) ? 1 : 0;
  }

  /**
   * Compute digital logic gate output from input bits (0/1).
   * @param {string} type Gate name: AND, OR, NOT, NAND, NOR, XOR, XNOR, BUF
   * @param {Array<number|boolean|string>} inputs Input values
   * @returns {number} 0 or 1
   */
  function computeGate(type, inputs) {
    var t = String(type || '').toUpperCase().trim();
    var arr = Array.isArray(inputs)
      ? inputs.map(toBit)
      : [toBit(inputs)];

    switch (t) {
      case 'AND':
        return arr.length > 0 && arr.every(function (v) { return v === 1; }) ? 1 : 0;
      case 'OR':
        return arr.some(function (v) { return v === 1; }) ? 1 : 0;
      case 'NOT':
        return arr[0] === 1 ? 0 : 1;
      case 'NAND':
        return arr.length > 0 && arr.every(function (v) { return v === 1; }) ? 0 : 1;
      case 'NOR':
        return arr.some(function (v) { return v === 1; }) ? 0 : 1;
      case 'XOR':
        return arr.reduce(function (a, b) { return a ^ b; }, 0);
      case 'XNOR':
        return arr.reduce(function (a, b) { return a ^ b; }, 0) === 0 ? 1 : 0;
      case 'BUF':
      case 'BUFFER':
        return arr[0] === 1 ? 1 : 0;
      default:
        return 0;
    }
  }

  /**
   * Convert non-negative decimal integer to 8421 BCD string (4 bits per decimal digit).
   * @param {number} n
   * @returns {string}
   */
  function toBCD(n) {
    var val = Math.max(0, Math.floor(Number(n) || 0));
    return String(val).split('').map(function (d) {
      return parseInt(d, 10).toString(2).padStart(4, '0');
    }).join(' ');
  }

  /**
   * Convert non-negative decimal integer to Excess-3 (XS3) string (4 bits per decimal digit).
   * @param {number} n
   * @returns {string}
   */
  function toXS3(n) {
    var val = Math.max(0, Math.floor(Number(n) || 0));
    return String(val).split('').map(function (d) {
      return (parseInt(d, 10) + 3).toString(2).padStart(4, '0');
    }).join(' ');
  }

  /**
   * Convert non-negative decimal integer to Gray code bitstring.
   * @param {number} n
   * @param {number} [minBits=4]
   * @returns {string}
   */
  function toGray(n, minBits) {
    var val = Math.max(0, Math.floor(Number(n) || 0));
    var gray = (val ^ (val >>> 1)) >>> 0;
    var bits = Math.max(minBits || 4, val.toString(2).length);
    return gray.toString(2).padStart(bits, '0');
  }

  /**
   * Convert binary bitstring to Gray code bitstring.
   * @param {string} binStr
   * @returns {string}
   */
  function binToGray(binStr) {
    var s = String(binStr == null ? '' : binStr).replace(/\s+/g, '');
    if (!s) return '';
    var g = s[0];
    for (var i = 1; i < s.length; i++) {
      var prev = parseInt(s[i - 1], 10) ? 1 : 0;
      var cur = parseInt(s[i], 10) ? 1 : 0;
      g += String(prev ^ cur);
    }
    return g;
  }

  /**
   * Convert Gray code bitstring to binary bitstring.
   * @param {string} grayStr
   * @returns {string}
   */
  function grayToBin(grayStr) {
    var s = String(grayStr == null ? '' : grayStr).replace(/\s+/g, '');
    if (!s) return '';
    var b = s[0];
    for (var i = 1; i < s.length; i++) {
      var prevBin = parseInt(b[i - 1], 10) ? 1 : 0;
      var curGray = parseInt(s[i], 10) ? 1 : 0;
      b += String(prevBin ^ curGray);
    }
    return b;
  }

  /* ===== Boolean Expression Parser, Evaluator & HTML Renderer ===== */

  function tokenizeBoolean(expr) {
    var src = String(expr == null ? '' : expr);
    var tokens = [];
    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (/\s/.test(ch)) continue;
      if (ch === '(') {
        tokens.push({ type: 'LPAREN' });
      } else if (ch === ')') {
        tokens.push({ type: 'RPAREN' });
      } else if (ch === '+' || ch === '|' || ch === '\u2228') {
        tokens.push({ type: 'OR' });
      } else if (ch === '^' || ch === '\u2295') {
        tokens.push({ type: 'XOR' });
      } else if (ch === '!' || ch === '~' || ch === '\u00AC') {
        tokens.push({ type: 'NOT' });
      } else if (ch === "'" || ch === '\u0304' || ch === '\u0305') {
        tokens.push({ type: 'POST_NOT' });
      } else if (ch === '*' || ch === '\u00B7' || ch === '&' || ch === '\u2227' || ch === '.') {
        tokens.push({ type: 'AND' });
      } else if (ch === '0' || ch === '1') {
        tokens.push({ type: 'CONST', value: ch === '1' ? 1 : 0 });
      } else if (/[A-Za-z]/.test(ch)) {
        var name = ch.toUpperCase();
        // Attach optional ASCII/Unicode subscript digits and underscores (e.g. X1, Q0, A_1, X₁, X₂)
        while (i + 1 < src.length && /[0-9\u2080-\u2089_]/.test(src[i + 1])) {
          name += src[i + 1];
          i++;
        }
        tokens.push({ type: 'VAR', name: name });
      }
    }
    return tokens;
  }

  function parseOr(tokens, pos) {
    var left = parseXor(tokens, pos);
    while (pos.i < tokens.length && tokens[pos.i].type === 'OR') {
      pos.i++;
      left = { op: 'OR', args: [left, parseXor(tokens, pos)] };
    }
    return left;
  }

  function parseXor(tokens, pos) {
    var left = parseAnd(tokens, pos);
    while (pos.i < tokens.length && tokens[pos.i].type === 'XOR') {
      pos.i++;
      left = { op: 'XOR', args: [left, parseAnd(tokens, pos)] };
    }
    return left;
  }

  function parseAnd(tokens, pos) {
    var left = parseUnary(tokens, pos);
    while (pos.i < tokens.length) {
      var t = tokens[pos.i];
      if (t.type === 'AND') {
        pos.i++;
        left = { op: 'AND', args: [left, parseUnary(tokens, pos)] };
      } else if (t.type === 'VAR' || t.type === 'CONST' || t.type === 'NOT' || t.type === 'LPAREN') {
        // Implicit AND via juxtaposition: AB, A!B, (A+B)(C+D)
        left = { op: 'AND', args: [left, parseUnary(tokens, pos)] };
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(tokens, pos) {
    if (pos.i < tokens.length && tokens[pos.i].type === 'NOT') {
      pos.i++;
      return { op: 'NOT', args: [parseUnary(tokens, pos)] };
    }
    return parsePostfix(tokens, pos);
  }

  function parsePostfix(tokens, pos) {
    var node = parseAtom(tokens, pos);
    while (pos.i < tokens.length && tokens[pos.i].type === 'POST_NOT') {
      pos.i++;
      node = { op: 'NOT', args: [node] };
    }
    return node;
  }

  function parseAtom(tokens, pos) {
    if (pos.i >= tokens.length) {
      throw new Error('Unexpected end of Boolean expression');
    }
    var t = tokens[pos.i];
    if (t.type === 'VAR') {
      pos.i++;
      return { op: 'VAR', name: t.name };
    }
    if (t.type === 'CONST') {
      pos.i++;
      return { op: 'CONST', value: t.value };
    }
    if (t.type === 'LPAREN') {
      pos.i++;
      var node = parseOr(tokens, pos);
      if (pos.i >= tokens.length || tokens[pos.i].type !== 'RPAREN') {
        throw new Error('Missing closing parenthesis ")" in Boolean expression');
      }
      pos.i++;
      return node;
    }
    throw new Error('Unexpected token "' + t.type + '" at position ' + pos.i);
  }

  /**
   * Parse a Boolean expression string into an AST.
   * Supports !, ~, ', combining overline (X̄), *, ·, +, ^, ⊕, parentheses, constants 0/1.
   * @param {string} expr
   * @returns {object} AST node
   */
  function parseBooleanExpr(expr) {
    var tokens = tokenizeBoolean(expr);
    if (tokens.length === 0) return { op: 'CONST', value: 0 };
    var pos = { i: 0 };
    var ast = parseOr(tokens, pos);
    if (pos.i < tokens.length) {
      throw new Error(
        'Unexpected trailing token "' + tokens[pos.i].type +
        '" at position ' + pos.i + ' in Boolean expression: "' + expr + '"'
      );
    }
    return ast;
  }

  /**
   * Evaluate a parsed Boolean AST against a variable assignment map.
   * @param {object} ast
   * @param {object} env Map of varName -> 0|1|boolean
   * @returns {number} 0 or 1
   */
  function evalBooleanAst(ast, env) {
    if (!ast) return 0;
    var map = env || {};
    switch (ast.op) {
      case 'CONST':
        return ast.value ? 1 : 0;
      case 'VAR':
        return toBit(map[ast.name]);
      case 'NOT':
        return evalBooleanAst(ast.args[0], map) ? 0 : 1;
      case 'AND':
        return (evalBooleanAst(ast.args[0], map) & evalBooleanAst(ast.args[1], map)) ? 1 : 0;
      case 'OR':
        return (evalBooleanAst(ast.args[0], map) | evalBooleanAst(ast.args[1], map)) ? 1 : 0;
      case 'XOR':
        return (evalBooleanAst(ast.args[0], map) ^ evalBooleanAst(ast.args[1], map)) ? 1 : 0;
      default:
        return 0;
    }
  }

  function escapeHTML(str) {
    if (root.EduWidgets && typeof root.EduWidgets.escapeHTML === 'function') {
      return root.EduWidgets.escapeHTML(str);
    }
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Render a Boolean AST into clean HTML with `<span class="over">...</span>` for negations.
   * Example: `!(A*B)` -> `<span class="over">(A·B)</span>`.
   * @param {object} ast
   * @returns {string}
   */
  function astToHTML(ast) {
    if (!ast) return '0';
    switch (ast.op) {
      case 'CONST':
        return String(ast.value ? 1 : 0);
      case 'VAR':
        return escapeHTML(ast.name);
      case 'NOT': {
        var child = ast.args[0];
        if (!child) return '<span class="over">0</span>';
        if (child.op === 'AND' || child.op === 'OR' || child.op === 'XOR') {
          return '<span class="over">(' + astToHTML(child) + ')</span>';
        }
        return '<span class="over">' + astToHTML(child) + '</span>';
      }
      case 'AND': {
        var l = ast.args[0];
        var r = ast.args[1];
        var ls = (l.op === 'OR' || l.op === 'XOR') ? '(' + astToHTML(l) + ')' : astToHTML(l);
        var rs = (r.op === 'OR' || r.op === 'XOR') ? '(' + astToHTML(r) + ')' : astToHTML(r);
        return ls + '\u00B7' + rs;
      }
      case 'XOR': {
        var xl = ast.args[0];
        var xr = ast.args[1];
        var xls = xl.op === 'OR' ? '(' + astToHTML(xl) + ')' : astToHTML(xl);
        var xrs = xr.op === 'OR' ? '(' + astToHTML(xr) + ')' : astToHTML(xr);
        return xls + ' \u2295 ' + xrs;
      }
      case 'OR':
        return astToHTML(ast.args[0]) + ' + ' + astToHTML(ast.args[1]);
      default:
        return '';
    }
  }

  /**
   * Extract sorted unique variable names referenced in a Boolean AST.
   * @param {object} ast
   * @returns {string[]}
   */
  function extractVars(ast) {
    var seen = {};
    var out = [];
    function walk(node) {
      if (!node) return;
      if (node.op === 'VAR' && node.name && node.name !== '?') {
        if (!seen[node.name]) {
          seen[node.name] = true;
          out.push(node.name);
        }
        return;
      }
      if (Array.isArray(node.args)) {
        for (var i = 0; i < node.args.length; i++) {
          walk(node.args[i]);
        }
      }
    }
    walk(ast);
    out.sort();
    return out;
  }

  var LogicCore = {
    computeGate: computeGate,
    toBCD: toBCD,
    toXS3: toXS3,
    toGray: toGray,
    binToGray: binToGray,
    grayToBin: grayToBin,
    parseBooleanExpr: parseBooleanExpr,
    evalBooleanAst: evalBooleanAst,
    astToHTML: astToHTML,
    extractVars: extractVars
  };

  if (root.EduWidgets) {
    root.EduWidgets.LogicCore = LogicCore;
  } else {
    root.EduWidgets = { LogicCore: LogicCore };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LogicCore;
  }
})(typeof window !== 'undefined' ? window : globalThis);
