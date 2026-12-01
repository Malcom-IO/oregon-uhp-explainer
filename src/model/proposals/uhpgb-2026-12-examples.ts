/**
 * The Board's own worked examples, from its December 2026 final report: what a
 * household pays today and would pay under each of the five models. The engine
 * is tested against these (see ../uhp-model.spec.ts), each cell within $4.
 *
 * The October 2026 draft numbered these tables S1 to S4. The final report
 * numbers them R11 to R14. Tables R11 to R13 print the same household figures
 * as the draft's S1 to S3. Table R14, the Medicare example, has new incomes in
 * three of its five rows.
 */
export interface ScenarioRow {
  income: number;
  /** Wages the board's employer-tax figures imply, where an employer pays. */
  wages?: number;
  /** What the household pays today, per the board. */
  now: number;
  /** What the household would pay under Models 1 to 5. */
  models: readonly [number, number, number, number, number];
}

export interface Scenario {
  id: string;
  tab: string;
  who: string;
  today: string;
  rows: readonly ScenarioRow[];
}

/** Report Tables R11 to R14 (pages 41-45), household-pays rows, verbatim. */
export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'self',
    tab: 'Self-employed',
    who: 'One 45-year-old, self-employed or at a small firm, buying their own insurance.',
    today:
      "Today: a silver marketplace plan at a 45-year-old's price, after subsidies, plus out-of-pocket costs. Older buyers pay more than this today. If you are uninsured, your cost today is whatever you pay for care.",
    rows: [
      { income: 20_000, now: 0, models: [0, 0, 0, 0, 0] },
      { income: 45_000, now: 5_211, models: [1_766, 1_576, 1_006, 1_474, 823] },
      { income: 90_000, now: 6_900, models: [7_841, 6_999, 4_466, 6_462, 3_699] },
      { income: 180_000, now: 6_900, models: [19_991, 17_844, 11_387, 18_701, 11_220] },
    ],
  },
  {
    id: 'private',
    tab: 'Private employer',
    who: 'A household of two, insured through a private employer with an $8.5 million payroll.',
    today:
      'Today: $2,900 in premiums and $1,800 out of pocket. The employer pays another $16,700.',
    rows: [
      { income: 40_000, wages: 40_000, now: 0, models: [0, 0, 0, 0, 203] },
      { income: 85_000, wages: 80_000, now: 4_700, models: [2_032, 1_427, 3_208, 557, 2_263] },
      { income: 110_000, wages: 100_000, now: 4_700, models: [4_507, 3_540, 5_131, 1_907, 3_458] },
      { income: 170_000, wages: 150_000, now: 4_700, models: [10_357, 8_520, 9_745, 6_634, 7_492] },
      { income: 220_000, wages: 200_000, now: 4_700, models: [14_857, 12_295, 13_590, 10_384, 10_992] },
    ],
  },
  {
    id: 'public',
    tab: 'Public employer',
    who: 'One person working for a public employer.',
    today: 'Today: $120 in premiums and $500 out of pocket. The employer pays another $12,000.',
    rows: [
      { income: 40_000, wages: 40_000, now: 620, models: [0, 0, 621, 0, 581] },
      { income: 51_000, wages: 50_000, now: 620, models: [176, 0, 1_467, 0, 1_110] },
      { income: 66_000, wages: 64_000, now: 620, models: [1_529, 0, 2_621, 0, 1_989] },
      { income: 85_000, wages: 80_000, now: 620, models: [3_326, 796, 4_082, 262, 3_319] },
      { income: 110_000, wages: 100_000, now: 620, models: [5_741, 2_409, 6_004, 1_862, 5_069] },
    ],
  },
  {
    id: 'medicare',
    tab: 'On Medicare',
    who: 'A household of two on Medicare, living on Social Security and other non-wage income.',
    today: 'Today: $4,800 in Medicare Part B premiums and $4,800 out of pocket.',
    rows: [
      { income: 40_000, now: 9_600, models: [0, 0, 0, 304, 203] },
      { income: 75_000, now: 9_600, models: [4_282, 3_822, 2_439, 3_257, 1_785] },
      { income: 110_000, now: 9_600, models: [9_007, 8_040, 5_131, 6_402, 3_458] },
      { income: 157_500, now: 9_600, models: [15_420, 13_764, 8_784, 11_884, 6_617] },
      { income: 215_000, now: 9_600, models: [23_182, 20_692, 13_205, 18_784, 10_642] },
    ],
  },
];

