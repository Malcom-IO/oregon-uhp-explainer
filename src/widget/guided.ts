/**
 * MOCKUP (#71): the guided start. One question at a time, nothing filled in for the
 * reader, and no result until the questions are answered. The full calculator then
 * opens holding the answers, where each can be changed.
 */
import { statusQuo } from '../model/status-quo';
import { EMPLOYERS, MODELS } from '../model/uhp-model';
import type { EmployerKind } from '../model/uhp-model';
import { element, groupWhileTyping, heading, parseAmount } from './dom';
import { copy, coverageCopy, currentCostHint, dollars, employerLabel, fieldAmount, guide, locale } from './strings';
import type { CoverageKind } from './strings';
import type { WidgetOptions } from './index';

type Step = 'coverage' | 'size' | 'income' | 'employer' | 'payroll' | 'cost';
type PayrollAnswer = 'small' | 'large' | 'known' | 'unknown';

interface Answers {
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
}

const COVERAGES: readonly CoverageKind[] = ['employer', 'own', 'medicare', 'ohp', 'none'];

export function mountGuided(
  host: HTMLElement,
  options: WidgetOptions,
  full: { mount: (host: HTMLElement, options: WidgetOptions) => () => void; sizes: readonly number[] },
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

  const answers: Answers = {};
  let step: Step = 'coverage';
  let uid = 0;
  const id = (name: string) => `uhp-guide-${name}-${++uid}`;

  /** The questions this household gets, in order. */
  const path = (): Step[] => [
    'coverage', 'size', 'income', 'employer',
    ...(answers.employer === undefined || answers.employer === 'private' ? ['payroll' as const] : []),
    ...(answers.coverage === 'none' ? [] : ['cost' as const]),
  ];

  const restart = () => full.mount(host, options);
  /** Opens the full calculator, holding the answers; with none, on the Board's example household. */
  function finish(example = false) {
    const next: WidgetOptions = { ...options, guided: false, onStartOver: restart };
    if (!example) {
      Object.assign(next, {
        initialCoverage: answers.coverage,
        initialHouseholdSize: answers.size,
        initialIncome: answers.income,
        initialEmployer: answers.employer,
      } satisfies WidgetOptions);
      if (answers.employer !== 'none' && answers.allWages === false) next.initialWages = answers.wages;
      if (answers.employer === 'private') {
        if (answers.payrollAnswer === 'known') next.initialPayroll = answers.payroll;
        else next.initialPayrollSize = answers.payrollAnswer;
      }
      if (answers.coverage !== 'none' && !answers.costExample) next.initialCurrentCost = answers.cost;
    }
    full.mount(host, next);
    const title = host.querySelector<HTMLElement>('.uhp-results-title');
    if (title) {
      title.tabIndex = -1;
      title.focus();
    }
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
      radio.name = name;
      radio.value = item.value;
      radio.checked = item.value === chosen;
      radio.addEventListener('change', () => onChange?.(item.value));
      const text = element(doc, 'span');
      text.append(element(doc, 'strong', item.label));
      if (item.more) text.append(element(doc, 'span', item.more, 'uhp-hint'));
      row.append(radio, text);
      group.append(row);
    }
    return {
      group,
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

  function details(summary: string, text: string) {
    const node = element(doc, 'details', undefined, 'uhp-more');
    node.append(element(doc, 'summary', summary), element(doc, 'p', text, 'uhp-hint'));
    return node;
  }

  function render() {
    const steps = path();
    const index = steps.indexOf(step);
    const progress = element(doc, 'p', guide.progress(index + 1, steps.length), 'uhp-guide-step');
    const question = heading(doc, level + 1, '', 'uhp-guide-q');
    question.tabIndex = -1;
    const body = element(doc, 'div', undefined, 'uhp-guide-body');
    const error = element(doc, 'p', undefined, 'uhp-field-error uhp-guide-error');
    error.hidden = true;
    /** Reads this step's answer into `answers`; returns what is wrong, and where, if it cannot. */
    let accept: () => { message: string; focus?: HTMLElement } | undefined = () => undefined;
    const extras: HTMLElement[] = [];

    if (step === 'coverage') {
      question.textContent = guide.coverage;
      const pick = choices(undefined, COVERAGES.map(kind => (
        { value: kind, label: coverageCopy[kind].label, more: guide.coverageMore[kind] })), answers.coverage);
      body.append(pick.group, element(doc, 'p', guide.coverageHint, 'uhp-hint'));
      accept = () => {
        if (!pick.value) return { message: guide.chooseOne };
        answers.coverage = pick.value;
        return undefined;
      };
      const explore = element(doc, 'button', guide.explore, 'uhp-sample');
      explore.type = 'button';
      explore.addEventListener('click', () => finish(true));
      extras.push(explore);
    } else if (step === 'size') {
      question.textContent = guide.size;
      const pick = choices(undefined, full.sizes.map(size => ({ value: String(size), label: String(size) })),
        answers.size === undefined ? undefined : String(answers.size));
      pick.group.classList.add('uhp-choices-row');
      body.append(pick.group);
      accept = () => {
        if (!pick.value) return { message: guide.chooseOne };
        answers.size = Number(pick.value);
        return undefined;
      };
    } else if (step === 'income') {
      question.textContent = guide.income;
      const amount = money(copy.income, answers.income, copy.incomeHint, false);
      body.append(amount.field, details(copy.incomeMoreSummary, copy.incomeMore));
      accept = () => {
        const value = amount.read();
        if (value === undefined || Number.isNaN(value)) return { message: value === undefined ? copy.enterIncome : copy.amountPrompt, focus: amount.input };
        answers.income = value;
        return undefined;
      };
    } else if (step === 'employer') {
      question.textContent = guide.employer;
      const wagesBox = money(copy.wages, answers.wages);
      const allWages = choices(guide.allWages, [
        { value: 'yes', label: guide.yes },
        { value: 'no', label: guide.no },
      ], answers.allWages === undefined ? undefined : answers.allWages ? 'yes' : 'no', value => { wagesBox.field.hidden = value !== 'no'; });
      allWages.group.classList.add('uhp-choices-row');
      const follow = element(doc, 'div', undefined, 'uhp-guide-follow');
      follow.append(allWages.group, wagesBox.field);
      wagesBox.field.hidden = answers.allWages !== false;
      const pick = choices(undefined, EMPLOYERS.map(({ kind, label }) => ({ value: kind, label: employerLabel(kind, label) })),
        answers.employer, kind => { follow.hidden = kind === 'none'; });
      follow.hidden = answers.employer === undefined || answers.employer === 'none';
      body.append(pick.group, follow);
      accept = () => {
        if (!pick.value) return { message: guide.chooseOne };
        if (pick.value !== 'none') {
          if (!allWages.value) return { message: guide.answerWages };
          if (allWages.value === 'no') {
            const value = wagesBox.read();
            if (value === undefined || Number.isNaN(value)) return { message: copy.amountPrompt, focus: wagesBox.input };
            answers.wages = value;
          }
          answers.allWages = allWages.value === 'yes';
        }
        answers.employer = pick.value;
        return undefined;
      };
    } else if (step === 'payroll') {
      question.textContent = guide.payroll;
      // One box, or one button: the same shape as the cost question.
      const amount = money(guide.payrollBox, answers.payrollAnswer === 'known' ? answers.payroll : undefined, undefined, false);
      amount.field.querySelector('label')!.after(element(doc, 'p', guide.payrollWhy));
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
      extras.push(unknown, element(doc, 'p', guide.payrollUnknownMore, 'uhp-hint'));
      accept = () => {
        const value = amount.read();
        if (value === undefined || Number.isNaN(value) || value === 0) {
          return { message: value === undefined ? guide.enterPayroll : value === 0 ? copy.positivePrompt : copy.amountPrompt, focus: amount.input };
        }
        answers.payroll = value;
        answers.payrollAnswer = 'known';
        return undefined;
      };
    } else {
      const kind = answers.coverage!;
      const sample = statusQuo(kind, answers.employer ?? 'none', answers.size!, answers.income!);
      const example = dollars.format(sample.amount);
      const hint = currentCostHint(kind, sample, { amount: example, size: answers.size!, publicEmployer: answers.employer === 'public' });
      question.textContent = guide.cost;
      const amount = money(copy.currentCost, answers.costExample ? undefined : answers.cost, undefined, false);
      const lead = element(doc, 'p', hint.lead);
      amount.field.querySelector('label')!.after(lead);
      body.append(amount.field);
      const useExample = element(doc, 'button', sample.amount > 0 ? guide.useExample(example) : guide.payNothing, 'uhp-button uhp-button-quiet');
      useExample.type = 'button';
      useExample.addEventListener('click', () => {
        if (sample.amount > 0) answers.costExample = true;
        else {
          answers.costExample = false;
          answers.cost = 0;
        }
        finish();
      });
      extras.push(useExample);
      if (sample.amount > 0) extras.push(element(doc, 'p', guide.exampleLabeled, 'uhp-hint'));
      if (hint.source) extras.push(details(copy.currentCostSource(example), hint.source));
      accept = () => {
        const value = amount.read();
        if (value === undefined || Number.isNaN(value)) return { message: value === undefined ? guide.enterCost : copy.amountPrompt, focus: amount.input };
        answers.cost = value;
        answers.costExample = false;
        return undefined;
      };
    }

    const nav = element(doc, 'div', undefined, 'uhp-guide-nav');
    if (index > 0) {
      const back = element(doc, 'button', guide.back, 'uhp-button uhp-button-quiet');
      back.type = 'button';
      back.addEventListener('click', () => {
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
      error.textContent = problem?.message ?? '';
      error.hidden = !problem;
      if (problem) {
        problem.focus?.setAttribute('aria-invalid', 'true');
        (problem.focus ?? question).focus();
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
    card.replaceChildren(progress, question, body, error, nav, ...extras);
    error.setAttribute('role', 'status');
    // Not on first load: the page should not take focus before the reader acts.
    if (rendered) question.focus();
    rendered = true;
  }
  let rendered = false;
  render();

  return () => root.remove();
}
