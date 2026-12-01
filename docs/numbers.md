<!-- Generated from the calculator's data by `npm run numbers`. Do not edit by hand. -->

# Check the numbers

Everything the calculator computes from, and the Board's own worked examples beside
the calculator's results, on one page. It is generated from the same data the
calculator runs on, and a test fails if this page and that data ever disagree, so
what you check here is what the calculator uses.

Source snapshot: the Universal Health Plan Governance Board's December 2026 final report and
the two memos published with it. Each document's address, date and checksum are in
[SOURCES.md](../SOURCES.md), which also says what changed from the Board's October drafts.
"The memo" below is the Expenditure and Revenue Technical Memo, which replaces the
drafts' Appendix FR.

The calculator is unofficial while it is being reviewed. The Board has asked for the
calculator's numbers to be checked before deciding whether to host it. Until then, it
is not published, reviewed or endorsed by the Board or the State of Oregon.

**The quickest check is section 4:** the Board printed what a household would pay
under each model in report Tables R11 to R14.
The calculator reproduces 93 of those cells, each within $3.
Two more cells appear to be misprinted in the report.
Section 5 does the same for 140 cells of the Board's scenarios memo, each within $0.

## 1. The household contribution

The tax each household would pay on its income, in place of premiums. Each slice of
income above the exemption is taxed at that slice's rate; the worker credit is then
subtracted, and the result is never below zero.

| Model | No contribution below | Rates above that, lowest first | Worker credit |
| --- | --- | --- | --- |
| Model 1 | 200% FPL | 13.5% | 50% of the employer's payroll tax on your wages |
| Model 2 | 200% FPL | 12.05% | 50% of the employer's payroll tax on your wages |
| Model 3 | 200% FPL | 7.69% | None |
| Model 4 | 138% FPL | 3%, 9%, 12%, 14.3% | 50% of the employer's payroll tax on your wages |
| Model 5 | 138% FPL | 2%, 4.78%, 7%, 9%, 12% | None |

Where each rate starts, in 2026 dollars, by household size:

| Model | Rate | 1 person | 2 people | 3 people | 4 people | 5 people |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Model 1 | 13.5% | $31,920 | $43,280 | $54,640 | $66,000 | $77,360 |
| Model 2 | 12.05% | $31,920 | $43,280 | $54,640 | $66,000 | $77,360 |
| Model 3 | 7.69% | $31,920 | $43,280 | $54,640 | $66,000 | $77,360 |
| Model 4 | 3% | $22,025 | $29,863 | $37,702 | $45,540 | $53,378 |
|  | 9% | $31,920 | $43,280 | $54,640 | $66,000 | $77,360 |
|  | 12% | $58,720 | $117,439 | $117,439 | $117,439 | $117,439 |
|  | 14.3% | $117,439 | $234,879 | $234,879 | $234,879 | $234,879 |
| Model 5 | 2% | $22,025 | $29,863 | $37,702 | $45,540 | $53,378 |
|  | 4.78% | $31,920 | $43,280 | $54,640 | $66,000 | $77,360 |
|  | 7% | $58,720 | $117,439 | $117,439 | $117,439 | $117,439 |
|  | 9% | $117,439 | $234,879 | $234,879 | $234,879 | $234,879 |
|  | 12% | $234,879 | $469,757 | $469,757 | $469,757 | $469,757 |

- The exemptions are 200% and 138% of the 2026 federal poverty level, from report
  Table R2.
- The memo gives the higher brackets in 2022 dollars (pages 36 and 37), for one
  person and twice that for two or more. The calculator brings them to
  2026 by 15,960 / 13,590, the growth in the one-person poverty level. **This
  factor is the project's inference, not a published figure**: the memo says the
  brackets are inflation adjusted without giving a factor for them, and this one
  reproduces the Board's examples. The memo does inflate 2022 tax-return dollars to
  2026 by the same 17.4% in its household comparisons (page 38).
- The rates are from the memo (pages 33 to 37) and report Table R3. Model 3 uses
  7.69%, the figure in Table R3; the memo's schedule prints 7.7%. Table R3 lists
  lower "maximum" rates for Models 4 and 5; [SOURCES.md](../SOURCES.md) explains why
  the calculator uses the memo's.

