/**
 * Menu plugin patch for offline/inline & Blob URL preview mode (v5.1).
 * - Prevents `TypeError: Failed to construct 'URL'` in menu.js on `blob:null/...` or `about:blank`
 *   by ensuring `config.menu.path` is always set to a safe relative string ('./') before origInit.
 * - Intercepts dynamic <link rel="stylesheet"> injections since menu.css & icons are already inline.
 * - Guards origInit so Reveal.initialize() always resolves cleanly.
 */
(function (root) {
  'use strict';
  if (typeof root.RevealMenu !== 'function' || root.RevealMenu.__v5Patched) return;

  var origFactory = root.RevealMenu;
  root.RevealMenu = function () {
    var plugin = origFactory();
    var origInit = plugin.init;

    plugin.init = function (reveal) {
      // Ensure menu.path is set so menu.js skips `new URL("menu.js", document.baseURI)`
      // which throws TypeError on opaque origins such as `blob:null/...` or `about:blank`.
      if (reveal && typeof reveal.getConfig === 'function') {
        try {
          var cfg = reveal.getConfig();
          if (cfg && typeof cfg === 'object') {
            if (!cfg.menu || typeof cfg.menu !== 'object') {
              cfg.menu = {};
            }
            if (!cfg.menu.path || typeof cfg.menu.path !== 'string') {
              cfg.menu.path = './';
            }
            if (cfg.menu.loadIcons === undefined) {
              cfg.menu.loadIcons = false;
            }
          }
        } catch (cfgErr) {
          /* ignore config guard error */
        }
      }

      var head = document.head || document.querySelector('head');
      var realAppendChild = head ? head.appendChild.bind(head) : null;

      if (head && realAppendChild) {
        head.appendChild = function (el) {
          if (el && el.tagName === 'LINK' && el.rel === 'stylesheet') {
            setTimeout(function () {
              if (typeof el.onload === 'function') el.onload();
            }, 0);
            return el;
          }
          return realAppendChild(el);
        };
      }

      var result;
      try {
        result = origInit.call(plugin, reveal);
      } catch (err) {
        console.warn('[RevealMenu patch] Suppressed menu init error so Reveal can continue:', err);
        return undefined;
      } finally {
        if (head && realAppendChild) {
          setTimeout(function () { head.appendChild = realAppendChild; }, 50);
        }
      }
      return result;
    };

    return plugin;
  };
  root.RevealMenu.__v5Patched = true;
})(typeof window !== 'undefined' ? window : globalThis);
