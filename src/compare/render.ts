/**
 * The comparison page's figures as HTML. The build writes them into the page through
 * `uhp:` markers (src/site/blocks.ts), so the page reads complete without scripts; the
 * page's script (main.ts) redraws them with the reader's household and model.
 */
import { MODELS, bill } from '../model/uhp-model';
import type { EmployerKind } from '../model/uhp-model';
import { INDEX_2022_TO_2026 } from '../model/proposals/uhpgb-2026-12';
import { REVENUE_TARGET } from '../model/uhp-statewide';
import { bn, esc, pct1, usd } from '../site/format';
import { CHECKS, measured, owingNothingGap } from './checks';
import type { Distribution } from './distribution';
import { DISTRIBUTIONS } from './distribution';
import { LRO_2032 } from './lro';
import { FITTED_GROUP, GROUPS, GROUP_FLOORS, groupAt } from './population';

/** 2022 dollars to 2026 dollars, as the model brings its fixed brackets forward. */
export const INDEX = INDEX_2022_TO_2026.to / INDEX_2022_TO_2026.from;
/** The Board's example employer: an $8.5 million payroll (report Table R12). The page assumes it for every private employer. */
export const EXAMPLE_PAYROLL = 8_500_000;

/**
 * The household the page opens with: the Board's example couple, $85,000 of income of
 * which $80,000 is wages from a private employer with the example payroll.
 */
export const START = { income: 85_000, wages: 80_000, size: 2, employer: 'private' as EmployerKind };
/** The model the who-pays chart opens with when scripts run. */
export const START_MODEL = 2;

const SERIES = ['var(--_series-1)', 'var(--_series-2)', 'var(--_series-3)'];
/** Bars share one scale, in $ billions, a little past the larger need. */
const SCALE = 42;
const at = (billions: number) => `${((billions / SCALE) * 100).toFixed(2)}%`;

/**
 * What a household owes under each model, in model order. `wages` is the part of income
 * paid by the employer, as in the calculator: left out, all income counts as wages. A
 * private employer always has the Board's example payroll.
 */
export function owed(income: number, size: number, employer: EmployerKind, wages?: number): number[] {
  return MODELS.map((m) => bill(m, income, size, employer, employer === 'private' ? EXAMPLE_PAYROLL : 0, wages).household);
}

/** Where each income group starts, in 2026 dollars. */
export const GROUP_FLOORS_2026: readonly number[] = GROUP_FLOORS.map((floor) => floor * INDEX);

/** The group a 2026 income falls in: an income exactly on a group's start is in that group. */
export const groupOf2026 = (income: number) => groupAt(income, GROUP_FLOORS_2026);

// ---------------------------------------------------------------- the five models

/** One row per model: its LRO projection against the needs, and what the household owes (null: no valid income). */
export function modelRows(yours: readonly (number | null)[]): string {
  const marks = [
    { v: REVENUE_TARGET.board, label: `${bn(REVENUE_TARGET.board)} Board` },
    { v: REVENUE_TARGET.best, label: `${bn(REVENUE_TARGET.best)} Milliman` },
  ];
  return MODELS.map((m, i) => {
    const p = LRO_2032[Number(m.id)];
    const label = `Model ${m.id}, preliminary projection for 2032, statewide: ${bn(p.total)} in all. Household contributions ${bn(p.hhcc)}, employer payroll tax ${bn(p.ept)}, business taxes other than the payroll tax ${bn(p.business)}.`;
    const you = yours[i];
    return `<div class="xp-cmp-model">
      <div class="xp-cmp-name"><h3>Model ${esc(m.id)}</h3><p>${esc(m.name)}</p>
        <a class="xp-cmp-link" href="#who-pays-model-${esc(m.id)}" data-cmp-show="${esc(m.id)}">Who pays, by income<span class="xp-vh"> under Model ${esc(m.id)}</span></a></div>
      <div class="xp-cmp-bar" role="img" aria-label="${esc(label)}">
        <div class="xp-cmp-fill">${[p.hhcc, p.ept, p.business].map((v, k) => `<span style="inline-size:${at(v)};background:${SERIES[k]}"></span>`).join('')}</div>
        ${marks.map((k) => `<span class="xp-cmp-mark" style="inset-inline-start:${at(k.v)}"><span>${esc(k.label)}</span></span>`).join('')}
      </div>
      <p class="xp-cmp-total">${bn(p.total)}<span> statewide in 2032, preliminary projection</span></p>
      <p class="xp-cmp-owed"><output data-cmp-you="${esc(m.id)}">${you === null ? '—' : usd(you)}</output><span>a year for you: estimated household contribution, 2026 dollars</span></p>
    </div>`;
  }).join('');
}

