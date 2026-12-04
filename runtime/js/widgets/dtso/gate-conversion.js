/**
 * GateConversion (v5) - SVG diagrams demonstrating how to construct NOT, AND, OR
 * from universal gates (NAND or NOR). Uses CSS variables only.
 *
 * Canonical usage:
 *   <div data-widget="gate-conversion" data-config='{"from":"NAND"}'></div>
 * Legacy compatible:
 *   <div class="gate-conversion" data-from="NAND"></div>
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, String(attrs[k]));
      }
    }
    return el;
  }

  function drawNAND(svg, x, y) {
    var g = svgEl('g', { transform: 'translate(' + x + ',' + y + ')' });
    g.appendChild(svgEl('path', {
      d: 'M 0,-20 L 20,-20 A 20,20 0 0,1 20,20 L 0,20 Z',
      class: 'gate-body'
    }));
    g.appendChild(svgEl('circle', { cx: 45, cy: 0, r: 4, class: 'gate-body' }));
    svg.appendChild(g);
    return x + 49;
  }

  function drawNOR(svg, x, y) {
    var g = svgEl('g', { transform: 'translate(' + x + ',' + y + ')' });
    g.appendChild(svgEl('path', {
      d: 'M 0,-20 Q 8,-20 24,0 Q 8,20 0,20 Q 10,0 0,-20 Z',
      class: 'gate-body'
    }));
    g.appendChild(svgEl('circle', { cx: 28, cy: 0, r: 4, class: 'gate-body' }));
    svg.appendChild(g);
    return x + 32;
  }

  function drawWire(svg, x1, y1, x2, y2) {
    svg.appendChild(svgEl('line', {
      x1: x1, y1: y1, x2: x2, y2: y2,
      stroke: 'var(--text-secondary)', 'stroke-width': 2
    }));
  }

  function drawLabel(svg, x, y, text, anchor, color) {
    var t = svgEl('text', {
      x: x, y: y,
      'text-anchor': anchor || 'middle',
      'dominant-baseline': 'middle',
      fill: color || 'var(--text-primary)',
      'font-size': 13, 'font-weight': 'bold', 'font-family': 'monospace'
    });
    t.textContent = text;
    svg.appendChild(t);
  }

  function drawDot(svg, x, y) {
    svg.appendChild(svgEl('circle', { cx: x, cy: y, r: 3, fill: 'var(--accent)' }));
  }

  function makeCard(title, svg) {
    var card = document.createElement('div');
    card.style.cssText = 'background:var(--bg-card); border:1px solid var(--border-color); border-radius:8px; padding:0.5em 0.8em; text-align:center; min-width:180px;';
    var t = document.createElement('div');
    t.style.cssText = 'font-size:0.7em; color:var(--accent); font-weight:bold; margin-bottom:0.3em;';
    t.textContent = title;
    card.appendChild(t);
    card.appendChild(svg);
    return card;
  }

  function notFromUniversal(isNand) {
    var w = isNand ? 200 : 190;
    var svg = svgEl('svg', { viewBox: '0 0 ' + w + ' 70', width: isNand ? 180 : 170, style: 'display:block;margin:0 auto;' });
    drawLabel(svg, 12, 35, 'A', 'end', 'var(--accent)');
    drawWire(svg, 20, 35, 40, 35);
    drawDot(svg, 40, 35);
    drawWire(svg, 40, 35, 40, 20);
    drawWire(svg, 40, 20, 60, 20);
    drawWire(svg, 40, 35, 40, 50);
    drawWire(svg, 40, 50, 60, 50);
    var rx = isNand ? drawNAND(svg, 60, 35) : drawNOR(svg, 60, 35);
    drawWire(svg, rx, 35, rx + 25, 35);
    drawLabel(svg, rx + 32, 35, 'Y', 'start', 'var(--signal-1)');
    return makeCard(isNand ? 'NOT từ NAND' : 'NOT từ NOR', svg);
  }

  function doubleGateConversion(isNand) {
    var w = isNand ? 280 : 260;
    var svg = svgEl('svg', { viewBox: '0 0 ' + w + ' 80', width: isNand ? 250 : 230, style: 'display:block;margin:0 auto;' });
    drawLabel(svg, 12, 25, 'A', 'end', 'var(--accent)');
    drawLabel(svg, 12, 55, 'B', 'end', 'var(--accent)');
    drawWire(svg, 18, 25, 50, 25);
    drawWire(svg, 18, 55, 50, 55);
    var rx1 = isNand ? drawNAND(svg, 50, 40) : drawNOR(svg, 50, 40);
    drawWire(svg, rx1, 40, rx1 + 10, 40);
    drawDot(svg, rx1 + 10, 40);
    drawWire(svg, rx1 + 10, 40, rx1 + 10, 28);
    drawWire(svg, rx1 + 10, 28, rx1 + 20, 28);
    drawWire(svg, rx1 + 10, 40, rx1 + 10, 52);
    drawWire(svg, rx1 + 10, 52, rx1 + 20, 52);
    var rx2 = isNand ? drawNAND(svg, rx1 + 20, 40) : drawNOR(svg, rx1 + 20, 40);
    drawWire(svg, rx2, 40, rx2 + 25, 40);
    drawLabel(svg, rx2 + 32, 40, 'Y', 'start', 'var(--signal-1)');
    return makeCard(isNand ? 'AND từ NAND' : 'OR từ NOR', svg);
  }

  function tripleGateConversion(isNand) {
    var w = isNand ? 320 : 300;
    var svg = svgEl('svg', { viewBox: '0 0 ' + w + ' 100', width: isNand ? 280 : 260, style: 'display:block;margin:0 auto;' });

    drawLabel(svg, 12, 25, 'A', 'end', 'var(--accent)');
    drawWire(svg, 18, 25, 30, 25);
    drawDot(svg, 30, 25);
    drawWire(svg, 30, 25, 30, 15);
    drawWire(svg, 30, 15, 45, 15);
    drawWire(svg, 30, 25, 30, 35);
    drawWire(svg, 30, 35, 45, 35);
    var rx1 = isNand ? drawNAND(svg, 45, 25) : drawNOR(svg, 45, 25);

    drawLabel(svg, 12, 75, 'B', 'end', 'var(--accent)');
    drawWire(svg, 18, 75, 30, 75);
    drawDot(svg, 30, 75);
    drawWire(svg, 30, 75, 30, 65);
    drawWire(svg, 30, 65, 45, 65);
    drawWire(svg, 30, 75, 30, 85);
    drawWire(svg, 30, 85, 45, 85);
    var rx2 = isNand ? drawNAND(svg, 45, 75) : drawNOR(svg, 45, 75);

    var mx = Math.max(rx1, rx2) + 15;
    drawWire(svg, rx1, 25, mx, 25);
    drawWire(svg, mx, 25, mx, 38);
    drawWire(svg, mx, 38, mx + 10, 38);
    drawWire(svg, rx2, 75, mx, 75);
    drawWire(svg, mx, 75, mx, 62);
    drawWire(svg, mx, 62, mx + 10, 62);

    var rx3 = isNand ? drawNAND(svg, mx + 10, 50) : drawNOR(svg, mx + 10, 50);
    drawWire(svg, rx3, 50, rx3 + 25, 50);
    drawLabel(svg, rx3 + 32, 50, 'Y', 'start', 'var(--signal-1)');
    return makeCard(isNand ? 'OR từ NAND' : 'AND từ NOR', svg);
  }

  function mountGateConversion(container, rawCfg) {
    var cfg = rawCfg || {};
    var from = String(cfg.from || 'NAND').toUpperCase();
    var isNand = from !== 'NOR';

    container.classList.add('gate-conversion');
    container.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.style.cssText = 'display:flex; flex-wrap:wrap; gap:0.8em; justify-content:center;';

    wrapper.appendChild(notFromUniversal(isNand));
    wrapper.appendChild(doubleGateConversion(isNand));
    wrapper.appendChild(tripleGateConversion(isNand));

    container.appendChild(wrapper);
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('gate-conversion', {
      mount: mountGateConversion,
      legacySelector: '.gate-conversion',
      parseLegacy: function (el) {
        return { from: (el.dataset.from || 'NAND').toUpperCase() };
      },
      meta: {
        group: 'dtso',
        title: 'Chuyển đổi cổng vạn năng (NAND / NOR)',
        description: 'Minh họa sơ đồ tạo cổng NOT, AND, OR chỉ từ cổng NAND hoặc chỉ từ cổng NOR.',
        configExample: { from: 'NAND' },
        schema: {
          from: { type: 'string', enum: ['NAND', 'NOR'], default: 'NAND', description: 'Cổng vạn năng dùng để xây dựng NOT, AND, OR' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
