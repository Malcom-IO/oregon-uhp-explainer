// @vitest-environment happy-dom
/**
 * The guided questions and what came with them (issues 71, 72 and 73): the questions reach the
 * calculator holding the reader's answers, a payroll that is not known gives each model's range
 * between its true bounds, example amounts are named as examples, a cost the reader typed says
 * so when the coverage changes, dollar boxes write their commas, and households of six to eight.
 */
import { bill, FPL_138, FPL_200, MODELS } from '../model/uhp-model';
import { copy, guide } from './strings';
import { groupWhileTyping, parseAmount } from './dom';
import { mount as mountWidget } from './index';

// The full form, unless a test asks for the guided questions with guided: true.
const mount: typeof mountWidget = (host, options = {}) => mountWidget(host, { guided: false, ...options });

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
const other = () => host.querySelector<HTMLButtonElement>('.uhp-guide-alt .uhp-button-quiet')!.click();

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
    expect(shown('.uhp-guide [role="alert"]')).toBe(true);
    expect(text('.uhp-guide [role="alert"]')).toBe('Choose one to go on.');
    // The message is tied to the choices, and goes away as soon as one is picked.
    const first = host.querySelector<HTMLInputElement>('.uhp-guide input[type="radio"]')!;
    expect(first.getAttribute('aria-describedby')).toBe(host.querySelector('.uhp-guide [role="alert"]')!.id);
    pick('own');
    expect(shown('.uhp-guide [role="alert"]')).toBe(false);
    expect(first.hasAttribute('aria-describedby')).toBe(false);
  });

  it('hands the calculator exactly what the reader answered', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    type('92000'); next();
    pick('private'); pick('no'); type('60000'); next();
    expect(question()).toBe('What is that employer’s total payroll per year?');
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

  const again = (label = 'Go through the questions again') =>
    [...host.querySelectorAll('button')].find(button => button.textContent === label)!.click();
  const back = () => [...host.querySelectorAll<HTMLButtonElement>('.uhp-guide-nav button')].find(button => button.textContent === 'Back')!.click();
  const box = () => [...host.querySelectorAll<HTMLInputElement>('.uhp-guide input[type="text"]')].find(node => !node.closest('[hidden]'))!;

  it('goes through the questions again holding every answer, as changed in the calculator', () => {
    destroy = mount(host, { guided: true });
    pick('medicare'); next();
    pick('2'); next();
    type('50000'); next();
    pick('none'); next();
    other();
    expect(cards()).toHaveLength(5);
    // An answer changed in the full calculator comes back with the rest.
    set(control(INCOME), '61000');
    again();
    expect(question()).toBe('How is your household covered today?');
    expect(cards()).toHaveLength(0);
    expect(host.querySelector<HTMLInputElement>('.uhp-guide input:checked')?.value).toBe('medicare');
    expect(host.ownerDocument.activeElement).toBe(host.querySelector('.uhp-guide-q'));
    next();
    expect(host.querySelector<HTMLInputElement>('.uhp-guide input:checked')?.value).toBe('2');
    next();
    expect(box().value).toBe('61,000');
    next();
    expect(host.querySelector<HTMLInputElement>('.uhp-guide input:checked')?.value).toBe('none');
    next();
    // The example, chosen the first time, still stands: it shows as chosen and Next takes it.
    expect(host.querySelector('.uhp-guide-alt button')?.getAttribute('aria-pressed')).toBe('true');
    next();
    expect(cards()).toHaveLength(5);
    expect(control<HTMLInputElement>(INCOME).value).toBe('61,000');
    expect(shown('.uhp-example-note')).toBe(true);
  });

  it('brings back wages, a known payroll and a typed cost, and asks again for what is not an amount', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    type('92000'); next();
    pick('private'); pick('no'); type('60000'); next();
    type('3000000'); next();
    type('6000'); next();
    const before = cards().map(card => card.textContent);
    again();
    next(); next(); next();
    expect([...host.querySelectorAll<HTMLInputElement>('.uhp-guide input:checked')].map(radio => radio.value)).toEqual(['private', 'no']);
    expect(box().value).toBe('60,000');
    next();
    expect(box().value).toBe('3,000,000');
    expect(host.querySelector('.uhp-guide-alt button')?.getAttribute('aria-pressed')).toBe('false');
    next();
    expect(box().value).toBe('6,000');
    expect(host.querySelector('.uhp-guide-alt button')?.getAttribute('aria-pressed')).toBe('false');
    next();
    expect(cards().map(card => card.textContent)).toEqual(before);
    expect(shown('.uhp-example-note')).toBe(false);

    // Wages and a cost that are not amounts are asked again, not read as "all wages" and "the example".
    set(control('Wages from this employer'), '1,5');
    set(control(COST), 'abc');
    again();
    next(); next(); next();
    expect([...host.querySelectorAll<HTMLInputElement>('.uhp-guide input:checked')].map(radio => radio.value)).toEqual(['private']);
    next();
    expect(question()).toBe('Who pays most of your household’s wages?');
    pick('yes'); next(); next();
    expect(box().value).toBe('');
    expect(host.querySelector('.uhp-guide-alt button')?.getAttribute('aria-pressed')).toBe('false');
    next();
    expect(question()).toBe('What does your household pay for care now, per year?');
  });

  it('asks again for a cost the reader emptied, not the example', () => {
    destroy = mount(host, { guided: true });
    pick('medicare'); next();
    pick('1'); next();
    type('40000'); next();
    pick('none'); next();
    type('6000'); next();
    set(control(COST), '');
    again();
    next(); next(); next(); next();
    expect(question()).toBe('What does your household pay for care now, per year?');
    expect(host.querySelector('.uhp-guide-alt button')?.getAttribute('aria-pressed')).toBe('false');
    next();
    expect(question()).toBe('What does your household pay for care now, per year?');
  });

  it('brings back "I don’t know" for the payroll', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    type('85000'); next();
    pick('private'); pick('yes'); next();
    other();
    type('6000'); next();
    again();
    next(); next(); next(); next();
    expect(question()).toBe('What is that employer’s total payroll per year?');
    expect(host.querySelector('.uhp-guide-alt button')?.getAttribute('aria-pressed')).toBe('true');
    next(); next();
    expect(host.querySelector<HTMLInputElement>('input[type="checkbox"][id$="payroll-unknown"]')!.checked).toBe(true);
  });

  it('opens the questions empty from the Board’s example household', () => {
    destroy = mount(host, { guided: true });
    [...host.querySelectorAll('button')].find(button => button.textContent === 'Just looking. Show me the Board’s example household')!.click();
    expect(cards()).toHaveLength(5);
    expect(host.querySelector('p.uhp-answers')!.textContent).toBe('Answer the questions for your household');
    // The results say the amounts are examples, and name them.
    expect(shown('.uhp-example-note')).toBe(true);
    expect(host.querySelector('.uhp-example-note')!.textContent).toMatch(/^Uses example amounts, not yours: income \$85,000, employer payroll \$8,500,000, what you pay now \$4,700\./);
    again('Answer the questions for your household');
    expect(question()).toBe('How is your household covered today?');
    expect(host.querySelector('.uhp-guide input:checked')).toBeNull();
  });

  it('keeps what a screen holds when the reader goes back', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    type('92000');
    back();
    expect(question()).toBe('How many people are in your household?');
    next();
    expect(box().value).toBe('92,000');
    next();
    // Both parts of the employer question, and the wages typed under them.
    pick('private'); pick('no'); type('60000');
    back();
    next();
    expect([...host.querySelectorAll<HTMLInputElement>('.uhp-guide input:checked')].map(radio => radio.value)).toEqual(['private', 'no']);
    expect(box().value).toBe('60,000');
    // "I don't know", then Back and Next: the answer still stands without choosing it again.
    next();
    other();
    back();
    expect(host.querySelector('.uhp-guide-alt button')?.getAttribute('aria-pressed')).toBe('true');
    next();
    expect(question()).toBe('What does your household pay for care now, per year?');
  });

  it('keeps the count and the button in step with the employer chosen', () => {
    destroy = mount(host, { guided: true });
    pick('none'); next();
    pick('1'); next();
    type('40000'); next();
    const submit = () => host.querySelector<HTMLButtonElement>('.uhp-guide-nav button[type="submit"]')!.textContent;
    expect(text('.uhp-guide-step')).toBe('Question 4 of 5');
    expect(submit()).toBe('Next');
    pick('public');
    expect(text('.uhp-guide-step')).toBe('Question 4 of 4');
    expect(submit()).toBe('See your results');
    pick('private');
    expect(text('.uhp-guide-step')).toBe('Question 4 of 5');
    expect(submit()).toBe('Next');
  });

  it('clears a message once the amount is fixed, and says when wages pass the income', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    type('85k'); next();
    expect(text('.uhp-guide [role="alert"]')).toBe('Enter a dollar amount in digits, such as 85,000 or 85000.50.');
    expect(box().getAttribute('aria-invalid')).toBe('true');
    expect(box().getAttribute('aria-describedby')).toContain(host.querySelector('.uhp-guide [role="alert"]')!.id);
    type('85000');
    expect(shown('.uhp-guide [role="alert"]')).toBe(false);
    expect(box().hasAttribute('aria-invalid')).toBe(false);
    next();
    pick('private'); pick('no'); next();
    expect(text('.uhp-guide [role="alert"]')).toBe('Enter the wages from this employer.');
    const note = () => [...host.querySelectorAll<HTMLElement>('.uhp-guide .uhp-field-note')].some(node => !node.hidden && !node.closest('[hidden]'));
    type('60000');
    expect(note()).toBe(false);
    type('200000');
    expect(note()).toBe(true);
    expect(host.querySelector('.uhp-guide .uhp-field-note')?.textContent).toContain('These wages are more than the income entered.');
  });

  it('gives every field an id of its own, apart from a second calculator on the page', () => {
    const second = document.createElement('div');
    document.body.append(second);
    destroy = mount(host, { guided: true });
    const remove = mount(second, { guided: true });
    const ids = [...document.querySelectorAll('.uhp-guide [id]')].map(node => node.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const field of document.querySelectorAll('.uhp-guide :is(input, button[id])')) expect(field.id).toMatch(/^oregon-uhp-/);
    remove();
    second.remove();
  });
});

