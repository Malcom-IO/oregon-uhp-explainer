/**
 * The Legislative Revenue Office's preliminary 2032 revenue projections for the five
 * models, $ billions. Final report (December 2026), Table R4, printed page 34, "2032
 * Revenue Projections"; the legislative brief in the report's Appendix A prints the same
 * table (its page 9). The LRO calls it a high-level preliminary, static estimate, with no
 * behavioral response and the tax base not adjusted.
 *
 * Model 1 is shown at the rates the report uses to compare the models, 9.6% of payroll
 * and a 13.5% household rate. The brief's note under the table says those Model 1 values
 * "are from the Expenditure and Revenue Memo C. Swanson with rates adjusted from initial
 * modeling to create a revenue total similar to the other models." The LRO's own first
 * run of Model 1 used 9.89% and 12.0% (LRO_MODEL_1_FIRST_RUN, report Table R1).
 *
 * The October 22, 2026 revised brief, which versions 0.1.0 to 0.3.0 cited, printed the
 * first run for Model 1 ($15.5B, $15.3B, $32.35B) in this table.
 */
export interface Projection {
  /** Household health care contribution. */
  hhcc: number;
  /** Employer payroll tax. */
  ept: number;
  /** Corporate income and excise tax, corporate activity tax and lodging tax add-ons together. */
  business: number;
  /** The table's printed total. */
  total: number;
}

export const LRO_2032: Readonly<Record<number, Projection>> = Object.freeze({
  1: { hhcc: 18.2, ept: 15.1, business: 1.15 + 0.39 + 0.01, total: 34.85 },
  2: { hhcc: 14.0, ept: 19.2, business: 1.15 + 0.39, total: 34.74 },
  3: { hhcc: 14.1, ept: 19.2, business: 1.15 + 0.39, total: 34.84 },
  4: { hhcc: 14.1, ept: 19.2, business: 1.15 + 0.39, total: 34.84 },
  5: { hhcc: 14.1, ept: 19.2, business: 1.15 + 0.39, total: 34.84 },
});

/**
 * The LRO's first run of Model 1, at a 9.89% payroll rate and a 12.0% household rate,
 * sized to a $30.2 billion revenue target: final report Table R1, printed page 30, and
 * the Expenditure and Revenue Technical Memo, page 49. Table R1 prints the total as $32.4
 * billion.
 */
export const LRO_MODEL_1_FIRST_RUN = Object.freeze({
  payrollRate: 0.0989,
  householdRate: 0.12,
  hhcc: 15.3,
  ept: 15.5,
  total: 32.4,
});
