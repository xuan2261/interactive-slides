/**
 * EduMathExpr (v6.0) - Safe, sandbox-free mathematical expression parser and evaluator.
 * Pure tokenizer + recursive-descent parser (zero eval / zero Function constructor).
 * UMD export: root.EduMathExpr + CommonJS module.exports.
 */
(function (root) {
  'use strict';

  var MAX_EXPR_LENGTH = 512;
  var MAX_RECURSION_DEPTH = 40;

  var ALLOWED_FUNCTIONS = Object.create(null);
  ALLOWED_FUNCTIONS.sin = Math.sin;
  ALLOWED_FUNCTIONS.cos = Math.cos;
  ALLOWED_FUNCTIONS.tan = Math.tan;
  ALLOWED_FUNCTIONS.asin = Math.asin;
  ALLOWED_FUNCTIONS.acos = Math.acos;
  ALLOWED_FUNCTIONS.atan = Math.atan;
  ALLOWED_FUNCTIONS.sinh = Math.sinh;
  ALLOWED_FUNCTIONS.cosh = Math.cosh;
  ALLOWED_FUNCTIONS.tanh = Math.tanh;
  ALLOWED_FUNCTIONS.exp = Math.exp;
  ALLOWED_FUNCTIONS.ln = Math.log;
  ALLOWED_FUNCTIONS.log = Math.log;
  ALLOWED_FUNCTIONS.log10 = Math.log10;
  ALLOWED_FUNCTIONS.sqrt = Math.sqrt;
  ALLOWED_FUNCTIONS.abs = Math.abs;
  ALLOWED_FUNCTIONS.min = Math.min;
  ALLOWED_FUNCTIONS.max = Math.max;
  ALLOWED_FUNCTIONS.floor = Math.floor;
  ALLOWED_FUNCTIONS.ceil = Math.ceil;
  ALLOWED_FUNCTIONS.round = Math.round;
  ALLOWED_FUNCTIONS.pow = Math.pow;
  ALLOWED_FUNCTIONS.sign = Math.sign;

  var CONSTANTS = Object.create(null);
  CONSTANTS.pi = Math.PI;
  CONSTANTS.e = Math.E;

  var FORBIDDEN_IDENTS = Object.create(null);
  [
    '__proto__',
    'constructor',
    'prototype',
    'window',
    'globalThis',
    'self',
    'document',
    'process',
    'eval',
    'Function'
  ].forEach(function (name) {
    FORBIDDEN_IDENTS[name] = true;
  });

  function isSafeIdent(name) {
    if (typeof name !== 'string') return false;
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return false;
    if (Object.prototype.hasOwnProperty.call(FORBIDDEN_IDENTS, name)) return false;
    return true;
  }

  function isDigit(ch) {
    return ch >= '0' && ch <= '9';
  }

  function isIdentStart(ch) {
    return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
  }

  function isIdentPart(ch) {
    return isIdentStart(ch) || isDigit(ch);
  }

  function isWhitespace(ch) {
    return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v';
  }

  function tokenize(expr) {
    var tokens = [];
    var len = expr.length;
    var i = 0;

    while (i < len) {
      var ch = expr.charAt(i);
      if (isWhitespace(ch)) {
        i++;
        continue;
      }

      if (isDigit(ch) || (ch === '.' && i + 1 < len && isDigit(expr.charAt(i + 1)))) {
        var start = i;
        while (i < len && isDigit(expr.charAt(i))) {
          i++;
        }
        if (i < len && expr.charAt(i) === '.') {
          i++;
          while (i < len && isDigit(expr.charAt(i))) {
            i++;
          }
        }
        if (i < len && (expr.charAt(i) === 'e' || expr.charAt(i) === 'E')) {
          var expPos = i + 1;
          if (expPos < len && (expr.charAt(expPos) === '+' || expr.charAt(expPos) === '-')) {
            expPos++;
          }
          if (expPos < len && isDigit(expr.charAt(expPos))) {
            i = expPos;
            while (i < len && isDigit(expr.charAt(i))) {
              i++;
            }
          }
        }
        var numStr = expr.slice(start, i);
        var numVal = Number(numStr);
        if (!Number.isFinite(numVal)) {
          throw new Error('Invalid number literal "' + numStr + '" at position ' + start);
        }
        tokens.push({ type: 'NUM', value: numVal, pos: start });
        continue;
      }

      if (isIdentStart(ch)) {
        var idStart = i;
        i++;
        while (i < len && isIdentPart(expr.charAt(i))) {
          i++;
        }
        var ident = expr.slice(idStart, i);
        if (!isSafeIdent(ident)) {
          throw new Error('Forbidden identifier "' + ident + '" at position ' + idStart);
        }
        tokens.push({ type: 'IDENT', value: ident, pos: idStart });
        continue;
      }

      if (
        ch === '+' ||
        ch === '-' ||
        ch === '*' ||
        ch === '/' ||
        ch === '^' ||
        ch === '(' ||
        ch === ')' ||
        ch === ','
      ) {
        tokens.push({ type: ch, value: ch, pos: i });
        i++;
        continue;
      }

      throw new Error('Unexpected character "' + ch + '" at position ' + i);
    }

    return tokens;
  }

  function parse(expr) {
    if (typeof expr !== 'string') {
      throw new Error('Expression must be a string');
    }
    if (expr.length > MAX_EXPR_LENGTH) {
      throw new Error('Expression exceeds maximum length (' + MAX_EXPR_LENGTH + ')');
    }
    var trimmed = expr.trim();
    if (!trimmed) {
      throw new Error('Expression is empty');
    }

    var tokens = tokenize(expr);
    if (tokens.length === 0) {
      throw new Error('Expression is empty');
    }

    var pos = 0;

    function peek() {
      return pos < tokens.length ? tokens[pos] : null;
    }

    function prev() {
      return pos > 0 ? tokens[pos - 1] : null;
    }

    function consume() {
      return tokens[pos++];
    }

    function checkDepth(depth) {
      if (depth > MAX_RECURSION_DEPTH) {
        throw new Error('Expression exceeds maximum recursion depth (' + MAX_RECURSION_DEPTH + ')');
      }
    }

    function canImplicitMul() {
      var p = prev();
      var n = peek();
      if (!p || !n) return false;
      var leftOk = p.type === 'NUM' || p.type === ')';
      var rightOk = n.type === 'IDENT' || n.type === '(';
      return leftOk && rightOk;
    }

    function parseExpr(depth) {
      checkDepth(depth);
      var node = parseTerm(depth);
      while (peek() && (peek().type === '+' || peek().type === '-')) {
        var op = consume().type;
        var right = parseTerm(depth);
        node = { type: 'binary', op: op, left: node, right: right };
      }
      return node;
    }

    function parseTerm(depth) {
      checkDepth(depth);
      var node = parseUnary(depth);
      while (peek()) {
        var next = peek();
        if (next.type === '*' || next.type === '/') {
          var op = consume().type;
          var right = parseUnary(depth);
          node = { type: 'binary', op: op, left: node, right: right };
        } else if (canImplicitMul()) {
          var mulRight = parseUnary(depth);
          node = { type: 'binary', op: '*', left: node, right: mulRight };
        } else {
          break;
        }
      }
      return node;
    }

    function parseUnary(depth) {
      checkDepth(depth);
      var next = peek();
      if (next && (next.type === '+' || next.type === '-')) {
        var op = consume().type;
        var arg = parseUnary(depth + 1);
        return { type: 'unary', op: op, arg: arg };
      }
      return parsePower(depth);
    }

    function parsePower(depth) {
      checkDepth(depth);
      var base = parsePrimary(depth);
      if (peek() && peek().type === '^') {
        consume();
        var exp = parseUnary(depth + 1);
        return { type: 'binary', op: '^', left: base, right: exp };
      }
      return base;
    }

    function parsePrimary(depth) {
      checkDepth(depth);
      var tok = peek();
      if (!tok) {
        throw new Error('Unexpected end of expression');
      }

      if (tok.type === 'NUM') {
        consume();
        return { type: 'num', value: tok.value };
      }

      if (tok.type === 'IDENT') {
        consume();
        var name = tok.value;
        if (peek() && peek().type === '(') {
          if (!Object.prototype.hasOwnProperty.call(ALLOWED_FUNCTIONS, name)) {
            throw new Error('Disallowed or unknown function "' + name + '"');
          }
          consume(); // '('
          var args = [];
          if (peek() && peek().type === ')') {
            throw new Error('Function "' + name + '" requires at least one argument');
          }
          args.push(parseExpr(depth + 1));
          while (peek() && peek().type === ',') {
            consume();
            args.push(parseExpr(depth + 1));
          }
          if (!peek() || peek().type !== ')') {
            throw new Error('Expected ")" after arguments to "' + name + '"');
          }
          consume(); // ')'

          if (name === 'pow') {
            if (args.length !== 2) {
              throw new Error('Function "pow" requires exactly 2 arguments');
            }
          } else if (name === 'min' || name === 'max') {
            if (args.length < 1) {
              throw new Error('Function "' + name + '" requires at least 1 argument');
            }
          } else if (args.length !== 1) {
            throw new Error('Function "' + name + '" expects 1 argument, got ' + args.length);
          }

          return { type: 'call', name: name, args: args };
        }

        return { type: 'ident', name: name };
      }

      if (tok.type === '(') {
        consume();
        var inner = parseExpr(depth + 1);
        if (!peek() || peek().type !== ')') {
          throw new Error('Missing closing ")"');
        }
        consume();
        return inner;
      }

      throw new Error('Unexpected token "' + tok.value + '" at position ' + tok.pos);
    }

    var ast = parseExpr(1);
    if (pos < tokens.length) {
      var extra = tokens[pos];
      throw new Error('Unexpected token "' + extra.value + '" at position ' + extra.pos);
    }
    return ast;
  }

  function evalAst(node, vars, depth) {
    if (!node || typeof node !== 'object') return NaN;
    if (depth > MAX_RECURSION_DEPTH) {
      throw new Error('Expression exceeds maximum recursion depth (' + MAX_RECURSION_DEPTH + ')');
    }

    switch (node.type) {
      case 'num':
        return typeof node.value === 'number' && Number.isFinite(node.value) ? node.value : NaN;

      case 'ident': {
        var name = node.name;
        if (!isSafeIdent(name)) {
          throw new Error('Forbidden identifier "' + name + '"');
        }
        if (vars && Object.prototype.hasOwnProperty.call(vars, name)) {
          var raw = vars[name];
          if (raw === null || raw === undefined || typeof raw === 'boolean' || raw === '') {
            return NaN;
          }
          var num = typeof raw === 'number' ? raw : Number(raw);
          return Number.isFinite(num) ? num : NaN;
        }
        if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) {
          return CONSTANTS[name];
        }
        return NaN;
      }

      case 'unary': {
        var val = evalAst(node.arg, vars, depth + 1);
        if (!Number.isFinite(val)) return NaN;
        var uRes = node.op === '-' ? -val : val;
        return Number.isFinite(uRes) ? uRes : NaN;
      }

      case 'binary': {
        var l = evalAst(node.left, vars, depth + 1);
        var r = evalAst(node.right, vars, depth + 1);
        if (!Number.isFinite(l) || !Number.isFinite(r)) return NaN;
        var bRes;
        switch (node.op) {
          case '+':
            bRes = l + r;
            break;
          case '-':
            bRes = l - r;
            break;
          case '*':
            bRes = l * r;
            break;
          case '/':
            if (r === 0) return NaN;
            bRes = l / r;
            break;
          case '^':
            bRes = Math.pow(l, r);
            break;
          default:
            return NaN;
        }
        return Number.isFinite(bRes) ? bRes : NaN;
      }

      case 'call': {
        if (!Object.prototype.hasOwnProperty.call(ALLOWED_FUNCTIONS, node.name)) {
          return NaN;
        }
        var fn = ALLOWED_FUNCTIONS[node.name];
        var args = [];
        for (var i = 0; i < node.args.length; i++) {
          var argVal = evalAst(node.args[i], vars, depth + 1);
          if (!Number.isFinite(argVal)) return NaN;
          args.push(argVal);
        }
        var cRes = fn.apply(null, args);
        return typeof cRes === 'number' && Number.isFinite(cRes) ? cRes : NaN;
      }

      default:
        return NaN;
    }
  }

  function evaluate(exprOrAst, vars) {
    var ast = typeof exprOrAst === 'string' ? parse(exprOrAst) : exprOrAst;
    var safeVars = vars && typeof vars === 'object' ? vars : {};
    var out = evalAst(ast, safeVars, 1);
    return typeof out === 'number' && Number.isFinite(out) ? out : NaN;
  }

  var EduMathExpr = {
    parse: parse,
    evaluate: evaluate,
    isSafeIdent: isSafeIdent,
    ALLOWED_FUNCTIONS: ALLOWED_FUNCTIONS
  };

  root.EduMathExpr = EduMathExpr;
  if (root.EduWidgets && typeof root.EduWidgets === 'object') {
    root.EduWidgets.MathExpr = EduMathExpr;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = EduMathExpr;
  }
})(typeof window !== 'undefined' ? window : globalThis);
