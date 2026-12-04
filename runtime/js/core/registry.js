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
