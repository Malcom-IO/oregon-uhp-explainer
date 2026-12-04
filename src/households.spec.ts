// @vitest-environment happy-dom
/**
 * The published types (oregon-uhp-households.d.ts, shipped as households.d.ts) must describe
 * the real module: a field added, removed or retyped on one side only is a type error here,
 * caught by `npm run typecheck`.
 */
import type * as Published from './oregon-uhp-households';
import * as actual from './households';
import { version as packageVersion } from '../package.json';
import { SNAPSHOT } from './edition';
import { HOUSEHOLD_ROWS } from './model/uhp-households';
import { MODELS } from './model/uhp-model';
import { blocks } from './site/blocks';

function render(name: string): HTMLElement {
  const host = document.createElement('div');
  host.innerHTML = blocks[name]();
  return host;
}

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
const same = <T extends true>(value: T) => value;

same<Equal<Published.ExampleHousehold, actual.ExampleHousehold>>(true);
same<Equal<typeof Published.exampleHouseholds, typeof actual.exampleHouseholds>>(true);
same<Equal<typeof Published.examplePrivateRate, typeof actual.examplePrivateRate>>(true);
same<Equal<typeof Published.version, typeof actual.version>>(true);
same<Equal<typeof Published.snapshot, typeof actual.snapshot>>(true);
// Nothing is exported on one side only.
same<Equal<keyof typeof Published, keyof typeof actual>>(true);

describe('the example households as data', () => {
  it('exports the table\'s twelve rows, in its order', () => {
    expect(actual.exampleHouseholds).toHaveLength(12);
    expect(actual.exampleHouseholds.map((h) => `${h.who}, ${h.income}`)).toEqual(HOUSEHOLD_ROWS.map((r) => `${r.who}, ${r.income}`));
  });

  // Pinned, not derived: a wrong figure in the model fails here as it would on the page.
  it('carries what each household pays today and where that is printed', () => {
    expect(actual.exampleHouseholds.map((h) => [h.now, h.sourceLabel])).toEqual([
      [2_350, 'Figure AS5'], [620, 'Table R13'], [6_900, 'Table R11'], [4_700, 'Table R12'], [9_600, 'Table R14'],
      [10_600, 'Figure AS15'], [10_600, 'Figure AS15'], [3_800, 'Our sum from Figure AS16'], [10_600, 'Figure AS15'],
      [23_400, 'Figure AS14'], [23_400, 'Figure AS14'], [23_400, 'Figure AS14'],
    ]);
    expect(actual.exampleHouseholds.map((h) => h.wages)).toEqual([42_300, 73_300, 0, 80_000, 0, 65_000, 99_000, 99_000, 180_000, 0, 0, 0]);
    expect(actual.exampleHouseholds.map((h) => h.employer)).toEqual([
      'private', 'public', 'none', 'private', 'none', 'private', 'private', 'public', 'private', 'none', 'none', 'none',
    ]);
    expect(actual.exampleHouseholds.map((h) => h.coverage)).toEqual([
      'employer', 'employer', 'own', 'employer', 'medicare', 'employer', 'employer', 'employer', 'employer', 'own', 'own', 'own',
    ]);
  });

  it('carries five contributions a row: the Board\'s Table R12 couple, to the dollar', () => {
    expect(MODELS).toHaveLength(5);
    for (const h of actual.exampleHouseholds) expect(h.contributions).toHaveLength(5);
    const couple = actual.exampleHouseholds.find((h) => h.sourceLabel === 'Table R12')!;
    expect(couple.contributions.map(Math.round)).toEqual([2_032, 1_427, 3_208, 557, 2_263]);
    expect(actual.examplePrivateRate).toBe(0.09);
  });

  it('says the same as the table on the page, cell for cell', () => {
    const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
    const rows = [...render('households-table').querySelectorAll('tbody tr')];
    expect(rows).toHaveLength(actual.exampleHouseholds.length);
    rows.forEach((tr, i) => {
      const h = actual.exampleHouseholds[i];
      const cells = [...tr.querySelectorAll('td')];
      expect(tr.querySelector('th')!.textContent!.startsWith(`${h.who}, ${usd.format(h.income)}${h.detail}`)).toBe(true);
      expect(cells[0].textContent).toBe(`${usd.format(h.now)}Source: ${h.sourceLabel}`);
      // Each cell ends with its amount, after the words that compare it with today.
      h.contributions.forEach((amount, m) => expect(cells[m + 1].textContent).toMatch(new RegExp(`(^|[^\\d$,])\\${usd.format(amount)}$`)));
    });
  });

  it('cannot be changed by a site that imports it', () => {
    expect(Object.isFrozen(actual.exampleHouseholds)).toBe(true);
    expect(Object.isFrozen(actual.exampleHouseholds[0])).toBe(true);
    expect(Object.isFrozen(actual.exampleHouseholds[0].contributions)).toBe(true);
    expect(actual.exampleHouseholds[0].contributions).not.toBe(HOUSEHOLD_ROWS[0].models);
  });

  it('names the package version and the source snapshot', () => {
    expect(actual.version).toBe(packageVersion);
    expect(actual.snapshot).toBe(SNAPSHOT);
  });
});
