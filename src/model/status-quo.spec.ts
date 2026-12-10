import { OWN_PLAN, ownPlanAt, statusQuo } from './status-quo';
import type { OwnPlanTable } from './status-quo';
import { SCENARIOS } from './uhp-model';

/**
 * What a household that buys its own plan pays today, typed here from the
 * scenarios memo a second time: the premium the figure prints plus $900 a
 * person, or $0 where the figure prints $0. Figures AS3 and AS4 (one person),
 * AS8 and AS9 (two adults), AS13 and AS14 (two adults and two children).
 */
const PRINTED: Record<1 | 2 | 4, readonly (readonly [income: number, today: number])[]> = {
  1: [
    [20_000, 0], [25_000, 0], [30_000, 0], [35_000, 3_515], [40_000, 4_344], [45_000, 5_211],
    [50_000, 5_880], [55_000, 6_378], [60_000, 6_876], [64_000, 6_900], [90_000, 6_900], [200_000, 6_900],
  ],
  2: [
    [25_000, 0], [30_000, 0], [35_000, 0], [40_000, 0], [45_000, 4_982], [50_000, 5_770], [60_000, 7_476],
    [70_000, 8_772], [80_000, 9_768], [84_600, 10_226], [85_000, 15_600], [110_000, 15_600], [275_000, 15_600],
  ],
  4: [
    [45_000, 0], [50_000, 0], [60_000, 0], [70_000, 8_675], [80_000, 10_320], [90_000, 12_015],
    [100_000, 13_560], [110_000, 14_556], [120_000, 15_552], [128_600, 16_409], [130_000, 23_400], [250_000, 23_400],
  ],
};

/** The printed cells a set of tables gets wrong. */
function wrongCells(tables: Readonly<Record<1 | 2 | 4, OwnPlanTable>>) {
  return ([1, 2, 4] as const).flatMap(size =>
    PRINTED[size]
      .map(([income, today]) => ({ size, income, today, got: Math.round(ownPlanAt(tables[size], income).amount) }))
      .filter(cell => cell.got !== cell.today));
}

