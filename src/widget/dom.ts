export function element<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  text?: string,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

/** A heading at a level the host chose; levels past 6 stay at 6. */
export function heading(doc: Document, level: number, text: string, className: string): HTMLHeadingElement {
  const tag = `h${Math.min(6, Math.max(1, level))}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  return element(doc, tag, text, className);
}

/**
 * Read a typed dollar amount: digits, with an optional leading dollar sign,
 * commas between groups of three, and up to two decimal places. Returns
 * undefined for an empty field and NaN for anything else. Being strict
 * matters here: "85.000", "1.234,56", "0,085" or "85000 50" must be refused,
 * not quietly read as some other number of dollars.
 */
export function parseAmount(raw: string): number | undefined {
  const text = raw.trim().replace(/^\$\s*/, '');
  if (text === '') return undefined;
  if (!/^(\d+|[1-9]\d{0,2}(,\d{3})+)?(\.\d{0,2})?$/.test(text) || !/\d/.test(text)) return NaN;
  const value = Number(text.replace(/,/g, ''));
  return value <= Number.MAX_SAFE_INTEGER ? value : NaN;
}

/**
 * Writes the commas into a dollar box as the reader types, so "200000" reads "200,000" at once.
 * The caret stays beside the digit it was beside. Text that is not a plain amount is left as typed,
 * for the field's own message to answer.
 */
export function groupWhileTyping(input: HTMLInputElement): void {
  const GROUPED = /^\s*\$?\s*[1-9]\d{0,2}(,\d{3})+(\.\d*)?\s*$/;
  let last = input.value;
  // A reader who types a comma is placing it themselves, perhaps as a decimal mark. From then
  // on the text is left alone, and the field's own check answers it, until the box is emptied.
  let ownCommas = false;
  // While text is being composed (an input method, some phone keyboards) the box is left alone;
  // the composed text is checked once, when it is committed.
  input.addEventListener('compositionend', event => {
    const before = input.value;
    handle(event.data, 'insertCompositionText');
    // Whoever listens to the box last heard the text as it was being composed.
    if (input.value !== before) input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  input.addEventListener('input', event => {
    const { data, inputType, isComposing } = event as InputEvent;
    if (!isComposing) handle(data, inputType ?? '');
  });
  function handle(data: string | null, inputType: string) {
    let raw = input.value;
    if (raw.trim() === '' || !raw.includes(',') || GROUPED.test(raw)) {
      // Empty, or commas only between groups of three: the commas are no longer the reader's own.
      ownCommas = false;
    } else if (!ownCommas && !inputType.startsWith('delete')) {
      // A comma that is not between groups of three is the reader's if it came with this edit:
      // typed, composed, pasted or dropped. "1,5" must be refused, not read as 15. Where the
      // edit does not say what it brought (a fill-in, an undo), any such comma counts as theirs.
      // Digits typed or pasted into an amount this function grouped bring none, and are regrouped;
      // removing text cannot add one.
      ownCommas = (data || raw).includes(',');
    }
    const parts = ownCommas ? null : /^\s*\$?\s*([\d,]*)(\.\d*)?\s*$/.exec(raw);
    if (!parts) {
      last = raw;
      return;
    }
    let caret = input.selectionStart ?? raw.length;
    // Deleting a comma deletes the digit beyond it, or the key would do nothing: the comma comes straight back.
    if (raw.length === last.length - 1 && raw.replace(/,/g, '') === last.replace(/,/g, '')) {
      if (inputType === 'deleteContentBackward' && caret > 0) {
        raw = raw.slice(0, caret - 1) + raw.slice(caret);
        caret -= 1;
      } else if (inputType === 'deleteContentForward') raw = raw.slice(0, caret) + raw.slice(caret + 1);
    }
    const again = /^\s*\$?\s*([\d,]*)(\.\d*)?\s*$/.exec(raw)!;
    const typed = again[1]!.replace(/,/g, '');
    const whole = typed.replace(/^0+(?=\d)/, '');
    const next = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (again[2] ?? '');
    if (next !== input.value) {
      // How many digits (or the point) sit before the caret, less any leading zeros that were dropped.
      let before = Math.max(0, raw.slice(0, caret).replace(/[^\d.]/g, '').length - (typed.length - whole.length));
      let at = 0;
      while (at < next.length && before > 0) {
        if (next[at] !== ',') before -= 1;
        at += 1;
      }
      input.value = next;
      input.setSelectionRange(at, at);
    }
    last = input.value;
  }
  // The box is also written from code (the slider, the example button), which fires no input event.
  input.addEventListener('focus', () => { last = input.value; });
}

export function table(
  doc: Document,
  caption: string,
  headings: readonly string[],
  rows: readonly (readonly string[])[],
): HTMLTableElement {
  const node = element(doc, 'table');
  node.createCaption().textContent = caption;
  node.caption!.className = 'uhp-visually-hidden';
  const header = node.createTHead().insertRow();
  for (const text of headings) {
    const cell = element(doc, 'th', text);
    cell.scope = 'col';
    header.append(cell);
  }

  const body = node.createTBody();
  for (const [label, ...values] of rows) {
    const row = body.insertRow();
    const rowHeading = element(doc, 'th', label);
    rowHeading.scope = 'row';
    row.append(rowHeading, ...values.map(value => element(doc, 'td', value)));
  }
  return node;
}

export function scrollRegion(doc: Document, label: string): HTMLDivElement {
  const node = element(doc, 'div', undefined, 'uhp-table-scroll');
  node.tabIndex = 0;
  node.setAttribute('role', 'region');
  node.setAttribute('aria-label', label);
  return node;
}

/** A visually hidden polite live region. Write to it through `announcer`. */
export function status(doc: Document): HTMLParagraphElement {
  const node = element(doc, 'p', undefined, 'uhp-visually-hidden');
  node.setAttribute('role', 'status');
  node.setAttribute('aria-live', 'polite');
  node.setAttribute('aria-atomic', 'true');
  return node;
}

/** How long input must pause before a result is announced, in milliseconds. */
export const ANNOUNCE_DELAY = 700;
/** How long an announcement stays in the live region before it is cleared. */
export const ANNOUNCE_LINGER = 7000;

/**
 * Announce results through a live region once input pauses, so typing a
 * number or dragging the slider does not queue one message per keystroke.
 * The region is emptied afterward: the same text is visible on the page, and
 * leaving it in place would make a screen reader read it twice.
 */
export function announcer(node: HTMLElement) {
  let pending: ReturnType<typeof setTimeout> | undefined;
  let clearing: ReturnType<typeof setTimeout> | undefined;
  let last: string | undefined;

  return {
    /** Queue `text`. With `quiet`, only remember it, for the state at mount. */
    say(text: string, quiet = false) {
      clearTimeout(pending);
      pending = undefined;
      if (quiet || text === last) {
        last = text;
        return;
      }
      pending = setTimeout(() => {
        pending = undefined;
        last = text;
        node.textContent = text;
        clearTimeout(clearing);
        clearing = setTimeout(() => { node.textContent = ''; }, ANNOUNCE_LINGER);
      }, ANNOUNCE_DELAY);
    },
    stop() {
      clearTimeout(pending);
      clearTimeout(clearing);
    },
  };
}

/** What a slider needs from its scale (see model/income-scale.ts). */
interface Scale { max: number; positions: number; at(position: number): number; positionOf(amount: number): number }

interface SliderText {
  label: string;
  /** Said for the slider while the box is empty. */
  empty: string;
  format: (amount: number) => string;
  field: (amount: number) => string;
  /**
   * The amount an empty box stands for, where it stands for one (blank wages mean all income).
   * The thumb rests there, so a nudge moves from that amount, not from $0.
   */
  emptyAmount?: () => number | undefined;
  /** The lowest position the thumb reaches, for a box that refuses $0. */
  floor?: number;
  /** The amounts printed under the two ends of the track. */
  ends?: (amount: number) => string;
}

/**
 * A slider that moves with a dollar box (#78). Dragging writes the amount into the box and
 * fires the box's own input event, so everything that listens to the box hears it. Typing in
 * the box moves the slider. An empty box leaves the thumb at the left, or at the amount the
 * empty box stands for (`emptyAmount`): the slider never fills in an amount by itself. Call
 * `sync` after setting the box's value from code.
 */
export function amountSlider(
  doc: Document,
  input: HTMLInputElement,
  scale: Scale,
  text: SliderText,
): { slider: HTMLInputElement; ends: HTMLElement; sync: () => void } {
  const slider = element(doc, 'input', undefined, 'uhp-slider');
  slider.type = 'range';
  if (input.id) slider.id = `${input.id}-slider`;
  const floor = text.floor ?? 0;
  slider.min = String(floor);
  slider.max = String(scale.positions);
  slider.setAttribute('aria-label', text.label);
  const ends = sliderEnds(doc, scale, text.ends ?? text.format, floor);
  const top = ends.lastElementChild!;
  const topText = top.textContent;
  // An amount typed past the end of the track becomes the track's end, one position beyond the
  // scale, so the thumb and the amount under it still say what the box holds.
  let beyond: number | undefined;
  const sync = () => {
    const value = parseAmount(input.value);
    const known = value !== undefined && Number.isFinite(value);
    const stands = known ? undefined : text.emptyAmount?.();
    const shown = known ? value : stands;
    beyond = shown !== undefined && shown > scale.max ? shown : undefined;
    slider.max = String(scale.positions + (beyond === undefined ? 0 : 1));
    const end = beyond === undefined ? topText : (text.ends ?? text.format)(beyond);
    if (top.textContent !== end) top.textContent = end;
    const at = (amount: number) => amount > scale.max ? scale.positions + 1 : scale.positionOf(amount);
    slider.value = String(known ? Math.max(floor, at(value)) : stands === undefined ? floor : at(stands));
    // An empty box shows a hollow thumb, so the left end does not read as an answer of $0.
    slider.toggleAttribute('data-uhp-empty', !known && stands === undefined);
    // The slider only reaches round amounts; announce the amount the box holds.
    slider.setAttribute('aria-valuetext', known ? text.format(value) : text.empty);
  };
  slider.addEventListener('input', () => {
    const position = slider.valueAsNumber;
    input.value = text.field(beyond !== undefined && position > scale.positions ? beyond : scale.at(position));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  input.addEventListener('input', sync);
  sync();
  return { slider, ends, sync };
}

/** The amounts at the two ends of a slider's track, under it. The slider's own value text says the same to a screen reader. */
export function sliderEnds(doc: Document, scale: Scale, format: (amount: number) => string, floor = 0): HTMLElement {
  const ends = element(doc, 'div', undefined, 'uhp-slider-ends');
  ends.setAttribute('aria-hidden', 'true');
  ends.append(element(doc, 'span', format(scale.at(floor))), element(doc, 'span', format(scale.max)));
  return ends;
}
