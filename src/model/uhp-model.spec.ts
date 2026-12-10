import { EXAMPLE_SETUP, KNOWN_MISPRINTS, MEMO_EXAMPLES, MISPRINT_SCHEDULE_FIGURES } from './proposals/uhpgb-2026-12-examples';
import { POVERTY_GUIDELINE_2026_OVER_FIVE } from './proposals/uhpgb-2026-12';
import {
  FPL_138,
  FPL_200,
  MODELS,
  SCENARIOS,
  bill,
  contribution,
  employerRate,
  payrollTax,
  grossContribution,
  schedule,
} from './uhp-model';

/**
 * The control for this page: our schedules have to reproduce the dollar figures
 * the board published in its own example tables (report Tables R11 to R14), for
 * all five models. If these fail, the calculator is not computing what the
 * board describes.
 */
describe('all five models reproduce the board examples', () => {
  // Household size and employer payroll tax rate per scenario, and the one cell
  // that does not fit the report's own schedule, are in the examples file.
  const setup = EXAMPLE_SETUP;

  it('treats exactly two cells as misprints, and sets up every table', () => {
    expect([...KNOWN_MISPRINTS]).toEqual(['self:90000:5', 'medicare:110000:4']);
    expect(Object.keys(MISPRINT_SCHEDULE_FIGURES)).toEqual([...KNOWN_MISPRINTS]);
    expect(Object.keys(setup).sort()).toEqual(SCENARIOS.map((s) => s.id).sort());
    expect(setup['self'].rate(0)).toBe(0);
    expect(setup['private'].rate(0)).toBe(0.09);
    expect([0, 1, 2, 3, 4].map(setup['public'].rate)).toEqual([0.096, 0.14, 0.14, 0.14, 0.14]);
    expect(setup['medicare'].rate(0)).toBe(0);
    expect(Object.values(setup).map((s) => s.size)).toEqual([1, 2, 1, 2]);
  });

  for (const scenario of SCENARIOS) {
    it(`Table ${scenario.id}: every published cell within $4`, () => {
      const { size, rate } = setup[scenario.id];
      for (const row of scenario.rows) {
        MODELS.forEach((model, i) => {
          if (KNOWN_MISPRINTS.has(`${scenario.id}:${row.income}:${model.id}`)) return;
          const ours = contribution(model, row.income, row.wages ?? 0, size, rate(i));
          expect(
            Math.abs(ours - row.models[i]),
            `${scenario.id} $${row.income} model ${model.id}: ours ${ours.toFixed(0)}, board ${row.models[i]}`,
          ).toBeLessThanOrEqual(4);
        });
      }
    });
  }

  it('our figures for the misprinted cells', () => {
    expect(Math.round(contribution(MODELS[4], 90_000, 0, 1, 0))).toBe(3_669);
    expect(Math.round(contribution(MODELS[3], 110_000, 0, 2, 0))).toBe(6_407);
    // Each misprinted cell is a small slip in the print, not a different schedule.
    for (const key of KNOWN_MISPRINTS) {
      const [id, income, model] = key.split(':');
      const row = SCENARIOS.find((s) => s.id === id)!.rows.find((r) => r.income === Number(income))!;
      const printed = row.models[Number(model) - 1];
      const { size, rate } = setup[id];
      const ours = contribution(MODELS[Number(model) - 1], row.income, row.wages ?? 0, size, rate(Number(model) - 1));
      expect(Math.round(ours)).toBe(MISPRINT_SCHEDULE_FIGURES[key]);
      expect(Math.abs(ours - printed)).toBeGreaterThan(4);
      expect(Math.abs(ours - printed)).toBeLessThanOrEqual(31);
    }
  });

  // The memo the report's examples are drawn from prints both misprinted cells
  // correctly: the same cases appear in its Figures AS4 and AS9.
  it("the memo's own tables print the schedule's figure where the report's tables slip", () => {
    const single = MEMO_EXAMPLES.find((e) => e.figure.startsWith('Figure AS4'))!.rows.find((r) => r.income === 90_000)!;
    const selfRow = SCENARIOS.find((s) => s.id === 'self')!.rows.find((r) => r.income === 90_000)!;
    expect(single.models[4]).toBe(MISPRINT_SCHEDULE_FIGURES['self:90000:5']);
    expect(selfRow.models[4]).toBe(3_699);
    expect(single.models.slice(0, 4)).toEqual(selfRow.models.slice(0, 4));
    const memoRow = MEMO_EXAMPLES.find((e) => e.figure.startsWith('Figure AS9'))!.rows.find((r) => r.income === 110_000)!;
    const reportRow = SCENARIOS.find((s) => s.id === 'medicare')!.rows.find((r) => r.income === 110_000)!;
    expect(memoRow.models[3]).toBe(MISPRINT_SCHEDULE_FIGURES['medicare:110000:4']);
    expect(reportRow.models[3]).toBe(6_402);
    // Every other cell of that row is the same in both documents.
    expect(memoRow.models.filter((_, i) => i !== 3)).toEqual(reportRow.models.filter((_, i) => i !== 3));
  });

  for (const example of MEMO_EXAMPLES) {
    it(`${example.figure}: every cell within $4`, () => {
      for (const row of example.rows) {
        MODELS.forEach((model, i) => {
          const ours = contribution(model, row.income, row.wages, example.size, example.rate);
          expect(
            Math.abs(ours - row.models[i]),
            `${example.figure} $${row.income} model ${model.id}: ours ${ours.toFixed(0)}, memo ${row.models[i]}`,
          ).toBeLessThanOrEqual(4);
        });
      }
    });
  }
});

