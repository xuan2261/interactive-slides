/**
 * NumberConverter (v5) - Realtime number base converter widget.
 * Converts decimal to binary, octal, decimal, hexadecimal, and BCD (8421) via `LogicCore.toBCD`.
 *
 * Canonical usage:
 *   <div data-widget="number-converter" data-config='{"max":255}'></div>
 * Legacy compatible:
 *   <div class="number-converter" data-max="255"></div>
 */
(function (root) {
  'use strict';

  function getLogicCore() {
    if (root.EduWidgets && root.EduWidgets.LogicCore) {
      return root.EduWidgets.LogicCore;
    }
    if (typeof require === 'function') {
      try { return require('./logic-core.js'); } catch (e) { return null; }
    }
    return null;
  }

  function toBCD(val) {
    var LC = getLogicCore();
    if (LC && typeof LC.toBCD === 'function') return LC.toBCD(val);
    return String(Math.max(0, val)).split('').map(function (d) {
      return parseInt(d, 10).toString(2).padStart(4, '0');
    }).join(' ');
  }

  function createRow(className) {
    var div = document.createElement('div');
    div.className = className;
    return div;
  }

  function parseLegacyNC(el) {
    return {
      max: parseInt(el.dataset.max, 10) || 255,
      initial: parseInt(el.dataset.initial, 10) || 0
    };
  }

  function mountNumberConverter(container, rawCfg) {
    var cfg = rawCfg || {};
    var maxVal = Math.max(1, parseInt(cfg.max, 10) || 255);
    var initVal = Math.min(maxVal, Math.max(0, parseInt(cfg.initial, 10) || 0));

    container.classList.add('number-converter');
    container.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'nc-wrapper';

    var inputRow = createRow('nc-input-row');
    var inputLabel = document.createElement('label');
    inputLabel.className = 'nc-label';
    inputLabel.textContent = 'Nhập số (thập phân):';

    var input = document.createElement('input');
    input.type = 'number';
    input.className = 'nc-input';
    input.min = '0';
    input.max = String(maxVal);
    input.value = String(initVal);
    input.placeholder = '0 - ' + maxVal;

    inputRow.appendChild(inputLabel);
    inputRow.appendChild(input);
    wrapper.appendChild(inputRow);

    var bases = [
      { key: 'bin', label: 'Nhị phân (2)' },
      { key: 'oct', label: 'Bát phân (8)' },
      { key: 'dec', label: 'Thập phân (10)' },
      { key: 'hex', label: 'Thập lục phân (16)' },
      { key: 'bcd', label: 'BCD (8421)' }
    ];

    var displays = {};
    bases.forEach(function (base) {
      var row = createRow('nc-row');

      var label = document.createElement('span');
      label.className = 'nc-base-label';
      label.textContent = base.label;

      var value = document.createElement('span');
      value.className = 'nc-value';
      value.dataset.base = base.key;
      value.textContent = '0';

      row.appendChild(label);
      row.appendChild(value);
      wrapper.appendChild(row);
      displays[base.key] = value;
    });

    container.appendChild(wrapper);

    function update() {
      var val = parseInt(input.value, 10);
      if (isNaN(val) || val < 0) val = 0;
      if (val > maxVal) val = maxVal;

      displays.bin.textContent = val.toString(2);
      displays.oct.textContent = val.toString(8);
      displays.dec.textContent = val.toString(10);
      displays.hex.textContent = val.toString(16).toUpperCase();
      displays.bcd.textContent = toBCD(val);

      Object.keys(displays).forEach(function (k) {
        var d = displays[k];
        d.classList.remove('nc-flash');
        void d.offsetWidth;
        d.classList.add('nc-flash');
      });
    }

    input.addEventListener('input', update);
    update();
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('number-converter', {
      mount: mountNumberConverter,
      legacySelector: '.number-converter',
      parseLegacy: parseLegacyNC,
      meta: {
        group: 'dtso',
        title: 'Chuyển đổi hệ đếm (2 / 8 / 10 / 16 / BCD)',
        description: 'Nhập số thập phân và xem kết quả quy đổi tức thời sang nhị phân, bát phân, thập lục phân và BCD 8421.',
        configExample: { max: 255, initial: 42 },
        schema: {
          max: { type: 'integer', minimum: 1, default: 255, description: 'Giá trị thập phân tối đa cho phép nhập' },
          initial: { type: 'integer', minimum: 0, default: 0, description: 'Giá trị thập phân khởi tạo ban đầu' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
