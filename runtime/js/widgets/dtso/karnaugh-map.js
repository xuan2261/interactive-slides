/**
 * KarnaughMap (v5) - Interactive Karnaugh map widget (2, 3, 4 variables) with exact SOP & POS minimization.
 *
 * Canonical usage:
 *   <div data-widget="kmap" data-config='{"vars":3,"mode":"pos","maxterms":[3,6],"dontCares":[1]}'></div>
 * Legacy compatible:
 *   <div class="karnaugh-map" data-vars="3" data-maxterms="3,6" data-dc="1" data-mode="pos"></div>
 */
(function (root) {
  'use strict';

  var GRAY2 = ['0', '1'];
  var GRAY4 = ['00', '01', '11', '10'];
  var BIN4 = ['00', '01', '10', '11'];
  var GROUP_COLORS = [
    'var(--accent)',
    'var(--accent2)',
    'var(--signal-1)',
    'var(--signal-0)',
    'var(--accent-dim)',
    'var(--text-primary)'
  ];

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

  function getQM() {
    if (root.EduWidgets && root.EduWidgets.QuineMcCluskey) {
      return root.EduWidgets.QuineMcCluskey;
    }
    if (typeof require === 'function') {
      try { return require('./quine-mccluskey.js'); } catch (e) { return null; }
    }
    return null;
  }

  /** Safely parse comma-separated string or array of minterm/maxterm/dc indices */
  function parseIndexList(raw, maxCount) {
    if (raw === undefined || raw === null || raw === '') return [];
    var items = Array.isArray(raw) ? raw : String(raw).split(',');
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var s = String(items[i]).trim();
      if (s === '') continue; // Ignore trailing commas / empty segments
      if (!/^\d+$/.test(s)) {
        console.warn('[KMap] Chỉ số không hợp lệ (bỏ qua):', s);
        continue;
      }
      var n = parseInt(s, 10);
      if (n < 0 || n >= maxCount) {
        console.warn('[KMap] Chỉ số ngoài phạm vi 0..' + (maxCount - 1) + ' (bỏ qua):', n);
        continue;
      }
      out.push(n);
    }
    return out;
  }

  function mintermToCell(minterm, rows, cols, rowLabels, colLabels) {
    var totalBits = Math.round(Math.log2(rows * cols));
    var bits = minterm.toString(2).padStart(totalBits, '0');
    var rowBitLen = Math.round(Math.log2(rows));
    var rowBits = bits.substring(0, rowBitLen);
    var colBits = bits.substring(rowBitLen);
    var r = rowLabels.indexOf(rowBits);
    var c = colLabels.indexOf(colBits);
    if (r < 0 || c < 0) return -1;
    return r * cols + c;
  }

  function cellToMinterm(idx, state) {
    var r = Math.floor(idx / state.cols);
    var c = idx % state.cols;
    return parseInt(state.rowLabels[r] + state.colLabels[c], 2);
  }

  function setCellDisplay(td, val) {
    td.textContent = val === 2 ? 'x' : String(val);
    td.dataset.val = val === 2 ? 'x' : String(val);
  }

  function clearGroups(state) {
    state.cells.forEach(function (td) {
      td.style.boxShadow = '';
      td.style.background = '';
    });
    state.groupOverlay.innerHTML = '';
    state.resultEl.innerHTML = '';
  }

  function drawGroups(state, cover, targetMode) {
    clearGroups(state);
    var QM = getQM();
    if (!QM) return;
    // Track per-cell border layers so overlapping groups remain visible
    var cellShadows = state.cells.map(function () { return []; });
    var cellLastColor = new Array(state.cells.length);

    cover.forEach(function (pi, gIdx) {
      var color = GROUP_COLORS[gIdx % GROUP_COLORS.length];
      for (var i = 0; i < state.values.length; i++) {
        var mt = cellToMinterm(i, state);
        var isTargetOrDc = targetMode === 'pos'
          ? (state.values[i] === 0 || state.values[i] === 2)
          : (state.values[i] === 1 || state.values[i] === 2);
        if (QM.covers(pi, mt) && isTargetOrDc) {
          var depth = cellShadows[i].length;
          var spread = 3 + depth * 3;
          cellShadows[i].push('inset 0 0 0 ' + spread + 'px ' + color);
          cellLastColor[i] = color;
        }
      }
    });

    for (var idx = 0; idx < state.cells.length; idx++) {
      if (cellShadows[idx].length > 0) {
        state.cells[idx].style.boxShadow = cellShadows[idx].join(', ');
        state.cells[idx].style.background = 'color-mix(in srgb, ' + cellLastColor[idx] + ' 16%, transparent)';
      }
    }
  }

  function solveState(state) {
    var QM = getQM();
    if (!QM) {
      state.resultEl.textContent = 'Thiếu module QuineMcCluskey';
      return null;
    }

    var ones = [];
    var zeros = [];
    var dcs = [];
    for (var i = 0; i < state.values.length; i++) {
      var mt = cellToMinterm(i, state);
      if (state.values[i] === 1) ones.push(mt);
      else if (state.values[i] === 0) zeros.push(mt);
      else dcs.push(mt);
    }

    // Handle universal constant edge cases identically in BOTH SOP and POS modes:
    // - All cells 0 (or 0 + dc with 0 ones) -> Y = 0
    // - All cells 1 (or 1 + dc with 0 zeros) -> Y = 1
    if (ones.length === 0 && zeros.length > 0) {
      clearGroups(state);
      state.resultEl.innerHTML = '<strong>Y = </strong>0';
      return { cover: [], html: '0', expr: '0', isConst: true, constVal: 0 };
    }
    if (zeros.length === 0 && ones.length > 0) {
      clearGroups(state);
      state.resultEl.innerHTML = '<strong>Y = </strong>1';
      return { cover: [], html: '1', expr: '1', isConst: true, constVal: 1 };
    }
    if (ones.length === 0 && zeros.length === 0) {
      // All don't-care cells
      clearGroups(state);
      var constStr = state.mode === 'pos' ? '1' : '0';
      state.resultEl.innerHTML = '<strong>Y = </strong>' + constStr;
      return { cover: [], html: constStr, expr: constStr, isConst: true, constVal: Number(constStr) };
    }

    var res;
    if (state.mode === 'pos') {
      res = QM.solvePOS(zeros, dcs, state.vars, state.varNames);
      drawGroups(state, res.cover, 'pos');
      state.resultEl.innerHTML = '<strong>Y = </strong>' + res.html;
    } else {
      res = QM.solveSOP(ones, dcs, state.vars, state.varNames);
      drawGroups(state, res.cover, 'sop');
      state.resultEl.innerHTML = '<strong>Y = </strong>' + res.html;
    }
    return res;
  }

  function parseLegacyKMap(el) {
    var cfg = {
      vars: parseInt(el.dataset.vars, 10) || 4,
      mode: (el.dataset.mode || 'sop').toLowerCase()
    };
    if (el.dataset.minterms !== undefined) cfg.minterms = el.dataset.minterms;
    if (el.dataset.maxterms !== undefined) cfg.maxterms = el.dataset.maxterms;
    if (el.dataset.dc !== undefined) cfg.dontCares = el.dataset.dc;
    if (el.dataset.dontCares !== undefined) cfg.dontCares = el.dataset.dontCares;
    var rawVarNames = el.dataset.varNames !== undefined ? el.dataset.varNames : el.dataset.varsNames;
    if (rawVarNames) cfg.varNames = rawVarNames.split(',').map(function (s) { return s.trim(); });
    if (el.dataset.indexing !== undefined) cfg.indexing = el.dataset.indexing;
    return cfg;
  }

  function mountKMap(container, rawCfg) {
    var cfg = rawCfg || {};
    var vars = parseInt(cfg.vars, 10);
    if (vars !== 2 && vars !== 3 && vars !== 4) vars = 4;
    var mode = String(cfg.mode || 'sop').toLowerCase() === 'pos' ? 'pos' : 'sop';
    var indexing = String(cfg.indexing || 'gray').toLowerCase() === 'binary' ? 'binary' : 'gray';

    var defaultNames = ['A', 'B', 'C', 'D'].slice(0, vars);
    var rawNames = typeof cfg.varNames === 'string'
      ? cfg.varNames.split(',').map(function (s) { return s.trim(); }).filter(Boolean)
      : cfg.varNames;
    var varNames = Array.isArray(rawNames) && rawNames.length >= vars
      ? rawNames.slice(0, vars).map(function (s) { return String(s); })
      : defaultNames;

    var rowBits, colBits;
    if (vars === 2) { rowBits = 1; colBits = 1; }
    else if (vars === 3) { rowBits = 1; colBits = 2; }
    else { rowBits = 2; colBits = 2; }

    var labels4 = indexing === 'binary' ? BIN4 : GRAY4;
    var rowLabels = rowBits === 1 ? GRAY2 : labels4;
    var colLabels = colBits === 1 ? GRAY2 : labels4;
    var rows = rowLabels.length;
    var cols = colLabels.length;
    var totalCells = rows * cols;
    var values = new Array(totalCells).fill(0);

    var hasMinterms = cfg.minterms !== undefined && cfg.minterms !== null && cfg.minterms !== '';
    var hasMaxterms = cfg.maxterms !== undefined && cfg.maxterms !== null && cfg.maxterms !== '';
    var rawDc = cfg.dontCares !== undefined ? cfg.dontCares : cfg.dc;

    if (hasMaxterms) {
      values.fill(1);
      var maxList = parseIndexList(cfg.maxterms, totalCells);
      maxList.forEach(function (m) {
        var idx = mintermToCell(m, rows, cols, rowLabels, colLabels);
        if (idx >= 0 && idx < values.length) values[idx] = 0;
      });
    } else if (hasMinterms) {
      var minList = parseIndexList(cfg.minterms, totalCells);
      minList.forEach(function (m) {
        var idx = mintermToCell(m, rows, cols, rowLabels, colLabels);
        if (idx >= 0 && idx < values.length) values[idx] = 1;
      });
    }

    if (rawDc !== undefined && rawDc !== null && rawDc !== '') {
      var dcList = parseIndexList(rawDc, totalCells);
      dcList.forEach(function (dc) {
        var idx = mintermToCell(dc, rows, cols, rowLabels, colLabels);
        if (idx >= 0 && idx < values.length) values[idx] = 2;
      });
    }

    container.classList.add('karnaugh-map');
    container.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'km-wrapper';

    var tableWrap = document.createElement('div');
    tableWrap.className = 'km-table-wrap';
    var table = document.createElement('table');
    table.className = 'km-grid';

    // Header row
    var headerRow = document.createElement('tr');
    var corner = document.createElement('th');
    corner.className = 'km-corner';
    var rowVarLabel = rowBits === 2 ? (varNames[0] + varNames[1]) : varNames[0];
    var colVarLabel = colBits === 2 ? (varNames[rowBits] + varNames[rowBits + 1]) : varNames[rowBits];
    corner.innerHTML = esc(rowVarLabel) + ' \\ ' + esc(colVarLabel);
    headerRow.appendChild(corner);
    for (var c = 0; c < cols; c++) {
      var th = document.createElement('th');
      th.className = 'km-col-label';
      th.textContent = colLabels[c];
      headerRow.appendChild(th);
    }
    table.appendChild(headerRow);

    // Data rows
    var cells = [];
    for (var r = 0; r < rows; r++) {
      var tr = document.createElement('tr');
      var rh = document.createElement('th');
      rh.className = 'km-row-label';
      rh.textContent = rowLabels[r];
      tr.appendChild(rh);
      for (var c2 = 0; c2 < cols; c2++) {
        var idx = r * cols + c2;
        var td = document.createElement('td');
        td.className = 'km-cell';
        td.dataset.row = String(r);
        td.dataset.col = String(c2);
        td.dataset.idx = String(idx);
        setCellDisplay(td, values[idx]);
        tr.appendChild(td);
        cells.push(td);
      }
      table.appendChild(tr);
    }
    tableWrap.appendChild(table);

    var groupOverlay = document.createElement('div');
    groupOverlay.className = 'km-group-overlay';
    tableWrap.appendChild(groupOverlay);
    wrapper.appendChild(tableWrap);

    var resultEl = document.createElement('div');
    resultEl.className = 'km-result';
    wrapper.appendChild(resultEl);

    var solveBtn = document.createElement('button');
    solveBtn.type = 'button';
    solveBtn.className = 'km-solve-btn';
    solveBtn.textContent = mode === 'pos' ? 'Rút gọn (POS)' : 'Rút gọn';
    wrapper.appendChild(solveBtn);

    container.appendChild(wrapper);

    var state = {
      vars: vars,
      mode: mode,
      indexing: indexing,
      rows: rows,
      cols: cols,
      rowLabels: rowLabels,
      colLabels: colLabels,
      varNames: varNames,
      values: values,
      cells: cells,
      corner: corner,
      table: table,
      groupOverlay: groupOverlay,
      resultEl: resultEl
    };

    // Click cell: cycle 0 -> 1 -> x -> 0
    cells.forEach(function (td, cellIdx) {
      td.addEventListener('click', function () {
        var v = state.values[cellIdx];
        state.values[cellIdx] = v === 0 ? 1 : (v === 1 ? 2 : 0);
        setCellDisplay(td, state.values[cellIdx]);
        clearGroups(state);
      });
    });

    solveBtn.addEventListener('click', function () {
      solveState(state);
    });

    if (hasMinterms || hasMaxterms || cfg.autoSolve) {
      solveState(state);
    }

    container._kmapState = state;
    container._kmapSolve = function () { return solveState(state); };
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('kmap', {
      mount: mountKMap,
      legacySelector: '.karnaugh-map',
      parseLegacy: parseLegacyKMap,
      meta: {
        group: 'dtso',
        title: 'Bìa Karnaugh (K-Map SOP/POS)',
        description: 'Bìa Karnaugh tương tác 2–4 biến, tự động nhóm tối ưu chính xác cả dạng chuẩn tắc tuyển (SOP) và hội (POS).',
        configExample: {
          vars: 3,
          mode: 'pos',
          maxterms: [3, 6],
          dontCares: [1]
        },
        schema: {
          vars: { type: 'integer', enum: [2, 3, 4], default: 4, description: 'Số biến (2, 3 hoặc 4)' },
          mode: { type: 'string', enum: ['sop', 'pos'], default: 'sop', description: 'Chế độ rút gọn SOP (tuyển) hoặc POS (hội)' },
          minterms: { type: 'array|string', description: 'Danh sách chỉ số minterm (giá trị 1)' },
          maxterms: { type: 'array|string', description: 'Danh sách chỉ số maxterm (giá trị 0)' },
          dontCares: { type: 'array|string', description: 'Danh sách chỉ số tùy định don\'t-care (ô x)' },
          varNames: { type: 'array', items: 'string', description: 'Tên các biến hiển thị (mặc định A, B, C, D)' },
          indexing: { type: 'string', enum: ['gray', 'binary'], default: 'gray', description: 'Thứ tự chỉ số hàng/cột: gray (00,01,11,10) hoặc binary (00,01,10,11)' },
          autoSolve: { type: 'boolean', default: false, description: 'Tự động giải ngay cả khi chưa truyền minterms/maxterms' },
          expected: { type: 'string', description: 'Biểu thức Boolean kỳ vọng để công cụ kiểm định đối chiếu' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
