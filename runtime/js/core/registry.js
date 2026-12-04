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
     * span (with class="over" only), sub, sup, code, strong, b, em, i, br.
     */
    sanitizeRichHTML: function (html) {
      var input = String(html == null ? '' : html);
      if (!input) return '';

      var self = this;
      var ALLOWED_TAGS = {
        span: true, sub: true, sup: true, code: true,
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
        this.renderError(el, 'Widget chưa được đăng ký: "' + name + '"');
        return false;
      }
      if (config && config.__parseError) {
        this.renderError(el, 'Lỗi JSON trong data-config của "' + name + '": ' + config.__parseError);
        return false;
      }
      try {
        this._mounted.add(el);
        spec.mount(el, config || {});
        return true;
      } catch (err) {
        console.error('[EduWidgets] Lỗi khởi tạo "' + name + '":', err);
        this.renderError(el, 'Lỗi khởi tạo widget "' + name + '": ' + (err && err.message ? err.message : String(err)));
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
