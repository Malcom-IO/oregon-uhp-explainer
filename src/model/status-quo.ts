/**
 * The calculator's starting "what you pay for health care now": an example
 * that follows how the household is covered, its size, who pays its wages
 * and, for a household that buys its own plan, its income (issue 48).
 *
 * The figures are from *Scenarios for UHPGB Revenue Models* (C. Swanson,
 * November 2026), Figures AS3 to AS17, as its author asked on issue 48.
 * SOURCES.md lists each figure and says which amounts are this project's
 * arithmetic. These are starting examples a reader replaces with their own
 * spending. Nothing here feeds the contribution the calculator works out.
 */
import type { EmployerKind } from './uhp-model';

export type StatusQuoCoverage = 'employer' | 'own' | 'medicare' | 'ohp' | 'none';

/** Where an example comes from, for the wording beside it. */
export type StatusQuoBasis =
  /** An amount the Board's report prints in Tables R12 to R14. */
  | 'report'
  /** A figure the scenarios memo prints, or a straight line between two it prints. */
  | 'memo'
  /** The memo's premium share plus the out-of-pocket amount its author says he intended. */
  | 'memo-adjusted'
  /** This project's midpoint between the two- and four-person figures. */
  | 'midpoint'
  /**
   * A household of five or more: the four-person premium, plus out-of-pocket costs for each
   * person, as the memo's author suggested on issue 71. This project's sum.
   */
  | 'larger'
  /** The two-person figure, for a larger household on Medicare. */
  | 'as-couple'
  /** No example: $0. */
  | 'none';

/**
 * Which part of the memo's tables an income falls in. `rising` is the straight line from the
 * last income the memo prints at $0 to the first it prints with a premium: no printed row.
 */
export type StatusQuoBand = 'zero' | 'rising' | 'subsidized' | 'unsubsidized';

export interface StatusQuo {
  /** Whole dollars a year. */
  amount: number;
  basis: StatusQuoBasis;
  /** For a household that buys its own plan: which part of the memo's tables the income falls in. */
  band?: StatusQuoBand;
}

/**
 * Out-of-pocket costs per person where the household buys its own plan or has a private
 * employer: scenarios memo, Figures AS3 to AS5, AS8 to AS10 and AS13 to AS15.
 */
export const OUT_OF_POCKET = 900;
/**
 * Out-of-pocket costs per person for a public employee. The memo uses $500 in
 * Figure AS6 and $900 in AS11 and AS16; its author says on issue 48 that he
 * intended $500 a person for public employees.
 */
export const PUBLIC_OUT_OF_POCKET = 500;

/** The employee's share of premiums: Figures AS5, AS10, AS15 (private) and AS6, AS11, AS16 (public). */
export const EMPLOYEE_PREMIUM_SHARE = {
  private: { 1: 1_450, 2: 2_900, 4: 7_000 },
  public: { 1: 120, 2: 1_200, 4: 1_800 },
} as const;

/** Part B premiums plus out-of-pocket costs: one person (Figure AS7) and two (Figure AS12, report Table R14). */
export const MEDICARE = { 1: 4_800, 2: 9_600 } as const;

/**
 * The 2025 federal poverty guideline the memo's subsidy cutoffs use (Figure
 * AS17). Not the 2026 guideline the contribution brackets use.
 */
export const POVERTY_GUIDELINE_2025 = { 2: 21_150, 3: 26_650, 4: 32_150 } as const;

export interface OwnPlanTable {
  people: number;
  /**
   * Income and the silver plan's yearly premium, as printed. A premium of 0 is a row
   * the memo prints at $0, which its author says is an Oregon Health Plan household;
   * the example there is $0 in all. One person's last row is Figure AS4's first.
   */
  rows: readonly (readonly [income: number, premium: number])[];
  /** The premium with no subsidy, above the last row's income. */
  unsubsidized: number;
}

/**
 * A household that buys its own silver plan. One person: Figure AS3, then
 * Figure AS4's $6,000 from $64,000 up. Two adults: Figure AS8 up to the
 * subsidy cutoff of $84,600, then Figure AS9's $13,800. Two adults and two
 * children: Figure AS13 up to $128,600, then Figure AS14's $19,800.
 */
export const OWN_PLAN: Readonly<Record<1 | 2 | 4, OwnPlanTable>> = {
  1: {
    people: 1,
    rows: [
      [20_000, 0], [25_000, 0], [30_000, 0], [35_000, 2_615], [40_000, 3_444], [45_000, 4_311],
      [50_000, 4_980], [55_000, 5_478], [60_000, 5_976], [64_000, 6_000],
    ],
    unsubsidized: 6_000,
  },
  2: {
    people: 2,
    rows: [
      [25_000, 0], [30_000, 0], [35_000, 0], [40_000, 0], [45_000, 3_182], [50_000, 3_970],
      [60_000, 5_676], [70_000, 6_972], [80_000, 7_968], [84_600, 8_426],
    ],
    unsubsidized: 13_800,
  },
  4: {
    people: 4,
    rows: [
      [45_000, 0], [50_000, 0], [60_000, 0], [70_000, 5_075], [80_000, 6_720],
      [90_000, 8_415], [100_000, 9_960], [110_000, 10_956], [120_000, 11_952], [128_600, 12_809],
    ],
    unsubsidized: 19_800,
  },
};

