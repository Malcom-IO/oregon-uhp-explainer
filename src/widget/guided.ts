/**
 * The guided start (#71). One question at a time, nothing filled in for the
 * reader, and no result until the questions are answered. The full calculator then
 * opens holding the answers, where each can be changed.
 */
import { COST_SCALE, INCOME_SCALE, PAYROLL_SCALE } from '../model/income-scale';
import type { SliderScale } from '../model/income-scale';
import { statusQuo } from '../model/status-quo';
import { EMPLOYERS, MODELS } from '../model/uhp-model';
import type { EmployerKind } from '../model/uhp-model';
import { amountSlider, element, groupWhileTyping, heading, parseAmount } from './dom';
import { compactDollars, copy, coverageCopy, currentCostHint, dollars, employerLabel, fieldAmount, guide, locale } from './strings';
import type { CoverageKind } from './strings';
import type { WidgetOptions } from './index';

type Step = 'coverage' | 'size' | 'income' | 'employer' | 'payroll' | 'cost';
type PayrollAnswer = 'known' | 'unknown';

export interface Answers {
  coverage?: CoverageKind;
  size?: number;
  income?: number;
  employer?: EmployerKind;
  allWages?: boolean;
  wages?: number;
  payrollAnswer?: PayrollAnswer;
  payroll?: number;
  cost?: number;
  /** The reader chose the example over an amount of their own. */
  costExample?: boolean;
  /** The coverage the cost was given for. Until the cost question is passed again, it is no answer for another. */
  costFor?: CoverageKind;
}

const COVERAGES: readonly CoverageKind[] = ['employer', 'own', 'medicare', 'ohp', 'none'];

/** The answers a full calculator holds, as the questions keep them, so the reader can go through the questions again. */
function answersFrom(held: WidgetOptions): Answers {
  // NaN is the calculator's word for a box holding text that is not an amount: that question is asked again.
  const given = (value: number | undefined) => value === undefined || Number.isNaN(value) ? undefined : value;
  const answers: Answers = {
    coverage: held.initialCoverage,
    size: held.initialHouseholdSize,
    income: given(held.initialIncome),
    employer: held.initialEmployer,
  };
  if (answers.employer !== undefined && answers.employer !== 'none' && !Number.isNaN(held.initialWages)) {
    answers.allWages = held.initialWages === undefined;
    answers.wages = held.initialWages;
  }
  if (answers.employer === 'private') {
    if (held.initialPayrollUnknown) answers.payrollAnswer = 'unknown';
    else if (given(held.initialPayroll) !== undefined) {
      answers.payrollAnswer = 'known';
      answers.payroll = held.initialPayroll;
    }
  }
  if (answers.coverage !== undefined && answers.coverage !== 'none' && !Number.isNaN(held.initialCurrentCost)) {
    answers.costExample = held.initialCurrentCost === undefined;
    answers.cost = held.initialCurrentCost;
    answers.costFor = answers.coverage;
  }
  return answers;
}