/** The split behind the bars, as a table. */
export function modelsTable(): string {
  const rows = MODELS.map((m) => {
    const p = LRO_2032[Number(m.id)];
    return `<tr><th scope="row">Model ${esc(m.id)}</th><td>${bn(p.hhcc)}</td><td>${bn(p.ept)}</td><td>${bn(p.business)}</td><td>${bn(p.total)}</td></tr>`;
  }).join('');
  return `<div class="xp-scroll" role="region" tabindex="0" aria-labelledby="cmp-models-caption"><table class="xp-table">` +
    `<caption id="cmp-models-caption">What each model would raise statewide in 2032: preliminary projections by the Legislative Revenue Office, $ billions</caption>` +
    `<thead><tr><th scope="col">Model</th><th scope="col">Household contributions</th><th scope="col">Employer payroll tax</th><th scope="col">Business taxes other than the payroll tax</th><th scope="col">Total</th></tr></thead>` +
    `<tbody>${rows}</tbody></table></div>`;
}

// ---------------------------------------------------------------- who pays

/**
 * The top of the who-pays charts' scale, a share of income. Every model's chart uses it, so
 * a rate is the same height whichever model is shown. A test holds every bar below it.
 */
export const RATE_SCALE = 0.16;
/** The shares marked across each chart. */
export const RATE_MARKS: readonly number[] = [0.05, 0.1, 0.15];
/** What the who-pays figures measure, said at each chart and table. */
export const WHO_BASIS = 'new taxes as a share of income, from 2022 Oregon tax returns';

interface Bar { label: string; short: string[]; hhcc: number; ept: number; you: boolean; top?: boolean; sub?: boolean; fitted?: boolean }

/** The four lower fifths, the whole top fifth, then the top fifth's parts. `youGroup` −1: no marker. */
function bars(d: Distribution, youGroup: number): Bar[] {
  const lower = GROUPS.slice(0, 4).map((g, k) => ({ label: g.label, short: [g.short, '20%'], hhcc: d.hhcc[k], ept: d.ept[k], you: k === youGroup }));
  const top = { label: 'Top 20%', short: ['Top', '20%'], ...d.topFifth, you: youGroup >= 4, top: true };
  const parts = GROUPS.slice(4).map((g, i) => {
    const fitted = i + 4 === FITTED_GROUP;
    return { label: g.label, short: fitted ? [g.short, 'estimated'] : [g.short], hhcc: d.hhcc[i + 4], ept: d.ept[i + 4], you: i + 4 === youGroup, sub: true, fitted };
  });
  return [...lower, top, ...parts];
}