## 2. The employer payroll tax

| Model | Private employers | Public employers |
| --- | --- | --- |
| Model 1 | 9.6% of payroll above $500,000 | 9.6% from the first dollar |
| Model 2 | 9.6% above $500,000, 14% above $10 million | 14% from the first dollar |
| Model 3 | 9.6% above $500,000, 14% above $10 million | 14% from the first dollar |
| Model 4 | 9.6% above $500,000, 14% above $10 million | 14% from the first dollar |
| Model 5 | 9.6% above $500,000, 14% above $10 million | 14% from the first dollar |

Payroll up to $500,000 is untaxed for private employers, and each rate applies
only to the payroll above its threshold, so there is no cliff. Source: report Table
R3 and pages 30 and 31; for public employers, the memo's page 28, with the effective
rates in the report's worked example on page 43. The report calls the public-employer
rule one option that needs more analysis.

The tax at five payroll sizes, and its share of payroll:

| Yearly payroll | Model 1 | Model 2 | Model 3 | Model 4 | Model 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| $420,000 | $0 (0%) | $0 (0%) | $0 (0%) | $0 (0%) | $0 (0%) |
| $1,100,000 | $57,600 (5.2%) | $57,600 (5.2%) | $57,600 (5.2%) | $57,600 (5.2%) | $57,600 (5.2%) |
| $8,500,000 | $768,000 (9%) | $768,000 (9%) | $768,000 (9%) | $768,000 (9%) | $768,000 (9%) |
| $20,000,000 | $1,872,000 (9.4%) | $2,312,000 (11.6%) | $2,312,000 (11.6%) | $2,312,000 (11.6%) | $2,312,000 (11.6%) |
| $190,000,000 | $18,192,000 (9.6%) | $26,112,000 (13.7%) | $26,112,000 (13.7%) | $26,112,000 (13.7%) | $26,112,000 (13.7%) |

When an employer pays the household's wages, the worker credit is the model's credit
share times the employer's tax rate on those wages: the employer's whole tax divided
by its whole payroll.

## 3. Figures the Board published for each model

Quoted on the explainer page, not computed by the calculator. Source: report Tables
R3, R7, R9 and R10, the legislative brief in the report's Appendix A (its page 8) and
the memo's Figure TFR4Fi. The
middle-fifth and payroll-tax columns are shares of income; the top 1% column is that
group's share of all household contributions.

| Model | Tax returns owing nothing | Middle fifth: household contribution, share of income | Top 1%: share of all household contributions | With the payroll tax, share of income, lowest to top fifth |
| --- | --- | --- | --- | --- |
| Model 1 | 54.5% | 2% | 30.7% | 7.6%, 6.1%, 8.1%, 10.4%, 13.5% |
| Model 2 | 60.4% | 1.1% | 33.9% | 9.7%, 7.8%, 8.9%, 10.5%, 13% |
| Model 3 | 40.3% | 2.5% | 25.3% | 9.7%, 8.1%, 10.4%, 11.4%, 12.2% |
| Model 4 | 64.9% | 0.8% | 39.9% | 9.7%, 7.8%, 8.6%, 9.7%, 13.5% |
| Model 5 | 31.2% | 2% | 35.6% | 9.7%, 8.2%, 9.9%, 10.4%, 12.8% |

## 4. The Board's worked examples beside the calculator

This section is a parity check: it runs the calculator's engine with each table's own
setup, stated above the table, to see whether the engine computes what the Board
describes. Each row is one cell of the Board's tables: what the Board printed, what
the engine gives for the same household, and the difference in dollars.

The setup is not always what the calculator page uses. In Table R12 the setup is 9% of
wages, the rate the table's employer payments work out to; the calculator page works
the rate out from the payroll ($8.5 million gives 9.04%), so typing the same couple,
with its wages, into it gives figures that differ from this table by up to about $35.
Leave the calculator's wages field blank and it counts all income as wages, which can
give a larger worker credit in the models that have one.

