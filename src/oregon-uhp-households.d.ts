/**
 * Types for `oregon-uhp-explainer/households`: the explainer's twelve example
 * households as data. Shipped as households.d.ts.
 */

export interface ExampleHousehold {
  /** The household in a few words: "Couple, private employer". */
  who: string;
  /** Its size and where its income falls: "2 people, the median for two". */
  detail: string;
  /** People in the household. */
  size: number;
  /** Adjusted gross income, dollars a year. */
  income: number;
  /** The part of income that is wages, which is what earns the worker credit. 0 where there are none. */
  wages: number;
  /** Who pays the wages. */
  employer: 'private' | 'public' | 'none';
  /** How the household is covered today. */
  coverage: 'employer' | 'own' | 'medicare';
  /** What the household pays for health care today, dollars a year: the calculator's example for it. */
  now: number;
  /**
   * The table or figure `now` comes from, as the table says it under the amount: "Table R12",
   * "Figure AS15". "Our sum from Figure AS16" marks the one amount that is this project's
   * arithmetic. The three rows above $375,000 keep Figure AS14's amount past its last income.
   */
  sourceLabel: string;
  /**
   * The yearly household contribution under Models 1 to 5, in order, in unrounded dollars.
   * The private-employer rows use `examplePrivateRate` for the worker credit.
   */
  contributions: readonly [number, number, number, number, number];
}

/**
 * The employer payroll tax rate the private-employer rows use for the worker credit: the 9%
 * of wages that the employer payments in the Board's Table R12 work out to, for an employer
 * with an $8.5 million payroll. The calculator keeps the 9.04% that payroll works out to.
 */
export const examplePrivateRate: number;

/** The example households, in the order of the explainer's table. */
export const exampleHouseholds: readonly ExampleHousehold[];

/** The version of the package these rows came from. */
export const version: string;
/** The Board documents the figures come from, by name. */
export const snapshot: string;
