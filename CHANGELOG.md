# Changelog

Each version names two things: the software version, and the source snapshot, the
set of Universal Health Plan Governance Board documents its numbers come from. A
change of snapshot changes numbers; read its notes before relying on a figure.

## Unreleased

## 1.4.2 · December 2026 final report

Released December 10, 2026. Still built on the Board's December 2026 final report. **No
figure has changed.**

### Fixed

- **A link to a section lands at its heading** (#89). Following a link such as `#calculator`
  used to stop above the section's top padding, leaving the heading well below the top bar. The
  heading now sits just under the bar. A host page that scrolls to anchors with its own code,
  rather than the browser's, needs to allow for the section's top padding itself. No figure has
  changed.

## 1.4.1 · December 2026 final report

Released December 10, 2026. Still built on the Board's December 2026 final report. **No
figure has changed.**

### Fixed

- **"Skip to the calculator" carries only what the reader gave** (#83). Skipping from a dollar
  question whose box was emptied after an earlier answer no longer sends that earlier amount. Skipped before the household-size
  question, the results name the household of 2 people among the examples until a size is picked.
  A cost given for one kind of coverage is not sent for another on a skip; it is still in the
  box when the reader comes back to that question. No figure has changed.
- **The empty wages box says what it stands for** (#87). Left blank, all of the income counts
  as wages and the slider rests at the income; the box now shows that amount in gray, as
  "85,000, all of your income".

## 1.4.0 · December 2026 final report

Released December 10, 2026. Still built on the Board's December 2026 final report. **No
contribution has changed.** One example amount has: the calculator's starting "what you pay
now" for households of five or more (#77). The household calculator now opens on guided
questions wherever it is embedded; a site that wants the full calculator at once passes
`guided: false`.

### Added

- **Link previews** (#67). A link to the explainer, the calculator or the comparison page
  shared in a post, a message or an email now shows a picture, the share card, with the page's
  title and description. `npm run share-card` remakes the card when its text changes. No figure
  has changed.

- **Guided questions** (#71). The household calculator now opens on up to six questions, one
  at a time, with nothing filled in and no amount shown until they are answered: how the
  household is covered, how many people, its income, who pays its wages, that employer's
  payroll, and what it pays for care now. The full calculator then opens holding the answers.
  Its first line offers "Go through the questions again", which keeps them. "Just looking"
  on the first question opens the Board's example household instead.
  **This is the default everywhere the calculator is embedded.** Pass `guided: false` to
  `mount` for the full calculator at once, as before; on the calculator page or the explainer
  page, add `?guided=0`; `enhanceExplainer` takes `guided: false` too. The PDF of the explainer prints
  the full calculator.
  The employer calculator has no questions.
- **"I don't know" for the employer's payroll** (#71). In the questions and in the full
  calculator, a reader who does not know the payroll sees each model as a range, from its
  amount at the very largest employers to its amount at an employer too small to owe the
  payroll tax, with a bar for each model in place of the chart by income. The new option is
  `initialPayrollUnknown`.
- **Households of six, seven and eight** (#72). Their exemptions are this project's
  arithmetic from the 2026 poverty guideline, and the calculator says so. The report prints
  one to five.
- **A slider under every dollar box** (#78), on scales that give the most room to the amounts
  most households have. Dollar boxes write their commas as the reader types. An amount
  typed past the end of a slider becomes the slider's end (#79).

### Changed

- **After the questions, the results come first** (#79). On a calculator narrower than 60em
  (a phone, or a narrow column) the answers fold under one line, "Change your answers". At
  every width the employer calculator is one closed line under the results. The form's first
  line is the way back to the questions; which amounts are examples is said with the results.
- **A shorter full calculator** (#80). Each field's help is closed to start and opens from a
  small "?" at the end of its label; printing opens all of it. The household size is one strip
  of 1 to 8, and a slider's end amounts sit either side of it. The note for wages above the
  income is one line, with "How is that figured?" under it. With the help closed the form is
  about two thirds of its earlier height. The guided questions keep their explanations in
  full. **A site that embeds the calculator will see this layout**, with or without the
  questions.
- **Two ways out of the questions** (#80). From the second question on, "Start over" returns to
  the first with nothing filled in, and "Skip to the calculator" opens the full calculator on
  the answers given so far, with examples for the rest, which the results name.
- **Labels on the explainer's coverage cards** (#80) that run to two or three lines keep their
  text inside their corners. No wording has changed.
- **A cost the reader typed stays when the coverage changes** (#73), and a note under the box
  says which coverage it was entered for.
- **The calculator page opens in light colors.** Add `?theme=dark`, or `?theme=auto` to
  follow the reader's system setting.

- **The example for larger households counts out-of-pocket costs for each person** (#77).
  The calculator's starting "what you pay now" for a household of five or more keeps the
  four-person premium and now counts out-of-pocket costs for each person, as the scenarios
  memo's author suggested. Five people with a private employer: $11,500, was $10,600. With a
  public employer: $4,300, was $3,800. Buying their own plan with no subsidy: $24,300, was
  $23,400. These are this project's sums and the calculator says so. The contribution under
  each model has not changed.

- **The project only says it is unofficial** (#69). The README and the reviewers' notes no
  longer say what the Board has asked for. They say only that the project is not published,
  reviewed or endorsed by the Board or the State of Oregon. No figure has changed.

- **The $14 gap explained** (#65). Entered in the calculator with its wages, the board's
  private-employer household (Table R12) comes out $14 lower than the table under Models 1, 2 and 4. The note
  under the board's examples now says so, and why: the calculator keeps the 9.04% an
  $8.5 million payroll works out to, where the table uses 9%. Both figures are computed from
  the model. No figure has changed.

### Fixed

- **A pasted amount with a decimal comma is refused** (#79), as a typed one already was. "1,5"
  pasted into a dollar box used to become 15.

## 1.3.0 · December 2026 final report

Released December 4, 2026. Still built on the Board's December 2026 final report. **No
figure has changed.** The npm package has a new entry.

### Added

- **The example households as data** (#61). `oregon-uhp-explainer/households` exports the
  twelve rows of the explainer's table: each household's size, income, wages, employer,
  what it pays today with the table or figure that amount comes from, and its contribution under the
  five models. It carries no page or calculator code, so a site that lays the table out
  itself can import the figures in place of copying them. See
  [docs/reuse.md](docs/reuse.md#the-example-households-as-data). No figure has changed.

## 1.2.1 · December 2026 final report

Released December 4, 2026. Still built on the Board's December 2026 final report. **No
contribution figure has changed.** What the example households pay today has.

### Changed

- **The example-households table shows the same "pays today" amounts as the calculator**
  (#49). Nine of its twelve rows took what a household pays today from the technical memo;
  they now use the scenarios memo's figures, as the calculator has since 1.1.0. One person
  with a private employer: $2,350, was $2,150. The single public employee: $620, was $940.
  A family of four with a private employer: $10,600, was $10,000. A family of four with a
  public employer: $3,800, was $4,000; this is the memo's premium share plus the $500 a
  person out of pocket its author says he intended, our sum. A family of four buying its
  own plan: $23,400, was $22,871. The arrows that mark a model as costing less or more than
  today follow the new amounts. **No contribution figure has changed.**

## 1.2.0 · December 2026 final report

Released December 3, 2026. Still built on the Board's December 2026 final report. **No
figure has changed.** The household calculator's layout and wording have.

### Changed

- **The household calculator is shorter and easier to scan** (#53). The five models are one
  list of rows, each with its model's color down the edge, in place of a grid of cards. The
  chart follows the rows directly. The employer payroll tax on your wages is said once, in a
  notes box under the chart with the rate behind it and the income each model does not tax,
  instead of on every card. The longer guidance under the income, wages and "what you pay
  now" boxes is folded under a one-line toggle; the line that says what to enter stays in
  view, and everything opens for printing. Some labels are shorter: "Wages from this
  employer" and "What you pay now, per year". **No figure has changed.** A site that embeds
  the calculator will see the new layout and wording; `mount` and its options are the same.
- **The calculator says which year's dollars it uses, where the amounts are** (#54). The
  range above the results and the chart's caption read "in today's (2026) dollars", and the
  income box asks for income "in today's dollars".

## 1.1.0 · December 2026 final report

Released December 3, 2026. Still built on the Board's December 2026 final report. **No
contribution figure has changed.** The calculator's starting example of what a household
pays today has.

### Changed

- **The starting "what you pay now" follows the household** (#48). It was one amount for
  each kind of coverage: $4,700 through a job, $6,900 buying your own plan, $9,600 on
  Medicare. It now follows the household size, a private or public employer and, for a
  household that buys its own plan, its income, using the figures in the scenarios memo
  published with the Board's report, as its author asked. Examples: one person with a
  private employer starts at $2,350 and a family of four at $10,600; a couple buying their
  own plan starts at $0 with $40,000 of income, $7,476 with $60,000 and $15,600 above the
  subsidy cutoff of $84,600; one person on Medicare starts at $4,800. The words under the box say where each amount comes
  from, and which are this project's arithmetic. An amount a reader types is still never
  replaced. The calculator still opens on the Board's couple at $4,700, and **no
  contribution figure has changed**. [SOURCES.md](SOURCES.md#our-calculations-not-published-figures)
  lists every amount.
- **A site that embeds the calculator** with a starting size, income, employer or coverage
  and no `initialCurrentCost` now opens with that household's example instead of the old
  single amount. The button under the box reads "Use the example", not "Use the Board's
  example".

## 1.0.1 · December 2026 final report

Released December 1, 2026. Still built on the Board's December 2026 final report. **No
figure has changed.**

### Fixed

- **The five-models table fits its columns** (#44). Under "Show every figure as a table",
  the employer payroll tax column was squeezed to five or six lines a cell. Column headings
  now wrap, the Model column is only as wide as its number, and the payroll tax text has
  room. No figure changed.

## 1.0.0 · December 2026 final report

Released December 1, 2026. **The source snapshot changes** from the Board's October 2026 drafts to
its final *Report to the Oregon Legislature*, dated December 2026, and the two memos
published with it (#5). [SOURCES.md](SOURCES.md#what-changed-from-the-october-2026-drafts)
lists every difference between the two sets of documents that touches this project.

### What the Board changed

- **Nothing the calculator computes from.** The payroll tax, the household rates and
  brackets, the worker credit, the exemptions and every statewide cost figure are the same
  in the final report as in the drafts.
- **The Medicare example has new incomes.** Three of its five rows changed: $40,000,
  $110,000 and $157,500 replace $45,000, $112,500 and $162,000.
- **Model 1's 2032 projection is shown at the calculator's rates.** The drafts showed the
  Legislative Revenue Office's first run of Model 1, at a 9.89% payroll rate and a 12.0%
  household rate ($32.35 billion). The final report shows Model 1 at 9.6% and 13.5%, like
  the other four ($34.85 billion). So the payroll tax is 43% to 55% of each model's revenue
  and the household contribution 40% to 52%; the drafts gave 51% to 55% and 40% to 43%.
- **Tables are renumbered.** The worked examples were Tables S1 to S4 and are now R11 to
  R14. The drafts' Appendix FR is now the Expenditure and Revenue Technical Memo.
- **New in the final report:** Medicare Part D premiums are not included, pending study;
  the Legislature could leave Part B premiums out of the plan; Board members call $30.0 to
  $33.2 billion the most likely amount for new taxes to raise; taxing public employers at the
  top rate from the first dollar is called one option needing more analysis; and the report
  states the Board's vote to approve it (October 15 and 29, 9 in favor, 0 opposed).
- **Some sentences are gone or reworded,** including the draft's statements on wages, on
  outside vetting and on a reserve of about $21 billion. The brief now gives the Board's
  intended end state for plans bought from an insurer, which the October brief said the
  Board had not discussed.

### What the calculator changed as a result

- **No result changes.** The same entries give the same amounts in 0.3.0 and 1.0.0. For
  example, with wages left blank and an $8.5 million private payroll:

  | Household | Model 1 | Model 2 | Model 3 | Model 4 | Model 5 |
  | --- | ---: | ---: | ---: | ---: | ---: |
  | 2 people, $85,000, 0.3.0 | $1,792 | $1,187 | $3,208 | $317 | $2,263 |
  | 2 people, $85,000, 1.0.0 | $1,792 | $1,187 | $3,208 | $317 | $2,263 |
  | 1 person, $90,000, self-employed, 0.3.0 | $7,841 | $6,999 | $4,466 | $6,462 | $3,669 |
  | 1 person, $90,000, self-employed, 1.0.0 | $7,841 | $6,999 | $4,466 | $6,462 | $3,669 |
  | 4 people, $110,000, public employer, 0.3.0 | $660 | $0 | $3,384 | $0 | $2,512 |
  | 4 people, $110,000, public employer, 1.0.0 | $660 | $0 | $3,384 | $0 | $2,512 |

- **The Board's examples on the page and in the tests are the final report's** (#5). The
  tests reproduce Tables R11 to R14 within $4, and now also three tables of the Board's
  scenarios memo, 140 more cells, as a second check.
- **A second likely misprint is recorded.** Table R14 prints $6,402 for the Medicare couple
  at $110,000 under Model 4, where the Board's schedule and its scenarios memo give $6,407.
  The memo also prints $3,669 for the cell the report prints as $3,699.
- **The comparison page shows Model 1's projection from Table R4** ($34.85 billion, was
  $32.35 billion).
- **Every citation names the final documents**, and the explainer's text was checked
  against them sentence by sentence. Quotations that are not in the final report were
  replaced with what the final report, its brief or the memo says.
- **The explainer says how a year with a loss is treated** (#4): the contribution is
  figured on income and the worker credit on wages, the credit stops at $0, and no document
  says whether a loss carries to another year.

### What is still uncertain

- The Board recommends no model and calls the five "design scenarios rather than final tax
  schedules." It says final rates would be recalculated with current data.
- The report's text for the private-employer example gives a 9.6% payroll rate and says
  wages equal income. Its table's figures are 9% of wages below income. The project follows
  the table and says so (SOURCES.md, Known discrepancies).
- The factor that brings the memo's 2022 brackets to 2026 is still the project's inference.
  The memo uses the same 17.4% for tax-return dollars, but does not say it of the brackets.

### New

- **The calculator accepts wages above income** (#4), as in a year with a loss elsewhere,
  and says what it does with them. The income help says which tax-return figure to use and
  how to treat Social Security; the wages help says how one employer stands in for two
  earners.
- **The comparison page takes wages as an input and opens on the Board's example household**
  (#30): $85,000 of income, $80,000 of it wages. It used to count all of that income as
  wages, so it showed $1,792 for Model 1 where the calculator shows $2,018 for the Board's
  example.
- **Each page says what its figures measure** (#33): the household contribution apart from
  the employer's payroll tax, 2026 dollars, 2022 tax returns, preliminary 2032 projections,
  and business taxes other than the payroll tax. The employer calculator says it leaves out
  the corporate tax add-ons. The coverage card for a plan you buy yourself gives the Board's
  stated intent in place of "Likely replaced".
- **The comparison page states the choices behind its "Who pays" figures** (#35): how
  returns reporting a loss are counted and how much that moves the lowest fifth, the gap in
  returns owing nothing (5.9 to 11.7 points), and that the top 0.1% is estimated.
- **One record of the source snapshot** (#40), `src/edition.ts`, read by every label. A
  released version links to the SOURCES.md and docs of its own tag, and the packaged
  explainer links to its own release's PDF and says that the calculator, comparison and
  demo pages it links to are the project's current ones.
- **Checks for the next change of documents** (#39): `npm run sources:verify` downloads
  every document in SOURCES.md and compares its checksum, and `npm run site:check` checks
  the built site for unrendered tables and broken local links.
- **The demo shows the whole explainer page, not only the calculator** (#25). Two new
  examples on `demo/`: the explainer in an iframe, with no script on the host page, and
  the explainer placed with `explainerHtml`, with buttons for the default colors in
  light and dark, sample host colors, and the same without glows; the CSS behind the
  sample is shown beside it. The calculator examples list the current color properties.

### Fixed

- **Choosing how you are covered today no longer overwrites your entries** (#29). A
  spending amount you typed and an employer you chose are kept; the Board's example is
  offered as a button.
- **The comparison page no longer announces results for an entry that became unreadable**
  (#31).
- **Pages that need scripts say so** (#32). The calculator page shows a title, an
  explanation and links to the example households when scripts are off or fail. On the
  comparison page each model's "Who pays" link leads to that model's own chart and table.
- **The "Who pays" charts share one scale** (#34), with 5%, 10% and 15% marked. An income
  exactly on a group's starting point is placed in that group (#35).
- **A release that fails partway can be resumed** (#38) without deleting anything public.
  `package-lock.json` now carries the version.
- **`?theme=auto` makes the explainer page follow the reader's device** (#27). It
  used to stay light, as with no theme at all. With no theme in the address the page
  still opens light.

### Docs

- The review guide explains the $4 and $40 tolerances and gives a recipe to reproduce one
  of the Board's examples by hand (#36). The comparison page's method notes link to their
  sources, and the measured column in `docs/compare.md` is checked by the tests.
- `docs/reuse.md` says where the packaged explainer page can be placed in a host page (#37).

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
