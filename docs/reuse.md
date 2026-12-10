# Reuse the calculator or the whole page

## Run it locally

With Node 24, run `npm ci` and `npm run dev`. For a static build, run
`npm run build` and serve `dist/`. To host the page under a subpath, set
`BASE_PATH`, for example `BASE_PATH=/oregon-uhp-explainer/ npm run build`.
Use `npm run preview` to check a build locally, with the same `BASE_PATH`.

To make the PDF of the explainer, run `npm run pdf` after the build, with the
same `BASE_PATH`. It needs Chrome or Chromium (set `CHROME_PATH` if it is not
in a usual place) and writes `dist/oregon-uhp-explainer.pdf`, which the page's
"Download this page as a PDF" link points to. Set `PUBLIC_URL` to the address
the site is published at, so the PDF's links and its notes about the
calculators point there; without it the links stay relative. The Pages
workflow sets it to the repository's own Pages address.

`PUBLIC_URL` set for the build also gives each page link-preview tags (Open
Graph and Twitter), so a link to it shared in a post, a message or an email
shows the share card, `public/share-card.png`. Those tags need full addresses,
so without `PUBLIC_URL` the pages have none. The card's text is in
`src/site/share.ts`; after changing it, or the snapshot, run
`npm run share-card` (it needs Chrome too) and commit the new picture.

The build produces a small site: the explainer at the root, the calculator
alone at `calculator/`, and `demo/`, a page that shows each way of embedding
the calculator with working examples. The demo page loads the built library,
so open it from a build (`npm run build`, then `npm run preview`), not from
`npm run dev`.