**To reproduce one cell yourself:** on the calculator, enter 2 people, $85,000 of
income, a private employer with a payroll of $8,500,000 and wages of $80,000. Model 1
shows $2,018. The Board prints $2,032. The difference is the worker credit on the
0.04 points of payroll tax the Board rounds away: half of 0.04% of $80,000 is $14.

### Table R11, report page 41: Self-employed

One 45-year-old, self-employed or at a small firm, buying their own insurance. No employer pays payroll tax on this income, so there is no worker credit.

| Income | Wages | Model | Board | Calculator | Difference |
| --- | ---: | --- | ---: | ---: | ---: |
| $20,000 |  | Model 1 | 0 | 0 | 0 |
|  |  | Model 2 | 0 | 0 | 0 |
|  |  | Model 3 | 0 | 0 | 0 |
|  |  | Model 4 | 0 | 0 | 0 |
|  |  | Model 5 | 0 | 0 | 0 |
| $45,000 |  | Model 1 | 1,766 | 1,766 | 0 |
|  |  | Model 2 | 1,576 | 1,576 | 0 |
|  |  | Model 3 | 1,006 | 1,006 | 0 |
|  |  | Model 4 | 1,474 | 1,474 | 0 |
|  |  | Model 5 | 823 | 823 | 0 |
| $90,000 |  | Model 1 | 7,841 | 7,841 | 0 |
|  |  | Model 2 | 6,999 | 6,999 | 0 |
|  |  | Model 3 | 4,466 | 4,466 | 0 |
|  |  | Model 4 | 6,462 | 6,462 | 0 |
|  |  | Model 5 | 3,699 | 3,669 | -30 (likely misprint, see below) |
| $180,000 |  | Model 1 | 19,991 | 19,991 | 0 |
|  |  | Model 2 | 17,844 | 17,844 | 0 |
|  |  | Model 3 | 11,387 | 11,387 | 0 |
|  |  | Model 4 | 18,701 | 18,701 | 0 |
|  |  | Model 5 | 11,220 | 11,220 | 0 |

### Table R12, report page 42: Private employer

A household of two, insured through a private employer with an $8.5 million payroll. The employer pays 9% of wages, the effective rate the Board's scenarios memo gives for an $8.5 million payroll (its Figure AS10), on the wages that figure prints. The report's text gives 9.6%, the rate on payroll above $500,000, and its source note says wage income equals adjusted gross income; the table's payments are 9% of wages below income.

| Income | Wages | Model | Board | Calculator | Difference |
| --- | ---: | --- | ---: | ---: | ---: |
| $40,000 | $40,000 | Model 1 | 0 | 0 | 0 |
|  |  | Model 2 | 0 | 0 | 0 |
|  |  | Model 3 | 0 | 0 | 0 |
|  |  | Model 4 | 0 | 0 | 0 |
|  |  | Model 5 | 203 | 203 | 0 |
| $85,000 | $80,000 | Model 1 | 2,032 | 2,032 | 0 |
|  |  | Model 2 | 1,427 | 1,427 | 0 |
|  |  | Model 3 | 3,208 | 3,208 | 0 |
|  |  | Model 4 | 557 | 557 | 0 |
|  |  | Model 5 | 2,263 | 2,263 | 0 |
| $110,000 | $100,000 | Model 1 | 4,507 | 4,507 | 0 |
|  |  | Model 2 | 3,540 | 3,540 | 0 |
|  |  | Model 3 | 5,131 | 5,131 | 0 |
|  |  | Model 4 | 1,907 | 1,907 | 0 |
|  |  | Model 5 | 3,458 | 3,458 | 0 |
| $170,000 | $150,000 | Model 1 | 10,357 | 10,357 | 0 |
|  |  | Model 2 | 8,520 | 8,520 | 0 |
|  |  | Model 3 | 9,745 | 9,745 | 0 |
|  |  | Model 4 | 6,634 | 6,634 | 0 |
|  |  | Model 5 | 7,492 | 7,492 | 0 |
| $220,000 | $200,000 | Model 1 | 14,857 | 14,857 | 0 |
|  |  | Model 2 | 12,295 | 12,295 | 0 |
|  |  | Model 3 | 13,590 | 13,590 | 0 |
|  |  | Model 4 | 10,384 | 10,384 | 0 |
|  |  | Model 5 | 10,992 | 10,992 | 0 |

