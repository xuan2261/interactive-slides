/**
 * FFSimulator (v5) - Interactive Flip-Flop simulator (RS-NOR, RS-NAND, D, JK, T).
 * Includes interactive input toggles, +1 CLK pulse, Reset, live state badges,
 * action status readout, and multi-channel SVG timing waveform (CSS variables only).
 *
 * Canonical usage:
 *   <div data-widget="ff-simulator" data-config='{"type":"JK"}'></div>
 * Legacy compatible:
 *   <div class="ff-simulator" data-type="JK"></div>
 *
 * UMD: attaches `FFLogic` to `EduWidgets.FFLogic` and exports via `module.exports`.
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MAX_HISTORY = 10;

  var FF_META = {
    'RS-NOR': {
      title: 'Flip-Flop RS (NOR — tích cực mức cao)',
      eqHtml: 'Q<sub>n+1</sub> = S + <span class="over">R</span>·Q<sub>n</sub> (S·R = 0)',
      inputs: [
        { key: 'S', label: 'S', defaultVal: 0 },
        { key: 'R', label: 'R', defaultVal: 0 }
      ]
    },
    'RS-NAND': {
      title: 'Flip-Flop RS (NAND — tích cực mức thấp)',
      eqHtml: 'Q<sub>n+1</sub> = S + <span class="over">R</span>·Q<sub>n</sub> (với S=<span class="over">S̄</span>, R=<span class="over">R̄</span>; S̄=R̄=0: Cấm)',
      inputs: [
        { key: 'Sn', label: 'S̄', defaultVal: 1 },
        { key: 'Rn', label: 'R̄', defaultVal: 1 }
      ]
    },
    'D': {
      title: 'Flip-Flop D (Data / Delay)',
      eqHtml: 'Q<sub>n+1</sub> = D',
      inputs: [
        { key: 'D', label: 'D', defaultVal: 0 }
      ]
    },
    'JK': {
      title: 'Flip-Flop JK (Đa năng)',
      eqHtml: 'Q<sub>n+1</sub> = J·<span class="over">Q</span><sub>n</sub> + <span class="over">K</span>·Q<sub>n</sub>',
      inputs: [
        { key: 'J', label: 'J', defaultVal: 0 },
        { key: 'K', label: 'K', defaultVal: 0 }
      ]
    },
    'T': {
      title: 'Flip-Flop T (Toggle / Đếm)',
      eqHtml: 'Q<sub>n+1</sub> = T ⊕ Q<sub>n</sub>',
      inputs: [
        { key: 'T', label: 'T', defaultVal: 0 }
      ]
    }
  };

  function toBit(v) {
    return (v === 1 || v === '1' || v === true) ? 1 : 0;
  }

  function normalizeType(type) {
    var t = String(type || 'JK').toUpperCase().trim().replace(/_/g, '-');
    if (t === 'SR-NOR' || t === 'RS' || t === 'SR') return 'RS-NOR';
    if (t === 'SR-NAND') return 'RS-NAND';
    if (FF_META[t]) return t;
    return 'JK';
  }

  /**
   * Pure next-state transition function for all 5 Flip-Flop types.
   * @param {string} type 'RS-NOR' | 'RS-NAND' | 'D' | 'JK' | 'T'
   * @param {number|{Q:number}} state Current state (Q = 0 or 1)
   * @param {object} inputs Input signal map
   * @returns {{Q:number, Qn:number, action:string, code:string, invalid:boolean}}
   */
  function step(type, state, inputs) {
    var kind = normalizeType(type);
    var qRaw = (typeof state === 'object' && state !== null) ? state.Q : state;
    var q = Number(qRaw) ? 1 : 0;
    var inp = inputs || {};

    if (kind === 'RS-NOR') {
      var S = toBit(inp.S);
      var R = toBit(inp.R);
      if (S === 1 && R === 1) {
        return { Q: 0, Qn: 0, action: 'Cấm (S=R=1)', code: 'forbidden', invalid: true };
      }
      if (S === 1 && R === 0) {
        return { Q: 1, Qn: 0, action: 'Đặt (Set → 1)', code: 'set', invalid: false };
      }
      if (S === 0 && R === 1) {
        return { Q: 0, Qn: 1, action: 'Xóa (Reset → 0)', code: 'reset', invalid: false };
      }
      return { Q: q, Qn: 1 - q, action: 'Giữ (Hold)', code: 'hold', invalid: false };
    }

    if (kind === 'RS-NAND') {
      var snRaw = inp.Sn !== undefined ? inp.Sn : (inp.Sbar !== undefined ? inp.Sbar : (inp.S !== undefined ? inp.S : 1));
      var rnRaw = inp.Rn !== undefined ? inp.Rn : (inp.Rbar !== undefined ? inp.Rbar : (inp.R !== undefined ? inp.R : 1));
      var Sn = toBit(snRaw);
      var Rn = toBit(rnRaw);
      if (Sn === 0 && Rn === 0) {
        return { Q: 1, Qn: 1, action: 'Cấm (S̄=R̄=0)', code: 'forbidden', invalid: true };
      }
      if (Sn === 0 && Rn === 1) {
        return { Q: 1, Qn: 0, action: 'Đặt (Set → 1)', code: 'set', invalid: false };
      }
      if (Sn === 1 && Rn === 0) {
        return { Q: 0, Qn: 1, action: 'Xóa (Reset → 0)', code: 'reset', invalid: false };
      }
      return { Q: q, Qn: 1 - q, action: 'Giữ (Hold)', code: 'hold', invalid: false };
    }

    if (kind === 'D') {
      var D = toBit(inp.D);
      if (D === 1) {
        return { Q: 1, Qn: 0, action: 'Đặt theo D = 1', code: 'set', invalid: false };
      }
      return { Q: 0, Qn: 1, action: 'Xóa theo D = 0', code: 'reset', invalid: false };
    }

    if (kind === 'JK') {
      var J = toBit(inp.J);
      var K = toBit(inp.K);
      if (J === 0 && K === 0) {
        return { Q: q, Qn: 1 - q, action: 'Giữ (Hold)', code: 'hold', invalid: false };
      }
      if (J === 0 && K === 1) {
        return { Q: 0, Qn: 1, action: 'Xóa (Reset → 0)', code: 'reset', invalid: false };
      }
      if (J === 1 && K === 0) {
        return { Q: 1, Qn: 0, action: 'Đặt (Set → 1)', code: 'set', invalid: false };
      }
      var nextQ = 1 - q;
      return { Q: nextQ, Qn: 1 - nextQ, action: 'Đảo (Toggle)', code: 'toggle', invalid: false };
    }

    if (kind === 'T') {
      var T = toBit(inp.T);
      if (T === 0) {
        return { Q: q, Qn: 1 - q, action: 'Giữ (Hold)', code: 'hold', invalid: false };
      }
      var toggled = 1 - q;
      return { Q: toggled, Qn: 1 - toggled, action: 'Đảo (Toggle)', code: 'toggle', invalid: false };
    }

    return { Q: q, Qn: 1 - q, action: 'Giữ (Hold)', code: 'hold', invalid: false };
  }

  var FFLogic = {
    META: FF_META,
    normalizeType: normalizeType,
    step: step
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

  function renderWaveform(svg, meta, history, initQ) {
    var channels = [{ key: 'CLK', label: 'CLK', color: 'var(--accent2)' }];
    meta.inputs.forEach(function (inp) {
      channels.push({ key: inp.key, label: inp.label, color: 'var(--accent)' });
    });
    channels.push({ key: 'Q', label: 'Q', color: 'var(--signal-1)' });

    var labelW = 42;
    var slotW = 48;
    var padR = 14;
    var chH = 26;
    var chGap = 10;
    var padTop = 10;
    var padBot = 20;

    var totalSlots = MAX_HISTORY;
    var W = labelW + totalSlots * slotW + padR;
    var H = padTop + channels.length * chH + (channels.length - 1) * chGap + padBot;

    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    // Vertical time grid lines
    for (var g = 0; g <= totalSlots; g++) {
      var gx = labelW + g * slotW;
      svg.appendChild(svgEl('line', {
        x1: gx, y1: padTop, x2: gx, y2: H - padBot,
        stroke: 'var(--border-color)', 'stroke-width': 1,
        'stroke-dasharray': g === 0 ? 'none' : '2,3'
      }));
    }

    // Channel baselines & labels
    channels.forEach(function (ch, idx) {
      var topY = padTop + idx * (chH + chGap) + 3;
      var botY = topY + chH - 6;
      var midY = (topY + botY) / 2;

      var lbl = svgEl('text', {
        x: labelW - 6, y: midY,
        'text-anchor': 'end', 'dominant-baseline': 'middle',
        fill: ch.color, 'font-size': 11, 'font-weight': 'bold', 'font-family': 'monospace'
      });
      lbl.textContent = ch.label;
      svg.appendChild(lbl);

      svg.appendChild(svgEl('line', {
        x1: labelW, y1: botY, x2: labelW + totalSlots * slotW, y2: botY,
        stroke: 'var(--border-color)', 'stroke-width': 0.8, opacity: 0.6
      }));
    });

    if (history.length === 0) {
      // Idle indicator message inside empty waveform
      var hint = svgEl('text', {
        x: labelW + (totalSlots * slotW) / 2,
        y: H - 6,
        'text-anchor': 'middle',
        fill: 'var(--text-secondary)',
        'font-size': 10,
        'font-family': 'monospace'
      });
      hint.textContent = 'Nhấn "+1 CLK" để cấp xung đồng hồ và quan sát giản đồ sóng';
      svg.appendChild(hint);
      return;
    }

    // Draw CLK channel (index 0)
    var clkTop = padTop + 3;
    var clkBot = clkTop + chH - 6;
    var clkPath = 'M ' + labelW + ' ' + clkBot;
    for (var i = 0; i < history.length; i++) {
      var x0 = labelW + i * slotW;
      var xMid = x0 + slotW * 0.45;
      var x1 = x0 + slotW;
      // Rising edge at x0 -> high -> falling at xMid -> low until x1
      clkPath += ' L ' + x0 + ' ' + clkTop + ' L ' + xMid + ' ' + clkTop + ' L ' + xMid + ' ' + clkBot + ' L ' + x1 + ' ' + clkBot;
      // Rising edge triangle marker
      svg.appendChild(svgEl('polygon', {
        points: (x0 - 3) + ',' + (clkTop + 9) + ' ' + (x0 + 3) + ',' + (clkTop + 9) + ' ' + x0 + ',' + (clkTop + 3),
        fill: 'var(--accent2)'
      }));
    }
    svg.appendChild(svgEl('path', {
      d: clkPath, fill: 'none', stroke: 'var(--accent2)',
      'stroke-width': 2, 'stroke-linejoin': 'round'
    }));

    // Draw each input channel (indices 1 .. meta.inputs.length)
    meta.inputs.forEach(function (inp, idx) {
      var chIdx = idx + 1;
      var topY = padTop + chIdx * (chH + chGap) + 3;
      var botY = topY + chH - 6;
      var d = '';
      for (var s = 0; s < history.length; s++) {
        var val = history[s].inputs[inp.key] ? 1 : 0;
        var y = val ? topY : botY;
        var sx0 = labelW + s * slotW;
        var sx1 = sx0 + slotW;
        if (s === 0) {
          d = 'M ' + sx0 + ' ' + y + ' L ' + sx1 + ' ' + y;
        } else {
          var prevVal = history[s - 1].inputs[inp.key] ? 1 : 0;
          var prevY = prevVal ? topY : botY;
          if (prevY !== y) d += ' L ' + sx0 + ' ' + y;
          d += ' L ' + sx1 + ' ' + y;
        }
      }
      svg.appendChild(svgEl('path', {
        d: d, fill: 'none', stroke: 'var(--accent)',
        'stroke-width': 2, 'stroke-linejoin': 'round'
      }));
    });

    // Draw Q output channel (last index)
    var qIdx = channels.length - 1;
    var qTop = padTop + qIdx * (chH + chGap) + 3;
    var qBot = qTop + chH - 6;
    var prevQ = history.length > 0 && history[0].prevQ !== undefined ? history[0].prevQ : initQ;

    for (var qi = 0; qi < history.length; qi++) {
      var rec = history[qi];
      var qx0 = labelW + qi * slotW;
      var qx1 = qx0 + slotW;
      var yPrev = prevQ ? qTop : qBot;
      var yCur = rec.Q ? qTop : qBot;

      if (rec.invalid) {
        // Highlight forbidden slot
        svg.appendChild(svgEl('rect', {
          x: qx0 + 1, y: qTop - 2, width: slotW - 2, height: (qBot - qTop) + 4,
          fill: 'var(--accent2)', opacity: 0.22, rx: 2
        }));
        var warnTxt = svgEl('text', {
          x: qx0 + slotW / 2, y: (qTop + qBot) / 2,
          'text-anchor': 'middle', 'dominant-baseline': 'middle',
          fill: 'var(--accent2)', 'font-size': 10, 'font-weight': 'bold', 'font-family': 'monospace'
        });
        warnTxt.textContent = 'CẤM';
        svg.appendChild(warnTxt);
      } else {
        var segD = (qi === 0 ? ('M ' + qx0 + ' ' + yPrev) : ('M ' + qx0 + ' ' + yPrev));
        if (yPrev !== yCur) segD += ' L ' + qx0 + ' ' + yCur;
        segD += ' L ' + qx1 + ' ' + yCur;
        svg.appendChild(svgEl('path', {
          d: segD, fill: 'none', stroke: 'var(--signal-1)',
          'stroke-width': 2.4, 'stroke-linejoin': 'round'
        }));
      }
      prevQ = rec.Q;

      // Time step label t1, t2, ...
      var tLbl = svgEl('text', {
        x: qx0 + slotW / 2, y: H - 5,
        'text-anchor': 'middle',
        fill: 'var(--text-secondary)', 'font-size': 9, 'font-family': 'monospace'
      });
      tLbl.textContent = 't' + rec.tick;
      svg.appendChild(tLbl);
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

  function mountFFSimulator(container, rawCfg) {
    var cfg = rawCfg || {};
    var type = normalizeType(cfg.type);
    var meta = FF_META[type];
    var initQ = Number(cfg.initialQ) ? 1 : 0;

    container.classList.add('ff-simulator');
    container.innerHTML = '';

    var sim = document.createElement('div');
    sim.className = 'seq-sim';

    // Header
    var header = document.createElement('div');
    header.className = 'seq-sim-header';
    var titleEl = document.createElement('div');
    titleEl.className = 'seq-sim-title';
    titleEl.textContent = cfg.title || meta.title;
    var eqEl = document.createElement('div');
    eqEl.className = 'seq-sim-eq';
    eqEl.innerHTML = meta.eqHtml;
    header.appendChild(titleEl);
    header.appendChild(eqEl);
    sim.appendChild(header);

    // State
    var state = {
      type: type,
      Q: initQ,
      Qn: 1 - initQ,
      invalid: false,
      action: 'Trạng thái ban đầu',
      tick: 0,
      inputs: {},
      history: []
    };
    meta.inputs.forEach(function (inp) {
      state.inputs[inp.key] = inp.defaultVal;
    });

    // Controls
    var controls = document.createElement('div');
    controls.className = 'seq-controls';

    var inputBtns = {};
    meta.inputs.forEach(function (inp) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seq-btn' + (state.inputs[inp.key] ? ' active' : '');
      btn.textContent = inp.label + ' = ' + state.inputs[inp.key];
      btn.addEventListener('click', function () {
        state.inputs[inp.key] = state.inputs[inp.key] ? 0 : 1;
        btn.textContent = inp.label + ' = ' + state.inputs[inp.key];
        btn.classList.toggle('active', state.inputs[inp.key] === 1);
      });
      controls.appendChild(btn);
      inputBtns[inp.key] = { btn: btn, meta: inp };
    });

    var clkBtn = document.createElement('button');
    clkBtn.type = 'button';
    clkBtn.className = 'seq-btn clk-btn';
    clkBtn.textContent = '+1 CLK ↑';

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'seq-btn';
    resetBtn.textContent = '↺ Đặt lại';

    controls.appendChild(clkBtn);
    controls.appendChild(resetBtn);
    sim.appendChild(controls);

    // State badges row
    var stateRow = document.createElement('div');
    stateRow.className = 'seq-state-row';
    var qBadge = makeBadge('Q');
    var qnBadge = makeBadge('Q̄');
    var tickBadge = makeBadge('CLK');
    var statusEl = document.createElement('div');
    statusEl.className = 'seq-status';

    stateRow.appendChild(qBadge.el);
    stateRow.appendChild(qnBadge.el);
    stateRow.appendChild(tickBadge.el);
    stateRow.appendChild(statusEl);
    sim.appendChild(stateRow);

    // Waveform SVG
    var waveSvg = svgEl('svg', { class: 'seq-wave-svg' });
    sim.appendChild(waveSvg);
    container.appendChild(sim);

    function syncView() {
      qBadge.valEl.textContent = state.invalid ? '!' : String(state.Q);
      qnBadge.valEl.textContent = state.invalid ? '!' : String(state.Qn);
      tickBadge.valEl.textContent = String(state.tick);

      qBadge.el.className = 'seq-badge ' + (state.invalid ? 'sig-warn' : (state.Q ? 'sig-1' : 'sig-0'));
      qnBadge.el.className = 'seq-badge ' + (state.invalid ? 'sig-warn' : (state.Qn ? 'sig-1' : 'sig-0'));
      tickBadge.el.className = 'seq-badge';
      statusEl.textContent = state.action;
      statusEl.style.color = state.invalid ? 'var(--accent2)' : 'var(--accent)';

      renderWaveform(waveSvg, meta, state.history, initQ);
    }

    clkBtn.addEventListener('click', function () {
      var prevQ = state.Q;
      var snapInputs = Object.assign({}, state.inputs);
      var res = step(state.type, { Q: prevQ }, snapInputs);
      state.Q = res.Q;
      state.Qn = res.Qn;
      state.invalid = res.invalid;
      state.action = res.action;
      state.tick++;

      state.history.push({
        tick: state.tick,
        prevQ: prevQ,
        Q: res.Q,
        Qn: res.Qn,
        invalid: res.invalid,
        inputs: snapInputs
      });
      if (state.history.length > MAX_HISTORY) {
        state.history.shift();
      }
      syncView();
    });

    resetBtn.addEventListener('click', function () {
      state.Q = initQ;
      state.Qn = 1 - initQ;
      state.invalid = false;
      state.action = 'Đã đặt lại';
      state.tick = 0;
      state.history = [];
      meta.inputs.forEach(function (inp) {
        state.inputs[inp.key] = inp.defaultVal;
        var entry = inputBtns[inp.key];
        entry.btn.textContent = inp.label + ' = ' + inp.defaultVal;
        entry.btn.classList.toggle('active', inp.defaultVal === 1);
      });
      syncView();
    });

    syncView();
    container._ffState = state;
  }

  if (root.EduWidgets) {
    root.EduWidgets.FFLogic = FFLogic;
    if (typeof root.EduWidgets.register === 'function') {
      root.EduWidgets.register('ff-simulator', {
        mount: mountFFSimulator,
        legacySelector: '.ff-simulator',
        parseLegacy: function (el) {
          return {
            type: el.dataset.type || 'JK',
            initialQ: parseInt(el.dataset.initialQ, 10) || 0,
            title: el.dataset.title || undefined
          };
        },
        meta: {
          group: 'dtso',
          title: 'Mô phỏng Flip-Flop (RS-NOR, RS-NAND, D, JK, T)',
          description: 'Mô phỏng tương tác 5 loại Flip-Flop chuẩn với nút cấp xung CLK, trạng thái Q/Q̄ và giản đồ sóng đa kênh.',
          configExample: { type: 'JK' },
          schema: {
            type: { type: 'string', enum: ['RS-NOR', 'RS-NAND', 'D', 'JK', 'T'], default: 'JK', description: 'Loại Flip-Flop' },
            initialQ: { type: 'integer', enum: [0, 1], default: 0, description: 'Trạng thái ban đầu Q (0 hoặc 1)' },
            title: { type: 'string', description: 'Tiêu đề hiển thị tùy chỉnh' }
          }
        }
      });
    }
  } else {
    root.EduWidgets = { FFLogic: FFLogic };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FFLogic;
  }
})(typeof window !== 'undefined' ? window : globalThis);
