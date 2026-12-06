/**
 * ParametricPlot (v6.0) - Interactive mathematical & scientific SVG curve plotter.
 * Depends on EduMathExpr (safe AST parser/evaluator, zero eval/Function).
 * Supports multi-curve sampling (120 pts/curve, NaN/asymptote path breaks), interactive sliders,
 * markers with dashed axis projections, live readout chips, legend, Reset, KaTeX, and theme CSS tokens.
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var SAMPLES = 120;
  var VIEW_W = 600;
  var VIEW_H = 280;
  var PAD_L = 54;
  var PAD_R = 18;
  var PAD_T = 18;
  var PAD_B = 38;
  var PLOT_W = VIEW_W - PAD_L - PAD_R;
  var PLOT_H = VIEW_H - PAD_T - PAD_B;
  var clipSeq = 0;

  function t(key, vars, fallback) {
    if (root.EduWidgets && typeof root.EduWidgets.t === 'function') {
      var res = root.EduWidgets.t(key, vars);
      if (res !== key) return res;
    }
    return fallback != null ? fallback : key;
  }

  function sanitize(html) {
    if (root.EduWidgets && typeof root.EduWidgets.sanitizeRichHTML === 'function') {
      return root.EduWidgets.sanitizeRichHTML(html);
    }
    return String(html == null ? '' : html)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderMath(el) {
    if (typeof root.renderMathInElement === 'function') {
      try {
        root.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '\\(', right: '\\)', display: false }
          ],
          throwOnError: false
        });
      } catch (e) { /* ignore KaTeX error */ }
    }
  }

  function hasOwn(obj, key) {
    return Boolean(obj && Object.prototype.hasOwnProperty.call(obj, key));
  }

  function showErr(el, msg) {
    if (root.EduWidgets && typeof root.EduWidgets.renderError === 'function') {
      root.EduWidgets.renderError(el, msg);
      return;
    }
    var box = document.createElement('div');
    box.className = 'widget-error';
    box.textContent = msg;
    el.innerHTML = '';
    el.appendChild(box);
  }

  function getMathExpr() {
    if (root.EduMathExpr && typeof root.EduMathExpr.parse === 'function' && typeof root.EduMathExpr.evaluate === 'function') {
      return root.EduMathExpr;
    }
    if (root.EduWidgets && root.EduWidgets.MathExpr && typeof root.EduWidgets.MathExpr.parse === 'function') {
      return root.EduWidgets.MathExpr;
    }
    return null;
  }

  function normalizeColor(c) {
    var key = String(c || 'accent').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (key === 'accent2' || key === 'signal1' || key === 'signal0') return key;
    return 'accent';
  }

  function parseRange(raw, fallback) {
    var src = raw !== undefined ? raw : fallback;
    if (!Array.isArray(src) || src.length !== 2) return null;
    var lo = Number(src[0]);
    var hi = Number(src[1]);
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return null;
    return [lo, hi];
  }

  function computeTicks(min, max, maxTicks) {
    var span = max - min;
    if (!Number.isFinite(span) || span <= 0) return [min, max];
    var target = maxTicks || 6;
    var rawStep = span / target;
    var pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
    var norm = rawStep / pow10;
    var niceNorm;
    if (norm <= 1.2) niceNorm = 1;
    else if (norm <= 2.4) niceNorm = 2;
    else if (norm <= 5.5) niceNorm = 5;
    else niceNorm = 10;
    var step = niceNorm * pow10;

    var startIdx = Math.ceil((min - step * 1e-9) / step);
    var endIdx = Math.floor((max + step * 1e-9) / step);
    var ticks = [];
    for (var i = startIdx; i <= endIdx && ticks.length < 16; i++) {
      var val = i * step;
      if (Math.abs(val) < step * 1e-9) val = 0;
      ticks.push(val);
    }
    return ticks;
  }

  function formatNum(v, decimals) {
    if (!Number.isFinite(v)) return '—';
    var clean = Math.abs(v) < 1e-12 ? 0 : v;
    if (typeof decimals === 'number' && Number.isInteger(decimals) && decimals >= 0 && decimals <= 8) {
      return clean.toFixed(decimals);
    }
    if (clean !== 0 && (Math.abs(clean) >= 1e5 || Math.abs(clean) < 1e-3)) {
      return clean.toExponential(2);
    }
    return String(Number(clean.toFixed(4)));
  }

  function formatTick(v) {
    if (!Number.isFinite(v)) return '';
    var clean = Math.abs(v) < 1e-12 ? 0 : v;
    if (clean !== 0 && (Math.abs(clean) >= 1e4 || Math.abs(clean) < 1e-3)) {
      return clean.toExponential(1);
    }
    return String(Number(clean.toFixed(3)));
  }

  function svgEl(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        node.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    if (text !== undefined) node.textContent = String(text);
    return node;
  }

  function mountParametricPlot(el, rawCfg) {
    var MathExpr = getMathExpr();
    if (!MathExpr) {
      showErr(el, t('plot.missingMathExpr', null, 'Thiếu thư viện EduMathExpr cho parametric-plot.'));
      return;
    }

    var cfg = rawCfg || {};
    var xRange = parseRange(cfg.xRange, [-5, 5]);
    var yRange = parseRange(cfg.yRange, [-5, 5]);
    if (!xRange || !yRange) {
      showErr(el, t('plot.invalidConfig', { error: 'xRange / yRange' }, 'Cấu hình parametric-plot không hợp lệ: xRange / yRange'));
      return;
    }

    var rawCurves = Array.isArray(cfg.curves) ? cfg.curves : [];
    if (rawCurves.length === 0) {
      showErr(el, t('plot.invalidConfig', { error: 'curves' }, 'Cấu hình parametric-plot không hợp lệ: curves'));
      return;
    }

    var parsedCurves = [];
    var parsedMarkers = [];
    var parsedReadouts = [];
    var params = [];
    var paramValues = {};

    try {
      var rawParams = Array.isArray(cfg.params) ? cfg.params : [];
      for (var pi = 0; pi < rawParams.length; pi++) {
        var p = rawParams[pi] || {};
        var pName = String(p.name || '').trim();
        if (!MathExpr.isSafeIdent(pName)) {
          throw new Error('Invalid parameter name: ' + pName);
        }
        var pMin = Number(p.min != null ? p.min : 0);
        var pMax = Number(p.max != null ? p.max : 10);
        var pStep = Number(p.step != null ? p.step : (pMax - pMin) / 100);
        var pDef = Number(p.value != null ? p.value : (pMin + pMax) / 2);
        if (!Number.isFinite(pMin) || !Number.isFinite(pMax) || pMax <= pMin || !Number.isFinite(pStep) || pStep <= 0) {
          throw new Error('Invalid bounds for parameter ' + pName);
        }
        if (!Number.isFinite(pDef)) pDef = pMin;
        pDef = Math.max(pMin, Math.min(pMax, pDef));

        params.push({
          name: pName,
          label: p.label != null ? String(p.label) : pName,
          min: pMin,
          max: pMax,
          step: pStep,
          defaultVal: pDef,
          unit: p.unit != null ? String(p.unit) : ''
        });
        paramValues[pName] = pDef;
      }

      for (var ci = 0; ci < rawCurves.length; ci++) {
        var c = rawCurves[ci] || {};
        if (!c.expr || typeof c.expr !== 'string') {
          throw new Error('Curve #' + (ci + 1) + ' missing expr');
        }
        parsedCurves.push({
          ast: MathExpr.parse(c.expr),
          label: c.label != null ? String(c.label) : '',
          color: normalizeColor(c.color),
          dashed: Boolean(c.dashed)
        });
      }

      var rawMarkers = Array.isArray(cfg.markers) ? cfg.markers : [];
      for (var mi = 0; mi < rawMarkers.length; mi++) {
        var m = rawMarkers[mi] || {};
        if (!m.xExpr || !m.yExpr) {
          throw new Error('Marker #' + (mi + 1) + ' missing xExpr/yExpr');
        }
        parsedMarkers.push({
          xAst: MathExpr.parse(String(m.xExpr)),
          yAst: MathExpr.parse(String(m.yExpr)),
          label: m.label != null ? String(m.label) : '',
          color: normalizeColor(m.color || 'accent2')
        });
      }

      var rawReadouts = Array.isArray(cfg.readout) ? cfg.readout : [];
      for (var ri = 0; ri < rawReadouts.length; ri++) {
        var r = rawReadouts[ri] || {};
        if (!r.expr || typeof r.expr !== 'string') {
          throw new Error('Readout #' + (ri + 1) + ' missing expr');
        }
        parsedReadouts.push({
          label: r.label != null ? String(r.label) : r.expr,
          ast: MathExpr.parse(r.expr),
          unit: r.unit != null ? String(r.unit) : '',
          decimals: r.decimals
        });
      }
    } catch (err) {
      var msg = err && err.message ? err.message : String(err);
      showErr(el, t('plot.invalidConfig', { error: msg }, 'Cấu hình parametric-plot không hợp lệ: ' + msg));
      return;
    }

    var xmin = xRange[0];
    var xmax = xRange[1];
    var ymin = yRange[0];
    var ymax = yRange[1];
    var ySpan = ymax - ymin;

    function mapX(x) {
      return PAD_L + ((x - xmin) / (xmax - xmin)) * PLOT_W;
    }

    function mapY(y) {
      return PAD_T + ((ymax - y) / (ymax - ymin)) * PLOT_H;
    }

    el.classList.add('parametric-plot');
    el.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'pp-wrapper';

    var hasLegend = parsedCurves.some(function (c) { return c.label !== ''; });
    if (cfg.title || hasLegend) {
      var topBar = document.createElement('div');
      topBar.className = 'pp-topbar';
      if (cfg.title) {
        var titleEl = document.createElement('div');
        titleEl.className = 'pp-title';
        titleEl.innerHTML = sanitize(cfg.title);
        topBar.appendChild(titleEl);
      }
      if (hasLegend) {
        var legendEl = document.createElement('div');
        legendEl.className = 'pp-legend';
        for (var li = 0; li < parsedCurves.length; li++) {
          var lc = parsedCurves[li];
          if (!lc.label) continue;
          var item = document.createElement('span');
          item.className = 'pp-legend-item';
          var swatch = document.createElement('span');
          swatch.className = 'pp-legend-swatch pp-color-' + lc.color + (lc.dashed ? ' pp-dashed' : '');
          var lbl = document.createElement('span');
          lbl.innerHTML = sanitize(lc.label);
          item.appendChild(swatch);
          item.appendChild(lbl);
          legendEl.appendChild(item);
        }
        topBar.appendChild(legendEl);
      }
      wrapper.appendChild(topBar);
    }

    var svgWrap = document.createElement('div');
    svgWrap.className = 'pp-svg-wrap';
    var svg = svgEl('svg', {
      viewBox: '0 0 ' + VIEW_W + ' ' + VIEW_H,
      class: 'pp-svg',
      role: 'img',
      'aria-label': cfg.title ? String(cfg.title).replace(/<[^>]*>/g, '') : 'Parametric plot'
    });

    var clipId = 'pp-clip-' + (++clipSeq);
    var defs = svgEl('defs');
    var clipPath = svgEl('clipPath', { id: clipId });
    clipPath.appendChild(svgEl('rect', { x: PAD_L, y: PAD_T, width: PLOT_W, height: PLOT_H }));
    defs.appendChild(clipPath);
    svg.appendChild(defs);

    var gridGroup = svgEl('g', { class: 'pp-grid-layer' });
    var xTicks = computeTicks(xmin, xmax, 6);
    var yTicks = computeTicks(ymin, ymax, 5);

    var yAxisPx = ymin <= 0 && ymax >= 0 ? mapY(0) : (PAD_T + PLOT_H);
    var xAxisPx = xmin <= 0 && xmax >= 0 ? mapX(0) : PAD_L;

    // Frame border
    gridGroup.appendChild(svgEl('rect', {
      x: PAD_L,
      y: PAD_T,
      width: PLOT_W,
      height: PLOT_H,
      class: 'pp-plot-frame'
    }));

    for (var xi = 0; xi < xTicks.length; xi++) {
      var tx = xTicks[xi];
      var px = mapX(tx);
      gridGroup.appendChild(svgEl('line', {
        x1: px.toFixed(2),
        y1: PAD_T,
        x2: px.toFixed(2),
        y2: PAD_T + PLOT_H,
        class: 'pp-grid-line'
      }));
      gridGroup.appendChild(svgEl('text', {
        x: px.toFixed(2),
        y: PAD_T + PLOT_H + 14,
        'text-anchor': 'middle',
        class: 'pp-tick-label'
      }, formatTick(tx)));
    }

    for (var yi = 0; yi < yTicks.length; yi++) {
      var ty = yTicks[yi];
      var py = mapY(ty);
      gridGroup.appendChild(svgEl('line', {
        x1: PAD_L,
        y1: py.toFixed(2),
        x2: PAD_L + PLOT_W,
        y2: py.toFixed(2),
        class: 'pp-grid-line'
      }));
      gridGroup.appendChild(svgEl('text', {
        x: PAD_L - 6,
        y: (py + 4).toFixed(2),
        'text-anchor': 'end',
        class: 'pp-tick-label'
      }, formatTick(ty)));
    }

    // Axes
    gridGroup.appendChild(svgEl('line', {
      x1: PAD_L,
      y1: yAxisPx.toFixed(2),
      x2: PAD_L + PLOT_W,
      y2: yAxisPx.toFixed(2),
      class: 'pp-axis-line'
    }));
    gridGroup.appendChild(svgEl('line', {
      x1: xAxisPx.toFixed(2),
      y1: PAD_T,
      x2: xAxisPx.toFixed(2),
      y2: PAD_T + PLOT_H,
      class: 'pp-axis-line'
    }));

    if (cfg.xLabel) {
      gridGroup.appendChild(svgEl('text', {
        x: PAD_L + PLOT_W / 2,
        y: VIEW_H - 5,
        'text-anchor': 'middle',
        class: 'pp-axis-label'
      }, String(cfg.xLabel)));
    }
    if (cfg.yLabel) {
      var yLblX = 14;
      var yLblY = PAD_T + PLOT_H / 2;
      gridGroup.appendChild(svgEl('text', {
        x: yLblX,
        y: yLblY,
        'text-anchor': 'middle',
        transform: 'rotate(-90 ' + yLblX + ' ' + yLblY + ')',
        class: 'pp-axis-label'
      }, String(cfg.yLabel)));
    }
    svg.appendChild(gridGroup);

    var curvesLayer = svgEl('g', {
      class: 'pp-curves-layer',
      'clip-path': 'url(#' + clipId + ')'
    });
    var curvePaths = [];
    for (var cIdx = 0; cIdx < parsedCurves.length; cIdx++) {
      var curveSpec = parsedCurves[cIdx];
      var cls = 'pp-curve pp-color-' + curveSpec.color + (curveSpec.dashed ? ' pp-dashed' : '');
      var pathNode = svgEl('path', { class: cls, d: '' });
      curvesLayer.appendChild(pathNode);
      curvePaths.push(pathNode);
    }
    svg.appendChild(curvesLayer);

    var markersLayer = svgEl('g', { class: 'pp-markers-layer' });
    svg.appendChild(markersLayer);

    svgWrap.appendChild(svg);
    wrapper.appendChild(svgWrap);

    var sliderControls = [];
    if (params.length > 0) {
      var slidersGrid = document.createElement('div');
      slidersGrid.className = 'pp-sliders';

      for (var sIdx = 0; sIdx < params.length; sIdx++) {
        (function (param) {
          var row = document.createElement('div');
          row.className = 'pp-slider-row';

          var topRow = document.createElement('div');
          topRow.className = 'pp-slider-head';

          var lblEl = document.createElement('label');
          lblEl.className = 'pp-slider-label';
          lblEl.innerHTML = sanitize(param.label);

          var valEl = document.createElement('span');
          valEl.className = 'pp-slider-val';
          valEl.textContent = formatNum(param.defaultVal) + (param.unit ? ' ' + param.unit : '');

          topRow.appendChild(lblEl);
          topRow.appendChild(valEl);

          var rangeInput = document.createElement('input');
          rangeInput.type = 'range';
          rangeInput.className = 'pp-slider-input';
          rangeInput.min = String(param.min);
          rangeInput.max = String(param.max);
          rangeInput.step = String(param.step);
          rangeInput.value = String(param.defaultVal);
          rangeInput.dataset.param = param.name;
          rangeInput.setAttribute('aria-label', param.label.replace(/<[^>]*>/g, ''));

          rangeInput.addEventListener('input', function () {
            var numVal = Number(rangeInput.value);
            if (!Number.isFinite(numVal)) return;
            paramValues[param.name] = numVal;
            valEl.textContent = formatNum(numVal) + (param.unit ? ' ' + param.unit : '');
            updatePlot();
          });

          row.appendChild(topRow);
          row.appendChild(rangeInput);
          slidersGrid.appendChild(row);
          sliderControls.push({ param: param, input: rangeInput, valEl: valEl });
        })(params[sIdx]);
      }

      wrapper.appendChild(slidersGrid);
    }

    var readoutValueEls = [];
    if (parsedReadouts.length > 0 || params.length > 0) {
      var footer = document.createElement('div');
      footer.className = 'pp-footer';

      var readoutsWrap = document.createElement('div');
      readoutsWrap.className = 'pp-readouts';

      for (var rIdx = 0; rIdx < parsedReadouts.length; rIdx++) {
        var rSpec = parsedReadouts[rIdx];
        var chip = document.createElement('div');
        chip.className = 'pp-readout-chip';

        var rLbl = document.createElement('span');
        rLbl.className = 'pp-readout-label';
        rLbl.innerHTML = sanitize(rSpec.label) + ': ';

        var rVal = document.createElement('span');
        rVal.className = 'pp-readout-val';

        chip.appendChild(rLbl);
        chip.appendChild(rVal);
        readoutsWrap.appendChild(chip);
        readoutValueEls.push({ spec: rSpec, valEl: rVal });
      }
      footer.appendChild(readoutsWrap);

      if (params.length > 0) {
        var resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'pp-reset-btn';
        resetBtn.textContent = t('plot.reset', null, '↺ Đặt lại');
        resetBtn.addEventListener('click', function () {
          for (var i = 0; i < sliderControls.length; i++) {
            var sc = sliderControls[i];
            paramValues[sc.param.name] = sc.param.defaultVal;
            sc.input.value = String(sc.param.defaultVal);
            sc.valEl.textContent = formatNum(sc.param.defaultVal) + (sc.param.unit ? ' ' + sc.param.unit : '');
          }
          updatePlot();
        });
        footer.appendChild(resetBtn);
      }

      wrapper.appendChild(footer);
    }

    el.appendChild(wrapper);

    function buildCurvePath(ast) {
      var vars = Object.assign({}, paramValues);
      var setX = !hasOwn(paramValues, 'x');
      var setT = !hasOwn(paramValues, 't');
      var cmds = [];
      var penDown = false;
      var prevY = null;

      for (var i = 0; i < SAMPLES; i++) {
        var x = xmin + (i / (SAMPLES - 1)) * (xmax - xmin);
        if (setX) vars.x = x;
        if (setT) vars.t = x;

        var y = MathExpr.evaluate(ast, vars);
        var inReasonableBounds = Number.isFinite(y) && y >= ymin - 2 * ySpan && y <= ymax + 2 * ySpan;

        if (!inReasonableBounds) {
          penDown = false;
          prevY = null;
          continue;
        }

        if (penDown && prevY !== null && Math.abs(y - prevY) > 1.5 * ySpan) {
          penDown = false;
        }

        var sx = mapX(x);
        var sy = mapY(y);
        if (!penDown) {
          cmds.push('M ' + sx.toFixed(2) + ' ' + sy.toFixed(2));
          penDown = true;
        } else {
          cmds.push('L ' + sx.toFixed(2) + ' ' + sy.toFixed(2));
        }
        prevY = y;
      }

      return cmds.join(' ');
    }

    function updatePlot() {
      // 1. Curves
      for (var i = 0; i < parsedCurves.length; i++) {
        var d = buildCurvePath(parsedCurves[i].ast);
        curvePaths[i].setAttribute('d', d);
      }

      // 2. Markers
      while (markersLayer.firstChild) {
        markersLayer.removeChild(markersLayer.firstChild);
      }
      for (var mIdx = 0; mIdx < parsedMarkers.length; mIdx++) {
        var mk = parsedMarkers[mIdx];
        var mx = MathExpr.evaluate(mk.xAst, paramValues);
        var my = MathExpr.evaluate(mk.yAst, paramValues);
        if (!Number.isFinite(mx) || !Number.isFinite(my)) continue;
        if (mx < xmin - 0.02 * (xmax - xmin) || mx > xmax + 0.02 * (xmax - xmin)) continue;
        if (my < ymin - 0.02 * ySpan || my > ymax + 0.02 * ySpan) continue;

        var px = mapX(mx);
        var py = mapY(my);
        var cCls = 'pp-color-' + mk.color;

        markersLayer.appendChild(svgEl('line', {
          x1: px.toFixed(2),
          y1: py.toFixed(2),
          x2: px.toFixed(2),
          y2: yAxisPx.toFixed(2),
          class: 'pp-proj-line ' + cCls
        }));
        markersLayer.appendChild(svgEl('line', {
          x1: px.toFixed(2),
          y1: py.toFixed(2),
          x2: xAxisPx.toFixed(2),
          y2: py.toFixed(2),
          class: 'pp-proj-line ' + cCls
        }));
        markersLayer.appendChild(svgEl('circle', {
          cx: px.toFixed(2),
          cy: py.toFixed(2),
          r: '4.5',
          class: 'pp-marker-dot ' + cCls
        }));

        if (mk.label) {
          var nearRight = px > PAD_L + PLOT_W - 75;
          var nearTop = py < PAD_T + 20;
          var lblX = nearRight ? px - 8 : px + 8;
          var lblY = nearTop ? py + 15 : py - 8;
          markersLayer.appendChild(svgEl('text', {
            x: lblX.toFixed(2),
            y: lblY.toFixed(2),
            'text-anchor': nearRight ? 'end' : 'start',
            class: 'pp-marker-label ' + cCls
          }, mk.label));
        }
      }

      // 3. Readout chips
      for (var ri = 0; ri < readoutValueEls.length; ri++) {
        var rItem = readoutValueEls[ri];
        var val = MathExpr.evaluate(rItem.spec.ast, paramValues);
        var formatted = formatNum(val, rItem.spec.decimals);
        rItem.valEl.textContent = formatted + (rItem.spec.unit && Number.isFinite(val) ? ' ' + rItem.spec.unit : '');
      }
    }

    updatePlot();
    renderMath(wrapper);
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('parametric-plot', {
      mount: mountParametricPlot,
      meta: {
        group: 'universal',
        title: 'Đồ thị tham số tương tác (Parametric Plot)',
        description: 'Vẽ đồ thị hàm số SVG trực tiếp từ biểu thức toán học với thanh trượt tham số, điểm đánh dấu và bảng đọc giá trị tức thời.',
        schema: {
          title: { type: 'string', description: 'Tiêu đề đồ thị (tuỳ chọn).' },
          xRange: { type: 'array', items: 'number', default: [-5, 5], description: 'Khoảng trục hoành [xmin, xmax].' },
          yRange: { type: 'array', items: 'number', default: [-5, 5], description: 'Khoảng trục tung [ymin, ymax].' },
          xLabel: { type: 'string', description: 'Nhãn trục X.' },
          yLabel: { type: 'string', description: 'Nhãn trục Y.' },
          params: {
            type: 'array',
            items: 'object',
            description: 'Danh sách thanh trượt tham số: [{ name, label?, min, max, step, value, unit? }].'
          },
          curves: {
            type: 'array',
            required: true,
            items: 'object',
            description: 'Danh sách đường cong: [{ expr, label?, color?: "accent"|"accent2"|"signal1"|"signal0", dashed?: boolean }].'
          },
          markers: {
            type: 'array',
            items: 'object',
            description: 'Điểm đánh dấu động: [{ xExpr, yExpr, label?, color? }].'
          },
          readout: {
            type: 'array',
            items: 'object',
            description: 'Thẻ đọc giá trị tức thời: [{ label, expr, unit?, decimals? }].'
          }
        },
        configExample: {
          title: 'Sóng điều hoà y = A·sin(ωx)',
          xRange: [0, 6.28],
          yRange: [-3, 3],
          xLabel: 'x (rad)',
          yLabel: 'y',
          params: [
            { name: 'A', label: 'Biên độ A', min: 0.5, max: 2.5, step: 0.1, value: 1.5 },
            { name: 'w', label: 'Tần số ω', min: 1, max: 4, step: 0.5, value: 2 }
          ],
          curves: [{ expr: 'A*sin(w*x)', label: 'A·sin(ωx)', color: 'accent' }],
          readout: [{ label: 'Đỉnh', expr: 'A', decimals: 2 }]
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