describe('a host’s own starting values and the questions (issue 79)', () => {
  it('hands over only what the reader answered, not a host’s starting wages, payroll or cost', () => {
    destroy = mount(host, { guided: true, initialWages: 20_000, initialCurrentCost: 9_999, initialPayrollUnknown: true });
    pick('employer'); next();
    pick('2'); next();
    type('85000'); next();
    pick('private'); pick('yes'); next();
    type('3000000'); next();
    other();
    expect(control<HTMLInputElement>('Wages from this employer').value).toBe('');
    expect(control<HTMLInputElement>(PAYROLL).value).toBe('3,000,000');
    expect(control<HTMLInputElement>(COST).value).toBe('4,700');
    expect(shown('.uhp-example-note')).toBe(true);
    cards().forEach((card, i) => expect(card.querySelector('.uhp-bill-amount')?.textContent)
      .toBe(`${usd.format(bill(MODELS[i], 85_000, 2, 'private', 3_000_000).household)} / year`));
  });

  it('calls the example household an example whatever the host started with', () => {
    destroy = mount(host, { guided: true, initialCoverage: 'own', initialIncome: 50_000, initialPayroll: 2_000_000 });
    [...host.querySelectorAll('button')].find(button => button.textContent === 'Just looking. Show me the Board’s example household')!.click();
    expect(host.querySelector('p.uhp-answers')!.textContent).toBe('Answer the questions for your household');
    expect(control<HTMLInputElement>('Household income per year').value).toBe('85,000');
    expect(control<HTMLSelectElement>('How you are covered today').value).toBe('employer');
    expect(control<HTMLInputElement>(PAYROLL).value).toBe('8,500,000');
    // And the results call them examples, the income among them.
    expect(host.querySelector('.uhp-example-note')!.textContent).toMatch(/^Uses example amounts, not yours: income \$85,000, /);
  });

  it('removes the calculator that followed the questions when the host removes what it mounted', () => {
    const remove = mount(host, { guided: true });
    [...host.querySelectorAll('button')].find(button => button.textContent === 'Just looking. Show me the Board’s example household')!.click();
    expect(host.querySelector('.uhp-calc')).not.toBeNull();
    remove();
    expect(host.querySelector('.oregon-uhp')).toBeNull();
    // And after going back to the questions and through them again.
    const again = mount(host, { guided: true });
    [...host.querySelectorAll('button')].find(button => button.textContent === 'Just looking. Show me the Board’s example household')!.click();
    [...host.querySelectorAll('button')].find(button => button.textContent === 'Answer the questions for your household')!.click();
    expect(host.querySelector('.uhp-guide')).not.toBeNull();
    again();
    expect(host.querySelector('.oregon-uhp')).toBeNull();
  });
});

