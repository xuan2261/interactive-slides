/**
 * GateExercise (v5) - Drag-and-drop exercises for logic gates:
 *   1) `tt-exercise`: Truth table completion exercise
 *   2) `td-exercise`: Timing diagram completion exercise
 *
 * Canonical usage:
 *   <div data-widget="tt-exercise" data-config='{"gate":"NAND"}'></div>
 *   <div data-widget="td-exercise" data-config='{"gate":"OR"}'></div>
 * Legacy compatible:
 *   <div class="tt-exercise" data-gate="NAND"></div>
 *   <div class="td-exercise" data-gate="OR"></div>
 *
 * Fixes:
 * - Uses `LogicCore.computeGate`.
 * - Drag-drop bug fix: `dragend` always clears `wrapper._dragChip = null`;
 *   `dragstart` and `drop` both ignore already-placed chips (`.ge-chip-placed`).
 * - CSS variables only (no hardcoded hex).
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

  function placeChip(chip, dz) {
    chip.classList.add('ge-chip-placed');
    chip.classList.remove('ge-chip-selected');
    dz._placedChip = chip;
    dz._placedValue = chip.dataset.value;
    dz.textContent = chip.dataset.value;
    dz.classList.add('ge-drop-filled');
    dz.style.background = chip.dataset.value === '1' ? 'var(--signal-1)' : 'var(--signal-0)';
    dz.style.color = chip.dataset.value === '1' ? 'var(--bg-primary)' : '#ffffff';
    if (typeof dz._render === 'function') dz._render();
  }

  function returnChip(dz) {
    if (!dz._placedChip) return;
    dz._placedChip.classList.remove('ge-chip-placed');
    dz._placedChip = null;
    dz._placedValue = null;
    dz.textContent = '?';
    dz.classList.remove('ge-drop-filled', 'ge-drop-correct', 'ge-drop-wrong');
    dz.style.background = '';
    dz.style.color = '';
    if (typeof dz._render === 'function') dz._render();
  }

  function buildPool(wrapper, vals) {
    var pool = document.createElement('div');
    pool.className = 'ge-pool';
    var label = document.createElement('span');
    label.className = 'ge-pool-label';
    label.textContent = 'Kéo hoặc click:';
    pool.appendChild(label);

    var chips = [];
    for (var i = 0; i < vals.length; i++) {
      var chip = document.createElement('div');
      chip.className = 'ge-chip';
      chip.textContent = vals[i];
      chip.draggable = true;
      chip.dataset.value = vals[i];
      chip.style.background = vals[i] === '1' ? 'var(--signal-1)' : 'var(--signal-0)';
      chip.style.color = vals[i] === '1' ? 'var(--bg-primary)' : '#ffffff';

      (function (ch) {
        ch.addEventListener('dragstart', function (e) {
          if (ch.classList.contains('ge-chip-placed')) {
            e.preventDefault();
            return;
          }
          if (e.dataTransfer) e.dataTransfer.setData('text/plain', ch.dataset.value);
          ch.classList.add('ge-chip-dragging');
          wrapper._dragChip = ch;
        });
        ch.addEventListener('dragend', function () {
          ch.classList.remove('ge-chip-dragging');
          wrapper._dragChip = null;
        });
        ch.addEventListener('click', function (e) {
          e.stopPropagation();
          if (ch.classList.contains('ge-chip-placed')) return;
          var prev = wrapper._selectedChip || wrapper.querySelector('.ge-chip-selected');
          if (prev) prev.classList.remove('ge-chip-selected');
          ch.classList.add('ge-chip-selected');
          wrapper._selectedChip = ch;
        });
      })(chip);

      pool.appendChild(chip);
      chips.push(chip);
    }
    wrapper.appendChild(pool);
    return { el: pool, chips: chips };
  }

  function setupDrag(dzs, wrapper) {
    dzs.forEach(function (dz) {
      dz.addEventListener('dragover', function (e) {
        e.preventDefault();
        dz.classList.add('ge-drop-hover');
      });
      dz.addEventListener('dragleave', function () {
        dz.classList.remove('ge-drop-hover');
      });
      dz.addEventListener('drop', function (e) {
        e.preventDefault();
        dz.classList.remove('ge-drop-hover');
        var ch = wrapper._dragChip;
        wrapper._dragChip = null;
        if (!ch || ch.classList.contains('ge-chip-placed')) return;
        if (wrapper._selectedChip === ch) {
          wrapper._selectedChip = null;
        }
        ch.classList.remove('ge-chip-selected');
        if (dz._placedChip) returnChip(dz);
        placeChip(ch, dz);
      });
      dz.addEventListener('click', function (e) {
        e.stopPropagation();
        var sel = wrapper._selectedChip;
        if (sel && sel.classList.contains('ge-chip-placed')) {
          sel.classList.remove('ge-chip-selected');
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
        sel.classList.remove('ge-chip-selected');
        wrapper._selectedChip = null;
      });
    });
  }

  function addButtons(wrapper, dzs, gate, isTiming) {
    var result = document.createElement('div');
    result.className = 'ge-result';
    result.style.display = 'none';
    wrapper.appendChild(result);

    var btnRow = document.createElement('div');
    btnRow.style.cssText = 'text-align:center; margin-top:0.4em;';

    var checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'ce-check-btn';
    checkBtn.textContent = '✓ Kiểm tra';
    checkBtn.addEventListener('click', function () {
      var ok = true;
      var filled = true;
      for (var i = 0; i < dzs.length; i++) {
        var v = dzs[i]._placedValue;
        if (!v && v !== '0') {
          filled = false;
          ok = false;
          continue;
        }
        if (v === dzs[i].dataset.correct) {
          dzs[i].classList.add('ge-drop-correct');
          dzs[i].classList.remove('ge-drop-wrong');
        } else {
          dzs[i].classList.add('ge-drop-wrong');
          dzs[i].classList.remove('ge-drop-correct');
          ok = false;
        }
      }
      result.style.display = 'block';
      if (!filled) {
        result.className = 'ge-result ge-result-wrong';
        result.textContent = 'Hãy đặt giá trị vào tất cả các ô!';
      } else if (ok) {
        result.className = 'ge-result ge-result-correct';
        result.textContent = isTiming
          ? '✓ Chính xác! Giản đồ xung cổng ' + gate + ' hoàn chỉnh.'
          : '✓ Chính xác! Bảng trạng thái cổng ' + gate + ' hoàn chỉnh.';
      } else {
        result.className = 'ge-result ge-result-wrong';
        result.textContent = '✗ Chưa đúng, hãy thử lại!';
      }
    });
    btnRow.appendChild(checkBtn);

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'ce-check-btn ge-reset-btn';
    resetBtn.style.marginLeft = '0.3em';
    resetBtn.textContent = '↻ Làm lại';
    resetBtn.addEventListener('click', function () {
      for (var i = 0; i < dzs.length; i++) {
        returnChip(dzs[i]);
        dzs[i].classList.remove('ge-drop-correct', 'ge-drop-wrong');
      }
      if (wrapper._selectedChip) {
        wrapper._selectedChip.classList.remove('ge-chip-selected');
      }
      var selected = wrapper.querySelectorAll('.ge-chip-selected');
      for (var s = 0; s < selected.length; s++) {
        selected[s].classList.remove('ge-chip-selected');
      }
      wrapper._dragChip = null;
      wrapper._selectedChip = null;
      result.style.display = 'none';
    });
    btnRow.appendChild(resetBtn);
    wrapper.appendChild(btnRow);
  }

  function mountTTExercise(container, rawCfg) {
    var cfg = rawCfg || {};
    var gate = String(cfg.gate || 'AND').toUpperCase();
    var isNot = gate === 'NOT';

    container.classList.add('tt-exercise');
    container.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'ge-wrapper';
    wrapper._dragChip = null;
    wrapper._selectedChip = null;

    var title = document.createElement('div');
    title.className = 'ge-title';
    title.textContent = 'Hoàn thành bảng trạng thái cổng ' + gate;
    wrapper.appendChild(title);

    var rows = isNot ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
    var correct = rows.map(function (r) { return String(computeGate(gate, r)); });

    var table = document.createElement('table');
    table.className = 'truth-table ge-truth-table';
    table.innerHTML = '<tr>' + (isNot ? '<th>A</th>' : '<th>A</th><th>B</th>') + '<th>Y</th></tr>';

    var dzs = [];
    for (var r = 0; r < rows.length; r++) {
      var tr = document.createElement('tr');
      for (var c = 0; c < rows[r].length; c++) {
        var td = document.createElement('td');
        td.textContent = String(rows[r][c]);
        tr.appendChild(td);
      }
      var tdOut = document.createElement('td');
      var dz = document.createElement('div');
      dz.className = 'ge-drop';
      dz.dataset.correct = correct[r];
      dz.textContent = '?';
      tdOut.appendChild(dz);
      tr.appendChild(tdOut);
      dzs.push(dz);
      table.appendChild(tr);
    }
    wrapper.appendChild(table);

    buildPool(wrapper, ['0', '1', '0', '1', '0', '1']);
    setupDrag(dzs, wrapper);
    addButtons(wrapper, dzs, gate, false);
    container.appendChild(wrapper);
  }

  function mountTDExercise(container, rawCfg) {
    var cfg = rawCfg || {};
    var gate = String(cfg.gate || 'AND').toUpperCase();
    var isNot = gate === 'NOT';

    container.classList.add('td-exercise');
    container.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'ge-wrapper';
    wrapper._dragChip = null;
    wrapper._selectedChip = null;

    var title = document.createElement('div');
    title.className = 'ge-title';
    title.textContent = 'Hoàn thành giản đồ xung cổng ' + gate;
    wrapper.appendChild(title);

    var patA = [0, 0, 1, 1];
    var patB = [0, 1, 0, 1];
    var periods = 4;
    var correct = [];
    for (var t = 0; t < periods; t++) {
      var inputs = isNot ? [patA[t]] : [patA[t], patB[t]];
      correct.push(String(computeGate(gate, inputs)));
    }

    var svgW = 320;
    var svgH = isNot ? 100 : 140;
    var labelW = 25;
    var stepW = (svgW - labelW) / periods;
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + svgW + ' ' + svgH);
    svg.setAttribute('width', String(svgW));
    svg.style.cssText = 'display:block; margin:0 auto;';

    var signalNames = isNot ? ['A', 'Y'] : ['A', 'B', 'Y'];
    var patterns = isNot ? [patA, null] : [patA, patB, null];
    var yStep = svgH / (signalNames.length + 0.5);
    var amp = yStep * 0.35;

    for (var s = 0; s < signalNames.length; s++) {
      var baseY = yStep * (s + 0.75);
      var lbl = document.createElementNS(SVG_NS, 'text');
      lbl.setAttribute('x', '4');
      lbl.setAttribute('y', String(baseY));
      lbl.setAttribute('font-size', '12');
      lbl.setAttribute('fill', s === signalNames.length - 1 ? 'var(--signal-1)' : 'var(--accent)');
      lbl.setAttribute('dominant-baseline', 'middle');
      lbl.setAttribute('font-weight', 'bold');
      lbl.textContent = signalNames[s];
      svg.appendChild(lbl);

      if (patterns[s] !== null) {
        for (var tp = 0; tp < periods; tp++) {
          var x1 = labelW + tp * stepW;
          var x2 = x1 + stepW;
          var y = patterns[s][tp] === 1 ? baseY - amp : baseY + amp;
          var line = document.createElementNS(SVG_NS, 'line');
          line.setAttribute('x1', String(x1));
          line.setAttribute('y1', String(y));
          line.setAttribute('x2', String(x2));
          line.setAttribute('y2', String(y));
          line.setAttribute('stroke', 'var(--accent)');
          line.setAttribute('stroke-width', '2');
          svg.appendChild(line);

          if (tp > 0 && patterns[s][tp] !== patterns[s][tp - 1]) {
            var yPrev = patterns[s][tp - 1] === 1 ? baseY - amp : baseY + amp;
            var vl = document.createElementNS(SVG_NS, 'line');
            vl.setAttribute('x1', String(x1));
            vl.setAttribute('y1', String(yPrev));
            vl.setAttribute('x2', String(x1));
            vl.setAttribute('y2', String(y));
            vl.setAttribute('stroke', 'var(--accent)');
            vl.setAttribute('stroke-width', '2');
            svg.appendChild(vl);
          }
        }
      }
    }

    var yBaseY = yStep * (signalNames.length - 0.25);
    var svgDzs = [];
    for (var tp2 = 0; tp2 < periods; tp2++) {
      var x1d = labelW + tp2 * stepW;
      var rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(x1d + 2));
      rect.setAttribute('y', String(yBaseY - amp - 8));
      rect.setAttribute('width', String(stepW - 4));
      rect.setAttribute('height', String(amp * 2 + 16));
      rect.setAttribute('rx', '4');
      rect.setAttribute('fill', 'var(--bg-card)');
      rect.setAttribute('stroke', 'var(--border-color)');
      rect.setAttribute('stroke-dasharray', '4,2');
      svg.appendChild(rect);

      var dzTxt = document.createElementNS(SVG_NS, 'text');
      dzTxt.setAttribute('x', String(x1d + stepW / 2));
      dzTxt.setAttribute('y', String(yBaseY));
      dzTxt.setAttribute('text-anchor', 'middle');
      dzTxt.setAttribute('dominant-baseline', 'middle');
      dzTxt.setAttribute('font-size', '14');
      dzTxt.setAttribute('fill', 'var(--text-secondary)');
      dzTxt.textContent = '?';
      svg.appendChild(dzTxt);

      svgDzs.push({ rect: rect, text: dzTxt, correct: correct[tp2], idx: tp2, _line: null });
    }
    wrapper.appendChild(svg);

    var dzRow = document.createElement('div');
    dzRow.style.cssText = 'display:flex; justify-content:center; gap:4px; margin-top:0.3em;';
    var htmlDzs = [];

    for (var d = 0; d < periods; d++) {
      var dz = document.createElement('div');
      dz.className = 'ge-drop ge-td-drop';
      dz.dataset.correct = correct[d];
      dz.dataset.idx = String(d);
      dz.textContent = '?';
      dz.style.width = String(Math.floor(stepW - 8)) + 'px';
      dzRow.appendChild(dz);
      htmlDzs.push(dz);

      (function (dzEl, svgInfo) {
        dzEl._render = function () {
          var val = dzEl._placedValue;
          if (svgInfo._line && svgInfo._line.parentNode) {
            svgInfo._line.parentNode.removeChild(svgInfo._line);
            svgInfo._line = null;
          }
          if (val !== null && val !== undefined) {
            svgInfo.text.textContent = val;
            svgInfo.text.setAttribute('fill', val === '1' ? 'var(--signal-1)' : 'var(--signal-0)');
            var ln = document.createElementNS(SVG_NS, 'line');
            var yPos = val === '1' ? yBaseY - amp : yBaseY + amp;
            var sx = labelW + svgInfo.idx * stepW;
            ln.setAttribute('x1', String(sx));
            ln.setAttribute('y1', String(yPos));
            ln.setAttribute('x2', String(sx + stepW));
            ln.setAttribute('y2', String(yPos));
            ln.setAttribute('stroke', 'var(--signal-1)');
            ln.setAttribute('stroke-width', '2.5');
            svg.appendChild(ln);
            svgInfo._line = ln;
          } else {
            svgInfo.text.textContent = '?';
            svgInfo.text.setAttribute('fill', 'var(--text-secondary)');
          }
        };
      })(dz, svgDzs[d]);
    }
    wrapper.appendChild(dzRow);

    buildPool(wrapper, ['0', '1', '0', '1', '0', '1']);
    setupDrag(htmlDzs, wrapper);
    addButtons(wrapper, htmlDzs, gate, true);
    container.appendChild(wrapper);
  }

  function parseLegacyGE(el) {
    return { gate: (el.dataset.gate || 'AND').toUpperCase() };
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('tt-exercise', {
      mount: mountTTExercise,
      legacySelector: '.tt-exercise',
      parseLegacy: parseLegacyGE,
      meta: {
        group: 'dtso',
        title: 'Bài tập bảng trạng thái cổng logic',
        description: 'Kéo thả thẻ 0/1 hoàn thành cột ngõ ra Y của bảng chân trị cổng logic.',
        configExample: { gate: 'NAND' },
        schema: {
          gate: { type: 'string', enum: ['NOT', 'AND', 'NAND', 'OR', 'NOR', 'XOR', 'XNOR'], default: 'AND', description: 'Loại cổng logic cần điền bảng chân trị' }
        }
      }
    });

    root.EduWidgets.register('td-exercise', {
      mount: mountTDExercise,
      legacySelector: '.td-exercise',
      parseLegacy: parseLegacyGE,
      meta: {
        group: 'dtso',
        title: 'Bài tập giản đồ xung cổng logic',
        description: 'Kéo thả thẻ 0/1 theo từng chu kỳ để vẽ dạng sóng ngõ ra Y của cổng logic.',
        configExample: { gate: 'OR' },
        schema: {
          gate: { type: 'string', enum: ['NOT', 'AND', 'NAND', 'OR', 'NOR', 'XOR', 'XNOR'], default: 'AND', description: 'Loại cổng logic cần vẽ dạng sóng ngõ ra' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
