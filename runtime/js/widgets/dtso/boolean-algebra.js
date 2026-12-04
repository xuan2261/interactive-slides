/**
 * BooleanAlgebra (v5) - Interactive Boolean algebra law cards & step-by-step simplification widgets.
 *
 * Canonical usage:
 *   <div data-widget="boolean-demo" data-config='{"law":"all"}'></div>
 *   <div data-widget="boolean-steps" data-config='{"example":1}'></div>
 * Legacy compatible:
 *   <div class="boolean-demo" data-law="all"></div>
 *   <div class="boolean-steps" data-example="1"></div>
 *
 * Fix: Step 6 of example 1 uses exact label "Phần tử cưỡng bức (Null): 1 + X = 1".
 */
(function (root) {
  'use strict';

  function fallbackSanitizeRichHTML(html) {
    var s = String(html == null ? '' : html);
    s = s.replace(/<\s*(script|style|iframe|object|embed|svg|math)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
    s = s.replace(/<\s*(script|style|iframe|object|embed|svg|math|img|link|meta|base)[^>]*\/?>/gi, '');
    return s.replace(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g, function (match, tagName, attrs) {
      var tag = tagName.toLowerCase();
      var allowed = { span: 1, sub: 1, sup: 1, strong: 1, em: 1, b: 1, i: 1, code: 1, br: 1 };
      if (!allowed[tag]) return '';
      if (match.charAt(1) === '/') {
        return tag === 'br' ? '' : '</' + tag + '>';
      }
      if (tag === 'br') return '<br>';
      var clsMatch = attrs && attrs.match(/\bclass\s*=\s*(?:"([a-zA-Z0-9_\-\s]+)"|'([a-zA-Z0-9_\-\s]+)')/i);
      if (clsMatch) {
        var cls = (clsMatch[1] || clsMatch[2] || '').trim();
        if (cls) return '<' + tag + ' class="' + cls + '">';
      }
      return '<' + tag + '>';
    });
  }

  function sanitizeRich(s) {
    if (root.EduWidgets && typeof root.EduWidgets.sanitizeRichHTML === 'function') {
      return root.EduWidgets.sanitizeRichHTML(s);
    }
    return fallbackSanitizeRichHTML(s);
  }

  var LAWS = {
    commutative: [
      { before: 'X₁ · X₂', after: 'X₂ · X₁', name: 'Giao hoán (AND)' },
      { before: 'X₁ + X₂', after: 'X₂ + X₁', name: 'Giao hoán (OR)' }
    ],
    associative: [
      { before: 'X₁ · (X₂ · X₃)', after: '(X₁ · X₂) · X₃', name: 'Kết hợp (AND)' },
      { before: 'X₁ + (X₂ + X₃)', after: '(X₁ + X₂) + X₃', name: 'Kết hợp (OR)' }
    ],
    distributive: [
      { before: 'X₁ · (X₂ + X₃)', after: 'X₁·X₂ + X₁·X₃', name: 'Phân bố (AND/OR)' },
      { before: 'X₁ + X₂·X₃', after: '(X₁+X₂) · (X₁+X₃)', name: 'Phân bố (OR/AND)' }
    ],
    absorption: [
      { before: 'X₁ + X₁·X₂', after: 'X₁', name: 'Hấp thụ (dính) 1' },
      { before: 'X₁ · (X₁ + X₂)', after: 'X₁', name: 'Hấp thụ (dính) 2' }
    ],
    domination: [
      { before: 'X₁ + <span class="over">X₁</span>·X₂', after: 'X₁ + X₂', name: 'Nuốt' },
      { before: 'X₁ · (<span class="over">X₁</span> + X₂)', after: 'X₁ · X₂', name: 'Nuốt (dạng tích)' }
    ],
    simplification: [
      { before: 'X₁·X₂ + X₁·<span class="over">X₂</span>', after: 'X₁', name: 'Giản ước' },
      { before: '(X₁ + X₂) · (X₁ + <span class="over">X₂</span>)', after: 'X₁', name: 'Giản ước (dạng tích)' }
    ],
    demorgan: [
      { before: '<span class="over">X₁ · X₂</span>', after: '<span class="over">X₁</span> + <span class="over">X₂</span>', name: 'De Morgan (AND)' },
      { before: '<span class="over">X₁ + X₂</span>', after: '<span class="over">X₁</span> · <span class="over">X₂</span>', name: 'De Morgan (OR)' }
    ]
  };

  var EXAMPLES = {
    '1': {
      title: 'AB<span class="over">C</span> + ABC + ABCD',
      steps: [
        { expr: 'AB<span class="over">C</span> + ABC + ABCD', law: 'Gốc' },
        { expr: 'AB(<span class="over">C</span> + C) + ABCD', law: 'Phân bố (nhóm AB)' },
        { expr: 'AB · 1 + ABCD', law: 'Bù: X + <span class="over">X</span> = 1' },
        { expr: 'AB + ABCD', law: 'Đồng nhất: X · 1 = X' },
        { expr: 'AB(1 + CD)', law: 'Phân bố' },
        { expr: 'AB', law: 'Phần tử cưỡng bức (Null): 1 + X = 1' }
      ]
    },
    '2': {
      title: 'Ví dụ rút gọn từ Bài 2.2',
      steps: [
        { expr: '<span class="over">X₁</span>·X₂ + X₁·X₂', law: 'Gốc' },
        { expr: 'X₂·(<span class="over">X₁</span> + X₁)', law: 'Phân bố' },
        { expr: 'X₂ · 1', law: 'Bù' },
        { expr: 'X₂', law: 'Đồng nhất' }
      ]
    },
    '3': {
      title: 'Ví dụ rút gọn 2',
      steps: [
        { expr: 'X₁·X₂·X₃ + X₁·X₂·<span class="over">X₃</span> + X₁·<span class="over">X₂</span>·X₃', law: 'Gốc' },
        { expr: 'X₁·X₂·(X₃ + <span class="over">X₃</span>) + X₁·<span class="over">X₂</span>·X₃', law: 'Phân bố' },
        { expr: 'X₁·X₂ + X₁·<span class="over">X₂</span>·X₃', law: 'Bù + Đồng nhất' },
        { expr: 'X₁·(X₂ + <span class="over">X₂</span>·X₃)', law: 'Phân bố' },
        { expr: 'X₁·(X₂ + X₃)', law: 'Nuốt' }
      ]
    }
  };

  function mountBooleanDemo(container, rawCfg) {
    var cfg = rawCfg || {};
    var lawKey = String(cfg.law || 'all').toLowerCase();

    container.classList.add('boolean-demo');
    container.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'ba-wrapper';

    var lawsToShow = lawKey === 'all' ? LAWS : {};
    if (lawKey !== 'all' && LAWS[lawKey]) {
      lawsToShow[lawKey] = LAWS[lawKey];
    }

    Object.keys(lawsToShow).forEach(function (key) {
      var rules = lawsToShow[key];
      if (!rules) return;
      rules.forEach(function (rule) {
        var card = document.createElement('div');
        card.className = 'ba-law-card';
        card.innerHTML =
          '<div class="ba-law-name">' + sanitizeRich(rule.name) + '</div>' +
          '<div class="ba-law-expr">' +
            '<span class="ba-before">' + sanitizeRich(rule.before) + '</span>' +
            '<span class="ba-arrow">→</span>' +
            '<span class="ba-after">' + sanitizeRich(rule.after) + '</span>' +
          '</div>';
        card.addEventListener('click', function () {
          var after = card.querySelector('.ba-after');
          if (after) after.classList.toggle('ba-visible');
        });
        wrapper.appendChild(card);
      });
    });

    container.appendChild(wrapper);
  }

  function mountBooleanSteps(container, rawCfg) {
    var cfg = rawCfg || {};
    var example;
    if (Array.isArray(cfg.steps) && cfg.steps.length > 0) {
      example = {
        title: cfg.title || (cfg.steps[0] && cfg.steps[0].expr) || 'Rút gọn biểu thức',
        steps: cfg.steps
      };
    } else {
      var exKey = String(cfg.example || '1');
      example = EXAMPLES[exKey] || EXAMPLES['1'];
    }

    container.classList.add('boolean-steps');
    container.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'ba-steps-wrapper';

    var title = document.createElement('div');
    title.className = 'ba-steps-title';
    title.innerHTML = 'Rút gọn: ' + sanitizeRich(example.title);
    wrapper.appendChild(title);

    var stepsEl = document.createElement('div');
    stepsEl.className = 'ba-steps-list';

    for (var i = 0; i < example.steps.length; i++) {
      var step = example.steps[i] || {};
      var stepEl = document.createElement('div');
      stepEl.className = 'ba-step' + (i === 0 ? ' ba-step-visible' : '');
      stepEl.innerHTML =
        '<span class="ba-step-num">B' + (i + 1) + '.</span> ' +
        '<span class="ba-step-expr">' + sanitizeRich(step.expr || '') + '</span>' +
        '<span class="ba-law-tag">' + sanitizeRich(step.law || '') + '</span>';
      stepsEl.appendChild(stepEl);
    }
    wrapper.appendChild(stepsEl);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ba-next-btn';
    btn.textContent = 'Bước tiếp →';
    var currentStep = 0;

    btn.addEventListener('click', function () {
      currentStep++;
      if (currentStep >= example.steps.length) {
        currentStep = 0;
        for (var idx = 0; idx < stepsEl.children.length; idx++) {
          stepsEl.children[idx].classList.toggle('ba-step-visible', idx === 0);
          stepsEl.children[idx].classList.remove('ba-step-animate');
        }
        btn.textContent = 'Bước tiếp →';
        return;
      }
      var next = stepsEl.children[currentStep];
      if (next) {
        next.classList.add('ba-step-visible');
        next.classList.add('ba-step-animate');
      }
      if (currentStep >= example.steps.length - 1) {
        btn.textContent = 'Làm lại ↺';
      }
    });

    wrapper.appendChild(btn);
    container.appendChild(wrapper);
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('boolean-demo', {
      mount: mountBooleanDemo,
      legacySelector: '.boolean-demo',
      parseLegacy: function (el) {
        return { law: el.dataset.law || 'all' };
      },
      meta: {
        group: 'dtso',
        title: 'Thẻ định luật Đại số Boolean',
        description: 'Hiển thị các định luật đại số Boolean (Giao hoán, Kết hợp, Phân bố, Hấp thụ, Nuốt, Giản ước, De Morgan), click để lật vế phải.',
        configExample: { law: 'all' },
        schema: {
          law: {
            type: 'string',
            enum: ['all', 'commutative', 'associative', 'distributive', 'absorption', 'domination', 'simplification', 'demorgan'],
            default: 'all',
            description: 'Nhóm định luật Boolean cần hiển thị (hoặc "all" để hiện tất cả)'
          }
        }
      }
    });

    root.EduWidgets.register('boolean-steps', {
      mount: mountBooleanSteps,
      legacySelector: '.boolean-steps',
      parseLegacy: function (el) {
        return { example: el.dataset.example || '1' };
      },
      meta: {
        group: 'dtso',
        title: 'Rút gọn biểu thức Boolean từng bước',
        description: 'Trình bày các bước biến đổi đại số kèm nhãn định luật áp dụng (có sẵn ví dụ 1–3 hoặc tự truyền steps).',
        configExample: { example: 1 },
        schema: {
          example: { type: 'string', enum: ['1', '2', '3'], default: '1', description: 'Mã ví dụ rút gọn có sẵn (1, 2 hoặc 3)' },
          title: { type: 'string', description: 'Tiêu đề biểu thức tùy chỉnh (hỗ trợ <span class="over">)' },
          steps: { type: 'array', items: { expr: 'string', law: 'string' }, description: 'Danh sách bước rút gọn tùy chỉnh { expr, law }' }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
