/**
 * The Universal Health Plan Governance Board's five revenue models, from its
 * December 2026 final report.
 *
 * Every figure here is transcribed from the Board's Report to the Oregon
 * Legislature (December 2026), the legislative brief in its Appendix A, or the
 * Expenditure and Revenue Technical Memo (C. Swanson, 2026), which holds the
 * bracket schedule for each model. The memo replaces the October drafts'
 * Appendix FR, and the rates, thresholds and schedules used here are the same
 * in both. The one thing we infer is how the memo's 2022-dollar brackets are
 * brought to 2026 (see INDEX_2022_TO_2026). When the Board revises its models,
 * this file is where the numbers change.
 *
 * RATES: all five models use the memo's rates, which were set on one common
 * basis (2022 tax data, the same revenue for each). Model 3 uses 7.69%, the
 * figure in the report's Table R3; the memo's schedule prints 7.7% and the
 * Board's examples need 7.69%. The report's Table R3 lists a "maximum" rate of
 * 11.7% for Model 4 and 10.4% for Model 5, which match the AVERAGE rate paid by
 * the top 1% (Table R9), not the top marginal rate of the schedule (14.3% and
 * 12%). The Board's own example tables use the memo's rates. The Legislative
 * Revenue Office's first run of Model 1 used a 12.0% household rate and a 9.89%
 * payroll rate (Table R1); the report compares the models with Model 1 at 13.5%
 * and 9.6%, the rates here.
 */
import {
  IndexFactor,
  PayrollRule,
  Proposal,
  PublishedFigures,
  Threshold,
  parseProposal,
} from '../proposal';

/**
 * The 2026 federal poverty guideline for the 48 contiguous states and D.C., for the household sizes
 * report Table R2 does not print (HHS, Federal Register document 2026-00755, January 15, 2026).
 * Each person adds $5,680, the same step Table R2's own rows show.
 */
export const POVERTY_GUIDELINE_2026_OVER_FIVE: Readonly<Record<number, number>> = Object.freeze({
  6: 44_360,
  7: 50_040,
  8: 55_720,
});

/**
 * 200% of the 2026 federal poverty level, by household size. Sizes 1 to 5 are as printed in report
 * Table R2. Sizes 6 to 8 are our math: twice the federal guideline, which the report does not print.
 */
export const FPL_200: Readonly<Record<number, number>> = Object.freeze({
  1: 31_920,
  2: 43_280,
  3: 54_640,
  4: 66_000,
  5: 77_360,
  6: 88_720,
  7: 100_080,
  8: 111_440,
});

/**
 * 138% of the 2026 federal poverty level. Models 4 and 5. Sizes 1 to 5 are as printed in report
 * Table R2. Sizes 6 to 8 are our math: 1.38 times the federal guideline, rounded to the dollar as
 * Table R2's rows are.
 */
export const FPL_138: Readonly<Record<number, number>> = Object.freeze({
  1: 22_025,
  2: 29_863,
  3: 37_702,
  4: 45_540,
  5: 53_378,
  6: 61_217,
  7: 69_055,
  8: 76_894,
});

/**
 * The memo states dollar bracket boundaries in 2022 dollars and says they are
 * inflation adjusted, without giving a factor for them. Growth in the
 * ONE-person poverty level (13,590 to 15,960, or 17.4%) is our inference: it
 * reproduces the Board's 2026 examples, and the two-person ratio does not. The
 * memo's Part 4F (page 38) inflates 2022 tax-return dollars to 2026 by the same
 * 17.4%, but says so of its household comparisons, not of the brackets.
 */
export const INDEX_2022_TO_2026: IndexFactor = Object.freeze({
  from: 13_590,
  to: 15_960,
  basis:
    'Our inference, not a published factor: growth in the one-person federal poverty level, 2022 to 2026. It reproduces the examples in report Tables R11 to R14.',
});

const AT_200_FPL: Threshold = {
  bySize: FPL_200,
  source: 'Report Table R2, 200% of the 2026 federal poverty level; six to eight people are our math from the federal guideline',
};

const AT_138_FPL: Threshold = {
  bySize: FPL_138,
  source: 'Report Table R2, 138% of the 2026 federal poverty level; six to eight people are our math from the federal guideline',
};

/**
 * A bracket boundary the memo states in 2022 dollars for a household of
 * one. It is twice as high for households of two or more.
 */
function dollars2022(single: number): Threshold {
  const joint = single * 2;
  return {
    bySize: { 1: single, 2: joint, 3: joint, 4: joint, 5: joint, 6: joint, 7: joint, 8: joint },
    index: INDEX_2022_TO_2026,
    source: 'Expenditure and Revenue Technical Memo, pages 36-37, in 2022 dollars',
  };
}

/** Payroll below this is untaxed in every model. */
export const PAYROLL_EXEMPT = 500_000;
/** Payroll above this is taxed at 14% in Models 2 to 5. */
export const PAYROLL_UPPER_TIER = 10_000_000;

const PAYROLL_SOURCE =
  'Report Table R3 and pages 30-31. Public employers: Expenditure and Revenue Technical Memo, page 28, "for public employers, the first dollar of payroll is subject to the highest EPT marginal rate"; the report (pages 31 and 43) calls this one option that needs more analysis and models it in Table R13.';

/** Model 1: one rate above the exemption. */
const ONE_TIER: PayrollRule = {
  summary: '9.6% of payroll above $500,000',
  tiers: [{ above: PAYROLL_EXEMPT, rate: 0.096 }],
  publicEmployer: 'top-rate-from-first-dollar',
  source: PAYROLL_SOURCE,
};

