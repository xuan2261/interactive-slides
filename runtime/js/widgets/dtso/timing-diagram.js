/**
 * TimingDiagram (v5) - Step-by-step SVG waveform visualization for logic gates.
 * Starts in Reset state (empty waveform), plays slowly step-by-step (default 900ms/step, configurable `speedMs`).
 * Uses `LogicCore.computeGate` and CSS variables only (light & dark theme safe).
 *
 * Canonical usage:
 *   <div data-widget="timing-diagram" data-config='{"gate":"AND","speedMs":900}'></div>
 * Legacy compatible:
 *   <div class="timing-diagram" data-gate="AND" data-speed="900"></div>
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var VALID_GATES = ['NOT', 'AND', 'NAND', 'OR', 'NOR', 'XOR', 'XNOR'];
  var SIGNAL_COLORS = {
    A: 'var(--accent)',
    B: 'var(--accent2)',
    Y: 'var(--signal-1)'
  };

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
      case 'NOT': return inputs[0] ? 0 : 1;
      case 'AND': return (inputs[0] & inputs[1]) ? 1 : 0;
      case 'NAND': return (inputs[0] & inputs[1]) ? 0 : 1;
      case 'OR': return (inputs[0] | inputs[1]) ? 1 : 0;
      case 'NOR': return (inputs[0] | inputs[1]) ? 0 : 1;
      case 'XOR': return (inputs[0] ^ inputs[1]) ? 1 : 0;
      case 'XNOR': return (inputs[0] ^ inputs[1]) ? 0 : 1;
      default: return 0;
    }
  }

  function parseLegacyTiming(el) {
    return {
      gate: (el.dataset.gate || 'AND').toUpperCase(),
      speedMs: parseInt(el.dataset.speed || el.dataset.speedMs, 10) || undefined
    };
  }

  function mountTimingDiagram(container, rawCfg) {
    var cfg = rawCfg || {};
    var gate = String(cfg.gate || 'AND').toUpperCase();
    if (VALID_GATES.indexOf(gate) < 0) gate = 'AND';
    var speedMs = Math.max(150, parseInt(cfg.speedMs, 10) || 900);

    var isNot = (gate === 'NOT');
    var aPattern, bPattern, yPattern;
    var normBit = function (v) { return (v === 1 || v === '1' || v === true) ? 1 : 0; };
    if (isNot) {
      aPattern = Array.isArray(cfg.patternA) && cfg.patternA.length > 0
        ? cfg.patternA.map(normBit)
        : [0, 1, 0, 1];
      yPattern = aPattern.map(function (a) { return computeGate(gate, [a]); });
    } else {
      aPattern = Array.isArray(cfg.patternA) && cfg.patternA.length > 0
        ? cfg.patternA.map(normBit)
        : [0, 0, 1, 1, 0, 0, 1, 1];
      bPattern = Array.isArray(cfg.patternB) && cfg.patternB.length === aPattern.length
        ? cfg.patternB.map(normBit)
        : aPattern.map(function (_, i) { return i % 2; });
      yPattern = aPattern.map(function (a, i) { return computeGate(gate, [a, bPattern[i]]); });
    }

    var periods = aPattern.length;
    var stepW = 40;
    var sigH = 24;
    var gap = 8;
    var labelW = 28;
    var rightPad = 24;
    var padTop = 6;
    var padBot = 14;

    var signals = isNot ? ['A', 'Y'] : ['A', 'B', 'Y'];
    var totalH = padTop + signals.length * sigH + (signals.length - 1) * gap + padBot;
    var totalW = labelW + periods * stepW + rightPad;

    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + totalW + ' ' + totalH);
    svg.setAttribute('width', String(Math.min(totalW, 400)));
    svg.setAttribute('class', 'td-svg');
    svg.style.display = 'block';
    svg.style.margin = '0.3em auto';

    var allPatterns = isNot
      ? { A: aPattern, Y: yPattern }
      : { A: aPattern, B: bPattern, Y: yPattern };

    // Time axis vertical grid ticks (draw behind waveforms)
    for (var t = 0; t <= periods; t++) {
      var tx = labelW + t * stepW;
      var tick = document.createElementNS(SVG_NS, 'line');
      tick.setAttribute('x1', String(tx));
      tick.setAttribute('x2', String(tx));
      tick.setAttribute('y1', String(padTop));
      tick.setAttribute('y2', String(totalH - padBot));
      tick.setAttribute('stroke', 'var(--border-color)');
      tick.setAttribute('stroke-width', '0.8');
      tick.setAttribute('stroke-dasharray', '2,2');
      svg.appendChild(tick);
    }

    var segments = [];
    for (var s = 0; s < signals.length; s++) {
      var name = signals[s];
      var pattern = allPatterns[name];
      var color = SIGNAL_COLORS[name] || 'var(--text-primary)';
      var baseY = padTop + s * (sigH + gap);

      // Signal label
      var label = document.createElementNS(SVG_NS, 'text');
      label.setAttribute('x', String(labelW - 5));
      label.setAttribute('y', String(baseY + sigH / 2));
      label.setAttribute('text-anchor', 'end');
      label.setAttribute('dominant-baseline', 'middle');
      label.setAttribute('fill', color);
      label.setAttribute('font-size', '12');
      label.setAttribute('font-weight', 'bold');
      label.setAttribute('font-family', 'monospace');
      label.textContent = name;
      svg.appendChild(label);

      // Baseline (dashed)
      var baseline = document.createElementNS(SVG_NS, 'line');
      baseline.setAttribute('x1', String(labelW));
      baseline.setAttribute('x2', String(labelW + periods * stepW));
      baseline.setAttribute('y1', String(baseY + sigH - 2));
      baseline.setAttribute('y2', String(baseY + sigH - 2));
      baseline.setAttribute('stroke', color);
      baseline.setAttribute('stroke-width', '0.6');
      baseline.setAttribute('stroke-dasharray', '3,3');
      baseline.setAttribute('opacity', '0.3');
      svg.appendChild(baseline);

      var sigSegs = [];
      for (var i = 0; i < pattern.length; i++) {
        var high = baseY + 2;
        var low = baseY + sigH - 2;
        var yVal = pattern[i] ? high : low;
        var xStart = labelW + i * stepW;
        var xEnd = xStart + stepW;

        var d;
        if (i === 0) {
          d = 'M ' + xStart + ' ' + yVal + ' L ' + xEnd + ' ' + yVal;
        } else {
          var prevVal = pattern[i - 1] ? high : low;
          d = 'M ' + xStart + ' ' + prevVal + ' L ' + xStart + ' ' + yVal + ' L ' + xEnd + ' ' + yVal;
        }

        var seg = document.createElementNS(SVG_NS, 'path');
        seg.setAttribute('d', d);
        seg.setAttribute('stroke', color);
        seg.setAttribute('stroke-width', '2.2');
        seg.setAttribute('fill', 'none');
        seg.setAttribute('stroke-linecap', 'round');
        seg.setAttribute('stroke-linejoin', 'round');
        seg.style.opacity = '0';
        seg.style.transition = 'opacity 0.25s ease';
        svg.appendChild(seg);
        sigSegs.push(seg);
      }
      segments.push(sigSegs);
    }

    // Sweeping cursor line
    var cursor = document.createElementNS(SVG_NS, 'line');
    cursor.setAttribute('x1', String(labelW));
    cursor.setAttribute('x2', String(labelW));
    cursor.setAttribute('y1', String(padTop));
    cursor.setAttribute('y2', String(totalH - padBot));
    cursor.setAttribute('stroke', 'var(--accent2)');
    cursor.setAttribute('stroke-width', '1.8');
    cursor.setAttribute('opacity', '0');
    cursor.style.transition = 'x1 0.3s ease, x2 0.3s ease, opacity 0.25s ease';
    svg.appendChild(cursor);

    // Current value readouts on the right
    var valLabels = [];
    for (var s2 = 0; s2 < signals.length; s2++) {
      var vlBaseY = padTop + s2 * (sigH + gap);
      var vl = document.createElementNS(SVG_NS, 'text');
      vl.setAttribute('x', String(totalW - 6));
      vl.setAttribute('y', String(vlBaseY + sigH / 2));
      vl.setAttribute('text-anchor', 'end');
      vl.setAttribute('dominant-baseline', 'middle');
      vl.setAttribute('fill', SIGNAL_COLORS[signals[s2]] || 'var(--text-primary)');
      vl.setAttribute('font-size', '11');
      vl.setAttribute('font-weight', 'bold');
      vl.setAttribute('font-family', 'monospace');
      vl.setAttribute('opacity', '0');
      vl.textContent = '';
      svg.appendChild(vl);
      valLabels.push(vl);
    }

    // Step indicator label
    var stepLabel = document.createElementNS(SVG_NS, 'text');
    stepLabel.setAttribute('x', String(labelW + (periods * stepW) / 2));
    stepLabel.setAttribute('y', String(totalH - 3));
    stepLabel.setAttribute('text-anchor', 'middle');
    stepLabel.setAttribute('fill', 'var(--text-secondary)');
    stepLabel.setAttribute('font-size', '10');
    stepLabel.setAttribute('font-family', 'monospace');
    stepLabel.setAttribute('opacity', '0');
    svg.appendChild(stepLabel);

    container.classList.add('timing-diagram');
    container.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'td-wrapper';

    var title = document.createElement('div');
    title.className = 'td-title';
    title.textContent = 'Giản đồ xung ' + gate;
    wrapper.appendChild(title);
    wrapper.appendChild(svg);

    var controls = document.createElement('div');
    controls.style.cssText = 'display:flex; gap:0.3em; justify-content:center; margin-top:0.3em;';

    var state = { step: -1, timer: null, playing: false, periods: periods, speedMs: speedMs };

    var playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'td-play-btn';
    playBtn.textContent = '▶ Phát';

    var stepBtn = document.createElement('button');
    stepBtn.type = 'button';
    stepBtn.className = 'td-play-btn';
    stepBtn.textContent = '▶| Bước';

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'td-play-btn';
    resetBtn.textContent = '↻ Đặt lại';

    function stopTimer() {
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
      state.playing = false;
      playBtn.textContent = '▶ Phát';
    }

    function resetDiagram() {
      stopTimer();
      state.step = -1;
      for (var si = 0; si < segments.length; si++) {
        for (var ti = 0; ti < segments[si].length; ti++) {
          segments[si][ti].style.opacity = '0';
        }
        valLabels[si].setAttribute('opacity', '0');
      }
      cursor.setAttribute('opacity', '0');
      stepLabel.setAttribute('opacity', '0');
    }

    function stepForward() {
      state.step++;
      if (state.step >= state.periods) {
        cursor.setAttribute('opacity', '0');
        stepLabel.setAttribute('opacity', '0');
        stopTimer();
        return false;
      }

      var tIdx = state.step;
      for (var si = 0; si < segments.length; si++) {
        if (segments[si] && segments[si][tIdx]) {
          segments[si][tIdx].style.opacity = '1';
        }
        var sigName = signals[si];
        if (valLabels[si] && allPatterns[sigName] && allPatterns[sigName][tIdx] !== undefined) {
          valLabels[si].textContent = String(allPatterns[sigName][tIdx]);
          valLabels[si].setAttribute('opacity', '1');
        }
      }

      var cursorX = labelW + (tIdx + 1) * stepW;
      cursor.setAttribute('x1', String(cursorX));
      cursor.setAttribute('x2', String(cursorX));
      cursor.setAttribute('opacity', '0.85');

      stepLabel.textContent = 't = ' + (tIdx + 1) + ' / ' + state.periods;
      stepLabel.setAttribute('opacity', '0.9');
      return true;
    }

    playBtn.addEventListener('click', function () {
      if (state.playing) {
        stopTimer();
        return;
      }
      if (state.step >= state.periods - 1) {
        resetDiagram();
      }
      state.playing = true;
      playBtn.textContent = '⏸ Dừng';
      // Advance immediately on first click, then continue at configured interval
      if (!stepForward()) return;
      state.timer = setInterval(function () {
        if (!container.isConnected) {
          stopTimer();
          return;
        }
        if (!stepForward()) {
          stopTimer();
        }
      }, state.speedMs);
    });

    stepBtn.addEventListener('click', function () {
      if (state.playing) stopTimer();
      if (state.step >= state.periods - 1) {
        resetDiagram();
      }
      stepForward();
    });

    resetBtn.addEventListener('click', resetDiagram);

    if (!container._tdSlideListenerBound && typeof root.Reveal !== 'undefined' && typeof root.Reveal.on === 'function') {
      container._tdSlideListenerBound = true;
      root.Reveal.on('slidechanged', function () {
        if (!container.isConnected || (typeof container.closest === 'function' && !container.closest('section.present'))) {
          stopTimer();
        }
      });
    }

    controls.appendChild(playBtn);
    controls.appendChild(stepBtn);
    controls.appendChild(resetBtn);
    wrapper.appendChild(controls);
    container.appendChild(wrapper);

    // Start cleanly in Reset state (empty waveform)
    resetDiagram();
    state.stepForward = stepForward;
    state.stopTimer = stopTimer;
    state.patterns = allPatterns;
    container._timingState = state;
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('timing-diagram', {
      mount: mountTimingDiagram,
      legacySelector: '.timing-diagram',
      parseLegacy: parseLegacyTiming,
      meta: {
        group: 'dtso',
        title: 'Giản đồ xung cổng logic',
        description: 'Hiển thị giản đồ thời gian chạy từng bước (mặc định 900ms/bước), bắt đầu ở trạng thái Đặt lại.',
        configExample: { gate: 'AND', speedMs: 900 },
        schema: {
          gate: { type: 'string', enum: ['NOT', 'AND', 'NAND', 'OR', 'NOR', 'XOR', 'XNOR'], default: 'AND', description: 'Loại cổng logic' },
          speedMs: { type: 'number', minimum: 150, default: 900, description: 'Thời gian mỗi bước (ms)' },
          patternA: { type: 'array', items: '0|1', description: 'Chuỗi bit ngõ vào A' },
          patternB: { type: 'array', items: '0|1', description: 'Chuỗi bit ngõ vào B (bỏ qua với cổng NOT)' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
