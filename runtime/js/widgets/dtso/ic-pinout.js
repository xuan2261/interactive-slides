/**
 * ICPinout (v5) - Interactive 74xx DIP IC pinout diagram.
 * Supports 6 common 74xx logic ICs (7400, 7402, 7404, 7408, 7432, 7486).
 * Hover for pin info, click a pin to highlight all pins of its internal gate.
 *
 * Canonical usage:
 *   <div data-widget="ic-pinout" data-config='{"ic":"7400"}'></div>
 * Legacy compatible:
 *   <div class="ic-pinout" data-ic="7400"></div>
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  var IC_DATA = {
    '7400': {
      name: '7400 - Quad 2-input NAND', pins: 14, gateType: 'NAND', gateCount: 4,
      pinMap: {
        1: '1A', 2: '1B', 3: '1Y', 4: '2A', 5: '2B', 6: '2Y', 7: 'GND',
        8: '3Y', 9: '3A', 10: '3B', 11: '4Y', 12: '4A', 13: '4B', 14: 'Vcc'
      },
      gates: [
        { inputs: [1, 2], output: 3 },
        { inputs: [4, 5], output: 6 },
        { inputs: [9, 10], output: 8 },
        { inputs: [12, 13], output: 11 }
      ]
    },
    '7404': {
      name: '7404 - Hex Inverter (NOT)', pins: 14, gateType: 'NOT', gateCount: 6,
      pinMap: {
        1: '1A', 2: '1Y', 3: '2A', 4: '2Y', 5: '3A', 6: '3Y', 7: 'GND',
        8: '4Y', 9: '4A', 10: '5Y', 11: '5A', 12: '6Y', 13: '6A', 14: 'Vcc'
      },
      gates: [
        { inputs: [1], output: 2 }, { inputs: [3], output: 4 },
        { inputs: [5], output: 6 }, { inputs: [9], output: 8 },
        { inputs: [11], output: 10 }, { inputs: [13], output: 12 }
      ]
    },
    '7408': {
      name: '7408 - Quad 2-input AND', pins: 14, gateType: 'AND', gateCount: 4,
      pinMap: {
        1: '1A', 2: '1B', 3: '1Y', 4: '2A', 5: '2B', 6: '2Y', 7: 'GND',
        8: '3Y', 9: '3A', 10: '3B', 11: '4Y', 12: '4A', 13: '4B', 14: 'Vcc'
      },
      gates: [
        { inputs: [1, 2], output: 3 }, { inputs: [4, 5], output: 6 },
        { inputs: [9, 10], output: 8 }, { inputs: [12, 13], output: 11 }
      ]
    },
    '7432': {
      name: '7432 - Quad 2-input OR', pins: 14, gateType: 'OR', gateCount: 4,
      pinMap: {
        1: '1A', 2: '1B', 3: '1Y', 4: '2A', 5: '2B', 6: '2Y', 7: 'GND',
        8: '3Y', 9: '3A', 10: '3B', 11: '4Y', 12: '4A', 13: '4B', 14: 'Vcc'
      },
      gates: [
        { inputs: [1, 2], output: 3 }, { inputs: [4, 5], output: 6 },
        { inputs: [9, 10], output: 8 }, { inputs: [12, 13], output: 11 }
      ]
    },
    '7486': {
      name: '7486 - Quad 2-input XOR', pins: 14, gateType: 'XOR', gateCount: 4,
      pinMap: {
        1: '1A', 2: '1B', 3: '1Y', 4: '2A', 5: '2B', 6: '2Y', 7: 'GND',
        8: '3Y', 9: '3A', 10: '3B', 11: '4Y', 12: '4A', 13: '4B', 14: 'Vcc'
      },
      gates: [
        { inputs: [1, 2], output: 3 }, { inputs: [4, 5], output: 6 },
        { inputs: [9, 10], output: 8 }, { inputs: [12, 13], output: 11 }
      ]
    },
    '7402': {
      name: '7402 - Quad 2-input NOR', pins: 14, gateType: 'NOR', gateCount: 4,
      pinMap: {
        1: '1Y', 2: '1A', 3: '1B', 4: '2Y', 5: '2A', 6: '2B', 7: 'GND',
        8: '3A', 9: '3B', 10: '3Y', 11: '4A', 12: '4B', 13: '4Y', 14: 'Vcc'
      },
      gates: [
        { inputs: [2, 3], output: 1 }, { inputs: [5, 6], output: 4 },
        { inputs: [8, 9], output: 10 }, { inputs: [11, 12], output: 13 }
      ]
    }
  };

  function getPinType(pinNum, data) {
    var name = (data.pinMap[pinNum] || '').toUpperCase();
    if (name === 'VCC' || name === 'GND') return 'Power';
    for (var i = 0; i < data.gates.length; i++) {
      var g = data.gates[i];
      if (g.inputs.indexOf(pinNum) >= 0) return 'Input';
      if (g.output === pinNum) return 'Output';
    }
    return 'I/O';
  }

  function highlightGate(pinNum, data, pinEls) {
    Object.keys(pinEls).forEach(function (p) {
      pinEls[p].circle.classList.remove('ic-pin-active');
    });
    for (var i = 0; i < data.gates.length; i++) {
      var g = data.gates[i];
      var allPins = g.inputs.concat([g.output]);
      if (allPins.indexOf(pinNum) >= 0) {
        allPins.forEach(function (gp) {
          if (pinEls[gp]) pinEls[gp].circle.classList.add('ic-pin-active');
        });
        break;
      }
    }
  }

  function mountICPinout(container, rawCfg) {
    var cfg = rawCfg || {};
    var icId = String(cfg.ic || '7400').trim();
    var data = IC_DATA[icId];

    container.classList.add('ic-pinout');
    container.innerHTML = '';

    if (!data) {
      var err = document.createElement('div');
      err.className = 'widget-error';
      err.textContent = 'Không tìm thấy sơ đồ chân cho IC "' + icId + '" (hỗ trợ: 7400, 7402, 7404, 7408, 7432, 7486).';
      container.appendChild(err);
      return;
    }

    var wrapper = document.createElement('div');
    wrapper.className = 'ic-wrapper';

    var header = document.createElement('div');
    header.className = 'ic-header';
    header.textContent = data.name;
    wrapper.appendChild(header);

    var halfPins = data.pins / 2;
    var w = 200;
    var pinH = 28;
    var bodyW = 100;
    var bodyX = 50;
    var h = halfPins * pinH + 20;

    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.setAttribute('width', String(w));
    svg.setAttribute('height', String(h));
    svg.setAttribute('class', 'ic-svg');

    var body = document.createElementNS(SVG_NS, 'rect');
    body.setAttribute('x', String(bodyX));
    body.setAttribute('y', '5');
    body.setAttribute('width', String(bodyW));
    body.setAttribute('height', String(h - 10));
    body.setAttribute('class', 'ic-body');
    body.setAttribute('rx', '4');
    svg.appendChild(body);

    var notch = document.createElementNS(SVG_NS, 'path');
    notch.setAttribute('d', 'M ' + (bodyX + bodyW / 2 - 8) + ',5 A 8,8 0 0,0 ' + (bodyX + bodyW / 2 + 8) + ',5');
    notch.setAttribute('class', 'ic-notch');
    svg.appendChild(notch);

    var tooltip = document.createElement('div');
    tooltip.className = 'ic-tooltip';
    tooltip.style.display = 'none';

    var pinEls = {};

    for (var i = 1; i <= data.pins; i++) {
      var isLeft = i <= halfPins;
      var idx = isLeft ? i - 1 : data.pins - i;
      var py = 15 + idx * pinH;
      var px = isLeft ? bodyX : bodyX + bodyW;
      var pinDir = isLeft ? -1 : 1;

      var line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', String(px));
      line.setAttribute('y1', String(py));
      line.setAttribute('x2', String(px + pinDir * 25));
      line.setAttribute('y2', String(py));
      line.setAttribute('class', 'ic-pin-line');
      svg.appendChild(line);

      var circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('cx', String(px + pinDir * 25));
      circle.setAttribute('cy', String(py));
      circle.setAttribute('r', '6');
      circle.setAttribute('class', 'ic-pin');
      circle.dataset.pin = String(i);
      svg.appendChild(circle);

      var numLabel = document.createElementNS(SVG_NS, 'text');
      numLabel.setAttribute('x', String(px + pinDir * 25));
      numLabel.setAttribute('y', String(py));
      numLabel.setAttribute('class', 'ic-pin-num');
      numLabel.textContent = String(i);
      svg.appendChild(numLabel);

      var nameLabel = document.createElementNS(SVG_NS, 'text');
      nameLabel.setAttribute('x', String(px + (isLeft ? 8 : -8)));
      nameLabel.setAttribute('y', String(py));
      nameLabel.setAttribute('class', 'ic-pin-name' + (isLeft ? '' : ' ic-pin-name-right'));
      nameLabel.textContent = data.pinMap[i] || '';
      svg.appendChild(nameLabel);

      pinEls[i] = { circle: circle, line: line };

      (function (pinNum, cEl) {
        cEl.addEventListener('mouseenter', function (e) {
          var name = data.pinMap[pinNum] || ('Pin ' + pinNum);
          var type = getPinType(pinNum, data);
          tooltip.innerHTML = '<strong>Pin ' + pinNum + '</strong>: ' + name + ' <em>(' + type + ')</em>';
          tooltip.style.display = 'block';
          var rect = wrapper.getBoundingClientRect();
          tooltip.style.left = (e.clientX - rect.left + 10) + 'px';
          tooltip.style.top = (e.clientY - rect.top - 25) + 'px';
        });
        cEl.addEventListener('mouseleave', function () {
          tooltip.style.display = 'none';
        });
        cEl.addEventListener('click', function () {
          highlightGate(pinNum, data, pinEls);
        });
      })(i, circle);
    }

    wrapper.appendChild(svg);
    wrapper.appendChild(tooltip);
    container.appendChild(wrapper);
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('ic-pinout', {
      mount: mountICPinout,
      legacySelector: '.ic-pinout',
      parseLegacy: function (el) {
        return { ic: el.dataset.ic || '7400' };
      },
      meta: {
        group: 'dtso',
        title: 'Sơ đồ chân IC số họ 74xx',
        description: 'Hiển thị vỏ DIP 14 chân của IC 7400/7402/7404/7408/7432/7486; rê chuột xem chức năng chân, click để tô sáng cổng.',
        configExample: { ic: '7400' },
        schema: {
          ic: { type: 'string', enum: ['7400', '7402', '7404', '7408', '7432', '7486'], default: '7400', description: 'Mã IC số họ 74xx cần hiển thị sơ đồ chân' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
