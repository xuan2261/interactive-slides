/**
 * EduWidgets Registry - Unified, collision-free widget registry & lifecycle manager.
 * Supports canonical `<div data-widget="name" data-config='{...}'>` and legacy class adapters.
 * Never throws uncaught errors across widgets: each mount is isolated with try/catch.
 */
(function (root) {
  'use strict';

  var registry = root.EduWidgets && root.EduWidgets._isV5 ? root.EduWidgets : {
    _isV5: true,
    _widgets: {},
    _mounted: new WeakSet(),

    i18n: {
      vi: {
        'registry.unregistered': 'Widget chưa được đăng ký: "{name}"',
        'registry.invalidJson': 'Lỗi JSON trong data-config của "{name}": {error}',
        'registry.mountError': 'Lỗi khởi tạo widget "{name}": {error}',
        'quiz.true': 'Đúng',
        'quiz.false': 'Sai',
        'quiz.placeholder': 'Nhập đáp án...',
        'quiz.inputAria': 'Nhập câu trả lời',
        'quiz.check': 'Kiểm tra',
        'quiz.clozeCheck': 'Kiểm tra tất cả',
        'quiz.clozeBlankAria': 'Ô trống {index}',
        'quiz.answerSuffix': ' (Đáp án: {answer})',
        'quiz.correct': '✓ Chính xác!',
        'quiz.wrong': '✗ Chưa đúng!',
        'quiz.retry': '↻ Làm lại',
        'picker.rangeLabel': 'Sĩ số: từ 1 đến ',
        'picker.maxAria': 'Sĩ số tối đa',
        'picker.itemsLabel': 'Danh sách ({count}):',
        'picker.spin': '🎲 QUAY SỐ',
        'picker.spinItems': '🎲 CHỌN NGẪU NHIÊN',
        'picker.reset': '↺ Đặt lại',
        'picker.history': 'Đã chọn ({picked}/{total}): {list}',
        'picker.done': '✓ Hết!',
        'picker.unit': 'học viên',
        'picker.itemUnit': 'mục',
        'picker.exhausted': 'Đã quay hết {total} {unit} — bấm Đặt lại để quay vòng mới.',
        'match.matchHint': 'Chọn một mục bên trái rồi chọn mục tương ứng bên phải',
        'match.orderHint': 'Sắp xếp các mục theo thứ tự đúng (dùng ▲/▼ hoặc bấm 2 mục để đổi chỗ)',
        'match.check': '✓ Kiểm tra',
        'match.retry': '↻ Làm lại',
        'match.reveal': '👁 Xem đáp án',
        'match.correct': '✓ Chính xác hoàn toàn! ({score}/{total})',
        'match.wrong': '✗ Đúng {score}/{total} — hãy kiểm tra lại các mục đánh dấu đỏ.',
        'match.revealed': 'Đáp án đúng ({total}/{total})',
        'match.moveUp': 'Di chuyển lên',
        'match.moveDown': 'Di chuyển xuống',
        'match.leftItemAria': 'Mục trái {index}: {label}',
        'match.rightItemAria': 'Mục phải {index}: {label}',
        'match.invalidConfig': 'Cấu hình match-order không hợp lệ (cần 2–8 cặp hoặc 2–8 mục).',
        'hotspot.explored': 'Đã khám phá: {count}/{total}',
        'hotspot.promptExplore': 'Bấm vào các điểm đánh dấu trên hình để xem chi tiết.',
        'hotspot.promptQuiz': 'Tìm vị trí ({current}/{total}): {label}',
        'hotspot.quizCorrect': '✓ Chính xác! "{label}"',
        'hotspot.quizWrong': '✗ Chưa đúng (đó là "{clicked}"). Hãy tìm: {target}',
        'hotspot.quizDone': '✓ Hoàn thành! Điểm: {score}/{total}',
        'hotspot.quizRevealed': 'Đã hiển thị toàn bộ {total} điểm đánh dấu.',
        'hotspot.retry': '↻ Làm lại',
        'hotspot.reveal': '👁 Xem đáp án',
        'hotspot.missingVisual': 'Thiếu hình ảnh/SVG hoặc danh sách hotspots cho diagram-hotspot.',
        'scenario.back': '← Quay lại',
        'scenario.restart': '↺ Bắt đầu lại',
        'scenario.outcomeOptimal': '✓ Kết quả tối ưu',
        'scenario.outcomeAcceptable': '≈ Kết quả chấp nhận được',
        'scenario.outcomeRisk': '⚠ Rủi ro / Cần cân nhắc',
        'scenario.outcomeEnd': '■ Kết thúc tình huống',
        'scenario.step': 'Bước {index}',
        'scenario.revealHint': 'Gợi ý nhánh tối ưu: {hint}',
        'scenario.noOptimalHint': 'Tình huống có {count} nút kết thúc để khám phá.',
        'scenario.invalidConfig': 'Cấu hình branching-scenario thiếu start hoặc node không hợp lệ.',
        'plot.reset': '↺ Đặt lại',
        'plot.missingMathExpr': 'Thiếu thư viện EduMathExpr cho parametric-plot.',
        'plot.invalidConfig': 'Cấu hình parametric-plot không hợp lệ: {error}',
        'toolbar.theme': 'Chuyển sáng/tối',
        'toolbar.fullscreen': 'Toàn màn hình',
        'toolbar.fontUp': 'Tăng cỡ chữ (tối đa 56px)',
        'toolbar.fontDown': 'Giảm cỡ chữ (tối thiểu 20px)',
        'controls.pen': 'Bật/tắt bút ghi chú trên slide (C)',
        'controls.chalkboard': 'Bật/tắt bảng đen (B)'
      },
      en: {
        'registry.unregistered': 'Unregistered widget: "{name}"',
        'registry.invalidJson': 'JSON error in data-config for "{name}": {error}',
        'registry.mountError': 'Failed to initialize widget "{name}": {error}',
        'quiz.true': 'True',
        'quiz.false': 'False',
        'quiz.placeholder': 'Enter your answer...',
        'quiz.inputAria': 'Enter answer',
        'quiz.check': 'Check',
        'quiz.clozeCheck': 'Check all',
        'quiz.clozeBlankAria': 'Blank {index}',
        'quiz.answerSuffix': ' (Answer: {answer})',
        'quiz.correct': '✓ Correct!',
        'quiz.wrong': '✗ Incorrect!',
        'quiz.retry': '↻ Retry',
        'picker.rangeLabel': 'Range: 1 to ',
        'picker.maxAria': 'Maximum number',
        'picker.itemsLabel': 'List ({count}):',
        'picker.spin': '🎲 PICK NUMBER',
        'picker.spinItems': '🎲 PICK RANDOM',
        'picker.reset': '↺ Reset',
        'picker.history': 'Picked ({picked}/{total}): {list}',
        'picker.done': '✓ Done!',
        'picker.unit': 'participants',
        'picker.itemUnit': 'items',
        'picker.exhausted': 'Picked all {total} {unit} — click Reset for a new round.',
        'match.matchHint': 'Select an item on the left, then click its match on the right',
        'match.orderHint': 'Arrange items in the right order (use ▲/▼ or click two items to swap)',
        'match.check': '✓ Check',
        'match.retry': '↻ Retry',
        'match.reveal': '👁 Reveal',
        'match.correct': '✓ All correct! ({score}/{total})',
        'match.wrong': '✗ {score}/{total} correct — review the highlighted items.',
        'match.revealed': 'Correct answer ({total}/{total})',
        'match.moveUp': 'Move up',
        'match.moveDown': 'Move down',
        'match.leftItemAria': 'Left item {index}: {label}',
        'match.rightItemAria': 'Right item {index}: {label}',
        'match.invalidConfig': 'Invalid match-order config (expected 2–8 pairs or 2–8 items).',
        'hotspot.explored': 'Explored: {count}/{total}',
        'hotspot.promptExplore': 'Click any marker on the diagram to inspect details.',
        'hotspot.promptQuiz': 'Locate ({current}/{total}): {label}',
        'hotspot.quizCorrect': '✓ Correct! "{label}"',
        'hotspot.quizWrong': '✗ Not quite (that is "{clicked}"). Find: {target}',
        'hotspot.quizDone': '✓ Completed! Score: {score}/{total}',
        'hotspot.quizRevealed': 'Showing all {total} markers.',
        'hotspot.retry': '↻ Retry',
        'hotspot.reveal': '👁 Reveal',
        'hotspot.missingVisual': 'Missing image/SVG visual or hotspots list for diagram-hotspot.',
        'scenario.back': '← Back',
        'scenario.restart': '↺ Restart',
        'scenario.outcomeOptimal': '✓ Optimal outcome',
        'scenario.outcomeAcceptable': '≈ Acceptable outcome',
        'scenario.outcomeRisk': '⚠ Risky / Suboptimal',
        'scenario.outcomeEnd': '■ Scenario end',
        'scenario.step': 'Step {index}',
        'scenario.revealHint': 'Optimal path hint: {hint}',
        'scenario.noOptimalHint': 'Scenario has {count} outcome nodes to explore.',
        'scenario.invalidConfig': 'Invalid branching-scenario config: missing start or target node.',
        'plot.reset': '↺ Reset',
        'plot.missingMathExpr': 'Missing EduMathExpr parser for parametric-plot.',
        'plot.invalidConfig': 'Invalid parametric-plot config: {error}',
        'toolbar.theme': 'Toggle light/dark theme',
        'toolbar.fullscreen': 'Fullscreen',
        'toolbar.fontUp': 'Increase font size (max 56px)',
        'toolbar.fontDown': 'Decrease font size (min 20px)',
        'controls.pen': 'Toggle slide annotation pen (C)',
        'controls.chalkboard': 'Toggle chalkboard (B)'
      }
    },

    /** Resolve active UI language from <html lang="..."> ('en*' -> 'en', otherwise 'vi') */
    getLang: function () {
      var lang = '';
      if (typeof document !== 'undefined' && document && document.documentElement) {
        if (typeof document.documentElement.lang === 'string' && document.documentElement.lang) {
          lang = document.documentElement.lang;
        } else if (typeof document.documentElement.getAttribute === 'function') {
          lang = document.documentElement.getAttribute('lang') || '';
        }
      }
      return String(lang || '').trim().toLowerCase().indexOf('en') === 0 ? 'en' : 'vi';
    },

    /** Translate an i18n key with optional `{var}` interpolation */
    t: function (key, vars) {
      var lang = this.getLang();
      var dict = (this.i18n && this.i18n[lang]) || (this.i18n && this.i18n.vi) || {};
      var str;
      if (Object.prototype.hasOwnProperty.call(dict, key)) {
        str = dict[key];
      } else if (this.i18n && this.i18n.vi && Object.prototype.hasOwnProperty.call(this.i18n.vi, key)) {
        str = this.i18n.vi[key];
      } else {
        str = key;
      }
      if (vars && typeof vars === 'object') {
        str = String(str).replace(/\{([a-zA-Z0-9_]+)\}/g, function (full, name) {
          return Object.prototype.hasOwnProperty.call(vars, name) && vars[name] != null
            ? String(vars[name])
            : full;
        });
      }
      return str;
    },

    /**
     * Register a widget engine.
     * @param {string} name Canonical widget ID (kebab-case, e.g. 'kmap', 'quiz')
     * @param {object} spec { mount(el, config), legacySelector?, parseLegacy?(el), meta: { group, title, description, schema } }
     */
    register: function (name, spec) {
      if (!name || !spec || typeof spec.mount !== 'function') {
        throw new Error('EduWidgets.register requires (name, { mount })');
      }
      this._widgets[name] = Object.assign({ name: name }, spec);
    },

    has: function (name) {
      return Object.prototype.hasOwnProperty.call(this._widgets, name);
    },

    list: function () {
      return Object.keys(this._widgets).sort();
    },

    getMeta: function (name) {
      return this._widgets[name] ? this._widgets[name].meta || null : null;
    },

    /** Escape plain text safely for HTML insertion */
    escapeHTML: function (str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    /**
     * Sanitize pedagogical rich HTML for safe innerHTML rendering.
     * Strips <script>, <style>, <iframe>, <object>, <embed>, event attributes (on*),
     * and javascript: URLs; allows ONLY safe inline tags:
     * span (with class="over" only), sub, sup, code, mark, kbd, strong, b, em, i, br.
     */
    sanitizeRichHTML: function (html) {
      var input = String(html == null ? '' : html);
      if (!input) return '';

      var self = this;
      var ALLOWED_TAGS = {
        span: true, sub: true, sup: true, code: true, mark: true, kbd: true,
        strong: true, b: true, em: true, i: true, br: true
      };
      var DROP_CONTENT_TAGS = {
        script: true, style: true, iframe: true, object: true,
        embed: true, svg: true, math: true, noscript: true, template: true
      };

      // Path A: Native browser inert HTML5 parser via <template>
      var canUseDom = false;
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        try {
          var probe = document.createElement('template');
          if (probe && probe.content && typeof probe.content.childNodes !== 'undefined') {
            probe.innerHTML = '<b>x</b>';
            canUseDom = probe.content.childNodes.length === 1 &&
              probe.content.childNodes[0].nodeType === 1 &&
              String(probe.content.childNodes[0].tagName || '').toLowerCase() === 'b';
          }
        } catch (e) {
          canUseDom = false;
        }
      }

      if (canUseDom) {
        var tpl = document.createElement('template');
        tpl.innerHTML = input;

        var walk = function (node) {
          if (!node) return '';
          if (node.nodeType === 3) {
            return self.escapeHTML(node.nodeValue || '');
          }
          if (node.nodeType !== 1) return '';

          var tag = String(node.tagName || '').toLowerCase();
          if (DROP_CONTENT_TAGS[tag]) return '';

          var inner = '';
          for (var c = 0; c < node.childNodes.length; c++) {
            inner += walk(node.childNodes[c]);
          }

          if (!ALLOWED_TAGS[tag]) {
            return inner;
          }
          if (tag === 'br') {
            return '<br>';
          }
          if (tag === 'span') {
            var cls = typeof node.getAttribute === 'function' ? (node.getAttribute('class') || '') : '';
            var hasOver = /\bover\b/.test(cls);
            return hasOver ? '<span class="over">' + inner + '</span>' : '<span>' + inner + '</span>';
          }
          return '<' + tag + '>' + inner + '</' + tag + '>';
        };

        var domOut = '';
        for (var idx = 0; idx < tpl.content.childNodes.length; idx++) {
          domOut += walk(tpl.content.childNodes[idx]);
        }
        return domOut;
      }

      // Path B: Linear-time pure-JS whitelist sanitizer (Node.js / non-DOM environments)
      var cleaned = input;
      var prev;
      var guard = 0;
      do {
        prev = cleaned;
        cleaned = cleaned
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<(script|style|iframe|object|embed|svg|math|noscript|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
          .replace(/<\/?(script|style|iframe|object|embed|svg|math|noscript|template)\b[^>]*>/gi, '');
        guard++;
      } while (cleaned !== prev && guard < 10);

      var escapeTextPreserveEntities = function (txt) {
        return txt
          .replace(/&(?!(?:[a-zA-Z]{2,10}|#\d{1,7}|#x[0-9a-fA-F]{1,6});)/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      };

      var out = '';
      var stack = [];
      var pos = 0;
      var len = cleaned.length;

      while (pos < len) {
        var lt = cleaned.indexOf('<', pos);
        if (lt === -1) {
          out += escapeTextPreserveEntities(cleaned.slice(pos));
          break;
        }
        if (lt > pos) {
          out += escapeTextPreserveEntities(cleaned.slice(pos, lt));
        }

        // Scan forward to matching '>' respecting quoted attributes
        var j = lt + 1;
        var quote = '';
        var foundEnd = -1;
        while (j < len) {
          var ch = cleaned.charAt(j);
          if (quote) {
            if (ch === quote) quote = '';
          } else if (ch === '"' || ch === "'") {
            quote = ch;
          } else if (ch === '>') {
            foundEnd = j;
            break;
          } else if (ch === '<') {
            break;
          }
          j++;
        }

        if (foundEnd === -1) {
          out += '&lt;';
          pos = lt + 1;
          continue;
        }

        var inside = cleaned.slice(lt + 1, foundEnd);
        var m = /^(\/?)([a-zA-Z][a-zA-Z0-9-]*)([\s\S]*?)(\/?)$/.exec(inside);
        if (!m) {
          out += '&lt;';
          pos = lt + 1;
          continue;
        }

        pos = foundEnd + 1;
        var isClose = m[1] === '/';
        var tagName = m[2].toLowerCase();
        var rawAttrs = m[3] || '';

        if (!ALLOWED_TAGS[tagName]) {
          continue;
        }
        if (tagName === 'br') {
          if (!isClose) out += '<br>';
          continue;
        }
        if (isClose) {
          var stackIdx = stack.lastIndexOf(tagName);
          if (stackIdx !== -1) {
            while (stack.length > stackIdx) {
              out += '</' + stack.pop() + '>';
            }
          }
          continue;
        }

        if (tagName === 'span') {
          var cm = /(?:^|\s)class\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i.exec(rawAttrs);
          var classVal = cm ? (cm[1] || cm[2] || cm[3] || '') : '';
          var hasOverCls = /\bover\b/.test(classVal);
          out += hasOverCls ? '<span class="over">' : '<span>';
        } else {
          out += '<' + tagName + '>';
        }
        stack.push(tagName);
      }

      while (stack.length > 0) {
        out += '</' + stack.pop() + '>';
      }

      return out;
    },

    /** Parse JSON config safely from data-config attribute */
    parseConfig: function (el) {
      var raw = el.getAttribute('data-config');
      if (!raw || !raw.trim()) return {};
      try {
        return JSON.parse(raw);
      } catch (err) {
        return { __parseError: err.message, __raw: raw };
      }
    },

    /** Render visible, safe error placeholder inside broken widget container */
    renderError: function (el, message) {
      var box = document.createElement('div');
      box.className = 'widget-error';
      box.textContent = message;
      el.innerHTML = '';
      el.appendChild(box);
    },

    /** Mount a single element with a named widget */
    mountElement: function (name, el, config) {
      if (!el || this._mounted.has(el)) return false;
      var spec = this._widgets[name];
      if (!spec) {
        this.renderError(el, this.t('registry.unregistered', { name: name }));
        return false;
      }
      if (config && config.__parseError) {
        this.renderError(el, this.t('registry.invalidJson', { name: name, error: config.__parseError }));
        return false;
      }
      try {
        this._mounted.add(el);
        spec.mount(el, config || {});
        return true;
      } catch (err) {
        var errMsg = err && err.message ? err.message : String(err);
        console.error('[EduWidgets] ' + this.t('registry.mountError', { name: name, error: errMsg }), err);
        this.renderError(el, this.t('registry.mountError', { name: name, error: errMsg }));
        return false;
      }
    },

    /** Initialize all canonical `[data-widget]` and legacy selector widgets within rootEl */
    initAll: function (rootEl) {
      var scope = rootEl || document;
      var self = this;

      // 1. Canonical contract: [data-widget]
      scope.querySelectorAll('[data-widget]').forEach(function (el) {
        var name = (el.getAttribute('data-widget') || '').trim();
        if (!name) return;
        var cfg = self.parseConfig(el);
        self.mountElement(name, el, cfg);
      });

      // 2. Legacy class-based adapters (backward compatibility with CDSo_Slides)
      Object.keys(this._widgets).forEach(function (name) {
        var spec = self._widgets[name];
        if (!spec.legacySelector) return;
        scope.querySelectorAll(spec.legacySelector).forEach(function (el) {
          if (el.hasAttribute('data-widget') || self._mounted.has(el)) return;
          var cfg = typeof spec.parseLegacy === 'function' ? spec.parseLegacy(el) : {};
          self.mountElement(name, el, cfg);
        });
      });
    }
  };

  root.EduWidgets = registry;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = registry;
  }
})(typeof window !== 'undefined' ? window : globalThis);
