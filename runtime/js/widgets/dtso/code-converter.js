/**
 * CodeConverter (v5) - Interactive code converter widget (Binary, BCD 8421, Excess-3, Gray)
 * with multi-digit SVG 7-segment LED display.
 * Uses `LogicCore.toBCD`, `LogicCore.toXS3`, `LogicCore.toGray`.
 *
 * Canonical usage:
 *   <div data-widget="code-converter" data-config='{"max":99}'></div>
 * Legacy compatible:
 *   <div class="code-converter" data-max="99"></div>
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  /** 7-segment lookup: digit -> segments a-g (1=on, 0=off) */
  var SEGMENTS = {
    0: [1, 1, 1, 1, 1, 1, 0],
    1: [0, 1, 1, 0, 0, 0, 0],
    2: [1, 1, 0, 1, 1, 0, 1],
    3: [1, 1, 1, 1, 0, 0, 1],
    4: [0, 1, 1, 0, 0, 1, 1],
    5: [1, 0, 1, 1, 0, 1, 1],
    6: [1, 0, 1, 1, 1, 1, 1],
    7: [1, 1, 1, 0, 0, 0, 0],
    8: [1, 1, 1, 1, 1, 1, 1],
    9: [1, 1, 1, 1, 0, 1, 1]
  };

  /** Segment SVG polygon points */
  var SEG_PATHS = [
    '1,0 9,0 8,1 2,1',
    '9,0 10,1 10,5 9,6 8,5 8,1',
    '9,6 10,7 10,11 9,12 8,11 8,7',
    '1,12 9,12 8,11 2,11',
    '0,7 1,6 2,7 2,11 1,12 0,11',
    '0,1 1,0 2,1 2,5 1,6 0,5',
    '1,6 9,6 8,7 2,7'
  ];

  function getLogicCore() {
    if (root.EduWidgets && root.EduWidgets.LogicCore) {
      return root.EduWidgets.LogicCore;
    }
    if (typeof require === 'function') {
      try { return require('./logic-core.js'); } catch (e) { return null; }
    }
    return null;
  }

  function create7Seg() {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 11 13');
    svg.setAttribute('width', '38');
    svg.setAttribute('height', '48');
    svg.setAttribute('class', 'cc-seg-svg');
    for (var i = 0; i < 7; i++) {
      var poly = document.createElementNS(SVG_NS, 'polygon');
      poly.setAttribute('points', SEG_PATHS[i]);
      poly.setAttribute('class', 'cc-segment cc-segment-off');
      poly.dataset.seg = String(i);
      svg.appendChild(poly);
    }
    return svg;
  }

  function parseLegacyCC(el) {
    return {
      max: parseInt(el.dataset.max, 10) || 99,
      initial: parseInt(el.dataset.initial, 10) || 0
    };
  }

  function mountCodeConverter(container, rawCfg) {
    var cfg = rawCfg || {};
    var maxVal = Math.max(9, parseInt(cfg.max, 10) || 99);
    var initVal = Math.min(maxVal, Math.max(0, parseInt(cfg.initial, 10) || 0));

    container.classList.add('code-converter');
    container.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'cc-wrapper';

    // Input row
    var inputRow = document.createElement('div');
    inputRow.className = 'cc-input-row';
    var label = document.createElement('label');
    label.className = 'cc-label';
    label.textContent = 'Nhập số (thập phân):';

    var input = document.createElement('input');
    input.type = 'number';
    input.className = 'cc-input';
    input.min = '0';
    input.max = String(maxVal);
    input.value = String(initVal);
    input.placeholder = '0 - ' + maxVal;

    inputRow.appendChild(label);
    inputRow.appendChild(input);
    wrapper.appendChild(inputRow);

    // Code display rows
    var codes = [
      { key: 'bin', label: 'Nhị phân' },
      { key: 'bcd', label: 'BCD (8421)' },
      { key: 'xs3', label: 'Excess-3 (XS3)' },
      { key: 'gray', label: 'Gray' }
    ];
    var displays = {};
    codes.forEach(function (c) {
      var row = document.createElement('div');
      row.className = 'cc-row';
      var rl = document.createElement('span');
      rl.className = 'cc-base-label';
      rl.textContent = c.label;
      var rv = document.createElement('span');
      rv.className = 'cc-value';
      rv.dataset.code = c.key;
      rv.textContent = '0';
      row.appendChild(rl);
      row.appendChild(rv);
      wrapper.appendChild(row);
      displays[c.key] = rv;
    });

    // Multi-digit 7-segment LED display row
    var segRow = document.createElement('div');
    segRow.className = 'cc-row cc-seg-row';
    var segLabel = document.createElement('span');
    segLabel.className = 'cc-base-label';
    segLabel.textContent = 'LED 7 đoạn';
    segRow.appendChild(segLabel);

    var segContainer = document.createElement('div');
    segContainer.className = 'cc-7seg';
    segContainer.style.cssText = 'display:flex; gap:6px; align-items:center;';

    var numDigits = String(maxVal).length;
    var segSvgs = [];
    for (var i = 0; i < numDigits; i++) {
      var svg = create7Seg();
      segSvgs.push(svg);
      segContainer.appendChild(svg);
    }
    segRow.appendChild(segContainer);
    wrapper.appendChild(segRow);
    container.appendChild(wrapper);

    function update() {
      var LC = getLogicCore();
      var val = parseInt(input.value, 10);
      if (isNaN(val) || val < 0) val = 0;
      if (val > maxVal) val = maxVal;

      displays.bin.textContent = val.toString(2).padStart(4, '0');
      displays.bcd.textContent = LC ? LC.toBCD(val) : String(val);
      displays.xs3.textContent = LC ? LC.toXS3(val) : String(val);
      displays.gray.textContent = LC ? LC.toGray(val) : String(val);

      var digits = String(val).padStart(numDigits, '0').split('');
      for (var d = 0; d < numDigits; d++) {
        var digit = parseInt(digits[d], 10);
        var segs = SEGMENTS[digit] || [0, 0, 0, 0, 0, 0, 0];
        var polys = segSvgs[d].querySelectorAll('.cc-segment');
        for (var s = 0; s < 7; s++) {
          polys[s].setAttribute('class', 'cc-segment ' + (segs[s] ? 'cc-segment-on' : 'cc-segment-off'));
        }
        var isLeading = (d < numDigits - 1) && (parseInt(digits.slice(0, d + 1).join(''), 10) === 0);
        segSvgs[d].style.opacity = isLeading ? '0.25' : '1';
      }

      Object.keys(displays).forEach(function (k) {
        var v = displays[k];
        v.classList.remove('nc-flash');
        void v.offsetWidth;
        v.classList.add('nc-flash');
      });
    }

    input.addEventListener('input', update);
    update();
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('code-converter', {
      mount: mountCodeConverter,
      legacySelector: '.code-converter',
      parseLegacy: parseLegacyCC,
      meta: {
        group: 'dtso',
        title: 'Chuyển đổi mã (BCD / XS3 / Gray) + LED 7 đoạn',
        description: 'Hiển thị đồng thời mã nhị phân, BCD 8421, Excess-3, Gray và LED 7 đoạn nhiều chữ số.',
        configExample: { max: 99, initial: 25 },
        schema: {
          max: { type: 'integer', minimum: 9, default: 99, description: 'Giá trị thập phân tối đa (quyết định số LED 7 đoạn)' },
          initial: { type: 'integer', minimum: 0, default: 0, description: 'Giá trị thập phân khởi tạo ban đầu' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
