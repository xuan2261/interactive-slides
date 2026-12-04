/**
 * ConversionExercise (v5) - Number base & Gray code conversion exercises.
 * Modes:
 *   - "input" (default): Students type answers directly
 *   - "drag": Pre-made answer chips dragged or click-placed into drop zones
 *
 * Canonical usage:
 *   <div data-widget="conversion-exercise" data-config='{"type":"bin2hex","value":"101111001010","mode":"drag"}'></div>
 * Legacy compatible:
 *   <div class="conversion-exercise" data-type="bin2hex" data-value="101111001010" data-mode="drag"></div>
 *
 * Fixes:
 * - Uses `LogicCore.binToGray` and `LogicCore.grayToBin`.
 * - Drag-drop bug fix: `dragend` always clears `wrapper._dragChip = null`;
 *   `dragstart` and `drop` both ignore already-placed chips (`.ce-chip-placed`).
 */
(function (root) {
  'use strict';

  var RADIX_PATTERNS = {
    bin: /^[01]+$/,
    oct: /^[0-7]+$/,
    hex: /^[0-9a-fA-F]+$/,
    dec: /^[0-9]+$/,
    gray: /^[01]+$/
  };

  var TYPE_RADIX = {
    bin2oct: 'bin',
    bin2hex: 'bin',
    oct2bin: 'oct',
    hex2bin: 'hex',
    bin2gray: 'bin',
    gray2bin: 'gray'
  };

  function esc(s) {
    if (root.EduWidgets && typeof root.EduWidgets.escapeHTML === 'function') {
      return root.EduWidgets.escapeHTML(s);
    }
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderWidgetError(container, msg) {
    if (root.EduWidgets && typeof root.EduWidgets.renderError === 'function') {
      root.EduWidgets.renderError(container, msg);
      return;
    }
    var box = document.createElement('div');
    box.className = 'widget-error';
    box.textContent = msg;
    container.innerHTML = '';
    container.appendChild(box);
  }

  function getLogicCore() {
    if (root.EduWidgets && root.EduWidgets.LogicCore) {
      return root.EduWidgets.LogicCore;
    }
    if (typeof require === 'function') {
      try { return require('./logic-core.js'); } catch (e) { return null; }
    }
    return null;
  }

  function binToGray(bin) {
    var LC = getLogicCore();
    if (LC && typeof LC.binToGray === 'function') return LC.binToGray(bin);
    var g = bin[0] || '';
    for (var i = 1; i < bin.length; i++) g += String(parseInt(bin[i - 1], 10) ^ parseInt(bin[i], 10));
    return g;
  }

  function grayToBin(gray) {
    var LC = getLogicCore();
    if (LC && typeof LC.grayToBin === 'function') return LC.grayToBin(gray);
    var b = gray[0] || '';
    for (var i = 1; i < gray.length; i++) b += String(parseInt(b[i - 1], 10) ^ parseInt(gray[i], 10));
    return b;
  }

  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }

  function addTitle(wrapper, fromText, fromSub, toText, toSub) {
    var t = document.createElement('div');
    t.className = 'ce-title';
    t.innerHTML =
      'Chuyển <strong>' + esc(fromText) + '<sub>(' + esc(fromSub) + ')</sub></strong>' +
      ' → <strong>' + esc(toText) + '<sub>(' + esc(toSub) + ')</sub></strong>';
    wrapper.appendChild(t);
  }

  function addHint(wrapper, text) {
    var h = document.createElement('div');
    h.className = 'ce-hint';
    h.textContent = text;
    wrapper.appendChild(h);
  }

  function makeGroupCol(bits) {
    var col = document.createElement('div');
    col.className = 'ce-group';
    var bitsDiv = document.createElement('div');
    bitsDiv.className = 'ce-bits';
    for (var b = 0; b < bits.length; b++) {
      var sp = document.createElement('span');
      sp.className = 'ce-bit';
      sp.textContent = bits[b];
      sp.style.color = bits[b] === '1' ? 'var(--signal-1)' : 'var(--text-secondary)';
      bitsDiv.appendChild(sp);
    }
    col.appendChild(bitsDiv);
    var arrow = document.createElement('div');
    arrow.className = 'ce-arrow';
    arrow.textContent = '↓';
    col.appendChild(arrow);
    return col;
  }

  function makeDropZone(correctVal) {
    var dz = document.createElement('div');
    dz.className = 'ce-drop-zone';
    dz.dataset.correct = correctVal;
    dz.textContent = '?';
    return dz;
  }

  function placeChip(chip, dz) {
    chip.classList.add('ce-chip-placed');
    chip.classList.remove('ce-chip-selected');
    dz._placedChip = chip;
    dz._placedValue = chip.dataset.value;
    dz.textContent = chip.dataset.value;
    dz.classList.add('ce-drop-filled');
  }

  function returnChip(dz) {
    if (!dz._placedChip) return;
    dz._placedChip.classList.remove('ce-chip-placed');
    dz._placedChip = null;
    dz._placedValue = null;
    dz.textContent = '?';
    dz.classList.remove('ce-drop-filled', 'ce-drop-correct', 'ce-drop-wrong');
  }

  /** Attach bug-free drag & click handlers to a chip element */
  function bindChipEvents(chip, wrapper) {
    chip.addEventListener('dragstart', function (e) {
      if (chip.classList.contains('ce-chip-placed')) {
        e.preventDefault();
        return;
      }
      if (e.dataTransfer) e.dataTransfer.setData('text/plain', chip.dataset.value);
      chip.classList.add('ce-chip-dragging');
      wrapper._dragChip = chip;
    });
    chip.addEventListener('dragend', function () {
      chip.classList.remove('ce-chip-dragging');
      wrapper._dragChip = null;
    });
    chip.addEventListener('click', function (e) {
      e.stopPropagation();
      if (chip.classList.contains('ce-chip-placed')) return;
      var prev = wrapper._selectedChip || wrapper.querySelector('.ce-chip-selected');
      if (prev) prev.classList.remove('ce-chip-selected');
      chip.classList.add('ce-chip-selected');
      wrapper._selectedChip = chip;
    });
  }

  function setupDragDrop(dzs, wrapper) {
    dzs.forEach(function (dz) {
      dz.addEventListener('dragover', function (e) {
        e.preventDefault();
        dz.classList.add('ce-drop-hover');
      });
      dz.addEventListener('dragleave', function () {
        dz.classList.remove('ce-drop-hover');
      });
      dz.addEventListener('drop', function (e) {
        e.preventDefault();
        dz.classList.remove('ce-drop-hover');
        var ch = wrapper._dragChip;
        wrapper._dragChip = null;
        if (!ch || ch.classList.contains('ce-chip-placed')) return;
        if (wrapper._selectedChip === ch) {
          wrapper._selectedChip = null;
        }
        ch.classList.remove('ce-chip-selected');
        if (dz._placedChip) returnChip(dz);
        placeChip(ch, dz);
      });
      dz.addEventListener('click', function (e) {
        e.stopPropagation();
        var sel = wrapper._selectedChip;
        if (sel && sel.classList.contains('ce-chip-placed')) {
          sel.classList.remove('ce-chip-selected');
          wrapper._selectedChip = null;
          sel = null;
        }
        if (dz._placedChip && !sel) {
          returnChip(dz);
          return;
        }
        if (!sel) return;
        if (dz._placedChip) returnChip(dz);
        placeChip(sel, dz);
        sel.classList.remove('ce-chip-selected');
        wrapper._selectedChip = null;
      });
    });
  }

  function createChipPoolElement(wrapper, chipVals) {
    var pool = document.createElement('div');
    pool.className = 'ce-chip-pool';
    var label = document.createElement('div');
    label.className = 'ce-pool-label';
    label.textContent = 'Kéo hoặc click chọn rồi click vào ô:';
    pool.appendChild(label);

    var ctnr = document.createElement('div');
    ctnr.className = 'ce-chips';
    var chips = [];
    for (var c = 0; c < chipVals.length; c++) {
      var chip = document.createElement('div');
      chip.className = 'ce-chip';
      chip.textContent = chipVals[c];
      chip.draggable = true;
      chip.dataset.value = chipVals[c];
      bindChipEvents(chip, wrapper);
      ctnr.appendChild(chip);
      chips.push(chip);
    }
    pool.appendChild(ctnr);
    wrapper.appendChild(pool);
    return chips;
  }

  function buildChipPool(wrapper, correctArr, maxVal, isBinary) {
    if (!Array.isArray(correctArr) || correctArr.length === 0) return [];
    var chipVals = correctArr.slice();
    var used = {};
    for (var i = 0; i < chipVals.length; i++) used[chipVals[i]] = true;
    var target = Math.max(correctArr.length + 2, 5);
    var att = 0;
    while (chipVals.length < target && att < 50) {
      att++;
      var rv;
      if (isBinary) {
        var n = Math.floor(Math.random() * (maxVal + 1));
        rv = n.toString(2).padStart(correctArr[0].length, '0');
      } else {
        var n2 = Math.floor(Math.random() * (maxVal + 1));
        rv = n2 < 10 ? String(n2) : String.fromCharCode(55 + n2);
      }
      if (!used[rv]) {
        chipVals.push(rv);
        used[rv] = true;
      }
    }
    shuffle(chipVals);
    return createChipPoolElement(wrapper, chipVals);
  }

  function buildSuccessHtml(fromText, fromSub, toText, toSub) {
    return esc(fromText) + '<sub>(' + esc(fromSub) + ')</sub> = <strong>' +
      esc(toText) + '<sub>(' + esc(toSub) + ')</sub></strong>';
  }

  function addInputButtons(wrapper, inputs, correctAnswers, successHtml) {
    var resultRow = document.createElement('div');
    resultRow.className = 'ce-result';
    resultRow.style.display = 'none';
    wrapper.appendChild(resultRow);

    var btnRow = document.createElement('div');
    btnRow.style.cssText = 'text-align:center; margin-top:0.5em;';

    var checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'ce-check-btn';
    checkBtn.textContent = '✓ Kiểm tra';
    checkBtn.addEventListener('click', function () {
      var ok = true;
      for (var i = 0; i < inputs.length; i++) {
        var baseCls = inputs[i].dataset.baseClass || 'ce-input';
        if (inputs[i].value.trim().toUpperCase() === correctAnswers[i].toUpperCase()) {
          inputs[i].className = baseCls + ' ce-correct';
        } else {
          inputs[i].className = baseCls + ' ce-wrong';
          ok = false;
        }
      }
      resultRow.style.display = 'block';
      if (ok) {
        resultRow.className = 'ce-result ce-result-correct';
        resultRow.innerHTML = '✓ Chính xác! ' + successHtml;
      } else {
        resultRow.className = 'ce-result ce-result-wrong';
        resultRow.textContent = '✗ Chưa đúng, hãy thử lại!';
      }
    });
    btnRow.appendChild(checkBtn);

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'ce-check-btn';
    resetBtn.style.marginLeft = '0.3em';
    resetBtn.textContent = '↻ Làm lại';
    resetBtn.addEventListener('click', function () {
      for (var i = 0; i < inputs.length; i++) {
        inputs[i].value = '';
        inputs[i].className = inputs[i].dataset.baseClass || 'ce-input';
      }
      resultRow.style.display = 'none';
    });
    btnRow.appendChild(resetBtn);
    wrapper.appendChild(btnRow);
  }

  function addDragButtons(wrapper, dzs, successHtml) {
    var resultRow = document.createElement('div');
    resultRow.className = 'ce-result';
    resultRow.style.display = 'none';
    wrapper.appendChild(resultRow);

    var btnRow = document.createElement('div');
    btnRow.style.cssText = 'text-align:center; margin-top:0.5em;';

    var checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'ce-check-btn';
    checkBtn.textContent = '✓ Kiểm tra';
    checkBtn.addEventListener('click', function () {
      var ok = true;
      var filled = true;
      for (var i = 0; i < dzs.length; i++) {
        var p = dzs[i]._placedValue || '';
        if (!p) {
          filled = false;
          ok = false;
          dzs[i].classList.add('ce-drop-empty-warn');
          (function (d) {
            setTimeout(function () { d.classList.remove('ce-drop-empty-warn'); }, 600);
          })(dzs[i]);
          continue;
        }
        if (p === dzs[i].dataset.correct) {
          dzs[i].classList.add('ce-drop-correct');
          dzs[i].classList.remove('ce-drop-wrong');
        } else {
          dzs[i].classList.add('ce-drop-wrong');
          dzs[i].classList.remove('ce-drop-correct');
          ok = false;
        }
      }
      resultRow.style.display = 'block';
      if (!filled) {
        resultRow.className = 'ce-result ce-result-wrong';
        resultRow.textContent = 'Hãy đặt giá trị vào tất cả các ô!';
        return;
      }
      if (ok) {
        resultRow.className = 'ce-result ce-result-correct';
        resultRow.innerHTML = '✓ Chính xác! ' + successHtml;
      } else {
        resultRow.className = 'ce-result ce-result-wrong';
        resultRow.textContent = '✗ Chưa đúng, hãy thử lại!';
      }
    });
    btnRow.appendChild(checkBtn);

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'ce-check-btn ce-reset-btn';
    resetBtn.style.marginLeft = '0.3em';
    resetBtn.textContent = '↻ Làm lại';
    resetBtn.addEventListener('click', function () {
      for (var i = 0; i < dzs.length; i++) {
        returnChip(dzs[i]);
        dzs[i].classList.remove('ce-drop-correct', 'ce-drop-wrong');
      }
      if (wrapper._selectedChip) {
        wrapper._selectedChip.classList.remove('ce-chip-selected');
      }
      var selected = wrapper.querySelectorAll('.ce-chip-selected');
      for (var s = 0; s < selected.length; s++) {
        selected[s].classList.remove('ce-chip-selected');
      }
      wrapper._dragChip = null;
      wrapper._selectedChip = null;
      resultRow.style.display = 'none';
    });
    btnRow.appendChild(resetBtn);
    wrapper.appendChild(btnRow);
  }

  /* ===== INPUT MODE BUILDERS ===== */

  function inputBinToBase(wrapper, binary, groupSize, base, baseName) {
    while (binary.length % groupSize !== 0) binary = '0' + binary;
    var groups = [];
    for (var i = 0; i < binary.length; i += groupSize) {
      groups.push(binary.substring(i, i + groupSize));
    }

    var correctAnswers = groups.map(function (g) {
      var v = parseInt(g, 2);
      return v < 10 ? String(v) : String.fromCharCode(55 + v);
    });
    wrapper._correctAnswers = correctAnswers;

    addTitle(wrapper, binary, '2', '?', String(base));
    addHint(wrapper, 'Nhóm ' + groupSize + ' bit từ phải → điền giá trị ' + baseName.toLowerCase());

    var groupsRow = document.createElement('div');
    groupsRow.className = 'ce-groups-row';
    var inputs = [];

    for (var g = 0; g < groups.length; g++) {
      var col = makeGroupCol(groups[g]);
      var input = document.createElement('input');
      input.type = 'text';
      input.className = 'ce-input';
      input.dataset.baseClass = 'ce-input';
      input.maxLength = 1;
      input.placeholder = '?';
      col.appendChild(input);
      inputs.push(input);
      groupsRow.appendChild(col);
    }
    wrapper.appendChild(groupsRow);

    addInputButtons(
      wrapper, inputs, correctAnswers,
      buildSuccessHtml(binary, '2', correctAnswers.join(''), String(base))
    );
  }

  function inputBaseToBin(wrapper, value, groupSize, base, baseName) {
    var digits = value.toUpperCase().split('');
    var correctBits = digits.map(function (d) {
      return parseInt(d, base).toString(2).padStart(groupSize, '0');
    });
    wrapper._correctAnswers = correctBits;

    addTitle(wrapper, value, String(base), '?', '2');
    addHint(wrapper, 'Điền ' + groupSize + ' bit nhị phân tương ứng mỗi chữ số ' + baseName.toLowerCase());

    var groupsRow = document.createElement('div');
    groupsRow.className = 'ce-groups-row';
    var flatInputs = [];
    var flatCorrect = [];

    for (var g = 0; g < digits.length; g++) {
      var col = document.createElement('div');
      col.className = 'ce-group';
      var dLabel = document.createElement('div');
      dLabel.className = 'ce-digit-label';
      dLabel.textContent = digits[g];
      col.appendChild(dLabel);
      var arrow = document.createElement('div');
      arrow.className = 'ce-arrow';
      arrow.textContent = '↓';
      col.appendChild(arrow);

      var bitsRow = document.createElement('div');
      bitsRow.className = 'ce-bits-input';
      for (var b = 0; b < groupSize; b++) {
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'ce-bit-input';
        inp.dataset.baseClass = 'ce-bit-input';
        inp.maxLength = 1;
        inp.placeholder = '_';
        bitsRow.appendChild(inp);
        flatInputs.push(inp);
        flatCorrect.push(correctBits[g][b]);
      }
      col.appendChild(bitsRow);
      groupsRow.appendChild(col);
    }
    wrapper.appendChild(groupsRow);

    addInputButtons(
      wrapper, flatInputs, flatCorrect,
      buildSuccessHtml(value, String(base), correctBits.join(' '), '2')
    );
  }

  function inputGrayConv(wrapper, value, isBin2Gray) {
    var fromLabel = isBin2Gray ? 'Binary' : 'Gray';
    var toLabel = isBin2Gray ? 'Gray' : 'Binary';
    var correct = isBin2Gray ? binToGray(value) : grayToBin(value);
    var bits = value.split('');
    wrapper._correctAnswers = correct.split('');

    addTitle(wrapper, value, fromLabel, '?', toLabel);
    addHint(wrapper, isBin2Gray
      ? 'MSB giữ nguyên, các bit sau = XOR(bit trước, bit hiện tại)'
      : 'MSB giữ nguyên, B(i) = XOR(B(i-1), G(i))');

    var row = document.createElement('div');
    row.className = 'ce-groups-row';
    var inputs = [];

    for (var i = 0; i < bits.length; i++) {
      var col = document.createElement('div');
      col.className = 'ce-group';
      col.style.cssText = 'min-width:32px;';

      var srcBit = document.createElement('div');
      srcBit.className = 'ce-bit';
      srcBit.style.cssText = 'font-size:1.2em; font-weight:bold; color:var(--accent);';
      srcBit.textContent = bits[i];
      col.appendChild(srcBit);

      var xorLabel = document.createElement('div');
      xorLabel.style.cssText = 'font-size:0.65em; color:var(--text-secondary); height:1.2em;';
      xorLabel.textContent = i === 0 ? '=' : '⊕';
      col.appendChild(xorLabel);

      var inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'ce-bit-input';
      inp.dataset.baseClass = 'ce-bit-input';
      inp.maxLength = 1;
      inp.placeholder = '?';
      inp.style.cssText = 'width:28px; text-align:center;';
      col.appendChild(inp);
      inputs.push(inp);
      row.appendChild(col);
    }
    wrapper.appendChild(row);

    addInputButtons(
      wrapper, inputs, correct.split(''),
      buildSuccessHtml(value, fromLabel, correct, toLabel)
    );
  }

  /* ===== DRAG MODE BUILDERS ===== */

  function dragBinToBase(wrapper, binary, groupSize, base) {
    while (binary.length % groupSize !== 0) binary = '0' + binary;
    var groups = [];
    for (var i = 0; i < binary.length; i += groupSize) {
      groups.push(binary.substring(i, i + groupSize));
    }
    var correct = groups.map(function (g) {
      var v = parseInt(g, 2);
      return v < 10 ? String(v) : String.fromCharCode(55 + v);
    });
    wrapper._correctAnswers = correct;

    addTitle(wrapper, binary, '2', '?', String(base));
    addHint(wrapper, 'Kéo giá trị tương ứng vào ô bên dưới mỗi nhóm ' + groupSize + ' bit');

    var dropRow = document.createElement('div');
    dropRow.className = 'ce-groups-row';
    var dzs = [];
    for (var g = 0; g < groups.length; g++) {
      var col = makeGroupCol(groups[g]);
      var dz = makeDropZone(correct[g]);
      col.appendChild(dz);
      dzs.push(dz);
      dropRow.appendChild(col);
    }
    wrapper.appendChild(dropRow);

    buildChipPool(wrapper, correct, base === 16 ? 15 : 7, false);
    setupDragDrop(dzs, wrapper);
    addDragButtons(
      wrapper, dzs,
      buildSuccessHtml(binary, '2', correct.join(''), String(base))
    );
  }

  function dragBaseToBin(wrapper, value, groupSize, base) {
    var digits = value.toUpperCase().split('');
    var correctBits = digits.map(function (d) {
      return parseInt(d, base).toString(2).padStart(groupSize, '0');
    });
    wrapper._correctAnswers = correctBits;

    addTitle(wrapper, value, String(base), '?', '2');
    addHint(wrapper, 'Kéo nhóm ' + groupSize + ' bit tương ứng vào bên dưới mỗi chữ số');

    var dropRow = document.createElement('div');
    dropRow.className = 'ce-groups-row';
    var dzs = [];
    for (var g = 0; g < digits.length; g++) {
      var col = document.createElement('div');
      col.className = 'ce-group';
      var dLabel = document.createElement('div');
      dLabel.className = 'ce-digit-label';
      dLabel.textContent = digits[g];
      col.appendChild(dLabel);
      var arrow = document.createElement('div');
      arrow.className = 'ce-arrow';
      arrow.textContent = '↓';
      col.appendChild(arrow);
      var dz = makeDropZone(correctBits[g]);
      dz.classList.add('ce-drop-zone-wide');
      col.appendChild(dz);
      dzs.push(dz);
      dropRow.appendChild(col);
    }
    wrapper.appendChild(dropRow);

    buildChipPool(wrapper, correctBits, (1 << groupSize) - 1, true);
    setupDragDrop(dzs, wrapper);
    addDragButtons(
      wrapper, dzs,
      buildSuccessHtml(value, String(base), correctBits.join(' '), '2')
    );
  }

  function dragGrayConv(wrapper, value, isBin2Gray) {
    var fromLabel = isBin2Gray ? 'Binary' : 'Gray';
    var toLabel = isBin2Gray ? 'Gray' : 'Binary';
    var correct = isBin2Gray ? binToGray(value) : grayToBin(value);
    var bits = value.split('');
    var correctBits = correct.split('');
    wrapper._correctAnswers = correctBits;

    addTitle(wrapper, value, fromLabel, '?', toLabel);
    addHint(wrapper, 'Kéo bit 0/1 vào đúng vị trí');

    var dropRow = document.createElement('div');
    dropRow.className = 'ce-groups-row';
    var dzs = [];

    for (var i = 0; i < bits.length; i++) {
      var col = document.createElement('div');
      col.className = 'ce-group';
      col.style.cssText = 'min-width:32px;';

      var srcBit = document.createElement('div');
      srcBit.className = 'ce-bit';
      srcBit.style.cssText = 'font-size:1.2em; font-weight:bold; color:var(--accent);';
      srcBit.textContent = bits[i];
      col.appendChild(srcBit);

      var xorLabel = document.createElement('div');
      xorLabel.style.cssText = 'font-size:0.65em; color:var(--text-secondary); height:1.2em;';
      xorLabel.textContent = i === 0 ? '=' : '⊕';
      col.appendChild(xorLabel);

      var dz = makeDropZone(correctBits[i]);
      dz.style.cssText = 'width:32px; height:32px; font-size:1em;';
      col.appendChild(dz);
      dzs.push(dz);
      dropRow.appendChild(col);
    }
    wrapper.appendChild(dropRow);

    var zeros = 0;
    var ones = 0;
    for (var j = 0; j < correctBits.length; j++) {
      if (correctBits[j] === '0') zeros++; else ones++;
    }
    var chipVals = [];
    for (var z = 0; z < zeros + 2; z++) chipVals.push('0');
    for (var o = 0; o < ones + 2; o++) chipVals.push('1');
    shuffle(chipVals);

    createChipPoolElement(wrapper, chipVals);
    setupDragDrop(dzs, wrapper);
    addDragButtons(
      wrapper, dzs,
      buildSuccessHtml(value, fromLabel, correct, toLabel)
    );
  }

  function parseLegacyCE(el) {
    return {
      type: (el.dataset.type || 'bin2oct').toLowerCase(),
      value: el.dataset.value || '',
      mode: (el.dataset.mode || 'input').toLowerCase()
    };
  }

  function mountConversionExercise(container, rawCfg) {
    var cfg = rawCfg || {};
    var type = String(cfg.type || 'bin2oct').toLowerCase().trim();
    var rawVal = cfg.value == null ? '' : cfg.value;
    var value = String(rawVal).replace(/[\s_]+/g, '');
    var mode = String(cfg.mode || 'input').toLowerCase().trim();

    container.classList.add('conversion-exercise');
    container.innerHTML = '';

    var radix = TYPE_RADIX[type];
    if (!radix) {
      renderWidgetError(container, 'Loại bài tập chuyển đổi không hỗ trợ: "' + type + '".');
      return;
    }
    if (!value || !RADIX_PATTERNS[radix].test(value)) {
      renderWidgetError(container, 'Giá trị đầu vào không hợp lệ cho "' + type + '": "' + String(rawVal) + '".');
      return;
    }

    var wrapper = document.createElement('div');
    wrapper.className = 'ce-wrapper';
    wrapper._dragChip = null;
    wrapper._selectedChip = null;

    if (mode === 'drag') {
      if (type === 'bin2oct') dragBinToBase(wrapper, value, 3, 8);
      else if (type === 'bin2hex') dragBinToBase(wrapper, value, 4, 16);
      else if (type === 'oct2bin') dragBaseToBin(wrapper, value, 3, 8);
      else if (type === 'hex2bin') dragBaseToBin(wrapper, value, 4, 16);
      else if (type === 'bin2gray') dragGrayConv(wrapper, value, true);
      else if (type === 'gray2bin') dragGrayConv(wrapper, value, false);
    } else {
      if (type === 'bin2oct') inputBinToBase(wrapper, value, 3, 8, 'Bát phân');
      else if (type === 'bin2hex') inputBinToBase(wrapper, value, 4, 16, 'Thập lục phân');
      else if (type === 'oct2bin') inputBaseToBin(wrapper, value, 3, 8, 'Bát phân');
      else if (type === 'hex2bin') inputBaseToBin(wrapper, value, 4, 16, 'Thập lục phân');
      else if (type === 'bin2gray') inputGrayConv(wrapper, value, true);
      else if (type === 'gray2bin') inputGrayConv(wrapper, value, false);
    }

    container.appendChild(wrapper);
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('conversion-exercise', {
      mount: mountConversionExercise,
      legacySelector: '.conversion-exercise',
      parseLegacy: parseLegacyCE,
      meta: {
        group: 'dtso',
        title: 'Bài tập chuyển đổi hệ đếm & mã Gray',
        description: 'Bài tập tự điền hoặc kéo-thả thẻ đáp án cho bin2oct, oct2bin, bin2hex, hex2bin, bin2gray, gray2bin.',
        configExample: { type: 'bin2hex', value: '101111001010', mode: 'drag' },
        schema: {
          type: { type: 'string', enum: ['bin2oct', 'bin2hex', 'oct2bin', 'hex2bin', 'bin2gray', 'gray2bin'], default: 'bin2oct', description: 'Chiều chuyển đổi hệ đếm / mã Gray' },
          value: { type: 'string', required: true, description: 'Giá trị nguồn hợp lệ theo hệ đếm (khoảng trắng và dấu _ được tự động loại bỏ)' },
          mode: { type: 'string', enum: ['input', 'drag'], default: 'input', description: 'Chế độ tự điền (input) hoặc kéo-thả thẻ (drag)' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
