# Ahmed El-Bourgy — author website

The official site for Ahmed El-Bourgy, author of *From Tomorrow*, *Sakura Slice
Café*, *The Perfect Sunrise* and *When You Were There* — all on Kindle — and
*The Blue Bookmark Bookshop*, coming soon.

**Live:** https://ahmedwalid4499.github.io/my-Author-website/

A hand-written static site — no framework, no build step, no dependencies at
runtime. Every page is plain HTML that GitHub Pages can serve as-is. The scripts
in `tools/` exist only to regenerate images and fonts and to QA the markup; they
never run in the browser.

---

## Running it locally

You can open `index.html` straight from disk, but fonts and the manifest behave
better over HTTP:

```bash
cd tools && npm install && npm run serve
```

Then visit http://127.0.0.1:8765. The dev server sends `no-store`, so edits show
up on reload, and it serves `404.html` for unknown paths exactly like GitHub
Pages does.

---

## Layout

```
index.html                  Home
books.html                  Every book
from-tomorrow.html          Book page
sakura-slice-cafe.html      Book page
the-perfect-sunrise.html    Book page
when-you-were-there.html    Book page
the-blue-bookmark-bookshop.html  Book page (announcement, not yet released)
the-bookshop.html           The pastry quiz and the playlist
aoi-shiori.html             Redirect stub for the old URL — delete when unused
arc.html                    Advance copies: what is running, how to verify it
about.html                  Full biography
press.html                  Press kit — bios, cover art, headshot, book details
contact.html                Contact and reading list
404.html                    Not-found page

favicon.ico  favicon.svg    Site icons
site.webmanifest            Icon + name metadata
robots.txt  sitemap.xml     Search engine directives

assets/
  css/site.css              The whole design system, sectioned and commented
  css/fonts.css             @font-face rules — generated, do not hand-edit
  fonts/*.woff2             Self-hosted webfonts
  fonts/src/                Font sources that aren't fetched from Google
  fonts/BlueBookmarkDisplay-LICENSE.txt
                            GPL notice — travels with the font it describes
  js/site.js                Nav, scroll reveal, petals, signup form, copy buttons
  img/covers/               Book covers — 4 widths × webp/jpg, plus a full-size master
  img/author/               Portrait — 3 widths × webp/jpg, plus a full-size master
  img/og/                   1200×630 social share cards, one per page
  img/icon/                 Favicons, touch icon, PWA icons, brand mark

tools/                      Build + QA scripts (never served)
```

Pages are flat `.html` files at the root and every asset path is **relative with
no leading slash**. That is deliberate: the site is served from a GitHub Pages
sub-path (`/my-Author-website/`), where a leading `/` would resolve to the wrong
place. The one exception is `404.html`, which GitHub serves for URLs at any
depth, so it uses absolute `/my-Author-website/...` paths throughout.

---

## Common edits

### Turn on the mailing list

This is the highest-value thing left to do. The signup form is already built,
styled and wired — it just has nowhere to post yet, so right now it falls back to
opening a pre-addressed email.

Pick a provider (Buttondown, Kit/ConvertKit, Mailchimp, or Formspree if you only
want the addresses), copy the form endpoint it gives you, and put it on **one
line** in `assets/js/site.js`:

```js
var NEWSLETTER_ENDPOINT = 'https://buttondown.email/api/emails/embed-subscribe/yourname';
```

The form then POSTs there and shows inline success and error states. Nothing else
needs to change. The form already carries a honeypot field for spam, and the
`<noscript>` fallback still gives readers a working mailto.

### Add a book

`tools/books.json` is the source of truth. The book grids, the footer book
lists, the press-kit cover downloads and the press-kit fact tables are all
generated from it, so you never edit those by hand.

1. Drop the cover in as `assets/img/covers/<slug>-full.jpg` (900 × 1436).
2. Add an entry to `tools/books.json`. Copy an existing one — `status` is
   `published` or `coming-soon`, and `og.hook` is the two italic lines on the
   social card.
3. `cd tools && npm run build` — covers, social card and all generated markup.
4. Copy a book page to `<slug>.html` and replace the prose and the `<head>`
   metadata. Point the `gen:` markers at the new slug — the structured data,
   the praise section, the books grid, the footer and the keep-in-touch block
   all regenerate themselves.
5. Add the page to `sitemap.xml`, and the book to the `ItemList` in
   `books.html`'s JSON-LD.
6. If the title uses new Japanese characters, add them to `JP_GLYPHS` in
   `tools/build-fonts.mjs` and run `npm run fonts`.
7. `npm run check` — it fails if any of steps 3–6 were missed.

Changing a book later (a new ASIN, a book going from coming-soon to published)
is usually just `books.json` plus `npm run render`.