describe('after the questions (issue 78)', () => {
  const answer = () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('3'); next();
    type('85000'); next();
    pick('private'); pick('yes'); next();
    other();
    type('6000'); next();
  };

  it('folds the answers under one line, which opens them', () => {
    answer();
    const inputs = host.querySelector('.uhp-inputs')!;
    const toggle = host.querySelector<HTMLButtonElement>('.uhp-answers-fold button')!;
    expect(text('.uhp-answers-summary')).toBe('Through a job · 3 people · $85,000 a year');
    expect(inputs.classList.contains('uhp-folded')).toBe(true);
    expect(toggle.textContent).toBe('Change your answers');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe(inputs.id);
    toggle.click();
    expect(inputs.classList.contains('uhp-folded')).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.textContent).toBe('Hide your answers');
    set(control(INCOME), '91000');
    expect(text('.uhp-answers-summary')).toBe('Through a job · 3 people · $91,000 a year');
  });

  it('closes the employer calculator under the results, and leaves a form opened directly as it was', () => {
    answer();
    const fold = host.querySelector<HTMLDetailsElement>('details.uhp-employer-fold')!;
    expect(fold.open).toBe(false);
    expect(fold.querySelector('summary')?.textContent).toBe('Are you an employer? See the payroll tax calculator');
    expect(fold.querySelector('.uhp-business')).not.toBeNull();
    destroy?.();
    destroy = mount(host);
    expect(host.querySelector('.uhp-employer-fold')).toBeNull();
    expect(host.querySelector('.uhp-answers-fold')).toBeNull();
    expect(host.querySelector('.uhp-inputs')!.classList.contains('uhp-folded')).toBe(false);
  });
});

