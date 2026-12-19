/* ------------------------------------------------------------------
   Ahmed El-Bourgy — scroll choreography

   An enhancement on top of an enhancement. site.js already reveals
   every .fade-in with an IntersectionObserver and a safety net, and
   that still runs whenever this file does not: if GSAP fails to load,
   if it throws, or if the reader asked for reduced motion. Nothing
   here is load-bearing. A page with this file blocked looks exactly
   as it did before it existed.

   What it adds is sequence. The observer revealed 98 elements with one
   identical 0.8s fade, which is a lot of motion saying nothing. These
   are the same reveals, ordered: covers arriving one after another,
   a heading landing before its sentence, the painting holding still
   while the page moves over it.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  var g = window.gsap;
  var ST = window.ScrollTrigger;
  if (!g || !ST) return;                       // site.js keeps the reveal

  // Asked for less motion? Do nothing at all. site.js reveals everything
  // immediately, and site.css forces it visible with !important besides.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  g.registerPlugin(ST);

  // Tells site.js to stand down, and site.css to drop the CSS transition
  // that would otherwise fight GSAP for the same two properties.
  window.__motion = true;
  document.documentElement.classList.add('gsap');

  g.defaults({ ease: 'power3.out', duration: .75 });

  var HIDDEN = { opacity: 0, y: 22 };
  var SHOWN = { opacity: 1, y: 0 };

  function shownNow(els) { g.set(els, { opacity: 1, y: 0, clearProps: 'transform' }); }

  function start() {
    var all = g.utils.toArray('.fade-in');
    if (!all.length) return;

    // Three groups, because they want different things. Anything matching
    // none of them still gets the generic batch, so no .fade-in is ever
    // left sitting at opacity 0.
    var covers = all.filter(function (el) { return el.classList.contains('book-card'); });
    var heads = all.filter(function (el) { return el.classList.contains('section__head'); });
    var rest = all.filter(function (el) {
      return covers.indexOf(el) === -1 && heads.indexOf(el) === -1;
    });

    /* The covers. The one moment on the site with five of the same thing
       side by side, and so the one place a stagger reads as deliberate
       rather than as a delay. They arrive left to right, a hair of scale
       so they settle rather than stop. */
    ST.batch(covers, {
      start: 'top 88%', once: true,
      onEnter: function (batch) {
        g.fromTo(batch,
          { opacity: 0, y: 34, scale: .97 },
          { opacity: 1, y: 0, scale: 1, duration: .85, stagger: { each: .085, from: 'start' } });
      }
    });

    /* Section heads. The block used to fade as one piece; now the label,
       the heading and the sentence land in reading order. The head itself
       is shown at once, since only its children move. */
    heads.forEach(function (head) {
      shownNow(head);
      var bits = g.utils.toArray(head.children);
      if (!bits.length) return;
      g.fromTo(bits,
        { opacity: 0, y: 16 },
        {
          opacity: 1, y: 0, duration: .7, stagger: .09,
          scrollTrigger: { trigger: head, start: 'top 86%', once: true }
        });
    });

    /* Everything else, batched so that things arriving together arrive
       together, with just enough offset to read as a group. */
    ST.batch(rest, {
      start: 'top 90%', once: true,
      onEnter: function (batch) { g.to(batch, { opacity: 1, y: 0, stagger: .07 }); }
    });

    /* The painting, held still while the page moves over it. Scrubbed, not
       timed: it answers the scroll rather than running on its own.

       The scale is the whole problem here and is deliberately small. A 16:9
       painting in a nearly square container is fitted by its height, so it
       has plenty of slack at the sides and none at all top or bottom: every
       pixel of vertical travel has to be bought by scaling the image up,
       and everything bought is cropped off the edges. At 1.14 it cost the
       cat on the step, the chalkboard and the sea at the end of the lane.
       1.07 with travel split either side of centre buys the same movement
       for half the crop. Do not raise it to make the drift more obvious;
       lower the travel instead. */
    var mm = g.matchMedia();
    mm.add('(min-width: 46rem)', function () {
      var scene = document.querySelector('.poster__scene img');
      if (!scene) return;
      g.set(scene, { scale: 1.07, transformOrigin: 'center center' });
      g.fromTo(scene,
        { yPercent: -3 },
        {
          yPercent: 3, ease: 'none',
          scrollTrigger: { trigger: '.poster', start: 'top top', end: 'bottom top', scrub: .6 }
        });
    });

    /* The big background kana used to drift on a 14s loop, which is the
       kind of motion that is only ever noticed when it is distracting.
       Same drift, tied to the scroll instead, so it reads as depth. */
    g.utils.toArray('.hero__kana, .book-hero__kana').forEach(function (kana) {
      g.to(kana, {
        yPercent: -14, ease: 'none',
        scrollTrigger: {
          trigger: kana.closest('.hero, .book-hero') || kana,
          start: 'top top', end: 'bottom top', scrub: 1
        }
      });
    });
  }

  function reveal() { shownNow(g.utils.toArray('.fade-in')); }

  function boot() {
    try {
      start();
    } catch (e) {
      // Never let a broken animation cost someone the page.
      reveal();
      if (window.console) console.warn('motion.js: ' + e.message);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // Same two guarantees site.js makes: a print shows everything, and if
  // nothing has been revealed by the time the page has settled, show it.
  window.addEventListener('beforeprint', reveal);
  window.addEventListener('load', function () {
    window.setTimeout(function () {
      var stuck = g.utils.toArray('.fade-in').filter(function (el) {
        return window.getComputedStyle(el).opacity === '0' &&
               el.getBoundingClientRect().top < window.innerHeight;
      });
      if (stuck.length) shownNow(stuck);
    }, 1800);
  });
})();
