import { statusQuo } from './status-quo';
import type { StatusQuoCoverage } from './status-quo';
import { EmployerKind, MODELS, contribution, employerRate } from './uhp-model';

/**
 * A fixed set of example households, run through the same schedules as the
 * calculator so they can be read side by side (and printed, where a calculator
 * cannot work).
 *
 * The households are our choice. What each pays today is the example the
 * calculator starts with for the same household (`statusQuo`, issue 49), so
 * the table and the calculator cannot disagree: the board's own examples
 * (final report Tables R11 to R14) and the status-quo figures in *Scenarios
 * for UHPGB Revenue Models*. One amount appears in no Board document: the
 * public-employer family's, which is the memo's premium share plus the $500 a
 * person out of pocket its author says he intended. How much of each income
 * is wages comes from the Expenditure and Revenue Technical Memo, Figures
 * TFR4Fb (household of one) and TFR4Fc (household of four), and from Table R12.
 * Until issue 49 the costs today came from those two figures as well.
 */
export interface HouseholdExample {
  who: string;
  detail: string;
  size: number;
  /** Adjusted gross income. */
  income: number;
  /** The part of income that is wages, which is what earns the worker credit. */
  wages: number;
  employer: EmployerKind;
  /** How the household is covered today. */
  coverage: StatusQuoCoverage;
  /** What the household pays for health care today, per year: the calculator's example for it. */
  now: number;
  /**
   * Where that amount is printed: a report table or a scenarios memo figure.
   * `AS16-adjusted` is Figure AS16's premium share plus $500 a person out of pocket, this project's sum.
   */
  source: 'R11' | 'R12' | 'R13' | 'R14' | 'AS5' | 'AS14' | 'AS15' | 'AS16-adjusted';
}

/** Where each example household's cost today is printed, as the table says it under the amount. */
export const TODAY_SOURCE: Readonly<Record<HouseholdExample['source'], string>> = {
  R11: 'Table R11',
  R12: 'Table R12',
  R13: 'Table R13',
  R14: 'Table R14',
  AS5: 'Figure AS5',
  AS14: 'Figure AS14',
  AS15: 'Figure AS15',
  // The memo's premium share plus the $500 a person its author says he intended: not a printed figure.
  'AS16-adjusted': 'Our sum from Figure AS16',
};

/**
 * The payroll rate the board's Table R12 employer payments work out to for its
 * private employer (an $8.5 million payroll, 9% of wages). It sets the worker
 * credit in the private rows.
 */
export const BOARD_PRIVATE_RATE = 0.09;
/**
 * What the technical memo's Figure TFR4Fb prints for a single public employee today, at every
 * income from $35,000 to $140,000. The table used it until issue 49; the page still says the
 * documents differ.
 */
export const TECHNICAL_MEMO_SINGLE_PUBLIC = 940;

const EXAMPLES: readonly Omit<HouseholdExample, 'now'>[] = [
  {
    who: 'Single worker, private employer',
    detail: '1 person, about the median for one',
    size: 1,
    income: 45_000,
    wages: 42_300,
    employer: 'private',
    coverage: 'employer',
    source: 'AS5',
  },
  {
    who: 'Single public employee',
    detail: '1 person, school district or other public employer, about the 80th percentile for one',
    size: 1,
    income: 80_000,
    wages: 73_300,
    employer: 'public',
    coverage: 'employer',
    source: 'R13',
  },
  {
    who: 'Self-employed, buys own plan',
    detail: '1 person, above the 80th percentile for one',
    size: 1,
    income: 90_000,
    wages: 0,
    employer: 'none',
    coverage: 'own',
    source: 'R11',
  },
  {
    who: 'Couple, private employer',
    detail: '2 people, the median for two',
    size: 2,
    income: 85_000,
    wages: 80_000,
    employer: 'private',
    coverage: 'employer',
    source: 'R12',
  },
  {
    who: 'Retired couple on Medicare',
    detail: '2 people, income not counting Social Security',
    size: 2,
    income: 75_000,
    wages: 0,
    employer: 'none',
    coverage: 'medicare',
    source: 'R14',
  },
  {
    who: 'Family of four, private employer',
    detail: '4 people, below the median for four',
    size: 4,
    income: 70_000,
    wages: 65_000,
    employer: 'private',
    coverage: 'employer',
    source: 'AS15',
  },
  {
    who: 'Family of four, private employer',
    detail: '4 people, the median for four',
    size: 4,
    income: 110_000,
    wages: 99_000,
    employer: 'private',
    coverage: 'employer',
    source: 'AS15',
  },
  {
    who: 'Family of four, public employer',
    detail: '4 people, the median for four',
    size: 4,
    income: 110_000,
    wages: 99_000,
    employer: 'public',
    coverage: 'employer',
    source: 'AS16-adjusted',
  },
  {
    who: 'Family of four, private employer',
    detail: '4 people, about the 80th percentile for four',
    size: 4,
    income: 220_000,
    wages: 180_000,
    employer: 'private',
    coverage: 'employer',
    source: 'AS15',
  },
  {
    who: 'Family of four, self-employed',
    detail: '4 people, buying their own plan, between the 80th and 95th percentile',
    size: 4,
    income: 400_000,
    wages: 0,
    employer: 'none',
    coverage: 'own',
    source: 'AS14',
  },
  {
    who: 'Family of four, self-employed',
    detail: '4 people, buying their own plan, above the 95th percentile ($500,000)',
    size: 4,
    income: 1_000_000,
    wages: 0,
    employer: 'none',
    coverage: 'own',
    source: 'AS14',
  },
  {
    who: 'Family of four, self-employed',
    detail: '4 people, buying their own plan, above the 95th percentile ($500,000)',
    size: 4,
    income: 2_000_000,
    wages: 0,
    employer: 'none',
    coverage: 'own',
    source: 'AS14',
  },
];

export const HOUSEHOLD_EXAMPLES: readonly HouseholdExample[] = EXAMPLES.map((h) => ({
  ...h,
  now: statusQuo(h.coverage, h.employer, h.size, h.income).amount,
}));

/** Each example with its yearly household contribution under Models 1 to 5. */
export const HOUSEHOLD_ROWS = HOUSEHOLD_EXAMPLES.map((h) => ({
  ...h,
  models: MODELS.map((m) =>
    contribution(
      m,
      h.income,
      h.wages,
      h.size,
      h.employer === 'private' ? BOARD_PRIVATE_RATE : employerRate(h.employer, m.id),
    ),
  ),
}));