function chart(d: Distribution, youGroup: number): string {
  const list = bars(d, youGroup);
  const W = 668, H = 300, m = { l: 34, r: 6, t: 52, b: 58 }, ih = H - m.t - m.b, slot = (W - m.l - m.r) / 10.7;
  const x = (i: number) => m.l + (i < 5 ? i : i + 0.7) * slot, bw = slot * 0.68;
  // One scale for every model, not each model's own tallest bar.
  const y = (v: number) => m.t + ih - (v / RATE_SCALE) * ih, base = m.t + ih;
  const px = x(5) - slot * 0.25, pw = W - m.r - px;
  let s = `<rect class="xp-cmp-panel" x="${px.toFixed(1)}" y="4" width="${pw.toFixed(1)}" height="${H - 4}" rx="8"/>` +
    `<text class="xp-cmp-strong" x="${(px + pw / 2).toFixed(1)}" y="24" text-anchor="middle">The top 20%, broken down</text>`;
  for (const mark of RATE_MARKS) {
    s += `<line class="xp-cmp-grid" data-cmp-mark="${pct1(mark)}" x1="${m.l}" x2="${W - m.r - 6}" y1="${y(mark).toFixed(1)}" y2="${y(mark).toFixed(1)}"/>` +
      `<text class="xp-cmp-tick" x="${m.l - 5}" y="${(y(mark) + 4).toFixed(1)}" text-anchor="end">${Math.round(mark * 100)}%</text>`;
  }
  s += `<line class="xp-cmp-axis" x1="${m.l}" x2="${(px - slot * 0.25).toFixed(1)}" y1="${base}" y2="${base}"/>` +
    `<line class="xp-cmp-axis" x1="${(px + 6).toFixed(1)}" x2="${W - m.r - 6}" y1="${base}" y2="${base}"/>`;
  const topBar = list[4];
  s += `<path class="xp-cmp-link-line" d="M${(x(4) + (slot + bw) / 2).toFixed(1)} ${y(topBar.hhcc + topBar.ept).toFixed(1)} H${px.toFixed(1)}"/>`;
  list.forEach((b, i) => {
    const bx = x(i) + (slot - bw) / 2, cx = (bx + bw / 2).toFixed(1), total = b.hhcc + b.ept, f = (v: number) => v.toFixed(1);
    s += `<rect data-cmp-bar="hhcc" x="${f(bx)}" y="${f(y(b.hhcc))}" width="${f(bw)}" height="${f(base - y(b.hhcc))}" fill="${SERIES[0]}"/>`;
    s += `<rect data-cmp-bar="ept" x="${f(bx)}" y="${f(y(total))}" width="${f(bw)}" height="${f(Math.max(0, y(b.hhcc) - y(total) - 1))}" fill="${SERIES[1]}"/>`;
    if (b.top) s += `<rect class="xp-cmp-outline" x="${f(bx - 2)}" y="${f(y(total) - 2)}" width="${f(bw + 4)}" height="${f(base - y(total) + 2)}"/>`;
    s += `<text class="xp-cmp-strong" data-cmp-value x="${cx}" y="${f(y(total) - 6)}" text-anchor="middle">${pct1(total)}</text>`;
    const cls = b.you ? ' class="xp-cmp-me"' : '';
    b.short.forEach((t, j) => { s += `<text${cls} x="${cx}" y="${base + 16 + j * 14}" text-anchor="middle">${esc(t)}</text>`; });
    if (b.you) s += `<text class="xp-cmp-me" x="${cx}" y="${base + 46}" text-anchor="middle">▲ you</text>`;
  });
  // Under the four percentile ranges, clear of the second line under the top 0.1%.
  s += `<text x="${((x(5) + x(8) + slot) / 2).toFixed(1)}" y="${base + 32}" text-anchor="middle">percentiles of Oregonians</text>`;
  const label = `Model ${d.model.id}: ${WHO_BASIS}, by income group. The top 0.1% is estimated from a fitted curve. The table below has the numbers.`;
  return `<div class="xp-scroll" role="region" tabindex="0" aria-label="Who pays under Model ${esc(d.model.id)}, chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${s}</svg></div>`;
}

function table(d: Distribution, youGroup: number): string {
  const id = `cmp-table-caption-${esc(d.model.id)}`;
  const rows = bars(d, youGroup).map((b) =>
    `<tr${b.you ? ' class="xp-cmp-row-me"' : ''}><th scope="row">${b.sub ? '<span class="xp-vh">Within the top 20%: </span>' : ''}${esc(b.label)}` +
    `${b.fitted ? ' (estimated from a fitted curve)' : ''}${b.you ? ' (you)' : ''}</th>` +
    `<td>${pct1(b.hhcc)}</td><td>${pct1(b.ept)}</td><td>${pct1(b.hhcc + b.ept)}</td></tr>`).join('');
  return `<div class="xp-scroll" role="region" tabindex="0" aria-labelledby="${id}"><table class="xp-table">` +
    `<caption id="${id}">Model ${esc(d.model.id)}: ${WHO_BASIS}</caption>` +
    `<thead><tr><th scope="col">Group of Oregonians</th><th scope="col">Household contribution</th><th scope="col">Employer payroll tax</th><th scope="col">Together</th></tr></thead>` +
    `<tbody>${rows}</tbody></table></div>`;
}

