// @vitest-environment happy-dom
import page from '../../compare/index.html?raw';
import docs from '../../docs/compare.md?raw';
import sources from '../../SOURCES.md?raw';
import { MODELS, bill, contribution } from '../model/uhp-model';
import { renderBlocks } from '../site/blocks';
import { NEW_ISSUE_URL } from '../site/issue';
import { ANNOUNCE_DELAY, ANNOUNCE_LINGER } from '../widget/dom';
import { CHECKS, band, measured } from './checks';
import { APPENDIX_2022, DISTRIBUTIONS, WAGE_BASE_2022 } from './distribution';
import { LRO_2032 } from './lro';
import { start } from './main';
import { FITTED_GROUP, GROUPS, GROUP_FLOORS, GROUP_OF, NONFILERS, POPULATION, groupOf } from './population';
import { GROUP_FLOORS_2026, INDEX, RATE_MARKS, RATE_SCALE, START, groupOf2026, lowestFifthBothWays, owingNothingBelowBoard, top1Start } from './render';

/** Text with every run of white space as one space, so a sentence wrapped across lines still matches. */
const flat = (text: string) => text.replace(/\s+/g, ' ');

describe('the 2022 population', () => {
  const { weight, size, nonfiler } = POPULATION;
  it("holds every Oregon return in the IRS table, and the Board's residents on no return", () => {
    let returns = 0, people = 0;
    weight.forEach((w, i) => { if (!nonfiler[i]) { returns += w; people += w * size[i]; } });
    expect(returns).toBeCloseTo(2_030_990, -1); // N1, AGI_STUB 1–10
    // N2 is 3,622,290. A few low brackets count fewer people than one per single return and
    // two per joint return; the population cannot go below that, so it holds a little more.
    expect(people / 3_622_290 - 1).toBeGreaterThanOrEqual(0);
    expect(people / 3_622_290 - 1).toBeLessThan(0.01);
    expect(weight.reduce((a, b, i) => a + (nonfiler[i] ? b : 0), 0)).toBe(NONFILERS);
    expect([...size].every((s) => s >= 1 && s <= 5)).toBe(true);
  });

  it('splits people, not returns, into the groups, residents on no return in the lowest', () => {
    const people = GROUPS.map(() => 0);
    weight.forEach((w, i) => { people[GROUP_OF[i]] += w * size[i]; });
    const total = people.reduce((a, b) => a + b, 0);
    // Each fifth holds a fifth of the people, give or take one point's lumpiness at the edges.
    [0, 1, 2, 3].forEach((k) => expect(people[k] / total, GROUPS[k].label).toBeCloseTo(0.2, 1));
    expect(GROUP_OF[nonfiler.indexOf(1)]).toBe(0);
  });

  it('places an income exactly on a group\'s starting point in that group, and one just under it in the group below', () => {
    expect(GROUP_FLOORS).toHaveLength(GROUPS.length);
    GROUP_FLOORS.forEach((floor, k) => {
      if (k === 0) return;
      expect(floor, GROUPS[k].label).toBeGreaterThan(GROUP_FLOORS[k - 1]);
      // In 2022 dollars, and in the 2026 dollars the page prints and the reader types.
      expect(groupOf(floor), GROUPS[k].label).toBe(k);
      expect(groupOf(floor - 0.01), GROUPS[k].label).toBe(k - 1);
      expect(groupOf2026(GROUP_FLOORS_2026[k]), GROUPS[k].label).toBe(k);
      expect(groupOf2026(GROUP_FLOORS_2026[k] - 0.01), GROUPS[k].label).toBe(k - 1);
    });
    expect(GROUP_FLOORS_2026[7]).toBe(GROUP_FLOORS[7] * INDEX);
    expect(groupOf(-5_000)).toBe(0);
    expect(groupOf(0)).toBe(0);
    expect(groupOf(1e9)).toBe(GROUPS.length - 1);
    // The start the page prints for the top 1%, "about $720,000", is itself in the top 1%.
    expect(groupOf2026(Number(top1Start().replace(/[$,]/g, '')))).toBe(7);
  });
});

