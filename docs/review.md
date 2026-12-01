# How to check this project

Anyone weighing a proposal like this should be able to check the math, and should not
have to trust whoever built the calculator. So everything here is public.

## How the numbers are sourced

- **The code and the data are open source.** Every rate, threshold and rule the
  calculator uses is in [`src/model/proposals/`](../src/model/proposals/), each with the
  document and table it comes from. Nothing is computed on a server; the calculator
  runs in your browser from this code.
- **The calculator's figures trace to public documents.** [SOURCES.md](../SOURCES.md)
  lists each Board document the code uses with its address on oregon.gov, the page and
  table of each figure, and a checksum that shows if a document is changed later.
  Figures quoted in the explainer's text are cataloged there with verification notes.
  Figures that are this project's own arithmetic are labeled as such there.
- **Where this project and a Board document disagree,** SOURCES.md says so under
  "Known discrepancies".

## How the math is tested

[Check the numbers](numbers.md) lists every input and sets each of the Board's worked
examples beside the calculator's result.

The tests reproduce the worked household examples in the Board's final report
(Tables R11–R14 of the December 2026 report) for all five models, each cell within $4,
apart from two cells the report appears to misprint (Table R11, $90,000, Model 5: the
report prints 3,699 where the Board's schedule gives 3,669; Table R14, $110,000, Model 4:
6,402 where the schedule gives 6,407). The Board's scenarios memo prints 3,669 and 6,407
for the same two households, and the tests reproduce three of that memo's tables as a
second, independent check.

The $4 match uses each table's own setup. For the private-employer example (Table R12)
that is 9% of wages, the rate the table's employer payments work out to. The calculator
page does not round: it works the rate out from the payroll you enter, and $8.5 million
gives 9.04%. So the same couple typed into the calculator comes out up to about $35
below the Board's figure, and the test for that path allows $40.

To reproduce one example by hand: on the calculator, enter 2 people, $85,000 of income,
a private employer with a payroll of $8,500,000, and wages of $80,000. Model 1 shows
$2,018. Table R12 prints $2,032. The $14 between them is the worker credit on the 0.04
points of payroll tax that the Board's 9% leaves out (half of 0.04% of $80,000). The tests also
check that the statewide cost tables add up, and that each figure in the explainer's
text that is marked as computed from the model still matches it.

To run them yourself, with Node 24 or later:

```sh
npm install
npm test
npm run typecheck
```

The calculator's cards also show the amount before the worker credit and the credit
itself. The Board publishes no credit amounts, so these are the project's arithmetic.
The card prints the credit as the rounded amount before it minus the rounded bill, so
the three figures add up; that can differ by $1 from the unrounded credit the engine
returns, and a credit under 50 cents is not shown.

## How to report a problem

If a number is wrong or a description is unfair, open an
[issue](https://github.com/Malcom-IO/oregon-uhp-explainer/issues/new?template=issue.yml). Issues and the
changes that answer them are visible to everyone. Please use made-up household figures
in a report, not your own.

## Impartial and unofficial

The project takes no position on the plan. For the same household, some models cost
more than what people pay today and some cost less, and the calculator shows whichever
it is. The explainer describes what the Board's documents say, including what they
leave unsettled.

It is unofficial while it is being reviewed. The Board has asked for the calculator's numbers
to be checked before deciding whether to host it. Until then, it is not published,
reviewed or endorsed by the Board or the State of Oregon.

## Privacy

No account, no analytics, no advertising, no cookies. The calculator sends nothing
over the network and stores nothing: what you type stays in your browser.

## What it cannot tell you

- The Board calls its models design scenarios, not final tax schedules, and says the
  rates would be recalculated before the plan starts.
- The results are estimates of the contribution and payroll tax in those models, not a
  prediction of what a household would finally pay or save.
- The calculator makes simplifying assumptions, stated beside its results (for
  example, that all household income is wages when an employer is selected, and that
  pay stays the same).