/**
 * How each worked example is set up: the household size, the employer payroll tax
 * rate on its wages by model (index 0 is Model 1), and where the table is. The
 * engine's specs and the numbers page (docs/numbers.md) both read this, so they
 * check the same thing.
 */
export const EXAMPLE_SETUP: Readonly<Record<string, {
  size: number;
  rate: (modelIndex: number) => number;
  table: string;
  assumption: string;
}>> = {
  self: {
    size: 1,
    rate: () => 0,
    table: 'Table R11, report page 41',
    assumption: 'No employer pays payroll tax on this income, so there is no worker credit.',
  },
  private: {
    size: 2,
    rate: () => 0.09,
    table: 'Table R12, report page 42',
    assumption:
      'The employer pays 9% of wages, the effective rate the Board\'s scenarios memo gives for an $8.5 million payroll (its Figure AS10), on the wages that figure prints. The report\'s text gives 9.6%, the rate on payroll above $500,000, and its source note says wage income equals adjusted gross income; the table\'s payments are 9% of wages below income.',
  },
  public: {
    size: 1,
    rate: (i) => (i === 0 ? 0.096 : 0.14),
    table: 'Table R13, report pages 43–44',
    assumption:
      'A public employer pays the top payroll rate from the first dollar: 9.6% under Model 1 and 14% under the others.',
  },
  medicare: {
    size: 2,
    rate: () => 0,
    table: 'Table R14, report page 45',
    assumption: 'The income is not wages, so there is no worker credit. Income is adjusted gross income without the federally taxed part of Social Security.',
  },
};

/**
 * Cells that do not fit the report's own schedule. Table R11, $90,000, Model 5
 * prints 3,699 where the schedule gives 3,669: a likely one-digit misprint, since
 * the same model at $85,000 and $110,000 in Table R13 fits to the dollar, and
 * the Board's Scenarios for UHPGB Revenue Models memo, Figure AS4, prints 3,669
 * for the same case. The final report prints the same figure as the October
 * draft.
 *
 * Table R14, $110,000, Model 4 prints 6,402 where the schedule gives 6,407. The
 * Board's Scenarios for UHPGB Revenue Models memo, Figure AS9, prints 6,407 for
 * the same case (two people, $110,000, no employer payroll tax), so the report's
 * figure is a likely one-digit misprint too. That row is new in the final report.
 */
export const KNOWN_MISPRINTS: ReadonlySet<string> = new Set(['self:90000:5', 'medicare:110000:4']);

/** What the Board's own schedule gives for each misprinted cell, to the dollar. */
export const MISPRINT_SCHEDULE_FIGURES: Readonly<Record<string, number>> = Object.freeze({
  'self:90000:5': 3_669,
  'medicare:110000:4': 6_407,
});

/**
 * A second, independent set of worked examples: three tables from the Board's
 * Scenarios for UHPGB Revenue Models memo (C. Swanson, 2026), which works
 * households of the same kinds as the report's examples. Three of these rows
 * are also in the report's Tables R11 and R14; the rest check the schedules at
 * other incomes and for a household of four. The check is independent of the
 * report's typesetting, not of the Board's model. Net household contribution under Models 1 to 5, verbatim.
 */
export interface MemoExample {
  figure: string;
  who: string;
  size: number;
  /** Employer payroll tax rate on the wages, the same in every model here. */
  rate: number;
  rows: readonly { income: number; wages: number; models: readonly [number, number, number, number, number] }[];
}