describe('returns reporting a loss', () => {
  const { income, wages, size, weight } = POPULATION;
  const loss = [...income.keys()].filter((i) => income[i] < 0);

  it('are all in the lowest fifth, whose income would be below zero with the losses subtracted', () => {
    expect(loss.length).toBeGreaterThan(0);
    expect(loss.every((i) => GROUP_OF[i] === 0)).toBe(true);
    expect(loss.reduce((n, i) => n + weight[i], 0)).toBeCloseTo(32_780, 0); // IRS bracket 1
    for (const d of DISTRIBUTIONS) expect(d.lowestFifthNetIncome).toBeLessThan(0);
  });

  it('count as no income, with the payroll tax on their wages included; the rate without them is worked out both ways', () => {
    for (const d of DISTRIBUTIONS) {
      const perWage = (APPENDIX_2022[Number(d.model.id)].ept * 1e6) / WAGE_BASE_2022;
      // The lowest fifth again, from the population, with and without the loss returns.
      let inc = 0, taxes = 0, lossTaxes = 0;
      income.forEach((x, i) => {
        if (GROUP_OF[i] !== 0) return;
        const t = (contribution(d.model, x * INDEX, wages[i] * INDEX, size[i], perWage) / INDEX + perWage * wages[i]) * weight[i];
        inc += Math.max(0, x) * weight[i];
        taxes += t;
        if (x < 0) lossTaxes += t;
      });
      expect(lossTaxes, `Model ${d.model.id}`).toBeGreaterThan(0);
      expect(d.lowestFifth.asCounted, `Model ${d.model.id}`).toBe(d.byFifth[0]);
      expect(d.lowestFifth.asCounted, `Model ${d.model.id}`).toBeCloseTo(taxes / inc, 10);
      expect(d.lowestFifth.withoutLossReturns, `Model ${d.model.id}`).toBeCloseTo((taxes - lossTaxes) / inc, 10);
      // The choice moves the lowest fifth by more than two points: it is not a rounding matter.
      expect(d.lowestFifth.asCounted - d.lowestFifth.withoutLossReturns).toBeGreaterThan(0.02);
    }
  });

  it('are stated with both figures on the page and in docs/compare.md, as the code computes them', () => {
    const bothWays = lowestFifthBothWays();
    expect(bothWays).toMatch(/^\d+\.\d% rather than \d+\.\d% under Model 1 \(the Board publishes \d+\.\d%\)/);
    expect(flat(docs)).toContain(bothWays);
    expect(flat(renderBlocks(page))).toContain(bothWays);
  });
});

describe("who pays, against the Board's published 2022 figures", () => {
  for (const c of CHECKS) {
    it(`${c.label}: every model within ${band(c)}`, () => {
      for (const d of DISTRIBUTIONS) {
        const diff = c.diff(d);
        expect(diff, `Model ${d.model.id}`).toBeGreaterThanOrEqual(c.lo);
        expect(diff, `Model ${d.model.id}`).toBeLessThanOrEqual(c.hi);
      }
    });
  }

  it('lists the same bands and the same measured differences in docs/compare.md', () => {
    for (const c of CHECKS) expect(docs, c.label).toContain(`| ${c.label} | ${c.source} | ${band(c)} | ${measured(c)} |`);
    expect(docs.match(/^\| .* \| .* points? to .* \|$|^\| .*% to .*% \|$/gm)).toHaveLength(CHECKS.length);
  });

  it('says how far the share of returns owing nothing falls below the Board\'s, on the page and in the docs', () => {
    const gaps = DISTRIBUTIONS.map((d) => (d.model.published!.returnsOwingNothing - d.owesNothing) * 100);
    const stated = `by ${Math.min(...gaps).toFixed(1)} to ${Math.max(...gaps).toFixed(1)} percentage points`;
    expect(owingNothingBelowBoard()).toBe(stated);
    expect(Math.min(...gaps)).toBeGreaterThan(0);
    expect(flat(docs)).toContain(stated);
    expect(flat(renderBlocks(page))).toContain(`${stated} depending on the model`);
  });
});

