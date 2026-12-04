/**
 * RandomPicker (v5) - Non-repeating student selector (default max = 23, editable).
 * Fixes v4 bug: keeps unbounded `pickedSet` separate from last-10 `historyDisplay`
 * so picked students never repeat until Reset is clicked.
 */
(function (root) {
  'use strict';

  function mountPicker(container, config) {
    var maxVal = parseInt(config.max != null ? config.max : (container.dataset.max || '23'), 10);
    if (!Number.isFinite(maxVal) || maxVal < 1) maxVal = 23;

    var wrapper = document.createElement('div');
    wrapper.className = 'rp-wrapper';

    // Config row: "Từ 1 đến [input]"
    var configRow = document.createElement('div');
    configRow.className = 'rp-config';
    var lbl = document.createElement('span');
    lbl.textContent = 'Sĩ số: từ 1 đến ';
    var input = document.createElement('input');
    input.type = 'number';
    input.className = 'rp-max-input';
    input.min = '1';
    input.max = '999';
    input.value = String(maxVal);
    input.setAttribute('aria-label', 'Sĩ số tối đa');
    configRow.appendChild(lbl);
    configRow.appendChild(input);
    wrapper.appendChild(configRow);

    // Big display
    var display = document.createElement('div');
    display.className = 'rp-display';
    display.textContent = '?';
    wrapper.appendChild(display);

    // Buttons
    var controls = document.createElement('div');
    controls.className = 'rp-controls';
    var spinBtn = document.createElement('button');
    spinBtn.type = 'button';
    spinBtn.className = 'rp-btn rp-spin-btn';
    spinBtn.textContent = '🎲 QUAY SỐ';

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'rp-btn rp-reset-btn';
    resetBtn.textContent = '↺ Đặt lại';

    controls.appendChild(spinBtn);
    controls.appendChild(resetBtn);
    wrapper.appendChild(controls);

    // History row
    var histEl = document.createElement('div');
    histEl.className = 'rp-history';
    wrapper.appendChild(histEl);

    container.innerHTML = '';
    container.appendChild(wrapper);

    var pickedSet = new Set();
    var historyDisplay = [];
    var spinning = false;
    var timer = null;

    function getMax() {
      var v = parseInt(input.value, 10);
      return Number.isFinite(v) && v >= 1 ? Math.min(v, 999) : maxVal;
    }

    function updateHistory() {
      if (historyDisplay.length === 0) {
        histEl.textContent = '';
        return;
      }
      var max = getMax();
      histEl.textContent = 'Đã chọn (' + pickedSet.size + '/' + max + '): ' + historyDisplay.join(', ');
    }

    function spin() {
      if (spinning) return;
      var max = getMax();
      var available = [];
      for (var n = 1; n <= max; n++) {
        if (!pickedSet.has(n)) available.push(n);
      }
      if (available.length === 0) {
        display.textContent = '✓ Hết!';
        display.classList.add('rp-done');
        histEl.textContent = 'Đã quay hết ' + max + ' học viên — bấm Đặt lại để quay vòng mới.';
        return;
      }

      spinning = true;
      display.classList.remove('rp-done');
      display.classList.add('rp-spinning');
      spinBtn.disabled = true;

      var finalNum = available[Math.floor(Math.random() * available.length)];
      var steps = 16;
      var step = 0;

      timer = setInterval(function () {
        step++;
        var curMax = getMax();
        if (step < steps) {
          display.textContent = String(Math.floor(Math.random() * curMax) + 1);
        } else {
          clearInterval(timer);
          timer = null;
          if (finalNum > curMax || pickedSet.has(finalNum)) {
            var curAvailable = [];
            for (var k = 1; k <= curMax; k++) {
              if (!pickedSet.has(k)) curAvailable.push(k);
            }
            if (curAvailable.length === 0) {
              display.textContent = '✓ Hết!';
              display.classList.remove('rp-spinning');
              display.classList.add('rp-done');
              histEl.textContent = 'Đã quay hết ' + curMax + ' học viên — bấm Đặt lại để quay vòng mới.';
              spinning = false;
              spinBtn.disabled = false;
              return;
            }
            finalNum = curAvailable[Math.floor(Math.random() * curAvailable.length)];
          }
          display.textContent = String(finalNum);
          display.classList.remove('rp-spinning');
          display.classList.add('rp-done');
          pickedSet.add(finalNum);
          historyDisplay.push(finalNum);
          if (historyDisplay.length > 10) historyDisplay.shift();
          updateHistory();
          spinning = false;
          spinBtn.disabled = false;
        }
      }, 65);
    }

    function reset() {
      if (timer) { clearInterval(timer); timer = null; }
      spinning = false;
      spinBtn.disabled = false;
      pickedSet.clear();
      historyDisplay = [];
      display.textContent = '?';
      display.classList.remove('rp-spinning', 'rp-done');
      histEl.textContent = '';
    }

    spinBtn.addEventListener('click', spin);
    resetBtn.addEventListener('click', reset);
    input.addEventListener('change', function () {
      maxVal = getMax();
      input.value = String(maxVal);
      // Cancel any active spin so an out-of-range result is never committed
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (spinning) {
        spinning = false;
        spinBtn.disabled = false;
        display.classList.remove('rp-spinning', 'rp-done');
        display.textContent = '?';
      }
      // Prune numbers outside new range from both pickedSet and historyDisplay
      pickedSet.forEach(function (v) { if (v > maxVal) pickedSet.delete(v); });
      historyDisplay = historyDisplay.filter(function (n) { return n <= maxVal; });
      updateHistory();
    });
  }

  if (root.EduWidgets) {
    root.EduWidgets.register('random-picker', {
      mount: mountPicker,
      legacySelector: '.random-picker, .random-picker-widget',
      parseLegacy: function (el) {
        return { max: parseInt(el.dataset.max || '23', 10) };
      },
      meta: {
        group: 'core',
        title: 'Quay số chọn học viên',
        description: 'Chọn ngẫu nhiên học viên kiểm tra bài cũ, không lặp lại số đã quay (mặc định sĩ số 23, chỉnh sửa được).',
        schema: {
          max: {
            type: 'number',
            default: 23,
            min: 1,
            max: 999,
            description: 'Sĩ số tối đa của lớp (quay số ngẫu nhiên không lặp từ 1 đến max).'
          }
        },
        configExample: { max: 23 }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
