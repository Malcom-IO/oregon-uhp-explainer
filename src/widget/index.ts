import { COST_SCALE, INCOME_SCALE, incomeAt, PAYROLL_SCALE, positionOf, SLIDER_POSITIONS } from '../model/income-scale';
import type { SliderScale } from '../model/income-scale';
import { statusQuo } from '../model/status-quo';
import type { StatusQuo } from '../model/status-quo';
import { bill, EMPLOYERS, employerRate, MODELS, payrollTax, schedule } from '../model/uhp-model';
import type { Bill, EmployerKind } from '../model/uhp-model';
import { createChart, key, seriesClass } from './chart';
import { mountGuided } from './guided';
import { amountSlider, announcer, element, groupWhileTyping, heading, parseAmount, sliderEnds, status } from './dom';
import type { Answers } from './guided';
import {
  compactDollars, copy, coverageCopy, currentCostHint, dollars, employerLabel, fieldAmount, guide, list, locale, modelName, modelsLabel, percent, share,
} from './strings';
import type { CoverageKind } from './strings';
import './widget.css';

export type WidgetTheme = 'auto' | 'light' | 'dark';
export type { CoverageKind } from './strings';

export interface WidgetOptions {
  initialIncome?: number;
  initialHouseholdSize?: number;
  /**
   * How the household is covered today. Sets the starting "what you pay now" to the example for
   * that coverage, which also follows the household's size, employer and income.
   */
  initialCoverage?: CoverageKind;
  /**
   * Overrides the employer the coverage choice implies. It counts as the reader's own choice:
   * a later change of coverage leaves it alone.
   */
  initialEmployer?: EmployerKind;
  initialPayroll?: number;
  /**
   * The part of the starting income that is wages. Left out, all income counts as wages.
   * It may be more than the income, as in a year with a loss elsewhere.
   */
  initialWages?: number;
  /**
   * Overrides the starting "what you pay now". It counts as the reader's own amount: no later
   * change of coverage, size, employer or income replaces it.
   */
  initialCurrentCost?: number;
  /** `auto` follows the reader's system setting. A host with one fixed look should name it. */
  theme?: WidgetTheme;
  /** Heading level of the calculator's title, 1 to 3. Headings inside it follow from there. */
  headingLevel?: 1 | 2 | 3;
  /** Which calculator to show: both (the default), the household one or the employer one. */
  show?: 'all' | 'household' | 'employer';
  /**
   * Set false to leave out the title, the source snapshot line and the
   * "unofficial" note, for a page that already states all three beside the
   * calculator. Headings then start at `headingLevel`.
   */
  header?: boolean;
  /**
   * Set false to leave out the section titles ("Household calculator",
   * "Employer payroll tax calculator") under a heading the page already has.
   * Each section keeps the title as its accessible name, and the headings
   * inside it move up a level.
   */
  sectionTitles?: boolean;
  /** Starting values for the employer calculator. A value the field would not accept is ignored. */
  initialBusinessKind?: 'private' | 'public';
  initialBusinessPayroll?: number;
  initialBusinessSpend?: number;
  /**
   * Start with the guided questions, one at a time, with no result until they are answered.
   * The full calculator follows, holding the answers. On unless this is `false` (#78); the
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

/** A payroll too small to owe the payroll tax in any model, and one so large the rate is the top rate. */
const NO_TAX_PAYROLL = 1;
const LARGEST_PAYROLL = 1e15;

/** Household sizes every model's schedule covers, taken from the proposal data. */
const SIZES: readonly number[] = Object.keys(MODELS[0].household.brackets[0].from.bySize)
  .map(Number)
  .filter(size => MODELS.every(model => model.household.brackets.every(bracket => size in bracket.from.bySize)))
  .sort((a, b) => a - b);

interface Coverage {
  kind: CoverageKind;
  /** Who pays the wages, where the choice implies it. */
  employer: EmployerKind;
}

/**
 * The kinds of coverage. The starting "what you pay now" for each comes from
 * `statusQuo`, which follows the household's size, employer and income.
 */
const COVERAGES: readonly Coverage[] = [
  { kind: 'employer', employer: 'private' },
  { kind: 'own', employer: 'none' },
  { kind: 'medicare', employer: 'none' },
  { kind: 'ohp', employer: 'none' },
  { kind: 'none', employer: 'none' },
];

/** The Board's example couple's income (report Table R12). */
const DEFAULT_INCOME = 85_000;
/** The Board's example employer: a private payroll of $8.5 million (report p. 41, Table R12). */
export const DEFAULT_PAYROLL = 8_500_000;
/** The example the employer calculator opens with, labeled as an example beside it. */
export const DEFAULT_BUSINESS_PAYROLL = 1_100_000;
export const DEFAULT_BUSINESS_SPEND = 110_000;

const mounted = new WeakMap<HTMLElement, () => void>();
let nextId = 0;

function labeled(doc: Document, label: string, control: HTMLElement, description?: HTMLElement) {
  const field = element(doc, 'div', undefined, 'uhp-field');
  const caption = element(doc, 'label', label);
  caption.htmlFor = control.id;
  field.append(caption, control);
  if (description) {
    description.id = `${control.id}-hint`;
    control.setAttribute('aria-describedby', description.id);
    field.append(description);
  }
  return field;
}

function select(
  doc: Document,
  id: string,
  options: readonly { value: string; label: string }[],
  selected: string,
) {
  const control = element(doc, 'select');
  control.id = id;
  for (const { label, value } of options) {
    const option = element(doc, 'option', label);
    option.value = value;
    control.add(option);
  }
  control.value = selected;
  return control;
}

/** Guidance a reader opens when they need it: closed to start, and never rebuilt, so it stays as the reader left it. */
function moreAbout(doc: Document, summary: string, text: string) {
  const details = element(doc, 'details', undefined, 'uhp-more');
  const label = element(doc, 'summary', summary);
  const body = element(doc, 'p', text, 'uhp-hint');
  details.append(label, body);
  return {
    details,
    set(next: { summary: string; text: string } | undefined) {
      details.hidden = next === undefined;
      if (!next) return;
      if (label.textContent !== next.summary) label.textContent = next.summary;
      if (body.textContent !== next.text) body.textContent = next.text;
    },
  };
}

/**
 * A field's help: closed to start, one link a field, so the calculator stays short and reads the
 * same everywhere (#80). The guided questions show their explanations in full; here they open.
 */
function helpAbout(doc: Document, caption: HTMLLabelElement, ...parts: HTMLElement[]) {
  // The link sits on the label's line and the help opens under the field, so a closed one costs no height.
  const row = element(doc, 'div', undefined, 'uhp-label-row');
  const toggle = element(doc, 'button', '?', 'uhp-help-toggle');
  toggle.type = 'button';
  toggle.setAttribute('aria-label', copy.helpFor(caption.textContent ?? ''));
  toggle.setAttribute('aria-expanded', 'false');
  const panel = element(doc, 'div', undefined, 'uhp-help');
  panel.id = `${caption.htmlFor}-help`;
  panel.hidden = true;
  panel.append(...parts);
  toggle.setAttribute('aria-controls', panel.id);
  const set = (open: boolean) => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => set(panel.hidden !== false));
  caption.replaceWith(row);
  row.append(caption, toggle);
  const sync = () => {
    toggle.hidden = parts.every(part => part.hidden);
    if (toggle.hidden) set(false);
  };
  sync();
  return { row, panel, sync, open: () => { if (!toggle.hidden) set(true); } };
}

