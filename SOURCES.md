# Sources

This calculator uses the Universal Health Plan Governance Board's final *Report to the Oregon
Legislature*, dated December 2026, and the supporting memos the Board published with it on
Oregon.gov. The project is unofficial: it is not published, reviewed or endorsed by the Board
or the State of Oregon. These estimates describe the proposals in that snapshot.

Versions 0.1.0 to 0.3.0 used the Board's October 2026 drafts. [What changed from the October
drafts](#what-changed-from-the-october-2026-drafts) lists every difference that affects this
project, and [the October documents](#the-october-2026-drafts-versions-010-to-030) are still
listed, with their checksums, for anyone checking an earlier version.

The byte sizes and SHA-256 fingerprints below are for files fetched on December 1, 2026
(Pacific time) unless a section gives another date. To check for a change at the same URL,
download the file again and run `shasum -a 256` on it, or run `npm run sources:verify`, which
does that for every document listed here. A different hash means the file bytes changed.
Page numbers are the printed page numbers. In the final report the PDF page is the printed
page plus three.

In the tables, [proposal data](src/model/proposals/uhpgb-2026-12.ts) refers to the model inputs
and published statistics, [examples](src/model/proposals/uhpgb-2026-12-examples.ts) to
`SCENARIOS` and `MEMO_EXAMPLES`, [households](src/model/uhp-households.ts) to the fixed
comparison households, and [statewide](src/model/uhp-statewide.ts) to the statewide
projections. `HHCC` means household health care contribution and `EPT` means employer payroll
tax.

## UHPGB Report to the Oregon Legislature

The final report, dated December 2026 on its cover, 89 PDF pages. The Board's site served it
with a last-modified date of November 23, 2026. Its Appendix A, the legislative brief, is
part of the same file and starts at PDF page 73; the brief numbers its own pages from 1.
**1,324,720 bytes.** SHA-256
`e69fce4b2ea34e786d5399cf4bed1dc14be5693b04a1981696639347519a5144`.
[Report to the Oregon Legislature PDF](https://www.oregon.gov/uhpgb/Documents/reports/2026-UHPGB-legislature-report/2026-report.pdf)

The report's other appendices and its supporting documents are listed on
[the report's page](https://www.oregon.gov/uhpgb/Pages/legislative-report.aspx).

| Location | What it provides and spot check | Units and year | Use in this repo |
| --- | --- | --- | --- |
| p. 5, "Board vote" | "On Oct. 15 and Oct. 29, 2026, the board voted to approve this report for submission to the Oregon Legislature in fulfillment of its statutory charge. Recorded vote: Vote 9 in favor, 0 opposed" | The report's own statement | The explainer's timeline, which attributes the statement to the report |
| Table E2, p. 15 | Projected population, 4,423,000 | Oregon residents in 2032 | Statewide `POPULATION_2032`, denominator for `perPerson` |
| Table E3, p. 16 | Current-system cost components and best total, $78.3 billion | Billions of dollars projected for 2032 | Statewide `BEST.statusQuo*` |
| Table E4, p. 17 | Current-system cost components and low total, $72.8 billion | Billions of dollars projected for 2032 | Statewide `LOW.statusQuo*` |
| Table E5, p. 18 | Cost of increased coverage and use, including the best-estimate addition of $7.2 billion | Billions of dollars projected for 2032 | Statewide `BEST.addedUse`, `LOW.addedUse` |
| Table E6, p. 18 | Benefits and administration before provider savings, including the $85.5 billion best total | Billions of dollars projected for 2032 | Statewide `BEST` and `LOW` fields `planDentalVisionMore`, `planAdmin`, and `planGross` |
| Table E7, p. 19 | Savings from improved collections and reduced provider administration, and revised costs, including the $86.5 billion high total | Billions of dollars projected for 2032 | Statewide `BEST` and `LOW` fields `collectability`, `providerAdmin`, and `plan`, plus `HIGH_PLAN` |
| Table E8, p. 22 | Additional Board savings applied to the low estimate, yielding $66.2 billion. Page 21 gives the low estimate's 5.3% annual growth assumption. | Billions of dollars projected for 2032 and annual growth percent | Statewide `BOARD` and the `LOW` comment |
| Table E9, p. 23 | Summary of status quo and plan estimates. The best estimate's $0.6 billion difference agrees with the source totals used by the code. | Billions of dollars projected for 2032 | Statewide `BEST`, `LOW`, `BOARD`, and published comparisons in `SCENARIOS_STATEWIDE` |
| Table E10, p. 24 | Continuing state and federal funding, including the best estimate of $42.2 billion | Billions of dollars projected for 2032 | Statewide `BEST.publicFunding`, `LOW.publicFunding` |
| Table E11, p. 25 | $3.5 billion of Medicare Part B premiums, including income-related adjustments, added to each plan estimate ($81.2 billion for the best estimate) | Billions of dollars projected for 2032 | Statewide `PART_B` |
| Table E12, p. 26 | Revenue replacement target after adding Part B and subtracting public funding: $39.0 billion (best), $33.2 billion (low), $30.0 billion (Board) | Billions of dollars projected for 2032 | Statewide `REVENUE_TARGET` |
| Table R1, p. 30 | The Legislative Revenue Office's first run of Model 1: EPT 9.89% raising $15.5 billion, HHCC 12.0% raising $15.3 billion, $32.4 billion in all | Billions of dollars projected for 2032 | Comparison `LRO_MODEL_1_FIRST_RUN` |
| Table R2, p. 31 | Poverty level and income exemptions by household size. For four people, 200% of the poverty level is $66,000. | Annual 2026 dollars | Proposal data `FPL_138`, `FPL_200`, `AT_138_FPL`, `AT_200_FPL`, and the 2026 value in `INDEX_2022_TO_2026` |
| Not in the report: the 2026 federal poverty guideline (HHS, Federal Register document 2026-00755, January 15, 2026) | The poverty level for six, seven and eight people, which Table R2 does not print: $44,360, $50,040 and $55,720, $5,680 a person, the same step as Table R2's rows. Their 200% and 138% amounts ($88,720, $100,080, $111,440 and $61,217, $69,055, $76,894) are our math. | Annual 2026 dollars | Proposal data `POVERTY_GUIDELINE_2026_OVER_FIVE` and the six- to eight-person entries of `FPL_138` and `FPL_200` |
| Table R3, p. 33 | Design by model: payroll tiers and rates, the worker credit, exemptions, bracket counts, shares of revenue, "maximum HHCC rate", and share of returns with no contribution. Model 3's rate is 7.69%; Model 4 has a 50% credit and a 138% FPL exemption. | Rates, shares, and bracket counts including the zero-rate bracket | Proposal data `household` and `payroll` rules, `PAYROLL_SOURCE`, `HOUSEHOLD_SOURCE`, `published.reportRate`, and `published.returnsOwingNothing` |
| Table R4, p. 34 | 2032 revenue projections by mechanism for each model. Model 1 totals $34.85 billion; Models 3–5 total $34.84 billion. | Billions of dollars projected for 2032 | Comparison `LRO_2032` |
| Table R7, p. 37 | Share of HHCC liability by income group, with each group's 2026 income range. Model 4 assigns 39.9% to the top 1%. | Percent of modeled household contribution | Proposal data `published.top1Share` |
| Table R9, p. 39 | Average net household contribution by income group. Model 4's middle-fifth rate is 0.8%. | Percent of income | Proposal data `published.middleFifthRate`. The top 1% row also identifies the averages discussed under Known discrepancies. |
| Table R10, p. 40 | Average combined HHCC and EPT rate by income fifth. Model 4's middle-fifth rate is 8.6%. | Percent of income | Proposal data `published.combinedByFifth` |
| Table R11, p. 41 | A self-employed person or worker at a small firm. At $45,000 of income, the Model 3 household payment is $1,006. | Annual 2026 dollars | Examples `self`, households' self-employed status quo and [`uhp-model.spec.ts`](src/model/uhp-model.spec.ts) |
| Table R12, p. 42, with setup on p. 41 | Two people with private-employer coverage at an employer with an $8.5 million payroll. At $85,000 of income, Model 1's household payment is $2,032 and the employer's is $7,200. | Annual 2026 dollars | Examples `private`, households' `BOARD_PRIVATE_RATE` and private-employer couple, and model example tests |
| Table R13, p. 44, with setup on p. 43 | A public employee. At $51,000 of income, Model 3's payment is $1,467. Page 43 gives the effective public rates of 9.6% for Model 1 and 14% for Models 2–5. | Annual 2026 dollars and effective payroll percent | Examples `public`, model example tests |
| Table R14, p. 45 | Two people on Medicare. At $75,000 of income, Model 2's payment is $3,822. | Annual 2026 dollars, with AGI excluding federally taxed Social Security | Examples `medicare`, households' retired couple, and model example tests |
| Appendix A (brief), p. 8 | Returns with no contribution, middle-fifth rate, "max HHCC rate" and top 1% share by model. Model 2 has 60.4% of returns with no contribution. | Percent of modeled returns, income, or liability, as labeled | Cross-check of proposal data `published` |

The [statewide spec](src/model/uhp-statewide.spec.ts) checks the arithmetic across the
report's E tables and allows $0.15 billion for rounding of inputs displayed to one decimal.
The [model spec](src/model/uhp-model.spec.ts) uses Tables R11 to R14 as regression fixtures and
allows $4 per household payment, with the two exceptions listed under Known discrepancies.

## Expenditure and Revenue Technical Memo

*Expenditure and Revenue Technical Memo*, C. Swanson, 2026, 53 pages, listed under
"Additional resources" on the report's page and cited by the report's revenue tables as
"Supporting Documents Expenditure and Revenue Memo C. Swanson". It replaces the October
drafts' Expenditure and Revenue Appendix (Appendix FR): the same analysis, with figures
renamed from AFR to TFR, page numbers moved by two, a corrected Model 4 table and a new
part on the Legislative Revenue Office's projections. Served with a last-modified date of
November 20, 2026. **1,040,427 bytes.** SHA-256
`6f6bfda9d666c8e85e78ed25024761cf93662ddf50f8a58e54bdce0b10fa10b3`.
[Expenditure and Revenue Technical Memo PDF](https://www.oregon.gov/uhpgb/Documents/reports/2026-UHPGB-legislature-report/Resources/Expenditure-revenue-technical-memo.pdf)

| Location | What it provides and spot check | Units and year | Use in this repo |
| --- | --- | --- | --- |
| p. 28 | "The intent is that for public employers, the first dollar of payroll is subject to the highest EPT marginal rate." The page also describes inflation-adjusted bracket boundaries and a tax figured each pay period. | Rate on payroll and inflation-adjusted thresholds | Proposal data `publicEmployer` in `ONE_TIER` and `TWO_TIERS`, plus the index assumption described below |
| p. 30 | Income subject to the HHCC: federal AGI less federally taxable Social Security, U.S. savings bond and Treasury interest, and some older federal pensions. Reasons for the worker credit. | Definition | The calculator's income help and the explainer's notes |
| pp. 33–35 | The first three household schedules and their payroll and credit design. Model 1 shows a 13.5% household rate and Model 2 introduces the 14% payroll tier above $10 million. | Marginal rates and thresholds in the memo's 2022 model | Proposal data `ONE_TIER`, `TWO_TIERS`, and Models 1–3 `household` |
| pp. 36–37 | Models 4 and 5 household schedules. For one exemption, Model 5's 12% bracket begins at $200,000 in the memo's schedule. | Marginal rates and bracket thresholds in the memo's 2022 model | Proposal data `dollars2022`, `STEPS`, and Models 4–5 `household` |
| pp. 33–37, one model per page | 2022 totals by model: HHCC is $10,631 million for Model 1 and $8,167 million for Model 2; EPT is $8,873 million for Model 1 and $11,341 million for Models 2–5. Quintiles are "defined by people represented on tax returns, with the more than 600,000 Oregonians not represented on a resident tax return categorized in the first quintile" (p. 33). Model 1's HHCC and EPT on wages, $14,441 million, at a 13.5% net rate. | Millions of dollars and net rates in the memo's 2022 model | Comparison `APPENDIX_2022` (the payroll tax counted against wages, and the test for household totals), `NONFILERS` and the ranking by people, and `BOARD_WAGE_BASE_2022` (the Board's wage base, about $107.0 billion, compared but not used) |
| p. 38 | Part 4F's dollar values are for 2026: "dollar values from those returns have been inflated by 17.4% to get 2026 values." | Percent | Supports, but does not state, the bracket index described under Our calculations |
| Figure TFR4Fb, p. 40 | Single-person wages and current costs by coverage. The $45,000 AGI row gives $42,300 of wages and $2,150 of private-coverage costs. | AGI and wages printed in thousands of dollars, annual costs in dollars | Households `HOUSEHOLD_EXAMPLES`, wages of the one-person employee rows; the $940 the page cites as `TECHNICAL_MEMO_SINGLE_PUBLIC`. Its costs today are not used in the table since issue 49 |
| Figure TFR4Fc, p. 42 | Four-person wages and current costs by coverage. The $110,000 AGI row gives $99,000 of wages, with $4,000 of costs under public-employer coverage. | AGI and wages printed in thousands of dollars, annual costs in dollars | Households `HOUSEHOLD_EXAMPLES`, wages of the four-person employee rows. Its costs today are not used in the table since issue 49 |
| Figure TFR4Fi, p. 46 | Combined HHCC and EPT by income fifth. Model 4's middle-fifth rate is 8.6%, matching report Table R10. | Percent of income in the modeled distributions | Proposal data `published.combinedByFifth` |
| Part 4G, pp. 49–50 | The Legislative Revenue Office's 2032 projections: about $34.8 billion for each model; Model 1 as first run at 9.89% and 12% raises $15.5 billion and $15.3 billion; at 13.5% the HHCC raises $18.2 billion. | Billions of dollars projected for 2032 | Comparison `LRO_2032`, `LRO_MODEL_1_FIRST_RUN` |

## Scenarios for UHPGB Revenue Models

*Scenarios for UHPGB Revenue Models*, C. Swanson, 2026, 21 pages, listed with the memo above.
It holds worked households of the same kinds as the report's Tables R11 to R14, including most
of the report's rows, and many more. (Its Medicare table, Figure AS12, still has the October
draft's incomes, so three rows of Table R14 are not in it.)
Served with a last-modified date of November 20, 2026. **502,004 bytes.** SHA-256
`ee2981bd7cae39834b90799c815948f78791f3f80937e1f11f2bbb4cc6a893db`.
[Scenarios for UHPGB Revenue Models PDF](https://www.oregon.gov/uhpgb/Documents/reports/2026-UHPGB-legislature-report/Resources/Revenue-models-scenarios.pdf)

| Location | What it provides and spot check | Units and year | Use in this repo |
| --- | --- | --- | --- |
| Figure AS4, p. 7 | One person with no employer payroll tax, $64,000 to $200,000. At $90,000, Model 5 is $3,669. | Annual 2026 dollars | Examples `MEMO_EXAMPLES`; the first cell under Known discrepancies |
| Figure AS9, p. 12 | Two adults with no employer payroll tax, $85,000 to $275,000. At $110,000, Model 4 is $6,407. | Annual 2026 dollars | Examples `MEMO_EXAMPLES`; the second cell under Known discrepancies |
| Figure AS10, p. 13 | Two adults with wages from a private employer with an $8.5 million payroll: "the effective EPT rate is 9.0%". It prints $80,000 of wages beside $85,000 of income, and $2,032 under Model 1, the row in report Table R12. Like AS15, it prints wages in its first column. | Annual 2026 dollars | The wages and the 9% in examples `private` and households' `BOARD_PRIVATE_RATE` |
| p. 6, footnote 3 | "$500,000 is a 2022 value used for detailed modeling. The intent is that the threshold value will be inflation adjusted, so for 2026 it is about $580,000." | 2022 and 2026 dollars | Not used: see Open questions |
| Figure AS15, p. 18 | Two adults and two children with wages from a private employer with an $8.5 million payroll, "the effective EPT rate is 9.0%". The table prints wages in its first column and AGI in its second. At $155,000 of AGI and $150,000 of wages, Model 1 is $5,265. | Annual 2026 dollars | Examples `MEMO_EXAMPLES`; the 9% under `BOARD_PRIVATE_RATE` |
| Figure AS3, p. 6 | What one person who buys a silver plan pays today below the subsidy cutoff: the premium after subsidies at each income, $0 at $20,000, $25,000 and $30,000, $2,615 at $35,000, $4,311 at $45,000 and $5,976 at $60,000, with $900 out of pocket. Footnote 4: the cost "assumes a 45 year old", from KFF's subsidy calculator. | Annual dollars | Status-quo examples `OWN_PLAN[1]` in [status-quo.ts](src/model/status-quo.ts) |
| Figure AS8, p. 11 | The same for two adults: $0 at $25,000 to $40,000, $3,182 at $45,000 and $8,426 at $84,600, the cutoff, with $1,800 out of pocket. Its last row, $13,802 at $84,700, is past the cutoff. | Annual dollars | `OWN_PLAN[2]`; the $84,700 row is not used |
| Figure AS13, pp. 16–17 | The same for two adults and two children: $0 at $45,000, $50,000 and $60,000, $5,075 at $70,000 and $12,809 at $128,600, the cutoff, with $3,600 out of pocket. Its last row, $19,871 at $128,700, is past the cutoff. | Annual dollars | `OWN_PLAN[4]`; the $128,700 row is not used |
| Figures AS4, AS9 and AS14, pp. 7, 12 and 17 | A silver plan with no subsidy: premiums of $6,000, $13,800 and $19,800 for one, two and four people, with $900, $1,800 and $3,600 out of pocket. | Annual dollars | `OWN_PLAN`, `unsubsidized`; `OUT_OF_POCKET` |
| Figures AS5, AS10 and AS15, pp. 8, 13 and 18 | Coverage through a private employer: the employee's share of premiums is $1,450, $2,900 and $7,000 for one, two and four people, with $900, $1,800 and $3,600 out of pocket. | Annual dollars | `EMPLOYEE_PREMIUM_SHARE.private`, `OUT_OF_POCKET` |
| Figures AS6, AS11 and AS16, pp. 9, 14 and 19 | Coverage through a public employer: the employee's share of premiums is $120, $1,200 and $1,800 for one, two and four people. Out of pocket is printed as $500, $1,800 and $3,600. | Annual dollars | `EMPLOYEE_PREMIUM_SHARE.public`. The out-of-pocket amounts for two and four are not used: see Our calculations |
| Figures AS7 and AS12, pp. 10 and 15 | Medicare: $2,400 of Part B premiums and $2,400 out of pocket for one person; $4,800 and $4,800 for a couple "both of whom are Medicare eligible", with "IRMAA not included". | Annual dollars | `MEDICARE` |
| Figure AS17, p. 20 | The federal poverty level by year and household size. For 2025: $21,150 for two, $26,650 for three and $32,150 for four. Four times the two- and four-person amounts are the cutoffs in Figures AS8 and AS13, $84,600 and $128,600. | Annual dollars | `POVERTY_GUIDELINE_2025` |

The memo's author answered questions about these figures on this project's
[issue 48](https://github.com/Malcom-IO/oregon-uhp-explainer/issues/48#issuecomment-7399682202), on December 3, 2026. He said the scenarios memo's values are
"probably a better default to use" where the two memos differ. He said the $0 rows are
households that qualify for the Oregon Health Plan through its Bridge Plan, up to 200% of the
poverty level, which is not open to a household covered through an employer; regular
Medicaid, up to 138%, can still cover such a household's out-of-pocket costs, which the
calculator does not model. He said he intended $500 a person out of pocket for public
employees, "probably reasonable for PEBB coverage, maybe not so much for OEBB"; that a
straight line between printed incomes is right; and that the unsubsidized premiums came from
KFF's calculator when it showed 2026, with "I am not sure our guesses matter to that level of
precision."

## Appendix B: ECOnorthwest report and memos

*ECOnorthwest Consultant Report, Memoranda and Technical Papers*, 239 PDF pages. It includes
the June 2026 *Report on the Finance & Revenue Committee's Recommendations to the UHP
Governance Board*, which earlier versions of this project cited as a separate file. Served
with a last-modified date of November 6, 2026. Page numbers here are PDF pages.
**5,848,898 bytes.** SHA-256
`31792944b7b75a56482870f47ecb6f9b38ff5c8415eeb947bba69070ac075601`.
[Appendix B PDF](https://www.oregon.gov/uhpgb/Documents/reports/2026-UHPGB-legislature-report/appendix/ECONW-report-and-memos.pdf)

| Location | What it provides and spot check | Units and year | Use in this repo |
| --- | --- | --- | --- |
| PDF p. 52 | Employer premiums are "typically embedded in compensation" | Quotation | The explainer's payroll-tax card |
| PDF p. 75 | The committee's discussion of a soft cap: responses "may be limited for most households," "even a small number of high-income taxpayers can represent meaningful revenue exposure," not recommended "primarily because it is regressive," any cap "requires explicit offsets elsewhere," "an optional design dial for the Board's consideration" | Quotations | The explainer's section on very high incomes |
| PDF pp. 6 and 95 | A reserve of three months of spending is estimated at $21.3 billion | Billions of dollars | The explainer's "about $21 billion" |
| PDF pp. 190 and 232 | The Legislative Revenue Office "confirms ... the 50% non-refundable EPT credit, and the Medicare Part B credit" in its review of the committee's earlier version of the plan | Description of an earlier design, with a 10.1% rate | The explainer's note on a year with a loss |

## Appendix C: Legislative Revenue Office documents

*UHPGB Supporting Documents and Presentations*, Legislative Revenue Office, 36 PDF pages.
Served with a last-modified date of November 6, 2026. Page numbers here are PDF pages.
**1,168,116 bytes.** SHA-256
`1c5d86290230ce8d6735035b9f18c7c6bfc48383ed96a1fd54426be909ddf661`.
[Appendix C PDF](https://www.oregon.gov/uhpgb/Documents/reports/2026-UHPGB-legislature-report/appendix/Legislative-Revenue-Office-appendix.pdf)

| Location | What it provides and spot check | Units and year | Use in this repo |
| --- | --- | --- | --- |
| PDF p. 26 | "Two non-refundable tax credits are available. The payroll tax credit is equal to 50% of the UHPT paid for the specific taxpayer. Taxpayers may also claim a credit for Medicare Part B premiums paid for the tax year" | Description of the version the office first modeled | The explainer's note on a year with a loss, and the calculator's note on wages above income |
| PDF pp. 32 and 36 | The scenarios behind report Tables R1 and R4, including the 9.89% first run of Model 1 | Billions of dollars projected for 2032 | Cross-check of comparison `LRO_2032` |

## Joint Task Force on Universal Health Care, Final Report

*Final Report and Recommendations*, September 2022, prepared by the Legislative Policy and
Research Office for the task force created by Senate Bill 770 (2019). This is the approved copy
from the task force's September 29, 2022 meeting materials. It predates the Board and is not
part of the October 2026 snapshot. Fetched November 23, 2026 (Pacific time).
**4,034,080 bytes.** SHA-256
`90beee9f8dd978ae092a5056d5dd88aed0e7f7598164e67a749a869fe3d4bc85`.
[Task Force final report PDF](https://olis.oregonlegislature.gov/liz/2021I1/Downloads/CommitteeMeetingDocument/257230)

| Location | What it provides and spot check | Units and year | Use in this repo |
| --- | --- | --- | --- |
| pp. 27–28, "Private Insurance" | Defines substitutive, supplementary and complementary coverage. Recommends prohibiting substitutive coverage and state-regulated supplementary plans "to the extent permitted by state and federal law," and allows complementary coverage. | Policy recommendation, 2022 | The explainer's "A plan you buy yourself" card |

## Figures quoted in the explainer's text

"Report" means the December 2026 final report above, "brief" its Appendix A, "memo" the
Expenditure and Revenue Technical Memo, and "Appendix B" and "Appendix C" the files above.
Case calculations and rounded comparisons are identified as such.

| Figure in the explainer | Document and location | Check |
| --- | --- | --- |
| 2023, Senate Bill 1089, nine volunteers | Report p. 4 | The background gives the bill and the Board's composition. |
| The Board's vote on the report | Report p. 5 | Quoted in the first table above. The explainer attributes the statement to the report. |
| 89, 53 and 21 pages | The report, the memo and the scenarios memo above | The downloaded PDF page counts, including their opening pages. |
| 2027 and 2029 legislative options and continued funding through 2029 | Report pp. 65–67 | Page 65 gives the priorities for work "during the 2027-2029 biennium, subject to legislative authorization and funding." Pages 66–67 describe one comprehensive bill or two stages, and referral to voters. |
| One to two years, about half, 82%, two to five years, six years at best, and 10 years or more | Report pp. 58–60 | The report gives 52.5% in the first population phase and 82% in the second. One to two years is a potential population-phase launch. Two to five years is a potential hybrid launch. Six and ten-plus years are the simultaneous-transition cases. |
| 2032 projection year and the assumption of a fully operating plan | Report pp. 14 and 22 | Page 14 explains the choice of year. Page 22 says the forecasts envision a plan "that is fully operational and serving all those living in Oregon." |
| Day 1, proof within 60 days, six continuous months, 90%–95% automatically renewed | Report pp. 6–8 | Page 6 supports initial coverage on attestation and the proof deadline. Page 8 gives the full benefit package "after six months of continuous residency" and the renewal estimate. |
| 43% to 55% from payroll, 40% to 52% from households, and about 4% from business taxes | Report Table R4, p. 34, and Table R3, p. 33 | Project arithmetic on Table R4: Model 1 is 43.3% payroll and 52.2% households; Models 2–5 are 55.1% to 55.3% and 40.3% to 40.5%; the corporate and lodging add-ons are 4.4% in every model. Table R3 prints 43% and 55%, and 52% and 40%. |
| $30.0 billion to $33.2 billion as the most likely range | Report p. 25 | "The Universal Health Plan Governance Board members ... support the revenue replacement target range as most likely to be between $30.0 billion and $33.2 billion." |
| 4.25 and 0.12 percentage-point add-ons, and existing rates of 6.6%, 7.6%, and 0.57% | Report p. 28 and Table R3, p. 33 | Page 28 gives the 2026 rates and describes the lodging add-on in one model. R3 lists the proposed corporate add-ons for the five models. See the Model 1 CAT difference below. |
| 8–0 January vote for the higher exemption and 200% or 138% of FPL | Report Table R2 and footnote 46, p. 31, and Table R3, p. 33 | Footnote 46 gives the January 15, 2026 vote for 200%. Table R3 assigns 200% to Models 1–3 and 138% to Models 4–5. |
| $520,000 payroll, $20,000 taxable, and $1,920 tax | Report p. 30 and memo pp. 33–34 | This project subtracts the $500,000 exemption from the example payroll and applies the 9.6% marginal rate to the remainder. In the other four models, payroll above $10 million is subject to the 14% tier. |
| 2022 tax basis; the first run of Model 1 at 12.0% and 9.89%; $34.74 to $34.85 billion for each model; about 30% more | Memo p. 32 (2022 modeling) and pp. 49–50, report Tables R1 and R4, Table E12 p. 26 | The memo says the first run of Model 1 used 9.89% and 12% and that the report's comparison uses 9.6% and 13.5%. The 30% is project arithmetic on the $30.0 billion and $39.0 billion replacement targets. |
| Final rates "would need to be recalculated"; "design scenarios rather than final tax schedules"; "planning ranges rather than precise forecasts"; "modeled for comparative purposes only and should not be considered final" | Brief pp. 6 and 8 | Quoted from the brief. |
| Lowest fifth supplies less than half a percent | Memo p. 46, text accompanying Figure TFR4Fi | The discussion uses 0.4% of revenue. The adjacent table gives the combined contribution rates by income fifth. |
| About 4% buy individual coverage, and the report's worked examples stop at $220,000 | Report pp. 40–45, Tables R11–R14 | The scenario introduction attributes individual coverage to about 4% of people living in Oregon. $220,000 is the highest listed AGI in the four report tables. |
| $8.5 million payroll and employer costs of $16,700, $7,200 and $18,000 | Report pp. 41–42, Table R12 | The scenario states the payroll. R12 shows $16,700 today and model payroll taxes of $7,200 at $85,000 AGI and $18,000 at $220,000 AGI, which are 9% of $80,000 and $200,000. See Known discrepancies for the report's text. |
| $400,000 top shown income in the cited four-person comparison and $9,445 for Model 2 at $220,000 | Memo p. 42, Figure TFR4Fc | $400,000 is the last row. At $220,000 AGI and $180,000 wages, the private status quo is $10,000 and Model 2 saves $555, implying $9,445. |
| About 10% effective payroll on the memo's basis and about $500–$1,000 lower in Models 2 and 4 | Memo Figures TFR4Fb–Fe, pp. 40–44, compared with the explainer's fixed household cases | In TFR4Fc at $220,000 the Model 2 comparison implies an effective rate of about 10.1% on wages from the gap between its full contribution and credited bill. The stated dollar range approximates some larger differences. See the case comparison below. |
| Wages shown under each example household | Memo Figure TFR4Fb, p. 40, and Figure TFR4Fc, p. 42; report Table R12, p. 42 | TFR4Fb gives $42,300 of wages at $45,000 AGI and $73,300 at $80,000. TFR4Fc gives $65,000 at $70,000, $99,000 at $110,000 and $180,000 at $220,000. The couple's $80,000 is implied by R12's $7,200 payroll tax at 9%. The private-employer rows name the $8.5 million payroll of R12's employer. |
| $620 and $940 a year today for a single public employee | Report Table R13, p. 44; memo Figure TFR4Fb, p. 40 | R13's status quo is $120 in premiums and $500 out of pocket, $620 at every income it shows. TFR4Fb's public/ESHI column is $940 at every AGI from $35,000 to $140,000. The two documents differ; the page names both and says so. The example-households table uses R13's $620, as the calculator does. |
| Richard Gibson's sentence on status-quo costs | Issue #7 on this project, November 30, 2026 | Quoted verbatim from the issue. It is a comment on this project, not a Board document, and he agreed to its attribution to him and not to the Board. |
| Without the worker credit, most public employees and most single workers with private coverage would pay more | Memo p. 31 | "Without an EPT credit, most of those covered by a public employer would pay more with UHP than they do in the status quo. Most single workers who are currently covered by a private employer would also pay more." |
| Wages: "could be moved towards increased wages," "not clear that there is a mechanism to force such a shift," "have forgone wage increases to keep good benefits," "continue these lower wages" | Memo pp. 28 and 30 | Quoted from the memo. The October draft report's sentences on wages are not in the final report. |
| High-income soft cap and the committee's reasons and options | Report p. 46 and Appendix B, PDF p. 75 | The report describes why the Board omitted a cap. Appendix B holds the committee's discussion. |
| A plan you buy yourself: the Board's "intended end state" | Brief p. 12; report p. 10; Task Force report pp. 27–28 | The brief says the intended end state "would prohibit state-regulated insurers from offering coverage duplicating universal health plan benefits, while permitting coverage for services outside the universal health plan benefit package," with the mechanisms still to be established. Report p. 10 says the plan "would not restrict the offering of supplemental health benefits by commercial health insurers in Oregon." |
| Employers that keep a plan still pay the payroll tax; everyone eligible is enrolled | Report p. 11; brief p. 15 | Page 11: "all eligible employees would be enrolled in the universal health plan. Employers offering their own health benefits would still contribute." The brief's table lists "treatment of employers that retain separate health coverage" as to be established. |
| Specialty care payment not chosen; behavioral health approach approved | Report p. 53; brief p. 3 | "The board did not address each of these specialties directly." The brief describes the approved behavioral health payment approach. |
| Whether providers must take the plan | Brief p. 3 | "The board did not discuss whether participation in a universal health plan should be required of otherwise qualified Oregon providers." |
| At least 15% to primary care, and about 70% of hospital payments phased in over three to five years | Report pp. 52–53 | Page 52 gives the hospital budget share and phase-in. Page 53 gives the spending target for primary care. |
| $5.7 billion to $8.7 billion of added care | Report Table E5, p. 18 | The low and high columns give those added costs for increased coverage, utilization, and adverse selection. |
| Reserves of three months of spending, about $21 billion | Report p. 46 and Appendix B, PDF pp. 6 and 95 | The report gives the three-month target without a dollar figure. Appendix B estimates $21.3 billion. |
| About two-thirds of covered workers in self-funded plans | Brief p. 11, footnote 17 | The brief gives approximately 67% of workers enrolled in employer-sponsored insurance, citing a national survey. |
| 122,000 uninsured in 2026 and 348,000 in 2032, nearly triple; about 340,000 more people covered | Report Tables E1 and E2, pp. 14–15, and pp. 17 and 22 | The uninsured rows give the counts on the status quo basis. Pages 17 and 22 say the plan would cover "about 340,000 more people." |
| Approved 2027 increases of 21.6% for individual plans and 15.5% for small groups | Report p. 62 | The page identifies the Department of Consumer and Business Services approval and gives the two averages. |
| 1 in 8, 1 in 7, and 1 in 5 in rural southwest Oregon | Report p. 62 | The ratios refer to medical bills depleting savings, cost-related delayed or forgone care statewide, and the same in rural southwest Oregon, respectively. |
| 85%–90% of simplification before federal integration | Report p. 58 | Staff's estimate assumes substantial consolidation of commercial employer coverage. |
| 4.6% administration before the Board's 3% assumption | Report Table E8, p. 22 | E8 prints both shares. Computing the prior share from the rounded low-estimate inputs gives a different displayed percentage, as noted below. |
| Roughly 8% lower, $3.5 billion Part B, $2.9 billion above with Part B, $0.6 billion below before Part B, and about $3 in federal funds per $1 in premium | Report p. 22, Table E9 p. 23, p. 24, and Table E11 p. 25 | Page 22 gives 8%. Table E9 gives the pre-Part-B difference. Page 24 gives the ratio and says the Legislature could leave the premiums out. Table E11 gives $81.2 billion with Part B; the $2.9 billion is that less Table E9's $78.3 billion. |
| A year with a loss: the credit is "credited against" the contribution and "non-refundable" | Report p. 29; Appendix C, PDF p. 26; Appendix B, PDF pp. 190 and 232 | The report says a portion of the EPT is "credited against their HHCC liability." The Legislative Revenue Office's description of two "non-refundable tax credits" is of the earlier version it first modeled. No document reviewed addresses carrying a loss to another year. |

## Our calculations, not published figures

- The index `15,960 / 13,590` scales the memo's fixed bracket thresholds from 2022 to
  2026 using the change in the one-person poverty level. The 2026 amount is in report Table R2.
  The repository inferred the choice of index by matching the 2026 worked examples. The memo (p. 38) inflates 2022 tax-return dollars to 2026 by 17.4%, the same ratio, in its household comparisons; it does not say the brackets use it. The
  repository uses the report's 2026 poverty-level thresholds directly.
- The [proposal spec](src/model/proposal.spec.ts) works out the upper brackets for Model 5 by
  hand at $300,000 for one person and $600,000 for two, plus Model 4 at $600,000 for two.
  The synthetic proposal in that spec is also project-authored.
- The proposal names and blurbs are project wording. The Board identifies its models by
  number. The example fixtures' wages are inferred from the employer payment and displayed
  tax rate where applicable. The household comparisons select their own cases, use the
  marketplace cost the memo gives at $400,000 of income for the cases beyond that
  income, and calculate
  model payments using the same schedules as the engine. The 9% rate for private employers
  in those comparisons comes from the Board's worked example. The engine can separately
  calculate the effective rate from annual payroll.
- The calculator's starting values. The household calculator opens with the Board's
  Table R12 couple: $85,000 of income, a private employer with an $8.5 million payroll,
  and $4,700 a year today. The employer calculator's $1.1 million payroll and $110,000 of
  benefit spending are this project's example, not Board figures, and the calculator says so.
- What each example household pays today ([uhp-households.ts](src/model/uhp-households.ts),
  issue 49). The table takes it from the calculator's starting "what you pay now", below, for
  the same coverage, size, employer and income, so the two cannot differ: $2,350 for the
  single worker with a private employer (Figure AS5), $620 for the single public employee
  (Table R13), $6,900, $4,700 and $9,600 for the Board's own three households (Tables R11,
  R12 and R14), $10,600 for the private-employer families (Figure AS15), $3,800 for the
  public-employer family (Figure AS16's $1,800 premium share plus $500 a person; our sum, in
  no Board document) and $23,400 for the families buying their own plan (Figure AS14, which
  stops at $375,000 and prints one cost today at every income). The wages in each row are
  still the technical memo's.
- The starting "what you pay now" ([status-quo.ts](src/model/status-quo.ts), issue 48). It
  follows how the household is covered, its size, who pays its wages and, for a household
  that buys its own plan, its income. It is an example the reader replaces; it does not
  enter the contribution. The memo prints premiums and out-of-pocket costs separately. Each
  amount is one of its premium figures plus an out-of-pocket figure, and the sums are ours
  (the report prints four of them: $4,700, $620, $9,600 and the one-person own-plan amounts
  in Table R11):
  - **Through a job, private employer:** $2,350 for one (1,450 + 900), $4,700 for two
    (2,900 + 1,800) and $10,600 for four (7,000 + 3,600). The same at every income.
  - **Through a job, public employer:** $620 for one (120 + 500), $2,200 for two
    (1,200 + 1,000) and $3,800 for four (1,800 + 2,000). The memo's printed parts come to
    $3,000 and $5,400 for two and four, at $900 a person; its author says he intended $500
    a person. The
    $2,200 and $3,800 appear in no Board document.
  - **Three people through a job:** halfway between two and four, as the memo's author
    suggested: $7,650 private, $3,000 public. **Five to eight** (issue 77): the four-person
    premium share, with out-of-pocket costs scaled to the number of people as the memo's author
    suggested on [issue 71](https://github.com/Malcom-IO/oregon-uhp-explainer/issues/71), at
    the per-person rates used for the sizes the memo prints: $11,500, $12,400,
    $13,300 and $14,200 private (7,000 + 900 a person); $4,300, $4,800, $5,300 and $5,800
    public (1,800 + 500 a person). Our sums, in no Board document.
  - **Buying your own plan, one, two or four people:** $0 at the incomes where the memo
    prints a $0 premium, and otherwise the printed premium plus $900 a person. Between
    printed incomes the amount follows a straight line, including from the last $0 row to
    the first row with a premium. Above the last subsidized row it is the premium with no
    subsidy plus $900 a person: $6,900 from $64,000 for one, $15,600 above $84,600 for two,
    $23,400 above $128,600 for four. Below the first printed income it is $0.
  - **Buying your own plan, three people:** the memo has no such household. The amount is
    halfway between the two-person and four-person amounts at the same percent of the 2025
    poverty level, so the subsidy cutoff falls at $106,600, four times $26,650. Above it,
    $19,500. This is our estimate.
  - **Buying your own plan, five to eight people** (issue 77): the four-person premium at the
    same income, with out-of-pocket costs scaled to the number of people as the memo's author
    suggested on issue 71: $900 a person, as for the sizes the memo prints. Where the memo
    prints $0 for four, $0 (our choice); the subsidy cutoff stays at four people's $128,600.
    Above it, $24,300 for five up to $27,000 for eight. Our sums.
  - **Medicare:** $4,800 for one person and $9,600 for two or more. The $9,600 assumes two
    people on Medicare, whatever the household's size.
  - **Oregon Health Plan and no insurance:** $0.
- The statewide bridge, provider-rate adjustment, per-person figures, private spending
  comparisons, and the two sensitivities without a provider-rate change are project
  calculations from the report's inputs. The report's published scenarios supply the
  baseline totals for those comparisons.
- The calculator accepts wages above income, which a year with a loss elsewhere produces. It
  figures the contribution on income and the worker credit on wages, and stops at $0. That
  follows the documents' description of a credit against the contribution; the Board's examples
  include no such household.

## IRS state data

IRS Statistics of Income, Historic Table 2, tax year 2022, all states (`22in55cmcsv.csv`),
Oregon rows. **749,827 bytes.** SHA-256
`f72f83339c36af889cf0ba98acdfab8e3d18051f88cb181f46db2ddc4ae498bb`, fetched November 22, 2026.
[22in55cmcsv.csv](https://www.irs.gov/pub/irs-soi/22in55cmcsv.csv)

| Location | What it provides and spot check | Units and year | Use in this repo |
| --- | --- | --- | --- |
| Oregon, AGI_STUB 1–10: N1, MARS1, MARS2, MARS4, N2, A00100, A02500, A00200, A01000 | Returns, single, joint and head-of-household returns, people, AGI, taxable Social Security, wages and net capital gain by income bracket. 2,030,990 returns in all. | Counts, and thousands of dollars, tax year 2022 | Comparison `IRS_2022_OR` in `src/compare/population.ts` |

The spread of each bracket's returns across it, and the split of each filing status into
household sizes, are our method, not IRS figures.

## What changed from the October 2026 drafts

Compared document by document on December 1, 2026: the October 13 draft report against the
final report, and Appendix FR against the technical memo.

**Unchanged, and still used as before**

- Every rate, threshold and tier the calculator computes from: the payroll tax (9.6% above
  $500,000, 14% above $10 million in Models 2–5), the household rates and brackets, the worker
  credit, and the 2026 poverty-level exemptions.
- Every statewide cost figure (the draft's Tables E2 to E11). The draft's Table E11 is now
  Table E12; the new Table E11 shows the Part B premiums added to each estimate.
- The distribution figures for each model: returns owing nothing, the middle fifth's rate, the
  top 1%'s share and the combined rates by fifth.
- The worked examples for the self-employed person, the private-employer couple and the public
  employee, cell for cell, including the employer rows.
- The memo's Figures TFR4Fb and TFR4Fc, the source of the example households' wages and, until
  issue 49, of their costs today (Appendix FR's AFR4Fb and AFR4Fc).

**Changed**

- **Table numbers and pages.** The worked examples were Tables S1 to S4 and are now R11 to
  R14. The distribution tables moved from R5–R8 to R7–R10. Appendix FR's figures are the
  memo's, renamed from AFR to TFR, two pages later.
- **The Medicare example (S4, now R14).** Three of its five incomes changed: $40,000,
  $110,000 and $157,500 replace $45,000, $112,500 and $162,000. The $75,000 and $215,000
  rows are unchanged. The calculator reproduces the new rows without any change of rule.
- **Model 1's 2032 projection.** The October 22 brief showed the Legislative Revenue Office's
  first run of Model 1, at 9.89% and 12.0%: $15.5 billion of payroll tax, $15.3 billion of
  household contribution, $32.35 billion in all. The final report's Table R4 shows Model 1 at
  the rates the calculator uses, 9.6% and 13.5%: $15.1 billion, $18.2 billion and $34.85
  billion. The first run is still shown in Table R1, whose own figures changed too: the draft's
  Table R1 printed $13.144 billion of household contribution, with a note that it would be
  about $14.1 billion without a full Medicare Part B credit; the final prints $15.3 billion and
  a total of $32.4 billion.
- **Shares of revenue.** With that change the payroll tax is 43% to 55% of each model's
  revenue and the household contribution 40% to 52% (the draft's Table R4: 51.5% to 55%, and
  40% to 43%). Table R1's shares for the first run changed as well.
- **The "maximum HHCC rate" for Model 1** is 13.5% in Table R3, where the draft's Table R4
  printed 12.0%. Models 4 and 5 still show 11.7% and 10.4%.
- **Model 4's distribution table in the memo** is corrected. Appendix FR's page for Model 4
  repeated Model 3's values; the memo's page 36 now agrees with the report.
- **Coverage text.** The draft's "348,000" more people covered is "about 340,000" in the final
  report's text; Table E2's 348,000 uninsured is unchanged.
- **Sentences this project quoted that are not in the final report:** that replacing premiums
  "will likely keep wages at a lower level"; that "all figures need outside vetting"; "Every
  path forward carries risk, including making no changes at all"; "If those renegotiations do
  not occur, these savings cannot be realized"; that the Part B topic "requires further
  evaluation"; and the draft's wording on the soft cap, on specialty payment and on a reserve
  of about $21 billion. The explainer now quotes the final report, the brief or the memo on
  each point, as listed under "Figures quoted in the explainer's text".
- **Public employers.** The final report adds that taxing public employers at the top rate
  from the first dollar is one option that needs more analysis. Its example still models it.
- **A plan bought from an insurer.** The October brief said the future role of that coverage
  "was not discussed by the Board." The final brief gives the Board's "intended end state".
- **The Board's vote.** The draft was marked as pending approval. The final report states the
  vote on its page 5.

**What the calculator changed as a result**

No rate, threshold or rule. Identical entries give identical results in versions 0.3.0 and
1.0.0. The Board's example tables in the calculator's tests and on the page follow the final
report, the comparison page shows Model 1's projection from Table R4, and every citation
names the final documents.

## Known discrepancies

- **Table R11, report p. 41.** For $90,000 of income under Model 5, the report prints $3,699.
  The engine gives $3,669 when rounded, and the scenarios memo's Figure AS4 prints $3,669 for
  the same household. The fixture retains the report's printed value and the spec checks the
  computed result separately. The October draft printed the same figure.
- **Table R14, report p. 45.** For $110,000 of income under Model 4, the report prints $6,402.
  The engine gives $6,407 when rounded, and the scenarios memo's Figure AS9 prints $6,407 for
  the same case (two people, no employer payroll tax). The fixture retains the report's
  printed value and the spec checks the computed result separately. This row is new in the
  final report.
- **Table R12's $0 today at $40,000, report p. 41.** The table prints $0 as what the couple
  with a private employer pays today at $40,000 of income, and $4,700 in its other rows. The
  scenarios memo's author says the Bridge Plan coverage behind the $0 rows is not open to a
  household covered through an employer (issue 48); $40,000 for two is above the 138% of the
  poverty level where he says regular Medicaid can still apply. The calculator's starting
  amount for coverage through a job is therefore the same at every income: $4,700 for this
  couple at $40,000. The fixture for Table R12 keeps the report's printed $0.
- **The scenarios memo's status-quo figures.** The unsubsidized premium for two adults is
  $13,802 in Figure AS8 and $13,800 in Figure AS9; for four people, $19,871 in Figure AS13
  and $19,800 in Figure AS14. The calculator uses AS9 and AS14. The memo's author suspects
  the $6,000 for one person (Figure AS4) is wrong and cannot recheck it, because KFF's
  calculator now shows 2027; the calculator uses it as printed, and it is the figure behind
  report Table R11's $6,900. The technical memo's Figures TFR4Fb and TFR4Fc give other
  amounts for the same households ($750 a person out of pocket; $2,150 and $940 for one
  person with a private and a public employer; $10,000 and $4,000 for a family of four; $22,871
  for a family of four buying its own plan with no subsidy). The example-households table
  used the technical memo's until issue 49 and now shows the calculator's examples.
- **Table R12's payroll rate and wages, report pp. 41–42.** The text above the table says
  "Employer Payroll Tax is 9.6%" (the October draft said 9.0%), and the table's source note
  says "Wage Income = AGI". The table's employer payments are $3,600, $7,200, $9,000, $13,500
  and $18,000 at incomes of $40,000, $85,000, $110,000, $170,000 and $220,000. Those are 9% of
  $40,000, $80,000, $100,000, $150,000 and $200,000: 9%, not 9.6%, and on wages below AGI in
  four of the five rows. An $8.5 million payroll taxed at 9.6% above $500,000 works out to
  9.04% of payroll, and the scenarios memo states "the effective EPT rate is 9.0%" for that
  employer. The household figures in the table are reproduced within $4 by 9% of those wages
  and by neither the 9.6% nor wages equal to AGI. The fixtures keep the published household
  and employer figures. The 9% and the wages are the scenarios memo's: its Figure AS10 prints
  these wages beside these incomes, at 9.0%.
- **Table R13's wages, report pp. 43–44.** The source note also says "Wage Income = AGI". The
  employer payments at $51,000, $66,000, $85,000 and $110,000 of income are the stated rates
  on $50,000, $64,000, $80,000 and $100,000. The fixtures use those implied wages.
- **Model 3 rate.** Report Table R3 (p. 33) and the brief (p. 8) give 7.69%. The memo's
  schedule (p. 35) prints 7.7%. The engine uses 7.69%, which reproduces the scenario payments.
- **Maximum household rates.** Report Table R3 and the brief list 11.7% and 10.4% for Models 4
  and 5. The engine uses the memo's marginal rates of 14.3% and 12.0% (pp. 36 and 37). The
  values listed as maxima for Models 4 and 5 equal their average net rates for the top 1% in
  report Table R9. For Model 1 the final report lists 13.5%, the rate the engine uses; the
  draft listed 12.0%, the rate of the Legislative Revenue Office's first run.
- **Other labels in the report.** The scenario introduction on p. 41 says AGI in these tables "is based on wage income only
  for illustrative purposes"; see the two notes on wages above.
- **Board cost comparison.** The report calls its $66.2 billion estimate roughly 8%
  below the current system (p. 22). Table E9's $6.6 billion difference divided by its
  $72.8 billion baseline is 9.07%, which the explainer rounds to 9%.
- **Part B comparison.** Table E11 adds $3.5 billion of Part B premiums to the
  best plan estimate, giving $81.2 billion, $2.9 billion above the $78.3 billion
  current-system figure. The explainer's private-spending comparison shows the
  premiums on both sides and gives a difference of $0.6 billion below, also the gap
  between the totals before the Part B addition in Table E9. The accounting
  question about continuing public funding remains open.
- **Coverage totals and tax add-ons.** Table E2 gives 348,000 people without insurance in
  2032 under the current system. Pages 17 and 22 say the plan would cover about 340,000 more
  people; the explainer uses each figure for what its source says it counts. Table R3
  gives a 0.12-point CAT add-on for all five models, while Table R1 gives 0.11%
  in the first run of Model 1.
- **The first run's total.** Table R1 prints $32.4 billion for the first run of Model 1; the
  October 22 brief printed $32.35 billion for the same run.
- **Household examples and timing.** One explainer note gives the $4 fixture
  tolerance without naming the two exceptions, which the page records elsewhere.
  The $500–$1,000 difference from the memo's tables approximates some larger gaps. For
  example, both Model 2 and Model 4 show no difference for the $45,000 single worker and
  $70,000 family, and Model 4 is about $119 lower in the memo at $110,000.
  The phased rollout timeline gives the hybrid launch estimate for coverage of
  82%, which the report describes separately from its sequential population path.
- **The memo's own estimate of the need.** The memo's Part 1 estimates $28 to $31 billion to
  fund the plan's ongoing costs (cited on its p. 49), beside the report's $30.0 to $39.0
  billion. The explainer uses the report's figures.

## Open questions

- The public-employer rule is the memo's stated intent (p. 28). The report (pp. 31 and 43)
  calls it one option that "requires significantly more evaluation and discussion" and
  models it in Table R13. The memo also describes applying
  the payroll tiers to each pay period. The code estimates tax from a year's payroll
  using the annual thresholds discussed in the report.
- A Board-specified factor for the fixed bracket thresholds was not verified. The
  memo's figures the code uses for current spending and wages give their
  displayed units; the memo's page 38 says the dollar values in that part are for 2026.
- The report does not establish whether continuing public funding is net of Medicare
  Part B premiums paid by Oregonians. The statewide comparison presents Part B
  separately to avoid assuming a treatment the report does not specify.

- The explainer quotes 4.6% from Table E8. Dividing the published low-estimate
  plan administration amount by plan spending before provider savings gives
  `$3.6 billion / $77.4 billion = 4.651%`, or 4.7% to one decimal. The unrounded
  inputs used for the report's 4.6% were not verified.
- The explainer says providers would effectively be paid about 10% more without
  the rate reset. The best-estimate provider base before savings is
  `$85.5 billion - $5.1 billion = $80.4 billion`. After $7.8 billion of provider
  savings it is $72.6 billion. Applying the $7.8 billion increase to that base
  gives `7.8 / 72.6 = 10.7%` (11% to the nearest whole percent). The separate
  reduction from the higher base is `7.8 / 80.4 = 9.7%`.
- **The payroll exemption in 2026 dollars.** The calculator exempts the first $500,000 of
  payroll, the figure in the report and the memo. The scenarios memo (p. 6, footnote 3) says
  that is a 2022 value meant to be inflation adjusted, "so for 2026 it is about $580,000."
  The report's 2026 examples state the $500,000, and its Table R12 payments are 9% of wages,
  which either figure rounds to for an $8.5 million payroll (9.04% at $500,000, 8.95% at
  $580,000). The calculator keeps $500,000; a small employer's tax, and its workers' credit,
  would be lower with the higher exemption.
- The memo's Figure TFR4Fl (p. 49) gives $15.0 billion for the payroll tax at 9.6% above
  $500,000 in 2032; report Table R4 prints $15.1 billion for Model 1. The comparison page uses
  Table R4.
- The report (pp. 31 and 43) calls the public-employer rule "one option" that needs
  "substantial additional analysis". The October draft modeled it without that caveat. The
  calculator still applies it, as the report's Table R13 does.
- No document reviewed says how a loss in one year is treated in another, or settles the
  treatment of a household whose wages exceed its adjusted gross income.
- The report's statement of the Board's vote is quoted as the report gives it. The minutes of
  the October 15 and October 29 meetings were not used as a source here.

## The October 2026 drafts (versions 0.1.0 to 0.3.0)

Versions 0.1.0 to 0.3.0 of this project were built on these documents. They are listed so
that an earlier version can still be checked against what it cited; version 1.0.0 does not
use them. Each release's own SOURCES.md, at its tag, gives the page and table of every
figure that version used. Fetched November 19 to 23, 2026 (Pacific time).

The November 19 Board meeting presentation was replaced at the same address after it was
first recorded (673,166 bytes, SHA-256 beginning `d10e7bc4`, on November 22). The row below
is the file served on December 1, 2026. No version of this project took a figure from it.

| Document and version | Bytes | SHA-256 |
| --- | ---: | --- |
| [Legislative report draft PDF](https://www.oregon.gov/uhpgb/Documents/board-meetings/2026/20261015/20261015-legislative-report-draft.pdf) | 2,885,869 | `76d4d5451bd25aecd8805316fd3b469ae40930cad25152191afebf87221c7f68` |
| [Expenditure and Revenue Appendix PDF](https://www.oregon.gov/uhpgb/Documents/board-meetings/2026/20261015/expenditure-revenue-appendix-10142026.pdf) | 2,435,582 | `d72a3d2801476238d5d6d016543fc31cb71a7c4166ce1aec6edb7bca65eba4f4` |
| [October 15 Legislative Brief PDF](https://www.oregon.gov/uhpgb/Documents/board-meetings/2026/20261015/legislative-brief-10142026.pdf) | 686,974 | `05afbf38af8f23f7d485469ebd1de5cfb587640bfbdb11c29fb1b28c982ad34d` |
| [ECOnorthwest report PDF](https://www.oregon.gov/uhpgb/Documents/board-meetings/2026/20260618/20260605-ECOnorthwest-FR-Full-Report.pdf) | 2,997,591 | `2f587ce206a74452974c18b349611372cbe1a132bda8886ecb6bf2f9188d8277` |
| [October 22 Legislative Brief PDF](https://www.oregon.gov/uhpgb/Documents/board-meetings/2026/20261029/20261022-legislative-brief.pdf) | 986,291 | `4899e3adf89da1e8c9533452bef6e2a0f2ac90bf6d7521c82aac78b0c23d553d` |
| [July 23 Transition Committee meeting summary](https://www.oregon.gov/uhpgb/Documents/commitee-meetings/transition/2026/20260723/20260723-transition-meeting-summary.pdf) | 271,669 | `95a2fb8270392f2803a80c3b9abe8e4345d30d80f7d47478812bf828c141ea16` |
| [October 15 Board meeting presentation](https://www.oregon.gov/uhpgb/Documents/board-meetings/2026/20261015/20261015-UHPGB-board-meeting-presentation.pdf) | 473,474 | `1aee54cb31e541b48afe682b40e877632f4d07bf1c85a15a76c28419fe1012c8` |
| [Executive Summary draft, posted October 15](https://www.oregon.gov/uhpgb/Documents/board-meetings/2026/20261015/20261015-executive-summary.pdf) | 369,250 | `78398548935e5e06af44a4c1279a433ec6f80c026ae1dd9c9f7e2cdc02e27dcb` |
| [Appendix Scenarios, October 12 draft, posted October 15](https://www.oregon.gov/uhpgb/Documents/board-meetings/2026/20261015/appendix-scenarios-10142026.pdf) | 1,838,384 | `4f33a8f4e7bedd805acf4b1e1d95eb1fd88774a536e073f098fb927be7951979` |
| [Executive Summary, October 22 revision, posted for October 29](https://www.oregon.gov/uhpgb/Documents/board-meetings/2026/20261029/20261022-exec-summ.pdf) | 267,801 | `49eb85bc9f05516cca0787773539bf492232e4cd904b5d612a98320bb2d16080` |
| [November 19 Board meeting presentation](https://www.oregon.gov/uhpgb/Documents/board-meetings/2026/20261119/20261119-UHPGB-board-meeting-presentation.pdf) | 686,426 | `150194f640b82fdeae13cf583562969e069f6aa2d66d75d67dbe733bcfe20af2` |
