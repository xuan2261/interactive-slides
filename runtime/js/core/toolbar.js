/**
 * Toolbar (v5) - Dark/light theme toggle, fullscreen, A+/A- font size (20-56px),
 * and immediate Reveal overflow detection (no race-prone setTimeout(500)).
 */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'edu-slides-theme';
  var LEGACY_STORAGE_KEY = 'cdso-theme';
  var FONT_MIN = 20;
  var FONT_MAX = 56;
  var initialized = false;
  var revealHooked = false;
  var resizeHooked = false;

  function t(key, fallback) {
    if (root.EduWidgets && typeof root.EduWidgets.t === 'function') {
      var res = root.EduWidgets.t(key);
      if (res !== key) return res;
    }
    return fallback;
  }

  function checkSlideOverflow() {
    var current = document.querySelector('.reveal .slides > section.present') ||
      document.querySelector('.reveal .slides section.present');
    if (!current) return;
    var nested = current.querySelector('section.present');
    var target = nested || current;
    if (target.clientHeight > 0 && target.scrollHeight > target.clientHeight + 4) {
      target.classList.add('slide-overflow');
    } else {
      target.classList.remove('slide-overflow');
    }
  }

  function changeFontSize(delta) {
    var reveal = document.querySelector('.reveal');
    if (!reveal) return;
    var current = parseFloat(getComputedStyle(reveal).fontSize) || 28;
    var next = Math.max(FONT_MIN, Math.min(FONT_MAX, current + delta));
    reveal.style.fontSize = next + 'px';
    checkSlideOverflow();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(checkSlideOverflow);
    }
  }

  function toggleTheme(btn) {
    var html = document.documentElement;
    if (html.getAttribute('data-theme') === 'light') {
      html.removeAttribute('data-theme');
      if (btn) btn.textContent = '☀';
      try { localStorage.setItem(STORAGE_KEY, 'dark'); } catch (e) {}
    } else {
      html.setAttribute('data-theme', 'light');
      if (btn) btn.textContent = '☾';
      try { localStorage.setItem(STORAGE_KEY, 'light'); } catch (e) {}
    }
  }

  function createToolbar() {
    if (initialized || document.querySelector('.toolbar')) return;
    initialized = true;

    var toolbar = document.createElement('div');
    toolbar.className = 'toolbar';

    var themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.title = t('toolbar.theme', 'Chuyển sáng/tối');
    themeBtn.setAttribute('aria-label', themeBtn.title);
    themeBtn.textContent = '☀';
    themeBtn.addEventListener('click', function () { toggleTheme(themeBtn); });
    toolbar.appendChild(themeBtn);

    var fsBtn = document.createElement('button');
    fsBtn.type = 'button';
    fsBtn.title = t('toolbar.fullscreen', 'Toàn màn hình');
    fsBtn.setAttribute('aria-label', fsBtn.title);
    fsBtn.textContent = '⛶';
    fsBtn.addEventListener('click', function () {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    });
    toolbar.appendChild(fsBtn);

    var fontUpBtn = document.createElement('button');
    fontUpBtn.type = 'button';
    fontUpBtn.title = t('toolbar.fontUp', 'Tăng cỡ chữ (tối đa 56px)');
    fontUpBtn.setAttribute('aria-label', fontUpBtn.title);
    fontUpBtn.textContent = 'A+';
    fontUpBtn.style.fontSize = '13px';
    fontUpBtn.addEventListener('click', function () { changeFontSize(2); });
    toolbar.appendChild(fontUpBtn);

    var fontDownBtn = document.createElement('button');
    fontDownBtn.type = 'button';
    fontDownBtn.title = t('toolbar.fontDown', 'Giảm cỡ chữ (tối thiểu 20px)');
    fontDownBtn.setAttribute('aria-label', fontDownBtn.title);
    fontDownBtn.textContent = 'A−';
    fontDownBtn.style.fontSize = '13px';
    fontDownBtn.addEventListener('click', function () { changeFontSize(-2); });
    toolbar.appendChild(fontDownBtn);

    document.body.appendChild(toolbar);

    var saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    } catch (e) {}
    if (saved === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
      themeBtn.textContent = '☾';
    }
  }

  function attachRevealHooks() {
    if (!resizeHooked && typeof root.addEventListener === 'function') {
      resizeHooked = true;
      root.addEventListener('resize', function () {
        checkSlideOverflow();
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(checkSlideOverflow);
        }
      });
    }
    if (typeof root.Reveal === 'undefined' || !root.Reveal.on) return;
    if (!revealHooked) {
      revealHooked = true;
      root.Reveal.on('ready', checkSlideOverflow);
      root.Reveal.on('slidechanged', checkSlideOverflow);
      root.Reveal.on('fragmentshown', checkSlideOverflow);
      root.Reveal.on('fragmenthidden', checkSlideOverflow);
      root.Reveal.on('resize', checkSlideOverflow);
    }
    if (typeof root.Reveal.isReady === 'function' && root.Reveal.isReady()) {
      checkSlideOverflow();
    }
  }

  root.EduToolbar = {
    init: function () {
      createToolbar();
      attachRevealHooks();
    },
    checkSlideOverflow: checkSlideOverflow,
    changeFontSize: changeFontSize
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { root.EduToolbar.init(); });
    } else {
      root.EduToolbar.init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