/** A second paragraph of help, led by what it is about. */
function ledHelp(doc: Document, lead: string, text: string) {
  const body = element(doc, 'p', undefined, 'uhp-hint');
  const strong = element(doc, 'strong', lead);
  const rest = element(doc, 'span', text);
  body.append(strong, ' ', rest);
  return {
    body,
    set(next: { summary: string; text: string } | undefined) {
      body.hidden = next === undefined;
      if (!next) return;
      if (strong.textContent !== next.summary) strong.textContent = next.summary;
      if (rest.textContent !== next.text) rest.textContent = next.text;
    },
  };
}

/** A slider with the amounts at its ends on the same line, so each dollar field is one line shorter (#80). */
function sliderRow(doc: Document, slider: HTMLElement, ends: HTMLElement) {
  const row = element(doc, 'div', undefined, 'uhp-slider-row');
  const [low, high] = [...ends.children];
  for (const end of [low, high]) end?.setAttribute('aria-hidden', 'true');
  row.append(...[low, slider, high].filter(node => node !== undefined));
  return row;
}

interface MoneyFieldOptions {
  initial?: number;
  hint?: string;
  /** Longer guidance, folded under the hint. */
  more?: { summary: string; text: string };
  /** Shown under the field while it is required and empty. */
  requiredPrompt?: string;
  /** Zero is not an answer for this field. */
  positive?: boolean;
}

/**
 * A dollar amount typed as text, with a "$" before it, so "85,000" and
 * "$85,000" are accepted and neither the arrow keys nor the mouse wheel change
 * it. Results follow every keystroke, and the commas are written in as the
 * reader types.
 */
function moneyField(doc: Document, id: string, label: string, options: MoneyFieldOptions = {}) {
  const control = element(doc, 'input');
  control.id = id;
  control.type = 'text';
  control.inputMode = 'decimal';
  control.autocomplete = 'off';
  if (options.initial !== undefined) control.value = fieldAmount.format(options.initial);
  const box = element(doc, 'div', undefined, 'uhp-money');
  const sign = element(doc, 'span', '$');
  sign.setAttribute('aria-hidden', 'true');
  box.append(sign, control);

  const error = element(doc, 'p', undefined, 'uhp-field-error');
  error.hidden = true;
  error.id = `${id}-error`;
  const description = element(doc, 'p', options.hint ?? '', 'uhp-hint');
  description.hidden = !options.hint;
  // A remark on an amount the field accepts, shown only while it applies.
  const remark = element(doc, 'p', undefined, 'uhp-hint uhp-field-note');
  remark.hidden = true;
  remark.id = `${id}-note`;
  const field = element(doc, 'div', undefined, 'uhp-field');
  const caption = element(doc, 'label', label);
  caption.htmlFor = id;
  description.id = `${id}-hint`;
  const more = ledHelp(doc, options.more?.summary ?? '', options.more?.text ?? '');
  more.set(options.more);
  const help = helpAbout(doc, caption, description, more.body);
  field.append(help.row, box, remark, error, help.panel);
  let invalid = false;
  let message: string | undefined;

  function describe() {
    // The field's own error, when there is one, is read before the guidance.
    const describedBy = [error, description, remark].filter(node => !node.hidden).map(node => node.id).join(' ');
    if (describedBy) control.setAttribute('aria-describedby', describedBy);
    else control.removeAttribute('aria-describedby');
  }
  describe();

  // Before the listeners that read the amount, so they see it with its commas.
  groupWhileTyping(control);
  control.addEventListener('change', () => {
    const value = parseAmount(control.value);
    if (value !== undefined && !Number.isNaN(value)) control.value = fieldAmount.format(value);
  });

  return {
    control,
    field,
    /** Opens the field's help, for a reader it is known to matter to. */
    openHelp: help.open,
    set hint(text: string) {
      description.textContent = text;
      description.hidden = text === '';
      help.sync();
      describe();
    },
    /** The second paragraph of the field's help; undefined takes it away. */
    set more(next: { summary: string; text: string } | undefined) {
      more.set(next);
      help.sync();
    },
    /** A remark on the amount entered; an empty string takes it away. */
    set note(text: string) {
      setText(remark, text);
      remark.hidden = text === '';
      describe();
    },
    set value(amount: number) {
      control.value = fieldAmount.format(amount);
    },
    /** The prompt or error shown under the field after the last read, named for its field, if any. */
    get message() {
      return message === undefined ? undefined : copy.fieldMessage(label, message);
    },
    /** True when the last read found text that is not an acceptable amount. */
    get invalid() {
      return invalid;
    },
    /** The amount, or undefined while the field is disabled, empty or invalid. */
    read(): number | undefined {
      const value = control.disabled ? undefined : parseAmount(control.value);
      const zero = options.positive === true && value === 0;
      invalid = Number.isNaN(value) || zero;
      message = undefined;
      if (zero) message = copy.positivePrompt;
      else if (invalid) message = copy.amountPrompt;
      else if (value === undefined && control.required && !control.disabled) message = options.requiredPrompt;

      if (invalid) control.setAttribute('aria-invalid', 'true');
      else control.removeAttribute('aria-invalid');
      error.textContent = message ?? '';
      error.hidden = message === undefined;
      describe();
      return invalid ? undefined : value;
    },
  };
}

function setText(node: HTMLElement, text: string) {
  if (node.textContent !== text) node.textContent = text;
}

function usesPayroll(kind: EmployerKind): boolean {
  return kind === 'private' ||
    (kind === 'public' && MODELS.some(model => model.payroll.publicEmployer === 'same-as-private'));
}

/** Models that share a value, in model order, keyed by how the value prints. */
function grouped(values: readonly string[]): [string, string[]][] {
  const groups = new Map<string, string[]>();
  MODELS.forEach((model, i) => groups.set(values[i], [...(groups.get(values[i]) ?? []), String(model.id)]));
  return [...groups];
}

/** The employer's payroll tax as a share of wages, model by model, in words. */
function ratesInWords(kind: EmployerKind, payroll: number | undefined): string {
  const groups = grouped(MODELS.map(model => share(employerRate(kind, model, payroll))));
  if (groups.length === 1) return copy.rateInEveryModel(groups[0][0]);
  return list.format(groups.map(([rate, ids]) => copy.rateUnder(rate, modelsLabel(ids))));
}

/** What the chosen employer and payroll mean for the payroll tax and the worker credit. */
function employerNote(kind: EmployerKind, payroll: number | undefined): string {
  if (kind === 'none') return copy.noEmployerNote;
  if (MODELS.every(model => employerRate(kind, model, payroll) === 0)) return copy.noPayrollTax;
  const rates = ratesInWords(kind, payroll);
  const topRateForAll = kind === 'public' &&
    MODELS.every(model => model.payroll.publicEmployer === 'top-rate-from-first-dollar');
  return topRateForAll ? copy.publicTopRates(rates) : copy.privateRates(rates);
}

/** Report Table R2 prints exemptions up to this household size. */
const PRINTED_SIZES = 5;

/** Where the household contribution starts for this household size, model by model. */
function exemptionHint(size: number): string {
  const groups = grouped(MODELS.map(model => dollars.format(schedule(model, size)[0].from)));
  const hint = groups.length === 1 ? copy.exemptHint(copy.exemptFrom(groups[0][0], copy.everyModel), size)
    : copy.exemptHint(list.format(groups.map(([amount, ids]) => copy.exemptFrom(amount, modelsLabel(ids)))), size);
  // The report prints the exemption for one to five people. Larger households are our arithmetic, and say so.
  return size > PRINTED_SIZES ? `${hint} ${copy.exemptOurMath}` : hint;
}