describe("the LRO's 2032 projections", () => {
  it("are the figures printed in the final report's Table R4", () => {
    // Households, employers, CIT/CET + CAT + lodging, and the printed total, Models 1–5.
    expect(Object.values(LRO_2032).map((p) => [p.hhcc, p.ept, Number(p.business.toFixed(2)), p.total])).toEqual([
      [18.2, 15.1, 1.55, 34.85],
      [14.0, 19.2, 1.54, 34.74],
      [14.1, 19.2, 1.54, 34.84],
      [14.1, 19.2, 1.54, 34.84],
      [14.1, 19.2, 1.54, 34.84],
    ]);
    for (const p of Object.values(LRO_2032)) expect(p.hhcc + p.ept + p.business).toBeCloseTo(p.total, 2);
  });
});

describe('the comparison page', () => {
  const built = renderBlocks(page);
  const body = built.slice(built.indexOf('<body>') + 6, built.indexOf('</body>')).replace(/<script[^>]*><\/script>/g, '');
  const usd = (v: number) => '$' + Math.round(v).toLocaleString('en-US');
  /** The Board's example household: $85,000 of income, $80,000 of it wages, two people, an $8.5 million private payroll. */
  const EXAMPLE = ['$2,018', '$1,413', '$3,208', '$543', '$2,263'];
  /** The same household with all $85,000 counted as wages: what the page showed before it took wages. */
  const ALL_WAGES = ['$1,792', '$1,187', '$3,208', '$317', '$2,263'];
  const yours = () => MODELS.map((m) => document.querySelector(`[data-cmp-you="${m.id}"]`)!.textContent);
  const field = (name: string) => document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
  const type = (text: string, name = 'income') => {
    const input = field(name);
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return input;
  };
  const choose = (name: string, value: string) => {
    const select = document.querySelector<HTMLSelectElement>(`select[name="${name}"]`)!;
    select.value = value;
    select.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const whoModels = () => [...document.querySelectorAll<HTMLElement>('[data-cmp-who] [data-cmp-who-model]')];
  const showing = () => whoModels().filter((el) => !el.hidden);

  describe("the Board's example household", () => {
    it('comes to fixed amounts under the calculator\'s engine, Model 1 at $2,018', () => {
      // Pinned here, apart from the engine: a change to either shows up as a difference.
      expect(MODELS.map((m) => usd(bill(m, 85_000, 2, 'private', 8_500_000, 80_000).household))).toEqual(EXAMPLE);
      expect(MODELS.map((m) => usd(bill(m, 85_000, 2, 'private', 8_500_000).household))).toEqual(ALL_WAGES);
      expect(START).toEqual({ income: 85_000, wages: 80_000, size: 2, employer: 'private' });
    });
  });

  describe('without scripts', () => {
    beforeEach(() => { document.body.innerHTML = body; });

    it("shows every figure for the Board's example household, and hides the parts that need scripts", () => {
      expect(yours()).toEqual(EXAMPLE);
      expect(document.querySelectorAll('.xp-cmp-model')).toHaveLength(5);
      expect(document.querySelector<HTMLFormElement>('[data-cmp-form]')!.hidden).toBe(true);
      expect(document.querySelector<HTMLElement>('[data-cmp-picker]')!.hidden).toBe(true);
      const said = flat(document.querySelector('[data-cmp-static]')!.textContent!);
      expect(said).toContain('$85,000 of income, $80,000 of it wages, two people, and a private employer with an $8.5 million payroll');
    });

    it('states the fixed payroll beside the form, and holds the example in the form the script reads', () => {
      expect(flat(document.querySelector('#you .xp-note')!.textContent!)).toContain('this page always assumes an $8.5 million payroll');
      expect(field('income').value).toBe('85,000');
      expect(field('wages').value).toBe('80,000');
      expect(document.querySelector<HTMLSelectElement>('select[name="size"]')!.value).toBe(String(START.size));
      expect(document.querySelector<HTMLSelectElement>('select[name="employer"]')!.value).toBe(START.employer);
    });

    it('gives each "who pays" link its own model\'s chart and table to go to', () => {
      const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-cmp-show]')];
      expect(links.map((a) => a.getAttribute('href'))).toEqual(MODELS.map((m) => `#who-pays-model-${m.id}`));
      expect(showing()).toHaveLength(5);
      links.forEach((a, i) => {
        const target = document.querySelector(a.getAttribute('href')!)!;
        const id = MODELS[i].id;
        expect(target.querySelector('h3')!.textContent).toContain(`Model ${id}: ${MODELS[i].name}`);
        expect(target.querySelector('caption')!.textContent).toContain(`Model ${id}:`);
        expect(target.querySelector('svg')!.getAttribute('aria-label')).toContain(`Model ${id}:`);
        expect(target.querySelectorAll('tbody tr')).toHaveLength(10);
        // The example household is marked in every model's chart and table.
        expect(target.querySelector('.xp-cmp-row-me')!.textContent).toContain('(you)');
      });
    });

    it('says at each chart what it measures and on what basis', () => {
      for (const row of document.querySelectorAll('.xp-cmp-model')) {
        expect(row.querySelector('.xp-cmp-owed')!.textContent).toContain('a year for you: estimated household contribution, 2026 dollars');
        expect(row.querySelector('.xp-cmp-total')!.textContent).toContain('statewide in 2032, preliminary projection');
        const drawn = row.querySelector('.xp-cmp-bar')!.getAttribute('aria-label')!;
        expect(drawn).toContain('preliminary projection for 2032, statewide');
        expect(drawn).toContain('business taxes other than the payroll tax');
      }
      const legend = flat(document.querySelector('#models .xp-legend')!.textContent!);
      expect(legend).toContain('Business taxes other than the payroll tax');
      expect(document.querySelector('#models .xp-legend')!.hasAttribute('aria-hidden')).toBe(false);
      expect(document.querySelector('#cmp-models-caption')!.textContent).toContain('preliminary projections');
      expect([...document.querySelectorAll('#models thead th')].map((th) => th.textContent)).toContain('Business taxes other than the payroll tax');
      for (const el of whoModels()) {
        expect(el.querySelector('h3')!.textContent).toContain('New taxes as a share of income, from 2022 Oregon tax returns');
        expect(el.querySelector('caption')!.textContent).toContain('from 2022 Oregon tax returns');
      }
    });

    it('draws a rate at the same height under every model, with the same shares marked', () => {
      const num = (el: Element, name: string) => Number(el.getAttribute(name));
      const charts = whoModels().map((el) => el.querySelector('svg')!);
      // The marked shares sit at the same heights in all five charts, labeled.
      const marks = charts.map((svg) => [...svg.querySelectorAll('[data-cmp-mark]')].map((l) => `${l.getAttribute('data-cmp-mark')} at ${l.getAttribute('y1')}`));
      expect(marks[0]).toHaveLength(RATE_MARKS.length);
      for (const m of marks) expect(m).toEqual(marks[0]);
      expect([...charts[0].querySelectorAll('.xp-cmp-tick')].map((t) => t.textContent)).toEqual(['5%', '10%', '15%']);
      const [five, ten] = [...charts[0].querySelectorAll('[data-cmp-mark]')].map((l) => num(l, 'y1'));
      const perPoint = (five - ten) / 5; // drawn units for one percentage point, from positions rounded to a tenth

      // The lowest fifth's payroll tax share is the same in Models 3 and 4, whose tallest bars
      // differ (13.2% and 15.2%): the same share must be the same height in both.
      const [m3, m4] = [DISTRIBUTIONS[2], DISTRIBUTIONS[3]];
      expect(m3.ept[0]).toBe(m4.ept[0]);
      expect(Math.max(...m3.hhcc.map((v, k) => v + m3.ept[k]))).not.toBeCloseTo(Math.max(...m4.hhcc.map((v, k) => v + m4.ept[k])), 2);
      const lowestEpt = (svg: Element) => num(svg.querySelector('rect[fill="var(--_series-2)"]')!, 'height');
      expect(lowestEpt(charts[2])).toBe(lowestEpt(charts[3]));

      // Every bar, every model: drawn height, printed value and table cell agree, on the one scale.
      whoModels().forEach((el, i) => {
        const d = DISTRIBUTIONS[i];
        const rates = [...d.hhcc.slice(0, 4), d.topFifth.hhcc, ...d.hhcc.slice(4)];
        const drawn = [...el.querySelectorAll('rect[data-cmp-bar="hhcc"]')];
        const printed = [...el.querySelectorAll('[data-cmp-value]')].map((t) => t.textContent);
        const cells = [...el.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td:last-child')!.textContent);
        expect(drawn).toHaveLength(10);
        drawn.forEach((rect, k) => expect(Math.abs(num(rect, 'height') - rates[k] * 100 * perPoint), `Model ${d.model.id}, bar ${k}`).toBeLessThan(0.3));
        expect(printed).toEqual(cells);
        for (const k of d.hhcc.keys()) expect(d.hhcc[k] + d.ept[k], `Model ${d.model.id}`).toBeLessThan(RATE_SCALE);
      });
    });

    it('marks the top 0.1% as estimated, at each chart and in each table', () => {
      expect(GROUPS[FITTED_GROUP].label).toBe('Top 0.1%');
      for (const el of whoModels()) {
        const labels = [...el.querySelectorAll('svg text')].map((t) => t.textContent);
        expect(labels.indexOf('estimated')).toBe(labels.indexOf('Top 0.1') + 1);
        expect(labels.filter((t) => t === 'estimated')).toHaveLength(1);
        expect(el.querySelector('svg')!.getAttribute('aria-label')).toContain('The top 0.1% is estimated from a fitted curve.');
        const heads = [...el.querySelectorAll('tbody th')].map((th) => th.textContent!);
        expect(heads.filter((t) => t.includes('estimated'))).toEqual([expect.stringContaining('Top 0.1% (estimated from a fitted curve)')]);
      }
      expect(flat(document.querySelector('#who-pays')!.textContent!)).toContain('incomes inside that group follow a fitted curve (our method)');
    });

    it('links its method notes to the report, the IRS table and the measured comparison, at the addresses in SOURCES.md', () => {
      const hrefs = [...document.querySelectorAll<HTMLAnchorElement>('#about a')].map((a) => a.getAttribute('href')!);
      const brief = 'https://www.oregon.gov/uhpgb/Documents/reports/2026-UHPGB-legislature-report/2026-report.pdf';
      const irs = 'https://www.irs.gov/pub/irs-soi/22in55cmcsv.csv';
      expect(hrefs).toEqual(expect.arrayContaining([brief, irs, 'https://github.com/Malcom-IO/oregon-uhp-explainer/blob/main/docs/compare.md']));
      for (const url of [brief, irs]) expect(sources).toContain(`(${url})`);
      // The note under the bars cites the brief as a link too.
      expect([...document.querySelectorAll('#models a')].map((a) => a.getAttribute('href'))).toContain(brief);
    });

    it('sends corrections to the project\'s issue form, the only issues address on the page and in its docs', () => {
      const issues = /https:\/\/github\.com\/Malcom-IO\/oregon-uhp-explainer\/issues[^"\s)]*/g;
      const onPage = built.match(issues) ?? [];
      expect(onPage.length).toBeGreaterThan(0);
      for (const link of [...onPage, ...(docs.match(issues) ?? [])]) expect(link).toBe(NEW_ISSUE_URL);
    });
  });

  describe('opened by a link to one model’s chart', () => {
    afterEach(() => { window.location.hash = ''; });

    it('shows that model, not the starting one, so the link does not land on a hidden chart', () => {
      window.location.hash = '#who-pays-model-4';
      document.body.innerHTML = body;
      start(document);
      expect(showing().map((el) => el.id)).toEqual(['who-pays-model-4']);
      // A later change of the address is followed too, and an address that names no model changes nothing.
      window.location.hash = '#who-pays-model-1';
      window.dispatchEvent(new Event('hashchange'));
      expect(showing().map((el) => el.id)).toEqual(['who-pays-model-1']);
      window.location.hash = '#who-pays-model-9';
      window.dispatchEvent(new Event('hashchange'));
      expect(showing().map((el) => el.id)).toEqual(['who-pays-model-1']);
    });
  });

  describe('with scripts', () => {
    beforeEach(() => { document.body.innerHTML = body; start(document); });

    it("shows the form and opens on the Board's example, the same amounts as without scripts and as the calculator's engine", () => {
      expect(document.querySelector<HTMLFormElement>('[data-cmp-form]')!.hidden).toBe(false);
      expect(document.querySelector('[data-cmp-static]')!.hasAttribute('hidden')).toBe(true);
      expect(yours()).toEqual(EXAMPLE);
      expect(yours()).toEqual(MODELS.map((m) => usd(bill(m, START.income, START.size, START.employer, 8_500_000, START.wages).household)));
    });

    it('reads wages as the calculator does: blank counts all income as wages, and wages above the income are accepted', () => {
      type('', 'wages');
      expect(yours()).toEqual(ALL_WAGES);
      // A year with a loss can leave income below wages; the page does not refuse it.
      const input = type('90,000', 'wages');
      expect(yours()).toEqual(MODELS.map((m) => usd(bill(m, 85_000, 2, 'private', 8_500_000, 90_000).household)));
      expect(yours()[0]).not.toBe(ALL_WAGES[0]);
      expect(input.getAttribute('aria-invalid')).toBe('false');
      expect(document.querySelector<HTMLElement>('[data-cmp-wages-error]')!.hidden).toBe(true);
    });

    it('refuses wages it cannot read, and sets them aside when there is no employer', () => {
      const input = type('80.000', 'wages');
      expect(yours()).toEqual(['—', '—', '—', '—', '—']);
      expect(document.querySelector<HTMLElement>('[data-cmp-wages-error]')!.hidden).toBe(false);
      expect(input.getAttribute('aria-describedby')).toBe('cmp-wages-error');
      expect(field('income').getAttribute('aria-invalid')).toBe('false');
      // The income is still readable, so the household keeps its place in the chart.
      expect(document.querySelector('[data-cmp-who] .xp-cmp-row-me')).not.toBeNull();

      choose('employer', 'none');
      expect(input.disabled).toBe(true);
      expect(input.closest('label')!.hidden).toBe(true);
      expect(document.querySelector<HTMLElement>('[data-cmp-wages-error]')!.hidden).toBe(true);
      expect(input.hasAttribute('aria-describedby')).toBe(false);
      expect(yours()).toEqual(MODELS.map((m) => usd(bill(m, 85_000, 2, 'none').household)));

      choose('employer', 'public');
      expect(input.disabled).toBe(false);
      expect(input.closest('label')!.hidden).toBe(false);
      expect(yours()).toEqual(['—', '—', '—', '—', '—']);
      type('80,000', 'wages');
      expect(yours()).toEqual(MODELS.map((m) => usd(bill(m, 85_000, 2, 'public', 0, 80_000).household)));
    });

    it('reads "$150,000", and refuses "150.000" with a message described only while it shows', () => {
      let input = type('$150,000');
      expect(yours()[1]).toBe(usd(bill(MODELS[1], 150_000, 2, 'private', 8_500_000, 80_000).household));
      expect(input.hasAttribute('aria-describedby')).toBe(false);
      input = type('150.000');
      expect(document.querySelector<HTMLElement>('[data-cmp-error]')!.hidden).toBe(false);
      expect(input.getAttribute('aria-describedby')).toBe('cmp-income-error');
      expect(yours()[1]).toBe('—');
      // No household, so no "you" in the chart or table.
      expect(document.querySelector('[data-cmp-who] .xp-cmp-me, [data-cmp-who] .xp-cmp-row-me')).toBeNull();
    });

    it('keeps its live region visually hidden with the site’s own class', () => {
      const live = document.querySelector('[role="status"]')!;
      expect(live.className).toBe('xp-vh');
    });

    it('names each "who pays" link for its model, and following one shows that model alone and focuses the chart heading', () => {
      const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-cmp-show]')];
      expect(new Set(links.map((a) => a.textContent)).size).toBe(5);
      // One model at a time; the others stay in the page, hidden.
      expect(whoModels()).toHaveLength(5);
      expect(showing().map((el) => el.dataset['cmpWhoModel'])).toEqual(['2']);
      links[3].click();
      expect(showing().map((el) => el.dataset['cmpWhoModel'])).toEqual(['4']);
      expect(showing()[0].querySelector('caption')!.textContent).toContain('Model 4');
      expect(showing()[0].querySelectorAll('tbody tr')).toHaveLength(10);
      expect(document.activeElement?.id).toBe('who-pays-title');
      const pressed = [...document.querySelectorAll('[data-cmp-picker] button')].map((b) => b.getAttribute('aria-pressed'));
      expect(pressed).toEqual(['false', 'false', 'false', 'true', 'false']);
    });
  });

  describe('what it announces', () => {
    const live = () => document.querySelector('[role="status"]')!;
    /** Each new thing the live region says while `ms` pass, in order. Text already there is not new. */
    const heard = (ms: number) => {
      const said: string[] = [];
      let last = live().textContent!;
      for (let t = 0; t < ms; t += 50) {
        vi.advanceTimersByTime(50);
        const now = live().textContent!;
        if (now && now !== last) said.push(now);
        last = now;
      }
      return said;
    };
    beforeEach(() => { vi.useFakeTimers(); document.body.innerHTML = body; start(document); });
    afterEach(() => { vi.useRealTimers(); });

    it('says nothing at load, and a result once typing pauses', () => {
      expect(heard(ANNOUNCE_DELAY * 3)).toEqual([]);
      type('150000');
      const said = heard(ANNOUNCE_DELAY + 100);
      expect(said).toHaveLength(1);
      expect(said[0]).toMatch(/^A year for you: Model 1, \$[\d,]+; Model 2, /);
    });

    it('does not announce results after the entry stops being readable, and says the entry cannot be read', () => {
      type('150000');
      vi.advanceTimersByTime(100);
      type('150.000');
      expect(yours()).toEqual(['—', '—', '—', '—', '—']);
      // Long enough for anything still waiting to be said, and for it to clear.
      const said = heard(ANNOUNCE_DELAY + ANNOUNCE_LINGER + 1000);
      expect(said).toEqual(['No figures to show. Type an income in dollars, like 85000 or 85,000.']);
      expect(said.join(' ')).not.toContain('A year for you');
      expect(live().textContent).toBe('');
    });

    it('announces once when the entry is readable again, even if it is the amount announced before', () => {
      type('150000');
      const first = heard(ANNOUNCE_DELAY + 100);
      expect(first).toHaveLength(1);
      type('150.000');
      expect(heard(ANNOUNCE_DELAY + 100)).toEqual(['No figures to show. Type an income in dollars, like 85000 or 85,000.']);
      type('150000');
      const again = heard(ANNOUNCE_DELAY + ANNOUNCE_LINGER + 1000);
      expect(again).toEqual(first);
    });

    it('drops a waiting wages message when the wages are fixed before it is said', () => {
      type('80.000', 'wages');
      vi.advanceTimersByTime(100);
      type('80,000', 'wages');
      // Back to the amounts already known at load: nothing new to say, and no stale error.
      expect(heard(ANNOUNCE_DELAY + ANNOUNCE_LINGER + 1000)).toEqual([]);
    });
  });
});