describe('the sliders beside the dollar boxes (issue 78)', () => {
  const slider = (label: string) => host.querySelector<HTMLInputElement>(`input[type="range"][aria-label="${label}"]`)!;
  const drag = (target: HTMLInputElement, position: number) => {
    target.value = String(position);
    target.dispatchEvent(new Event('input', { bubbles: true }));
  };

  it('starts a question’s slider empty, and writes the box when it moves', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    const income = slider('Adjust household income');
    const box = host.querySelector<HTMLInputElement>('.uhp-guide input[type="text"]')!;
    expect(box.value).toBe('');
    expect(income.hasAttribute('data-uhp-empty')).toBe(true);
    expect(income.getAttribute('aria-valuetext')).toBe('No amount yet');
    drag(income, 85);
    expect(box.value).toBe('85,000');
    expect(income.hasAttribute('data-uhp-empty')).toBe(false);
    expect(income.getAttribute('aria-valuetext')).toBe('$85,000');
    set(box, '120000');
    expect(income.value).toBe('120');
    expect([...income.nextElementSibling!.children].map(node => node.textContent)).toEqual(['$0', '$4M']);
  });

  it('makes an amount typed past the end of the track the track’s end', () => {
    destroy = mount(host, { initialCoverage: 'employer', initialCurrentCost: 6_000 });
    const cost = slider('Adjust what you pay now');
    const top = () => cost.nextElementSibling!.textContent;
    expect([cost.max, top()]).toEqual(['660', '$60K']);
    set(control(COST), '70000');
    expect([cost.max, cost.value, top()]).toEqual(['661', '661', '$70K']);
    expect(cost.getAttribute('aria-valuetext')).toBe('$70,000');
    // The end position is the typed amount; the rest of the track is the scale as before.
    drag(cost, 660);
    expect(control<HTMLInputElement>(COST).value).toBe('60,000');
    expect([cost.max, top()]).toEqual(['660', '$60K']);
  });

  it('starts the full calculator’s payroll slider above $0 too', () => {
    destroy = mount(host, { initialCoverage: 'employer', initialEmployer: 'private' });
    expect(slider('Adjust the employer’s total payroll').min).toBe('1');
  });

  it('never offers a payroll of $0', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    type('85000'); next();
    pick('private'); pick('yes'); next();
    const payroll = slider('Adjust the employer’s total payroll');
    expect(payroll.min).toBe('1');
    drag(payroll, 1);
    expect(host.querySelector<HTMLInputElement>('.uhp-guide input[type="text"]')!.value).toBe('10,000');
  });

  it('rests the wages slider at the income while the wages are blank, so a nudge keeps the worker credit', () => {
    destroy = mount(host, { initialCoverage: 'employer', initialEmployer: 'private', initialIncome: 85_000, initialPayroll: 3_000_000 });
    const wages = slider('Adjust wages from this employer');
    expect(control<HTMLInputElement>('Wages from this employer').value).toBe('');
    expect(wages.value).toBe('85');
    const before = cards().map(card => card.querySelector('.uhp-bill-amount')?.textContent);
    drag(wages, 84);
    expect(control<HTMLInputElement>('Wages from this employer').value).toBe('84,000');
    cards().forEach((card, i) => expect(card.querySelector('.uhp-bill-amount')?.textContent)
      .toBe(`${usd.format(bill(MODELS[i], 85_000, 2, 'private', 3_000_000, 84_000).household)} / year`));
    expect(before).toHaveLength(5);
    // The thumb follows the income while the wages stay blank.
    set(control('Wages from this employer'), '');
    set(control(INCOME), '60000');
    expect(wages.value).toBe('60');
  });
});

