/**
 * Types for dist/lib/oregon-uhp.js, the Oregon Universal Health Plan
 * calculator (unofficial). Copied beside the library by the library build.
 * src/widget/types.spec.ts fails the typecheck if this file and the code
 * disagree. MIT license; see LICENSE.txt.
 */

export type WidgetTheme = 'auto' | 'light' | 'dark';

/** How the household is covered today. */
export type CoverageKind = 'employer' | 'own' | 'medicare' | 'ohp' | 'none';

/** Who pays the household's wages. */
export type EmployerKind = 'none' | 'private' | 'public';

export interface WidgetOptions {
  initialIncome?: number;
  initialHouseholdSize?: number;
  /**
   * How the household is covered today. Sets the starting "what you pay now" to the example for
   * that coverage, which also follows the household's size, employer and income.
   */
  initialCoverage?: CoverageKind;
  /** Overrides the employer the coverage choice implies. A later change of coverage leaves it alone. */
  initialEmployer?: EmployerKind;
  initialPayroll?: number;
  /** The part of the starting income that is wages. Left out, all income counts as wages. May be more than the income. */
  initialWages?: number;
  /** Overrides the starting "what you pay now". It counts as the reader's own: no later change of coverage, size, employer or income replaces it. */
  initialCurrentCost?: number;
  /** `auto` follows the reader's system setting. A host with one fixed look should name it. */
  theme?: WidgetTheme;
  /** Heading level of the calculator's title, 1 to 3. Headings inside it follow from there. */
  headingLevel?: 1 | 2 | 3;
  /** Which calculator to show: both (the default), the household one or the employer one. */
  show?: 'all' | 'household' | 'employer';
  /** Set false to leave out the title, the source snapshot line and the "unofficial" note. */
  header?: boolean;
  /** Set false to leave out the section titles under a heading the page already has. */
  sectionTitles?: boolean;
  /** Starting values for the employer calculator. */
  initialBusinessKind?: 'private' | 'public';
  initialBusinessPayroll?: number;
  initialBusinessSpend?: number;
  /**
   * Start with the guided questions, one at a time, with no result until they are answered.
   * The full calculator follows, holding the answers. On unless this is `false`; the
   * employer calculator has no questions.
   */
  guided?: boolean;
  /**
   * The reader does not know the employer's payroll. Each bill is then a range between true
   * bounds: an employer too small to owe the payroll tax and the very largest employers.
   */
  initialPayrollUnknown?: boolean;
  /**
   * Set by the guided questions: offers a way back to them above the inputs, and folds the
   * answers away on a narrow calculator so the results come first. Called with the answers
   * the calculator holds, as starting values. An amount is `NaN` where its box holds text
   * that is not an amount, or where the reader emptied the cost box.
   */
  onStartOver?: (held: WidgetOptions) => void;
}

/** Mounts the calculator in `host`, replacing its contents, and returns a function that removes it. */
export function mount(host: HTMLElement, options?: WidgetOptions): () => void;