type Tone = 'less' | 'more' | 'same';

/** Below this a bill prints as $0, so it is described as nothing owed. */
const ZERO = 0.5;

/** The line under each bill. An uninsured household is not told it "pays more": it has no coverage today. */
function verdict(
  result: Bill, currentCost: number | undefined, coverage: CoverageKind, isExample: boolean,
): { text: string; tone: Tone } | undefined {
  if (coverage === 'none') {
    return { text: result.household < ZERO ? copy.oweNothingCovered : copy.payAndBeCovered, tone: 'same' };
  }
  if (currentCost === undefined) return undefined;
  if (result.household < ZERO && currentCost < ZERO) return { text: copy.oweNothing, tone: 'same' };
  const delta = Math.round(result.household) - Math.round(currentCost);
  // While the amount is an example this calculator filled in, the line compares with the example, not "what you pay now".
  const example = dollars.format(currentCost);
  if (delta === 0) return { text: isExample ? copy.sameAsExample(example) : copy.sameAsNow, tone: 'same' };
  const by = dollars.format(Math.abs(delta));
  return delta < 0
    ? { text: isExample ? copy.lessThanExample(by, example) : copy.lessThanNow(by), tone: 'less' }
    : { text: isExample ? copy.moreThanExample(by, example) : copy.moreThanNow(by), tone: 'more' };
}

/** The line under a bill shown as a range: where both ends fall against what the household pays now. */
function rangeVerdict(low: Bill, high: Bill, currentCost: number | undefined, coverage: CoverageKind, isExample: boolean):
  { text: string; tone: Tone } | undefined {
  if (coverage === 'none' || currentCost === undefined) return verdict(high, currentCost, coverage, isExample);
  const than = isExample ? copy.thanExample(dollars.format(currentCost)) : copy.thanNow;
  const least = Math.round(low.household) - Math.round(currentCost);
  const most = Math.round(high.household) - Math.round(currentCost);
  if (most <= 0) return { text: copy.lessRange(dollars.format(-most), dollars.format(-least), than), tone: 'less' };
  if (least >= 0) return { text: copy.moreRange(dollars.format(least), dollars.format(most), than), tone: 'more' };
  return { text: copy.eitherSide(dollars.format(-least), dollars.format(most), than), tone: 'same' };
}

const ARROWS: Record<Tone, string> = { less: '↓', more: '↑', same: '' };

function verdictLine(doc: Document, text: string, tone: Tone) {
  const line = element(doc, 'p', undefined, 'uhp-verdict');
  line.dataset['tone'] = tone;
  if (ARROWS[tone]) {
    const arrow = element(doc, 'span', ARROWS[tone], 'uhp-arrow');
    arrow.setAttribute('aria-hidden', 'true');
    line.append(arrow);
  }
  line.append(text);
  return line;
}

function billCard(
  doc: Document, level: number, result: Bill, index: number, currentCost: number | undefined, coverage: CoverageKind, isExample: boolean,
  high?: Bill,
  /** Where each end of a ranged bill falls: the low end and the high end. */
  ends?: readonly [string, string],
) {
  // With the payroll not known, `result` is the bill at the largest employers and `high` the bill with no worker credit.
  const ranged = high !== undefined && Math.round(high.household) !== Math.round(result.household);
  const card = element(doc, 'article', undefined, `uhp-bill ${seriesClass(index)}`);
  const title = heading(doc, level, '', 'uhp-bill-title');
  const { model } = result;
  const rate = element(doc, 'span', ` · ${copy.topRate(percent.format(model.topRate), model.rates.length > 1)}`, 'uhp-bill-rate');
  title.append(key(doc, seriesClass(index)), copy.model(model.id), rate);
  const name = element(doc, 'p', modelName(model.id, model.name), 'uhp-bill-name');
  const total = element(doc, 'p', ranged
    ? copy.amountRange(dollars.format(result.household), dollars.format(high.household))
    : dollars.format(result.household), `uhp-bill-amount${ranged ? ' uhp-bill-range' : ''}`);
  total.append(element(doc, 'span', ` ${copy.perYear}`));
  card.append(title, name, total);
  const line = ranged ? rangeVerdict(result, high, currentCost, coverage, isExample) : verdict(result, currentCost, coverage, isExample);
  if (ranged && ends) {
    // Said on the row itself: a bigger employer means a lower bill, which is not what a reader expects.
    card.append(element(doc, 'p',
      copy.rangeEnds(dollars.format(result.household), ends[0], dollars.format(high.household), ends[1]), 'uhp-bill-ends'));
  }
  if (line) card.append(verdictLine(doc, line.text, line.tone));
  if (ranged) {
    const least = Math.round(high.gross) - Math.round(high.household);
    card.append(element(doc, 'p', copy.rangeDetail(dollars.format(high.gross), dollars.format(Math.round(high.gross) - Math.round(result.household)),
      least > 0 ? dollars.format(least) : undefined),
      'uhp-hint uhp-bill-detail'));
    return card;
  }
  if (result.household < ZERO) {
    card.append(element(doc, 'p', result.gross < ZERO ? copy.zeroExempt : copy.zeroCredit, 'uhp-hint uhp-bill-detail'));
  } else {
    // Shown as the difference of the two printed amounts, so the line adds up to the bill on the card.
    // A credit under 50 cents is not shown, so rounding cannot print a credit far larger than the real one.
    const credit = Math.round(result.gross) - Math.round(result.household);
    if (result.credit >= 0.5 && credit > 0) {
      card.append(element(doc, 'p', copy.creditUsed(dollars.format(credit), dollars.format(result.gross)),
        'uhp-hint uhp-bill-detail'));
    }
  }
  return card;
}

/** How the guided questions opened a full calculator: on the reader's answers, or on the example household. */
const opened = new WeakMap<WidgetOptions, 'answers' | 'partial' | 'example'>();

/** The guided questions in a host, in place of whatever calculator it held. */
function mountQuestions(host: HTMLElement, options: WidgetOptions, resume?: Answers): () => void {
  mounted.get(host)?.();
  const remove = mountGuided(host, options, {
    mount: (target, next, kind) => {
      opened.set(next, kind);
      return mount(target, next);
    },
    guide: mountQuestions,
    sizes: SIZES,
  }, resume);
  const destroyGuide = () => {
    remove();
    if (mounted.get(host) === destroyGuide) mounted.delete(host);
  };
  mounted.set(host, destroyGuide);
  return destroyGuide;
}

