/**
 * Reveal.js v5 unified initialization.
 * - Zero external requests (chalkboard cursors & blackboard are inline SVG data URIs)
 * - Initializes KaTeX auto-render if bundled
 * - Mounts all registered EduWidgets safely with isolated error handling
 * - Hooks toolbar overflow check immediately
 */
(function (root) {
  'use strict';

  var BLACKBOARD_SVG = "data:image/svg+xml," +
    "%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E" +
    "%3Crect width='64' height='64' fill='%231e2d24'/%3E%3C/svg%3E";
  var ERASER_SVG = "data:image/svg+xml," +
    "%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E" +
    "%3Crect x='3' y='6' width='18' height='12' rx='3' fill='%23f59e0b' stroke='%23fff' stroke-width='2'/%3E%3C/svg%3E";

  function t(key, fallback) {
    if (root.EduWidgets && typeof root.EduWidgets.t === 'function') {
      var res = root.EduWidgets.t(key);
      if (res !== key) return res;
    }
    return fallback;
  }

  function initDeck() {
    if (typeof root.Reveal === 'undefined') return;

    var plugins = [
      typeof root.RevealChalkboard !== 'undefined' ? root.RevealChalkboard : null,
      typeof root.RevealCustomControls !== 'undefined' ? root.RevealCustomControls : null,
      typeof root.RevealMenu !== 'undefined' ? root.RevealMenu : null,
      typeof root.RevealNotes !== 'undefined' ? root.RevealNotes : null
    ].filter(Boolean);

    var isOpaqueOrigin = false;
    try {
      var proto = root.location && root.location.protocol;
      isOpaqueOrigin = proto === 'blob:' || proto === 'about:' || proto === 'data:';
    } catch (e) {
      isOpaqueOrigin = true;
    }

    root.Reveal.initialize({
      hash: !isOpaqueOrigin,
      slideNumber: 'c/t',
      transition: 'slide',
      transitionSpeed: 'default',
      controls: true,
      progress: true,
      center: false,
      keyboard: true,
      overview: true,
      width: 1280,
      height: 720,
      margin: 0.02,
      plugins: plugins,
      chalkboard: {
        boardmarkerWidth: 4,
        chalkWidth: 5,
        chalkEffect: 0.2,
        theme: 'chalkboard',
        background: ['rgba(127,127,127,.1)', BLACKBOARD_SVG],
        eraser: { src: ERASER_SVG, radius: 20 },
        boardHandle: true,
        colorButtons: true,
        toggleChalkboardButton: false,
        toggleNotesButton: false,
        boardmarkers: [
          { color: 'rgba(100,100,100,1)', cursor: 'crosshair' },
          { color: 'rgba(30,144,255,1)', cursor: 'crosshair' },
          { color: 'rgba(220,20,60,1)', cursor: 'crosshair' },
          { color: 'rgba(50,205,50,1)', cursor: 'crosshair' },
          { color: 'rgba(255,140,0,1)', cursor: 'crosshair' },
          { color: 'rgba(150,0,150,1)', cursor: 'crosshair' },
          { color: 'rgba(255,220,0,1)', cursor: 'crosshair' }
        ],
        chalks: [
          { color: 'rgba(255,255,255,0.65)', cursor: 'crosshair' },
          { color: 'rgba(96,154,244,0.65)', cursor: 'crosshair' },
          { color: 'rgba(237,20,28,0.65)', cursor: 'crosshair' },
          { color: 'rgba(20,237,28,0.65)', cursor: 'crosshair' },
          { color: 'rgba(220,133,41,0.65)', cursor: 'crosshair' },
          { color: 'rgba(220,0,220,0.65)', cursor: 'crosshair' },
          { color: 'rgba(255,220,0,0.65)', cursor: 'crosshair' }
        ]
      },
      customcontrols: {
        controls: [
          {
            icon: '<i class="fa fa-pen"></i>',
            title: t('controls.pen', 'Bật/tắt bút ghi chú trên slide (C)'),
            action: 'if (window.RevealChalkboard) RevealChalkboard.toggleNotesCanvas();'
          },
          {
            icon: '<i class="fa fa-chalkboard"></i>',
            title: t('controls.chalkboard', 'Bật/tắt bảng đen (B)'),
            action: 'if (window.RevealChalkboard) RevealChalkboard.toggleChalkboard();'
          }
        ]
      },
      menu: {
        path: './',
        side: 'left',
        width: 'normal',
        numbers: true,
        titleSelector: 'h1, h2, h3',
        useTextContentForMissingTitles: true,
        hideMissingTitles: false,
        markers: true,
        themes: false,
        transitions: false,
        openButton: true,
        openSlideNumber: true,
        keyboard: true,
        sticky: true,
        autoOpen: false,
        loadIcons: false
      }
    }).then(function () {
      if (typeof root.renderMathInElement === 'function') {
        try {
          root.renderMathInElement(document.querySelector('.reveal .slides') || document.body, {
            delimiters: [
              { left: '$$', right: '$$', display: true },
              { left: '\\(', right: '\\)', display: false }
            ],
            throwOnError: false
          });
        } catch (err) {
          console.error('[KaTeX] auto-render error:', err);
        }
      }

      if (root.EduWidgets && typeof root.EduWidgets.initAll === 'function') {
        root.EduWidgets.initAll(document);
      }

      if (root.EduToolbar && typeof root.EduToolbar.init === 'function') {
        root.EduToolbar.init();
        root.EduToolbar.checkSlideOverflow();
      }
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initDeck);
    } else {
      initDeck();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
