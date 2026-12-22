/* =============================================================
   Which Pastry Are You?  ·  the-bookshop.html

   Data is inlined by tools/render.mjs from tools/quiz.json, so nothing is
   fetched and the quiz cannot half-load. Without JavaScript the intro panel
   still reads and the playlist below is fully server-rendered.
   ============================================================= */
(function () {
  'use strict';

  var root = document.querySelector('[data-quiz]');
  var dataEl = document.getElementById('quiz-data');
  if (!root || !dataEl) return;

  var DATA;
  try { DATA = JSON.parse(dataEl.textContent); } catch (e) { return; }

  var KEYS = Object.keys(DATA.results);
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  var panels = {
    intro: root.querySelector('[data-quiz-intro]'),
    play: root.querySelector('[data-quiz-play]'),
    result: root.querySelector('[data-quiz-result]')
  };
  var el = {
    subtitle: root.querySelector('[data-quiz-subtitle]'),
    row: root.querySelector('[data-dessert-row]'),
    dots: root.querySelector('[data-quiz-dots]'),
    count: root.querySelector('[data-quiz-count]'),
    question: root.querySelector('[data-quiz-question]'),
    answers: root.querySelector('[data-quiz-answers]'),
    back: root.querySelector('[data-quiz-back]'),
    status: root.querySelector('[data-result-status]')
  };

  /* ---- state ---- */
  var step = 0;          // which question we are on
  var picks = [];        // picks[i] = result key chosen for question i

  function show(name) {
    Object.keys(panels).forEach(function (k) {
      if (panels[k]) panels[k].hidden = (k !== name);
    });
  }

  function img(result, width) {
    return result.image + '-' + width + '.webp';
  }

  /* ---- intro ---- */
  el.subtitle.textContent = DATA.subtitle;

  KEYS.forEach(function (key) {
    var li = document.createElement('li');
    var i = document.createElement('img');
    i.src = img(DATA.results[key], 320);
    i.alt = '';
    i.width = 320;
    i.height = 320;
    i.loading = 'lazy';
    i.decoding = 'async';
    li.appendChild(i);
    el.row.appendChild(li);
  });

  // One dot per question.
  DATA.questions.forEach(function () {
    el.dots.appendChild(document.createElement('li'));
  });

  /* ---- shuffling ----
     Answer order is shuffled per question so the result is not readable from
     position. Fisher-Yates on a copy; the original data is never mutated. */
  function shuffled(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---- questions ---- */
  function renderQuestion() {
    var q = DATA.questions[step];
    el.question.textContent = q.q;
    el.count.textContent = (step + 1) + ' / ' + DATA.questions.length;

    [].forEach.call(el.dots.children, function (dot, i) {
      dot.removeAttribute('data-done');
      dot.removeAttribute('data-current');
      if (i < step) dot.setAttribute('data-done', '');
      if (i === step) dot.setAttribute('data-current', '');
    });

    el.answers.textContent = '';
    shuffled(q.answers).forEach(function (pair) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'answer';
      b.textContent = pair[0];
      b.addEventListener('click', function (e) { choose(pair[1], e); });
      li.appendChild(b);
      el.answers.appendChild(li);
    });

    el.back.hidden = (step === 0);
  }

  /* The button just pressed is gone, so focus has to go somewhere. For the
     keyboard that is the first answer; after a tap or a click it is the
     question, so that no answer looks already chosen. detail is 0 for keys. */
  el.question.tabIndex = -1;
  function moveOn(e) {
    (e.detail === 0 ? el.answers.querySelector('.answer') : el.question).focus({ preventScroll: true });
  }

  function choose(key, e) {
    picks[step] = key;
    if (step < DATA.questions.length - 1) {
      step++;
      renderQuestion();
      moveOn(e);
    } else {
      finish();
    }
  }

  el.back.addEventListener('click', function (e) {
    if (step === 0) return;
    step--;
    picks.length = step;
    renderQuestion();
    moveOn(e);
  });

  /* ---- scoring ----
     One point per answer; highest total wins. On a tie, the pastry chosen in
     the latest question among the tied ones wins — exactly the rule in
     quiz.json, including the tie-break, which a plain max() would get wrong. */
  function score() {
    var totals = {};
    picks.forEach(function (k) { totals[k] = (totals[k] || 0) + 1; });

    var best = -1;
    Object.keys(totals).forEach(function (k) { if (totals[k] > best) best = totals[k]; });

    var tied = Object.keys(totals).filter(function (k) { return totals[k] === best; });
    if (tied.length === 1) return tied[0];

    for (var i = picks.length - 1; i >= 0; i--) {
      if (tied.indexOf(picks[i]) !== -1) return picks[i];
    }
    return tied[0];
  }

  /* ---- result ---- */
  var current = null;
  var picture = null;    // the card as a file, for phones that can share one

  function cardUrl(key, kind) { return 'assets/img/cards/' + key + '-' + kind + '.jpg'; }

  /* Fetched before it is asked for: Safari only opens the share sheet straight
     from a tap, so there is no time to fetch it then. */
  function ready(key) {
    picture = null;
    if (!navigator.canShare) return;
    fetch(cardUrl(key, 'story')).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
      var f = new File([b], 'my-bookmark.jpg', { type: 'image/jpeg' });
      if (current === key && navigator.canShare({ files: [f] })) picture = f;
    }).catch(function () {});
  }

  function showResult(key) {
    var r = DATA.results[key];
    if (!r) return;
    current = key;

    var art = root.querySelector('[data-result-art]');
    art.src = img(r, 640);
    art.alt = r.name;

    root.querySelector('[data-result-name]').textContent = r.name;
    root.querySelector('[data-result-nickname]').textContent = r.nickname;
    root.querySelector('[data-result-description]').textContent = r.description;
    el.status.textContent = '';

    // The pictures are made ahead of time by tools/build-cards.mjs.
    var card = root.querySelector('[data-result-card]');
    card.src = cardUrl(key, 'story');
    card.alt = 'Your bookmark. ' + r.bookmark + ' ' + r.chapter;
    [].forEach.call(root.querySelectorAll('[data-result-save]'), function (a) {
      var kind = a.getAttribute('data-result-save');
      a.href = cardUrl(key, kind);
      a.download = 'blue-bookmark-' + key + '-' + kind + '.jpg';
    });
    ready(key);

    show('result');

    // Deep-linkable, and back/forward moves between result and quiz.
    var url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('result', key);
    history.replaceState({ result: key }, '', url);

    if (!reduceMotion.matches) {
      panels.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function finish() {
    showResult(score());
    var name = root.querySelector('[data-result-name]');
    name.tabIndex = -1;
    name.focus({ preventScroll: true });
  }

  /* ---- controls ---- */
  root.querySelector('[data-quiz-start]').addEventListener('click', function (e) {
    step = 0; picks = [];
    show('play');
    renderQuestion();
    moveOn(e);
  });

  root.querySelector('[data-result-retake]').addEventListener('click', function () {
    step = 0; picks = []; current = null;
    var url = new URL(window.location.href);
    url.search = '';
    history.replaceState({}, '', url);
    show('intro');
    root.querySelector('[data-quiz-start]').focus();
  });

  /* ---- share ---- */
  root.querySelector('[data-result-share]').addEventListener('click', function () {
    var r = DATA.results[current];
    if (!r) return;
    var text = DATA.shareText
      .replace('{name}', r.name)
      .replace('{nickname}', r.nickname);
    // Its own page per pastry, so the link unfurls with that pastry's picture.
    var url = new URL('pastry/' + current + '.html', window.location.href).href;

    if (navigator.share) {
      // Apps that take a picture tend to drop the link, so it goes in the text.
      navigator.share(picture ? { files: [picture], text: text + ' ' + url }
                              : { title: DATA.title, text: text, url: url }).catch(function () {});
      return;
    }
    var payload = text + ' ' + url;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(payload).then(function () {
        el.status.textContent = 'Copied — paste it wherever you like.';
      }, function () {
        el.status.textContent = payload;
      });
    } else {
      el.status.textContent = payload;
    }
  });

  /* ---- deep link: ?result=eclair opens straight on that result ---- */
  var query = new URLSearchParams(window.location.search);
  var wanted = query.get('result');
  var first = query.get('first');
  var friend = DATA.results[query.get('friend')];
  if (wanted && DATA.results[wanted]) {
    showResult(wanted);
  } else if (first && DATA.results[first]) {
    // The home page asked the first question. Carry on from the second.
    picks = [first];
    step = 1;
    show('play');
    renderQuestion();
    root.scrollIntoView({ block: 'start', behavior: 'instant' });
  } else if (friend) {
    el.subtitle.textContent = 'Your friend is ' + friend.name + ', ' + friend.nickname + '. Which one are you?';
    root.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  /* ---- click-to-load embed ---- */
  var embed = document.querySelector('[data-embed]');
  if (embed) {
    var load = embed.querySelector('[data-embed-load]');
    load.addEventListener('click', function () {
      var frame = document.createElement('iframe');
      frame.src = embed.getAttribute('data-embed-src');
      frame.title = embed.getAttribute('data-embed-title');
      frame.height = '420';
      frame.loading = 'lazy';
      frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      embed.textContent = '';
      embed.appendChild(frame);
    });
  }
})();
