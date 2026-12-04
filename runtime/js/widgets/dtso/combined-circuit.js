/**
 * CombinedCircuit (v5) - Interactive demo circuit: Y = (A · B) + C̄
 * Self-contained IEEE SVG renderer using LogicCore.computeGate with exact zero-gap wire connections.
 *
 * Canonical usage:
 *   <div data-widget="combined-circuit"></div>
 * Legacy compatible:
 *   <div class="circuit-demo"></div>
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

  function computeGate(type, inputs) {
    var LC = getLogicCore();
    if (LC && typeof LC.computeGate === 'function') {
      return LC.computeGate(type, inputs);
    }
    if (type === 'AND') return (inputs[0] & inputs[1]) ? 1 : 0;
    if (type === 'OR') return (inputs[0] | inputs[1]) ? 1 : 0;
    if (type === 'NOT') return inputs[0] ? 0 : 1;
    return 0;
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

  function drawGateBody(svg, type, x, y) {
    var g = svgEl('g', { transform: 'translate(' + x + ', ' + y + ')' });
    if (type === 'AND') {
      g.appendChild(svgEl('path', {
        d: 'M 0,-25 L 25,-25 A 25,25 0 0,1 25,25 L 0,25 Z',
        class: 'gate-body'
      }));
    } else if (type === 'OR') {
      g.appendChild(svgEl('path', {
        d: 'M 0,-25 Q 10,-25 30,0 Q 10,25 0,25 Q 12,0 0,-25 Z',
        class: 'gate-body'
      }));
    } else if (type === 'NOT') {
      g.appendChild(svgEl('path', {
        d: 'M 0,-20 L 35,0 L 0,20 Z',
        class: 'gate-body'
      }));
      g.appendChild(svgEl('circle', { cx: 40, cy: 0, r: 5, class: 'gate-body' }));
    }
    svg.appendChild(g);
  }

  function mountCombinedCircuit(container) {
    container.classList.add('circuit-demo');
    container.innerHTML = '';

    var svgW = 500;
    var svgH = 220;
    var svg = svgEl('svg', {
      width: svgW,
      height: svgH,
      viewBox: '0 0 ' + svgW + ' ' + svgH
    });

    var state = { A: 0, B: 0, C: 0 };

    var inputX = 40;
    var andX = 150;
    var notX = 150;
    var orX = 310;
    var outX = 430;
    var andY = 60;
    var notY = 168;
    var orY = 112;

    // Exact gate right edges: AND=+50, NOT=+45, OR=+30 (zero wire gap)
    var wires = {
      aToAnd: svgEl('line', { x1: inputX + 12, y1: andY - 15, x2: andX, y2: andY - 15, class: 'wire', 'data-value': '0' }),
      bToAnd: svgEl('line', { x1: inputX + 12, y1: andY + 15, x2: andX, y2: andY + 15, class: 'wire', 'data-value': '0' }),
      cToNot: svgEl('line', { x1: inputX + 12, y1: notY, x2: notX, y2: notY, class: 'wire', 'data-value': '0' }),
      andToOr: svgEl('path', {
        d: 'M ' + (andX + 50) + ' ' + andY + ' L ' + (andX + 95) + ' ' + andY + ' L ' + (andX + 95) + ' ' + (orY - 15) + ' L ' + (orX + 3) + ' ' + (orY - 15),
        fill: 'none', class: 'wire', 'data-value': '0'
      }),
      notToOr: svgEl('path', {
        d: 'M ' + (notX + 45) + ' ' + notY + ' L ' + (notX + 95) + ' ' + notY + ' L ' + (notX + 95) + ' ' + (orY + 15) + ' L ' + (orX + 3) + ' ' + (orY + 15),
        fill: 'none', class: 'wire', 'data-value': '0'
      }),
      orToOut: svgEl('line', { x1: orX + 30, y1: orY, x2: outX - 12, y2: orY, class: 'wire', 'data-value': '0' })
    };

    Object.keys(wires).forEach(function (k) { svg.appendChild(wires[k]); });

    drawGateBody(svg, 'AND', andX, andY);
    drawGateBody(svg, 'NOT', notX, notY);
    drawGateBody(svg, 'OR', orX, orY);

    // Input nodes
    var inputs = {};
    var inputDefs = [
      { name: 'A', y: andY - 15 },
      { name: 'B', y: andY + 15 },
      { name: 'C', y: notY }
    ];

    inputDefs.forEach(function (def) {
      var label = svgEl('text', { x: 18, y: def.y, class: 'input-label' });
      label.textContent = def.name;
      svg.appendChild(label);

      var circle = svgEl('circle', { cx: inputX, cy: def.y, r: 12, class: 'input-node node-0' });
      svg.appendChild(circle);

      var valText = svgEl('text', { x: inputX, y: def.y, class: 'node-label' });
      valText.textContent = '0';
      svg.appendChild(valText);

      inputs[def.name] = { circle: circle, label: valText };
    });

    // Output node
    var outCircle = svgEl('circle', { cx: outX, cy: orY, r: 12, class: 'output-node node-0' });
    svg.appendChild(outCircle);

    var outVal = svgEl('text', { x: outX, y: orY, class: 'node-label' });
    outVal.textContent = '0';
    svg.appendChild(outVal);

    var outLabel = svgEl('text', { x: outX + 20, y: orY, class: 'output-label' });
    outLabel.textContent = 'Y';
    svg.appendChild(outLabel);

    // Intermediate result labels
    var andResult = svgEl('text', {
      x: andX + 68, y: andY - 12,
      'text-anchor': 'middle', 'font-size': '12', 'font-family': 'monospace', 'font-weight': 'bold',
      fill: 'var(--text-secondary)'
    });
    svg.appendChild(andResult);

    var notResult = svgEl('text', {
      x: notX + 65, y: notY - 12,
      'text-anchor': 'middle', 'font-size': '12', 'font-family': 'monospace', 'font-weight': 'bold',
      fill: 'var(--text-secondary)'
    });
    svg.appendChild(notResult);

    container.appendChild(svg);

    function update() {
      var andOut = computeGate('AND', [state.A, state.B]);
      var notOut = computeGate('NOT', [state.C]);
      var orOut = computeGate('OR', [andOut, notOut]);

      wires.aToAnd.setAttribute('data-value', String(state.A));
      wires.bToAnd.setAttribute('data-value', String(state.B));
      wires.cToNot.setAttribute('data-value', String(state.C));
      wires.andToOr.setAttribute('data-value', String(andOut));
      wires.notToOr.setAttribute('data-value', String(notOut));
      wires.orToOut.setAttribute('data-value', String(orOut));

      andResult.textContent = String(andOut);
      notResult.textContent = String(notOut);

      outCircle.setAttribute('class', 'output-node node-' + orOut);
      outVal.textContent = String(orOut);
    }

    inputDefs.forEach(function (def) {
      function onToggle() {
        state[def.name] = state[def.name] === 0 ? 1 : 0;
        var v = state[def.name];
        inputs[def.name].circle.setAttribute('class', 'input-node node-' + v);
        inputs[def.name].label.textContent = String(v);
        update();
      }
      inputs[def.name].circle.addEventListener('click', onToggle);
      inputs[def.name].label.addEventListener('click', onToggle);
    });

    // Initial computation: A=0,B=0,C=0 -> AND=0, NOT=1 -> Y=1
    update();
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('combined-circuit', {
      mount: mountCombinedCircuit,
      legacySelector: '.circuit-demo',
      parseLegacy: function () { return {}; },
      meta: {
        group: 'dtso',
        title: 'Mạch tổ hợp mẫu Y = (A·B) + C̄',
        description: 'Mô phỏng mạch kết hợp gồm cổng AND, NOT, OR với hiển thị giá trị trung gian theo thời gian thực.',
        configExample: {},
        schema: {}
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