describe('an amount pasted with a comma (issue 79)', () => {
  const paste = (input: HTMLInputElement, value: string, data: string | null = value) => {
    input.value = value;
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data }));
  };

  it('refuses a decimal comma however it arrives, and still groups a pasted amount', () => {
    for (const [pasted, kept] of [['1,5', '1,5'], ['0,085', '0,085'], ['12,50', '12,50'], ['1,5000', '1,5000']] as const) {
      for (const data of [pasted, null]) {
        const input = document.createElement('input');
        groupWhileTyping(input);
        paste(input, pasted, data);
        expect(input.value).toBe(kept);
        expect(parseAmount(input.value)).toBeNaN();
      }
    }
    const input = document.createElement('input');
    groupWhileTyping(input);
    paste(input, '85000');
    expect(input.value).toBe('85,000');
    paste(input, '$1,250,000.50');
    expect(parseAmount(input.value)).toBe(1_250_000.5);
    // Digits pasted into an amount already grouped are regrouped with it.
    paste(input, '85,99000', '99');
    expect(input.value).toBe('8,599,000');
  });

  it('refuses a comma committed from composed text, and regroups after a word or a cut is removed', () => {
    const composed = document.createElement('input');
    groupWhileTyping(composed);
    composed.value = '1,5';
    composed.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: '1,5', isComposing: true }));
    // happy-dom drops a composition event's data; the browser's event carries it.
    const committed = new CompositionEvent('compositionend');
    Object.defineProperty(committed, 'data', { value: '1,5' });
    composed.dispatchEvent(committed);
    composed.value = '1,50';
    composed.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '0' }));
    expect(composed.value).toBe('1,50');
    expect(parseAmount(composed.value)).toBeNaN();

    // Digits composed into a grouped amount are regrouped, and the box's listeners hear the result.
    const digits = document.createElement('input');
    groupWhileTyping(digits);
    paste(digits, '12345');
    const heard: string[] = [];
    digits.addEventListener('input', () => heard.push(digits.value));
    digits.value = '12,3456';
    digits.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: '6', isComposing: true }));
    expect(digits.value).toBe('12,3456');
    const six = new CompositionEvent('compositionend');
    Object.defineProperty(six, 'data', { value: '6' });
    digits.dispatchEvent(six);
    expect(digits.value).toBe('123,456');
    expect(heard.at(-1)).toBe('123,456');

    const cut = document.createElement('input');
    groupWhileTyping(cut);
    paste(cut, '12345');
    expect(cut.value).toBe('12,345');
    cut.value = '12,';
    cut.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteByCut', data: null }));
    cut.value = `${cut.value}000`;
    cut.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '0' }));
    expect(parseAmount(cut.value)).toBe(12_000);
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
    // The full form says "I don't know it" with a box ticked, as the question did (#78); clearing it opens the amount.
    const unknown = host.querySelector<HTMLInputElement>('input[type="checkbox"][id$="payroll-unknown"]')!;
    expect(unknown.checked).toBe(true);
    unknown.checked = false;
    unknown.dispatchEvent(new Event('change'));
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