/** Models 2 to 5: a 14% tier above $10 million. */
const TWO_TIERS: PayrollRule = {
  summary: '9.6% above $500,000, 14% above $10 million',
  tiers: [
    { above: PAYROLL_EXEMPT, rate: 0.096 },
    { above: PAYROLL_UPPER_TIER, rate: 0.14 },
  ],
  publicEmployer: 'top-rate-from-first-dollar',
  source: PAYROLL_SOURCE,
};

const HOUSEHOLD_SOURCE = 'Expenditure and Revenue Technical Memo, pages 33-37; report Table R3';
const PUBLISHED_SOURCE =
  'Report Tables R3, R7 and R9; brief (Appendix A) page 8; combined rates from report Table R10 and Expenditure and Revenue Technical Memo Figure TFR4Fi';

/** A board model: a proposal with the Board's published figures. */
export type BoardProposal = Proposal & { published: PublishedFigures };

/** Models 4 and 5 step up at these incomes; Model 4 stops one step short. */
const STEPS: readonly Threshold[] = [
  AT_138_FPL,
  AT_200_FPL,
  dollars2022(50_000),
  dollars2022(100_000),
  dollars2022(200_000),
];

function stepped(rates: readonly number[]) {
  return rates.map((rate, i) => ({ from: STEPS[i], rate }));
}

const TRANSCRIBED: readonly BoardProposal[] = [
  {
    id: 1,
    name: 'One rate, single payroll tier',
    blurb:
      "One household rate above the exemption and one payroll rate above $500,000, with the worker credit. The board calls it the simplest to explain and the least progressive, meaning it asks the least of high earners relative to the others.",
    household: {
      exemption: '200% FPL',
      brackets: [{ from: AT_200_FPL, rate: 0.135 }],
      creditShare: 0.5,
      source: HOUSEHOLD_SOURCE,
    },
    payroll: ONE_TIER,
    published: {
      returnsOwingNothing: 0.545,
      middleFifthRate: 0.02,
      top1Share: 0.307,
      combinedByFifth: [0.076, 0.061, 0.081, 0.104, 0.135],
      source: PUBLISHED_SOURCE,
    },
  },
  {
    id: 2,
    name: 'One rate, two payroll tiers',
    blurb:
      "Model 1 plus a 14% payroll tier above $10 million, which Models 3 to 5 share. More comes from the largest payrolls, so the household rate is lower.",
    household: {
      exemption: '200% FPL',
      brackets: [{ from: AT_200_FPL, rate: 0.1205 }],
      creditShare: 0.5,
      source: HOUSEHOLD_SOURCE,
    },
    payroll: TWO_TIERS,
    published: {
      returnsOwingNothing: 0.604,
      middleFifthRate: 0.011,
      top1Share: 0.339,
      combinedByFifth: [0.097, 0.078, 0.089, 0.105, 0.13],
      source: PUBLISHED_SOURCE,
    },
  },
  {
    id: 3,
    name: 'One rate, no credit',
    blurb:
      "Model 2 without the worker credit. The household rate is the lowest of the five, but more households pay it than under Models 1 and 2, and the middle fifth pays the most of any model.",
    household: {
      exemption: '200% FPL',
      brackets: [{ from: AT_200_FPL, rate: 0.0769 }],
      creditShare: 0,
      source: HOUSEHOLD_SOURCE,
    },
    payroll: TWO_TIERS,
    published: {
      returnsOwingNothing: 0.403,
      middleFifthRate: 0.025,
      top1Share: 0.253,
      combinedByFifth: [0.097, 0.081, 0.104, 0.114, 0.122],
      source: PUBLISHED_SOURCE,
    },
  },
  {
    id: 4,
    name: 'Stepped rates, worker credit',
    blurb:
      "The contribution starts at a lower income and rises in steps to the highest top rate of the five, with the worker credit. The most filers owe nothing, and the top 1% carry the largest share.",
    household: {
      exemption: '138% FPL',
      brackets: stepped([0.03, 0.09, 0.12, 0.143]),
      creditShare: 0.5,
      source: HOUSEHOLD_SOURCE,
    },
    payroll: TWO_TIERS,
    published: {
      reportRate: 0.117,
      returnsOwingNothing: 0.649,
      middleFifthRate: 0.008,
      top1Share: 0.399,
      combinedByFifth: [0.097, 0.078, 0.086, 0.097, 0.135],
      source: PUBLISHED_SOURCE,
    },
  },
  {
    id: 5,
    name: 'Stepped rates, no credit',
    blurb:
      "Five rates above the lower exemption, and no worker credit. The board calls it the most progressive and the most complicated. About 7 in 10 filers would pay something.",
    household: {
      exemption: '138% FPL',
      brackets: stepped([0.02, 0.0478, 0.07, 0.09, 0.12]),
      creditShare: 0,
      source: HOUSEHOLD_SOURCE,
    },
    payroll: TWO_TIERS,
    published: {
      reportRate: 0.104,
      returnsOwingNothing: 0.312,
      middleFifthRate: 0.02,
      top1Share: 0.356,
      combinedByFifth: [0.097, 0.082, 0.099, 0.104, 0.128],
      source: PUBLISHED_SOURCE,
    },
  },
];

/**
 * The Board's five models, checked against the schema and frozen. A
 * transcription slip that breaks the schema fails here, at load, not in a
 * result. The names and blurbs are OURS; the Board only numbers its models.
 */
export const BOARD_PROPOSALS: readonly BoardProposal[] = Object.freeze(
  TRANSCRIBED.map((proposal) => parseProposal<BoardProposal>(proposal)),
);
