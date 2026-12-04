/**
 * Menu plugin patch for offline/inline mode.
 * Intercepts dynamic <link rel="stylesheet"> injections since menu.css & FA are already inline.
 * Properly returns the Promise from origInit and restores appendChild safely.
 */
(function (root) {
  'use strict';
  if (typeof root.RevealMenu === 'undefined' || root.RevealMenu.__v5Patched) return;

  var origFactory = root.RevealMenu;
  root.RevealMenu = function () {
    var plugin = origFactory();
    var origInit = plugin.init;

    plugin.init = function (reveal) {
      var head = document.querySelector('head');
      var realAppendChild = head.appendChild.bind(head);

      head.appendChild = function (el) {
        if (el && el.tagName === 'LINK' && el.rel === 'stylesheet') {
          setTimeout(function () {
            if (typeof el.onload === 'function') el.onload();
          }, 0);
          return el;
        }
        return realAppendChild(el);
      };

      var result;
      try {
        result = origInit.call(plugin, reveal);
      } finally {
        setTimeout(function () { head.appendChild = realAppendChild; }, 50);
      }
      return result;
    };

    return plugin;
  };
  root.RevealMenu.__v5Patched = true;
})(typeof window !== 'undefined' ? window : globalThis);
