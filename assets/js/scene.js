/* ------------------------------------------------------------------
   Ahmed El-Bourgy — the shop (index.html)

   Lays the pieces cut by tools/build-scene.mjs back over the painting: the
   sign settles, and the cat blinks, once on arrival and again if you visit
   it. Evening falls on the last section. Nothing loops, and the painting
   itself never moves: it is a front with nothing painted behind it, so
   zooming into it only shows where the art stops.
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  var g = window.gsap;
  var scene = document.querySelector('[data-scene]');
  if (!g || !window.__motion || !scene || !CSS.supports('width', '1cqw')) return;

  var W = 1672, H = 941;                       // the painting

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
    i.src = 'assets/img/scene/' + name + '.webp';
    i.alt = '';
    return place(i, x, y, w, h);
  }

  // Same numbers as build-scene.mjs, back to front.
  var wall = piece('wall', 1003, 225, 199, 84);
  var sign = piece('sign', 1009, 231, 187, 79);
  var lids = piece('lids', 876, 660, 48, 24);
  var cat = place(document.createElement('div'), 815, 640, 130, 145);
  var all = [wall, sign, lids];

  // All or nothing: the healed wall without its sign would be a blank board.
  Promise.all(all.concat(scene.querySelector('img')).map(function (i) { return i.decode(); })).then(build, function () {});

  function build() {
    g.matchMedia().add('(prefers-reduced-motion: no-preference)', function () {
      scene.append.apply(scene, all.concat(cat));
      g.set(sign, { transformOrigin: '50% -28%' });
      g.set(lids, { opacity: 0 });

      function sway() {
        g.fromTo(sign, { rotation: 3 }, { rotation: 0, duration: 4, ease: 'elastic.out(1, .16)', overwrite: true });
      }
      function blink() {
        g.timeline().to(lids, { opacity: 1, duration: .14, overwrite: true }).to(lids, { opacity: 0, duration: .2 }, .6);
      }
      sway();
      var hello = g.delayedCall(2.2, blink);
      sign.addEventListener('pointerenter', sway);
      cat.addEventListener('pointerenter', blink);

      // Evening comes while the last section arrives.
      g.fromTo('.dusk__day', { opacity: 1 }, {
        opacity: 0, ease: 'none',
        scrollTrigger: { trigger: '.dusk', start: 'top 75%', end: 'top 15%', scrub: .5 }
      });

      return function () {
        hello.kill();
        sign.removeEventListener('pointerenter', sway);
        cat.removeEventListener('pointerenter', blink);
        all.concat(cat).forEach(function (el) { el.remove(); });
      };
    });
  }
})();
