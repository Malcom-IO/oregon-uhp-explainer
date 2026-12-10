// @vitest-environment happy-dom
/**
 * The guided questions and what came with them (issues 71, 72 and 73): the questions reach the
 * calculator holding the reader's answers, a payroll that is not known gives each model's range
 * between its true bounds, example amounts are named as examples, a cost the reader typed says
 * so when the coverage changes, dollar boxes write their commas, and households of six to eight.
 */
import { bill, FPL_138, FPL_200, MODELS } from '../model/uhp-model';
import { groupWhileTyping, parseAmount } from './dom';
import { mount } from './index';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const COVERAGE = 'How you are covered today';
const INCOME = 'Household income per year';
const COST = 'What you pay now for care, per year';
const PAYROLL = 'Its total payroll per year, roughly';

let host: HTMLElement;
let destroy: (() => void) | undefined;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
});
afterEach(() => {
  destroy?.();
  destroy = undefined;
  host.remove();
});

function control<T extends HTMLInputElement | HTMLSelectElement>(label: string): T {
  const found = [...host.querySelectorAll('label')].find(node => node.textContent === label);
  if (!found?.control) throw new Error(`Missing control for ${label}`);
  return found.control as T;
}
function set(target: HTMLInputElement | HTMLSelectElement, value: string, event = 'input') {
  target.value = value;
  target.dispatchEvent(new Event(event, { bubbles: true }));
}
const shown = (selector: string) => {
  const node = host.querySelector<HTMLElement>(selector);
  return node !== null && !node.hidden;
};
const text = (selector: string) => host.querySelector(selector)?.textContent ?? '';
const cards = () => [...host.querySelectorAll('.uhp-section:not(.uhp-business) .uhp-bill')];

// The questions, driven the way a reader would: pick or type, then Next.
const question = () => text('.uhp-guide-q');
const pick = (value: string) => {
  const radio = host.querySelector<HTMLInputElement>(`.uhp-guide input[type="radio"][value="${value}"]`)!;
  radio.checked = true;
  radio.dispatchEvent(new Event('change', { bubbles: true }));
};
const type = (value: string) => set([...host.querySelectorAll<HTMLInputElement>('.uhp-guide input[type="text"]')]
  .find(node => !node.closest('[hidden]'))!, value);
const next = () => host.querySelector('form.uhp-guide')!.dispatchEvent(new Event('submit', { cancelable: true }));
const other = () => host.querySelector<HTMLButtonElement>('.uhp-guide > .uhp-button-quiet')!.click();

describe('the guided questions (issue 71)', () => {
  it('asks one question at a time and shows no amount until they are answered', () => {
    destroy = mount(host, { guided: true });
    expect(text('.uhp-guide-step')).toBe('Question 1 of 6');
    expect(question()).toBe('How is your household covered today?');
    expect(cards()).toHaveLength(0);
    expect(host.textContent).not.toMatch(/\$\d/);
    // Next with nothing chosen stays on the question and says why.
    next();
    expect(question()).toBe('How is your household covered today?');
    expect(shown('.uhp-guide [role="status"]')).toBe(true);
  });

  it('hands the calculator exactly what the reader answered', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    type('92000'); next();
    pick('private'); pick('no'); type('60000'); next();
    expect(question()).toBe('Do you know that employer’s total payroll per year?');
    type('3000000'); next();
    type('6000'); next();

    expect(host.querySelector('.uhp-guide')).toBeNull();
    expect(control<HTMLSelectElement>(COVERAGE).value).toBe('employer');
    expect(control<HTMLInputElement>(INCOME).value).toBe('92,000');
    expect(control<HTMLInputElement>(PAYROLL).value).toBe('3,000,000');
    expect(control<HTMLInputElement>('Wages from this employer').value).toBe('60,000');
    expect(control<HTMLInputElement>(COST).value).toBe('6,000');
    cards().forEach((card, i) => {
      const owed = bill(MODELS[i], 92_000, 2, 'private', 3_000_000, 60_000).household;
      expect(card.querySelector('.uhp-bill-amount')?.textContent).toBe(`${usd.format(owed)} / year`);
    });
    // Every amount is the reader's own, so nothing is called an example.
    expect(shown('.uhp-example-note')).toBe(false);
    expect(host.textContent).not.toContain('example of');
  });

  it('skips the payroll for a public employer and the cost for a household with no insurance', () => {
    destroy = mount(host, { guided: true });
    pick('none'); next();
    pick('1'); next();
    type('40000'); next();
    pick('public'); pick('yes'); next();
    expect(host.querySelector('.uhp-guide')).toBeNull();
    cards().forEach((card, i) => expect(card.querySelector('.uhp-bill-amount')?.textContent)
      .toBe(`${usd.format(bill(MODELS[i], 40_000, 1, 'public').household)} / year`));
  });

  it('drops a payroll and wages answered before the reader went back and changed the employer', () => {
    destroy = mount(host, { guided: true });
    pick('own'); next();
    pick('2'); next();
    type('70000'); next();
    pick('private'); pick('no'); type('50000'); next();
    type('9000000');
    host.querySelector<HTMLButtonElement>('.uhp-guide-nav .uhp-button-quiet')!.click();
    pick('none'); next();
    type('8000'); next();
    cards().forEach((card, i) => expect(card.querySelector('.uhp-bill-amount')?.textContent)
      .toBe(`${usd.format(bill(MODELS[i], 70_000, 2, 'none').household)} / year`));
  });

  it('starts over from the first question with nothing kept', () => {
    destroy = mount(host, { guided: true });
    pick('medicare'); next();
    pick('2'); next();
    type('50000'); next();
    pick('none'); next();
    other();
    expect(cards()).toHaveLength(5);
    [...host.querySelectorAll('button')].find(button => button.textContent === 'Start over')!.click();
    expect(question()).toBe('How is your household covered today?');
    expect(host.querySelector('.uhp-guide input:checked')).toBeNull();
    expect(cards()).toHaveLength(0);
  });
});

