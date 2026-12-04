import { HOUSEHOLD_EXAMPLES, HOUSEHOLD_ROWS, TECHNICAL_MEMO_SINGLE_PUBLIC } from './uhp-households';
import { EMPLOYEE_PREMIUM_SHARE, OUT_OF_POCKET, OWN_PLAN, PUBLIC_OUT_OF_POCKET, statusQuo } from './status-quo';
import { FPL_200, MODELS, SCENARIOS } from './uhp-model';

/** The board's printed row for a scenario and income. */
function boardRow(id: string, income: number) {
  return SCENARIOS.find((s) => s.id === id)!.rows.find((r) => r.income === income)!;
}
function ours(who: string, income: number) {
  return HOUSEHOLD_ROWS.find((r) => r.who === who && r.income === income)!;
}

describe('example households', () => {
  it('has a figure for every model in every row', () => {
    for (const row of HOUSEHOLD_ROWS) {
      expect(row.models).toHaveLength(MODELS.length);
      for (const v of row.models) expect(Number.isFinite(v) && v >= 0).toBe(true);
    }
  });

  // Three rows are the board's own households. They must print the board's
  // numbers, or the page would contradict the table that follows it.
  it("matches report Table R12 for the couple at $85,000 (within $4)", () => {
    const row = ours('Couple, private employer', 85_000);
    const board = boardRow('private', 85_000);
    expect(row.now).toBe(board.now);
    row.models.forEach((v, i) => expect(Math.abs(v - board.models[i])).toBeLessThanOrEqual(4));
  });

  it('matches report Table R14 for the Medicare couple at $75,000 (within $4)', () => {
    const row = ours('Retired couple on Medicare', 75_000);
    const board = boardRow('medicare', 75_000);
    expect(row.now).toBe(board.now);
    row.models.forEach((v, i) => expect(Math.abs(v - board.models[i])).toBeLessThanOrEqual(4));
  });

  it('matches report Table R11 for the self-employed person at $90,000', () => {
    const row = ours('Self-employed, buys own plan', 90_000);
    const board = boardRow('self', 90_000);
    expect(row.now).toBe(board.now);
    // Models 1 to 4 within $4; the report prints 3,699 for Model 5 where its
    // own schedule gives 3,669 (a known slip, disclosed on the page).
    row.models.slice(0, 4).forEach((v, i) => expect(Math.abs(v - board.models[i])).toBeLessThanOrEqual(4));
    expect(Math.round(row.models[4])).toBe(3_669);
  });

  // What each row pays today, pinned as printed on the page and checked against the documents:
  // scenarios memo Figure AS5 (1,450 + 900), report Table R13 (120 + 500), Tables R11, R12 and R14,
  // Figure AS15 (7,000 + 3,600), Figure AS16's 1,800 plus $500 a person, Figure AS14 (19,800 + 3,600).
  it('pays today what the documents print, in the order of the table (issue 49)', () => {
    expect(HOUSEHOLD_EXAMPLES.map((h) => [h.now, h.source])).toEqual([
      [2_350, 'AS5'], [620, 'R13'], [6_900, 'R11'], [4_700, 'R12'], [9_600, 'R14'],
      [10_600, 'AS15'], [10_600, 'AS15'], [3_800, 'AS16-adjusted'], [10_600, 'AS15'],
      [23_400, 'AS14'], [23_400, 'AS14'], [23_400, 'AS14'],
    ]);
    // The parts, from the memo's figures, add up to the amounts shown.
    expect(EMPLOYEE_PREMIUM_SHARE.private[1] + OUT_OF_POCKET).toBe(2_350);
    expect(EMPLOYEE_PREMIUM_SHARE.private[4] + 4 * OUT_OF_POCKET).toBe(10_600);
    expect(EMPLOYEE_PREMIUM_SHARE.public[4] + 4 * PUBLIC_OUT_OF_POCKET).toBe(3_800);
    expect(OWN_PLAN[4].unsubsidized + 4 * OUT_OF_POCKET).toBe(23_400);
    // The single public employee's row is the report's Table R13, at every income it prints.
    for (const row of SCENARIOS.find((s) => s.id === 'public')!.rows) expect(row.now).toBe(620);
  });

  it('shows the amount the calculator starts with for the same household', () => {
    for (const h of HOUSEHOLD_EXAMPLES) {
      expect(h.now, `${h.who} at ${h.income}`).toBe(statusQuo(h.coverage, h.employer, h.size, h.income).amount);
    }
    // The families buying their own plan are above the subsidy cutoff, where the memo prints one amount.
    for (const h of HOUSEHOLD_EXAMPLES.filter((h) => h.coverage === 'own' && h.size === 4)) {
      expect(statusQuo('own', 'none', 4, h.income).band).toBe('unsubsidized');
    }
    // A household covered through a job has an employer; one that is not has no wages.
    for (const h of HOUSEHOLD_EXAMPLES) expect(h.coverage === 'employer').toBe(h.employer !== 'none');
  });

  // The technical memo's Figure TFR4Fc prints, for Model 3, the saving against its own cost today
  // ($10,000 private, $4,000 public). Model 3 has no worker credit, so it does not depend on the
  // employer's payroll rate. The table no longer shows those costs; the contributions still match.
  it("matches the technical memo's Figure TFR4Fc under Model 3 for the families of four", () => {
    const model3 = (who: string, income: number) => Math.round(ours(who, income).models[2]);
    expect(model3('Family of four, private employer', 70_000)).toBe(10_000 - 9_692);
    expect(model3('Family of four, private employer', 110_000)).toBe(10_000 - 6_616);
    expect(model3('Family of four, public employer', 110_000)).toBe(4_000 - 616);
    expect(model3('Family of four, private employer', 220_000)).toBe(10_000 + 1_843);
  });

  it('matches Figure TFR4Fb under Model 3 for the single public employee, who pays more without the worker credit', () => {
    const row = ours('Single public employee', 80_000);
    expect(Math.round(row.models[2])).toBe(TECHNICAL_MEMO_SINGLE_PUBLIC + 2_757);
    expect(row.models[2]).toBeGreaterThan(row.now);
  });

  it('charges a self-employed family the flat Model 1 rate above the exemption', () => {
    const row = ours('Family of four, self-employed', 2_000_000);
    expect(row.models[0]).toBeCloseTo((2_000_000 - FPL_200[4]) * 0.135, 0);
  });
});