describe('what a household pays today (issue 48)', () => {
  it('gives the scenarios memo’s figure at every income it prints for a household that buys its own plan', () => {
    expect(wrongCells(OWN_PLAN)).toEqual([]);
    for (const size of [1, 2, 4] as const) {
      for (const [income, today] of PRINTED[size]) {
        expect({ size, income, amount: statusQuo('own', 'none', size, income).amount }).toEqual({ size, income, amount: today });
      }
    }
  });

  // The control on the control: one wrong premium in the table has to show up above.
  it('fails on a planted wrong premium', () => {
    const planted = {
      ...OWN_PLAN,
      1: { ...OWN_PLAN[1], rows: OWN_PLAN[1].rows.map(([income, premium]) => [income, premium === 4_311 ? 4_411 : premium] as const) },
    };
    expect(wrongCells(planted)).toEqual([{ size: 1, income: 45_000, today: 5_211, got: 5_311 }]);
    const unsubsidized = { ...OWN_PLAN, 2: { ...OWN_PLAN[2], unsubsidized: 13_802 } };
    expect(wrongCells(unsubsidized).map(cell => cell.income)).toEqual([85_000, 110_000, 275_000]);
  });

  it('matches every row of the report’s Tables R11, R13 and R14', () => {
    const rows = (id: string) => SCENARIOS.find(s => s.id === id)!.rows;
    // R11: a 45-year-old who buys a silver plan; $0 at $20,000 and $5,211 at $45,000.
    expect(rows('self').map(row => row.now)).toEqual([0, 5_211, 6_900, 6_900]);
    for (const row of rows('self')) expect(statusQuo('own', 'none', 1, row.income).amount).toBe(row.now);
    // R13: one person with a public employer.
    for (const row of rows('public')) expect(statusQuo('employer', 'public', 1, row.income).amount).toBe(row.now);
    // R14: a couple on Medicare.
    for (const row of rows('medicare')) expect(statusQuo('medicare', 'none', 2, row.income).amount).toBe(row.now);
  });

  it('matches Table R12 for the couple with a private employer, except its $0 at $40,000', () => {
    const rows = SCENARIOS.find(s => s.id === 'private')!.rows;
    expect(rows.map(row => row.now)).toEqual([0, 4_700, 4_700, 4_700, 4_700]);
    // Covered through a job, the example does not follow income: the memo's author says the
    // Bridge Plan behind the $0 rows is not open to a household an employer covers (issue 48).
    for (const row of rows) expect(statusQuo('employer', 'private', 2, row.income).amount).toBe(4_700);
  });

  it('follows household size and the employer for coverage through a job, at any income', () => {
    const through = (employer: 'private' | 'public' | 'none', size: number) =>
      [0, 40_000, 85_000, 500_000].map(income => statusQuo('employer', employer, size, income).amount);
    const all = (amount: number) => [amount, amount, amount, amount];
    // Private: Figures AS5, AS10 and AS15. 1,450 + 900; 2,900 + 1,800; 7,000 + 3,600.
    expect([1, 2, 3, 4, 5].map(size => through('private', size))).toEqual([2_350, 4_700, 7_650, 10_600, 11_500].map(all));
    // Public: the premium shares of Figures AS6, AS11 and AS16 plus $500 a person. 120 + 500; 1,200 + 1,000; 1,800 + 2,000.
    expect([1, 2, 3, 4, 5].map(size => through('public', size))).toEqual([620, 2_200, 3_000, 3_800, 4_300].map(all));
    // Covered through a job with no employer chosen: the private figures.
    expect([1, 2, 3, 4, 5].map(size => through('none', size))).toEqual([1, 2, 3, 4, 5].map(size => through('private', size)));
  });

  it('says where each figure for coverage through a job comes from', () => {
    const basis = (employer: 'private' | 'public', size: number) => statusQuo('employer', employer, size, 85_000).basis;
    expect([1, 2, 3, 4, 5].map(size => basis('private', size))).toEqual(['memo', 'report', 'midpoint', 'memo', 'larger']);
    expect([1, 2, 3, 4, 5].map(size => basis('public', size)))
      .toEqual(['report', 'memo-adjusted', 'midpoint', 'memo-adjusted', 'larger']);
  });

  it('keeps the four-person premium share above four people and counts out of pocket for each person', () => {
    const through = (employer: 'private' | 'public', size: number) => statusQuo('employer', employer, size, 85_000);
    // Issue 77, from the memo author's comment on issue 71. Private: 7,000 + 900 a person.
    expect([5, 6, 7, 8].map(size => through('private', size).amount)).toEqual([11_500, 12_400, 13_300, 14_200]);
    // Public: 1,800 + 500 a person.
    expect([5, 6, 7, 8].map(size => through('public', size).amount)).toEqual([4_300, 4_800, 5_300, 5_800]);
    expect([5, 8].map(size => through('public', size).basis)).toEqual(['larger', 'larger']);
  });

  it('draws a straight line between the incomes the memo prints', () => {
    const own = (size: number, income: number) => statusQuo('own', 'none', size, income).amount;
    // One person, $35,000 (3,515) to $40,000 (4,344): a fifth of the way is 3,680.80.
    expect(own(1, 36_000)).toBe(3_681);
    // From the last $0 row at $30,000 to $35,000: halfway is 1,757.50.
    expect(own(1, 32_500)).toBe(1_758);
    // $60,000 (6,876) to $64,000 (6,900).
    expect(own(1, 62_000)).toBe(6_888);
    // Two adults, $60,000 (7,476) to $70,000 (8,772).
    expect(own(2, 65_000)).toBe(8_124);
    // Four people, $60,000 (0) to $70,000 (8,675).
    expect(own(4, 69_000)).toBe(7_808);
    // Below the first printed income, and with no income, the first row holds.
    expect([own(1, 0), own(2, 10_000), own(4, 44_999)]).toEqual([0, 0, 0]);
  });

  it('steps to the unsubsidized premium one dollar past the memo’s subsidy cutoff', () => {
    const own = (size: number, income: number) => statusQuo('own', 'none', size, income);
    expect([own(2, 84_600).amount, own(2, 84_601).amount]).toEqual([10_226, 15_600]);
    expect([own(4, 128_600).amount, own(4, 128_601).amount]).toEqual([16_409, 23_400]);
    expect([own(2, 84_600).band, own(2, 84_601).band, own(2, 40_000).band]).toEqual(['subsidized', 'unsubsidized', 'zero']);
    // Between the last $0 row and the first with a premium there is no printed row to describe.
    expect([own(2, 41_000), own(2, 45_000), own(1, 32_500), own(4, 69_000), own(3, 52_000)].map(({ amount, band }) => [amount, band]))
      .toEqual([[996, 'rising'], [4_982, 'subsidized'], [1_758, 'rising'], [7_808, 'rising'], [own(3, 52_000).amount, 'rising']]);
    expect(own(3, 52_000).amount).toBeGreaterThan(0);
    // One person: Figure AS4's $6,900 from $64,000, where the line from $60,000 arrives.
    expect([own(1, 64_000).amount, own(1, 64_001).amount]).toEqual([6_900, 6_900]);
    expect([own(1, 60_000).band, own(1, 64_000).band, own(1, 64_001).band]).toEqual(['subsidized', 'unsubsidized', 'unsubsidized']);
    // An income with cents just past a $0 row still shows $0, and is not called a premium.
    expect([own(1, 30_000.5), own(2, 40_000.4), own(4, 60_000.5), own(5, 60_000.5)].map(({ amount, band }) => [amount, band]))
      .toEqual([[0, 'zero'], [0, 'zero'], [0, 'zero'], [0, 'zero']]);
  });

  it('puts three people halfway between two and four at the same percent of the 2025 poverty guideline', () => {
    const own = (income: number) => statusQuo('own', 'none', 3, income);
    // Four times the three-person guideline of $26,650 is $106,600: both neighbors are at their cutoffs.
    expect(own(106_600).amount).toBe(Math.round((10_226 + 16_409) / 2));
    expect(own(106_601).amount).toBe((15_600 + 23_400) / 2);
    expect([own(106_600).band, own(106_601).band]).toEqual(['subsidized', 'unsubsidized']);
    // 250% of the guideline is $66,625: two adults at $52,875 (6,260.48) and four people at $80,375 (10,383.56).
    expect(own(66_625).amount).toBe(8_322);
    // Both neighbors print $0 at 184% of the guideline; a same-income midpoint of two and four would not be $0.
    expect(own(49_000)).toEqual({ amount: 0, basis: 'midpoint', band: 'zero' });
    expect(own(0).amount).toBe(0);
    expect(own(66_625).basis).toBe('midpoint');
  });

  it('uses the four-person premium for a larger household that buys its own plan, with out of pocket for each person', () => {
    const own = (size: number, income: number) => statusQuo('own', 'none', size, income);
    // Where the memo prints $0 for four people, a larger household is $0 too.
    expect([own(5, 0), own(8, 50_000), own(6, 60_000)]).toEqual([0, 0, 0].map(() => ({ amount: 0, basis: 'larger', band: 'zero' })));
    // $90,000: Figure AS13's 8,415 plus $900 a person. Five: 12,915. Eight: 15,615.
    expect([own(5, 90_000), own(8, 90_000)].map(({ amount, band }) => [amount, band]))
      .toEqual([[12_915, 'subsidized'], [15_615, 'subsidized']]);
    // From $60,000 (0) to $70,000 (5,075 + 4,500 = 9,575 for five): nine tenths of the way is 8,617.50.
    expect([own(5, 69_000).amount, own(5, 69_000).band]).toEqual([8_618, 'rising']);
    // The subsidy cutoff stays at four people's $128,600: 12,809 + 4,500, then 19,800 + 4,500.
    expect([own(5, 128_600), own(5, 128_601)].map(({ amount, band }) => [amount, band]))
      .toEqual([[17_309, 'subsidized'], [24_300, 'unsubsidized']]);
    expect([6, 7, 8].map(size => own(size, 300_000).amount)).toEqual([25_200, 26_100, 27_000]);
  });

  it('gives $4,800 for one person on Medicare and $9,600 for two or more', () => {
    const medicare = (size: number) => statusQuo('medicare', 'none', size, 75_000);
    expect([1, 2, 3, 4, 5].map(size => medicare(size).amount)).toEqual([4_800, 9_600, 9_600, 9_600, 9_600]);
    expect([1, 2, 3].map(size => medicare(size).basis)).toEqual(['memo', 'report', 'as-couple']);
    // Medicare does not follow income or the employer.
    expect(statusQuo('medicare', 'public', 1, 0).amount).toBe(4_800);
  });

  it('gives $0 for the Oregon Health Plan and for no insurance', () => {
    for (const coverage of ['ohp', 'none'] as const) {
      for (const size of [1, 2, 3, 4, 5]) {
        expect(statusQuo(coverage, 'private', size, 85_000)).toEqual({ amount: 0, basis: 'none' });
      }
    }
  });

  it('returns whole dollars that never go down as income goes up', () => {
    for (const size of [1, 2, 3, 4, 5, 6, 7, 8]) {
      let before = 0;
      for (let income = 0; income <= 300_000; income += 250) {
        const { amount } = statusQuo('own', 'none', size, income);
        expect(Number.isInteger(amount) && amount >= before).toBe(true);
        before = amount;
      }
    }
  });
});