/** Mount the calculator in a host and return a function that removes it. */
export function mount(host: HTMLElement, options: WidgetOptions = {}): () => void {
  mounted.get(host)?.();
  if (options.guided !== false && options.show !== 'employer') return mountQuestions(host, options);
  const doc = host.ownerDocument;
  // Another bundled copy of this module on the page keeps its own counter, so check the document too.
  let prefix: string;
  do prefix = `oregon-uhp-${++nextId}`; while (doc.querySelector(`[id^="${prefix}-"]`));
  const id = (name: string) => `${prefix}-${name}`;
  const level = [1, 2, 3].includes(options.headingLevel as number) ? options.headingLevel as number : 2;

  const root = element(doc, 'div', undefined, 'oregon-uhp uhp-root');
  root.lang = locale;
  if (options.theme === 'light' || options.theme === 'dark') root.dataset['uhpTheme'] = options.theme;
  const header = element(doc, 'div', undefined, 'uhp-header');
  header.append(
    element(doc, 'p', copy.snapshot, 'uhp-snapshot'),
    heading(doc, level, copy.title, 'uhp-title'),
    element(doc, 'p', copy.intro(MODELS.length), 'uhp-intro'),
  );

  const withHeader = options.header !== false;
  const sectionLevel = withHeader ? level + 1 : level;
  const withSectionTitles = options.sectionTitles !== false;
  /** The level of the headings inside a section: under its title, or in its place. */
  const innerLevel = withSectionTitles ? sectionLevel + 1 : sectionLevel;
  const sectionTitle = (section: HTMLElement, text: string) => {
    if (withSectionTitles) section.append(heading(doc, sectionLevel, text, 'uhp-section-title'));
    else section.setAttribute('aria-label', text);
  };
  // A starting value is used only if the field would accept it as typed.
  const amountOption = (value: unknown, positive = false) =>
    typeof value === 'number' && !Number.isNaN(parseAmount(String(value))) && !(positive && value === 0)
      ? value
      : undefined;

  // ------------------------------------------------------------ household
  const household = element(doc, 'section', undefined, 'uhp-section');
  sectionTitle(household, copy.household);
  const layout = element(doc, 'div', undefined, 'uhp-calc');
  const inputs = element(doc, 'div', undefined, 'uhp-inputs');

  let coverage = COVERAGES.find(c => c.kind === options.initialCoverage) ?? COVERAGES[0];
  const coverageSelect = select(doc, id('coverage'),
    COVERAGES.map(c => ({ value: c.kind, label: coverageCopy[c.kind].label })), coverage.kind);

  // Skipped before the size question, the size is the calculator's own until the reader picks one.
  let sizeIsSample = opened.get(options) === 'partial' && options.initialHouseholdSize === undefined;
  let householdSize = SIZES.includes(options.initialHouseholdSize as number)
    ? options.initialHouseholdSize as number
    : SIZES[Math.min(1, SIZES.length - 1)];
  const sizeField = element(doc, 'fieldset', undefined, 'uhp-field');
  const sizeLegend = element(doc, 'legend', copy.size);
  const sizeButtons = element(doc, 'div', undefined, 'uhp-seg');
  const sizeHint = element(doc, 'p', undefined, 'uhp-hint');
  sizeHint.id = id('size-hint');
  sizeField.setAttribute('aria-describedby', sizeHint.id);
  const buttons = SIZES.map(value => {
    const button = element(doc, 'button', String(value));
    button.type = 'button';
    button.id = id(`size-${value}`);
    button.dataset['size'] = String(value);
    button.addEventListener('click', () => {
      sizeIsSample = false;
      householdSize = value;
      updateHousehold();
    });
    return button;
  });
  sizeButtons.append(...buttons);
  // The size's exemption explains $0 results, so it is shown with them, and still describes the buttons.
  sizeField.append(sizeLegend, sizeButtons);

  const income = moneyField(doc, id('income'), copy.income, {
    initial: amountOption(options.initialIncome) ?? DEFAULT_INCOME,
    requiredPrompt: copy.enterIncome,
    hint: copy.incomeHint,
    more: { summary: copy.incomeMoreSummary, text: copy.incomeMore },
  });
  income.control.required = true;
  const slider = element(doc, 'input');
  slider.id = id('income-slider');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(SLIDER_POSITIONS);
  slider.className = 'uhp-slider';
  slider.setAttribute('aria-label', copy.slider);
  income.field.querySelector('.uhp-money')!.after(sliderRow(doc, slider, sliderEnds(doc, INCOME_SCALE, amount => compactDollars.format(amount))));

  const employers = EMPLOYERS.map(({ kind, label }) => ({ value: kind, label: employerLabel(kind, label) }));
  // An employer the host names, or the reader picks, is the reader's own: the coverage choice
  // stops setting it from then on. A person can buy their own plan and still earn wages.
  let employerChosen = EMPLOYERS.some(({ kind }) => kind === options.initialEmployer);
  const employer = select(doc, id('employer'), employers,
    employerChosen ? options.initialEmployer as EmployerKind : coverage.employer);
  const payroll = moneyField(doc, id('payroll'), copy.payroll, {
    initial: amountOption(options.initialPayroll, true) ?? DEFAULT_PAYROLL,
    hint: copy.payrollHint,
    requiredPrompt: copy.enterPayroll,
    positive: true,
  });
  payroll.field.classList.add('uhp-subfield');
  // True while the payroll is the one this calculator opened with, not the host's or the reader's.
  const startUnknown = options.initialPayrollUnknown === true;
  let payrollIsSample = amountOption(options.initialPayroll, true) === undefined && !startUnknown;
  // Few employees know the payroll. Rather than guess one, the reader can say so, and the bills
  // are shown as a range between true bounds, as in the guided question.
  const payrollUnknownBox = element(doc, 'input');
  payrollUnknownBox.type = 'checkbox';
  payrollUnknownBox.id = id('payroll-unknown');
  payrollUnknownBox.checked = startUnknown;
  const payrollUnknownLabel = element(doc, 'label', undefined, 'uhp-check');
  payrollUnknownLabel.htmlFor = payrollUnknownBox.id;
  const payrollUnknownMark = element(doc, 'span', undefined, 'uhp-mark');
  payrollUnknownMark.setAttribute('aria-hidden', 'true');
  payrollUnknownLabel.append(payrollUnknownBox, payrollUnknownMark, element(doc, 'span', copy.payrollUnknown));
  payroll.field.querySelector('.uhp-money')!.after(payrollUnknownLabel);
  if (startUnknown) payroll.control.value = '';
  // Every dollar box has a slider under it, as income does (#78).
  const slide = (
    field: { field: HTMLElement; control: HTMLInputElement }, scale: SliderScale, label: string,
    more: { floor?: number; empty?: string; emptyAmount?: () => number | undefined } = {},
  ) => {
    const pair = amountSlider(doc, field.control, scale, {
      label, empty: guide.noAnswer, format: amount => dollars.format(amount), field: amount => fieldAmount.format(amount),
      ends: amount => compactDollars.format(amount), ...more,
    });
    field.field.querySelector('.uhp-money')!.after(sliderRow(doc, pair.slider, pair.ends));
    return pair;
  };
  // A payroll of $0 is refused, so the slider starts at its first step.
  const payrollSlider = slide(payroll, PAYROLL_SCALE, copy.sliderPayroll, { floor: 1 });
  const rateNote = element(doc, 'p', undefined, 'uhp-hint uhp-employer-note');
  rateNote.id = id('employer-note');
  // Optional: left blank, all income counts as wages. Wages may be more than the income, as in
  // a year with a loss elsewhere; updateHousehold then says how that is figured.
  const wages = moneyField(doc, id('wages'), copy.wages, {
    initial: amountOption(options.initialWages),
    hint: copy.wagesHint,
    more: { summary: copy.wagesMoreSummary, text: copy.wagesMore },
  });
  wages.field.classList.add('uhp-subfield');
  const wagesLoss = moreAbout(doc, copy.wagesAboveIncomeSummary, copy.wagesAboveIncomeRest);
  wagesLoss.details.hidden = true;
  wages.field.querySelector(`[id="${wages.control.id}-note"]`)!.after(wagesLoss.details);
  // Blank wages mean all income is wages, so the thumb rests at the income: a nudge moves the
  // wages from there, never from $0, which would take the whole worker credit away.
  const incomeNow = () => {
    const amount = parseAmount(income.control.value);
    return amount !== undefined && !Number.isNaN(amount) ? amount : undefined;
  };
  const wagesSlider = slide(wages, INCOME_SCALE, copy.sliderWages, { emptyAmount: incomeNow });
  const employerField = labeled(doc, copy.wageSource, employer);
  // The rate note is shown with the results, beside the payroll tax it explains; it still describes the select.
  employerField.append(payroll.field, wages.field);

  // True while the amount in the box is an example this calculator put there. An amount from
  // the host or the reader is theirs, and a change of coverage does not replace it.
  let costIsSample = amountOption(options.initialCurrentCost) === undefined;
  // The coverage the reader's own cost was entered under, so a later change of coverage can say the amount stayed (#73).
  let costEnteredFor: CoverageKind | undefined;
  // True while the income is the one this calculator opened with, not the host's or the reader's.
  let incomeIsSample = amountOption(options.initialIncome) === undefined;
  // The example follows the last income the box held, so an empty or half-typed income keeps it.
  let sampleIncome = amountOption(options.initialIncome) ?? DEFAULT_INCOME;
  /** The example of what this household pays today: by coverage, size, employer and income. */
  const sampleNow = () => statusQuo(coverage.kind, employer.value as EmployerKind, householdSize, sampleIncome);
  const sampleHint = (sample: StatusQuo) => currentCostHint(coverage.kind, sample, {
    amount: dollars.format(sample.amount),
    size: householdSize,
    publicEmployer: employer.value === 'public',
  });
  const sourceOf = (hint: { source?: string }) =>
    hint.source ? { summary: copy.currentCostSource(dollars.format(sampleNow().amount)), text: hint.source } : undefined;
  const currentCost = moneyField(doc, id('current-cost'), copy.currentCost, {
    initial: amountOption(options.initialCurrentCost) ?? sampleNow().amount,
    hint: sampleHint(sampleNow()).lead,
    more: sourceOf(sampleHint(sampleNow())),
  });
  // Offered while the box holds some other amount, so the example is one click away, never forced.
  const useSample = element(doc, 'button', undefined, 'uhp-sample');
  useSample.type = 'button';
  // Above the folded guidance, beside the amount it would replace.
  currentCost.field.querySelector('.uhp-help')!.before(useSample);
  currentCost.field.classList.add('uhp-cost');
  const costSlider = slide(currentCost, COST_SCALE, copy.sliderCost);
  const coverageHint = element(doc, 'p', copy.coverageHint, 'uhp-hint');
  // After the guided questions: a way back to them, and on a narrow calculator the answers fold
  // away under one line so the results come first.
  const answered = options.onStartOver !== undefined;
  const fromExample = opened.get(options) === 'example';
  const fold = element(doc, 'div', undefined, 'uhp-answers-fold');
  const foldSummary = element(doc, 'p', undefined, 'uhp-answers-summary');
  const foldToggle = element(doc, 'button', copy.changeAnswers, 'uhp-button uhp-button-quiet');
  foldToggle.type = 'button';
  foldToggle.id = id('answers-toggle');
  inputs.id = id('answers');
  if (answered) {
    // Only the way back to the questions: which amounts are examples is said once, with the results.
    const yours = element(doc, 'p', undefined, 'uhp-answers');
    const again = element(doc, 'button', fromExample ? copy.answerQuestions : copy.startOver, 'uhp-sample');
    again.type = 'button';
    again.addEventListener('click', () => {
      // Text that is not an amount goes back as NaN, which the questions read as "not answered":
      // never as "all income is wages" or "use the example", which an absent value would mean.
      const amount = (field: { control: HTMLInputElement }) =>
        field.control.disabled ? undefined : parseAmount(field.control.value);
      options.onStartOver?.({
        initialCoverage: coverage.kind,
        initialHouseholdSize: householdSize,
        initialIncome: amount(income),
        initialEmployer: employer.value as EmployerKind,
        initialWages: amount(wages),
        initialPayroll: payrollIsSample ? undefined : amount(payroll),
        initialPayrollUnknown: payrollUnknownBox.checked,
        // A cost box the reader emptied is not the example either.
        initialCurrentCost: costIsSample ? undefined : amount(currentCost) ?? NaN,
      });
    });
    yours.append(again);
    inputs.append(yours);
    inputs.classList.add('uhp-folded');
    foldToggle.setAttribute('aria-expanded', 'false');
    foldToggle.setAttribute('aria-controls', inputs.id);
    foldToggle.addEventListener('click', () => {
      const open = inputs.classList.toggle('uhp-folded') === false;
      foldToggle.setAttribute('aria-expanded', String(open));
      foldToggle.textContent = open ? copy.hideAnswers : copy.changeAnswers;
    });
    fold.append(foldSummary, foldToggle);
  }
  const coverageField = labeled(doc, copy.coverage, coverageSelect);
  coverageHint.id = `${coverageSelect.id}-hint`;
  coverageSelect.setAttribute('aria-describedby', coverageHint.id);
  coverageField.append(helpAbout(doc, coverageField.querySelector('label')!, coverageHint).panel);
  inputs.append(coverageField, sizeField, income.field, employerField, currentCost.field);

  const results = element(doc, 'div', undefined, 'uhp-results');
  results.id = id('results');
  const callout = element(doc, 'div', undefined, 'uhp-callout');
  const coverageNote = element(doc, 'p');
  // The range is the answer, so it comes first. The assumptions' summary states both of them.
  const assumptions = moreAbout(doc, copy.employerAssumptionsLead, copy.employerAssumptions).details;
  const householdStatus = element(doc, 'p', undefined, 'uhp-result-status');
  // Shown while the results rest on an amount this calculator filled in: which one, and where to enter the reader's own.
  const exampleNote = element(doc, 'p', undefined, 'uhp-example-note');
  callout.append(householdStatus, exampleNote, coverageNote, assumptions);
  /** A link that takes the reader to a field. */
  const fieldLink = (text: string, control: HTMLElement) => {
    const link = element(doc, 'a', text);
    link.href = `#${control.id}`;
    link.addEventListener('click', event => {
      event.preventDefault();
      // The field may be folded away with the other answers on a narrow calculator.
      if (inputs.classList.contains('uhp-folded')) foldToggle.click();
      control.focus();
    });
    return link;
  };
  const householdLive = status(doc);
  const householdAnnouncer = announcer(householdLive);
  const resultsHeading = heading(doc, innerLevel, copy.results, 'uhp-results-title');
  // Said once above the cards: what the employer would pay on these wages.
  const employerLine = element(doc, 'p', undefined, 'uhp-hint uhp-employer-line');
  const cards = element(doc, 'div', undefined, 'uhp-bills uhp-rows');
  const chart = createChart(doc);
  // The amounts, then the chart; the lines that explain them follow as notes.
  const notes = element(doc, 'div', undefined, 'uhp-notes');
  // The payroll tax and the rate behind it read as one note.
  const payrollNote = element(doc, 'div', undefined, 'uhp-note-pair');
  payrollNote.append(employerLine, ' ', rateNote);
  notes.append(payrollNote, sizeHint);
  // Shown in the chart's place while the payroll is not known: one line a model cannot be drawn then.
  const chartNote = element(doc, 'p', copy.chartNeedsPayroll, 'uhp-hint');
  // In the chart's place while the payroll is a range: one bar a model, from its low amount to its high one.
  const rangeChart = element(doc, 'figure', undefined, 'uhp-chart uhp-range-chart');
  rangeChart.hidden = true;
  const rangeBars = element(doc, 'div', undefined, 'uhp-range-bars');
  const rangeLegend = element(doc, 'p', undefined, 'uhp-hint');
  const rangeTitle = element(doc, 'figcaption');
  rangeTitle.append(element(doc, 'strong', copy.rangeChart));
  rangeChart.append(rangeTitle, rangeBars, rangeLegend, chartNote);
  // The rows above give every amount in words, so the bars are a picture of them.
  rangeBars.setAttribute('role', 'img');
  function drawRanges(low: readonly Bill[], high: readonly Bill[], now: number | undefined, isExample: boolean) {
    const top = Math.max(1, now ?? 0, ...high.map(result => result.household)) * 1.08;
    const at = (amount: number) => `${(amount / top * 100).toFixed(2)}%`;
    rangeBars.replaceChildren(...low.map((result, i) => {
      const row = element(doc, 'div', undefined, `uhp-range-row ${seriesClass(i)}`);
      const track = element(doc, 'div', undefined, 'uhp-range-track');
      const bar = element(doc, 'span', undefined, 'uhp-range-bar');
      bar.style.insetInlineStart = at(result.household);
      bar.style.inlineSize = `max(.7em, ${at(high[i]!.household - result.household)})`;
      track.append(bar);
      if (now !== undefined) {
        const mark = element(doc, 'span', undefined, 'uhp-range-now');
        mark.style.insetInlineStart = at(now);
        track.append(mark);
      }
      const amounts = Math.round(result.household) === Math.round(high[i]!.household)
        ? dollars.format(result.household)
        : copy.amountRange(dollars.format(result.household), dollars.format(high[i]!.household));
      row.append(element(doc, 'span', copy.model(result.model.id), 'uhp-range-name'), track, element(doc, 'span', amounts, 'uhp-range-amount'));
      return row;
    }));
    rangeBars.setAttribute('aria-label', copy.rangeChartLabel);
    setText(rangeLegend, now === undefined ? copy.rangeChartScale(dollars.format(top))
      : `${copy.rangeChartNow(isExample ? copy.exampleLine : copy.currentLine, dollars.format(now))} ${copy.rangeChartScale(dollars.format(top))}`);
  }
  results.append(resultsHeading, callout, cards, chart.figure, rangeChart, notes, householdLive);

  // A bar that follows the thumb down the form on narrow screens, so the answer stays in view.
  // It repeats the range shown above the results, so it is hidden from assistive technology.
  const sticky = element(doc, 'a', undefined, 'uhp-sticky');
  sticky.href = `#${results.id}`;
  sticky.tabIndex = -1;
  sticky.setAttribute('aria-hidden', 'true');
  const stickyRange = element(doc, 'strong');
  const stickyText = element(doc, 'span');
  stickyText.append(`${copy.sticky} `, stickyRange, ` ${copy.stickyYear}`);
  sticky.append(stickyText, element(doc, 'span', `${copy.stickyGo} ↓`, 'uhp-sticky-go'));

  if (answered) {
    layout.classList.add('uhp-answered');
    layout.append(fold);
  }
  layout.append(inputs, sticky, results);
  household.append(layout);

  let shownHint: string | undefined;
  let announcedNote: string | undefined;
  let announcedCoverage: string | undefined;
  let announcedLoss: string | undefined;
  let announcedExample: string | undefined;

  function updateHousehold(quiet = false) {
    // Boxes this calculator fills in itself (the example cost, a cleared payroll) move their sliders too.
    for (const pair of [payrollSlider, wagesSlider, costSlider]) pair.sync();
    // The empty wages box says what it stands for, the amount its slider rests at.
    const allIncome = incomeNow();
    wages.control.placeholder = allIncome === undefined ? '' : copy.wagesAllIncome(fieldAmount.format(allIncome));
    for (const button of buttons) {
      const pressed = Number(button.dataset['size']) === householdSize;
      button.setAttribute('aria-pressed', String(pressed));
      button.classList.toggle('uhp-active', pressed);
    }
    setText(sizeHint, exemptionHint(householdSize));

    const amount = income.read();
    if (answered) {
      setText(foldSummary, fromExample && incomeIsSample ? copy.exampleSummary
        : opened.get(options) === 'partial' ? copy.partialSummary
        : amount === undefined ? coverageCopy[coverage.kind].label
          : copy.answersSummary(coverageCopy[coverage.kind].label, householdSize, dollars.format(amount)));
    }
    if (amount !== undefined) slider.value = String(positionOf(amount));
    // The slider only reaches round amounts; announce the income the results use.
    slider.setAttribute('aria-valuetext', dollars.format(amount ?? incomeAt(slider.valueAsNumber)));
    // The field's own error, when there is one, is read before the guidance.

    const kind = employer.value as EmployerKind;
    wages.field.hidden = kind === 'none';
    wages.control.disabled = kind === 'none';
    const needsPayroll = usesPayroll(kind);
    payroll.field.hidden = !needsPayroll;
    const payrollUnknown = needsPayroll && payrollUnknownBox.checked;
    payroll.field.querySelector<HTMLElement>('.uhp-money')!.hidden = payrollUnknown;
    payrollSlider.slider.hidden = payrollUnknown;
    payrollSlider.slider.disabled = !needsPayroll || payrollUnknown;
    wagesSlider.slider.disabled = kind === 'none';
    payroll.hint = kind === 'private' && !payrollUnknown ? copy.payrollHint : '';
    payroll.control.disabled = !needsPayroll || payrollUnknown;
    payroll.control.required = needsPayroll && !payrollUnknown;
    const payrollAmount = payroll.read();
    const wagesAmount = wages.read();
    // The example follows the household. It replaces only an amount this calculator put in the box.
    if (amount !== undefined) sampleIncome = amount;
    const sample = sampleNow();
    if (costIsSample) currentCost.value = sample.amount;
    const hint = sampleHint(sample);
    if (hint.lead !== shownHint) currentCost.hint = shownHint = hint.lead;
    currentCost.more = sourceOf(hint);
    const baseline = currentCost.read();
    setText(useSample, (sample.amount > 0 ? copy.useExample : copy.useZero)(dollars.format(sample.amount)));
    useSample.hidden = costIsSample || baseline === sample.amount;
    costEnteredFor ??= costIsSample ? undefined : coverage.kind;
    currentCost.note = !costIsSample && baseline !== undefined && costEnteredFor !== undefined && costEnteredFor !== coverage.kind && coverage.kind !== 'none'
      ? copy.costCarried(dollars.format(baseline), coverageCopy[costEnteredFor].label, coverageCopy[coverage.kind].label)
      : '';
    currentCost.field.classList.toggle('uhp-cost-carried', !costIsSample && costEnteredFor !== undefined && costEnteredFor !== coverage.kind);
    // Wages above income are accepted; the note says how the bill is figured then.
    const lossNote = kind !== 'none' && amount !== undefined && wagesAmount !== undefined && wagesAmount > amount
      ? copy.wagesAboveIncomeNote : undefined;
    // One line under the box; how it is figured opens under it, so the form stays short.
    wages.note = lossNote ? copy.wagesAboveIncomeLead : '';
    wagesLoss.details.hidden = !lossNote;
    const note = coverageCopy[coverage.kind].note;
    coverageNote.replaceChildren();
    if (note) coverageNote.append(element(doc, 'strong', `${coverageCopy[coverage.kind].label}:`), ` ${note}`);
    coverageNote.hidden = !note;
    assumptions.hidden = coverage.kind !== 'employer' || kind === 'none';

    // Wages that are not an amount stop the results rather than being guessed at.
    const missing = amount === undefined || (needsPayroll && !payrollUnknown && payrollAmount === undefined) || wages.invalid;
    rateNote.hidden = missing;
    if (missing) employer.removeAttribute('aria-describedby');
    else employer.setAttribute('aria-describedby', rateNote.id);
    cards.hidden = missing;
    employerLine.hidden = missing;
    sizeHint.hidden = missing;
    resultsHeading.hidden = missing;
    sticky.hidden = missing;
    if (missing) {
      cards.replaceChildren();
      rangeChart.hidden = true;
      chart.update(undefined);
      rateNote.textContent = '';
      const blocking = amount === undefined ? income : needsPayroll && !payrollUnknown && payrollAmount === undefined ? payroll : wages;
      const prompt = amount === undefined ? copy.enterIncome
        : blocking === payroll ? copy.enterPayroll : copy.amountPrompt;
      setText(householdStatus, blocking === wages ? wages.message ?? prompt : prompt);
      // Announce the field's own error when there is one, so a rejected entry is heard.
      const fieldMessage = blocking.message;
      householdAnnouncer.say(fieldMessage ?? prompt, quiet);
      announcedNote = undefined;
      announcedCoverage = undefined;
      announcedLoss = undefined;
      return;
    }

    // With the payroll not known, each bill is a range between two true bounds: the largest
    // employers (top payroll tax rate, largest worker credit) and an employer too small to owe the tax (no credit).
    const bills = MODELS.map(model =>
      bill(model, amount, householdSize, kind, payrollUnknown ? LARGEST_PAYROLL : payrollAmount, wagesAmount));
    const highBills = payrollUnknown
      ? MODELS.map(model => bill(model, amount, householdSize, kind, NO_TAX_PAYROLL, wagesAmount)) : undefined;
    const totals = [...bills, ...(highBills ?? [])].map(result => result.household);
    const low = dollars.format(Math.min(...totals));
    const high = dollars.format(Math.max(...totals));
    householdStatus.replaceChildren(
      element(doc, 'strong', copy.rangeLead(MODELS.length)),
      ` ${low === high ? copy.singleAmount(low) : copy.range(low, high)}`,
    );
    setText(stickyRange, copy.stickyRange(low, high));
    if (highBills && highBills.some((result, i) => Math.round(result.household) !== Math.round(bills[i]!.household))) {
      householdStatus.append(` ${guide.payrollSpread}`);
    }
    // An uninsured household's bills are not compared with what it pays now, so only the income can be an example then.
    const examples = [
      sizeIsSample
        ? fieldLink(copy.exampleSize(householdSize), buttons[SIZES.indexOf(householdSize)]!) : undefined,
      incomeIsSample && amount === DEFAULT_INCOME
        ? fieldLink(copy.exampleIncome(dollars.format(amount)), income.control) : undefined,
      payrollIsSample && needsPayroll && !payrollUnknown && payrollAmount !== undefined
        ? fieldLink(copy.examplePayroll(dollars.format(payrollAmount)), payroll.control) : undefined,
      // An uninsured household's bills are not compared with what it pays now.
      costIsSample && baseline !== undefined && coverage.kind !== 'none'
        ? fieldLink(copy.exampleCost(dollars.format(baseline)), currentCost.control) : undefined,
    ].filter((link): link is HTMLAnchorElement => link !== undefined);
    exampleNote.replaceChildren();
    exampleNote.hidden = examples.length === 0;
    if (examples.length) {
      exampleNote.append(element(doc, 'strong', copy.exampleLead), ' ');
      examples.forEach((link, i) => exampleNote.append(i ? ', ' : '', link));
      exampleNote.append(`. ${copy.exampleTail}`);
    }
    const rates = payrollUnknown ? copy.payrollUnknownNote : employerNote(kind, payrollAmount);
    setText(rateNote, rates);
    const selectedEmployer = employer.selectedOptions[0].text;
    let comparison: string | undefined;
    // When the example line is said too, it already says the amount is an example.
    const exampleSaid = exampleNote.textContent === announcedExample ? undefined : exampleNote.textContent || undefined;
    if (baseline !== undefined) {
      comparison = (costIsSample && !exampleSaid ? copy.comparisonExample : copy.comparisonSummary)(dollars.format(baseline));
    } else if (currentCost.invalid) comparison = copy.comparisonSkipped;
    // How the household is covered, and its note, are said when they change.
    const coverageSaid = [`${copy.coverage}: ${coverageCopy[coverage.kind].label}.`, note].filter(Boolean).join(' ');
    householdAnnouncer.say([
      coverageSaid === announcedCoverage ? undefined : coverageSaid,
      householdStatus.textContent,
      copy.householdContext(dollars.format(amount), householdSize, selectedEmployer,
        payrollAmount === undefined ? undefined : dollars.format(payrollAmount),
        kind === 'none' || wagesAmount === undefined ? undefined : dollars.format(wagesAmount)),
      // The note changes only with the employer or payroll; say it again only when it does.
      rates === announcedNote ? undefined : rates,
      // Said when wages first pass the income, not with every keystroke after.
      lossNote === announcedLoss ? undefined : lossNote,
      comparison,
      // Which amounts are examples is said when that changes, not with every keystroke.
      exampleSaid,
    ].filter(Boolean).join(' '), quiet);
    announcedExample = exampleNote.textContent ?? undefined;
    announcedNote = rates;
    announcedLoss = lossNote;
    announcedCoverage = coverageSaid;
    const onWages = grouped(bills.map(result => dollars.format(result.employer)));
    employerLine.hidden = payrollUnknown || bills.every(result => result.employer < 0.5);
    setText(employerLine, onWages.length === 1
      ? copy.employerOnWages(onWages[0][0])
      : copy.employerOnWagesBy(list.format(onWages.map(([sum, ids]) => copy.employerOnWagesIn(sum, modelsLabel(ids))))));
    cards.replaceChildren(...bills.map((result, i) =>
      billCard(doc, innerLevel + 1, result, i, baseline, coverage.kind, costIsSample, highBills?.[i],
        [copy.atLargest, copy.atSmallest])));
    cards.classList.toggle('uhp-rows-ranged', payrollUnknown);
    const noChart = payrollUnknown;
    chart.figure.hidden = noChart;
    rangeChart.hidden = !noChart;
    if (noChart) drawRanges(bills, highBills!, coverage.kind === 'none' ? undefined : baseline, costIsSample);
    if (noChart) return;
    // The chart keeps the entered share of income as wages at every income it draws. The share is
    // above 1 when wages are more than the income, and has no value at $0 of income, where it is drawn as 0.
    const wageShare = kind === 'none' || wagesAmount === undefined ? undefined
      : amount === 0 ? 0 : wagesAmount / amount;
    chart.update({ income: amount, size: householdSize, employer: kind, payroll: payrollAmount, wageShare, currentCost: baseline, currentIsExample: costIsSample, bills });
  }

  coverageSelect.addEventListener('change', () => {
    coverage = COVERAGES.find(c => c.kind === coverageSelect.value) ?? COVERAGES[0];
    // Choosing how you are covered fills in the example cost and, where the choice implies it,
    // the employer, but only over what this calculator filled in itself, never over the reader's entries.
    if (!employerChosen) employer.value = coverage.employer;
    // The Medicare note points at the Social Security guidance under the income box, so show it.
    if (coverage.kind === 'medicare') income.openHelp();
    updateHousehold();
  });
  useSample.addEventListener('click', () => {
    currentCost.value = sampleNow().amount;
    costIsSample = true;
    costEnteredFor = undefined;
    // The button goes away once its amount is in the box, so focus moves to the box.
    currentCost.control.focus();
    updateHousehold();
  });
  currentCost.control.addEventListener('input', () => { costIsSample = false; costEnteredFor = coverage.kind; });
  income.control.addEventListener('input', () => { incomeIsSample = false; });
  payroll.control.addEventListener('input', () => { payrollIsSample = false; });
  payrollUnknownBox.addEventListener('change', () => {
    payrollIsSample = false;
    updateHousehold();
  });
  slider.addEventListener('input', () => {
    incomeIsSample = false;
    income.control.value = fieldAmount.format(incomeAt(slider.valueAsNumber));
    updateHousehold();
  });
  for (const control of [income.control, payroll.control, wages.control, currentCost.control]) {
    control.addEventListener('input', () => updateHousehold());
  }
  employer.addEventListener('change', () => {
    employerChosen = true;
    updateHousehold();
  });

  // ------------------------------------------------------------- business
  const business = element(doc, 'section', undefined, 'uhp-section uhp-business');
  sectionTitle(business, copy.business);
  const businessLayout = element(doc, 'div', undefined, 'uhp-calc');
  const businessInputs = element(doc, 'div', undefined, 'uhp-inputs');
  const businessKind = select(doc, id('business-kind'), employers.filter(option => option.value !== 'none'),
    options.initialBusinessKind === 'public' ? 'public' : 'private');
  const businessPayroll = moneyField(doc, id('business-payroll'), copy.businessPayroll, {
    initial: amountOption(options.initialBusinessPayroll, true) ?? DEFAULT_BUSINESS_PAYROLL,
    requiredPrompt: copy.enterBusinessPayroll,
    positive: true,
  });
  businessPayroll.control.required = true;
  const spend = moneyField(doc, id('spend'), copy.businessSpend, {
    initial: amountOption(options.initialBusinessSpend) ?? DEFAULT_BUSINESS_SPEND,
    hint: copy.businessSpendHint,
  });
  businessInputs.append(labeled(doc, copy.businessKind, businessKind), businessPayroll.field, spend.field);
  const businessResults = element(doc, 'div', undefined, 'uhp-results');
  const businessHeading = heading(doc, innerLevel, copy.businessResults, 'uhp-results-title uhp-visually-hidden');
  const businessCards = element(doc, 'div', undefined, 'uhp-bills uhp-bills-few');
  const businessNote = element(doc, 'p', copy.businessAssumption, 'uhp-hint');
  const businessScope = element(doc, 'p', copy.businessScope, 'uhp-hint uhp-business-scope');
  const businessStatus = element(doc, 'p', undefined, 'uhp-result-status');
  const businessLive = status(doc);
  const businessAnnouncer = announcer(businessLive);
  businessResults.append(businessHeading, businessStatus, businessCards, businessScope, businessNote, businessLive);
  businessLayout.append(businessInputs, businessResults);
  business.append(businessLayout);

  function updateBusiness(quiet = false) {
    const yearlyPayroll = businessPayroll.read();
    const baseline = spend.read();
    const missing = yearlyPayroll === undefined;
    businessCards.hidden = missing;
    businessNote.hidden = missing;
    businessScope.hidden = missing;
    businessStatus.hidden = !missing;
    if (missing) {
      businessCards.replaceChildren();
      setText(businessStatus, copy.enterBusinessPayroll);
      businessAnnouncer.say(businessPayroll.message ?? copy.enterBusinessPayroll, quiet);
      return;
    }

    const taxes = MODELS.map(model => businessKind.value === 'public'
      ? employerRate('public', model, yearlyPayroll) * yearlyPayroll
      : payrollTax(yearlyPayroll, model));
    // Models that would charge this employer the same tax share one card.
    const groups = grouped(taxes.map(tax => dollars.format(tax)));
    businessCards.replaceChildren(...groups.map(([amount, ids]) => {
      const tax = taxes[MODELS.findIndex(model => String(model.id) === ids[0])];
      const card = element(doc, 'article', undefined, 'uhp-bill');
      card.append(heading(doc, innerLevel + 1, modelsLabel(ids), 'uhp-bill-title'));
      const total = element(doc, 'p', amount, 'uhp-bill-amount');
      total.append(element(doc, 'span', ` ${copy.perYear}`));
      card.append(total);
      if (baseline !== undefined) {
        const delta = Math.round(tax) - Math.round(baseline);
        card.append(delta === 0
          ? verdictLine(doc, copy.sameAsSpend, 'same')
          : delta < 0
            ? verdictLine(doc, copy.lessThanSpend(dollars.format(-delta)), 'less')
            : verdictLine(doc, copy.moreThanSpend(dollars.format(delta)), 'more'));
      }
      card.append(element(doc, 'p', copy.businessShare(share(tax / yearlyPayroll)), 'uhp-hint uhp-bill-detail'));
      return card;
    }));
    const amounts = groups.map(([amount, ids]) => copy.modelAmount(modelsLabel(ids), amount)).join(' ');
    let comparison: string | undefined;
    if (baseline !== undefined) comparison = copy.comparisonSummary(dollars.format(baseline));
    else if (spend.invalid) comparison = copy.comparisonSkipped;
    businessAnnouncer.say([copy.businessSummary(amounts), comparison].filter(Boolean).join(' '), quiet);
  }

  businessKind.addEventListener('change', () => updateBusiness());
  for (const control of [businessPayroll.control, spend.control]) {
    control.addEventListener('input', () => updateBusiness());
  }

  const show = options.show === 'household' || options.show === 'employer' ? options.show : 'all';
  if (withHeader) root.append(header);
  if (show !== 'employer') root.append(household);
  if (show !== 'household') {
    // After the household questions the employer calculator is one closed line: its example figures are nobody's answers.
    if (answered && show === 'all') {
      const folded = element(doc, 'details', undefined, 'uhp-employer-fold');
      folded.append(element(doc, 'summary', copy.employerFold), business);
      root.append(folded);
    } else root.append(business);
  }
  root.append(element(doc, 'p', copy.privacy, 'uhp-privacy'));
  // Keep widget controls independent of any form that contains the host.
  root.querySelectorAll('input, select, button').forEach(control => control.setAttribute('form', id('unowned-form')));
  host.replaceChildren(root);
  // The first state is on the page when it loads; only later changes are announced.
  updateHousehold(true);
  updateBusiness(true);

  // Closed guidance would not print, and its caveats belong on paper too.
  // Paper shows the guidance a screen folds away: the details, and each field's help.
  const openForPrint = () => {
    root.querySelectorAll('details.uhp-more').forEach(node => { (node as HTMLDetailsElement).open = true; });
    root.querySelectorAll<HTMLButtonElement>('.uhp-help-toggle[aria-expanded="false"]:not([hidden])').forEach(toggle => toggle.click());
  };
  doc.defaultView?.addEventListener('beforeprint', openForPrint);
  if (coverage.kind === 'medicare') income.openHelp();

  const destroy = () => {
    doc.defaultView?.removeEventListener('beforeprint', openForPrint);
    chart.destroy();
    householdAnnouncer.stop();
    businessAnnouncer.stop();
    root.remove();
    if (mounted.get(host) === destroy) mounted.delete(host);
  };
  mounted.set(host, destroy);
  return destroy;
}
