# How the five models compare

[The comparison page](https://malcom-io.github.io/oregon-uhp-explainer/compare/) puts the
Board's five revenue models side by side: what each would raise against what the plan
needs, what a household like yours would pay, and who pays across incomes.

It is a page of the site, built with the rest: `compare/index.html` is a Vite input, its
shell (top bar, light and dark button, printing) comes from the explainer's
`src/site/main.ts`, and its figures are drawn by [src/compare/main.ts](../src/compare/main.ts).

## Where each figure comes from

| On the page | From | Code |
| --- | --- | --- |
| What you would pay | The calculator's `bill()`, so both pages give the same number for the same household. The page takes income, wages (blank: all income is wages), people and the kind of employer; a private employer always has the Board's example payroll, $8.5 million | `src/model`, `owed()` in `src/compare/render.ts` |
| What each model raises in 2032 | The Legislative Revenue Office's preliminary projections, final report Table R4, p. 34 (see [SOURCES.md](../SOURCES.md)) | `src/compare/lro.ts` |
| The $30 billion and $39 billion needs | Report Table E12 | `REVENUE_TARGET` in `src/model/uhp-statewide.ts` |
| Who pays, by income | The model's household rules applied to every Oregon return in 2022; each model's 2022 payroll tax from the technical memo, counted against wages | `src/compare/distribution.ts`, `src/compare/population.ts` |

The who-pays chart is on the Board's own basis: 2022, the year its rates were set on, and
fifths of people.
Its rates are shares of income, so they do not depend on the year's dollars. The corporate
taxes are not allocated to income groups. All five models' charts share one scale
(`RATE_SCALE`, with 5%, 10% and 15% marked), so a rate is drawn at the same height under
any model. The build writes all five charts and tables into the page; with scripts, one
shows at a time.

The page opens on the Board's example household: $85,000 of income, $80,000 of it wages,
two people, a private employer with an $8.5 million payroll (`START`). Model 1 then comes to
$2,018; the Board prints $2,032 at its rounded 9% rate.

## Our method, not published figures

- **The population.** The IRS publishes Oregon's 2022 returns by income bracket. Each
  bracket's returns are spread across it (a straight-line density matching the bracket's
  mean, and a Pareto tail for the open top brackets), and each filing status's average
  household size is split between the two whole sizes around it.
- **The fifths are fifths of people,** as the Board defines them (technical memo, p. 33):
  Oregonians are ranked by the income of the return they are on, and the "more than
  600,000" residents on no Oregon return go in the lowest fifth. The IRS table has no
  income for them, so they are counted as 600,000 people with no income and no
  contribution, only to place the fifths.
- **The payroll tax** is each model's 2022 total in the technical memo, spread over the IRS table's
  $114.4 billion of resident wages. The Board's own wage base is about $107.0 billion
  ($14,441 million at a 13.5% net rate, memo p. 33). Using it would put the payroll tax per
  wage dollar at the Board's net rate, but wages are a larger share of income in the IRS
  table (68% against 65%), so every fifth's combined rate would rise by about another half
  point, further above the Board's published one. The page says which base it uses.
- **Returns reporting a loss.** The IRS table's lowest bracket holds about 32,800 returns
  with income below zero, all in the lowest fifth. A loss counts as no income in the fifth's
  income, and the payroll tax on those returns' wages is still counted. Leaving those
  returns out of both instead, the lowest fifth's combined rate would be
  6.0% rather than 8.2% under Model 1 (the Board publishes 7.6%) and 7.7% rather than 10.5% under Models 2–5 (the Board publishes 9.7%).
  Subtracting the losses from the fifth's income is not an option: the fifth's income would
  then be below zero. The page states the choice and both figures under the charts.
- **The groups' starting points**, such as where the top 1% starts (printed on the page, in
  2026 dollars), come from that spread. The "you" marker uses the same starting points: an
  income exactly on one is in the group that starts there. Within the IRS's open "$1 million
  or more" bracket, the split between the top 0.1% and the rest of the top 1% rests on the
  Pareto tail, so the page marks the top 0.1% as estimated, at the chart and in the table.
- **The worker credit** in the statewide figures uses the model's payroll tax per dollar of
  wages statewide.
- **Model 1's rates in the LRO projection.** Table R4 shows Model 1 at 9.6% of payroll and a
  13.5% household rate, the rates the report uses to compare the models. The LRO's first run
  used 9.89% and 12.0% (Table R1: $15.5 billion, $15.3 billion, $32.4 billion in all). Versions
  before 1.0 showed that first run, from the October 22 brief.

## How it is checked

[src/compare/checks.ts](../src/compare/checks.ts) lists each comparison with the Board once.
[src/compare/compare.spec.ts](../src/compare/compare.spec.ts), with `npm test`, holds every
model inside its band; the page prints the measured differences from the same list; and the
spec checks both columns of this table against it, so a measured figure that moves fails
`npm test` until this table says so. Differences are ours less the Board's.

| Figure | Board source | Allowed | Measured |
| --- | --- | --- | --- |
| Statewide household contribution, 2022 | Technical memo, pp. 33–37 | −3.0% to +7.0% | +0.8% to +4.8% |
| Combined rate, second to top fifth | Report Table R10 | −1.0 points to +1.0 points | +0.3 points to +0.6 points |
| Combined rate, lowest fifth | Report Table R10 | −0.5 points to +1.5 points | +0.6 points to +0.8 points |
| Middle fifth's household contribution rate | Report Table R9 | −0.3 points to +0.3 points | −0.2 points to +0.2 points |
| Top 1%'s share of household contributions | Report Table R7 | −5.5 points to −1.0 points | −3.8 points to −2.7 points |
| Returns owing no household contribution | Report Table R3 | −14.0 points to −4.0 points | −11.7 points to −5.9 points |

The spec also checks:
- that the page, built without scripts, shows every figure for the Board's example household,
  as fixed dollar amounts (Model 1: $2,018) and as the calculator's engine gives them, and
  that with scripts it opens on the same amounts;
- that wages are read as the calculator reads them: blank counts all income as wages, and
  wages above the income are accepted;
- that "$150,000" is read and "150.000" refused, with its message described only while it
  shows, and that results for an entry are never announced after the entry stops being
  readable;
- that the LRO's figures are the ones printed in report Table R4;
- that without scripts each "who pays" link leads to its own model's chart and table, and
  that with scripts it shows that model alone and moves focus to the chart;
- that a rate is drawn at the same height under every model, with the same shares marked;
- that an income exactly on a group's starting point is placed in that group;
- that the figures in this document for returns reporting a loss and for returns owing
  nothing are the ones the code computes;
- that the page's links to the report and the IRS table are the addresses in SOURCES.md, and
  that its issues link opens the project's issue form.

## What it cannot tell you

- The LRO's projections are preliminary and static: no behavioral response, and a tax base
  not adjusted for the change in health coverage. The Board says final rates would be
  recalculated.
- The lowest fifth comes out a little higher than the Board's, and the share of returns owing
  nothing lower, by 5.9 to 11.7 percentage points depending on the model. The rules match;
  the Board's return file likely holds more low-income returns than the IRS state tables.
  The lowest fifth's rate also depends on how returns reporting a loss are counted (above). The top 1%'s share comes out lower: ranked by people,
  the top 1% is a smaller set of returns.
- Who really bears the employer payroll tax is an assumption, the Board's: it is counted
  against workers' pay.
