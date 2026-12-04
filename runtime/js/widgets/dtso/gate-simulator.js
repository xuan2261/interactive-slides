/**
 * GateSimulator & TruthTable (v5) - Interactive IEEE SVG logic gate simulator & toggleable truth table.
 *
 * Canonical usage:
 *   <div data-widget="gate-simulator" data-config='{"gate":"NAND","inputs":2}'></div>
 *   <div data-widget="truth-table" data-config='{"gate":"NAND","inputs":2}'></div>
 * Legacy compatible:
 *   <div class="gate-container" data-gate="NAND" data-inputs="2"></div>
 *   <div class="truth-table-container" data-gate="NAND"></div>
 *
 * Fixes:
 * - Immediately computes & renders initial output for all-zero inputs (NOT/NAND/NOR/XNOR start at Y=1).
 * - Clean IEEE symbols without inner text labels, exact outputX with zero wire gap.
 * - Truth table starts hidden behind toggle button (`▶ Hiện bảng trạng thái` / `▲ Ẩn bảng trạng thái`).
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var INPUT_LETTERS = ['A', 'B', 'C', 'D'];
  var gateCounter = 0;

  function getLogicCore() {
    if (root.EduWidgets && root.EduWidgets.LogicCore) {
      return root.EduWidgets.LogicCore;
    }
    if (typeof require === 'function') {
      try { return require('./logic-core.js'); } catch (e) { return null; }
    }
    return null;
  }

  function computeGate(type, inputs) {
    var LC = getLogicCore();
    if (LC && typeof LC.computeGate === 'function') {
      return LC.computeGate(type, inputs);
    }
    // Minimal fallback if LogicCore not loaded
    var t = String(type || '').toUpperCase();
    switch (t) {
      case 'AND': return inputs.every(function (v) { return v === 1; }) ? 1 : 0;
      case 'OR': return inputs.some(function (v) { return v === 1; }) ? 1 : 0;
      case 'NOT': return inputs[0] === 1 ? 0 : 1;
      case 'NAND': return inputs.every(function (v) { return v === 1; }) ? 0 : 1;
      case 'NOR': return inputs.some(function (v) { return v === 1; }) ? 0 : 1;
      case 'XOR': return inputs.reduce(function (a, b) { return a ^ b; }, 0);
      case 'XNOR': return inputs.reduce(function (a, b) { return a ^ b; }, 0) === 0 ? 1 : 0;
      default: return 0;
    }
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, String(attrs[k]));
      }
    }
    return el;
  }

  /** Draw crisp IEEE gate body WITHOUT inner text labels */
  function drawGateBody(svg, type, x, y) {
    var group = svgEl('g', { transform: 'translate(' + x + ', ' + y + ')' });

    if (type === 'AND') {
      group.appendChild(svgEl('path', {
        d: 'M 0,-25 L 25,-25 A 25,25 0 0,1 25,25 L 0,25 Z',
        class: 'gate-body'
      }));
    } else if (type === 'OR') {
      group.appendChild(svgEl('path', {
        d: 'M 0,-25 Q 10,-25 30,0 Q 10,25 0,25 Q 12,0 0,-25 Z',
        class: 'gate-body'
      }));
    } else if (type === 'NOT') {
      group.appendChild(svgEl('path', {
        d: 'M 0,-20 L 35,0 L 0,20 Z',
        class: 'gate-body'
      }));
      group.appendChild(svgEl('circle', {
        cx: 40, cy: 0, r: 5, class: 'gate-body'
      }));
    } else if (type === 'NAND') {
      group.appendChild(svgEl('path', {
        d: 'M 0,-25 L 25,-25 A 25,25 0 0,1 25,25 L 0,25 Z',
        class: 'gate-body'
      }));
      group.appendChild(svgEl('circle', {
        cx: 55, cy: 0, r: 5, class: 'gate-body'
      }));
    } else if (type === 'NOR') {
      group.appendChild(svgEl('path', {
        d: 'M 0,-25 Q 10,-25 30,0 Q 10,25 0,25 Q 12,0 0,-25 Z',
        class: 'gate-body'
      }));
      group.appendChild(svgEl('circle', {
        cx: 35, cy: 0, r: 5, class: 'gate-body'
      }));
    } else if (type === 'XOR') {
      group.appendChild(svgEl('path', {
        d: 'M 5,-25 Q 15,-25 35,0 Q 15,25 5,25 Q 17,0 5,-25 Z',
        class: 'gate-body'
      }));
      group.appendChild(svgEl('path', {
        d: 'M 0,-25 Q 12,0 0,25',
        class: 'gate-body',
        fill: 'none'
      }));
    } else if (type === 'XNOR') {
      group.appendChild(svgEl('path', {
        d: 'M 5,-25 Q 15,-25 35,0 Q 15,25 5,25 Q 17,0 5,-25 Z',
        class: 'gate-body'
      }));
      group.appendChild(svgEl('path', {
        d: 'M 0,-25 Q 12,0 0,25',
        class: 'gate-body',
        fill: 'none'
      }));
      group.appendChild(svgEl('circle', {
        cx: 40, cy: 0, r: 5, class: 'gate-body'
      }));
    }

    svg.appendChild(group);
    return group;
  }

  /** Exact rightmost X offset from gateX with zero wire gap */
  function gateOutputOffset(type) {
    switch (type) {
      case 'AND': return 50;
      case 'OR': return 30;
      case 'NOT': return 45;
      case 'NAND': return 60;
      case 'NOR': return 40;
      case 'XOR': return 35;
      case 'XNOR': return 45;
      default: return 50;
    }
  }

  function getSyncScope(container) {
    if (container && typeof container.closest === 'function') {
      var sec = container.closest('section');
      if (sec) return sec;
    }
    return (container && container.parentElement) || (typeof document !== 'undefined' ? document : null);
  }

  function highlightTruthTable(gate) {
    var scope = getSyncScope(gate.container);
    if (!scope || typeof scope.querySelectorAll !== 'function') return;
    var candidates = scope.querySelectorAll('.truth-table-container, [data-widget="truth-table"]');
    var key = gate.inputs.join('');
    for (var i = 0; i < candidates.length; i++) {
      var tableContainer = candidates[i];
      var tcType = String((tableContainer.dataset && (tableContainer.dataset.gateType || tableContainer.dataset.gate)) || '').toUpperCase();
      if (tcType !== gate.type) continue;
      var table = typeof tableContainer.querySelector === 'function' ? tableContainer.querySelector('.truth-table') : null;
      if (!table || typeof table.querySelectorAll !== 'function') continue;
      var rows = table.querySelectorAll('tr');
      for (var r = 0; r < rows.length; r++) {
        rows[r].classList.toggle('active', rows[r].dataset.inputs === key);
      }
    }
  }

  function updateGateOutput(gate) {
    var output = computeGate(gate.type, gate.inputs);
    gate.outputEl.setAttribute('class', 'output-node node-' + output);
    gate.outputLabel.textContent = String(output);
    gate.outWire.setAttribute('data-value', String(output));
    highlightTruthTable(gate);
    return output;
  }

  function mountGateSimulator(container, rawCfg) {
    var cfg = rawCfg || {};
    var type = String(cfg.gate || 'AND').toUpperCase();
    var defaultInputs = type === 'NOT' ? 1 : 2;
    var inputCount = parseInt(cfg.inputs, 10) || defaultInputs;
    if (type === 'NOT') inputCount = 1;
    if (inputCount < 1) inputCount = 1;
    if (inputCount > 4) inputCount = 4;

    container.classList.add('gate-container');
    container.dataset.gateType = type;
    container.innerHTML = '';

    var id = 'gate-' + (gateCounter++);
    var svgWidth = 380;
    var svgHeight = inputCount === 1 ? 120 : (inputCount > 2 ? 190 : 160);
    var svg = svgEl('svg', {
      width: svgWidth,
      height: svgHeight,
      viewBox: '0 0 ' + svgWidth + ' ' + svgHeight,
      id: id
    });

    var cy = svgHeight / 2;
    var inputSpacing = inputCount === 1 ? 0 : Math.floor(40 / (inputCount - 1));
    var gateX = 120;
    var gateY = cy;
    var inputStartY = cy - ((inputCount - 1) * inputSpacing) / 2;
    var isCurvedLeft = (type === 'OR' || type === 'NOR' || type === 'XOR' || type === 'XNOR');
    var nodeR = inputCount === 4 ? 8 : (inputCount === 3 ? 10 : 12);

    var inputNodes = [];
    var inputValues = new Array(inputCount).fill(0);

    // Draw input nodes + wires (all input wires stay inside [cy - 20, cy + 20])
    for (var i = 0; i < inputCount; i++) {
      var iy = inputStartY + i * inputSpacing;

      var label = svgEl('text', { x: 20, y: iy, class: 'input-label' });
      label.textContent = INPUT_LETTERS[i] || ('I' + i);
      svg.appendChild(label);

      // For curved-left gates (OR/NOR/XOR/XNOR), extend inner wires slightly to meet the arc cleanly
      var dyRatio = Math.abs(iy - cy) / 25;
      var wireEndX = isCurvedLeft && dyRatio < 0.85 ? gateX + Math.round(6 * (1 - dyRatio * dyRatio)) : gateX;
      var wire = svgEl('line', {
        x1: 40 + nodeR, y1: iy, x2: wireEndX, y2: iy,
        class: 'wire', 'data-value': '0'
      });
      svg.appendChild(wire);

      var node = svgEl('circle', {
        cx: 40, cy: iy, r: nodeR,
        class: 'input-node node-0',
        'data-index': i
      });
      svg.appendChild(node);

      var valLabel = svgEl('text', { x: 40, y: iy, class: 'node-label' });
      if (inputCount === 4) {
        valLabel.setAttribute('font-size', '11');
      }
      valLabel.textContent = '0';
      svg.appendChild(valLabel);

      inputNodes.push({ circle: node, label: valLabel, wire: wire });
    }

    // Draw gate body
    drawGateBody(svg, type, gateX, gateY);

    // Output wire + node (exact outputX, zero wire gap)
    var outputX = gateX + gateOutputOffset(type);
    var outWire = svgEl('line', {
      x1: outputX, y1: cy, x2: outputX + 53, y2: cy,
      class: 'wire', 'data-value': '0'
    });
    svg.appendChild(outWire);

    var outputNode = svgEl('circle', {
      cx: outputX + 65, cy: cy, r: 12,
      class: 'output-node node-0'
    });
    svg.appendChild(outputNode);

    var outputLabel = svgEl('text', {
      x: outputX + 65, y: cy, class: 'node-label'
    });
    outputLabel.textContent = '0';
    svg.appendChild(outputLabel);

    var yLabel = svgEl('text', {
      x: outputX + 85, y: cy, class: 'output-label'
    });
    yLabel.textContent = 'Y';
    svg.appendChild(yLabel);

    container.appendChild(svg);

    var gate = {
      id: id,
      type: type,
      cy: cy,
      inputs: inputValues,
      el: svg,
      outputEl: outputNode,
      outputLabel: outputLabel,
      outWire: outWire,
      inputNodes: inputNodes,
      container: container
    };

    // Click handlers
    for (var idx = 0; idx < inputCount; idx++) {
      (function (k) {
        function onToggle() {
          gate.inputs[k] = gate.inputs[k] === 0 ? 1 : 0;
          var val = gate.inputs[k];
          gate.inputNodes[k].circle.setAttribute('class', 'input-node node-' + val);
          gate.inputNodes[k].label.textContent = String(val);
          gate.inputNodes[k].wire.setAttribute('data-value', String(val));
          updateGateOutput(gate);
        }
        inputNodes[k].circle.addEventListener('click', onToggle);
        inputNodes[k].label.addEventListener('click', onToggle);
      })(idx);
    }

    // CRITICAL FIX: immediately compute & render initial output (NOT/NAND/NOR/XNOR -> Y=1 for 0/00)
    updateGateOutput(gate);

    container._gateState = gate;
  }

  function mountTruthTable(container, rawCfg) {
    var cfg = rawCfg || {};
    var type = String(cfg.gate || 'AND').toUpperCase();
    var defaultInputs = type === 'NOT' ? 1 : 2;
    var inputCount = parseInt(cfg.inputs, 10) || defaultInputs;
    if (type === 'NOT') inputCount = 1;
    if (inputCount < 1) inputCount = 1;
    if (inputCount > 4) inputCount = 4;

    var startHidden = cfg.hidden !== false;

    container.classList.add('truth-table-container');
    container.dataset.gateType = type;
    container.innerHTML = '';

    var table = document.createElement('table');
    table.className = 'truth-table';
    table.style.display = startHidden ? 'none' : '';

    var trHead = document.createElement('tr');
    for (var h = 0; h < inputCount; h++) {
      var th = document.createElement('th');
      th.textContent = INPUT_LETTERS[h] || ('I' + h);
      trHead.appendChild(th);
    }
    var thY = document.createElement('th');
    thY.textContent = 'Y';
    trHead.appendChild(thY);
    table.appendChild(trHead);

    var totalRows = 1 << inputCount;
    for (var m = 0; m < totalRows; m++) {
      var bits = [];
      for (var b = inputCount - 1; b >= 0; b--) {
        bits.push((m >> b) & 1);
      }
      var y = computeGate(type, bits);
      var key = bits.join('');
      var tr = document.createElement('tr');
      tr.setAttribute('data-inputs', key);
      tr.dataset.inputs = key;
      for (var bi = 0; bi < bits.length; bi++) {
        var td = document.createElement('td');
        td.textContent = String(bits[bi]);
        tr.appendChild(td);
      }
      var tdY = document.createElement('td');
      tdY.textContent = String(y);
      tr.appendChild(tdY);
      table.appendChild(tr);
    }

    // Highlight initial row (matching sibling gate-simulator inputs if present, else all-0)
    var initKey = new Array(inputCount + 1).join('0');
    var scope = getSyncScope(container);
    if (scope && typeof scope.querySelectorAll === 'function') {
      var siblingGates = scope.querySelectorAll('.gate-container, [data-widget="gate-simulator"]');
      for (var gi = 0; gi < siblingGates.length; gi++) {
        var siblingGate = siblingGates[gi];
        var sgType = String((siblingGate.dataset && (siblingGate.dataset.gateType || siblingGate.dataset.gate)) || '').toUpperCase();
        if (sgType === type && siblingGate._gateState) {
          initKey = siblingGate._gateState.inputs.join('');
          break;
        }
      }
    }
    var tableRows = table.querySelectorAll('tr');
    for (var trIdx = 0; trIdx < tableRows.length; trIdx++) {
      tableRows[trIdx].classList.toggle('active', tableRows[trIdx].dataset.inputs === initKey);
    }

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tt-toggle-btn' + (startHidden ? '' : ' tt-active');
    btn.textContent = startHidden ? '▶ Hiện bảng trạng thái' : '▲ Ẩn bảng trạng thái';
    btn.addEventListener('click', function () {
      var visible = table.style.display !== 'none';
      table.style.display = visible ? 'none' : '';
      btn.textContent = visible ? '▶ Hiện bảng trạng thái' : '▲ Ẩn bảng trạng thái';
      btn.classList.toggle('tt-active', !visible);
    });

    container.appendChild(btn);
    container.appendChild(table);
    container._truthTableState = {
      type: type,
      inputs: inputCount,
      hidden: startHidden,
      table: table,
      button: btn
    };
  }

  function parseLegacyGate(el) {
    var cfg = {
      gate: (el.dataset.gate || 'AND').toUpperCase(),
      inputs: parseInt(el.dataset.inputs, 10) || undefined
    };
    if (el.dataset.hidden !== undefined) {
      cfg.hidden = el.dataset.hidden !== 'false';
    }
    return cfg;
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('gate-simulator', {
      mount: mountGateSimulator,
      legacySelector: '.gate-container[data-gate]',
      parseLegacy: parseLegacyGate,
      meta: {
        group: 'dtso',
        title: 'Mô phỏng cổng logic (IEEE SVG)',
        description: 'Mô phỏng tương tác 7 cổng logic (NOT, AND, NAND, OR, NOR, XOR, XNOR) với tín hiệu màu theo thời gian thực.',
        configExample: { gate: 'NAND', inputs: 2 },
        schema: {
          gate: { type: 'string', enum: ['NOT', 'AND', 'NAND', 'OR', 'NOR', 'XOR', 'XNOR'], default: 'AND', description: 'Loại cổng logic' },
          inputs: { type: 'integer', minimum: 1, maximum: 4, description: 'Số ngõ vào (1 với NOT; 2–4 với cổng khác)' }
        }
      }
    });

    root.EduWidgets.register('truth-table', {
      mount: mountTruthTable,
      legacySelector: '.truth-table-container[data-gate]',
      parseLegacy: parseLegacyGate,
      meta: {
        group: 'dtso',
        title: 'Bảng trạng thái cổng logic',
        description: 'Bảng chân trị đồng bộ với gate-simulator, mặc định ẩn sau nút bật/tắt để hỗ trợ giảng dạy.',
        configExample: { gate: 'NAND', inputs: 2 },
        schema: {
          gate: { type: 'string', enum: ['NOT', 'AND', 'NAND', 'OR', 'NOR', 'XOR', 'XNOR'], default: 'AND', description: 'Loại cổng logic' },
          inputs: { type: 'integer', minimum: 1, maximum: 4, description: 'Số ngõ vào (1 với NOT; 2–4 với cổng khác)' },
          hidden: { type: 'boolean', default: true, description: 'Ẩn bảng ban đầu sau nút bật/tắt (đặt false để hiện sẵn)' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
