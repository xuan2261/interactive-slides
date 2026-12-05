/**
 * Quiz Engine (v5) - Single canonical contract:
 *   <div data-widget="quiz" data-config='{"type":"mcq"|"tf"|"fill","question":"...","options":[...],"correct":0,"explanation":"..."}'></div>
 * Legacy compatible with `.quiz[data-question][data-options][data-correct]`.
 * Zero hardcoded hex colors (uses theme CSS variables).
 */
(function (root) {
  'use strict';

  var LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function normalizeText(s) {
    return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' ');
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

  function parseLegacyQuiz(el) {
    var type = String(el.dataset.type || 'mcq').toLowerCase();
    var options;
    if (el.dataset.options != null && el.dataset.options !== '') {
      try {
        var parsed = JSON.parse(el.dataset.options);
        if (Array.isArray(parsed)) options = parsed;
      } catch (e) {
        options = [];
      }
    }

    var correct;
    if (type === 'fill') {
      correct = el.dataset.answer != null ? el.dataset.answer : (el.dataset.correct || '');
    } else if (type === 'tf') {
      var rawCorrect = String(el.dataset.correct != null ? el.dataset.correct : '0').trim().toLowerCase();
      if (rawCorrect === 'true' || rawCorrect === 'đúng' || rawCorrect === 'dung') {
        correct = 0;
      } else if (rawCorrect === 'false' || rawCorrect === 'sai') {
        correct = 1;
      } else {
        var tfIdx = parseInt(rawCorrect, 10);
        correct = Number.isFinite(tfIdx) ? tfIdx : 0;
      }
    } else {
      var idx = parseInt(el.dataset.correct || '0', 10);
      correct = Number.isFinite(idx) ? idx : 0;
    }

    var cfg = {
      type: type,
      question: el.dataset.question || '',
      correct: correct,
      explanation: el.dataset.explanation || '',
      mode: el.dataset.mode || 'click'
    };
    if (options !== undefined) {
      cfg.options = options;
    }
    return cfg;
  }

  function mountQuiz(el, rawCfg) {
    var type = (rawCfg.type || 'mcq').toLowerCase();
    var defaultOptions = type === 'tf' ? ['Đúng', 'Sai'] : [];
    var resolvedOptions = Array.isArray(rawCfg.options) && (rawCfg.options.length > 0 || type !== 'tf')
      ? rawCfg.options
      : defaultOptions;
    var cfg = {
      type: type,
      question: rawCfg.question || '',
      options: resolvedOptions,
      correct: rawCfg.correct,
      answers: Array.isArray(rawCfg.answers) ? rawCfg.answers : null,
      placeholder: rawCfg.placeholder || 'Nhập đáp án...',
      explanation: rawCfg.explanation || '',
      mode: rawCfg.mode || 'click'
    };

    if (type === 'tf') {
      if (typeof cfg.correct === 'boolean') {
        cfg.correct = cfg.correct ? 0 : 1;
      } else if (typeof cfg.correct === 'string') {
        var lc = cfg.correct.trim().toLowerCase();
        if (lc === 'true' || lc === 'đúng' || lc === 'dung') {
          cfg.correct = 0;
        } else if (lc === 'false' || lc === 'sai') {
          cfg.correct = 1;
        } else {
          var parsedTf = parseInt(lc, 10);
          cfg.correct = Number.isFinite(parsedTf) ? parsedTf : 0;
        }
      }
    }

    el.classList.add('quiz');
    var state = { revealed: false, attempts: 0 };

    function render() {
      state.revealed = false;
      el.innerHTML = '';

      var qDiv = document.createElement('div');
      qDiv.className = 'quiz-question';
      qDiv.innerHTML = sanitize(cfg.question);
      el.appendChild(qDiv);

      if (type === 'fill') {
        renderFill(el, cfg, state, render);
      } else {
        renderChoice(el, cfg, state, render, type === 'tf');
      }

      var exp = document.createElement('div');
      exp.className = 'quiz-explanation';
      exp.innerHTML = sanitize(cfg.explanation);
      el.appendChild(exp);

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

    render();
    el._quizReveal = function () {
      if (state.revealed || type === 'fill') return;
      state.revealed = true;
      var opts = el.querySelectorAll('.quiz-option');
      opts.forEach(function (opt, idx) {
        opt.classList.add(idx === cfg.correct ? 'correct' : 'wrong');
      });
      var exp = el.querySelector('.quiz-explanation');
      if (exp && cfg.explanation) exp.classList.add('visible');
    };
  }

  function renderChoice(el, cfg, state, rerender, isTF) {
    var list = document.createElement('ul');
    list.className = isTF ? 'quiz-tf-list' : 'quiz-options';

    cfg.options.forEach(function (text, idx) {
      var li = document.createElement('li');
      li.className = 'quiz-option';
      li.setAttribute('role', 'button');
      li.setAttribute('tabindex', '0');
      li.dataset.index = String(idx);

      var lbl = document.createElement('span');
      lbl.className = 'quiz-option-label';
      lbl.textContent = (LABELS[idx] || String(idx + 1)) + '.';

      var content = document.createElement('span');
      content.innerHTML = sanitize(text);

      li.appendChild(lbl);
      li.appendChild(content);

      function onPick() {
        if (state.revealed) return;
        state.revealed = true;
        state.attempts++;
        var isCorrect = idx === cfg.correct;
        list.querySelectorAll('.quiz-option').forEach(function (opt, i) {
          opt.style.cursor = 'default';
          if (i === cfg.correct) opt.classList.add('correct');
          if (i === idx && !isCorrect) {
            opt.classList.add('wrong');
            opt.classList.add('selected-wrong');
          }
          if (i !== cfg.correct && i !== idx) opt.classList.add('dimmed');
        });
        showFeedback(el, cfg, isCorrect, rerender);
      }

      li.style.cursor = 'pointer';
      li.addEventListener('click', onPick);
      li.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onPick(); }
      });

      list.appendChild(li);
    });
    el.appendChild(list);
  }

  function renderFill(el, cfg, state, rerender) {
    var row = document.createElement('div');
    row.className = 'quiz-fill-row';

    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'quiz-fill-input';
    input.placeholder = cfg.placeholder;
    input.setAttribute('aria-label', 'Nhập câu trả lời');

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-fill-submit';
    btn.textContent = 'Kiểm tra';

    var accepted = (cfg.answers || [cfg.correct]).map(normalizeText).filter(Boolean);

    function check() {
      if (state.revealed) return;
      var val = normalizeText(input.value);
      if (!val) return;
      state.revealed = true;
      state.attempts++;
      var ok = accepted.indexOf(val) !== -1;
      input.disabled = true;
      btn.disabled = true;
      input.classList.add(ok ? 'correct' : 'wrong');
      showFeedback(el, cfg, ok, rerender, !ok ? ' (Đáp án: ' + (cfg.answers ? cfg.answers[0] : cfg.correct) + ')' : '');
    }

    btn.addEventListener('click', check);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') check();
    });

    row.appendChild(input);
    row.appendChild(btn);
    el.appendChild(row);
  }

  function showFeedback(el, cfg, isCorrect, rerender, suffix) {
    var badge = document.createElement('div');
    badge.className = isCorrect ? 'quiz-badge quiz-badge-correct' : 'quiz-badge quiz-badge-wrong';
    badge.textContent = (isCorrect ? '✓ Chính xác!' : '✗ Chưa đúng!') + (suffix || '');
    el.appendChild(badge);

    var exp = el.querySelector('.quiz-explanation');
    if (exp && cfg.explanation) {
      setTimeout(function () { exp.classList.add('visible'); }, isCorrect ? 250 : 150);
    }

    if (!isCorrect) {
      var retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'quiz-retry-btn';
      retry.textContent = '↻ Làm lại';
      retry.addEventListener('click', rerender);
      el.appendChild(retry);
    }
  }

  // Global R-key shortcut for teacher reveal mode
  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'r' && e.key !== 'R') return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (typeof root.Reveal === 'undefined' || !root.Reveal.getCurrentSlide) return;
      var slide = root.Reveal.getCurrentSlide();
      if (!slide) return;
      slide.querySelectorAll('.quiz').forEach(function (qEl) {
        if (typeof qEl._quizReveal === 'function') qEl._quizReveal();
      });
    });
  }

  if (root.EduWidgets) {
    root.EduWidgets.register('quiz', {
      mount: mountQuiz,
      legacySelector: '.quiz[data-question]',
      parseLegacy: parseLegacyQuiz,
      meta: {
        group: 'core',
        title: 'Quiz Engine (MCQ / Đúng-Sai / Điền khuyết)',
        description: 'Câu hỏi tương tác có kiểm tra ngay, giải thích chi tiết và nút làm lại.',
        schema: {
          type: {
            type: 'string',
            enum: ['mcq', 'tf', 'fill'],
            default: 'mcq',
            description: 'Loại câu hỏi: trắc nghiệm (mcq), đúng/sai (tf), hoặc điền khuyết (fill).'
          },
          question: {
            type: 'string',
            required: true,
            description: 'Nội dung câu hỏi (hỗ trợ HTML an toàn như <span class="over">, <sub>, <sup> và công thức KaTeX).'
          },
          options: {
            type: 'array',
            items: 'string',
            description: 'Danh sách phương án cho mcq/tf (tf mặc định ["Đúng", "Sai"]).'
          },
          correct: {
            type: 'number|boolean|string',
            required: true,
            description: 'Chỉ số đáp án đúng (0-based cho mcq/tf), boolean cho tf (true=0, false=1), hoặc đáp án chuỗi cho fill.'
          },
          answers: {
            type: 'array',
            items: 'string',
            description: 'Danh sách các chuỗi đáp án được chấp nhận cho loại fill (không phân biệt hoa/thường và khoảng trắng thừa).'
          },
          placeholder: {
            type: 'string',
            default: 'Nhập đáp án...',
            description: 'Văn bản gợi ý trong ô nhập liệu cho loại fill.'
          },
          explanation: {
            type: 'string',
            default: '',
            description: 'Giải thích chi tiết hiển thị sau khi trả lời hoặc khi giáo viên nhấn phím R.'
          },
          verify: {
            type: 'object',
            description: 'Metadata tuỳ chọn cho check_logic.mjs tự kiểm chứng đáp án (kind: "gate"|"radix"|"expr"|"kmap"|"ff").'
          }
        },
        configExample: {
          type: 'mcq',
          question: 'Cổng NAND cho ngõ ra Y = 0 khi nào?',
          options: ['A = 0, B = 0', 'A = 0, B = 1', 'A = 1, B = 0', 'A = 1, B = 1'],
          correct: 3,
          explanation: 'NAND là đảo của AND nên chỉ bằng 0 khi mọi đầu vào bằng 1.'
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