### Table R13, report pages 43–44: Public employer

One person working for a public employer. A public employer pays the top payroll rate from the first dollar: 9.6% under Model 1 and 14% under the others.

| Income | Wages | Model | Board | Calculator | Difference |
| --- | ---: | --- | ---: | ---: | ---: |
| $40,000 | $40,000 | Model 1 | 0 | 0 | 0 |
|  |  | Model 2 | 0 | 0 | 0 |
|  |  | Model 3 | 621 | 621 | 0 |
|  |  | Model 4 | 0 | 0 | 0 |
|  |  | Model 5 | 581 | 584 | +3 |
| $51,000 | $50,000 | Model 1 | 176 | 176 | 0 |
|  |  | Model 2 | 0 | 0 | 0 |
|  |  | Model 3 | 1,467 | 1,467 | 0 |
|  |  | Model 4 | 0 | 0 | 0 |
|  |  | Model 5 | 1,110 | 1,110 | 0 |
| $66,000 | $64,000 | Model 1 | 1,529 | 1,529 | 0 |
|  |  | Model 2 | 0 | 0 | 0 |
|  |  | Model 3 | 2,621 | 2,621 | 0 |
|  |  | Model 4 | 0 | 0 | 0 |
|  |  | Model 5 | 1,989 | 1,989 | 0 |
| $85,000 | $80,000 | Model 1 | 3,326 | 3,326 | 0 |
|  |  | Model 2 | 796 | 796 | 0 |
|  |  | Model 3 | 4,082 | 4,082 | 0 |
|  |  | Model 4 | 262 | 262 | 0 |
|  |  | Model 5 | 3,319 | 3,319 | 0 |
| $110,000 | $100,000 | Model 1 | 5,741 | 5,741 | 0 |
|  |  | Model 2 | 2,409 | 2,409 | 0 |
|  |  | Model 3 | 6,004 | 6,004 | 0 |
|  |  | Model 4 | 1,862 | 1,862 | 0 |
|  |  | Model 5 | 5,069 | 5,069 | 0 |

### Table R14, report page 45: On Medicare

A household of two on Medicare, living on Social Security and other non-wage income. The income is not wages, so there is no worker credit. Income is adjusted gross income without the federally taxed part of Social Security.

| Income | Wages | Model | Board | Calculator | Difference |
| --- | ---: | --- | ---: | ---: | ---: |
| $40,000 |  | Model 1 | 0 | 0 | 0 |
|  |  | Model 2 | 0 | 0 | 0 |
|  |  | Model 3 | 0 | 0 | 0 |
|  |  | Model 4 | 304 | 304 | 0 |
|  |  | Model 5 | 203 | 203 | 0 |
| $75,000 |  | Model 1 | 4,282 | 4,282 | 0 |
|  |  | Model 2 | 3,822 | 3,822 | 0 |
|  |  | Model 3 | 2,439 | 2,439 | 0 |
|  |  | Model 4 | 3,257 | 3,257 | 0 |
|  |  | Model 5 | 1,785 | 1,785 | 0 |
| $110,000 |  | Model 1 | 9,007 | 9,007 | 0 |
|  |  | Model 2 | 8,040 | 8,040 | 0 |
|  |  | Model 3 | 5,131 | 5,131 | 0 |
|  |  | Model 4 | 6,402 | 6,407 | +5 (likely misprint, see below) |
|  |  | Model 5 | 3,458 | 3,458 | 0 |
| $157,500 |  | Model 1 | 15,420 | 15,420 | 0 |
|  |  | Model 2 | 13,764 | 13,764 | 0 |
|  |  | Model 3 | 8,784 | 8,784 | 0 |
|  |  | Model 4 | 11,884 | 11,884 | 0 |
|  |  | Model 5 | 6,617 | 6,617 | 0 |
| $215,000 |  | Model 1 | 23,182 | 23,182 | 0 |
|  |  | Model 2 | 20,692 | 20,692 | 0 |
|  |  | Model 3 | 13,205 | 13,205 | 0 |
|  |  | Model 4 | 18,784 | 18,784 | 0 |
|  |  | Model 5 | 10,642 | 10,642 | 0 |

