/**
 * RandomPicker (v5.3) - Non-repeating random selector.
 * Supports numeric range mode (default max = 23, editable) and custom string `items` list mode
 * (names, groups, topics) with localized UI labels via EduWidgets.t().
 */
(function (root) {
  'use strict';

  function t(key, vars, fallback) {
    if (root.EduWidgets && typeof root.EduWidgets.t === 'function') {
      var res = root.EduWidgets.t(key, vars);
      if (res !== key) return res;
    }
    return fallback != null ? fallback : key;
  }

  function mountPicker(container, config) {
    var cfg = config || {};
    var items = null;
    if (Array.isArray(cfg.items)) {
      var cleaned = cfg.items
        .map(function (it) { return String(it == null ? '' : it).trim(); })
        .filter(function (s) { return s.length > 0; });
      if (cleaned.length > 0) {
        items = cleaned;
      }
    }
    var isItemsMode = items !== null;

    var maxVal = parseInt(cfg.max != null ? cfg.max : (container.dataset.max || '23'), 10);
    if (!Number.isFinite(maxVal) || maxVal < 1) maxVal = 23;

    var customLabel = cfg.label != null && String(cfg.label).trim() ? String(cfg.label).trim() : '';
    var unit = cfg.unit != null && String(cfg.unit).trim()
      ? String(cfg.unit).trim()
      : (isItemsMode ? t('picker.itemUnit', null, 'mục') : t('picker.unit', null, 'học viên'));

    var wrapper = document.createElement('div');
    wrapper.className = 'rp-wrapper';

    // Config row: custom items count or numeric range "Từ 1 đến [input]"
    var configRow = document.createElement('div');
    configRow.className = 'rp-config';
    var lbl = document.createElement('span');
    var input = null;

    if (isItemsMode) {
      lbl.textContent = customLabel
        ? customLabel + ' (' + items.length + ')'
        : t('picker.itemsLabel', { count: items.length }, 'Danh sách (' + items.length + '):');
      configRow.appendChild(lbl);
    } else {
      lbl.textContent = customLabel
        ? (/\s$/.test(customLabel) ? customLabel : customLabel + ' ')
        : t('picker.rangeLabel', null, 'Sĩ số: từ 1 đến ');
      input = document.createElement('input');
      input.type = 'number';
      input.className = 'rp-max-input';
      input.min = '1';
      input.max = '999';
      input.value = String(maxVal);
      input.setAttribute('aria-label', t('picker.maxAria', null, 'Sĩ số tối đa'));
      configRow.appendChild(lbl);
      configRow.appendChild(input);
    }
    wrapper.appendChild(configRow);

    // Big display
    var display = document.createElement('div');
    display.className = isItemsMode ? 'rp-display rp-display-text' : 'rp-display';
    display.textContent = '?';
    wrapper.appendChild(display);

    // Buttons
    var controls = document.createElement('div');
    controls.className = 'rp-controls';
    var spinBtn = document.createElement('button');
    spinBtn.type = 'button';
    spinBtn.className = 'rp-btn rp-spin-btn';
    spinBtn.textContent = isItemsMode
      ? t('picker.spinItems', null, '🎲 CHỌN NGẪU NHIÊN')
      : t('picker.spin', null, '🎲 QUAY SỐ');

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'rp-btn rp-reset-btn';
    resetBtn.textContent = t('picker.reset', null, '↺ Đặt lại');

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

    function getTotal() {
      if (isItemsMode) return items.length;
      var v = parseInt(input.value, 10);
      return Number.isFinite(v) && v >= 1 ? Math.min(v, 999) : maxVal;
    }

    function updateHistory() {
      if (historyDisplay.length === 0) {
        histEl.textContent = '';
        return;
      }
      var total = getTotal();
      var listStr = historyDisplay.join(', ');
      histEl.textContent = t(
        'picker.history',
        { picked: pickedSet.size, total: total, list: listStr },
        'Đã chọn (' + pickedSet.size + '/' + total + '): ' + listStr
      );
    }

    function showExhausted(total) {
      display.textContent = t('picker.done', null, '✓ Hết!');
      display.classList.remove('rp-spinning');
      display.classList.add('rp-done');
      histEl.textContent = t(
        'picker.exhausted',
        { total: total, unit: unit },
        'Đã quay hết ' + total + ' ' + unit + ' — bấm Đặt lại để quay vòng mới.'
      );
    }

    function spin() {
      if (spinning) return;
      var total = getTotal();
      var available = [];
      if (isItemsMode) {
        for (var idx = 0; idx < items.length; idx++) {
          if (!pickedSet.has(idx)) available.push(idx);
        }
      } else {
        for (var n = 1; n <= total; n++) {
          if (!pickedSet.has(n)) available.push(n);
        }
      }
      if (available.length === 0) {
        showExhausted(total);
        return;
      }

      spinning = true;
      display.classList.remove('rp-done');
      display.classList.add('rp-spinning');
      spinBtn.disabled = true;

      var finalPick = available[Math.floor(Math.random() * available.length)];
      var delays = [50, 50, 55, 60, 65, 75, 85, 95, 110, 125, 145, 170, 200, 235, 270];
      var step = 0;

      function tick() {
        if (!spinning) return;
        var curTotal = getTotal();
        if (step < delays.length) {
          if (isItemsMode) {
            display.textContent = items[Math.floor(Math.random() * items.length)];
          } else {
            display.textContent = String(Math.floor(Math.random() * curTotal) + 1);
          }
          var delay = delays[step];
          step++;
          var nextTimer = setTimeout(tick, delay);
          if (spinning) timer = nextTimer;
        } else {
          timer = null;
          if (!isItemsMode && (finalPick > curTotal || pickedSet.has(finalPick))) {
            var curAvailable = [];
            for (var k = 1; k <= curTotal; k++) {
              if (!pickedSet.has(k)) curAvailable.push(k);
            }
            if (curAvailable.length === 0) {
              showExhausted(curTotal);
              spinning = false;
              spinBtn.disabled = false;
              return;
            }
            finalPick = curAvailable[Math.floor(Math.random() * curAvailable.length)];
          }
          var displayVal = isItemsMode ? items[finalPick] : String(finalPick);
          display.textContent = displayVal;
          display.classList.remove('rp-spinning');
          display.classList.add('rp-done');
          pickedSet.add(finalPick);
          historyDisplay.push(isItemsMode ? items[finalPick] : finalPick);
          if (historyDisplay.length > 10) historyDisplay.shift();
          updateHistory();
          spinning = false;
          spinBtn.disabled = false;
        }
      }

      tick();
    }

    function reset() {
      if (timer !== null) { clearTimeout(timer); timer = null; }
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

    if (input) {
      input.addEventListener('change', function () {
        maxVal = getTotal();
        input.value = String(maxVal);
        // Cancel any active spin so an out-of-range result is never committed
        if (timer !== null) {
          clearTimeout(timer);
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
  }

  function parseLegacyPicker(el) {
    var cfg = { max: parseInt(el.dataset.max || '23', 10) };
    if (el.dataset.label) cfg.label = el.dataset.label;
    if (el.dataset.unit) cfg.unit = el.dataset.unit;
    if (el.dataset.items) {
      try {
        var parsed = JSON.parse(el.dataset.items);
        if (Array.isArray(parsed)) cfg.items = parsed;
      } catch (e) {
        cfg.items = el.dataset.items.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      }
    }
    return cfg;
  }

  if (root.EduWidgets) {
    root.EduWidgets.register('random-picker', {
      mount: mountPicker,
      legacySelector: '.random-picker, .random-picker-widget',
      parseLegacy: parseLegacyPicker,
      meta: {
        group: 'core',
        title: 'Quay số / Chọn ngẫu nhiên (Random Picker)',
        description: 'Chọn ngẫu nhiên không lặp theo dãy số 1..max (mặc định 23, chỉnh sửa được) hoặc theo danh sách items tùy chọn (tên, nhóm, chủ đề).',
        schema: {
          max: {
            type: 'number',
            default: 23,
            min: 1,
            max: 999,
            description: 'Số tối đa ở chế độ quay số ngẫu nhiên không lặp từ 1 đến max (dùng khi không truyền items).'
          },
          items: {
            type: 'array',
            items: 'string',
            description: 'Danh sách tùy chọn (tên học viên, nhóm, chủ đề...) để chọn ngẫu nhiên không lặp thay cho dãy số 1..max.'
          },
          label: {
            type: 'string',
            description: 'Nhãn hiển thị tùy chỉnh cho hàng cấu hình (mặc định tự động theo ngôn ngữ trang).'
          },
          unit: {
            type: 'string',
            description: 'Đơn vị hiển thị khi đã chọn hết danh sách (mặc định "học viên" ở chế độ số hoặc "mục" ở chế độ items).'
          }
        },
        configExample: { max: 23 }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