/** One model's chart, titled with what it measures (on paper too), and its table. */
export function whoPays(modelId: number, youGroup: number, hidden = false): string {
  const d = DISTRIBUTIONS[modelId - 1];
  return `<div class="xp-cmp-who-model" id="who-pays-model-${esc(modelId)}" data-cmp-who-model="${esc(modelId)}"${hidden ? ' hidden' : ''}>` +
    `<h3 class="xp-cmp-chart-title">Model ${esc(modelId)}: ${esc(d.model.name)}<span>${esc(WHO_BASIS[0].toUpperCase() + WHO_BASIS.slice(1))}</span></h3>` +
    `<div class="xp-cmp-chart">${chart(d, youGroup)}</div>` +
    `<details class="xp-details"><summary>The numbers as a table<span class="xp-vh">, Model ${esc(modelId)}</span></summary>${table(d, youGroup)}</details>` +
    `</div>`;
}

/**
 * Every model's chart and table, in model order. The build writes all five into the page, so
 * each model's "who pays" link has its own place to go without scripts. With `shown`, the
 * page's script keeps the others in the page but hidden.
 */
export function whoPaysAll(youGroup: number, shown?: number): string {
  return MODELS.map((m) => whoPays(Number(m.id), youGroup, shown !== undefined && Number(m.id) !== shown)).join('');
}

/** "Model 1" or "Models 2–5", for models in a row that share a figure. */
function modelNames(ids: readonly (string | number)[]): string {
  return ids.length === 1 ? `Model ${ids[0]}` : `Models ${ids[0]}–${ids[ids.length - 1]}`;
}

/**
 * The lowest fifth's combined rate with returns reporting a loss left out, against the rate
 * as counted and the Board's published one: "6.0% rather than 8.2% under Model 1 (the Board
 * publishes 7.6%) and …". Models in a row with the same three rates are named together.
 */
export function lowestFifthBothWays(): string {
  const runs: { ids: (string | number)[]; text: string; board: string }[] = [];
  for (const d of DISTRIBUTIONS) {
    const text = `${pct1(d.lowestFifth.withoutLossReturns)} rather than ${pct1(d.lowestFifth.asCounted)}`;
    const board = pct1(d.model.published!.combinedByFifth[0]);
    const last = runs[runs.length - 1];
    if (last && last.text === text && last.board === board) last.ids.push(d.model.id); else runs.push({ ids: [d.model.id], text, board });
  }
  const parts = runs.map((r) => `${r.text} under ${modelNames(r.ids)} (the Board publishes ${r.board})`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
}

/** "by 5.9 to 11.7 percentage points": how far the share of returns owing nothing falls below the Board's. */
export function owingNothingBelowBoard(): string {
  const gap = owingNothingGap();
  return `by ${gap.least} to ${gap.most} percentage points`;
}

/**
 * The two choices behind the who-pays figures that move them most, with their sizes, as
 * sentences for the note under the charts. docs/compare.md states the same figures; a test
 * holds both to the code.
 */
export function whoPaysChoices(): string {
  return `Tax returns that report a loss (income below zero) are all in the lowest fifth. Here a loss counts as no income, ` +
    `and the payroll tax on those returns' wages is still counted (our choice). Leaving those returns out instead, ` +
    `the lowest fifth's rate would be ${esc(lowestFifthBothWays())}. ` +
    `The share of tax returns owing no household contribution comes out lower here than the share the Board publishes, ` +
    `${esc(owingNothingBelowBoard())} depending on the model.`;
}

// ---------------------------------------------------------------- how it is checked

/** Each comparison with the Board, with the differences measured across the five models. */
export function checksList(): string {
  return `<ul class="xp-list">${CHECKS.map((c) =>
    `<li><strong>${esc(c.label)}</strong> (${esc(c.source)}): ours less the Board's, ${esc(measured(c))} across the five models.</li>`).join('')}</ul>`;
}

/** Where the top 1% starts, in 2026 dollars, rounded to $10,000. */
export function top1Start(): string {
  return usd(Math.round(GROUP_FLOORS_2026[7] / 1e4) * 1e4);
}