### Use a custom domain

1. Add a `CNAME` file at the root containing the bare domain.
2. Point the DNS at GitHub Pages and enable the domain in the repo's
   Settings → Pages.
3. Find and replace `https://ahmedwalid4499.github.io/my-Author-website` with
   the new origin across all `.html` files, `sitemap.xml` and `robots.txt`.
4. In `404.html` only, replace the `/my-Author-website/` path prefix with `/`.

Relative asset paths mean nothing else has to change.

### Change the Japanese text

The Japanese webfont is subset down to exactly the characters used on the site
(about 10 KB instead of several megabytes). If you add a character that is not
already there it will fall back to a system font. Add it to `JP_GLYPHS` in
`tools/build-fonts.mjs` and run `npm run fonts`. `npm run check` fails if you
forget — that is how the 霧 on the 404 page was caught.

### The hand-lettered titles

*The Blue Bookmark Bookshop* has its own display face, taken from the cover's
lettering: **Blue Bookmark Display**, built from Purisa Bold (Thai Linux Working
Group) and licensed GPL v2 or later **with the font exception**. Serving a web
font is distributing the font, so three things travel together and must stay
together:

    assets/fonts/blue-bookmark-display.woff2            what the site serves
    assets/fonts/src/BlueBookmarkDisplay-Regular.ttf    what it was built from
    assets/fonts/BlueBookmarkDisplay-LICENSE.txt        the notice

`npm run fonts` re-compresses the TTF to woff2; no glyphs are added, removed or
redrawn. Text *set* in the face — the site, the cover, a PDF — is not affected
by the GPL. That is what the font exception is for.

Apply it with `.title--hand`, and only inside that book's world: the shop, the
pastries, the quiz, the playlist. On the site's own furniture it reads as the
website's voice instead of the book's, which is not what it is for.

The face carries 104 glyphs — ASCII, the curly quotes, the dashes, the ellipsis
— **and no accented letters**. A title that reaches for one would break into two
typefaces mid-word, so `npm run check` reads the glyph list out of the TTF and
fails on any `.title--hand` that sets a character the face hasn't got. Try it:
put *Sakura Slice Café* in one.

---

## The design, and why

Every cover does the same thing: saturated colour along the top, dissolving into
bare watercolour paper at the bottom, with the type down on the dry part. The
site is built from those two materials.

- **Grounds** are paper. `--wash-warm` puts a soft bloom at the top of
  alternating sections and lets it dissolve before any text starts.
