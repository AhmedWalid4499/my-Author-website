/* ------------------------------------------------------------------
   Ahmed El-Bourgy — site behaviour
   Progressive enhancement only: every page is fully readable and
   navigable with this file blocked.
   ------------------------------------------------------------------ */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ============================================================
     Mobile navigation
     ============================================================ */
  function initNav() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');
    if (!toggle || !nav) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.setAttribute('data-open', String(open));
    }

    function isOpen() {
      return toggle.getAttribute('aria-expanded') === 'true';
    }

    toggle.addEventListener('click', function () {
      setOpen(!isOpen());
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Tapping outside the panel closes it.
    document.addEventListener('click', function (e) {
      if (!isOpen()) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      setOpen(false);
    });

    // Following a link inside the panel closes it.
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    // Leaving the mobile breakpoint must not strand the panel open.
    var mq = window.matchMedia('(min-width: 761px)');
    var onChange = function (e) { if (e.matches) setOpen(false); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);

    setOpen(false);
  }

  /* ============================================================
     Scroll reveal
     ============================================================ */
  function initReveal() {
    // motion.js runs first and only claims this if GSAP actually loaded and
    // the reader has not asked for reduced motion. Otherwise this is still
    // the reveal, exactly as it was.
    if (window.__motion) return;

    var targets = document.querySelectorAll('.fade-in');
    if (!targets.length) return;

    function revealAll() {
      for (var i = 0; i < targets.length; i++) targets[i].classList.add('is-visible');
    }

    if (reduceMotion.matches || !('IntersectionObserver' in window)) {
      revealAll();
      return;
    }

    var fired = false;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        fired = true;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px' });

    targets.forEach(function (el) { observer.observe(el); });

    // Safety net: if the observer never reports anything (rendered off-screen,
    // printed before scrolling, an odd embedding context) the page must not be
    // left as a wall of invisible sections.
    function armSafetyNet() {
      window.setTimeout(function () { if (!fired) revealAll(); }, 1500);
    }
    if (document.readyState === 'complete') armSafetyNet();
    else window.addEventListener('load', armSafetyNet);

    window.addEventListener('beforeprint', revealAll);
  }

  /* ============================================================
     Copy-to-clipboard (press kit bios)
     ============================================================ */
  function initCopy() {
    var buttons = document.querySelectorAll('[data-copy]');
    if (!buttons.length) return;

    // Each button carries an aria-label naming the bio it copies, so swapping
    // its visible text would not be announced. Confirmations go to a live
    // region instead, which serves sighted and screen reader users alike.
    var live = document.createElement('p');
    live.className = 'visually-hidden';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    document.body.appendChild(live);

    buttons.forEach(function (button) {
      // Without clipboard support the button would do nothing — hide it.
      if (!navigator.clipboard) { button.hidden = true; return; }

      button.addEventListener('click', function () {
        var source = document.getElementById(button.getAttribute('data-copy'));
        if (!source) return;
        var label = button.textContent;

        function flash(text, announce, ms) {
          button.textContent = text;
          live.textContent = announce;
          window.setTimeout(function () {
            button.textContent = label;
            live.textContent = '';
          }, ms);
        }

        navigator.clipboard.writeText(source.innerText.trim()).then(
          function () { flash('Copied', 'Biography copied to the clipboard.', 1800); },
          function () { flash('Press ⌘C to copy', 'Copying failed — select the text and copy it manually.', 2400); }
        );
      });
    });
  }

  /* ============================================================
     Footer year
     ============================================================ */
  function initYear() {
    var slots = document.querySelectorAll('[data-year]');
    var year = String(new Date().getFullYear());
    slots.forEach(function (el) { el.textContent = year; });
  }

  function init() {
    initNav();
    initReveal();
    initCopy();
    initYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