export function mountGuided(
  host: HTMLElement,
  options: WidgetOptions,
  full: {
    /** Opens the full calculator in the host: on the reader's answers, or on the example household. */
    /** `partial`: skipped partway, so some of what the calculator holds are its examples, not answers. */
    mount: (host: HTMLElement, options: WidgetOptions, opened: 'answers' | 'partial' | 'example') => () => void;
    /** Opens the questions again in the host, holding these answers. */
    guide: (host: HTMLElement, options: WidgetOptions, resume?: Answers) => () => void;
    sizes: readonly number[];
  },
  /** Answers to start with, when the reader comes back from the full calculator. Focus then moves to the first question. */
  resume?: Answers,
): () => void {
  const doc = host.ownerDocument;
  const level = [1, 2, 3].includes(options.headingLevel as number) ? options.headingLevel as number : 2;
  const root = element(doc, 'div', undefined, 'oregon-uhp uhp-root');
  root.lang = locale;
  if (options.theme === 'light' || options.theme === 'dark') root.dataset['uhpTheme'] = options.theme;
  if (options.header !== false) {
    const header = element(doc, 'div', undefined, 'uhp-header');
    header.append(
      element(doc, 'p', copy.snapshot, 'uhp-snapshot'),
      heading(doc, level, copy.title, 'uhp-title'),
      element(doc, 'p', copy.intro(MODELS.length), 'uhp-intro'),
    );
    root.append(header);
  }
  const card = element(doc, 'form', undefined, 'uhp-guide');
  card.noValidate = true;
  root.append(card, element(doc, 'p', copy.privacy, 'uhp-privacy'));
  host.replaceChildren(root);

  const answers: Answers = { ...resume };
  let step: Step = 'coverage';
  let uid = 0;
  // Ids are the calculator's own, and stay apart from a second calculator on the page.
  let mountId = 0;
  let prefix: string;
  do prefix = `oregon-uhp-guide-${++mountId}`; while (doc.querySelector(`[id^="${prefix}-"]`));
  const id = (name: string) => `${prefix}-${name}-${++uid}`;

  /** The questions this household gets, in order; `employer` stands in for an answer chosen but not yet kept. */
  const path = (employer = answers.employer): Step[] => [
    'coverage', 'size', 'income', 'employer',
    ...(employer === undefined || employer === 'private' ? ['payroll' as const] : []),
    ...(answers.coverage === 'none' ? [] : ['cost' as const]),
  ];

  /** Back to the questions from the full calculator, with the answers it holds now. */
  const restart = (held?: WidgetOptions) => { showing = full.guide(host, options, held ? answersFrom(held) : {}); };
  // What took the questions' place in the host, so the function `mount` returned still removes it.
  let showing: (() => void) | undefined;
  /** Opens the full calculator, holding the answers; with none, on the Board's example household. */
  function finish(example = false) {
    // "No, not all wages" with no wages given is no answer about wages.
    if (answers.allWages === false && answers.wages === undefined) answers.allWages = undefined;
    // A cost given for one coverage is not the reader's answer for another until that question is passed again.
    const costStands = answers.costFor === undefined || answers.costFor === answers.coverage;
    const all = answers.coverage !== undefined && answers.size !== undefined && answers.income !== undefined
      && answers.employer !== undefined
      && (answers.employer === 'none' || answers.allWages !== undefined)
      && (answers.employer !== 'private' || answers.payrollAnswer !== undefined)
      && (answers.coverage === 'none' || (costStands && (answers.costExample !== undefined || answers.cost !== undefined)));
    // Skipped partway, the calculator fills the rest with its examples. Going back to the questions
    // then brings back what the reader answered in them, never the calculator's examples as answers.
    const given = { ...answers };
    const again = example ? () => restart() : all ? restart : () => { showing = full.guide(host, options, given); };
    const next: WidgetOptions = { ...options, guided: false, onStartOver: again };
    if (example) {
      // The Board's example household is the calculator's own starting values, not a host's.
      Object.assign(next, {
        initialCoverage: undefined,
        initialHouseholdSize: undefined,
        initialIncome: undefined,
        initialEmployer: undefined,
        initialWages: undefined,
        initialPayroll: undefined,
        initialPayrollUnknown: false,
        initialCurrentCost: undefined,
      } satisfies WidgetOptions);
    } else {
      // Every value the questions ask about is the reader's answer or nothing: a host's own
      // starting wages, payroll or cost must not arrive looking like something the reader said.
      Object.assign(next, {
        initialCoverage: answers.coverage,
        initialHouseholdSize: answers.size,
        initialIncome: answers.income,
        initialEmployer: answers.employer,
        initialWages: undefined,
        initialPayroll: undefined,
        initialPayrollUnknown: false,
        initialCurrentCost: undefined,
      } satisfies WidgetOptions);
      if (answers.employer !== 'none' && answers.allWages === false) next.initialWages = answers.wages;
      if (answers.employer === 'private') {
        if (answers.payrollAnswer === 'known') next.initialPayroll = answers.payroll;
        else if (answers.payrollAnswer === 'unknown') next.initialPayrollUnknown = true;
      }
      if (answers.coverage !== 'none' && costStands && !answers.costExample) next.initialCurrentCost = answers.cost;
    }
    showing = full.mount(host, next, example ? 'example' : all ? 'answers' : 'partial');
    const title = host.querySelector<HTMLElement>('.uhp-results-title');
    if (title) {
      title.tabIndex = -1;
      // The results open at the top of the calculator, not wherever the heading happens to scroll to.
      title.focus({ preventScroll: true });
      const top = host.querySelector<HTMLElement>('.uhp-section') ?? title;
      const { top: at } = top.getBoundingClientRect();
      const view = doc.defaultView?.innerHeight ?? 0;
      if (at < 0 || at > view / 3) top.scrollIntoView?.({ block: 'start' });
    }
  }

  /**
   * Every dollar box has a slider under it (#78). It starts at the left with the box empty:
   * nothing counts as an answer until the reader types or drags.
   */
  function slide(box: { field: HTMLElement; input: HTMLInputElement }, scale: SliderScale, label: string, floor = 0) {
    const { slider, ends } = amountSlider(doc, box.input, scale, {
      label, floor, empty: guide.noAnswer,
      format: amount => dollars.format(amount), field: amount => fieldAmount.format(amount), ends: amount => compactDollars.format(amount),
    });
    box.field.querySelector('.uhp-money')!.after(slider, ends);
  }

  /** An "or" answer already given shows as chosen, until the reader types an amount instead. */
  function chosen(button: HTMLButtonElement, input: HTMLInputElement, held: () => boolean) {
    const show = () => button.setAttribute('aria-pressed', String(held() && input.value.trim() === ''));
    input.addEventListener('input', show);
    show();
  }

  /** The other way to answer, after Back and Next: Next stays right under what the reader fills in. */
  function alternative(...nodes: HTMLElement[]) {
    const group = element(doc, 'div', undefined, 'uhp-guide-alt');
    group.append(element(doc, 'p', guide.or, 'uhp-guide-or'), ...nodes);
    return group;
  }

  /** A group of radio rows, each with a label and an optional line under it. */
  function choices<T extends string>(
    legend: string | undefined, items: readonly { value: T; label: string; more?: string }[], chosen: T | undefined,
    onChange?: (value: T) => void,
  ) {
    const group = element(doc, 'fieldset', undefined, 'uhp-choices');
    if (legend) group.append(element(doc, 'legend', legend));
    const name = id('choice');
    for (const item of items) {
      const row = element(doc, 'label', undefined, 'uhp-choice');
      const radio = element(doc, 'input');
      radio.type = 'radio';
      radio.id = id('option');
      radio.name = name;
      radio.value = item.value;
      radio.checked = item.value === chosen;
      radio.addEventListener('change', () => onChange?.(item.value));
      const text = element(doc, 'span');
      text.append(element(doc, 'strong', item.label));
      if (item.more) text.append(element(doc, 'span', item.more, 'uhp-hint'));
      const mark = element(doc, 'span', undefined, 'uhp-mark');
      mark.setAttribute('aria-hidden', 'true');
      row.append(radio, mark, text);
      group.append(row);
    }
    return {
      group,
      /** Where focus goes when nothing is chosen: the chosen radio, or the first. */
      get first() {
        return group.querySelector<HTMLInputElement>('input:checked') ?? group.querySelector<HTMLInputElement>('input')!;
      },
      get value() {
        return group.querySelector<HTMLInputElement>('input:checked')?.value as T | undefined;
      },
    };
  }

  /** A dollar box with its label above it. Nothing is filled in unless the reader already answered. */
  function money(label: string, value: number | undefined, hint?: string, showLabel = true) {
    const field = element(doc, 'div', undefined, 'uhp-field');
    const input = element(doc, 'input');
    input.id = id('amount');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    if (value !== undefined) input.value = fieldAmount.format(value);
    groupWhileTyping(input);
    const caption = element(doc, 'label', label);
    caption.htmlFor = input.id;
    // Where the question above is the label, the caption is kept for assistive technology only.
    if (!showLabel) {
      caption.hidden = true;
      input.setAttribute('aria-label', label);
    }
    const box = element(doc, 'div', undefined, 'uhp-money');
    const sign = element(doc, 'span', '$');
    sign.setAttribute('aria-hidden', 'true');
    box.append(sign, input);
    field.append(caption, box);
    if (hint) field.append(element(doc, 'p', hint, 'uhp-hint'));
    return {
      field, input,
      /** The amount, undefined when empty, NaN when it is not an amount. */
      read: () => parseAmount(input.value),
    };
  }

  /**
   * Help shown in full, led by what it is about. The questions have the room for every word the
   * full calculator keeps behind its "?" buttons, so nothing here has to be opened (#80).
   */
  function details(summary: string, text: string) {
    const node = element(doc, 'p', undefined, 'uhp-hint uhp-guide-help');
    node.append(element(doc, 'strong', summary), ` ${text}`);
    return node;
  }

  function render() {
    const steps = path();
    const index = steps.indexOf(step);
    const progress = element(doc, 'p', guide.progress(index + 1, steps.length), 'uhp-guide-step');
    progress.id = id('step');
    // Under the calculator's title, or in its place where the host leaves the header out.
    const question = heading(doc, options.header !== false ? level + 1 : level, '', 'uhp-guide-q');
    question.tabIndex = -1;
    question.id = id('q');
    // Focus lands on the question, so "Question 2 of 6" is read with it.
    question.setAttribute('aria-describedby', progress.id);
    const body = element(doc, 'div', undefined, 'uhp-guide-body');
    const error = element(doc, 'p', undefined, 'uhp-field-error uhp-guide-error');
    error.id = id('error');
    error.hidden = true;

    /** Reads this step's answer into `answers`; returns what is wrong, and where, if it cannot. */
    let accept: () => { message: string; focus?: HTMLElement } | undefined = () => undefined;
    /** On a skip, forgets what this screen was answered with before, when it no longer holds an answer. */
    let forget = () => {};
    const extras: HTMLElement[] = [];

    if (step === 'coverage') {
      question.textContent = guide.coverage;
      const pick = choices(undefined, COVERAGES.map(kind => (
        { value: kind, label: coverageCopy[kind].label, more: guide.coverageMore[kind] })), answers.coverage);
      pick.group.setAttribute('aria-labelledby', question.id);
      // The way past the questions is an "or", like the other way to answer the dollar questions.
      const explore = element(doc, 'button', guide.explore, 'uhp-button uhp-button-quiet');
      explore.type = 'button';
      explore.id = id('explore');
      explore.addEventListener('click', () => finish(true));
      body.append(pick.group, element(doc, 'p', guide.coverageHint, 'uhp-hint'));
      extras.push(alternative(explore));
      accept = () => {
        if (!pick.value) return { message: guide.chooseOne, focus: pick.first };
        // "I pay nothing" was an answer about the coverage it was given for, not about another.
        if (answers.coverage !== undefined && answers.coverage !== pick.value && answers.cost === 0) answers.cost = undefined;
        answers.coverage = pick.value;
        return undefined;
      };
    } else if (step === 'size') {
      question.textContent = guide.size;
      const pick = choices(undefined, full.sizes.map(size => ({ value: String(size), label: String(size) })),
        answers.size === undefined ? undefined : String(answers.size));
      pick.group.classList.add('uhp-choices-row', 'uhp-choices-num');
      pick.group.setAttribute('aria-labelledby', question.id);
      body.append(pick.group);
      accept = () => {
        if (!pick.value) return { message: guide.chooseOne, focus: pick.first };
        answers.size = Number(pick.value);
        return undefined;
      };
    } else if (step === 'income') {
      question.textContent = guide.income;
      const amount = money(copy.income, answers.income, copy.incomeHint, false);
      slide(amount, INCOME_SCALE, copy.slider);
      body.append(amount.field, details(copy.incomeMoreSummary, copy.incomeMore));
      accept = () => {
        const value = amount.read();
        if (value === undefined || Number.isNaN(value)) return { message: value === undefined ? guide.enterIncome : copy.amountPrompt, focus: amount.input };
        answers.income = value;
        return undefined;
      };
      forget = () => { answers.income = undefined; };
    } else if (step === 'employer') {
      question.textContent = guide.employer;
      const wagesBox = money(copy.wages, answers.wages);
      slide(wagesBox, INCOME_SCALE, copy.sliderWages);
      // Wages above the income are accepted, as in the full calculator; the reader is told here, not surprised later.
      const above = element(doc, 'p', undefined, 'uhp-hint uhp-field-note');
      above.id = id('note');
      wagesBox.input.setAttribute('aria-describedby', above.id);
      wagesBox.field.append(above, details(copy.wagesMoreSummary, copy.wagesMore));
      const compare = () => {
        const value = wagesBox.read();
        const applies = value !== undefined && answers.income !== undefined && value > answers.income;
        // Emptied while it does not apply: a hidden note is still read out with the box it describes.
        above.textContent = applies ? copy.wagesAboveIncomeNote : '';
        above.hidden = !applies;
      };
      wagesBox.input.addEventListener('input', compare);
      compare();
      const allWages = choices(guide.allWages, [
        { value: 'yes', label: guide.yes },
        { value: 'no', label: guide.no },
      ], answers.allWages === undefined ? undefined : answers.allWages ? 'yes' : 'no', value => { wagesBox.field.hidden = value !== 'no'; });
      allWages.group.classList.add('uhp-choices-row');
      const follow = element(doc, 'div', undefined, 'uhp-guide-follow');
      follow.append(allWages.group, wagesBox.field);
      wagesBox.field.hidden = answers.allWages !== false;
      const pick = choices(undefined, EMPLOYERS.map(({ kind, label }) => ({ value: kind, label: employerLabel(kind, label) })),
        answers.employer, kind => {
          follow.hidden = kind === 'none';
          // The employer decides whether the payroll question follows, so the count and the button follow it.
          const ahead = path(kind);
          progress.textContent = guide.progress(ahead.indexOf(step) + 1, ahead.length);
          next.textContent = last(ahead) ? guide.results : guide.next;
        });
      pick.group.setAttribute('aria-labelledby', question.id);
      follow.hidden = answers.employer === undefined || answers.employer === 'none';
      body.append(pick.group, follow);
      accept = () => {
        if (!pick.value) return { message: guide.chooseOne, focus: pick.first };
        // Each part is kept as soon as it is answered, so Back loses nothing.
        answers.employer = pick.value;
        if (pick.value !== 'none') {
          if (!allWages.value) return { message: guide.answerWages, focus: allWages.first };
          answers.allWages = allWages.value === 'yes';
          if (allWages.value === 'no') {
            const value = wagesBox.read();
            if (value === undefined || Number.isNaN(value)) {
              return { message: value === undefined ? guide.enterWages : copy.amountPrompt, focus: wagesBox.input };
            }
            answers.wages = value;
          }
        }
        return undefined;
      };
      // "No" with nothing in the box: `finish` then takes the wages question as unanswered.
      forget = () => { if (allWages.value === 'no') answers.wages = undefined; };
    } else if (step === 'payroll') {
      question.textContent = guide.payroll;
      // One box, or one button: the same shape as the cost question.
      const amount = money(guide.payrollBox, answers.payrollAnswer === 'known' ? answers.payroll : undefined, undefined, false);
      amount.field.querySelector('label')!.after(element(doc, 'p', guide.payrollWhy));
      // The slider starts at its first step: a payroll of $0 is not an answer.
      slide(amount, PAYROLL_SCALE, copy.sliderPayroll, 1);
      amount.field.append(element(doc, 'p', copy.payrollHint, 'uhp-hint'));
      body.append(amount.field);
      const unknown = element(doc, 'button', guide.payrollUnknown, 'uhp-button uhp-button-quiet');
      unknown.type = 'button';
      unknown.addEventListener('click', () => {
        answers.payrollAnswer = 'unknown';
        const after = path();
        if (after.indexOf(step) === after.length - 1) finish();
        else {
          step = after[after.indexOf(step) + 1]!;
          render();
        }
      });
      chosen(unknown, amount.input, () => answers.payrollAnswer === 'unknown');
      extras.push(alternative(unknown, element(doc, 'p', guide.payrollUnknownMore, 'uhp-hint')));
      accept = () => {
        const value = amount.read();
        // "I don't know", answered before, still stands while the box is empty.
        if (value === undefined && answers.payrollAnswer === 'unknown') return undefined;
        if (value === undefined || Number.isNaN(value) || value === 0) {
          return { message: value === undefined ? guide.enterPayroll : value === 0 ? copy.positivePrompt : copy.amountPrompt, focus: amount.input };
        }
        answers.payroll = value;
        answers.payrollAnswer = 'known';
        return undefined;
      };
      forget = () => { answers.payroll = undefined; answers.payrollAnswer = undefined; };
    } else {
      const kind = answers.coverage!;
      const sample = statusQuo(kind, answers.employer ?? 'none', answers.size!, answers.income!);
      const example = dollars.format(sample.amount);
      const hint = currentCostHint(kind, sample, { amount: example, size: answers.size!, publicEmployer: answers.employer === 'public' });
      question.textContent = guide.cost;
      const amount = money(copy.currentCost, answers.costExample ? undefined : answers.cost, undefined, false);
      slide(amount, COST_SCALE, copy.sliderCost);
      const lead = element(doc, 'p', hint.lead);
      amount.field.querySelector('label')!.after(lead);
      body.append(amount.field);
      // On the Oregon Health Plan, paying nothing is the reader's own answer. Anywhere else a $0 example is still an example.
      const nothing = kind === 'ohp' && sample.amount === 0;
      const useExample = element(doc, 'button', nothing ? guide.payNothing : guide.useExample(example), 'uhp-button uhp-button-quiet');
      useExample.type = 'button';
      useExample.addEventListener('click', () => {
        answers.costFor = kind;
        if (nothing) {
          answers.costExample = false;
          answers.cost = 0;
        } else answers.costExample = true;
        finish();
      });
      // "I pay nothing" is the reader's own $0, kept in the box; only the example shows as chosen.
      chosen(useExample, amount.input, () => !nothing && answers.costExample === true);
      extras.push(alternative(useExample, ...(nothing ? [] : [element(doc, 'p', guide.exampleLabeled, 'uhp-hint')])));
      if (hint.source) extras.push(details(copy.currentCostSource(example), hint.source));
      accept = () => {
        const value = amount.read();
        // The example, chosen before, still stands while the box is empty.
        if (value === undefined && answers.costExample && !nothing) {
          answers.costFor = kind;
          return undefined;
        }
        if (value === undefined || Number.isNaN(value)) {
          return { message: value === undefined ? (nothing ? guide.enterCostOrNothing : guide.enterCost) : copy.amountPrompt, focus: amount.input };
        }
        answers.cost = value;
        answers.costExample = false;
        answers.costFor = kind;
        return undefined;
      };
      forget = () => { answers.cost = undefined; answers.costExample = undefined; };
    }

    const nav = element(doc, 'div', undefined, 'uhp-guide-nav');
    if (index > 0) {
      const back = element(doc, 'button', guide.back, 'uhp-button uhp-button-quiet');
      back.type = 'button';
      back.addEventListener('click', () => {
        // Keep what this screen holds, where it is an answer; say nothing about what is not.
        accept();
        step = steps[index - 1]!;
        render();
      });
      nav.append(back);
    }
    const last = (after: Step[]) => after.indexOf(step) === after.length - 1;
    const next = element(doc, 'button', last(steps) ? guide.results : guide.next, 'uhp-button');
    next.type = 'submit';
    nav.append(next);
    card.onsubmit = event => {
      event.preventDefault();
      const problem = accept();
      clear();
      if (problem) {
        error.textContent = problem.message;
        error.hidden = false;
        const at = problem.focus ?? question;
        if (at instanceof (doc.defaultView?.HTMLInputElement ?? HTMLInputElement) && at.type === 'text') at.setAttribute('aria-invalid', 'true');
        // The message is read with the control it is about.
        at.setAttribute('aria-describedby', [at.getAttribute('aria-describedby'), error.id].filter(Boolean).join(' '));
        flagged = at;
        at.focus();
        return;
      }
      // The answer can change which questions follow.
      const after = path();
      if (last(after)) finish();
      else {
        step = after[after.indexOf(step) + 1]!;
        render();
      }
    };
    // A message goes away as soon as the reader answers, not at the next press of Next.
    let flagged: HTMLElement | undefined;
    function clear() {
      if (error.hidden) return;
      error.hidden = true;
      error.textContent = '';
      flagged?.removeAttribute('aria-invalid');
      const rest = (flagged?.getAttribute('aria-describedby') ?? '').split(' ').filter(part => part && part !== error.id).join(' ');
      if (rest) flagged?.setAttribute('aria-describedby', rest);
      else flagged?.removeAttribute('aria-describedby');
      flagged = undefined;
    }
    card.oninput = clear;
    card.onchange = clear;
    // A short question after a long one would snap the card, and the page under it, to a new
    // size. The card glides there instead; a reader who turns motion off gets the new size at once.
    const from = card.getBoundingClientRect().height;
    // From the second question on: a way out that does not take one Back for every question answered.
    const top = element(doc, 'div', undefined, 'uhp-guide-top');
    top.append(progress);
    if (index > 0) {
      const jump = element(doc, 'span', undefined, 'uhp-guide-jump');
      const over = element(doc, 'button', guide.startOver, 'uhp-sample');
      over.type = 'button';
      over.addEventListener('click', () => restart());
      const skip = element(doc, 'button', guide.skip, 'uhp-sample');
      skip.type = 'button';
      skip.addEventListener('click', () => {
        // What this screen holds counts, if it is an answer; if it is not, neither does what it held before.
        if (accept()) forget();
        finish();
      });
      jump.append(over, skip);
      top.append(jump);
    }
    card.replaceChildren(top, question, body, error, nav, ...extras);
    const to = card.getBoundingClientRect().height;
    const still = doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    if (glides && !still && from > 0 && Math.abs(to - from) > 1 && typeof card.animate === 'function') {
      resizing?.cancel();
      card.style.overflow = 'hidden';
      const glide = card.animate([{ blockSize: `${from}px` }, { blockSize: `${to}px` }], { duration: 200, easing: 'ease-out' });
      resizing = glide;
      // Only the latest glide lets the card's contents show past its edge again.
      const settle = () => { if (resizing === glide) card.style.overflow = ''; };
      glide.onfinish = settle;
      glide.oncancel = settle;
    }
    error.setAttribute('role', 'alert');
    glides = true;
    // Not on first load: the page should not take focus before the reader acts.
    if (rendered) {
      question.focus({ preventScroll: true });
      // Only when the question itself is off the screen does the page move, and then just to its top.
      const { top } = card.getBoundingClientRect();
      if (top < 0 || top > (doc.defaultView?.innerHeight ?? Infinity)) card.scrollIntoView?.({ block: 'start' });
    }
    rendered = true;
  }
  // Coming back from the full calculator, focus moves to the first question.
  let rendered = resume !== undefined;
  let resizing: Animation | undefined;
  // The first question appears at its size; the card glides only from one question to the next.
  let glides = false;
  render();

  return () => {
    root.remove();
    showing?.();
  };
}