The cells outside $3, which look like misprints in the report: Table R11 at $90,000, Model 5: the report prints 3,699 where its own schedule gives 3,669. Table R14 at $110,000, Model 4: the report prints 6,402 where its own schedule gives 6,407. The same model fits the Board's other cells, so the calculator keeps its own figure. Each is listed under "Known discrepancies" in [SOURCES.md](../SOURCES.md).

## 5. The Board's scenarios memo beside the calculator

A second check, against a different document. The Board's *Scenarios for UHPGB Revenue
Models* memo works the same kinds of households as the report and prints many more. Three
of the rows below are also in the report; the rest are at other incomes and for a
household of four. The memo also prints the two cells the report appears to misprint, and it
gives the schedule's figure for both.

### Figure AS4, memo page 7

One person with no income from an employer that pays the payroll tax.

| Income | Wages | Model | Memo | Calculator | Difference |
| --- | ---: | --- | ---: | ---: | ---: |
| $64,000 |  | Model 1 | 4,331 | 4,331 | 0 |
|  |  | Model 2 | 3,866 | 3,866 | 0 |
|  |  | Model 3 | 2,467 | 2,467 | 0 |
|  |  | Model 4 | 3,342 | 3,342 | 0 |
|  |  | Model 5 | 1,849 | 1,849 | 0 |
| $70,000 |  | Model 1 | 5,141 | 5,141 | 0 |
|  |  | Model 2 | 4,589 | 4,589 | 0 |
|  |  | Model 3 | 2,928 | 2,928 | 0 |
|  |  | Model 4 | 4,062 | 4,062 | 0 |
|  |  | Model 5 | 2,269 | 2,269 | 0 |
| $80,000 |  | Model 1 | 6,491 | 6,491 | 0 |
|  |  | Model 2 | 5,794 | 5,794 | 0 |
|  |  | Model 3 | 3,697 | 3,697 | 0 |
|  |  | Model 4 | 5,262 | 5,262 | 0 |
|  |  | Model 5 | 2,969 | 2,969 | 0 |
| $90,000 |  | Model 1 | 7,841 | 7,841 | 0 |
|  |  | Model 2 | 6,999 | 6,999 | 0 |
|  |  | Model 3 | 4,466 | 4,466 | 0 |
|  |  | Model 4 | 6,462 | 6,462 | 0 |
|  |  | Model 5 | 3,669 | 3,669 | 0 |
| $100,000 |  | Model 1 | 9,191 | 9,191 | 0 |
|  |  | Model 2 | 8,204 | 8,204 | 0 |
|  |  | Model 3 | 5,235 | 5,235 | 0 |
|  |  | Model 4 | 7,662 | 7,662 | 0 |
|  |  | Model 5 | 4,369 | 4,369 | 0 |
| $120,000 |  | Model 1 | 11,891 | 11,891 | 0 |
|  |  | Model 2 | 10,614 | 10,614 | 0 |
|  |  | Model 3 | 6,773 | 6,773 | 0 |
|  |  | Model 4 | 10,121 | 10,121 | 0 |
|  |  | Model 5 | 5,820 | 5,820 | 0 |
| $140,000 |  | Model 1 | 14,591 | 14,591 | 0 |
|  |  | Model 2 | 13,024 | 13,024 | 0 |
|  |  | Model 3 | 8,311 | 8,311 | 0 |
|  |  | Model 4 | 12,981 | 12,981 | 0 |
|  |  | Model 5 | 7,620 | 7,620 | 0 |
| $160,000 |  | Model 1 | 17,291 | 17,291 | 0 |
|  |  | Model 2 | 15,434 | 15,434 | 0 |
|  |  | Model 3 | 9,849 | 9,849 | 0 |
|  |  | Model 4 | 15,841 | 15,841 | 0 |
|  |  | Model 5 | 9,420 | 9,420 | 0 |
| $180,000 |  | Model 1 | 19,991 | 19,991 | 0 |
|  |  | Model 2 | 17,844 | 17,844 | 0 |
|  |  | Model 3 | 11,387 | 11,387 | 0 |
|  |  | Model 4 | 18,701 | 18,701 | 0 |
|  |  | Model 5 | 11,220 | 11,220 | 0 |
| $200,000 |  | Model 1 | 22,691 | 22,691 | 0 |
|  |  | Model 2 | 20,254 | 20,254 | 0 |
|  |  | Model 3 | 12,925 | 12,925 | 0 |
|  |  | Model 4 | 21,561 | 21,561 | 0 |
|  |  | Model 5 | 13,020 | 13,020 | 0 |

