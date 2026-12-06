/**
 * MatchOrder (v6.0) - Universal interactive matching & ordering exercise widget.
 * Supports:
 *   - mode: "match" (pairs: [{ left, right }], 2-8 pairs)
 *   - mode: "order" (items: [...], 2-8 items in canonical order)
 * Deterministic content-seeded non-identity shuffle, keyboard/click accessible,
 * rich HTML sanitization, KaTeX math rendering, i18n, and R-key _widgetReveal.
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

  function shuffleNonIdentity(length, seedStr, sameItemAt) {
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

    var isIdentity = true;
    for (var p = 0; p < length; p++) {
      var same = sameItemAt ? sameItemAt(arr[p], p) : (arr[p] === p);
      if (!same) {
        isIdentity = false;
        break;
      }
    }

    if (isIdentity) {
      var swapIdx = -1;
      for (var q = 1; q < length; q++) {
        if (!sameItemAt || !sameItemAt(arr[q], 0)) {
          swapIdx = q;
          break;
        }
      }
      if (swapIdx === -1) swapIdx = 1;
      var t0 = arr[0];
      arr[0] = arr[swapIdx];
      arr[swapIdx] = t0;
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

  function mountMatchOrder(el, rawCfg) {
    var cfg = rawCfg || {};
    var mode = cfg.mode ? String(cfg.mode).toLowerCase().trim() : '';
    if (!mode) {
      if (Array.isArray(cfg.pairs)) mode = 'match';
      else if (Array.isArray(cfg.items)) mode = 'order';
    }

    if (mode !== 'match' && mode !== 'order') {
      showErr(el, t('match.invalidConfig', null, 'Cấu hình match-order không hợp lệ (cần 2–8 cặp hoặc 2–8 mục).'));
      return;
    }

    if (mode === 'match') {
      if (!Array.isArray(cfg.pairs) || cfg.pairs.length < 2 || cfg.pairs.length > 8) {
        showErr(el, t('match.invalidConfig', null, 'Cấu hình match-order không hợp lệ (cần 2–8 cặp hoặc 2–8 mục).'));
        return;
      }
      for (var pi = 0; pi < cfg.pairs.length; pi++) {
        var pr = cfg.pairs[pi];
        if (!pr || pr.left == null || pr.right == null || String(pr.left).trim() === '' || String(pr.right).trim() === '') {
          showErr(el, t('match.invalidConfig', null, 'Cấu hình match-order không hợp lệ (cần 2–8 cặp hoặc 2–8 mục).'));
          return;
        }
      }
    } else {
      if (!Array.isArray(cfg.items) || cfg.items.length < 2 || cfg.items.length > 8) {
        showErr(el, t('match.invalidConfig', null, 'Cấu hình match-order không hợp lệ (cần 2–8 cặp hoặc 2–8 mục).'));
        return;
      }
      for (var ii = 0; ii < cfg.items.length; ii++) {
        if (cfg.items[ii] == null || String(cfg.items[ii]).trim() === '') {
          showErr(el, t('match.invalidConfig', null, 'Cấu hình match-order không hợp lệ (cần 2–8 cặp hoặc 2–8 mục).'));
          return;
        }
      }
    }

    var title = cfg.title != null ? String(cfg.title).trim() : '';
    var explanation = cfg.explanation != null ? String(cfg.explanation).trim() : '';

    el.classList.add('match-order', 'mo-' + mode, '_revealable');
    el.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'mo-wrapper';

    if (title) {
      var titleEl = document.createElement('div');
      titleEl.className = 'mo-title';
      titleEl.innerHTML = sanitize(title);
      wrapper.appendChild(titleEl);
    }

    var hintEl = document.createElement('div');
    hintEl.className = 'mo-hint';
    hintEl.textContent = mode === 'match'
      ? t('match.matchHint', null, 'Chọn một mục bên trái rồi chọn mục tương ứng bên phải')
      : t('match.orderHint', null, 'Sắp xếp các mục theo thứ tự đúng (dùng ▲/▼ hoặc bấm 2 mục để đổi chỗ)');
    wrapper.appendChild(hintEl);

    var stageEl = document.createElement('div');
    stageEl.className = 'mo-stage';
    wrapper.appendChild(stageEl);

    var controls = document.createElement('div');
    controls.className = 'mo-controls';

    var checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'mo-btn mo-check-btn';
    checkBtn.textContent = t('match.check', null, '✓ Kiểm tra');

    var retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'mo-btn mo-retry-btn';
    retryBtn.textContent = t('match.retry', null, '↻ Làm lại');

    var revealBtn = document.createElement('button');
    revealBtn.type = 'button';
    revealBtn.className = 'mo-btn mo-reveal-btn';
    revealBtn.textContent = t('match.reveal', null, '👁 Xem đáp án');

    controls.appendChild(checkBtn);
    controls.appendChild(retryBtn);
    controls.appendChild(revealBtn);
    wrapper.appendChild(controls);

    var resultEl = document.createElement('div');
    resultEl.className = 'mo-result';
    resultEl.style.display = 'none';
    wrapper.appendChild(resultEl);

    var expEl = document.createElement('div');
    expEl.className = 'mo-explanation';
    if (explanation) {
      expEl.innerHTML = sanitize(explanation);
    }
    wrapper.appendChild(expEl);

    el.appendChild(wrapper);

    if (mode === 'match') {
      mountMatchMode(el, cfg.pairs, explanation, stageEl, checkBtn, retryBtn, revealBtn, resultEl, expEl);
    } else {
      mountOrderMode(el, cfg.items, explanation, stageEl, checkBtn, retryBtn, revealBtn, resultEl, expEl);
    }

    renderMath(el);
  }

  function mountMatchMode(el, rawPairs, explanation, stageEl, checkBtn, retryBtn, revealBtn, resultEl, expEl) {
    var pairs = rawPairs.map(function (p) {
      return { left: String(p.left), right: String(p.right) };
    });
    var n = pairs.length;
    var seedBase = pairs.map(function (p) { return p.left + '=>' + p.right; }).join('|');
    var rightOrder = shuffleNonIdentity(n, seedBase, function (origIdx, slot) {
      return pairs[origIdx].right === pairs[slot].right;
    });

    var links = new Array(n);
    for (var li = 0; li < n; li++) links[li] = null;
    var activeLeft = null;
    var checked = false;
    var revealed = false;

    var grid = document.createElement('div');
    grid.className = 'mo-match-grid';
    var leftCol = document.createElement('div');
    leftCol.className = 'mo-col mo-col-left';
    var rightCol = document.createElement('div');
    rightCol.className = 'mo-col mo-col-right';

    var leftBtns = [];
    var leftBadges = [];
    var rightBtns = [];
    var rightBadges = [];

    for (var i = 0; i < n; i++) {
      (function (leftIdx) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mo-item mo-left-item';
        btn.dataset.index = String(leftIdx);
        btn.setAttribute('aria-label', t('match.leftItemAria', {
          index: leftIdx + 1,
          label: stripText(pairs[leftIdx].left)
        }, 'Mục trái ' + (leftIdx + 1) + ': ' + stripText(pairs[leftIdx].left)));

        var badge = document.createElement('span');
        badge.className = 'mo-badge mo-badge-left';
        badge.textContent = String(leftIdx + 1);

        var txt = document.createElement('span');
        txt.className = 'mo-item-text';
        txt.innerHTML = sanitize(pairs[leftIdx].left);

        btn.appendChild(badge);
        btn.appendChild(txt);
        btn.addEventListener('click', function () {
          if (checked || revealed) return;
          if (activeLeft === leftIdx) {
            activeLeft = null;
          } else if (links[leftIdx] !== null) {
            links[leftIdx] = null;
            activeLeft = leftIdx;
          } else {
            activeLeft = leftIdx;
          }
          syncUI();
        });

        leftCol.appendChild(btn);
        leftBtns.push(btn);
        leftBadges.push(badge);
      })(i);
    }

    for (var s = 0; s < n; s++) {
      (function (slot) {
        var origIdx = rightOrder[slot];
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mo-item mo-right-item';
        btn.dataset.slot = String(slot);
        btn.setAttribute('aria-label', t('match.rightItemAria', {
          index: slot + 1,
          label: stripText(pairs[origIdx].right)
        }, 'Mục phải ' + (slot + 1) + ': ' + stripText(pairs[origIdx].right)));

        var badge = document.createElement('span');
        badge.className = 'mo-badge mo-badge-right mo-badge-empty';
        badge.textContent = '?';

        var txt = document.createElement('span');
        txt.className = 'mo-item-text';
        txt.innerHTML = sanitize(pairs[origIdx].right);

        btn.appendChild(badge);
        btn.appendChild(txt);
        btn.addEventListener('click', function () {
          if (checked || revealed) return;
          var prevLeft = links.indexOf(slot);
          if (activeLeft !== null) {
            if (prevLeft !== -1) links[prevLeft] = null;
            links[activeLeft] = slot;
            activeLeft = null;
          } else if (prevLeft !== -1) {
            links[prevLeft] = null;
          }
          syncUI();
        });

        rightCol.appendChild(btn);
        rightBtns.push(btn);
        rightBadges.push(badge);
      })(s);
    }

    grid.appendChild(leftCol);
    grid.appendChild(rightCol);
    stageEl.appendChild(grid);

    function clearStatusClasses() {
      for (var k = 0; k < n; k++) {
        leftBtns[k].classList.remove('mo-correct', 'mo-wrong');
        rightBtns[k].classList.remove('mo-correct', 'mo-wrong');
      }
    }

    function syncUI() {
      var slotToLeft = new Array(n);
      for (var k = 0; k < n; k++) slotToLeft[k] = -1;
      for (var li2 = 0; li2 < n; li2++) {
        if (links[li2] !== null) slotToLeft[links[li2]] = li2;
      }

      for (var i2 = 0; i2 < n; i2++) {
        var lBtn = leftBtns[i2];
        var isSel = activeLeft === i2;
        var isPaired = links[i2] !== null;
        lBtn.classList.toggle('mo-selected', isSel);
        lBtn.classList.toggle('mo-paired', isPaired);
        lBtn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
        leftBadges[i2].classList.toggle('mo-badge-linked', isPaired);
      }

      for (var s2 = 0; s2 < n; s2++) {
        var rBtn = rightBtns[s2];
        var rBadge = rightBadges[s2];
        var owner = slotToLeft[s2];
        var rPaired = owner !== -1;
        rBtn.classList.toggle('mo-paired', rPaired);
        rBadge.classList.toggle('mo-badge-empty', !rPaired);
        rBadge.classList.toggle('mo-badge-linked', rPaired);
        rBadge.textContent = rPaired ? String(owner + 1) : '?';
      }

      checkBtn.disabled = checked || revealed;
    }

    function grade() {
      if (checked || revealed) return;
      checked = true;
      activeLeft = null;
      syncUI();
      clearStatusClasses();

      var score = 0;
      var slotSeen = new Array(n);
      for (var k = 0; k < n; k++) slotSeen[k] = false;

      for (var i2 = 0; i2 < n; i2++) {
        var slot = links[i2];
        var isOk = false;
        if (slot !== null) {
          slotSeen[slot] = true;
          isOk = rightOrder[slot] === i2 || pairs[rightOrder[slot]].right === pairs[i2].right;
        }
        leftBtns[i2].classList.add(isOk ? 'mo-correct' : 'mo-wrong');
        if (slot !== null) {
          rightBtns[slot].classList.add(isOk ? 'mo-correct' : 'mo-wrong');
        }
        if (isOk) score++;
      }

      for (var s2 = 0; s2 < n; s2++) {
        if (!slotSeen[s2]) {
          rightBtns[s2].classList.add('mo-wrong');
        }
      }

      resultEl.style.display = 'block';
      if (score === n) {
        resultEl.className = 'mo-result mo-result-correct';
        resultEl.textContent = t('match.correct', { score: score, total: n }, '✓ Chính xác hoàn toàn! (' + score + '/' + n + ')');
        if (explanation) expEl.classList.add('visible');
      } else {
        resultEl.className = 'mo-result mo-result-wrong';
        resultEl.textContent = t('match.wrong', { score: score, total: n }, '✗ Đúng ' + score + '/' + n + ' — hãy kiểm tra lại các mục đánh dấu đỏ.');
      }
    }

    function reset() {
      checked = false;
      revealed = false;
      activeLeft = null;
      for (var k = 0; k < n; k++) links[k] = null;
      clearStatusClasses();
      resultEl.style.display = 'none';
      expEl.classList.remove('visible');
      syncUI();
    }

    function reveal() {
      if (revealed) return;
      revealed = true;
      checked = true;
      activeLeft = null;
      for (var i2 = 0; i2 < n; i2++) {
        var slot = rightOrder.indexOf(i2);
        links[i2] = slot;
      }
      syncUI();
      clearStatusClasses();
      for (var k = 0; k < n; k++) {
        leftBtns[k].classList.add('mo-correct');
        rightBtns[k].classList.add('mo-correct');
      }
      resultEl.style.display = 'block';
      resultEl.className = 'mo-result mo-result-correct';
      resultEl.textContent = t('match.revealed', { total: n }, 'Đáp án đúng (' + n + '/' + n + ')');
      if (explanation) expEl.classList.add('visible');
    }

    checkBtn.addEventListener('click', grade);
    retryBtn.addEventListener('click', reset);
    revealBtn.addEventListener('click', reveal);
    el._widgetReveal = reveal;
    syncUI();
  }

  function mountOrderMode(el, rawItems, explanation, stageEl, checkBtn, retryBtn, revealBtn, resultEl, expEl) {
    var items = rawItems.map(function (it) { return String(it); });
    var n = items.length;
    var seedBase = items.join('|');
    var attempt = 0;
    var order = shuffleNonIdentity(n, seedBase, function (origIdx, pos) {
      return items[origIdx] === items[pos];
    });
    var swapIdx = null;
    var checked = false;
    var revealed = false;

    var listEl = document.createElement('div');
    listEl.className = 'mo-order-list';
    stageEl.appendChild(listEl);

    function renderRows() {
      listEl.innerHTML = '';
      for (var pos = 0; pos < n; pos++) {
        (function (rowPos) {
          var origIdx = order[rowPos];
          var row = document.createElement('div');
          row.className = 'mo-order-row';
          row.dataset.pos = String(rowPos);
          row.dataset.origIndex = String(origIdx);

          if (checked || revealed) {
            var isOk = origIdx === rowPos || items[origIdx] === items[rowPos];
            row.classList.add(isOk ? 'mo-correct' : 'mo-wrong');
          }

          var badge = document.createElement('span');
          badge.className = 'mo-badge';
          badge.textContent = String(rowPos + 1);

          var itemBtn = document.createElement('button');
          itemBtn.type = 'button';
          itemBtn.className = 'mo-item mo-order-item';
          if (swapIdx === rowPos) itemBtn.classList.add('mo-selected');
          itemBtn.setAttribute('aria-pressed', swapIdx === rowPos ? 'true' : 'false');

          var txt = document.createElement('span');
          txt.className = 'mo-item-text';
          txt.innerHTML = sanitize(items[origIdx]);
          itemBtn.appendChild(txt);

          itemBtn.addEventListener('click', function () {
            if (checked || revealed) return;
            if (swapIdx === null) {
              swapIdx = rowPos;
            } else if (swapIdx === rowPos) {
              swapIdx = null;
            } else {
              var tVal = order[swapIdx];
              order[swapIdx] = order[rowPos];
              order[rowPos] = tVal;
              swapIdx = null;
            }
            renderRows();
          });

          var moveWrap = document.createElement('div');
          moveWrap.className = 'mo-order-btns';

          var upBtn = document.createElement('button');
          upBtn.type = 'button';
          upBtn.className = 'mo-move-btn mo-move-up';
          upBtn.textContent = '▲';
          upBtn.setAttribute('aria-label', t('match.moveUp', null, 'Di chuyển lên'));
          upBtn.disabled = rowPos === 0 || checked || revealed;
          upBtn.addEventListener('click', function (ev) {
            if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
            if (checked || revealed || rowPos === 0) return;
            var prevVal = order[rowPos - 1];
            order[rowPos - 1] = order[rowPos];
            order[rowPos] = prevVal;
            swapIdx = null;
            renderRows();
          });

          var downBtn = document.createElement('button');
          downBtn.type = 'button';
          downBtn.className = 'mo-move-btn mo-move-down';
          downBtn.textContent = '▼';
          downBtn.setAttribute('aria-label', t('match.moveDown', null, 'Di chuyển xuống'));
          downBtn.disabled = rowPos === n - 1 || checked || revealed;
          downBtn.addEventListener('click', function (ev) {
            if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
            if (checked || revealed || rowPos === n - 1) return;
            var nextVal = order[rowPos + 1];
            order[rowPos + 1] = order[rowPos];
            order[rowPos] = nextVal;
            swapIdx = null;
            renderRows();
          });

          moveWrap.appendChild(upBtn);
          moveWrap.appendChild(downBtn);

          row.appendChild(badge);
          row.appendChild(itemBtn);
          row.appendChild(moveWrap);
          listEl.appendChild(row);
        })(pos);
      }

      checkBtn.disabled = checked || revealed;
      renderMath(listEl);
    }

    function grade() {
      if (checked || revealed) return;
      checked = true;
      swapIdx = null;
      var score = 0;
      for (var p = 0; p < n; p++) {
        if (order[p] === p || items[order[p]] === items[p]) score++;
      }
      renderRows();
      resultEl.style.display = 'block';
      if (score === n) {
        resultEl.className = 'mo-result mo-result-correct';
        resultEl.textContent = t('match.correct', { score: score, total: n }, '✓ Chính xác hoàn toàn! (' + score + '/' + n + ')');
        if (explanation) expEl.classList.add('visible');
      } else {
        resultEl.className = 'mo-result mo-result-wrong';
        resultEl.textContent = t('match.wrong', { score: score, total: n }, '✗ Đúng ' + score + '/' + n + ' — hãy kiểm tra lại các mục đánh dấu đỏ.');
      }
    }

    function reset() {
      attempt++;
      checked = false;
      revealed = false;
      swapIdx = null;
      order = shuffleNonIdentity(n, seedBase + '#' + attempt, function (origIdx, pos) {
        return items[origIdx] === items[pos];
      });
      resultEl.style.display = 'none';
      expEl.classList.remove('visible');
      renderRows();
    }

    function reveal() {
      if (revealed) return;
      revealed = true;
      checked = true;
      swapIdx = null;
      for (var p = 0; p < n; p++) order[p] = p;
      renderRows();
      resultEl.style.display = 'block';
      resultEl.className = 'mo-result mo-result-correct';
      resultEl.textContent = t('match.revealed', { total: n }, 'Đáp án đúng (' + n + '/' + n + ')');
      if (explanation) expEl.classList.add('visible');
    }

    checkBtn.addEventListener('click', grade);
    retryBtn.addEventListener('click', reset);
    revealBtn.addEventListener('click', reveal);
    el._widgetReveal = reveal;
    renderRows();
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('match-order', {
      mount: mountMatchOrder,
      meta: {
        group: 'universal',
        title: 'Ghép cặp & Sắp xếp thứ tự (Match / Order)',
        description: 'Bài tập tương tác ghép cặp hai cột (match) hoặc sắp xếp trình tự (order) cho mọi môn học.',
        schema: {
          mode: {
            type: 'string',
            enum: ['match', 'order'],
            default: 'match',
            description: 'Chế độ bài tập: ghép cặp (match) hoặc sắp xếp thứ tự (order).'
          },
          title: {
            type: 'string',
            description: 'Tiêu đề ngắn gọn cho bài tập (tuỳ chọn).'
          },
          pairs: {
            type: 'array',
            items: 'object',
            description: 'Danh sách 2–8 cặp { left, right } khi mode="match".'
          },
          items: {
            type: 'array',
            items: 'string',
            description: 'Danh sách 2–8 mục theo thứ tự chuẩn khi mode="order".'
          },
          explanation: {
            type: 'string',
            default: '',
            description: 'Giải thích hiển thị khi hoàn thành đúng hoặc nhấn Xem đáp án (R).'
          }
        },
        configExample: {
          mode: 'match',
          title: 'Ghép đại lượng với đơn vị SI',
          pairs: [
            { left: 'Lực', right: 'Newton (N)' },
            { left: 'Công suất', right: 'Watt (W)' },
            { left: 'Điện trở', right: 'Ohm (Ω)' }
          ],
          explanation: '1 N = 1 kg·m/s², 1 W = 1 J/s, 1 Ω = 1 V/A.'
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
