/**
 * CircuitBuilder (v5) - Build interactive SVG logic circuits directly from Boolean expressions.
 * Uses `LogicCore.parseBooleanExpr`, `evalBooleanAst`, `astToHTML`, and `extractVars`.
 *
 * Canonical usage:
 *   <div data-widget="circuit-builder" data-config='{"expr":"!(A*B)","inputs":["A","B"]}'></div>
 * Legacy compatible:
 *   <div class="circuit-builder" data-expr="!(A*B)" data-inputs="A,B"></div>
 *
 * Fixes:
 * - Renders `!(A*B)` cleanly as `Y = <span class="over">(A·B)</span>` via AST renderer.
 * - Extracts all variables from AST so click handlers attach even if `inputs` omits a variable.
 * - Dynamically updates all internal & output wires on input toggle.
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function getLogicCore() {
    if (root.EduWidgets && root.EduWidgets.LogicCore) {
      return root.EduWidgets.LogicCore;
    }
    if (typeof require === 'function') {
      try { return require('./logic-core.js'); } catch (e) { return null; }
    }
    return null;
  }

  function treeMetrics(node) {
    if (!node || node.op === 'VAR' || node.op === 'CONST') {
      return { depth: 0, height: 1 };
    }
    if (node.op === 'NOT') {
      var c = treeMetrics(node.args[0]);
      return { depth: c.depth + 1, height: Math.max(c.height, 1) };
    }
    var l = treeMetrics(node.args[0]);
    var r = treeMetrics(node.args[1]);
    return { depth: Math.max(l.depth, r.depth) + 1, height: l.height + r.height };
  }

  function gateWidth(type) {
    if (type === 'AND') return 50;
    if (type === 'OR') return 30;
    if (type === 'XOR') return 35;
    if (type === 'NOT') return 45;
    return 50;
  }

  function svgEl(parent, tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, String(attrs[k]));
      }
    }
    if (parent) parent.appendChild(el);
    return el;
  }

  function drawGate(svg, type, x, y) {
    var g = svgEl(svg, 'g', { transform: 'translate(' + x + ',' + y + ')' });
    if (type === 'AND') {
      svgEl(g, 'path', { d: 'M 0,-25 L 25,-25 A 25,25 0 0,1 25,25 L 0,25 Z', class: 'gate-body' });
    } else if (type === 'OR') {
      svgEl(g, 'path', { d: 'M 0,-25 Q 10,-25 30,0 Q 10,25 0,25 Q 12,0 0,-25 Z', class: 'gate-body' });
    } else if (type === 'XOR') {
      svgEl(g, 'path', { d: 'M 5,-25 Q 15,-25 35,0 Q 15,25 5,25 Q 17,0 5,-25 Z', class: 'gate-body' });
      svgEl(g, 'path', { d: 'M 0,-25 Q 12,0 0,25', class: 'gate-body', fill: 'none' });
    } else if (type === 'NOT') {
      svgEl(g, 'path', { d: 'M 0,-20 L 35,0 L 0,20 Z', class: 'gate-body' });
      svgEl(g, 'circle', { cx: 40, cy: 0, r: 5, class: 'gate-body' });
    }
  }

  function drawWire(ctx, x1, y1, x2, y2, sourceNode) {
    var el;
    if (Math.abs(y1 - y2) < 1.5) {
      el = svgEl(null, 'line', {
        x1: x1, y1: y1, x2: x2, y2: y2,
        class: 'wire', 'data-value': '0'
      });
    } else {
      var midX = x1 + (x2 - x1) * 0.5;
      el = svgEl(null, 'path', {
        d: 'M ' + x1 + ' ' + y1 + ' L ' + midX + ' ' + y1 + ' L ' + midX + ' ' + y2 + ' L ' + x2 + ' ' + y2,
        fill: 'none', class: 'wire', 'data-value': '0'
      });
    }
    ctx.svg.insertBefore(el, ctx.svg.firstChild);
    if (sourceNode) {
      ctx.wireBindings.push({ el: el, node: sourceNode });
    }
    return el;
  }

  function drawTree(ctx, node, yTop, yBot) {
    var midY = (yTop + yBot) / 2;
    var m = treeMetrics(node);
    var outputX = ctx.padL + m.depth * ctx.colW;

    if (node.op === 'VAR') {
      ctx.inputRefs.push({ name: node.name, x: ctx.padL, y: midY });
      return { x: ctx.padL, y: midY };
    }

    if (node.op === 'CONST') {
      ctx.constRefs.push({ value: node.value ? 1 : 0, x: ctx.padL, y: midY });
      return { x: ctx.padL, y: midY };
    }

    if (node.op === 'NOT') {
      var childOut = drawTree(ctx, node.args[0], yTop, yBot);
      var gLeftNot = outputX - gateWidth('NOT');
      drawGate(ctx.svg, 'NOT', gLeftNot, midY);
      drawWire(ctx, childOut.x, childOut.y, gLeftNot, midY, node.args[0]);
      return { x: outputX, y: midY };
    }

    // Binary gate: AND, OR, XOR
    var lm = treeMetrics(node.args[0]);
    var rm = treeMetrics(node.args[1]);
    var span = yBot - yTop;
    var split = yTop + (span * lm.height) / (lm.height + rm.height);

    var leftOut = drawTree(ctx, node.args[0], yTop, split);
    var rightOut = drawTree(ctx, node.args[1], split, yBot);

    var gLeftX = outputX - gateWidth(node.op);
    drawGate(ctx.svg, node.op, gLeftX, midY);

    var pinInset = (node.op === 'OR' || node.op === 'XOR') ? 3 : 0;
    drawWire(ctx, leftOut.x, leftOut.y, gLeftX + pinInset, midY - 15, node.args[0]);
    drawWire(ctx, rightOut.x, rightOut.y, gLeftX + pinInset, midY + 15, node.args[1]);
    return { x: outputX, y: midY };
  }

  function parseLegacyCircuitBuilder(el) {
    var cfg = { expr: el.dataset.expr || 'AB' };
    if (el.dataset.inputs) {
      cfg.inputs = el.dataset.inputs.split(',').map(function (s) {
        return s.trim().toUpperCase();
      }).filter(Boolean);
    }
    return cfg;
  }

  function mountCircuitBuilder(container, rawCfg) {
    var LC = getLogicCore();
    if (!LC) {
      container.textContent = 'Thiếu module LogicCore';
      return;
    }

    var cfg = rawCfg || {};
    var exprStr = cfg.expr || 'AB';
    var ast = LC.parseBooleanExpr(exprStr);
    var astVars = LC.extractVars(ast);

    // Merge declared inputs + all variables discovered in AST so none ever lacks click handlers
    var declared = Array.isArray(cfg.inputs)
      ? cfg.inputs.map(function (s) { return String(s).trim().toUpperCase(); }).filter(Boolean)
      : (typeof cfg.inputs === 'string'
        ? cfg.inputs.split(',').map(function (s) { return s.trim().toUpperCase(); }).filter(Boolean)
        : []);

    var varSet = {};
    var allVars = [];
    declared.concat(astVars).forEach(function (v) {
      if (!varSet[v]) {
        varSet[v] = true;
        allVars.push(v);
      }
    });

    var m = treeMetrics(ast);
    var colW = 84;
    var rowH = 48;
    var padL = 52;
    var padR = 58;
    var padY = 18;
    var svgW = padL + Math.max(m.depth, 1) * colW + padR;
    var svgH = Math.max(m.height, 1) * rowH + padY * 2;

    var svg = svgEl(null, 'svg', {
      viewBox: '0 0 ' + svgW + ' ' + svgH,
      width: Math.min(svgW, 520),
      class: 'cb-svg'
    });

    var values = {};
    allVars.forEach(function (n) { values[n] = 0; });

    var ctx = {
      svg: svg,
      colW: colW,
      padL: padL,
      inputRefs: [],
      constRefs: [],
      wireBindings: []
    };

    var outPt = drawTree(ctx, ast, padY, svgH - padY);

    // Output wire + node
    var outX = svgW - 28;
    drawWire(ctx, outPt.x, outPt.y, outX - 10, outPt.y, ast);
    var outCircle = svgEl(svg, 'circle', { cx: outX, cy: outPt.y, r: 10, class: 'output-node node-0' });
    var outVal = svgEl(svg, 'text', { x: outX, y: outPt.y, class: 'node-label' });
    outVal.textContent = '0';
    svgEl(svg, 'text', { x: outX + 16, y: outPt.y, class: 'output-label' }).textContent = 'Y';

    // Interactive input nodes at each leaf
    var inputNodes = {};
    ctx.inputRefs.forEach(function (ref) {
      svgEl(svg, 'text', {
        x: ref.x - 16, y: ref.y,
        'text-anchor': 'end', 'dominant-baseline': 'middle',
        class: 'input-label'
      }).textContent = ref.name;

      var circle = svgEl(svg, 'circle', {
        cx: ref.x, cy: ref.y, r: 10,
        class: 'input-node node-0'
      });
      circle.style.cursor = 'pointer';

      var vt = svgEl(svg, 'text', { x: ref.x, y: ref.y, class: 'node-label' });
      vt.textContent = '0';
      vt.style.cursor = 'pointer';

      if (!inputNodes[ref.name]) inputNodes[ref.name] = [];
      inputNodes[ref.name].push({ circle: circle, label: vt });
    });

    // Static constant nodes (0/1) if present in expression
    ctx.constRefs.forEach(function (ref) {
      svgEl(svg, 'circle', {
        cx: ref.x, cy: ref.y, r: 10,
        class: 'output-node node-' + ref.value
      });
      var vt = svgEl(svg, 'text', { x: ref.x, y: ref.y, class: 'node-label' });
      vt.textContent = String(ref.value);
    });

    container.classList.add('circuit-builder');
    container.innerHTML = '';

    var exprLabel = document.createElement('div');
    exprLabel.className = 'cb-expr';
    exprLabel.innerHTML = 'Y = ' + LC.astToHTML(ast);

    var wrapper = document.createElement('div');
    wrapper.className = 'cb-wrapper';
    wrapper.appendChild(exprLabel);
    wrapper.appendChild(svg);
    container.appendChild(wrapper);

    var state = {
      ast: ast,
      values: values,
      inputNodes: inputNodes,
      wireBindings: ctx.wireBindings,
      outCircle: outCircle,
      outLabel: outVal
    };

    function updateOutput() {
      var result = LC.evalBooleanAst(state.ast, state.values);
      state.outCircle.setAttribute('class', 'output-node node-' + result);
      state.outLabel.textContent = String(result);
      for (var i = 0; i < state.wireBindings.length; i++) {
        var wb = state.wireBindings[i];
        var wVal = LC.evalBooleanAst(wb.node, state.values);
        wb.el.setAttribute('data-value', String(wVal));
      }
      return result;
    }

    function toggleVar(name) {
      state.values[name] = state.values[name] ? 0 : 1;
      var val = state.values[name];
      (state.inputNodes[name] || []).forEach(function (n) {
        n.circle.setAttribute('class', 'input-node node-' + val);
        n.label.textContent = String(val);
      });
      updateOutput();
    }

    // Attach click handlers to every variable in AST + declared inputs
    allVars.forEach(function (name) {
      (inputNodes[name] || []).forEach(function (n) {
        var handler = function () { toggleVar(name); };
        n.circle.addEventListener('click', handler);
        n.label.addEventListener('click', handler);
      });
    });

    updateOutput();
    container._circuitState = state;
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('circuit-builder', {
      mount: mountCircuitBuilder,
      legacySelector: '.circuit-builder',
      parseLegacy: parseLegacyCircuitBuilder,
      meta: {
        group: 'dtso',
        title: 'Trình dựng mạch từ biểu thức Boolean',
        description: 'Tự động phân tích biểu thức Boolean thành sơ đồ cổng logic SVG tương tác, hỗ trợ dấu đảo nhóm !(A*B).',
        configExample: { expr: '!(A*B)', inputs: ['A', 'B'] },
        schema: {
          expr: { type: 'string', default: 'AB', description: 'Biểu thức Boolean (hỗ trợ !, ~, \', *, +, ^, (), hằng 0/1)' },
          inputs: { type: 'array', items: 'string', description: 'Danh sách tên biến đầu vào tùy chọn (tự trích xuất thêm từ AST)' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