### Figure AS9, memo page 12

Two adults with no income from an employer that pays the payroll tax.

| Income | Wages | Model | Memo | Calculator | Difference |
| --- | ---: | --- | ---: | ---: | ---: |
| $85,000 |  | Model 1 | 5,632 | 5,632 | 0 |
|  |  | Model 2 | 5,027 | 5,027 | 0 |
|  |  | Model 3 | 3,208 | 3,208 | 0 |
|  |  | Model 4 | 4,157 | 4,157 | 0 |
|  |  | Model 5 | 2,263 | 2,263 | 0 |
| $90,000 |  | Model 1 | 6,307 | 6,307 | 0 |
|  |  | Model 2 | 5,630 | 5,630 | 0 |
|  |  | Model 3 | 3,593 | 3,593 | 0 |
|  |  | Model 4 | 4,607 | 4,607 | 0 |
|  |  | Model 5 | 2,502 | 2,502 | 0 |
| $100,000 |  | Model 1 | 7,657 | 7,657 | 0 |
|  |  | Model 2 | 6,835 | 6,835 | 0 |
|  |  | Model 3 | 4,362 | 4,362 | 0 |
|  |  | Model 4 | 5,507 | 5,507 | 0 |
|  |  | Model 5 | 2,980 | 2,980 | 0 |
| $110,000 |  | Model 1 | 9,007 | 9,007 | 0 |
|  |  | Model 2 | 8,040 | 8,040 | 0 |
|  |  | Model 3 | 5,131 | 5,131 | 0 |
|  |  | Model 4 | 6,407 | 6,407 | 0 |
|  |  | Model 5 | 3,458 | 3,458 | 0 |
| $130,000 |  | Model 1 | 11,707 | 11,707 | 0 |
|  |  | Model 2 | 10,450 | 10,450 | 0 |
|  |  | Model 3 | 6,669 | 6,669 | 0 |
|  |  | Model 4 | 8,584 | 8,584 | 0 |
|  |  | Model 5 | 4,692 | 4,692 | 0 |
| $150,000 |  | Model 1 | 14,407 | 14,407 | 0 |
|  |  | Model 2 | 12,860 | 12,860 | 0 |
|  |  | Model 3 | 8,207 | 8,207 | 0 |
|  |  | Model 4 | 10,984 | 10,984 | 0 |
|  |  | Model 5 | 6,092 | 6,092 | 0 |
| $175,000 |  | Model 1 | 17,782 | 17,782 | 0 |
|  |  | Model 2 | 15,872 | 15,872 | 0 |
|  |  | Model 3 | 10,129 | 10,129 | 0 |
|  |  | Model 4 | 13,984 | 13,984 | 0 |
|  |  | Model 5 | 7,842 | 7,842 | 0 |
| $200,000 |  | Model 1 | 21,157 | 21,157 | 0 |
|  |  | Model 2 | 18,885 | 18,885 | 0 |
|  |  | Model 3 | 12,052 | 12,052 | 0 |
|  |  | Model 4 | 16,984 | 16,984 | 0 |
|  |  | Model 5 | 9,592 | 9,592 | 0 |
| $225,000 |  | Model 1 | 24,532 | 24,532 | 0 |
|  |  | Model 2 | 21,897 | 21,897 | 0 |
|  |  | Model 3 | 13,974 | 13,974 | 0 |
|  |  | Model 4 | 19,984 | 19,984 | 0 |
|  |  | Model 5 | 11,342 | 11,342 | 0 |
| $250,000 |  | Model 1 | 27,907 | 27,907 | 0 |
|  |  | Model 2 | 24,910 | 24,910 | 0 |
|  |  | Model 3 | 15,897 | 15,897 | 0 |
|  |  | Model 4 | 23,332 | 23,332 | 0 |
|  |  | Model 5 | 13,395 | 13,395 | 0 |
| $275,000 |  | Model 1 | 31,282 | 31,282 | 0 |
|  |  | Model 2 | 27,922 | 27,922 | 0 |
|  |  | Model 3 | 17,819 | 17,819 | 0 |
|  |  | Model 4 | 26,907 | 26,907 | 0 |
|  |  | Model 5 | 15,645 | 15,645 | 0 |

