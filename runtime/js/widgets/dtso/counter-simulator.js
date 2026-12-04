/**
 * CounterSimulator (v5) - Interactive synchronous/asynchronous binary & modulo counter simulator.
 * Supports configurable bits (2|3|4), modulus, direction ("up"|"down"), start/end bounds,
 * interactive +1 CLK, Auto-run/Pause, Reset, live bit LEDs (Q_{n-1}..Q_0), decimal readout,
 * and multi-channel SVG waveform (CLK + Q_0..Q_{n-1}, CSS variables only).
 *
 * Canonical usage:
 *   <div data-widget="counter-simulator" data-config='{"bits":3,"direction":"up","modulus":8}'></div>
 *   <div data-widget="counter-simulator" data-config='{"bits":3,"direction":"down","start":5,"end":0}'></div>
 * Legacy compatible:
 *   <div class="counter-simulator" data-bits="3" data-direction="up" data-modulus="8"></div>
 *
 * UMD: attaches `CounterLogic` to `EduWidgets.CounterLogic` and exports via `module.exports`.
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MAX_HISTORY = 12;
  var SUBSCRIPTS = ['₀', '₁', '₂', '₃'];

  /**
   * Normalize counter configuration into canonical { bits, direction, lo, hi, modulus, initial }.
   * @param {object} rawCfg
   */
  function normalizeConfig(rawCfg) {
    var cfg = rawCfg || {};
    var hasBits = cfg.bits !== undefined && cfg.bits !== null && cfg.bits !== '';
    var hasStart = cfg.start !== undefined && cfg.start !== null && cfg.start !== '';
    var hasEnd = cfg.end !== undefined && cfg.end !== null && cfg.end !== '';
    var hasMod = cfg.modulus !== undefined && cfg.modulus !== null && cfg.modulus !== '';
    var hasDir = cfg.direction !== undefined && cfg.direction !== null && String(cfg.direction).trim() !== '';

    var bits;
    if (hasBits) {
      bits = parseInt(cfg.bits, 10);
      if (isNaN(bits)) bits = 3;
    } else if (hasMod) {
      var rawMod = parseInt(cfg.modulus, 10);
      if (isNaN(rawMod) || rawMod < 2) rawMod = 2;
      var needed = rawMod;
      if (hasStart) needed = Math.max(needed, (parseInt(cfg.start, 10) || 0) + 1);
      if (hasEnd) needed = Math.max(needed, (parseInt(cfg.end, 10) || 0) + 1);
      bits = Math.max(2, Math.min(4, Math.ceil(Math.log2(needed))));
    } else {
      bits = 3;
    }
    if (bits < 2) bits = 2;
    if (bits > 4) bits = 4;

    var maxPossible = (1 << bits) - 1;
    var direction;
    if (hasDir) {
      direction = String(cfg.direction).toLowerCase().trim() === 'down' ? 'down' : 'up';
    } else if (hasStart && hasEnd && parseInt(cfg.start, 10) > parseInt(cfg.end, 10)) {
      direction = 'down';
    } else {
      direction = 'up';
    }

    var lo = 0;
    var hi = maxPossible;

    if (hasStart && hasEnd) {
      var sVal = Math.max(0, Math.min(maxPossible, parseInt(cfg.start, 10) || 0));
      var eVal = Math.max(0, Math.min(maxPossible, parseInt(cfg.end, 10) || 0));
      lo = Math.min(sVal, eVal);
      hi = Math.max(sVal, eVal);
    } else if (hasMod) {
      var mod = Math.max(2, Math.min(1 << bits, parseInt(cfg.modulus, 10) || (1 << bits)));
      if (direction === 'down') {
        if (hasStart) {
          hi = Math.max(0, Math.min(maxPossible, parseInt(cfg.start, 10) || 0));
          lo = Math.max(0, hi - mod + 1);
        } else {
          lo = hasEnd ? Math.max(0, Math.min(maxPossible, parseInt(cfg.end, 10) || 0)) : 0;
          hi = Math.min(maxPossible, lo + mod - 1);
        }
      } else {
        lo = hasStart ? Math.max(0, Math.min(maxPossible, parseInt(cfg.start, 10) || 0)) : 0;
        hi = Math.min(maxPossible, lo + mod - 1);
      }
    } else {
      lo = 0;
      hi = maxPossible;
    }

    var modulus = hi - lo + 1;
    var initial;
    if (cfg.initial !== undefined && cfg.initial !== null && cfg.initial !== '') {
      var initParsed = parseInt(cfg.initial, 10);
      initial = isNaN(initParsed) ? (direction === 'down' ? hi : lo) : Math.max(lo, Math.min(hi, initParsed));
    } else {
      initial = direction === 'down' ? hi : lo;
    }

    return {
      bits: bits,
      direction: direction,
      lo: lo,
      hi: hi,
      modulus: modulus,
      initial: initial
    };
  }

  /**
   * Pure counter step function: returns next counter integer value after 1 CLK pulse.
   * @param {object} cfg Counter config
   * @param {number} currentVal Current decimal value
   * @returns {number} Next decimal value
   */
  function step(cfg, currentVal) {
    var norm = normalizeConfig(cfg);
    var cur = parseInt(currentVal, 10);
    if (isNaN(cur)) cur = norm.initial;

    if (norm.direction === 'down') {
      if (cur <= norm.lo || cur > norm.hi) return norm.hi;
      return cur - 1;
    }
    if (cur < norm.lo || cur >= norm.hi) return norm.lo;
    return cur + 1;
  }

  /** Return array of bits [Q0, Q1, ..., Q_{bits-1}] (LSB first) */
  function toBits(val, bits) {
    var v = Math.max(0, parseInt(val, 10) || 0);
    var out = [];
    for (var i = 0; i < bits; i++) {
      out.push((v >> i) & 1);
    }
    return out;
  }

  /** Return starting value for a counter config */
  function initialValue(cfg) {
    return normalizeConfig(cfg).initial;
  }

  /** Generate sequence of `steps` clock transitions starting from initial value */
  function sequence(cfg, steps) {
    var cur = initialValue(cfg);
    var seq = [cur];
    var n = Math.max(0, parseInt(steps, 10) || 0);
    for (var i = 0; i < n; i++) {
      cur = step(cfg, cur);
      seq.push(cur);
    }
    return seq;
  }

  var CounterLogic = {
    normalizeConfig: normalizeConfig,
    initialValue: initialValue,
    step: step,
    toBits: toBits,
    sequence: sequence
  };

  /* ===== SVG Waveform Renderer (CSS variables ONLY) ===== */

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, String(attrs[k]));
      }
    }
    return el;
  }

  function renderCounterWave(svg, norm, history, initVal) {
    var channels = [{ key: 'CLK', label: 'CLK', color: 'var(--accent2)' }];
    for (var b = 0; b < norm.bits; b++) {
      channels.push({
        key: 'Q' + b,
        bitIndex: b,
        label: 'Q' + (SUBSCRIPTS[b] || b),
        color: b % 2 === 0 ? 'var(--signal-1)' : 'var(--accent)'
      });
    }

    var labelW = 40;
    var slotW = 42;
    var padR = 12;
    var chH = 22;
    var chGap = 8;
    var padTop = 10;
    var padBot = 20;

    var W = labelW + MAX_HISTORY * slotW + padR;
    var H = padTop + channels.length * chH + (channels.length - 1) * chGap + padBot;

    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    // Vertical grid
    for (var g = 0; g <= MAX_HISTORY; g++) {
      var gx = labelW + g * slotW;
      svg.appendChild(svgEl('line', {
        x1: gx, y1: padTop, x2: gx, y2: H - padBot,
        stroke: 'var(--border-color)', 'stroke-width': 1,
        'stroke-dasharray': g === 0 ? 'none' : '2,3'
      }));
    }

    // Channel labels + baselines
    channels.forEach(function (ch, idx) {
      var topY = padTop + idx * (chH + chGap) + 2;
      var botY = topY + chH - 4;
      var midY = (topY + botY) / 2;

      var lbl = svgEl('text', {
        x: labelW - 6, y: midY,
        'text-anchor': 'end', 'dominant-baseline': 'middle',
        fill: ch.color, 'font-size': 11, 'font-weight': 'bold', 'font-family': 'monospace'
      });
      lbl.textContent = ch.label;
      svg.appendChild(lbl);

      svg.appendChild(svgEl('line', {
        x1: labelW, y1: botY, x2: labelW + MAX_HISTORY * slotW, y2: botY,
        stroke: 'var(--border-color)', 'stroke-width': 0.8, opacity: 0.55
      }));
    });

    if (history.length === 0) {
      var hint = svgEl('text', {
        x: labelW + (MAX_HISTORY * slotW) / 2,
        y: H - 5,
        'text-anchor': 'middle',
        fill: 'var(--text-secondary)',
        'font-size': 10,
        'font-family': 'monospace'
      });
      hint.textContent = 'Nhấn "+1 CLK" hoặc "▶ Tự chạy" để quan sát xung đếm';
      svg.appendChild(hint);
      return;
    }

    // CLK waveform
    var clkTop = padTop + 2;
    var clkBot = clkTop + chH - 4;
    var clkPath = 'M ' + labelW + ' ' + clkBot;
    for (var i = 0; i < history.length; i++) {
      var x0 = labelW + i * slotW;
      var xMid = x0 + slotW * 0.45;
      var x1 = x0 + slotW;
      clkPath += ' L ' + x0 + ' ' + clkTop + ' L ' + xMid + ' ' + clkTop + ' L ' + xMid + ' ' + clkBot + ' L ' + x1 + ' ' + clkBot;
    }
    svg.appendChild(svgEl('path', {
      d: clkPath, fill: 'none', stroke: 'var(--accent2)',
      'stroke-width': 2, 'stroke-linejoin': 'round'
    }));

    // Bit channels Q0 .. Q_{bits-1}
    for (var bi = 0; bi < norm.bits; bi++) {
      var chIdx = bi + 1;
      var topY = padTop + chIdx * (chH + chGap) + 2;
      var botY = topY + chH - 4;
      var color = channels[chIdx].color;

      var initBit = ((history[0].prevVal !== undefined ? history[0].prevVal : initVal) >> bi) & 1;
      var d = '';
      var prevBit = initBit;

      for (var s = 0; s < history.length; s++) {
        var curBit = (history[s].val >> bi) & 1;
        var sx0 = labelW + s * slotW;
        var sx1 = sx0 + slotW;
        var yPrev = prevBit ? topY : botY;
        var yCur = curBit ? topY : botY;

        if (s === 0) {
          d = 'M ' + sx0 + ' ' + yPrev;
          if (yPrev !== yCur) d += ' L ' + sx0 + ' ' + yCur;
          d += ' L ' + sx1 + ' ' + yCur;
        } else {
          if (yPrev !== yCur) d += ' L ' + sx0 + ' ' + yCur;
          d += ' L ' + sx1 + ' ' + yCur;
        }
        prevBit = curBit;
      }

      svg.appendChild(svgEl('path', {
        d: d, fill: 'none', stroke: color,
        'stroke-width': 2.2, 'stroke-linejoin': 'round'
      }));
    }

    // Decimal value labels along bottom per clock slot
    for (var t = 0; t < history.length; t++) {
      var tx = labelW + t * slotW + slotW / 2;
      var vLbl = svgEl('text', {
        x: tx, y: H - 5,
        'text-anchor': 'middle',
        fill: 'var(--text-primary)', 'font-size': 10, 'font-weight': 'bold', 'font-family': 'monospace'
      });
      vLbl.textContent = String(history[t].val);
      svg.appendChild(vLbl);
    }
  }

  function makeBadge(labelText) {
    var b = document.createElement('div');
    b.className = 'seq-badge sig-0';
    var v = document.createElement('span');
    v.className = 'v';
    v.textContent = '0';
    var l = document.createElement('span');
    l.className = 'l';
    l.textContent = labelText;
    b.appendChild(v);
    b.appendChild(l);
    return { el: b, valEl: v };
  }

  function mountCounterSimulator(container, rawCfg) {
    var cfg = rawCfg || {};
    var norm = normalizeConfig(cfg);
    var speedMs = Math.max(150, parseInt(cfg.speedMs, 10) || 650);

    container.classList.add('counter-simulator');
    container.innerHTML = '';

    var sim = document.createElement('div');
    sim.className = 'seq-sim';

    // Header
    var header = document.createElement('div');
    header.className = 'seq-sim-header';
    var dirLabel = norm.direction === 'down' ? 'đếm xuống' : 'đếm lên';
    var rangeLabel = norm.direction === 'down'
      ? (norm.hi + ' → ' + norm.lo)
      : (norm.lo + ' → ' + norm.hi);

    var titleEl = document.createElement('div');
    titleEl.className = 'seq-sim-title';
    titleEl.textContent = cfg.title || ('Bộ ' + dirLabel + ' Mod-' + norm.modulus + ' (' + norm.bits + ' bit)');

    var eqEl = document.createElement('div');
    eqEl.className = 'seq-sim-eq';
    eqEl.textContent = 'Chu trình: ' + rangeLabel + ' (Mod-' + norm.modulus + ')';

    header.appendChild(titleEl);
    header.appendChild(eqEl);
    sim.appendChild(header);

    // Controls
    var controls = document.createElement('div');
    controls.className = 'seq-controls';

    var clkBtn = document.createElement('button');
    clkBtn.type = 'button';
    clkBtn.className = 'seq-btn clk-btn';
    clkBtn.textContent = '+1 CLK ↑';

    var autoBtn = document.createElement('button');
    autoBtn.type = 'button';
    autoBtn.className = 'seq-btn';
    autoBtn.textContent = '▶ Tự chạy';

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'seq-btn';
    resetBtn.textContent = '↺ Đặt lại';

    controls.appendChild(clkBtn);
    controls.appendChild(autoBtn);
    controls.appendChild(resetBtn);
    sim.appendChild(controls);

    // Live bit LEDs (MSB -> LSB) + Decimal readout
    var stateRow = document.createElement('div');
    stateRow.className = 'seq-state-row';

    var bitBadges = []; // indexed by bitIndex (0 = LSB, bits-1 = MSB)
    for (var b = norm.bits - 1; b >= 0; b--) {
      var badge = makeBadge('Q' + (SUBSCRIPTS[b] || b));
      bitBadges[b] = badge;
      stateRow.appendChild(badge.el);
    }

    var decBadge = makeBadge('Thập phân');
    decBadge.el.className = 'seq-badge';
    stateRow.appendChild(decBadge.el);

    var tickStatus = document.createElement('div');
    tickStatus.className = 'seq-status';
    stateRow.appendChild(tickStatus);

    sim.appendChild(stateRow);

    // Multi-channel SVG waveform
    var waveSvg = svgEl('svg', { class: 'seq-wave-svg' });
    sim.appendChild(waveSvg);
    container.appendChild(sim);

    var state = {
      config: norm,
      value: norm.initial,
      ticks: 0,
      history: [],
      timer: null
    };

    function syncView() {
      var bitsArr = toBits(state.value, norm.bits);
      for (var i = 0; i < norm.bits; i++) {
        bitBadges[i].valEl.textContent = String(bitsArr[i]);
        bitBadges[i].el.className = 'seq-badge ' + (bitsArr[i] ? 'sig-1' : 'sig-0');
      }
      decBadge.valEl.textContent = String(state.value);
      tickStatus.textContent = 'Xung CLK: ' + state.ticks;
      renderCounterWave(waveSvg, norm, state.history, norm.initial);
    }

    function stopAuto() {
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
      autoBtn.textContent = '▶ Tự chạy';
      autoBtn.classList.remove('active');
    }

    function doTick() {
      var prevVal = state.value;
      state.value = step(norm, prevVal);
      state.ticks++;
      state.history.push({ tick: state.ticks, prevVal: prevVal, val: state.value });
      if (state.history.length > MAX_HISTORY) {
        state.history.shift();
      }
      syncView();
    }

    clkBtn.addEventListener('click', function () {
      doTick();
    });

    autoBtn.addEventListener('click', function () {
      if (state.timer) {
        stopAuto();
        return;
      }
      autoBtn.textContent = '⏸ Dừng';
      autoBtn.classList.add('active');
      doTick();
      state.timer = setInterval(function () {
        if (!container.isConnected) {
          stopAuto();
          return;
        }
        doTick();
      }, speedMs);
    });

    resetBtn.addEventListener('click', function () {
      stopAuto();
      state.value = norm.initial;
      state.ticks = 0;
      state.history = [];
      syncView();
    });

    if (!container._counterSlideListenerBound && typeof root.Reveal !== 'undefined' && typeof root.Reveal.on === 'function') {
      container._counterSlideListenerBound = true;
      root.Reveal.on('slidechanged', function () {
        if (!container.isConnected || (typeof container.closest === 'function' && !container.closest('section.present'))) {
          stopAuto();
        }
      });
    }

    syncView();
    state.stopAuto = stopAuto;
    container._counterState = state;
  }

  function parseLegacyCounter(el) {
    var cfg = {};
    if (el.dataset.bits !== undefined) cfg.bits = parseInt(el.dataset.bits, 10);
    if (el.dataset.modulus !== undefined) cfg.modulus = parseInt(el.dataset.modulus, 10);
    if (el.dataset.direction !== undefined) cfg.direction = el.dataset.direction;
    if (el.dataset.start !== undefined) cfg.start = parseInt(el.dataset.start, 10);
    if (el.dataset.end !== undefined) cfg.end = parseInt(el.dataset.end, 10);
    if (el.dataset.initial !== undefined) cfg.initial = parseInt(el.dataset.initial, 10);
    if (el.dataset.speed !== undefined) cfg.speedMs = parseInt(el.dataset.speed, 10);
    if (el.dataset.title !== undefined) cfg.title = el.dataset.title;
    return cfg;
  }

  if (root.EduWidgets) {
    root.EduWidgets.CounterLogic = CounterLogic;
    if (typeof root.EduWidgets.register === 'function') {
      root.EduWidgets.register('counter-simulator', {
        mount: mountCounterSimulator,
        legacySelector: '.counter-simulator',
        parseLegacy: parseLegacyCounter,
        meta: {
          group: 'dtso',
          title: 'Mô phỏng bộ đếm nhị phân / Mod-N',
          description: 'Mô phỏng bộ đếm lên/xuống 2–4 bit tùy chỉnh modulus hoặc dải đếm, có LED bit Q và giản đồ sóng đa kênh.',
          configExample: { bits: 3, direction: 'up', modulus: 8 },
          schema: {
            bits: { type: 'integer', enum: [2, 3, 4], default: 3, description: 'Số bit của bộ đếm (tự suy ra từ modulus nếu bỏ qua)' },
            modulus: { type: 'integer', minimum: 2, maximum: 16, description: 'Hệ số đếm Mod-N' },
            direction: { type: 'string', enum: ['up', 'down'], default: 'up', description: 'Chiều đếm (tự suy ra down nếu start > end)' },
            start: { type: 'integer', minimum: 0, maximum: 15, description: 'Giá trị bắt đầu chu trình' },
            end: { type: 'integer', minimum: 0, maximum: 15, description: 'Giá trị kết thúc chu trình' },
            initial: { type: 'integer', minimum: 0, maximum: 15, description: 'Giá trị khởi tạo ban đầu' },
            title: { type: 'string', description: 'Tiêu đề hiển thị tùy chỉnh' },
            speedMs: { type: 'number', minimum: 150, default: 650, description: 'Chu kỳ tự chạy (ms)' }
          }
        }
      });
    }
  } else {
    root.EduWidgets = { CounterLogic: CounterLogic };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CounterLogic;
  }
})(typeof window !== 'undefined' ? window : globalThis);
