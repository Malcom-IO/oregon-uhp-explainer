/**
 * The scales of the sliders beside the calculator's dollar boxes. A straight
 * line to the top of each would squeeze the amounts most readers have into
 * the first tenth of the track, so each track is a few straight pieces: fine
 * steps where most people are, coarser ones above. The text box beside a
 * slider takes any amount.
 */
export interface Segment { from: number; to: number; step: number }

export interface SliderScale {
  /** The highest amount the slider reaches. */
  max: number;
  /** The slider's last position; positions are whole numbers from 0. */
  positions: number;
  /** The amount at a slider position. */
  at(position: number): number;
  /** The nearest slider position for an amount; amounts past the end pin to the end. */
  positionOf(amount: number): number;
}

export function sliderScale(segments: readonly Segment[]): SliderScale {
  const max = segments[segments.length - 1].to;
  const positions = segments.reduce((n, s) => n + (s.to - s.from) / s.step, 0);
  return {
    max,
    positions,
    at(position) {
      let left = Math.min(Math.max(Math.round(position), 0), positions);
      for (const s of segments) {
        const steps = (s.to - s.from) / s.step;
        if (left <= steps) return s.from + left * s.step;
        left -= steps;
      }
      return max;
    },
    positionOf(amount) {
      let position = 0;
      for (const s of segments) {
        if (amount <= s.to) return position + Math.round((Math.max(amount, s.from) - s.from) / s.step);
        position += (s.to - s.from) / s.step;
      }
      return positions;
    },
  };
}

/** Household income, and wages: $1,000 steps to $200,000, then coarser, to $4 million. */
export const INCOME_SCALE = sliderScale([
  { from: 0, to: 200_000, step: 1_000 },
  { from: 200_000, to: 1_000_000, step: 10_000 },
  { from: 1_000_000, to: 4_000_000, step: 50_000 },
]);

/**
 * An employer's yearly payroll: $10,000 steps to $1 million, so the $500,000 line where the
 * payroll tax starts is easy to reach, then coarser, to $1 billion.
 */
export const PAYROLL_SCALE = sliderScale([
  { from: 0, to: 1_000_000, step: 10_000 },
  { from: 1_000_000, to: 20_000_000, step: 100_000 },
  { from: 20_000_000, to: 1_000_000_000, step: 10_000_000 },
]);

/** What a household pays for care now: $50 steps, so the examples are reached exactly, to $30,000, then $500 steps to $60,000. */
export const COST_SCALE = sliderScale([
  { from: 0, to: 30_000, step: 50 },
  { from: 30_000, to: 60_000, step: 500 },
]);

/** The highest income the slider reaches. */
export const SLIDER_INCOME_MAX = INCOME_SCALE.max;
/** The income slider's last position. */
export const SLIDER_POSITIONS = INCOME_SCALE.positions;
/** Income at a slider position. */
export const incomeAt = (position: number) => INCOME_SCALE.at(position);
/** Nearest slider position for an income; incomes past the end pin to the end. */
export const positionOf = (income: number) => INCOME_SCALE.positionOf(income);