export const MEMO_EXAMPLES: readonly MemoExample[] = [
  {
    figure: 'Figure AS4, memo page 7',
    who: 'One person with no income from an employer that pays the payroll tax.',
    size: 1,
    rate: 0,
    rows: [
      { income: 64_000, wages: 0, models: [4_331, 3_866, 2_467, 3_342, 1_849] },
      { income: 70_000, wages: 0, models: [5_141, 4_589, 2_928, 4_062, 2_269] },
      { income: 80_000, wages: 0, models: [6_491, 5_794, 3_697, 5_262, 2_969] },
      { income: 90_000, wages: 0, models: [7_841, 6_999, 4_466, 6_462, 3_669] },
      { income: 100_000, wages: 0, models: [9_191, 8_204, 5_235, 7_662, 4_369] },
      { income: 120_000, wages: 0, models: [11_891, 10_614, 6_773, 10_121, 5_820] },
      { income: 140_000, wages: 0, models: [14_591, 13_024, 8_311, 12_981, 7_620] },
      { income: 160_000, wages: 0, models: [17_291, 15_434, 9_849, 15_841, 9_420] },
      { income: 180_000, wages: 0, models: [19_991, 17_844, 11_387, 18_701, 11_220] },
      { income: 200_000, wages: 0, models: [22_691, 20_254, 12_925, 21_561, 13_020] },
    ],
  },
  {
    figure: 'Figure AS9, memo page 12',
    who: 'Two adults with no income from an employer that pays the payroll tax.',
    size: 2,
    rate: 0,
    rows: [
      { income: 85_000, wages: 0, models: [5_632, 5_027, 3_208, 4_157, 2_263] },
      { income: 90_000, wages: 0, models: [6_307, 5_630, 3_593, 4_607, 2_502] },
      { income: 100_000, wages: 0, models: [7_657, 6_835, 4_362, 5_507, 2_980] },
      { income: 110_000, wages: 0, models: [9_007, 8_040, 5_131, 6_407, 3_458] },
      { income: 130_000, wages: 0, models: [11_707, 10_450, 6_669, 8_584, 4_692] },
      { income: 150_000, wages: 0, models: [14_407, 12_860, 8_207, 10_984, 6_092] },
      { income: 175_000, wages: 0, models: [17_782, 15_872, 10_129, 13_984, 7_842] },
      { income: 200_000, wages: 0, models: [21_157, 18_885, 12_052, 16_984, 9_592] },
      { income: 225_000, wages: 0, models: [24_532, 21_897, 13_974, 19_984, 11_342] },
      { income: 250_000, wages: 0, models: [27_907, 24_910, 15_897, 23_332, 13_395] },
      { income: 275_000, wages: 0, models: [31_282, 27_922, 17_819, 26_907, 15_645] },
    ],
  },
  {
    figure: 'Figure AS15, memo page 18',
    who: 'Two adults and two children, with wages from a private employer with an $8.5 million payroll (9.0%).',
    size: 4,
    rate: 0.09,
    rows: [
      { income: 60_000, wages: 60_000, models: [0, 0, 0, 0, 289] },
      { income: 77_000, wages: 75_000, models: [0, 0, 846, 0, 935] },
      { income: 155_000, wages: 150_000, models: [5_265, 3_975, 6_844, 3_001, 5_497] },
      { income: 180_000, wages: 175_000, models: [7_515, 5_862, 8_767, 4_876, 7_247] },
      { income: 210_000, wages: 200_000, models: [10_440, 8_352, 11_074, 7_351, 9_347] },
      { income: 235_000, wages: 225_000, models: [12_690, 10_240, 12_996, 9_228, 11_100] },
      { income: 250_000, wages: 240_000, models: [14_040, 11_372, 14_150, 10_698, 12_450] },
    ],
  },
];