- **`--paper-deep` #f0e0cb is the contrast floor.** It is the deepest ground a
  wash can produce, and every accent-text colour is tuned against *it*, not
  against flat cream. Do not deepen it — `npm run check` fails if an accent
  stops clearing 4.5:1 there. (That check caught a real bug: the old
  `--gold-deep` #8f6029 measured 4.19:1 under a wash.)
- **One accent per book**, sampled from its own cover, set by
  `<body data-book="slug">`. `--accent` is decoration only; `--accent-ink` is
  the text-safe variant. Seven uses, listed in §18 of `site.css`. An eighth is
  how a site with five accents loses its centre.
- **Dark sections are navy** `--ink-blue` #16304f rather than the old brown.
  If you prefer the brown, change that one token back — every value on it is
  verified against both.
- **Type**: Cormorant ships a 300–500 weight axis and the site only ever used
  300, which at 5.4rem is a hairline. Displays are 500 now, body Lato is 400.
  Net cost: 68 bytes. The italic file caps at 400, so italic runs set it
  explicitly or the browser synthesises a fake bold.
- **Grain** is a 347-byte SVG tile on `<body>` at 7% opacity. It is texture
  *and* dither — without it the 10%-alpha washes band on 8-bit panels. Ceiling
  is 10%. Never put it on a fixed overlay above the art.
- **Covers are objects**: a spine gradient, a 3px fore-edge sliver sitting
  *outside* the box, and a shadow mixed from the book's own accent. This is why
  `.cover` must never get `overflow: hidden`.
- **Covers are not all the same shape.** The Blue Bookmark is 2:3, the other
  four are 900×1436. `.cover` carries no `aspect-ratio`; each image's own
  `width`/`height` attributes reserve its space, so nothing is ever cropped and
  there is still no layout shift. `coverW`/`coverH` in `books.json` feed those
  attributes.
- **The Blue Bookmark title is the lettering from its cover**, lifted off the
  sky by `tools/extract-wordmark.mjs` and saved to `assets/img/wordmark/`. It
  is cream and pink, so it only reads on a dark ground — that is why both its
  hero and the home hero are cobalt. Never place it on paper.

---

## The Bookshop page

`the-bookshop.html` holds three things: the "Which Pastry Are You?" quiz, the
wallpapers and bookmarks to take home, and the playlist. All are driven by data files, so the words live in one place:

- `tools/quiz.json` — 7 questions, 6 results, the scoring rule, the share text
- `tools/playlist.json` — the tracks and the moment in the book each belongs to

Run `npm run render` after editing either. The quiz data is **inlined into the
page** at build time rather than fetched, so nothing can half-load; the
tracklist is server-rendered so the page is still worth reading with JavaScript
off.

The quiz's first question is also asked on the home page, and each result has a
page in `pastry/` whose only job is to give a shared link its own picture.
`npm run render` writes both.

After changing a result's name, nickname, line or chapter in `quiz.json`, also
run `npm run cards`. It remakes the share cards, wallpapers, link previews and
`assets/bookmarks.pdf`, and needs Google Chrome.

Three things worth knowing before you change it:

- **Punctuation is normalised at render time.** Your JSON keeps its straight
  apostrophes; the page gets the site's curly ones. The files stay byte-for-byte
  as you wrote them.
- **Spotify is click-to-load.** The player is only fetched once a reader asks
  for it, so the page makes no third-party request and sets no cookie on its
  own. The whole site otherwise loads nothing from anyone else, and an
  always-on embed would have quietly ended that. Verified: zero third-party
  requests until the button is pressed.
- **New Japanese needs new glyphs.** Several track titles are in Japanese, so
  `JP_GLYPHS` in `tools/build-fonts.mjs` grew to cover them. Add a track with
  new characters and you must add them too, then `npm run fonts`.

The result card is drawn with `<canvas>` at 1080×1350 — Instagram's portrait
size — from the same images the page already uses, so it needs no network and
the canvas is never tainted.

---

## The recipes

Every pastry on the book page opens its recipe in a dialog with two tabs: the
way Mirai makes it, and the way you actually can. The words live in
`tools/recipes.json` and are inlined into the page by `npm run render`, the same
way the quiz data is, so nothing is fetched when a card is clicked and the
markup can't drift from the source.

A card is wired to a recipe in `PASTRY_CARDS` in `tools/render.mjs`, which maps
the grid's slug to a key in `recipes.json`. A card may carry its own short
`name` and `cue`: the birthday cake does, because its real title runs to seven
words and would make that one card twice its neighbours' height. A card with its
own label doesn't show the recipe's Japanese either — the two wouldn't match.
Point a card at `recipe: null` and it renders as an illustration with no button,
which is what the cake was before it had a recipe.

Two things to know:

- **New Japanese needs new glyphs**, as everywhere else. A pastry name in
  Japanese means adding its characters to `JP_GLYPHS` and running
  `npm run fonts`; `npm run check` fails if you forget.
- **The dialog takes focus on its sheet, not its first tab.** Focusing a control
  by script makes some browsers treat it as keyboard focus and draw the focus
  ring, which then follows the selection around for a reader using a mouse. The
  sheet isn't a control, so it takes focus silently. Keyboard users still get
  rings, because they're still using the keyboard.

---

## Two things waiting on you

Both are slots the site already has. Fill them in `tools/books.json`, run
`npm run render`, and they appear. Leave them empty and nothing shows — no
gap, no placeholder.

### A review someone wrote

```json
"praise": [
  {
    "quote": "What they actually said.",
    "source": "Who said it",
    "url": "https://… (optional, links the attribution)"
  }
]
```

The *Praise* section on that book's page hides itself while the list is empty
and appears the moment it isn't. Quotes are printed as written and never
rewritten, and `source` is required: an unattributed rave is worth less than
no rave at all.

### When a book came out

```json
"published": "14 March 2026"
```

It then shows in the press kit's fact sheet and as `datePublished` in the
book's structured data, which is what a search result reads. Nothing invents
this: while it is `null`, no date is claimed anywhere.

### And one thing the repo cannot hold

There is no photograph of the author on the site. For a reader it is optional;
for a reviewer, a bookseller or a festival programme it is the first thing
asked for, and the press kit currently cannot offer one. A plain
head-and-shoulders shot in reasonable light is enough — `tools/build-images.mjs`
makes the three sizes and the press-kit download from one file.

---

## Writing to your readers

`tools/admin/` is your own page for writing to people. It runs on your Mac.

```bash
cd tools && npm run admin      # http://127.0.0.1:8899
```

Four tabs: write the letter and watch it take shape, keep the contact list,
send, and see what has already gone out. Two kinds of letter — anything you
write yourself, and the advance copy, which is themed to the book and carries
the EPUB.

**It cannot live on the website.** GitHub Pages has no server behind it, so it
could not send mail or hold a password, and a public send-mail page would let
anyone write to your readers as you. The panel binds to `127.0.0.1` and dies
with the terminal.

Sending goes through your own Gmail with an app password you type into the
page, which is also what makes an advance copy provably you: a message that
genuinely leaves your account carries Google's DKIM signature. A well-designed
email proves nothing on its own.

Every message is assembled and sent by `tools/mail.mjs` — one builder, so the
preview, the `.eml` on disk and the mail that leaves are the same bytes.
Pictures are attached and referenced as `cid:`, never fetched, so nobody gets
a tracking pixel and the letter still reads with images off.

Each person gets their own message. Nobody shares a To: line with anyone else.

`node arc/build.mjs` still builds the advance copy without the UI.

The other half of an ARC campaign is `arc.html`, which states the campaign
actually running. The email points readers at it so they can check
independently. **Keep that page current** — it is worth nothing if it goes
stale, and the note in the HTML says so.

Your contact list, drafts, send history and built mail are all git-ignored.
Reader addresses, your correspondence and an unreleased manuscript must not
reach a public repo. Full detail in `tools/admin/README.md`.

---

## Checking your work

```bash
cd tools && npm run check
```

It also runs on GitHub, on every push — see `.github/workflows/check.yml`. A
red mark on a commit means fix it now, not "it was caught in time": Pages
publishes whatever is on `main` either way.

`check.mjs` parses every page and reports: broken internal links and missing
assets, duplicate `id`s, missing or skipped headings, images without
`alt`/`width`/`height`, `target="_blank"` without `rel="noopener"`, inline
styles, class names that do not exist in `site.css`, missing or wrong
canonical/Open Graph metadata, unlabelled form inputs, invalid JSON-LD,
leading-slash paths that would break on the Pages sub-path, and Japanese
characters used on a page but missing from the subset webfont.

Five of the checks exist because something specific went wrong once:

- **Accent contrast.** Every book's accent is measured against `--paper-deep`,
  the deepest ground the washes produce. One accent passed on cream and failed
  there, invisibly, until a wash landed on top of it.
- **The hand face's glyphs.** Blue Bookmark Display has no accented letters, so
  a `.title--hand` that reaches for one breaks into two typefaces mid-word.
- **How many books there are.** Four pages say the number in prose. It is right
  today and wrong the morning the fifth goes up, in the places nobody looks.
- **A book's own links.** Two book pages pointed at the author page where the
  book page belonged, for months, because the link did not exist when they were
  written and nobody went back.
- **Weight.** This site was once a single 2 MB `index.html` with the
  photographs base64'd into it. There are budgets now, and a hard line on
  `data:` URIs, which is how it happened.

Each of those was verified to actually fail by breaking the thing on purpose. A
check that cannot fail is worse than no check: it reports success either way.

It also cross-checks the site against `tools/books.json`: every book has a page,
a full set of cover derivatives and a social card; a published book shows its
ASIN; the `books.html` structured-data list matches, in order; every page is in
`sitemap.xml`; and the generated markup is current (`npm run render` would be a
no-op).

Run it after any edit. It should print `No problems found.`

---

## Notes on how it is built

**Performance.** The previous version of this site was a single 2 MB HTML file
with every image base64-inlined — and each book cover embedded twice. Images are
now real files served at four widths in WebP with JPEG fallbacks, so a phone
downloads roughly 30 KB per cover instead of 300 KB. Fonts are self-hosted
(no third-party connection), Cormorant Garamond is a variable font so one file
covers every weight, and the Japanese face is glyph-subset. Every image declares
its dimensions, so nothing shifts as the page loads.

**Accessibility.** Skip link, visible focus rings that stay legible on both the
cream and ink backgrounds, 44px minimum touch targets, a keyboard-operable mobile
menu that closes on Escape and returns focus, labelled form fields, and
`aria-current` on the active nav item. Body and small text meet WCAG AA contrast
on their backgrounds — note that `--gold` is decorative only; `--gold-deep` is
the variant that passes as text on cream. Everything animated is disabled under
`prefers-reduced-motion`, including the falling petals.

**Resilience.** Scroll-reveal is gated behind a `.js` class, so with scripting
blocked the content is simply visible rather than stuck invisible, and a
`beforeprint` handler plus print styles make sure unscrolled sections still
print.

**Honesty.** There are no invented review quotes, ratings, publication dates,
page counts, ISBNs or press mentions anywhere on this site. The press kit has
HTML comments marking where those belong once they exist. The old Goodreads
reviews widget was removed rather than repaired: it was embedded with an
unfilled `DEVELOPER_ID`, sandboxed so it could not run, and the widget has since
been deprecated. Book pages link out to Goodreads and Amazon instead.