describe('a payroll the reader does not know (issue 71)', () => {
  const answerUnknown = () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    type('85000'); next();
    pick('private'); pick('yes'); next();
    other();
    type('6000'); next();
  };

  it('gives each model its lowest and highest bill, and says which end is which', () => {
    answerUnknown();
    cards().forEach((card, i) => {
      // The true bounds: no payroll tax at all, and the limit of the top rate.
      const high = bill(MODELS[i], 85_000, 2, 'private', 1).household;
      const low = bill(MODELS[i], 85_000, 2, 'private', 1e15).household;
      expect(low).toBeLessThanOrEqual(high);
      // No payroll in between falls outside them.
      for (const payroll of [400_000, 500_001, 2_000_000, 10_000_000, 10_000_001, 5e9]) {
        const between = bill(MODELS[i], 85_000, 2, 'private', payroll).household;
        expect(between).toBeGreaterThanOrEqual(low);
        expect(between).toBeLessThanOrEqual(high);
      }
      const amount = card.querySelector('.uhp-bill-amount')?.textContent;
      if (Math.round(low) === Math.round(high)) {
        expect(amount).toBe(`${usd.format(high)} / year`);
        expect(card.querySelector('.uhp-bill-ends')).toBeNull();
      } else {
        expect(amount).toBe(`${usd.format(low)} to ${usd.format(high)} / year`);
        expect(card.querySelector('.uhp-bill-ends')?.textContent)
          .toBe(`${usd.format(low)} at the very largest employers, up to ${usd.format(high)} at a very small one`);
      }
    });
    // Models 1, 2 and 4 carry a worker credit, so they are the ranged ones.
    expect(cards().map(card => card.querySelector('.uhp-bill-ends') !== null)).toEqual([true, true, false, true, false]);
  });

  it('draws a bar a model in place of the chart by income, and takes it away with the results', () => {
    answerUnknown();
    expect(shown('.uhp-range-chart')).toBe(true);
    expect(host.querySelectorAll('.uhp-range-row')).toHaveLength(5);
    expect(shown('figure.uhp-chart:not(.uhp-range-chart)')).toBe(false);
    expect(text('.uhp-range-chart')).toContain('Dashed line: what you pay now, $6,000.');
    set(control(INCOME), '');
    expect(shown('.uhp-range-chart')).toBe(false);
    expect(cards()).toHaveLength(0);
  });

  it('goes back to single amounts once a payroll is entered', () => {
    answerUnknown();
    const size = host.querySelector<HTMLSelectElement>('select[aria-label="What you know about the payroll"]')!;
    set(size, 'known', 'change');
    set(control(PAYROLL), '2000000');
    cards().forEach((card, i) => expect(card.querySelector('.uhp-bill-amount')?.textContent)
      .toBe(`${usd.format(bill(MODELS[i], 85_000, 2, 'private', 2_000_000).household)} / year`));
    expect(shown('.uhp-range-chart')).toBe(false);
    expect(shown('figure.uhp-chart:not(.uhp-range-chart)')).toBe(true);
  });
});

describe('example amounts are named as examples (issue 71)', () => {
  it('lists the amounts that are not the reader’s, and drops each as the reader enters their own', () => {
    destroy = mount(host);
    expect(shown('.uhp-example-note')).toBe(true);
    expect(text('.uhp-example-note')).toBe(
      'Uses example amounts, not yours: income $85,000, employer payroll $8,500,000, what you pay now $4,700. Enter your own to see your results.');
    set(control(INCOME), '70000');
    expect(text('.uhp-example-note')).not.toContain('income');
    set(control(PAYROLL), '900000');
    expect(text('.uhp-example-note')).not.toContain('payroll');
    expect(cards()[0]!.querySelector('.uhp-verdict')?.textContent).toMatch(/the \$4,700 example$/);
    set(control(COST), '5000');
    expect(shown('.uhp-example-note')).toBe(false);
    expect(cards()[0]!.querySelector('.uhp-verdict')?.textContent).toMatch(/than you pay now$/);
  });
});

