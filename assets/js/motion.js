/* ------------------------------------------------------------------
   Ahmed El-Bourgy — scroll choreography, every page

   An enhancement on top of an enhancement. site.js reveals every
   .fade-in with an IntersectionObserver, and still does whenever this
   file cannot: GSAP blocked, an error, or reduced motion. Nothing here
   is load-bearing. The landing page's painting is in scene.js.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  var g = window.gsap;
  var ST = window.ScrollTrigger;
  var calm = '(prefers-reduced-motion: no-preference)';
  if (!g || !ST || !window.matchMedia(calm).matches) return;   // site.js keeps the reveal

  g.registerPlugin(ST);
  g.defaults({ ease: 'power3.out', duration: .75 });

  // Tells site.js to stand down.
  window.__motion = true;

  var hidden = [];      // everything this file has set to opacity 0

  function reveal() {
    g.set('.fade-in', { opacity: 1 });
    if (hidden.length) g.set(hidden, { opacity: 1, clearProps: 'transform' });
  }

  // Groups whose contents arrive one after another, not as a single slab.
  var GROUPS = '.section__head, .feature__text, .statement__aside, .prose, .retailers, .tracklist';

  function reveals() {
    var cards = [], rest = [];
    g.utils.toArray('.fade-in').forEach(function (el) {
      if (el.matches('.book-card')) cards.push(el);
      else if (el.matches(GROUPS)) {
        g.set(el, { opacity: 1, y: 0 });
        rest.push.apply(rest, el.children);
      } else rest.push(el);
    });

    if (rest.length) {
      hidden = hidden.concat(rest);
      g.set(rest, { opacity: 0, y: 20 });
      ST.batch(rest, {
        start: 'top 96%', once: true,
        onEnter: function (els) { g.to(els, { opacity: 1, y: 0, stagger: .08, overwrite: true }); }
      });
    }

    /* Books are put on the shelf: each comes down leaning on its spine corner
       and is stood up straight, while the board stays put. The cover's own
       hover transition is switched off until it has landed. */
    if (cards.length) {
      hidden = hidden.concat(cards);
      ST.batch(cards, {
        start: 'top 92%', once: true,
        onEnter: function (els) {
          var covers = els.map(function (el) { return el.querySelector('.cover'); });
          g.to(els, { opacity: 1, y: 0, duration: .5, stagger: .11 });
          g.fromTo(covers,
            { y: -34, rotation: -5, transformOrigin: '0% 100%', transition: 'none' },
            { y: 0, rotation: 0, duration: 1, ease: 'back.out(1.5)', stagger: .11, clearProps: 'transform,transition' });
        }
      });
    }
  }

  /* A sentence that comes up to full ink as it is read. The words are wrapped,
     not changed, and unwrapped again if this is ever switched off. */
  function words() {
    g.utils.toArray('[data-words]').forEach(function (el) {
      var parts = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      var spans = parts.map(function (word, i) {
        var s = document.createElement('span');
        s.textContent = word;
        el.append(i ? ' ' : '', s);
        return s;
      });
      hidden = hidden.concat(spans);
      g.fromTo(spans, { opacity: .22 }, {
        opacity: 1, ease: 'none', stagger: .12, duration: .4,
        scrollTrigger: { trigger: el, start: 'top 86%', end: 'bottom 62%', scrub: .4 }
      });
    });
  }

  function depth() {
    // The big kana behind a title moves slower than the page it is on.
    g.utils.toArray('.hero__kana, .book-hero__kana').forEach(function (kana) {
      g.to(kana, {
        y: '+=90', ease: 'none',
        scrollTrigger: {
          trigger: kana.closest('.hero, .book-hero'), start: 'top top', end: 'bottom top', scrub: .6
        }
      });
    });

    // A cover turned from its spine to its face.
    g.utils.toArray('[data-turn]').forEach(function (el) {
      g.fromTo(el,
        { rotationY: 42, transformPerspective: 1100, transformOrigin: '0% 50%' },
        { rotationY: 0, ease: 'power1.out',
          scrollTrigger: { trigger: el, start: 'top 95%', end: 'center 58%', scrub: .5 } });
    });
  }

  // With a mouse, the cover on a book's own page tips toward the pointer.
  function tilt() {
    var box = document.querySelector('.book-hero__cover');
    if (!box) return;
    g.set(box, { transformPerspective: 900 });
    var rx = g.quickTo(box, 'rotationX', { duration: .6 });
    var ry = g.quickTo(box, 'rotationY', { duration: .6 });
    function move(e) {
      var r = box.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - .5) * 16);
      rx((.5 - (e.clientY - r.top) / r.height) * 12);
    }
    function leave() { rx(0); ry(0); }
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerleave', leave);
    return function () {
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerleave', leave);
    };
  }

  // Everything lives in here, so switching reduced motion on mid-visit undoes it.
  var mm = g.matchMedia();
  mm.add(calm, function () {
    document.documentElement.classList.add('gsap');
    try {
      reveals();
      words();
      depth();
    } catch (e) {
      // Never let a broken animation cost someone the page.
      reveal();
      if (window.console) console.warn('motion.js: ' + e.message);
    }
    return function () {
      document.documentElement.classList.remove('gsap');
      g.utils.toArray('[data-words]').forEach(function (el) { el.textContent = el.textContent; });
      hidden = [];
      g.utils.toArray('.fade-in').forEach(function (el) { el.classList.add('is-visible'); });
    };
  });
  mm.add(calm + ' and (hover: hover) and (pointer: fine)', tilt);

  // Two guarantees: a print shows everything, and nothing in view stays hidden.
  window.addEventListener('beforeprint', reveal);
  window.addEventListener('load', function () {
    window.setTimeout(function () {
      var stuck = hidden.some(function (el) {
        var r = el.getBoundingClientRect();
        return r.height && r.bottom > 0 && r.top < window.innerHeight * .8 &&
               window.getComputedStyle(el).opacity === '0';
      });
      if (stuck) reveal();
    }, 2500);
  });
})();
