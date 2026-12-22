/* ------------------------------------------------------------------
   Ahmed El-Bourgy — the shop (index.html)

   Lays the pieces cut by tools/build-scene.mjs back over the painting and
   moves them: the door opens as you scroll and you go in; the sign settles;
   the cat blinks, once on arrival and again if you visit it. Nothing loops.
   Without this file the painting is simply a painting.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  var g = window.gsap;
  var scene = document.querySelector('[data-scene]');
  if (!g || !window.__motion || !scene || !CSS.supports('width', '1cqw')) return;

  var W = 1672, H = 941;                       // the painting
  var DOOR = { x: 1072, y: 440, w: 202 };      // where you walk in: the lamp behind the glass
  var DIR = 'assets/img/scene/';

  function place(el, x, y, w, h) {
    el.className = 'poster__piece';
    el.style.left = x / W * 100 + '%';
    el.style.top = y / H * 100 + '%';
    el.style.width = w / W * 100 + '%';
    el.style.height = h / H * 100 + '%';
    return el;
  }
  function piece(name, x, y, w, h) {
    var i = new Image();
    i.src = DIR + name + '.webp';
    i.alt = '';
    return place(i, x, y, w, h);
  }

  // Same numbers as build-scene.mjs, back to front.
  var room = piece('room', 976, 309, 202, 449);
  var door = piece('door', 976, 309, 202, 449);
  var stand = piece('umbrellas', 1100, 532, 100, 284);
  var wall = piece('wall', 1003, 225, 199, 84);
  var sign = piece('sign', 1009, 231, 187, 79);
  var lids = piece('lids', 876, 660, 48, 24);
  var cat = place(document.createElement('div'), 815, 640, 130, 145);
  var all = [room, door, stand, wall, sign, lids];

  // All or nothing: half a doorway is worse than none, and so is a door with
  // no shop around it yet.
  Promise.all(all.concat(scene.querySelector('img')).map(function (i) { return i.decode(); })).then(build, function () {});

  function build() {
    var mm = g.matchMedia();
    mm.add({
      calm: '(prefers-reduced-motion: no-preference)',
      wide: '(min-width: 46.01rem) and (min-height: 34rem)'
    }, function (ctx) {
      if (!ctx.conditions.calm) return;
      scene.append.apply(scene, all.concat(cat));

      var poster = document.querySelector('.poster');
      var stage = scene.parentNode;
      var plate = document.querySelector('.poster__plate');
      var header = document.querySelector('.site-header');
      var wide = ctx.conditions.wide;
      function top() { return header.offsetHeight; }

      g.set(scene, { transformOrigin: DOOR.x / W * 100 + '% ' + DOOR.y / H * 100 + '%' });
      g.set(door, { transformOrigin: '100% 50%', transformPerspective: 700 });
      g.set(sign, { transformOrigin: '50% -28%' });
      g.set(lids, { opacity: 0 });

      /* The way in. On a phone the painting scrolls past with its door
         opening; with room to spare it holds still and you walk through. */
      var tl = g.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: wide ? '.visit' : stage,
          start: function () { return 'top ' + top(); },
          end: function () {
            return wide ? '+=' + (window.innerHeight * .8 + poster.offsetHeight * .55) : 'bottom ' + top();
          },
          scrub: .5, invalidateOnRefresh: true
        }
      });
      tl.to(door, { rotationY: -84, ease: 'power2.inOut', duration: .5 }, .06);
      if (wide) {
        // One ease for the whole move. With two, the painting slides before it has
        // grown enough to cover the edge it is sliding away from.
        tl.to(plate, { yPercent: 104, ease: 'power1.in', duration: .32 }, .08)
          .to(scene, {
            scale: function () {
              var px = scene.offsetWidth / W;
              return Math.max(poster.offsetWidth / (DOOR.w * px), poster.offsetHeight / (240 * px)) * 1.02;
            },
            x: function () { return poster.offsetWidth / 2 - scene.offsetLeft - scene.offsetWidth * DOOR.x / W; },
            y: function () { return poster.offsetHeight / 2 - scene.offsetTop - scene.offsetHeight * DOOR.y / H; },
            ease: 'power1.in', duration: 1
          }, 0)
          .to([door, stand], { opacity: 0, duration: .12 }, .82);
      } else {
        tl.to(scene, { scale: 1.5, ease: 'power1.in', duration: 1 }, 0);
      }

      function sway() {
        g.fromTo(sign, { rotation: 3 }, { rotation: 0, duration: 4, ease: 'elastic.out(1, .16)', overwrite: true });
      }
      function blink() {
        g.timeline().to(lids, { opacity: 1, duration: .14, overwrite: true }).to(lids, { opacity: 0, duration: .2 }, .6);
      }
      // Tabbing back to a button that has slid away brings it back.
      function back(e) {
        if (wide && e.target.matches(':focus-visible')) window.scrollTo({ top: 0, behavior: 'instant' });
      }
      sway();
      var hello = g.delayedCall(2.2, blink);
      sign.addEventListener('pointerenter', sway);
      cat.addEventListener('pointerenter', blink);
      plate.addEventListener('focusin', back);

      // Evening comes while the last section arrives.
      g.fromTo('.dusk__day', { opacity: 1 }, {
        opacity: 0, ease: 'none',
        scrollTrigger: { trigger: '.dusk', start: 'top 75%', end: 'top 15%', scrub: .5 }
      });

      return function () {
        hello.kill();
        sign.removeEventListener('pointerenter', sway);
        cat.removeEventListener('pointerenter', blink);
        plate.removeEventListener('focusin', back);
        all.concat(cat).forEach(function (el) { el.remove(); });
      };
    });
  }
})();
