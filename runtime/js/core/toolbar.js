/**
 * Toolbar (v5) - Dark/light theme toggle, fullscreen, A+/A- font size (20-56px),
 * and immediate Reveal overflow detection (no race-prone setTimeout(500)).
 */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'cdso-theme';
  var FONT_MIN = 20;
  var FONT_MAX = 56;
  var initialized = false;

  function checkSlideOverflow() {
    var current = document.querySelector('.reveal .slides section.present');
    if (!current) return;
    var nested = current.querySelector('section.present');
    var target = nested || current;
    if (target.scrollHeight > target.clientHeight + 8) {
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
    requestAnimationFrame(checkSlideOverflow);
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
    themeBtn.title = 'Chuyển sáng/tối';
    themeBtn.textContent = '☀';
    themeBtn.addEventListener('click', function () { toggleTheme(themeBtn); });
    toolbar.appendChild(themeBtn);

    var fsBtn = document.createElement('button');
    fsBtn.type = 'button';
    fsBtn.title = 'Toàn màn hình';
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
    fontUpBtn.title = 'Tăng cỡ chữ (tối đa 56px)';
    fontUpBtn.textContent = 'A+';
    fontUpBtn.style.fontSize = '13px';
    fontUpBtn.addEventListener('click', function () { changeFontSize(2); });
    toolbar.appendChild(fontUpBtn);

    var fontDownBtn = document.createElement('button');
    fontDownBtn.type = 'button';
    fontDownBtn.title = 'Giảm cỡ chữ (tối thiểu 20px)';
    fontDownBtn.textContent = 'A−';
    fontDownBtn.style.fontSize = '13px';
    fontDownBtn.addEventListener('click', function () { changeFontSize(-2); });
    toolbar.appendChild(fontDownBtn);

    document.body.appendChild(toolbar);

    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    if (saved === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
      themeBtn.textContent = '☾';
    }
  }

  function attachRevealHooks() {
    if (typeof root.Reveal === 'undefined' || !root.Reveal.on) return;
    root.Reveal.on('slidechanged', checkSlideOverflow);
    root.Reveal.on('fragmentshown', checkSlideOverflow);
    root.Reveal.on('ready', checkSlideOverflow);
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