/** Premium plus out-of-pocket costs for `people`; a row the memo prints as $0 is $0 in all. */
function ownPlanTotal(premium: number, people: number): number {
  return premium === 0 ? 0 : premium + OUT_OF_POCKET * people;
}

/**
 * The memo's rows joined by straight lines, as its author asked; flat below the first row and above the last.
 * `people` counts out-of-pocket costs for a household larger than the table's (issue 77).
 */
export function ownPlanAt(
  table: OwnPlanTable,
  income: number,
  people: number = table.people,
): { amount: number; band: StatusQuoBand } {
  const { rows } = table;
  const last = rows[rows.length - 1];
  if (income > last[0]) return { amount: ownPlanTotal(table.unsubsidized, people), band: 'unsubsidized' };
  let amount = ownPlanTotal(rows[0][1], people);
  let rising = false;
  for (let i = 1; i < rows.length && income > rows[i - 1][0]; i++) {
    const [fromIncome, fromPremium] = rows[i - 1];
    const [toIncome, toPremium] = rows[i];
    const from = ownPlanTotal(fromPremium, people);
    const to = ownPlanTotal(toPremium, people);
    amount = income >= toIncome ? to : from + ((to - from) * (income - fromIncome)) / (toIncome - fromIncome);
    rising = from === 0 && to > 0 && income < toIncome;
  }
  // The band describes the whole-dollar amount shown: $0 is never called a premium, and the
  // line's last row, where the premium is the unsubsidized one, is not called subsidized.
  const shown = Math.round(amount);
  const band = shown === 0 ? 'zero'
    : rising ? 'rising'
    : shown >= ownPlanTotal(table.unsubsidized, people) ? 'unsubsidized' : 'subsidized';
  return { amount, band };
}

function ownPlan(size: number, income: number): StatusQuo {
  if (size === 1 || size === 2 || size === 4) {
    const { amount, band } = ownPlanAt(OWN_PLAN[size], income);
    return { amount: Math.round(amount), basis: 'memo', band };
  }
  if (size > 4) {
    // The four-person premium at the same income, plus out of pocket for each person (issue 77).
    const { amount, band } = ownPlanAt(OWN_PLAN[4], income, size);
    return { amount: Math.round(amount), basis: 'larger', band };
  }
  // Three people: the memo has no such household. Halfway between two and four at the same
  // percent of the poverty guideline, so that the $0 rows and the subsidy cutoff line up.
  const cutoff = 4 * POVERTY_GUIDELINE_2025[3];
  const share = income / POVERTY_GUIDELINE_2025[3];
  const two = ownPlanAt(OWN_PLAN[2], income > cutoff ? Infinity : share * POVERTY_GUIDELINE_2025[2]);
  const four = ownPlanAt(OWN_PLAN[4], income > cutoff ? Infinity : share * POVERTY_GUIDELINE_2025[4]);
  const amount = Math.round((two.amount + four.amount) / 2);
  const partly = [two.band, four.band].some(band => band === 'zero' || band === 'rising');
  const band = income > cutoff ? 'unsubsidized' : amount === 0 ? 'zero' : partly ? 'rising' : 'subsidized';
  return { amount, basis: 'midpoint', band };
}

function throughJob(employer: EmployerKind, size: number): StatusQuo {
  // Covered through a job with no employer named: the private figure.
  const kind = employer === 'public' ? 'public' : 'private';
  const share = EMPLOYEE_PREMIUM_SHARE[kind];
  const perPerson = kind === 'public' ? PUBLIC_OUT_OF_POCKET : OUT_OF_POCKET;
  const at = (people: 1 | 2 | 4) => share[people] + perPerson * people;
  if (size <= 1) return { amount: at(1), basis: kind === 'public' ? 'report' : 'memo' };
  if (size === 2) return { amount: at(2), basis: kind === 'public' ? 'memo-adjusted' : 'report' };
  if (size === 3) return { amount: Math.round((at(2) + at(4)) / 2), basis: 'midpoint' };
  if (size === 4) return { amount: at(4), basis: kind === 'public' ? 'memo-adjusted' : 'memo' };
  // Five or more: the four-person premium share, plus out of pocket for each person (issue 77).
  return { amount: share[4] + perPerson * size, basis: 'larger' };
}

/**
 * The example of what a household pays for health care today.
 * `income` matters only for a household that buys its own plan.
 */
export function statusQuo(
  coverage: StatusQuoCoverage,
  employer: EmployerKind,
  size: number,
  income: number,
): StatusQuo {
  switch (coverage) {
    case 'employer':
      return throughJob(employer, size);
    case 'own':
      return ownPlan(size, income);
    case 'medicare':
      if (size <= 1) return { amount: MEDICARE[1], basis: 'memo' };
      return { amount: MEDICARE[2], basis: size === 2 ? 'report' : 'as-couple' };
    default:
      return { amount: 0, basis: 'none' };
  }
}
