/**
 * What a reader takes away from the quiz, one set per pastry, from quiz.json:
 *
 *   assets/img/cards/<key>-story.jpg      1080x1920   Instagram and TikTok stories
 *   assets/img/cards/<key>-post.jpg       1080x1350   a feed post
 *   assets/img/cards/<key>-wallpaper.jpg  1290x2796   a phone lock screen
 *   assets/img/cards/<key>-og.jpg         1200x630    the preview when a result is shared
 *   ...-wallpaper-300.webp                its thumbnail on the page
 *   assets/img/cards/bookmarks.webp       the picture beside the download
 *   assets/bookmarks.pdf                  A4          all six, to print and cut out
 *
 * Laid out as HTML and photographed by Chrome, so they use the site's own
 * fonts. They used to be drawn on a canvas in the reader's browser, in
 * whatever serif that browser had, with the lines guessed at.
 *
 *   npm run cards            needs Google Chrome; set CHROME to its path if it
 *                            is not in the usual place
 */
import { execFile } from 'child_process';
import { promisify } from 'util';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import sharp from 'sharp';

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets/img/cards');
const TMP = mkdtempSync(path.join(os.tmpdir(), 'cards-'));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const QUIZ = JSON.parse(readFileSync(path.join(ROOT, 'tools/quiz.json'), 'utf8'));
const SITE = JSON.parse(readFileSync(path.join(ROOT, 'tools/books.json'), 'utf8')).site.replace(/^https:\/\//, '');
mkdirSync(OUT, { recursive: true });

const at = (rel) => pathToFileURL(path.join(ROOT, rel)).href;

// The paper each pastry is served on, taken from its own illustration.
const PAPER = {
  cheesecake: '#f1bdb8', tart: '#bccbee', millefeuille: '#f0cfa4',
  creampuff: '#f3dda0', eclair: '#dcbfa3', hotchocolate: '#a9c6df',
};

const typo = (s) => s.replace(/"([^"]*)"/g, '“$1”').replace(/'/g, '’');
// The cover's lettering has no accents, so the one it needs is drawn on.
const hand = (s) => typo(s)
  .replace(/-/g, '\u2060-\u2060').replace(/É/g, '<span class="acute">E</span>');

const CSS = `
@import url('${at('assets/css/fonts.css')}');
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 100%; height: 100%; overflow: hidden; }
body { font-family: 'Cormorant Garamond'; color: #fdf8f0; -webkit-print-color-adjust: exact; }
.card { position: relative; width: 100vw; height: 100vh; overflow: hidden; background: var(--paper); }
.card::before { content: ''; position: absolute; inset: 0;
  background: radial-gradient(circle at 50% 42%, #fff9 0, #fff0 62%); }
.mark { position: absolute; left: 50%; top: 0; translate: -50% 0; width: var(--w); height: var(--h);
  filter: drop-shadow(0 18px 30px #16304f59); }
.mark::before { content: ''; position: absolute; inset: 0; background: linear-gradient(#1b4677, #16304f 70%);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - var(--v)), 0 100%); }
.mark::after { content: ''; position: absolute; inset: 0 22px 22px; background: #c8915a;
  clip-path: polygon(0 0, 2px 0, 2px calc(100% - 4px), 50% calc(100% - var(--v) - 4px), calc(100% - 2px) calc(100% - 4px), calc(100% - 2px) 0, 100% 0, 100% 100%, 50% calc(100% - var(--v)), 0 100%); }
.in { position: absolute; z-index: 1; inset: 0; display: flex; flex-direction: column; align-items: center; text-align: center; padding: var(--pad); }
.you { font: 400 30px Lato; letter-spacing: .02em; color: #bcd8f5; }
.name { font-family: 'Blue Bookmark Display'; font-weight: 400; line-height: 1.12; margin-top: 26px; text-wrap: balance; }
.nick { font-style: italic; font-size: 46px; color: #f0cfa0; margin-top: 14px; line-height: 1.15; text-wrap: balance; }
.art { flex: 1; min-height: 0; width: 100%; position: relative; margin: 30px 0; }
.art img { position: absolute; left: 50%; top: 50%; translate: -50% -50%; max-width: none; height: 100%; width: 118%; object-fit: contain;
  filter: drop-shadow(0 24px 26px #0008); }
.line { font-style: italic; font-size: 52px; line-height: 1.22; text-wrap: balance; }
.chap { font: 400 24px/1.4 Lato; color: #bcd8f5; margin-top: 24px; }
.foot { position: absolute; left: 0; right: 0; bottom: var(--b); text-align: center; color: #16304f; }
.foot b { display: block; font: 400 50px/1.1 'Blue Bookmark Display'; }
.foot span { font: 400 26px Lato; display: block; margin-top: 12px; }
.word { width: var(--ww); display: block; }
.acute { position: relative; }
.acute::after { content: ''; position: absolute; left: .3em; top: .02em; width: .3em; height: .085em; border-radius: 1em; background: currentColor; rotate: -32deg; }
`;

