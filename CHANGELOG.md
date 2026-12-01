# Changelog

Each version names two things: the software version, and the source snapshot, the
set of Universal Health Plan Governance Board documents its numbers come from. A
change of snapshot changes numbers; read its notes before relying on a figure.

## Unreleased

### New

- **The demo shows the whole explainer page, not only the calculator** (#25). Two new
  examples on `demo/`: the explainer in an iframe, with no script on the host page, and
  the explainer placed with `explainerHtml`, with buttons for the default colors in
  light and dark, sample host colors, and the same without glows; the CSS behind the
  sample is shown beside it. The calculator examples list the current color properties.

### Fixed

- **`?theme=auto` makes the explainer page follow the reader's device** (#27). It
  used to stay light, as with no theme at all. With no theme in the address the page
  still opens light.

## 0.3.0 · October 2026 drafts

Released November 30, 2026. Still built on the October 2026 drafts. **No figure has
changed:** the data in `src/model/` is unchanged since 0.2.0. This release gives the
explainer page meaning colors and lets a host set every color the page and calculator use.

### New

- **Meaning colors on the explainer page** (#21). Cards and labels now carry a color
  for what they mean, in the project's own palette, in light and dark: **good** for what
  the plan would cover (the "Covered" list, "Kept", "You would be covered"),
  **caution** for limits and what is not decided (the "Limits worth knowing" list, open
  questions, the employer and provider notes, "Your employer decides", the short
  version's unsettled facts) and for the costs of the current system ("If nothing
  changes"), and **info** for coverage that is replaced or stays ("Likely replaced",
  "Stays") and for what the board says the plan would fix. The three sign-up steps, the
  status-quo cards, the estimate cards and the top of the page have a soft corner glow.
  Words and marks still carry every meaning, so color is never the only signal. A test
  checks that each default meets 4.5:1 contrast as text in both themes. Hosts can set
  `--uhp-good`, `--uhp-caution`, `--uhp-info`, `--uhp-step-1` to `--uhp-step-3` and
  `--uhp-glow` (0 turns the glows off), and `--uhp-callout` for the boxes under the
  title and beside the calculators, which otherwise follow `--uhp-status`. Colors that
  `--uhp-accent` and `--uhp-status` used to set all at once can now be set apart:
  `--uhp-link` (links and the focus ring), `--uhp-edge` (decorative edges, labels and
  washes) and `--uhp-band` (the "How to check" section). `--uhp-shadow` sets the
  calculator's drop shadows. Each defaults to today's color. [docs/reuse.md](docs/reuse.md#colors-and-font)

### Fixed

- **The estimate cards' top edge and glow** under "The statewide math" now show. A
  shared card rule outranked them, so they painted as plain cards in earlier versions (#21).

## 0.2.0 · October 2026 drafts

Released November 30, 2026. Still built on the October 2026 drafts. **No figure has changed:** the data in
`src/model/` is unchanged since 0.1.0, and the tests still reproduce the Board's worked
examples as before. The calculator gained an optional wages field (#9); left blank, it
gives the same results as 0.1.0. Planned work is in
the [issues labeled `planned`](https://github.com/Malcom-IO/oregon-uhp-explainer/issues?q=is%3Aissue%20state%3Aopen%20label%3Aplanned).

### New

- **How the five models compare** (#1, contributed by Andy McCullough): a page at
  `/compare/` with the five models side by side: the Legislative Revenue Office's
  preliminary 2032 projection for each against the $30 billion and $39 billion needs, what
  a household would pay (the calculator's figure), and who pays across incomes in fifths
  of people, as the Board defines them, with the top fifth broken down. The page reads
  complete without scripts. Its who-pays figures are tested against the Board's published
  ones within stated bands. The 2032 projections come from the October 22 legislative
  brief, outside the source snapshot. The explainer links to the page after its
  five-models table and in its footer. [docs/compare.md](docs/compare.md)

- **Shaded "less than today" cells** (#10). In the example-households table and the
  Board's worked examples, a model that costs a household less than today now has a
  light tint of the page's accent color. Cells that cost more stay unshaded, and the
  arrows and screen-reader words still carry the meaning. Hosts can change the shade
  with `--uhp-less`. [docs/reuse.md](docs/reuse.md)

- **Wages apart from income** (#9, from #6). The household calculator has an optional
  "Of that income, wages from this employer" field. Only wages earn the worker credit, so
  a household with investment, rental or business income can now say how much of its
  income is wages; left blank, all income counts as wages, as before. Wages above the
  income are refused with a message. The chart keeps the same share of income as wages at
  every income. Embeds can set it with `initialWages`, and `bill()` in the engine takes the
  wages as an optional last argument. With their wages entered, the calculator reproduces
  the Board's Table S3 within $4 and Table S2 within $40, the larger gap being the Board's
  rounding of 9.04% to 9%.

- **The explainer page, for other sites** (#14). The npm package now carries the page
  itself under `oregon-uhp-explainer/explainer`: `explainerHtml()` returns its text,
  tables and charts as one element with every figure filled in, and
  `enhanceExplainer()` adds the calculators and can be undone. A host can leave out the
  top bar and the skip link, point in-page links at its own address and set the theme.
  The page's styles are in `explainer.css`. [docs/reuse.md](docs/reuse.md#the-whole-explainer-page-in-your-own-site)

- **A pointer to the project on GitHub** (#13). After the household calculator, the
  explainer now says in a callout that the calculator is open source, with links to the
  project and the embedding guide, the license and the version.

### Corrections to the explainer

- **"A plan you buy yourself"** (#2, #3; reported by Charlie Swanson). The card said
  insurers "could still sell supplemental coverage," which no source supports. It now
  says what the 2022 Joint Task Force on Universal Health Care recommended (Final Report,
  pp. 27–28): that, as far as the law allows, state-regulated insurers not sell plans that
  replace the state plan or buy faster or better access to its care, while still being
  allowed to cover what it leaves out. Beside that, it gives the legislative brief's
  statement (p. 12) that the Board has not discussed the question. Before this, the
  card's "has not discussed" sentence gained its citation to the brief.

- **Example households, side by side** (#6, #7; reported by Richard Gibson). Each
  employee row now shows the wages it assumes, and each private-employer row the $8.5
  million payroll and 9% payroll tax of the Board's example employer (Table S2). Each
  row's cost today names its source under the amount (report Table S1, S2 or S4, or
  Appendix FR Figure AFR4Fb or AFR4Fc). The note says the calculator counts all of an
  employee's income as wages, so for these rows it shows a bill that is the same or
  lower, and that the report and the appendix give different costs today for a single
  public employee ($620 and $940), quoting Richard Gibson's comment on how uncertain
  those estimates were. No figure changed.

### Sources

- **SOURCES.md** lists the Task Force's final report (September 2022): the Legislature's
  approved copy, with its size, SHA-256 and the passage used. It is not part of the
  source snapshot. The compare page's sources (the October 22 brief's 2032 projections
  and the IRS's 2022 Oregon returns) are listed too.
- **SOURCES.md** now calls the project unofficial ("not published, reviewed or endorsed
  by the Board or the State of Oregon") instead of "independent," matching the rest of
  the project.

### Issues and the README

- **One issue form.** New issues open on a single form. It says the project is not run
  by the Board, that the Board does not see these issues, and links the Board's
  [public comment process](https://www.oregon.gov/uhpgb/Pages/public-comment.aspx). It
  asks for made-up household figures, not real ones, offers an optional category (a
  number or calculation, wording, a source, or something else) and takes a description.
  Blank issues are off. Beside the form, the new-issue menu links to the public comment
  process and to [Check the numbers](docs/numbers.md).
- **Every "open an issue" link** in the page, README and docs opens that form. A test
  holds them all to the same address.
- **"What this project is not"** in the README: not the Board, not a way to reach it,
  and not a place to argue for or against the plan.
- **Planned work** is tracked as issues labeled `planned`, and the README links to the
  list.

### Packaging

- **npm.** The calculator library is published to npm as
  [`oregon-uhp-explainer`](https://www.npmjs.com/package/oregon-uhp-explainer), with the
  same `oregon-uhp.js`, `.css` and `.d.ts` as the GitHub Release, plus a README and
  license. Version 0.1.0 was published there on November 22, 2026. An earlier package
  name, `oregon-uhp-calculator`, is deprecated and points to the new one.
- **Release workflow.** Each tagged release now also stages the npm package, with
  provenance, for approval before it is published. See [docs/releasing.md](docs/releasing.md).
- [docs/reuse.md](docs/reuse.md) covers installing from npm, and notes that a host whose
  bundler moves license comments into a separate file should publish that file.

## 0.1.0 · October 2026 drafts

The first release. Built on the Board's October 2026 draft legislative report, its
Appendix FR, the legislative brief and the ECOnorthwest finance and revenue report,
as listed with checksums in [SOURCES.md](SOURCES.md).

- **Household calculator:** what a household would pay under each of the five draft
  models, beside what it pays today, with a chart and table across incomes. It
  opens on the Board's example couple.
- **Employer calculator:** the payroll tax under each model, beside current benefit
  spending.
- **Explainer page:** a plain-language summary of the draft report, with tables and
  charts computed from the same data, and a PDF of the page.
- **Check the numbers:** [docs/numbers.md](docs/numbers.md) lists every input with
  its source and sets each of the Board's worked examples beside the calculator's
  figure. The calculator reproduces 94 of the 95 published cells within $3; the
  95th appears to be a misprint in the report.
- **Reuse:** the calculator as a module (`oregon-uhp.js`, `oregon-uhp.css`,
  `oregon-uhp.d.ts`) or an iframe page, and the whole site as a ZIP to host. Code
  under the MIT license, written content under CC BY 4.0.

Unofficial while it is being reviewed: not published, reviewed or endorsed by the
Board or the State of Oregon.
