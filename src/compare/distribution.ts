/**
 * Who pays under each Board model, across incomes: the model's own household rules
 * (contribution() from src/model) applied to every return in the 2022 population,
 * plus the employer payroll tax counted against workers' wages, as the Board does.
 *
 * This is the Board's own basis: the technical memo set its rates on 2022 tax data, and
 * its distribution tables (report Tables R7 to R10) describe that 2022 model.
 * Rates are shares of income, so they do not depend on which year's dollars are used.
 */
import { MODELS, contribution } from '../model/uhp-model';
import type { RevenueModel } from '../model/uhp-model';
import { INDEX_2022_TO_2026 } from '../model/proposals/uhpgb-2026-12';
import { GROUPS, GROUP_OF, POPULATION, WAGES_2022 } from './population';

/**
 * The Board's 2022 results, $ millions: household contribution (HHCC) and employer
 * payroll tax (EPT). Expenditure and Revenue Technical Memo, pages 33–37, one page per model.
 */
export const APPENDIX_2022: Readonly<Record<number, { hhcc: number; ept: number }>> = Object.freeze({
  1: { hhcc: 10_631, ept: 8_873 },
  2: { hhcc: 8_167, ept: 11_341 },
  3: { hhcc: 8_171, ept: 11_341 },
  4: { hhcc: 8_170, ept: 11_341 },
  5: { hhcc: 8_170, ept: 11_341 },
});

/**
 * The wages each model's payroll tax is spread over: the IRS table's 2022 resident wages,
 * $114.4 billion, so the total counted against wages equals the Board's payroll tax.
 *
 * The Board's own base is smaller: the memo, p. 33, has $14,441 million of HHCC and
 * EPT on wages at a 13.5% net rate, about $107.0 billion (our arithmetic). Using it would put
 * the payroll tax per wage dollar at the Board's net rate (8.3% for Model 1, 10.6% for
 * Models 2–5), but wages are a larger share of income in the IRS table than in the Board's
 * model (68% against 65%), so every fifth's combined rate would then rise by about another
 * half point, further above the Board's published one. The IRS base comes out closer, so it is used, and
 * the page says so.
 */
export const WAGE_BASE_2022 = WAGES_2022;
export const BOARD_WAGE_BASE_2022 = 14_441e6 / 0.135;

/** 2022 dollars to 2026 dollars, the factor the model uses for its fixed brackets. */
const INDEX = INDEX_2022_TO_2026.to / INDEX_2022_TO_2026.from;

export interface Distribution {
  model: RevenueModel;
  /** Statewide household contribution, 2022 dollars. */
  hhccTotal: number;
  /** Share of each group's income paid as household contribution, by group (GROUPS order). */
  hhcc: number[];
  /** Share of each group's income paid as employer payroll tax on its wages, by group. */
  ept: number[];
  /** The same two shares for the whole top fifth. */
  topFifth: { hhcc: number; ept: number };
  /** Household contribution plus payroll tax, as a share of income, for each fifth. */
  byFifth: number[];
  /** Share of returns owing no household contribution. */
  owesNothing: number;
  /** The middle fifth's household contribution as a share of its income. */
  middleFifthHhcc: number;
  /** Share of all household contributions paid by the top 1%. */
  top1Share: number;
  /**
   * The lowest fifth's combined rate, two ways. Returns reporting a loss (income below zero)
   * are all in the lowest fifth. `asCounted` is what the page shows (byFifth[0]): their income
   * counts as zero in the fifth's income, and the payroll tax on their wages is still counted.
   * `withoutLossReturns` leaves those returns out of both. Adding their losses to the fifth's
   * income is not an option: the fifth's income would then be below zero (`lowestFifthNetIncome`).
   */
  lowestFifth: { asCounted: number; withoutLossReturns: number };
  /** The lowest fifth's income with losses subtracted, 2022 dollars: negative, so no rate can be stated on it. */
  lowestFifthNetIncome: number;
}

/** Who pays under one model. */
export function distribution(model: RevenueModel): Distribution {
  const { income, wages, size, weight, nonfiler } = POPULATION;
  const ept = APPENDIX_2022[Number(model.id)].ept * 1e6;
  // Payroll tax per dollar of wages statewide. The worker credit uses it too.
  const eptPerWage = ept / WAGE_BASE_2022;
  const G = GROUPS.length, inc = new Array<number>(G).fill(0), hh = new Array<number>(G).fill(0), pay = new Array<number>(G).fill(0);
  let total = 0, none = 0, returns = 0;
  // Returns reporting a loss: what they add to the lowest fifth's taxes, and their losses.
  let lossTaxes = 0, losses = 0;
  for (let i = 0; i < income.length; i++) {
    const w = weight[i], g = GROUP_OF[i];
    const owed = contribution(model, income[i] * INDEX, wages[i] * INDEX, size[i], eptPerWage) / INDEX;
    total += owed * w;
    if (!nonfiler[i]) { returns += w; if (owed <= 0) none += w; }
    // A loss counts as no income in the group's income; the payroll tax on its wages still counts.
    inc[g] += Math.max(0, income[i]) * w; hh[g] += owed * w; pay[g] += eptPerWage * wages[i] * w;
    if (income[i] < 0) { lossTaxes += (owed + eptPerWage * wages[i]) * w; losses += income[i] * w; }
  }
  const sum = (a: number[], ks: number[]) => ks.reduce((s, k) => s + a[k], 0);
  const fifth = (f: number) => GROUPS.flatMap((grp, k) => (grp.fifth === f ? [k] : []));
  const top = fifth(4);
  const byFifth = [0, 1, 2, 3, 4].map((f) => (sum(hh, fifth(f)) + sum(pay, fifth(f))) / sum(inc, fifth(f)));
  return {
    model,
    hhccTotal: total,
    hhcc: hh.map((v, k) => v / inc[k]),
    ept: pay.map((v, k) => v / inc[k]),
    topFifth: { hhcc: sum(hh, top) / sum(inc, top), ept: sum(pay, top) / sum(inc, top) },
    byFifth,
    owesNothing: none / returns,
    middleFifthHhcc: sum(hh, fifth(2)) / sum(inc, fifth(2)),
    top1Share: sum(hh, [7, 8]) / total,
    lowestFifth: { asCounted: byFifth[0], withoutLossReturns: (hh[0] + pay[0] - lossTaxes) / inc[0] },
    lowestFifthNetIncome: inc[0] + losses,
  };
}

/** Every Board model's distribution, in model order. */
export const DISTRIBUTIONS: readonly Distribution[] = MODELS.map(distribution);