### Figure AS15, memo page 18

Two adults and two children, with wages from a private employer with an $8.5 million payroll (9.0%).

| Income | Wages | Model | Memo | Calculator | Difference |
| --- | ---: | --- | ---: | ---: | ---: |
| $60,000 | $60,000 | Model 1 | 0 | 0 | 0 |
|  |  | Model 2 | 0 | 0 | 0 |
|  |  | Model 3 | 0 | 0 | 0 |
|  |  | Model 4 | 0 | 0 | 0 |
|  |  | Model 5 | 289 | 289 | 0 |
| $77,000 | $75,000 | Model 1 | 0 | 0 | 0 |
|  |  | Model 2 | 0 | 0 | 0 |
|  |  | Model 3 | 846 | 846 | 0 |
|  |  | Model 4 | 0 | 0 | 0 |
|  |  | Model 5 | 935 | 935 | 0 |
| $155,000 | $150,000 | Model 1 | 5,265 | 5,265 | 0 |
|  |  | Model 2 | 3,975 | 3,975 | 0 |
|  |  | Model 3 | 6,844 | 6,844 | 0 |
|  |  | Model 4 | 3,001 | 3,001 | 0 |
|  |  | Model 5 | 5,497 | 5,497 | 0 |
| $180,000 | $175,000 | Model 1 | 7,515 | 7,515 | 0 |
|  |  | Model 2 | 5,862 | 5,862 | 0 |
|  |  | Model 3 | 8,767 | 8,767 | 0 |
|  |  | Model 4 | 4,876 | 4,876 | 0 |
|  |  | Model 5 | 7,247 | 7,247 | 0 |
| $210,000 | $200,000 | Model 1 | 10,440 | 10,440 | 0 |
|  |  | Model 2 | 8,352 | 8,352 | 0 |
|  |  | Model 3 | 11,074 | 11,074 | 0 |
|  |  | Model 4 | 7,351 | 7,351 | 0 |
|  |  | Model 5 | 9,347 | 9,347 | 0 |
| $235,000 | $225,000 | Model 1 | 12,690 | 12,690 | 0 |
|  |  | Model 2 | 10,240 | 10,240 | 0 |
|  |  | Model 3 | 12,996 | 12,996 | 0 |
|  |  | Model 4 | 9,228 | 9,228 | 0 |
|  |  | Model 5 | 11,100 | 11,100 | 0 |
| $250,000 | $240,000 | Model 1 | 14,040 | 14,040 | 0 |
|  |  | Model 2 | 11,372 | 11,372 | 0 |
|  |  | Model 3 | 14,150 | 14,150 | 0 |
|  |  | Model 4 | 10,698 | 10,698 | 0 |
|  |  | Model 5 | 12,450 | 12,450 | 0 |

## 6. Found a problem?

Open an [issue](https://github.com/Malcom-IO/oregon-uhp-explainer/issues/new?template=issue.yml). Say which number, where you saw it (this page, the
calculator or the explainer), what you expected and the document and page you are
checking against. Please use made-up household figures, not your own. Issues and the
changes that answer them are public.

To run the same checks yourself: install Node 24, then `npm install` and `npm test`.
The tests that reproduce the Board's tables are in
[src/model/uhp-model.spec.ts](../src/model/uhp-model.spec.ts), and the five models
are in [src/model/proposals/uhpgb-2026-12.ts](../src/model/proposals/uhpgb-2026-12.ts).
The page [How to review this project](review.md) has more.