describe('schedules', () => {
  it('Models 1 to 3 have one rate above 200% of the poverty level', () => {
    for (const model of MODELS.slice(0, 3)) {
      expect(schedule(model, 4)).toEqual([{ from: FPL_200[4], rate: model.topRate }]);
    }
  });

  it('six to eight people follow the federal guideline, which report Table R2 does not print', () => {
    // HHS 2026 poverty guideline, 48 contiguous states and D.C.: $15,960 for one person, $5,680 for each more.
    const guideline = (size: number) => 15_960 + 5_680 * (size - 1);
    expect([6, 7, 8].map(guideline)).toEqual([44_360, 50_040, 55_720]);
    expect(POVERTY_GUIDELINE_2026_OVER_FIVE).toEqual({ 6: guideline(6), 7: guideline(7), 8: guideline(8) });
    // The printed rows follow the same rule, so the new rows continue the Board's table.
    for (const size of [1, 2, 3, 4, 5, 6, 7, 8]) {
      expect(FPL_200[size]).toBe(2 * guideline(size));
      expect(FPL_138[size]).toBe(Math.round(1.38 * guideline(size)));
    }
    expect(Object.keys(FPL_200)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    expect(Object.keys(FPL_138)).toEqual(Object.keys(FPL_200));
  });

  it('Models 4 and 5 start at 138% and step up, with boundaries rising', () => {
    for (const model of MODELS.slice(3)) {
      for (const size of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const s = schedule(model, size);
        expect(s[0].from).toBe(FPL_138[size]);
        expect(s[1].from).toBe(FPL_200[size]);
        expect(s.at(-1)!.rate).toBe(model.topRate);
        for (let i = 1; i < s.length; i++) {
          expect(s[i].from).toBeGreaterThanOrEqual(s[i - 1].from);
          expect(s[i].rate).toBeGreaterThan(s[i - 1].rate);
        }
      }
    }
  });

  it('dollar boundaries are twice as high for households of two or more', () => {
    const one = schedule(MODELS[4], 1);
    const two = schedule(MODELS[4], 2);
    expect(two[3].from).toBeCloseTo(one[3].from * 2, 6);
    expect(two[4].from).toBeCloseTo(one[4].from * 2, 6);
  });

  it('marginal: income exactly at a boundary owes nothing extra for it', () => {
    const s = schedule(MODELS[3], 1);
    expect(grossContribution(s[0].from, s)).toBe(0);
    expect(grossContribution(s[1].from, s)).toBeCloseTo((s[1].from - s[0].from) * 0.03, 6);
  });
});

describe('bill', () => {
  it('owes nothing at or below the exemption', () => {
    for (const model of MODELS) {
      const exempt = schedule(model, 4)[0].from;
      expect(bill(model, exempt, 4, 'none').household).toBe(0);
    }
  });

  it('never goes negative when the credit exceeds the contribution', () => {
    expect(bill(MODELS[1], 60_000, 1, 'public').household).toBe(0);
  });

  it('gives no credit without an employer payroll tax', () => {
    expect(employerRate('none', 1)).toBe(0);
    expect(bill(MODELS[0], 100_000, 1, 'none').household).toBeCloseTo(
      (100_000 - FPL_200[1]) * 0.135,
      6,
    );
  });

  it('never falls as income rises', () => {
    for (const model of MODELS) {
      for (const kind of ['none', 'private', 'public'] as const) {
        let last = 0;
        for (let income = 0; income <= 600_000; income += 5_000) {
          const now = bill(model, income, 2, kind, 8_500_000).household;
          expect(now).toBeGreaterThanOrEqual(last - 1e-6);
          last = now;
        }
      }
    }
  });
});

describe('bill with wages entered', () => {
  it('counts all income as wages when wages are left out', () => {
    for (const model of MODELS) {
      for (const income of [40_000, 85_000, 220_000]) {
        expect(bill(model, income, 2, 'private', 8_500_000, income)).toEqual(bill(model, income, 2, 'private', 8_500_000));
      }
    }
  });

  it("reproduces the Board's private-employer examples (Table R12) from their wages, within $40", () => {
    // The Board rounds the $8.5 million payroll's 9.04% to 9.0%; the calculator keeps 9.04%, so
    // its worker credit is larger by the credit share of that gap on the wages: $35.53 at most.
    const private2 = SCENARIOS.find((s) => s.id === 'private')!;
    for (const row of private2.rows) {
      MODELS.forEach((model, i) => {
        const ours = bill(model, row.income, 2, 'private', 8_500_000, row.wages).household;
        const gap = model.household.creditShare * (employerRate('private', model, 8_500_000) - 0.09) * row.wages!;
        // The Board prints to the dollar, so half a dollar either way.
        expect(row.models[i] - ours).toBeLessThanOrEqual(gap + 0.5);
        expect(Math.abs(ours - row.models[i])).toBeLessThanOrEqual(40);
        // Never above the Board's figure, which is printed to the dollar.
        expect(ours).toBeLessThanOrEqual(row.models[i] + 0.5);
      });
    }
  });

  it("reproduces the Board's public-employer examples (Table R13) from their wages, within $4", () => {
    const public3 = SCENARIOS.find((s) => s.id === 'public')!;
    for (const row of public3.rows) {
      MODELS.forEach((model, i) => {
        const ours = bill(model, row.income, 1, 'public', 0, row.wages).household;
        expect(Math.abs(ours - row.models[i])).toBeLessThanOrEqual(4);
      });
    }
  });

  it('gives fewer wages a smaller credit and the employer a smaller tax', () => {
    const all = bill(MODELS[0], 85_000, 2, 'private', 8_500_000);
    const some = bill(MODELS[0], 85_000, 2, 'private', 8_500_000, 40_000);
    expect(some.credit).toBeLessThan(all.credit);
    expect(some.household).toBeGreaterThan(all.household);
    expect(some.employer).toBeCloseTo(40_000 * employerRate('private', MODELS[0], 8_500_000), 6);
  });

  it('gives no credit and no employer tax for wages of zero', () => {
    const none = bill(MODELS[0], 85_000, 2, 'private', 8_500_000, 0);
    expect(none.credit).toBe(0);
    expect(none.employer).toBe(0);
    expect(none.household).toBe(none.gross);
  });

  it('refuses wages that are not a finite number, and does not cap them at the income', () => {
    for (const bad of [Number.NaN, Infinity, -Infinity]) {
      expect(() => bill(MODELS[0], 85_000, 2, 'private', 8_500_000, bad)).toThrow(RangeError);
    }
    // Above the income: the credit is on the wages as given (a loss can leave income below wages).
    const over = bill(MODELS[0], 85_000, 2, 'private', 8_500_000, 100_000);
    expect(over.employer).toBeCloseTo(100_000 * employerRate('private', MODELS[0], 8_500_000), 6);
  });

  it('has no wages without an employer, and none below zero', () => {
    expect(bill(MODELS[0], 85_000, 2, 'none', 0, 80_000)).toEqual(bill(MODELS[0], 85_000, 2, 'none'));
    expect(bill(MODELS[0], 85_000, 2, 'private', 8_500_000, -5_000).credit).toBe(0);
  });
});

describe('employer payroll tax', () => {
  it('is marginal: nothing at or below $500,000, and no cliff just above it', () => {
    expect(payrollTax(420_000, 1)).toBe(0);
    expect(payrollTax(500_000, 3)).toBe(0);
    expect(payrollTax(520_000, 1)).toBeCloseTo(1_920, 6);
  });

  it("matches the board's $8.5 million example at about 9.0% of payroll", () => {
    for (const id of [1, 2, 3, 4, 5] as const) {
      expect(payrollTax(8_500_000, id)).toBeCloseTo(768_000, 6);
      expect(employerRate('private', id, 8_500_000)).toBeCloseTo(0.0904, 4);
    }
  });

  it('adds the 14% tier above $10 million in Models 2 to 5 only', () => {
    expect(payrollTax(190_000_000, 1)).toBeCloseTo(18_192_000, 3);
    expect(payrollTax(190_000_000, 2)).toBeCloseTo(26_112_000, 3);
  });

  it('charges public employers the top rate from the first dollar', () => {
    expect(employerRate('public', 1)).toBe(0.096);
    expect(employerRate('public', 4)).toBe(0.14);
  });

  it('gives a small firm a smaller credit than the $8.5 million example', () => {
    const small = bill(MODELS[0], 78_600, 1, 'private', 1_100_000);
    const mid = bill(MODELS[0], 78_600, 1, 'private', 8_500_000);
    expect(small.credit).toBeLessThan(mid.credit);
    expect(small.household).toBeGreaterThan(mid.household);
  });
});

describe('combined rates by income fifth', () => {
  it('lowest fifth pays a higher combined rate than the second fifth in every model', () => {
    for (const model of MODELS) {
      expect(model.combinedByFifth[0]).toBeGreaterThan(model.combinedByFifth[1]);
    }
  });
});