describe('a cost the reader typed, after the coverage changes (issue 73)', () => {
  const note = () => host.querySelector<HTMLElement>('.uhp-cost .uhp-field-note')!;

  it('keeps the amount and says which coverage it was entered for', () => {
    destroy = mount(host);
    // An example follows the coverage, so there is nothing to say.
    set(control(COVERAGE), 'own', 'change');
    expect(note().hidden).toBe(true);
    set(control(COVERAGE), 'employer', 'change');
    set(control(COST), '10000');
    expect(note().hidden).toBe(true);
    set(control(COVERAGE), 'own', 'change');
    expect(control<HTMLInputElement>(COST).value).toBe('10,000');
    expect(note().hidden).toBe(false);
    expect(note().textContent).toBe(
      'Still $10,000, the amount you entered for “Through a job”. Change it if you pay something else with “I buy my own plan”.');
    // Back where it was entered, or once the example is taken, the note goes.
    set(control(COVERAGE), 'employer', 'change');
    expect(note().hidden).toBe(true);
    set(control(COVERAGE), 'own', 'change');
    host.querySelector<HTMLButtonElement>('.uhp-cost .uhp-sample')!.click();
    expect(note().hidden).toBe(true);
  });

  it('counts a cost answered in the questions as entered for the coverage answered there', () => {
    destroy = mount(host, { initialCoverage: 'employer', initialCurrentCost: 6_000 });
    expect(note().hidden).toBe(true);
    set(control(COVERAGE), 'medicare', 'change');
    expect(note().textContent).toMatch(/^Still \$6,000, the amount you entered for “Through a job”\./);
  });
});

describe('commas written as the reader types', () => {
  let box: HTMLInputElement;
  const fire = (inputType: string, data: string | null = null) => box.dispatchEvent(new InputEvent('input', { inputType, data }));
  const keys = (typed: string) => {
    for (const key of typed) {
      const at = box.selectionStart ?? box.value.length;
      box.value = box.value.slice(0, at) + key + box.value.slice(at);
      box.setSelectionRange(at + 1, at + 1);
      fire('insertText', key);
    }
  };
  const clear = () => { box.value = ''; fire('deleteContentBackward'); };

  beforeEach(() => {
    box = document.createElement('input');
    host.append(box);
    groupWhileTyping(box);
  });

  it('groups digits and keeps the caret beside the digit it was beside', () => {
    keys('200000');
    expect(box.value).toBe('200,000');
    expect(box.selectionStart).toBe(7);
    box.setSelectionRange(1, 1);
    keys('1');
    expect(box.value).toBe('2,100,000');
    expect(box.selectionStart).toBe(3);
    clear();
    keys('007');
    expect(box.value).toBe('7');
    box.value = '$85,000.50';
    fire('insertFromPaste');
    expect(box.value).toBe('85,000.50');
  });

  it('deletes the digit beyond a comma, so neither delete key sticks there', () => {
    keys('85000');
    box.setSelectionRange(2, 2);
    box.value = '85000';
    box.setSelectionRange(2, 2);
    fire('deleteContentForward');
    expect(box.value).toBe('8,500');
    clear();
    keys('85000');
    box.value = '85000';
    box.setSelectionRange(2, 2);
    fire('deleteContentBackward');
    expect(box.value).toBe('8,000');
    expect(box.selectionStart).toBe(1);
  });

  it('never turns a comma the reader typed into a different number', () => {
    // A comma used as a decimal mark: left for the field to refuse, not regrouped into $150,050.
    keys('1500,50');
    expect(parseAmount(box.value)).toBeNaN();
    clear();
    keys('1500');
    expect(box.value).toBe('1,500');
    box.value = 'lots';
    fire('insertText', 's');
    expect(box.value).toBe('lots');
  });
});

describe('households of six to eight (issue 72)', () => {
  const sizeButtons = () => [...host.querySelectorAll<HTMLButtonElement>('.uhp-seg button')];

  it('offers sizes one to eight, and says the larger exemptions are our math', () => {
    destroy = mount(host, { initialEmployer: 'none' });
    expect(sizeButtons().map(button => button.textContent)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    const ours = 'For a larger household this is our math, from the same federal poverty guideline.';
    sizeButtons()[4]!.click();
    expect(host.textContent).toContain(`the first ${usd.format(FPL_200[5])} of income in Models 1 to 3`);
    expect(host.textContent).not.toContain(ours);
    for (const size of [6, 7, 8]) {
      sizeButtons()[size - 1]!.click();
      expect(host.textContent).toContain(
        `Not taxed for a household of ${size}: the first ${usd.format(FPL_200[size])} of income in Models 1 to 3 ` +
        `and the first ${usd.format(FPL_138[size])} of income in Models 4 and 5. The Board’s report lists these amounts for one to five people. ${ours}`);
      cards().forEach((card, i) => expect(card.querySelector('.uhp-bill-amount')?.textContent)
        .toBe(`${usd.format(bill(MODELS[i], 85_000, size, 'none').household)} / year`));
    }
  });

  it('asks for one to eight in the questions', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    expect([...host.querySelectorAll<HTMLInputElement>('.uhp-guide input[type="radio"]')].map(radio => radio.value))
      .toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
  });
});