// A hyphen is a place to break, and Mille-Feuille should not.
const nameSize = (n, big) => big * (n.length > 24 ? .62 : n.length > 16 ? .82 : n.includes('-') ? .84 : 1);
const wordmark = '<img class="word" src="' + at('assets/img/wordmark/blue-bookmark-bookshop-776.png') + '">';
const art = (r) => `<div class="art"><img src="${at(`assets/img/pastry/${path.basename(r.image, '.png')}-640.webp`)}"></div>`;

const body = (key, r, big) => `
  <p class="you">You are</p>
  <h1 class="name" style="font-size:${nameSize(r.name, big)}px">${hand(r.name)}</h1>
  <p class="nick">${typo(r.nickname)}</p>${art(r)}
  <p class="line">${typo(r.bookmark)}</p>
  <p class="chap">${typo(r.chapter)}</p>`;

const FORMATS = {
  story: { w: 1080, h: 1920, html: (k, r) => `
    <div class="mark" style="--w:820px;--h:1640px;--v:120px"><div class="in" style="--pad:150px 74px 170px;--ww:330px">
      ${body(k, r, 118)}<div style="margin-top:44px">${wordmark}</div></div></div>
    <div class="foot" style="--b:70px"><b>Which pastry are you?</b><span>${SITE}</span></div>` },
  post: { w: 1080, h: 1350, html: (k, r) => `
    <div class="mark tight" style="--w:860px;--h:1210px;--v:80px"><div class="in" style="--pad:44px 60px 112px;--ww:210px">
      ${body(k, r, 88)}<div style="margin-top:20px">${wordmark}</div></div></div>
    <div class="foot" style="--b:34px"><b>Which pastry are you?</b><span>${SITE}</span></div>` },
  wallpaper: { w: 1290, h: 2796, html: (k, r) => `
    <div class="mark" style="--w:1290px;--h:0px"></div>
    <div class="wall">${art(r)}<p class="line">${typo(r.bookmark)}</p>
    <div style="margin-top:90px;--ww:380px">${wordmark}</div></div>` },
  og: { w: 1200, h: 630, html: (k, r) => `
    <div class="ogart">${art(r)}</div>
    <div class="ogtext"><p class="you">I am</p>
    <h1 class="name" style="font-size:${nameSize(r.name, 86)}px">${hand(r.name)}</h1>
    <p class="nick">${typo(r.nickname)}</p>
    <p class="chap" style="font-size:30px;margin-top:36px;color:#fdf8f0">Which pastry are you?</p></div>` },
};
const EXTRA = `
.tight .name { margin-top: 16px; } .tight .nick { font-size: 40px; margin-top: 8px; } .tight .art { margin: 18px 0; } .tight .art img { width: 100%; } .tight .line { font-size: 45px; } .tight .chap { margin-top: 14px; font-size: 22px; }
.tight + .foot b { font-size: 42px; } .tight + .foot span { font-size: 24px; margin-top: 6px; }
.wall { position: absolute; inset: 0; background: linear-gradient(#24568f, #16304f 62%); display: flex; flex-direction: column; align-items: center; text-align: center; padding: 900px 150px 330px; }
.wall .art { margin: 0 0 90px; } .wall .art img { width: 100%; }
.wall .line { font-size: 78px; }
.ogart { position: absolute; left: 20px; top: 40px; width: 520px; height: 550px; display: flex; } .ogart .art { margin: 0; } .ogart .art img { width: 92%; }
.ogtext { position: absolute; inset: 0 0 0 560px; background: linear-gradient(#1b4677, #16304f); padding: 0 60px; display: flex; flex-direction: column; justify-content: center; }
.ogtext .nick { font-size: 44px; }
.sheet { position: relative; width: 210mm; height: 297mm; break-after: page; display: flex; justify-content: center; align-items: center; gap: 7mm; background: #fff; }
.slip { position: relative; width: 56mm; height: 200mm; outline: .2mm dashed #999; outline-offset: 0; background: linear-gradient(#1b4677, #16304f 70%); display: flex; flex-direction: column; align-items: center; text-align: center; padding: 20mm 6mm 9mm; }
.slip::before { content: ''; position: absolute; top: 7mm; width: 5mm; height: 5mm; border-radius: 50%; border: .3mm solid #c8915a; }
.slip .art { margin: 4mm 0; } .slip .art img { width: 100%; }
.slip .art img { filter: none; } .slip .name { font-size: 6.6mm; margin: 0; } .slip .nick { font-size: 4.2mm; margin-top: 1.5mm; }
.slip .line { font-size: 5.5mm; line-height: 1.3; } .slip .chap { text-wrap: balance; font-size: 2.5mm; margin-top: 4mm; } .slip .word { --ww: 27mm; margin-top: 7mm; }
.fan { position: absolute; left: 0; top: 0; width: 1200px; height: 660px; display: flex; justify-content: center; align-items: center; gap: 70px; }
.fan .slip { zoom: .78; outline: 0; flex: none; box-shadow: 0 14px 34px #16304f55; } .fan .slip:nth-child(1) { rotate: -4deg; } .fan .slip:nth-child(3) { rotate: 4deg; }
.cut { position: absolute; bottom: 12mm; font: 400 3mm Lato; color: #5a4332; }
`;

