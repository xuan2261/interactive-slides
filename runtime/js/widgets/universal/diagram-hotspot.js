/**
 * DiagramHotspot (v6.0) - Slot-based interactive diagram hotspot exploration and quiz widget.
 * Captures pre-existing visual child elements (<img>, <svg>, etc.) into `.dh-stage` before
 * mounting pins; falls back to `config.image` only when no slot child elements are present.
 * Modes: "explore" (default) and "quiz", with KaTeX, HTML sanitization, i18n, and R-key reveal.
 */
(function (root) {
  'use strict';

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

  function stripText(html) {
    return String(html == null ? '' : html).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }

  function clamp(val, min, max) {
    if (!Number.isFinite(val)) return (min + max) / 2;
    return Math.max(min, Math.min(max, val));
  }

  function hashSeed(str) {
    var h = 2166136261;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makePrng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleNonIdentity(length, seedStr) {
    var arr = [];
    for (var i = 0; i < length; i++) arr.push(i);
    if (length < 2) return arr;
    var rand = makePrng(hashSeed(seedStr));
    for (var j = length - 1; j > 0; j--) {
      var k = Math.floor(rand() * (j + 1));
      var tmp = arr[j];
      arr[j] = arr[k];
      arr[k] = tmp;
    }
    var same = true;
    for (var p = 0; p < length; p++) {
      if (arr[p] !== p) {
        same = false;
        break;
      }
    }
    if (same) {
      var t0 = arr[0];
      arr[0] = arr[1];
      arr[1] = t0;
    }
    return arr;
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

  function captureSlotElements(el) {
    var visualNodes = [];
    var raw = el.children && el.children.length > 0 ? el.children : (el.childNodes || []);
    for (var i = 0; i < raw.length; i++) {
      var child = raw[i];
      if (child && (child.nodeType === undefined || child.nodeType === 1)) {
        visualNodes.push(child);
      }
    }
    for (var j = 0; j < visualNodes.length; j++) {
      if (typeof el.removeChild === 'function' && visualNodes[j].parentNode === el) {
        el.removeChild(visualNodes[j]);
      }
    }
    return visualNodes;
  }

  function mountDiagramHotspot(el, rawCfg) {
    var cfg = rawCfg || {};
    var slotNodes = captureSlotElements(el);
    var hotspotsRaw = Array.isArray(cfg.hotspots) ? cfg.hotspots : [];

    if ((slotNodes.length === 0 && !cfg.image) || hotspotsRaw.length === 0) {
      showErr(el, t('hotspot.missingVisual', null, 'Thiếu hình ảnh/SVG hoặc danh sách hotspots cho diagram-hotspot.'));
      return;
    }

    var mode = cfg.mode ? String(cfg.mode).toLowerCase().trim() : 'explore';
    if (mode !== 'explore' && mode !== 'quiz') mode = 'explore';
    var title = cfg.title != null ? String(cfg.title).trim() : '';

    var hotspots = hotspotsRaw.map(function (h, idx) {
      var item = h || {};
      return {
        id: item.id != null ? String(item.id) : String(idx + 1),
        x: clamp(Number(item.x), 0, 100),
        y: clamp(Number(item.y), 0, 100),
        label: item.label != null ? String(item.label) : String(idx + 1),
        detail: item.detail != null ? String(item.detail) : ''
      };
    });

    el.classList.add('diagram-hotspot', 'dh-' + mode, '_revealable');
    el.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'dh-wrapper';

    var header = document.createElement('div');
    header.className = 'dh-header';

    if (title) {
      var titleEl = document.createElement('div');
      titleEl.className = 'dh-title';
      titleEl.innerHTML = sanitize(title);
      header.appendChild(titleEl);
    }

    var statusEl = document.createElement('div');
    statusEl.className = 'dh-counter';
    header.appendChild(statusEl);
    wrapper.appendChild(header);

    var stage = document.createElement('div');
    stage.className = 'dh-stage';

    if (slotNodes.length > 0) {
      for (var s = 0; s < slotNodes.length; s++) {
        stage.appendChild(slotNodes[s]);
      }
    } else if (cfg.image) {
      var img = document.createElement('img');
      img.className = 'diagram-img';
      img.src = String(cfg.image);
      img.alt = cfg.imageAlt ? String(cfg.imageAlt) : (stripText(title) || 'Diagram');
      stage.appendChild(img);
    }

    var pinBtns = [];
    for (var i = 0; i < hotspots.length; i++) {
      var hs = hotspots[i];
      var pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'dh-pin';
      pin.style.left = hs.x + '%';
      pin.style.top = hs.y + '%';
      pin.textContent = String(i + 1);
      pin.dataset.index = String(i);
      pin.dataset.hotspotId = hs.id;
      pin.setAttribute('aria-label', mode === 'quiz'
        ? String(i + 1)
        : (stripText(hs.label) || String(i + 1)));
      stage.appendChild(pin);
      pinBtns.push(pin);
    }
    wrapper.appendChild(stage);

    var callout = document.createElement('div');
    callout.className = 'dh-callout';
    wrapper.appendChild(callout);

    el.appendChild(wrapper);

    if (mode === 'explore') {
      mountExploreMode(el, hotspots, pinBtns, statusEl, callout);
    } else {
      mountQuizMode(el, wrapper, hotspots, pinBtns, statusEl, callout);
    }

    renderMath(el);
  }

  function renderAllSummary(callout, hotspots, headingText) {
    callout.innerHTML = '';
    if (headingText) {
      var hdr = document.createElement('div');
      hdr.className = 'dh-callout-title';
      hdr.textContent = headingText;
      callout.appendChild(hdr);
    }
    var list = document.createElement('div');
    list.className = 'dh-summary-list';
    for (var i = 0; i < hotspots.length; i++) {
      var row = document.createElement('div');
      row.className = 'dh-summary-row';
      var lbl = document.createElement('strong');
      lbl.innerHTML = (i + 1) + '. ' + sanitize(hotspots[i].label);
      row.appendChild(lbl);
      if (hotspots[i].detail) {
        var det = document.createElement('span');
        det.innerHTML = ' — ' + sanitize(hotspots[i].detail);
        row.appendChild(det);
      }
      list.appendChild(row);
    }
    callout.appendChild(list);
    renderMath(callout);
  }

  function mountExploreMode(el, hotspots, pinBtns, statusEl, callout) {
    var explored = new Set();
    var total = hotspots.length;

    function updateCounter() {
      statusEl.textContent = t('hotspot.explored', { count: explored.size, total: total }, 'Đã khám phá: ' + explored.size + '/' + total);
    }

    function showInitialPrompt() {
      callout.innerHTML = '';
      var p = document.createElement('div');
      p.className = 'dh-callout-detail';
      p.textContent = t('hotspot.promptExplore', null, 'Bấm vào các điểm đánh dấu trên hình để xem chi tiết.');
      callout.appendChild(p);
    }

    for (var i = 0; i < hotspots.length; i++) {
      (function (idx) {
        pinBtns[idx].addEventListener('click', function () {
          for (var k = 0; k < pinBtns.length; k++) {
            pinBtns[k].classList.remove('dh-pin-active');
          }
          pinBtns[idx].classList.add('dh-pin-active', 'dh-pin-explored');
          explored.add(idx);
          updateCounter();

          callout.innerHTML = '';
          var titleDiv = document.createElement('div');
          titleDiv.className = 'dh-callout-title';
          titleDiv.innerHTML = (idx + 1) + '. ' + sanitize(hotspots[idx].label);
          callout.appendChild(titleDiv);

          if (hotspots[idx].detail) {
            var detDiv = document.createElement('div');
            detDiv.className = 'dh-callout-detail';
            detDiv.innerHTML = sanitize(hotspots[idx].detail);
            callout.appendChild(detDiv);
          }
          renderMath(callout);
        });
      })(i);
    }

    el._widgetReveal = function () {
      for (var k = 0; k < pinBtns.length; k++) {
        explored.add(k);
        pinBtns[k].classList.remove('dh-pin-active');
        pinBtns[k].classList.add('dh-pin-explored');
      }
      updateCounter();
      renderAllSummary(callout, hotspots, t('hotspot.quizRevealed', { total: total }, 'Đã hiển thị toàn bộ ' + total + ' điểm đánh dấu.'));
    };

    updateCounter();
    showInitialPrompt();
  }

  function mountQuizMode(el, wrapper, hotspots, pinBtns, statusEl, callout) {
    var total = hotspots.length;
    var seedStr = hotspots.map(function (h) { return h.label + '@' + h.x + ',' + h.y; }).join('|');
    var queue = shuffleNonIdentity(total, seedStr);

    var step = 0;
    var score = 0;
    var hadMistake = false;
    var done = false;
    var revealed = false;
    var solvedIndices = new Set();

    var feedbackEl = document.createElement('div');
    feedbackEl.className = 'dh-feedback';
    feedbackEl.style.display = 'none';
    wrapper.appendChild(feedbackEl);

    var controls = document.createElement('div');
    controls.className = 'dh-controls';

    var retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'dh-btn dh-retry-btn';
    retryBtn.textContent = t('hotspot.retry', null, '↻ Làm lại');

    var revealBtn = document.createElement('button');
    revealBtn.type = 'button';
    revealBtn.className = 'dh-btn dh-reveal-btn';
    revealBtn.textContent = t('hotspot.reveal', null, '👁 Xem đáp án');

    controls.appendChild(retryBtn);
    controls.appendChild(revealBtn);
    wrapper.appendChild(controls);

    function updatePrompt() {
      if (done) {
        statusEl.textContent = score + '/' + total;
        return;
      }
      var targetIdx = queue[step];
      var target = hotspots[targetIdx];
      statusEl.textContent = (step + 1) + '/' + total;
      callout.innerHTML = '';
      var promptDiv = document.createElement('div');
      promptDiv.className = 'dh-callout-title';
      promptDiv.innerHTML = sanitize(t('hotspot.promptQuiz', {
        current: step + 1,
        total: total,
        label: target.label
      }, 'Tìm vị trí (' + (step + 1) + '/' + total + '): ' + target.label));
      callout.appendChild(promptDiv);
      renderMath(callout);
    }

    for (var i = 0; i < hotspots.length; i++) {
      (function (idx) {
        pinBtns[idx].addEventListener('click', function () {
          if (done || revealed || solvedIndices.has(idx)) return;

          for (var k = 0; k < pinBtns.length; k++) {
            pinBtns[k].classList.remove('dh-pin-wrong');
          }

          var targetIdx = queue[step];
          var target = hotspots[targetIdx];
          var isMatch = idx === targetIdx || hotspots[idx].label === target.label;

          if (isMatch) {
            solvedIndices.add(idx);
            pinBtns[idx].classList.add('dh-pin-correct');
            if (!hadMistake) score++;
            hadMistake = false;
            step++;

            feedbackEl.style.display = 'block';
            feedbackEl.className = 'dh-feedback dh-feedback-correct';
            feedbackEl.innerHTML = '';
            var okSpan = document.createElement('span');
            okSpan.innerHTML = sanitize(t('hotspot.quizCorrect', {
              label: hotspots[idx].label
            }, '✓ Chính xác! "' + hotspots[idx].label + '"'));
            feedbackEl.appendChild(okSpan);
            if (hotspots[idx].detail) {
              var detSpan = document.createElement('span');
              detSpan.innerHTML = ' — ' + sanitize(hotspots[idx].detail);
              feedbackEl.appendChild(detSpan);
            }
            renderMath(feedbackEl);

            if (step >= total) {
              done = true;
              statusEl.textContent = score + '/' + total;
              callout.innerHTML = '';
              var doneDiv = document.createElement('div');
              doneDiv.className = 'dh-callout-title';
              doneDiv.textContent = t('hotspot.quizDone', { score: score, total: total }, '✓ Hoàn thành! Điểm: ' + score + '/' + total);
              callout.appendChild(doneDiv);
            } else {
              updatePrompt();
            }
          } else {
            hadMistake = true;
            pinBtns[idx].classList.add('dh-pin-wrong');
            feedbackEl.style.display = 'block';
            feedbackEl.className = 'dh-feedback dh-feedback-wrong';
            feedbackEl.innerHTML = sanitize(t('hotspot.quizWrong', {
              clicked: stripText(hotspots[idx].label),
              target: stripText(target.label)
            }, '✗ Chưa đúng (đó là "' + stripText(hotspots[idx].label) + '"). Hãy tìm: ' + stripText(target.label)));
          }
        });
      })(i);
    }

    function resetQuiz() {
      step = 0;
      score = 0;
      hadMistake = false;
      done = false;
      revealed = false;
      solvedIndices.clear();
      for (var k = 0; k < pinBtns.length; k++) {
        pinBtns[k].classList.remove('dh-pin-correct', 'dh-pin-wrong', 'dh-pin-active');
      }
      feedbackEl.style.display = 'none';
      feedbackEl.innerHTML = '';
      updatePrompt();
    }

    function revealQuiz() {
      if (revealed) return;
      revealed = true;
      done = true;
      for (var k = 0; k < pinBtns.length; k++) {
        pinBtns[k].classList.remove('dh-pin-wrong', 'dh-pin-active');
        pinBtns[k].classList.add('dh-pin-correct');
      }
      statusEl.textContent = total + '/' + total;
      feedbackEl.style.display = 'none';
      renderAllSummary(callout, hotspots, t('hotspot.quizRevealed', { total: total }, 'Đã hiển thị toàn bộ ' + total + ' điểm đánh dấu.'));
    }

    retryBtn.addEventListener('click', resetQuiz);
    revealBtn.addEventListener('click', revealQuiz);
    el._widgetReveal = revealQuiz;
    updatePrompt();
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('diagram-hotspot', {
      mount: mountDiagramHotspot,
      meta: {
        group: 'universal',
        title: 'Điểm nóng trên hình / sơ đồ (Diagram Hotspot)',
        description: 'Khám phá hoặc kiểm tra vị trí trực tiếp trên ảnh/SVG đặt trong slot của widget.',
        schema: {
          mode: {
            type: 'string',
            enum: ['explore', 'quiz'],
            default: 'explore',
            description: 'Chế độ khám phá chi tiết (explore) hoặc đố tìm vị trí trên sơ đồ (quiz).'
          },
          title: {
            type: 'string',
            description: 'Tiêu đề sơ đồ (tuỳ chọn).'
          },
          image: {
            type: 'string',
            description: 'Đường dẫn ảnh dự phòng chỉ dùng khi slot bên trong widget không có <img> hoặc <svg>.'
          },
          hotspots: {
            type: 'array',
            required: true,
            items: 'object',
            description: 'Danh sách điểm đánh dấu: [{ id?, x, y, label, detail? }] với toạ độ x, y trong [0..100] (%).'
          }
        },
        configExample: {
          mode: 'explore',
          title: 'Cấu trúc tế bào',
          hotspots: [
            { id: 'nucleus', x: 50, y: 48, label: 'Nhân tế bào', detail: 'Chứa vật chất di truyền DNA.' },
            { id: 'mito', x: 72, y: 65, label: 'Ti thể', detail: 'Nhà máy tạo năng lượng ATP.' }
          ]
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
