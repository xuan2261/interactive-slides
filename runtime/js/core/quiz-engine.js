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

  function parseStrictNumber(v) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
    var s = String(v == null ? '' : v).trim();
    if (!s) return NaN;
    if (s.indexOf('.') === -1 && s.indexOf(',') !== -1 && s.indexOf(',') === s.lastIndexOf(',')) {
      s = s.replace(',', '.');
    }
    var num = Number(s);
    return Number.isFinite(num) ? num : NaN;
  }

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
    if (el.dataset.tolerance != null && el.dataset.tolerance !== '') {
      var tol = parseStrictNumber(el.dataset.tolerance);
      if (Number.isFinite(tol) && tol >= 0) {
        cfg.tolerance = tol;
      }
    }
    return cfg;
  }

  function normalizeCommaDecimal(s) {
    var tNorm = normalizeText(s);
    return /^[-+]?\d+,\d+$/.test(tNorm) ? tNorm.replace(',', '.') : tNorm;
  }

  function mountQuiz(el, rawCfg) {
    var type = (rawCfg.type || 'mcq').toLowerCase();
    var defaultOptions = type === 'tf' ? [t('quiz.true', null, 'Đúng'), t('quiz.false', null, 'Sai')] : [];
    var resolvedOptions = Array.isArray(rawCfg.options) && (rawCfg.options.length > 0 || type !== 'tf')
      ? rawCfg.options
      : defaultOptions;
    var resolvedTolerance = (typeof rawCfg.tolerance === 'number' && Number.isFinite(rawCfg.tolerance) && rawCfg.tolerance >= 0)
      ? rawCfg.tolerance
      : null;
    var cfg = {
      type: type,
      question: rawCfg.question || '',
      template: rawCfg.template || '',
      options: resolvedOptions,
      correct: rawCfg.correct,
      answers: Array.isArray(rawCfg.answers) && rawCfg.answers.length > 0 ? rawCfg.answers : null,
      blanks: Array.isArray(rawCfg.blanks) && rawCfg.blanks.length > 0 ? rawCfg.blanks : null,
      tolerance: resolvedTolerance,
      placeholder: rawCfg.placeholder || t('quiz.placeholder', null, 'Nhập đáp án...'),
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
    var state = { revealed: false, attempts: 0, clozeBlanks: [] };

    function render() {
      state.revealed = false;
      state.clozeBlanks = [];
      el.innerHTML = '';

      if (type === 'cloze') {
        renderCloze(el, cfg, state, render);
      } else {
        var qDiv = document.createElement('div');
        qDiv.className = 'quiz-question';
        qDiv.innerHTML = sanitize(cfg.question);
        el.appendChild(qDiv);

        if (type === 'fill') {
          renderFill(el, cfg, state, render);
        } else {
          renderChoice(el, cfg, state, render, type === 'tf');
        }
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
      if (state.revealed) return;
      state.revealed = true;
      if (type === 'cloze') {
        var clozeInputs = el.querySelectorAll('.quiz-cloze-input');
        var clozeSubmit = el.querySelector('.quiz-cloze-submit');
        var revealedAnswers = [];
        clozeInputs.forEach(function (inp, bIdx) {
          var spec = state.clozeBlanks[bIdx];
          var ans = spec && spec.primary !== '' ? spec.primary : '';
          inp.value = ans;
          inp.classList.remove('wrong');
          inp.classList.add('correct');
          inp.disabled = true;
          if (ans !== '') revealedAnswers.push(ans);
        });
        if (clozeSubmit) clozeSubmit.disabled = true;
        var expCloze = el.querySelector('.quiz-explanation');
        if (expCloze && cfg.explanation) expCloze.classList.add('visible');
        if (!el.querySelector('.quiz-badge')) {
          var cBadge = document.createElement('div');
          cBadge.className = 'quiz-badge quiz-badge-correct';
          cBadge.textContent = t('quiz.correct', null, '✓ Chính xác!') +
            (revealedAnswers.length > 0 ? ' ' + revealedAnswers.join(', ') : '');
          el.appendChild(cBadge);
        }
        return;
      }
      if (type === 'fill') {
        var displayAns = (cfg.answers && cfg.answers.length > 0)
          ? cfg.answers[0]
          : (cfg.correct != null ? cfg.correct : '');
        var ansStr = displayAns !== '' ? String(displayAns) : '';
        var inputEl = el.querySelector('.quiz-fill-input');
        var submitEl = el.querySelector('.quiz-fill-submit');
        if (inputEl) {
          inputEl.value = String(displayAns);
          inputEl.classList.add('correct');
          inputEl.disabled = true;
        }
        if (submitEl) {
          submitEl.disabled = true;
        }
        var expFill = el.querySelector('.quiz-explanation');
        if (expFill && cfg.explanation) expFill.classList.add('visible');
        if (!el.querySelector('.quiz-badge')) {
          var badge = document.createElement('div');
          badge.className = 'quiz-badge quiz-badge-correct';
          badge.textContent = t('quiz.correct', null, '✓ Chính xác!') + (ansStr !== '' ? ' ' + ansStr : '');
          el.appendChild(badge);
        }
        return;
      }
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
    input.setAttribute('aria-label', t('quiz.inputAria', null, 'Nhập câu trả lời'));

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-fill-submit';
    btn.textContent = t('quiz.check', null, 'Kiểm tra');

    var rawAccepted = (cfg.answers && cfg.answers.length > 0) ? cfg.answers : (cfg.correct !== undefined && cfg.correct !== null ? [cfg.correct] : []);
    var accepted = rawAccepted.map(normalizeText).filter(Boolean);
    var hasTolerance = typeof cfg.tolerance === 'number' && Number.isFinite(cfg.tolerance) && cfg.tolerance >= 0;
    var acceptedNums = hasTolerance
      ? rawAccepted.map(parseStrictNumber).filter(function (n) { return Number.isFinite(n); })
      : [];

    function check() {
      if (state.revealed) return;
      var val = normalizeText(input.value);
      if (!val) return;
      state.revealed = true;
      state.attempts++;
      var ok = accepted.indexOf(val) !== -1;
      if (!ok && hasTolerance && acceptedNums.length > 0) {
        var userNum = parseStrictNumber(input.value);
        if (Number.isFinite(userNum)) {
          for (var k = 0; k < acceptedNums.length; k++) {
            if (Math.abs(userNum - acceptedNums[k]) <= cfg.tolerance + 1e-12) {
              ok = true;
              break;
            }
          }
        }
      }
      input.disabled = true;
      btn.disabled = true;
      input.classList.add(ok ? 'correct' : 'wrong');
      var displayAns = cfg.answers && cfg.answers.length > 0 ? cfg.answers[0] : cfg.correct;
      var suffix = !ok
        ? t('quiz.answerSuffix', { answer: displayAns }, ' (Đáp án: ' + displayAns + ')')
        : '';
      showFeedback(el, cfg, ok, rerender, suffix);
    }

    btn.addEventListener('click', check);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') check();
    });

    row.appendChild(input);
    row.appendChild(btn);
    el.appendChild(row);
  }

  function resolveClozeBlankSpec(cfg, bIdx) {
    var rawSpec;
    if (cfg.blanks && cfg.blanks[bIdx] !== undefined) {
      rawSpec = cfg.blanks[bIdx];
    } else if (cfg.answers && cfg.answers[bIdx] !== undefined) {
      rawSpec = cfg.answers[bIdx];
    }

    var rawAns = [];
    var tol = cfg.tolerance;
    var placeholder = '...';

    if (rawSpec && typeof rawSpec === 'object' && !Array.isArray(rawSpec)) {
      if (Array.isArray(rawSpec.answers) && rawSpec.answers.length > 0) {
        rawAns = rawSpec.answers;
      } else if (rawSpec.answer !== undefined && rawSpec.answer !== null) {
        rawAns = [rawSpec.answer];
      } else if (rawSpec.correct !== undefined && rawSpec.correct !== null) {
        rawAns = [rawSpec.correct];
      } else if (cfg.answers && cfg.answers[bIdx] !== undefined) {
        rawAns = Array.isArray(cfg.answers[bIdx]) ? cfg.answers[bIdx] : [cfg.answers[bIdx]];
      }
      if (typeof rawSpec.tolerance === 'number' && Number.isFinite(rawSpec.tolerance) && rawSpec.tolerance >= 0) {
        tol = rawSpec.tolerance;
      }
      if (rawSpec.placeholder !== undefined && rawSpec.placeholder !== null && String(rawSpec.placeholder) !== '') {
        placeholder = String(rawSpec.placeholder);
      }
    } else if (Array.isArray(rawSpec)) {
      rawAns = rawSpec;
    } else if (rawSpec !== undefined && rawSpec !== null) {
      rawAns = [rawSpec];
    }

    var acceptedNorm = rawAns.map(normalizeCommaDecimal).filter(Boolean);
    var hasTol = typeof tol === 'number' && Number.isFinite(tol) && tol >= 0;
    var acceptedNums = hasTol
      ? rawAns.map(parseStrictNumber).filter(function (n) { return Number.isFinite(n); })
      : [];
    var primary = rawAns.length > 0 && rawAns[0] != null ? String(rawAns[0]) : '';

    return {
      acceptedNorm: acceptedNorm,
      acceptedNums: acceptedNums,
      tolerance: hasTol ? tol : null,
      placeholder: placeholder,
      primary: primary
    };
  }

  function renderCloze(el, cfg, state, rerender) {
    var placeholderRe = /\{\{([^{}]*)\}\}/g;
    var qHasTokens = placeholderRe.test(cfg.question);
    placeholderRe.lastIndex = 0;

    var tplStr;
    var headerStr = '';
    if (qHasTokens) {
      tplStr = cfg.question;
    } else if (cfg.template) {
      tplStr = cfg.template;
      headerStr = cfg.question;
    } else {
      tplStr = cfg.question;
    }

    if (headerStr) {
      var hdr = document.createElement('div');
      hdr.className = 'quiz-question';
      hdr.innerHTML = sanitize(headerStr);
      el.appendChild(hdr);
    }

    var textBox = document.createElement('div');
    textBox.className = headerStr ? 'quiz-cloze-text' : 'quiz-question quiz-cloze-text';

    var inputs = [];
    var lastIdx = 0;
    var blankIdx = 0;
    var match;

    function addBlankInput(idx) {
      var spec = resolveClozeBlankSpec(cfg, idx);
      state.clozeBlanks.push(spec);

      var inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'quiz-cloze-input';
      inp.placeholder = spec.placeholder;
      inp.setAttribute('aria-label', t('quiz.clozeBlankAria', { index: idx + 1 }, 'Ô trống ' + (idx + 1)));
      inp.dataset.blankIndex = String(idx);
      var sizeLen = Math.max(6, Math.min(18, spec.primary.length + 2));
      inp.size = sizeLen;
      inp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') checkCloze();
      });
      textBox.appendChild(inp);
      inputs.push(inp);
    }

    while ((match = placeholderRe.exec(tplStr)) !== null) {
      if (match.index > lastIdx) {
        var span = document.createElement('span');
        span.innerHTML = sanitize(tplStr.slice(lastIdx, match.index));
        textBox.appendChild(span);
      }
      addBlankInput(blankIdx++);
      lastIdx = match.index + match[0].length;
    }
    if (lastIdx < tplStr.length) {
      var tailSpan = document.createElement('span');
      tailSpan.innerHTML = sanitize(tplStr.slice(lastIdx));
      textBox.appendChild(tailSpan);
    }
    if (blankIdx === 0) {
      var fallbackCount = (cfg.blanks && cfg.blanks.length) || (cfg.answers && cfg.answers.length) || 1;
      for (var fi = 0; fi < fallbackCount; fi++) {
        addBlankInput(fi);
      }
    }

    el.appendChild(textBox);

    var actions = document.createElement('div');
    actions.className = 'quiz-cloze-actions';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-cloze-submit';
    btn.textContent = t('quiz.clozeCheck', null, t('quiz.check', null, 'Kiểm tra'));

    function checkCloze() {
      if (state.revealed) return;
      var anyFilled = inputs.some(function (inp) { return normalizeText(inp.value) !== ''; });
      if (!anyFilled) return;

      state.revealed = true;
      state.attempts++;
      var allOk = true;
      var mismatches = [];

      for (var i = 0; i < inputs.length; i++) {
        var inp = inputs[i];
        var spec = state.clozeBlanks[i];
        var rawVal = inp.value;
        var normVal = normalizeCommaDecimal(rawVal);
        var ok = normVal !== '' && spec.acceptedNorm.indexOf(normVal) !== -1;

        if (!ok && spec.tolerance !== null && spec.acceptedNums.length > 0) {
          var userNum = parseStrictNumber(rawVal);
          if (Number.isFinite(userNum)) {
            for (var k = 0; k < spec.acceptedNums.length; k++) {
              if (Math.abs(userNum - spec.acceptedNums[k]) <= spec.tolerance + 1e-12) {
                ok = true;
                break;
              }
            }
          }
        }

        inp.disabled = true;
        inp.classList.add(ok ? 'correct' : 'wrong');
        if (!ok) {
          allOk = false;
          if (spec.primary !== '') {
            mismatches.push(inputs.length > 1 ? '#' + (i + 1) + ': ' + spec.primary : spec.primary);
          }
        }
      }

      btn.disabled = true;
      var suffix = !allOk && mismatches.length > 0
        ? t('quiz.answerSuffix', { answer: mismatches.join('; ') }, ' (Đáp án: ' + mismatches.join('; ') + ')')
        : '';
      showFeedback(el, cfg, allOk, rerender, suffix);
    }

    btn.addEventListener('click', checkCloze);
    actions.appendChild(btn);
    el.appendChild(actions);
  }

  function showFeedback(el, cfg, isCorrect, rerender, suffix) {
    var badge = document.createElement('div');
    badge.className = isCorrect ? 'quiz-badge quiz-badge-correct' : 'quiz-badge quiz-badge-wrong';
    badge.textContent = (isCorrect ? t('quiz.correct', null, '✓ Chính xác!') : t('quiz.wrong', null, '✗ Chưa đúng!')) + (suffix || '');
    el.appendChild(badge);

    var exp = el.querySelector('.quiz-explanation');
    if (exp && cfg.explanation) {
      setTimeout(function () { exp.classList.add('visible'); }, isCorrect ? 250 : 150);
    }

    if (!isCorrect) {
      var retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'quiz-retry-btn';
      retry.textContent = t('quiz.retry', null, '↻ Làm lại');
      retry.addEventListener('click', rerender);
      el.appendChild(retry);
    }
  }

  // Global R-key shortcut for teacher reveal mode
  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'r' && e.key !== 'R') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT' || e.target.isContentEditable)) return;
      if (typeof root.Reveal === 'undefined' || !root.Reveal.getCurrentSlide) return;
      var slide = root.Reveal.getCurrentSlide();
      if (!slide) return;
      var seen = typeof Set !== 'undefined' ? new Set() : null;
      slide.querySelectorAll('.quiz, [data-widget], ._revealable').forEach(function (wEl) {
        if (seen) {
          if (seen.has(wEl)) return;
          seen.add(wEl);
        }
        if (typeof wEl._quizReveal === 'function') wEl._quizReveal();
        if (typeof wEl._widgetReveal === 'function') wEl._widgetReveal();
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
        title: 'Quiz Engine (MCQ / Đúng-Sai / Điền khuyết / Cloze)',
        description: 'Câu hỏi tương tác có kiểm tra ngay, giải thích chi tiết và nút làm lại (hỗ trợ nhiều ô trống cloze).',
        schema: {
          type: {
            type: 'string',
            enum: ['mcq', 'tf', 'fill', 'cloze'],
            default: 'mcq',
            description: 'Loại câu hỏi: trắc nghiệm (mcq), đúng/sai (tf), điền khuyết (fill), hoặc điền nhiều chỗ trống (cloze).'
          },
          question: {
            type: 'string',
            required: true,
            description: 'Nội dung câu hỏi (hỗ trợ HTML an toàn, KaTeX, và các placeholder {{blank}}/{{1}} cho cloze).'
          },
          template: {
            type: 'string',
            description: 'Mẫu câu hỏi chứa {{blank}} / {{1}} tuỳ chọn cho loại cloze (nếu question làm tiêu đề riêng).'
          },
          options: {
            type: 'array',
            items: 'string',
            description: 'Danh sách phương án cho mcq/tf (tf mặc định ["Đúng", "Sai"] theo ngôn ngữ trang).'
          },
          correct: {
            type: 'number|boolean|string',
            description: 'Chỉ số đáp án đúng (0-based cho mcq/tf), boolean cho tf (true=0, false=1), hoặc đáp án chuỗi/số cho fill.'
          },
          answers: {
            type: 'array',
            items: 'string|number|array',
            description: 'Danh sách đáp án cho fill hoặc mảng đáp án theo từng ô trống cho cloze (hỗ trợ mảng con các đáp án thay thế).'
          },
          blanks: {
            type: 'array',
            items: 'object',
            description: 'Cấu hình từng ô trống cho cloze: [{ answers: [...], tolerance?, placeholder? }].'
          },
          tolerance: {
            type: 'number',
            min: 0,
            description: 'Sai số số học cho phép (>= 0) đối với câu hỏi fill/cloze có đáp án dạng số (|user - expected| <= tolerance).'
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
            description: 'Metadata tuỳ chọn cho bộ kiểm chứng tự động (ví dụ universal: verify.kind="formula"; dtso: kind="gate"|"radix"|"expr"|"kmap"|"ff").'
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