The calculator can be reused two ways, and [the whole explainer page](#the-whole-explainer-page-in-your-own-site)
can be placed in your own site.

## As a page, for an iframe

`dist/calculator/index.html` is the calculator alone. Point an iframe at it,
give the iframe the title “Oregon Universal Health Plan calculator
(unofficial)” and enough height for the space available. The calculator
scrolls inside the frame as needed. Nothing on the host page has to run a
script. The page opens in light colors; add `?theme=dark` to the iframe's
address for dark, or `?theme=auto` to follow the reader's system setting.

## As a module, mounted in your own page

Each [release](https://github.com/Malcom-IO/oregon-uhp-explainer/releases) has these
three files ready to download, with checksums, so you need not build them yourself.
They are also on npm: `npm install oregon-uhp-explainer`, then
`import { mount } from 'oregon-uhp-explainer'` and
`import 'oregon-uhp-explainer/oregon-uhp.css'`.
`dist/lib/oregon-uhp.js` exports `mount`, `dist/lib/oregon-uhp.css` holds
the styles, and `dist/lib/oregon-uhp.d.ts` describes them for TypeScript. Copy the files to your site. The script carries the MIT license
notice in a comment; keep it. If your bundler moves license comments into a
separate file (Angular's `3rdpartylicenses.txt`, for example), publish that file
with your site so the notice still reaches readers. The page build includes the
same notice as `dist/LICENSE.txt`.

```html
<link rel="stylesheet" href="/your-path/oregon-uhp.css">
<div id="uhp-calculator"></div>
<script type="module">
  import { mount } from '/your-path/oregon-uhp.js';
  mount(document.getElementById('uhp-calculator'), { theme: 'light', headingLevel: 2 });
</script>
```

`mount(host, options)` replaces the host element's contents and returns a
function that removes the calculator. A project that bundles TypeScript and
CSS imports can import `mount` from `src/widget/index.ts` instead. Options, all
optional:

| Option | Meaning |
| --- | --- |
| `theme` | `'light'`, `'dark'` or `'auto'`. `auto`, the default, follows the reader's system setting. Name a theme if your page has one fixed look. |
| `headingLevel` | `1`, `2` or `3`: the heading level of the calculator's title. The default is `2`. Headings inside the calculator follow from it. |
| `show` | `'all'` (the default), `'household'` or `'employer'`: which calculator to show. |
| `guided` | The household calculator opens on guided questions, one at a time, with nothing filled in and no amount until they are answered. The full calculator then opens holding the answers, with a way back to the questions. Pass `false` to open the full calculator at once, on the Board's example household, as before 1.4.0. `show: 'employer'` has no questions. |
| `header` | `false` leaves out the title, the source snapshot line and the “unofficial” note. The page around the calculator must then state all three itself. |
| `sectionTitles` | `false` leaves out the section titles ("Household calculator", "Employer payroll tax calculator") under a heading your page already has. Each section keeps the title as its accessible name, and the headings inside move up a level. |
| `initialCoverage` | `'employer'` (the default), `'own'`, `'medicare'`, `'ohp'` or `'none'`: how the household is covered today. It sets the employer it implies and the starting “what you pay now”: an example that follows the coverage, the household size, the employer and, for `'own'`, the income. It keeps following them until the reader types an amount. [SOURCES.md](../SOURCES.md#our-calculations-not-published-figures) lists the amounts. |
| `initialIncome`, `initialHouseholdSize`, `initialEmployer`, `initialPayroll`, `initialWages`, `initialCurrentCost` | Starting values. A value the matching field would not accept is ignored. `initialWages` is the part of the income that is wages; left out, all of it is. `initialCurrentCost` counts as the reader's own amount: the example does not replace it. |
| `initialPayrollUnknown` | `true` starts with “I don’t know” ticked for the employer's payroll. Each model then shows a range, from its amount at the very largest employers to its amount at an employer too small to owe the payroll tax. |
| `initialBusinessKind`, `initialBusinessPayroll`, `initialBusinessSpend` | Starting values for the employer calculator: `'private'` or `'public'`, a payroll above zero, and current benefit spending. |

The household calculator opens on its guided questions, with nothing filled in.
Starting values you pass for the household are not shown as the reader's answers;
they apply to the full calculator, when you pass `guided: false`. "Just looking"
always opens the Board's example household. After the questions, a calculator narrower than 60em shows
the results first, with the answers folded under a "Change your answers" button,
and the employer calculator sits closed under one line, "Are you an employer? See
the payroll tax calculator".

With `guided: false` the calculator opens with results already showing: the Board's
example couple, with $85,000 of income, a private employer with an $8.5 million
payroll, and the $4,700 a year the Board says such a couple pays today. The employer
calculator opens with an example $1.1 million payroll and $110,000 of benefit
spending, labeled as an example. Readers change any of it and the results follow as
they type.

## The whole explainer page, in your own site

The npm package also carries the explainer page itself: its text, tables and charts as
HTML, with every figure already filled in and checked by this project's tests. A site
that places it gets each correction with a version bump, instead of keeping a copy by
hand.

```js
import { explainerHtml, enhanceExplainer } from 'oregon-uhp-explainer/explainer';
import 'oregon-uhp-explainer/explainer.css';
import 'oregon-uhp-explainer/oregon-uhp.css'; // the calculators inside the page

// While your page is built or prerendered, so it reads complete without scripts:
const html = explainerHtml({ bar: false, skipLink: false, anchorBase: '/health-plan' });

// In the browser, once that HTML is in the document:
const page = document.querySelector('.uhp-page');
const explainer = enhanceExplainer(page, { theme: 'light' });
// explainer.setTheme('dark') when your own light and dark control changes;
// explainer.destroy() when your site removes the page.
```

`explainerHtml(options)` returns one `<div class="uhp-page">` element as a string. It
is the page as [the project's site](https://malcom-io.github.io/oregon-uhp-explainer/)
shows it, from the title to the footer with its license and credit lines. Links that
are relative on that site (the calculator page, the comparison page, the demo and the
PDF) are full addresses to it. Options, all optional:

| Option | Meaning |
| --- | --- |
| `bar` | `false` leaves out the bar that stays at the top, with the title, "Check this page" and the light and dark button. Use it when your site has its own header. |
| `skipLink` | `false` leaves out the "Skip to the short version" link, for a site with its own. |
| `anchorBase` | The address of your page, put before every in-page link, so `#sources` becomes `/health-plan#sources`. Needed where your document has a `<base>` element (an Angular app, for example), which would otherwise send those links to another page. |
| `theme` | The look the page starts in: `'light'` (the default), `'dark'`, or `'auto'` to follow the reader's device. |

Put the string into your page as it is. The charts are drawn with `style` attributes and
inline SVG, and the scripts find their places by `id` and `data-` attributes, so a
sanitizer that strips those breaks the page. In Angular, `[innerHTML]` sanitizes: pass
the string through `DomSanitizer.bypassSecurityTrustHtml`. The HTML comes from this
package at the version you pinned and holds no script.

`enhanceExplainer(page, { theme, guided })` adds what scripts add: the two calculators, the
picker over the Board's example households, and collapsed sections opened for printing.
It changes nothing outside the page element, reads nothing from the address and stores
nothing. It returns `setTheme(theme)` and `destroy()`; `destroy` puts the element back
as it was placed. Without a `theme`, the page keeps the look `explainerHtml` gave it. The household calculator opens on its guided questions; pass `guided: false` for the full calculator on the Board's example household at once. Run it in the browser only. The module also exports `version`,
`snapshot` and `siteUrl`.

### Where it can go in your page

- **Once per page.** The element holds fixed ids (`#sources`, `#calculator` and so on) that
  its own links and scripts use. Two copies in one document repeat every id, so place one.
- **Outside your own `<main>`.** The element holds its own `<main>` landmark, around
  everything between its header and footer. HTML allows one visible `<main>` in a document,
  so put the element beside your site's header and footer, not inside a `<main>` of yours.
  If your layout needs a wrapper around it, use a `<div>`.
- **It brings the page's `<h1>`.** Its title is an `<h1>`, with `<h2>` sections under it.
  Use it as the page's main heading, and leave out a second `<h1>` of your own.
- **A `<base>` element needs `anchorBase`**, as in the table above. Without it, in-page
  links lead to your base address.
- **Your own forms and navigation are left alone.** Scripts and styles act only inside the
  element, and the page's fields have ids that start with `oregon-uhp-`.

The project's tests place the page in a host document with a `<base>` address, its own
navigation and its own form, and check each of these points.

### Which version its links lead to

Links to this project's SOURCES.md and docs point at the files of the version you
installed (its release tag), and the "Download this page as a PDF" link leads to that
release's own PDF. The calculator page, the comparison page and the embedding demo are
only on the project's site, which always shows the current version. The page's footer
says so, with the version and source snapshot of the page you placed, so a reader of an
older version is told that those pages may be newer.

Every style rule is under `.uhp-page`, so the page's styles do not reach the rest of
your site, and the [color properties below](#colors-and-font) restyle the page and both
calculators together. Your own content goes before or after the element.

Please keep the page whole and unofficial: the notice at its top, the sources, and the
footer's license and credit lines are part of it. Its text is under
[CC BY 4.0](../LICENSE-CONTENT.md), which asks for credit, a link to the license and a
note of any changes; its markup, styles and scripts are under the MIT license. This
project takes no position on the plan. If you place the page beside your own views,
make clear which words are yours.

## The example households, as data

The twelve households in the explainer's "Example households, side by side" table are
also a module of their own, for a site that lays them out itself. It is on npm as
`oregon-uhp-explainer/households` and is built as `dist/lib/households.js` with
`dist/lib/households.d.ts`. It has no page or calculator code and needs no browser.

```js
import { exampleHouseholds, examplePrivateRate } from 'oregon-uhp-explainer/households';

for (const household of exampleHouseholds) {
  console.log(household.who, household.income, household.now, household.sourceLabel, household.contributions);
}
```

Each row, in the table's order:

| Field | What it is |
| --- | --- |
| `who`, `detail` | The household in words: "Couple, private employer"; "2 people, the median for two". |
| `size`, `income`, `wages` | People, adjusted gross income, and the part of income that is wages (0 where there are none). |
| `employer` | Who pays the wages: `'private'`, `'public'` or `'none'`. |
| `coverage` | How the household is covered today: `'employer'`, `'own'` or `'medicare'`. |
| `now` | What it pays for health care today, dollars a year: the calculator's example for the same household. |
| `sourceLabel` | The table or figure `now` comes from, as the table says it: "Table R12", "Figure AS15". |
| `contributions` | The yearly household contribution under Models 1 to 5, in order, in unrounded dollars. Round them for display. |

`examplePrivateRate` is the 9% effective employer payroll tax rate the private-employer
rows use for the worker credit. `version` and `snapshot` name the package version and the
Board documents the figures come from. The module is under the MIT license, like the rest
of the code. The figures change when a new version changes them: import them, do not copy
them.

If you show these rows, say what the explainer says under its table:

- **The households are this project's choice**, not the Board's. Three of them are the
  Board's own examples (Tables R11, R12 and R14). The wages in each row, and "median" and
  "percentile" in `detail`, are from the technical memo's Figures TFR4Fb and TFR4Fc.
- **One cost today is this project's sum**: the public-employer family's $3,800, labeled
  "Our sum from Figure AS16". The three rows above $375,000 keep Figure AS14's amount past
  the last income that figure prints.
- **The private-employer rows assume an employer with an $8.5 million payroll** that drops
  its plan while pay stays the same. At a smaller employer the worker credit is smaller,
  and under $500,000 of payroll there is none, so those rows' contributions would be higher.
- **One contribution differs from the report as printed**: Model 5 for the self-employed
  person at $90,000 is $3,669 here, where Table R11 prints $3,699.

[SOURCES.md](../SOURCES.md) says where each figure is from.

## Colors and font

The defaults are a white background with dark text, and a dark equivalent.
Every color is a CSS custom property that a host can set on the calculator's
element or anywhere above it: `--uhp-surface`, `--uhp-paper`, `--uhp-ink`,
`--uhp-muted`, `--uhp-line`, `--uhp-control-line`, `--uhp-grid`,
`--uhp-accent`, `--uhp-status`, `--uhp-error`, `--uhp-series-1` to
`--uhp-series-5`, and `--uhp-font` for the font family. The explainer page also
reads `--uhp-font-mono` for its small labels, and `--uhp-less` for the shade of a
table cell that costs less than today (by default a light tint of `--uhp-accent`).
Unset properties keep their defaults. The calculator is at most 72em wide, centered, with padding
around it; set `--uhp-max-width: none` and `--uhp-padding: 0` to have it fill
your column flush with the text around it. If you set colors, also pass `theme: 'light'` or `'dark'`, so
the reader's system setting does not swap in the other defaults, and check the
contrast of what you choose. `demo/` shows an example.

The explainer page also gives its cards colors by what they mean. Each role is one
property; words and marks carry the same meaning, so the page still reads if you set
them all to one color:

| Property | Used for | Light | Dark |
|---|---|---|---|
| `--uhp-good` | What the plan would cover: the "Covered" list, "Kept" and "You would be covered" | `#18703a` | `#6fcf8e` |
| `--uhp-caution` | Limits and what is not decided: "Limits worth knowing", open questions, the employer and provider notes, "Your employer decides", the short version's three facts that are not settled, and the costs of the current system in "If nothing changes" | `#8f5600` | `#f2b45c` |
| `--uhp-info` | Coverage that is replaced or stays ("Likely replaced", "Stays"), and what the board says the plan would fix | `#1a5fb4` | `#8ab8ff` |
| `--uhp-step-1` to `--uhp-step-3` | The top edge, border tint and glow of the three sign-up steps (their text stays in the ink and muted colors) | good, info, `#0e7468` | good, info, `#5ccfc0` |
| `--uhp-callout` | The boxes with a colored left edge: "It is a proposal, not law", the unofficial notice under it, and the notes beside the calculators. Set it to a color such as `#fff` for white boxes while the calculator keeps `--uhp-status` (`var(--uhp-paper)` works only if you also set `--uhp-paper`) | `--uhp-status` | `--uhp-status` |
| `--uhp-link` | Links, the skip link, the "Check this page" and GitHub buttons, and the page's focus ring | `--uhp-accent` | `--uhp-accent` |
| `--uhp-edge` | Decorative color: card top edges (sources, short-version facts, estimates, "How to check"), the left edge of the boxes under the title, small labels, the timeline's next date, and the wash at the top of the page | `--uhp-accent` | `--uhp-accent` |
| `--uhp-band` | The background of the "How to check this page" section | `--uhp-status` | `--uhp-status` |
| `--uhp-shadow` | The drop shadow under the calculator's sticky bill bar, and at 80% of its opacity under the chart tooltip | `rgb(0 0 0 / 25%)` | the same |
| `--uhp-glow` | How strong the soft corner glow is, on the sign-up steps, the status-quo cards, the estimate cards and the top of the page: a plain number, `1` as designed, `0` for none, anything between to soften it | `1` | `1` |

Each role color is used as text on `--uhp-surface`, `--uhp-paper` and `--uhp-status`,
and on a 12% tint of itself over `--uhp-paper` (the labels on coverage cards). The
defaults meet 4.5:1 contrast in each of those places, in both themes. The project's
tests check its own defaults only: if you set your own, check the same pairs. Tints, glows and tinted borders are mixed from these
colors, so they follow whatever you set.

## How it fits into a host page

Every style rule is scoped under the `.oregon-uhp` class and every inner class
starts with `uhp-`, so the calculator's styles do not reach the host page. The
reverse is not complete: a host rule that uses an id or `!important`, or that
sets a property the calculator leaves alone, still applies inside it. Check the
result on your page, or use the iframe. The calculator lays itself out by the
width of its host element, so give the host a width: an ordinary block element
works, and so do `flex: 1` or `width: 100%` inside a flex or grid layout. In a
host that shrinks to fit its content, it falls back to 20em. Text and spacing follow the host
element's font size, except the chart's axis labels, which are a fixed 12
pixels. The calculator sends nothing over the network and stores nothing:
entries stay in the reader's browser.
