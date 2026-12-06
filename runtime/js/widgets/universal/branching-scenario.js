/**
 * BranchingScenario (v6.0) - Interactive decision-tree / case-study scenario widget.
 * Supports breadcrumb history navigation, choice feedback banners, styled outcome cards
 * (optimal / acceptable / risk / end), Back/Restart controls, HTML sanitization, KaTeX,
 * and safe R-key _widgetReveal hint.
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

  function getOutcomeInfo(outcome) {
    var kind = String(outcome || 'end').toLowerCase().trim();
    switch (kind) {
      case 'optimal':
        return { cls: 'bs-outcome-optimal', label: t('scenario.outcomeOptimal', null, '✓ Kết quả tối ưu') };
      case 'acceptable':
        return { cls: 'bs-outcome-acceptable', label: t('scenario.outcomeAcceptable', null, '≈ Kết quả chấp nhận được') };
      case 'risk':
        return { cls: 'bs-outcome-risk', label: t('scenario.outcomeRisk', null, '⚠ Rủi ro / Cần cân nhắc') };
      default:
        return { cls: 'bs-outcome-end', label: t('scenario.outcomeEnd', null, '■ Kết thúc tình huống') };
    }
  }

  function findOptimalHint(nodes, startId) {
    var visited = Object.create(null);
    var queue = [{ id: startId, path: [] }];
    visited[startId] = true;
    var outcomeCount = 0;

    while (queue.length > 0) {
      var cur = queue.shift();
      var node = nodes[cur.id];
      if (!node || typeof node !== 'object') continue;
      var choices = Array.isArray(node.choices) ? node.choices : [];
      var isEnd = Boolean(node.outcome) || choices.length === 0;
      if (isEnd) {
        outcomeCount++;
        if (String(node.outcome || '').toLowerCase().trim() === 'optimal') {
          return { found: true, path: cur.path, outcomeCount: outcomeCount };
        }
      }
      for (var i = 0; i < choices.length; i++) {
        var ch = choices[i];
        if (!ch || !ch.next || !hasOwn(nodes, ch.next)) continue;
        if (!visited[ch.next]) {
          visited[ch.next] = true;
          queue.push({
            id: ch.next,
            path: cur.path.concat([stripText(ch.label || ch.next)])
          });
        }
      }
    }

    return { found: false, path: [], outcomeCount: outcomeCount };
  }

  function mountBranchingScenario(el, rawCfg) {
    var cfg = rawCfg || {};
    var nodes = cfg.nodes;
    if (!nodes || typeof nodes !== 'object' || Array.isArray(nodes)) {
      showErr(el, t('scenario.invalidConfig', null, 'Cấu hình branching-scenario thiếu start hoặc node không hợp lệ.'));
      return;
    }

    var startId = cfg.start != null && String(cfg.start).trim() !== ''
      ? String(cfg.start).trim()
      : (hasOwn(nodes, 'start') ? 'start' : '');

    if (!startId || !hasOwn(nodes, startId) || !nodes[startId] || typeof nodes[startId] !== 'object') {
      showErr(el, t('scenario.invalidConfig', null, 'Cấu hình branching-scenario thiếu start hoặc node không hợp lệ.'));
      return;
    }

    var title = cfg.title != null ? String(cfg.title).trim() : '';

    el.classList.add('branching-scenario', '_revealable');
    el.innerHTML = '';

    var wrapper = document.createElement('div');
    wrapper.className = 'bs-wrapper';

    if (title) {
      var titleEl = document.createElement('div');
      titleEl.className = 'bs-title';
      titleEl.innerHTML = sanitize(title);
      wrapper.appendChild(titleEl);
    }

    var breadcrumbsEl = document.createElement('div');
    breadcrumbsEl.className = 'bs-breadcrumbs';
    wrapper.appendChild(breadcrumbsEl);

    var feedbackEl = document.createElement('div');
    feedbackEl.className = 'bs-feedback';
    feedbackEl.style.display = 'none';
    wrapper.appendChild(feedbackEl);

    var nodeEl = document.createElement('div');
    nodeEl.className = 'bs-node';
    wrapper.appendChild(nodeEl);

    var hintEl = document.createElement('div');
    hintEl.className = 'bs-reveal-hint';
    hintEl.style.display = 'none';
    wrapper.appendChild(hintEl);

    var controlsEl = document.createElement('div');
    controlsEl.className = 'bs-controls';

    var backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'bs-btn bs-back-btn';
    backBtn.textContent = t('scenario.back', null, '← Quay lại');

    var restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'bs-btn bs-restart-btn';
    restartBtn.textContent = t('scenario.restart', null, '↺ Bắt đầu lại');

    controlsEl.appendChild(backBtn);
    controlsEl.appendChild(restartBtn);
    wrapper.appendChild(controlsEl);

    el.appendChild(wrapper);

    var history = [{ nodeId: startId, feedback: null }];
    var hintShown = false;

    function render() {
      var currentEntry = history[history.length - 1];
      var node = nodes[currentEntry.nodeId];

      // 1. Breadcrumbs
      breadcrumbsEl.innerHTML = '';
      for (var h = 0; h < history.length; h++) {
        (function (stepIdx) {
          var entry = history[stepIdx];
          var hNode = nodes[entry.nodeId] || {};
          var labelText = hNode.badge
            ? stripText(hNode.badge)
            : t('scenario.step', { index: stepIdx + 1 }, 'Bước ' + (stepIdx + 1));

          var crumb = document.createElement('button');
          crumb.type = 'button';
          crumb.className = stepIdx === history.length - 1 ? 'bs-crumb bs-crumb-active' : 'bs-crumb';
          crumb.textContent = labelText;
          crumb.disabled = stepIdx === history.length - 1;
          crumb.addEventListener('click', function () {
            if (stepIdx < history.length - 1) {
              history = history.slice(0, stepIdx + 1);
              render();
            }
          });
          breadcrumbsEl.appendChild(crumb);

          if (stepIdx < history.length - 1) {
            var sep = document.createElement('span');
            sep.className = 'bs-crumb-sep';
            sep.textContent = '›';
            breadcrumbsEl.appendChild(sep);
          }
        })(h);
      }

      // 2. Previous choice feedback banner
      if (currentEntry.feedback) {
        feedbackEl.style.display = 'block';
        feedbackEl.innerHTML = sanitize(currentEntry.feedback);
      } else {
        feedbackEl.style.display = 'none';
        feedbackEl.innerHTML = '';
      }

      // 3. Current node card
      nodeEl.innerHTML = '';
      if (!node || typeof node !== 'object') {
        var errDiv = document.createElement('div');
        errDiv.className = 'widget-error';
        errDiv.textContent = t('scenario.invalidConfig', null, 'Cấu hình branching-scenario thiếu start hoặc node không hợp lệ.');
        nodeEl.appendChild(errDiv);
      } else {
        if (node.badge) {
          var badgeEl = document.createElement('div');
          badgeEl.className = 'bs-node-badge';
          badgeEl.innerHTML = sanitize(node.badge);
          nodeEl.appendChild(badgeEl);
        }

        var textEl = document.createElement('div');
        textEl.className = 'bs-node-text';
        textEl.innerHTML = sanitize(node.text || '');
        nodeEl.appendChild(textEl);

        var choices = Array.isArray(node.choices) ? node.choices : [];
        var isOutcome = Boolean(node.outcome) || choices.length === 0;

        if (isOutcome) {
          var outInfo = getOutcomeInfo(node.outcome);
          var outCard = document.createElement('div');
          outCard.className = 'bs-outcome ' + outInfo.cls;
          outCard.textContent = outInfo.label;
          nodeEl.appendChild(outCard);
        } else {
          var choicesBox = document.createElement('div');
          choicesBox.className = 'bs-choices';
          for (var c = 0; c < choices.length; c++) {
            (function (choice) {
              if (!choice) return;
              var btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'bs-choice-btn';
              btn.innerHTML = sanitize(choice.label || '');
              btn.addEventListener('click', function () {
                if (!choice.next || !hasOwn(nodes, choice.next)) {
                  showErr(nodeEl, t('scenario.invalidConfig', null, 'Cấu hình branching-scenario thiếu start hoặc node không hợp lệ.'));
                  return;
                }
                history.push({
                  nodeId: String(choice.next),
                  feedback: choice.feedback != null && String(choice.feedback).trim() !== '' ? String(choice.feedback) : null
                });
                render();
              });
              choicesBox.appendChild(btn);
            })(choices[c]);
          }
          nodeEl.appendChild(choicesBox);
        }
      }

      // 4. Controls
      backBtn.disabled = history.length <= 1;
      restartBtn.disabled = history.length <= 1;

      renderMath(wrapper);
    }

    backBtn.addEventListener('click', function () {
      if (history.length <= 1) return;
      history.pop();
      render();
    });

    restartBtn.addEventListener('click', function () {
      history = [{ nodeId: startId, feedback: null }];
      hintShown = false;
      hintEl.style.display = 'none';
      hintEl.textContent = '';
      render();
    });

    el._widgetReveal = function () {
      if (hintShown) return;
      hintShown = true;
      var info = findOptimalHint(nodes, startId);
      hintEl.style.display = 'block';
      if (info.found && info.path.length > 0) {
        hintEl.textContent = t('scenario.revealHint', { hint: info.path.join(' → ') }, 'Gợi ý nhánh tối ưu: ' + info.path.join(' → '));
      } else {
        hintEl.textContent = t('scenario.noOptimalHint', { count: info.outcomeCount }, 'Tình huống có ' + info.outcomeCount + ' nút kết thúc để khám phá.');
      }
    };

    render();
  }

  if (root.EduWidgets && typeof root.EduWidgets.register === 'function') {
    root.EduWidgets.register('branching-scenario', {
      mount: mountBranchingScenario,
      meta: {
        group: 'universal',
        title: 'Tình huống phân nhánh (Branching Scenario)',
        description: 'Cây quyết định tương tác theo từng bước với phản hồi lựa chọn, dấu vết hành trình và thẻ kết quả.',
        schema: {
          title: {
            type: 'string',
            description: 'Tiêu đề tình huống (tuỳ chọn).'
          },
          start: {
            type: 'string',
            required: true,
            description: 'ID của nút khởi đầu trong object nodes.'
          },
          nodes: {
            type: 'object',
            required: true,
            description: 'Bản đồ nút { [id]: { text, badge?, choices?: [{ label, next, feedback? }], outcome?: "optimal"|"acceptable"|"risk"|"end" } }.'
          }
        },
        configExample: {
          title: 'Xử lý sự cố máy chủ web',
          start: 's1',
          nodes: {
            s1: {
              badge: 'Triệu chứng',
              text: 'API trả về lỗi 502 Bad Gateway sau khi triển khai bản mới.',
              choices: [
                { label: 'Kiểm tra log container & healthcheck', next: 's2_ok', feedback: 'Phát hiện cổng lắng nghe bị sai cấu hình.' },
                { label: 'Khởi động lại toàn bộ database', next: 's2_risk', feedback: 'Gây gián đoạn thêm cho các dịch vụ khác.' }
              ]
            },
            s2_ok: { badge: 'Kết thúc', text: 'Sửa cổng healthcheck và khôi phục 100% lưu lượng.', outcome: 'optimal' },
            s2_risk: { badge: 'Kết thúc', text: 'Downtime kéo dài vì khởi động lại nhầm thành phần.', outcome: 'risk' }
          }
        }
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