describe('compact calculator and ways out of the questions (issue 80)', () => {
  const again = () => [...host.querySelectorAll('button')].find(button => button.textContent === 'Go through the questions again')!.click();
  const box = () => [...host.querySelectorAll<HTMLInputElement>('.uhp-guide input[type="text"]')].find(node => !node.closest('[hidden]'))!;

  it('brings back only what the reader answered when the questions are reopened after a skip', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    [...host.querySelectorAll('button')].find(button => button.textContent === 'Skip to the calculator')!.click();
    // The fold line does not pass the calculator's examples off as answers.
    expect(host.querySelector('.uhp-answers-summary')?.textContent).toBe('Your answers so far, with examples for the rest');
    again();
    expect(host.querySelector<HTMLInputElement>('.uhp-guide input:checked')?.value).toBe('employer');
    next();
    expect(host.querySelector('.uhp-guide input:checked')).toBeNull();
    pick('3'); next();
    expect(box().value).toBe('');
  });

  const skip = () => [...host.querySelectorAll('button')].find(button => button.textContent === 'Skip to the calculator')!.click();
  const goBack = () => [...host.querySelectorAll<HTMLButtonElement>('.uhp-guide-nav button')].find(button => button.textContent === 'Back')!.click();

  it('sends nothing for a box emptied on the way back, when the questions are skipped (issue 83)', () => {
    destroy = mount(host, { guided: true });
    pick('own'); next();
    pick('3'); next();
    type('60000'); next();
    goBack();
    type('');
    skip();
    // The earlier 60,000 is gone: the income is the example, and the results say so.
    expect(control<HTMLInputElement>('Household income per year').value).toBe('85,000');
    expect(host.querySelector('.uhp-example-note')!.textContent).toContain('income $85,000');
    again();
    next(); next();
    expect(box().value).toBe('');
  });

  it('sends no earlier wages when "No" is left with an empty box and the questions are skipped (issue 83)', () => {
    destroy = mount(host, { guided: true });
    pick('own'); next();
    pick('2'); next();
    type('60000'); next();
    pick('private'); pick('no'); type('40000'); next();
    goBack();
    type('');
    skip();
    expect(control<HTMLInputElement>(copy.wages).value).toBe('');
  });

  it('names the household size as an example when the questions are skipped before it, until one is picked (issue 83)', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    skip();
    const note = () => host.querySelector('.uhp-example-note')!.textContent!;
    expect(note()).toMatch(/^Uses example amounts, not yours: a household of 2 people, income \$85,000, /);
    host.querySelector<HTMLButtonElement>('.uhp-seg button[data-size="2"]')!.click();
    expect(note()).not.toContain('a household of');
    expect(note()).toContain('income $85,000');
  });

  it('does not name the household size when the reader answered it before skipping (issue 83)', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    skip();
    expect(host.querySelector('.uhp-example-note')!.textContent).not.toContain('a household of');
  });

  it('keeps a chosen example cost as an answer when the coverage changes and the cost question is passed again (issue 83)', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    type('60000'); next();
    pick('none'); next();
    [...host.querySelectorAll('button')].find(button => button.textContent?.includes('Use the example'))!.click();
    again();
    pick('own'); next();
    next(); next(); next();
    expect(question()).toBe(guide.cost);
    next();
    // Every question is answered, so what is changed in the calculator comes back to the questions.
    expect(host.querySelector('.uhp-answers-summary')?.textContent).not.toBe('Your answers so far, with examples for the rest');
    const income = control<HTMLInputElement>('Household income per year');
    income.value = '70,000';
    income.dispatchEvent(new Event('input', { bubbles: true }));
    again();
    next(); next();
    expect(box().value).toBe('70,000');
  });

  it('does not send a cost given for another coverage on a skip, and keeps it in the box (issue 83)', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('2'); next();
    type('60000'); next();
    pick('none'); next();
    type('3000'); next();
    expect(control<HTMLInputElement>(COST).value).toBe('3,000');
    again();
    pick('own'); next();
    skip();
    // The 3,000 was given for coverage through a job: here the cost is the example, and named.
    expect(control<HTMLInputElement>(COST).value).not.toBe('3,000');
    expect(host.querySelector('.uhp-example-note')!.textContent).toContain('what you pay now');
    again();
    next(); next(); next(); next();
    expect(question()).toBe(guide.cost);
    expect(box().value).toBe('3,000');
    next();
    expect(control<HTMLInputElement>(COST).value).toBe('3,000');
  });

  it('says in the empty wages box the amount it stands for, following the income (issue 87)', () => {
    destroy = mount(host, { guided: false });
    const wages = control<HTMLInputElement>(copy.wages);
    expect(wages.value).toBe('');
    expect(wages.placeholder).toBe('85,000, all of your income');
    const income = control<HTMLInputElement>('Household income per year');
    income.value = '330,000';
    income.dispatchEvent(new Event('input', { bubbles: true }));
    expect(wages.placeholder).toBe('330,000, all of your income');
    income.value = '';
    income.dispatchEvent(new Event('input', { bubbles: true }));
    expect(wages.placeholder).toBe('');
  });

  it('does not read "No" with no wages given as all income being wages answered', () => {
    destroy = mount(host, { guided: true });
    pick('own'); next();
    pick('2'); next();
    type('60000'); next();
    pick('private'); pick('no');
    [...host.querySelectorAll('button')].find(button => button.textContent === 'Skip to the calculator')!.click();
    again();
    next(); next(); next();
    expect([...host.querySelectorAll<HTMLInputElement>('.uhp-guide input:checked')].map(radio => radio.value)).toEqual(['private']);
  });

  it('shows in the questions, in full, every word of help the calculator keeps behind its "?" buttons', () => {
    destroy = mount(host, { guided: true });
    const card = () => host.querySelector('.uhp-guide')!;
    pick('employer'); next();
    pick('2'); next();
    // Income: which line of the return, and the Social Security and self-employment guidance, with nothing to open.
    expect(card().querySelector('details')).toBeNull();
    expect(card().textContent).toContain(copy.incomeHint);
    expect(card().textContent).toContain(`${copy.incomeMoreSummary} ${copy.incomeMore}`);
    type('85000'); next();
    // Wages: how one employer stands in for two, once the wages box is asked for.
    pick('private'); pick('no');
    expect(card().textContent).toContain(`${copy.wagesMoreSummary} ${copy.wagesMore}`);
    type('60000'); next();
    expect(card().textContent).toContain(guide.payrollWhy);
    expect(card().textContent).toContain(copy.payrollHint);
    type('3000000'); next();
    // What you pay now: where the example comes from is on the page, not folded.
    expect(card().querySelector('details')).toBeNull();
    expect(card().textContent).toContain(copy.currentCostSource('$4,700'));
  });

  const field = (label: string) => control(label).closest<HTMLElement>('.uhp-field')!;
  const toggle = (label: string) => field(label).querySelector<HTMLButtonElement>('.uhp-help-toggle')!;
  const panel = (label: string) => field(label).querySelector<HTMLElement>('.uhp-help')!;
  const press = (label: string) => [...host.querySelectorAll('button')].find(button => button.textContent === label)!.click();
  const sizePressed = () => [...host.querySelectorAll<HTMLButtonElement>('.uhp-seg button')]
    .filter(button => button.getAttribute('aria-pressed') === 'true').map(button => button.textContent);

  it('keeps a field’s help closed until its question mark is pressed, and closes it again', () => {
    destroy = mount(host, { initialCoverage: 'employer' });
    const help = toggle(INCOME);
    const hint = text(`#${control(INCOME).id}-hint`);
    expect(hint).not.toBe('');
    expect(help.textContent).toBe('?');
    expect(help.getAttribute('aria-label')).toBe(`Help with “${INCOME}”`);
    expect(help.getAttribute('aria-controls')).toBe(panel(INCOME).id);
    expect(panel(INCOME).id).toBe(`${control(INCOME).id}-help`);
    const described = () => control(INCOME).getAttribute('aria-describedby')!.split(' ');
    expect(panel(INCOME).hidden).toBe(true);
    expect(help.getAttribute('aria-expanded')).toBe('false');
    expect(described()).toContain(`${control(INCOME).id}-hint`);
    help.click();
    expect(panel(INCOME).hidden).toBe(false);
    expect(help.getAttribute('aria-expanded')).toBe('true');
    expect(panel(INCOME).querySelector(`#${control(INCOME).id}-hint`)).not.toBeNull();
    expect(described()).toContain(`${control(INCOME).id}-hint`);
    help.click();
    expect(panel(INCOME).hidden).toBe(true);
    expect(help.getAttribute('aria-expanded')).toBe('false');
    expect(described()).toContain(`${control(INCOME).id}-hint`);
  });

  it('takes the payroll’s question mark away while “I don’t know” is ticked, and brings it back', () => {
    destroy = mount(host, { initialCoverage: 'employer', initialEmployer: 'private' });
    const unknown = host.querySelector<HTMLInputElement>('input[type="checkbox"][id$="payroll-unknown"]')!;
    expect(toggle(PAYROLL).hidden).toBe(false);
    unknown.checked = true;
    unknown.dispatchEvent(new Event('change', { bubbles: true }));
    expect(toggle(PAYROLL).hidden).toBe(true);
    unknown.checked = false;
    unknown.dispatchEvent(new Event('change', { bubbles: true }));
    expect(toggle(PAYROLL).hidden).toBe(false);
  });

  it('says in one line that wages are above the income, and folds how that is figured', () => {
    destroy = mount(host, { initialCoverage: 'employer', initialEmployer: 'private', initialIncome: 85_000, initialPayroll: 8_500_000 });
    const WAGES = 'Wages from this employer';
    const lead = () => host.querySelector<HTMLElement>(`#${control(WAGES).id}-note`)!;
    const fold = () => host.querySelector<HTMLDetailsElement>(`#${control(WAGES).id}-note + details.uhp-more`)!;
    expect(lead().hidden).toBe(true);
    expect(fold().hidden).toBe(true);
    set(control(WAGES), '90000');
    expect(lead().hidden).toBe(false);
    expect(lead().textContent).toBe('These wages are more than the income entered.');
    expect(fold().hidden).toBe(false);
    expect(fold().open).toBe(false);
    expect(fold().querySelector('summary')!.textContent).toBe('How is that figured?');
    expect(fold().querySelector('p')!.textContent).toContain('That usually means a year with a loss somewhere else');
    expect(fold().querySelector('p')!.textContent).toContain('nothing is paid back');
    set(control(WAGES), '80000');
    expect(lead().hidden).toBe(true);
    expect(fold().hidden).toBe(true);
  });

  it('offers no way out on the first question, and “Start over” and “Skip to the calculator” from the second', () => {
    destroy = mount(host, { guided: true });
    expect(host.querySelector('.uhp-guide-jump')).toBeNull();
    pick('employer'); next();
    expect(question()).not.toBe('How is your household covered today?');
    expect(host.querySelector('.uhp-guide-top > .uhp-guide-step')).not.toBeNull();
    expect([...host.querySelectorAll('.uhp-guide-jump button')].map(button => button.textContent)).toEqual(['Start over', 'Skip to the calculator']);
  });

  it('goes back to the first question with nothing kept when the reader starts over', () => {
    destroy = mount(host, { guided: true });
    pick('employer'); next();
    pick('4'); next();
    expect(text('.uhp-guide-step')).toBe('Question 3 of 6');
    press('Start over');
    expect(text('.uhp-guide-step')).toBe('Question 1 of 6');
    expect(question()).toBe('How is your household covered today?');
    expect(host.querySelector('.uhp-guide input:checked')).toBeNull();
    expect(host.querySelector('.uhp-guide-jump')).toBeNull();
    // Going forward again shows empty answers, not the ones given before.
    pick('own'); next();
    expect(host.querySelector('.uhp-guide input:checked')).toBeNull();
    pick('1'); next();
    expect([...host.querySelectorAll<HTMLInputElement>('.uhp-guide input[type="text"]')].find(node => !node.closest('[hidden]'))!.value).toBe('');
  });

  it('opens the calculator holding the answers so far, the rest as examples, and still removes it', () => {
    const remove = mount(host, { guided: true });
    pick('employer'); next();
    pick('4'); next();
    type('161000'); next();
    expect(text('.uhp-guide-step')).toBe('Question 4 of 6');
    press('Skip to the calculator');
    expect(host.querySelector('.uhp-guide')).toBeNull();
    expect(control<HTMLSelectElement>(COVERAGE).value).toBe('employer');
    expect(sizePressed()).toEqual(['4']);
    expect(control<HTMLInputElement>(INCOME).value).toBe('161,000');
    expect(cards()).toHaveLength(5);
    const note = text('.uhp-example-note');
    expect(shown('.uhp-example-note')).toBe(true);
    expect(note).toContain('Uses example amounts, not yours:');
    expect(note).toContain('payroll');
    expect(note).toContain('what you pay now');
    expect(note).not.toContain('income');
    remove();
    expect(host.querySelector('.oregon-uhp')).toBeNull();
    expect(host.querySelector('.uhp-calc')).toBeNull();
  });

  it('carries an amount typed on the income screen into the calculator even though Next was not pressed', () => {
    destroy = mount(host, { guided: true });
    pick('own'); next();
    pick('2'); next();
    type('92000');
    press('Skip to the calculator');
    expect(host.querySelector('.uhp-guide')).toBeNull();
    expect(control<HTMLInputElement>(INCOME).value).toBe('92,000');
    expect(sizePressed()).toEqual(['2']);
  });
});