const page = (html, paper, css = '') =>
  `<!doctype html><meta charset="utf-8"><style>${CSS}${EXTRA}${css}</style><body style="--paper:${paper}">${html}`;

async function chrome(name, html, args) {
  const file = path.join(TMP, `${name}.html`);
  writeFileSync(file, html);
  await run(CHROME, ['--headless=new', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files',
    '--virtual-time-budget=4000', `--user-data-dir=${path.join(TMP, 'p-' + name)}`, ...args, pathToFileURL(file).href]);
}

const only = process.argv[2];            // `node build-cards.mjs tart` while designing
const jobs = [];
for (const [key, r] of Object.entries(QUIZ.results)) {
  if (only && only !== key) continue;
  for (const [fmt, f] of Object.entries(FORMATS)) {
    jobs.push(async () => {
      const png = path.join(TMP, `${key}-${fmt}.png`);
      // Chrome keeps some of a headless window for itself, so ask for more and crop.
      await chrome(`${key}-${fmt}`, page(`<div class="card" style="width:${f.w}px;height:${f.h}px">${f.html(key, r)}</div>`, PAPER[key]),
        [`--window-size=${f.w},${f.h + 200}`, `--screenshot=${png}`]);
      await sharp(png).extract({ left: 0, top: 0, width: f.w, height: f.h })
        .jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(OUT, `${key}-${fmt}.jpg`));
      if (fmt === 'wallpaper') await sharp(png).extract({ left: 0, top: 0, width: f.w, height: f.h })
        .resize(300, 650).webp({ quality: 82 }).toFile(path.join(OUT, `${key}-wallpaper-300.webp`));
    });
  }
}
if (!only) jobs.push(async () => {
  const slips = Object.values(QUIZ.results).map((r) => `<div class="slip"><h1 class="name" style="font-size:${nameSize(r.name, 6.8)}mm">${hand(r.name)}</h1>
    <p class="nick">${typo(r.nickname)}</p>${art(r)}<p class="line">${typo(r.bookmark)}</p><p class="chap">${typo(r.chapter)}</p>${wordmark}</div>`);
  const sheets = [slips.slice(0, 3), slips.slice(3)].map((s) =>
    `<div class="sheet">${s.join('')}<p class="cut">Print at 100% on card. Cut along the dashes, punch the circle, add a ribbon.</p></div>`).join('');
  await chrome('sheet', page(sheets, '#fff', 'html,body{overflow:visible;height:auto}'),
    ['--no-pdf-header-footer', `--print-to-pdf=${path.join(ROOT, 'assets/bookmarks.pdf')}`]);
  const png = path.join(TMP, 'fan.png');
  await chrome('fan', page(`<div class="fan">${slips.slice(0, 3).join('')}</div>`, '#fff', 'html,body{background:transparent}'),
    ['--window-size=1200,960', '--default-background-color=00000000', `--screenshot=${png}`]);
  await sharp(png).extract({ left: 0, top: 0, width: 1200, height: 660 }).webp({ quality: 86 }).toFile(path.join(OUT, 'bookmarks.webp'));
});

// Three at a time: each one is a browser.
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); }));
rmSync(TMP, { recursive: true, force: true });
console.log('cards written to assets/img/cards, bookmarks to assets/bookmarks.pdf');
