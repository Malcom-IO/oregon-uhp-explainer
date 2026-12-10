/**
 * What the explainer page adds when scripts run. The page reads complete
 * without any of it: the prose, tables and charts are already in the HTML.
 *
 *  - the two calculators, mounted from the widget;
 *  - a picker over the Board's example households, which otherwise all show;
 *  - collapsed sections opened for printing;
 *  - a fixed light or dark look when the address says ?theme=light or
 *    ?theme=dark, or when a host has set data-uhp-theme on the page element,
 *    and the device's setting when the address says ?theme=auto;
 *  - a light and dark button, where the page has a [data-uhp-theme-switch]
 *    element. It is not remembered: nothing is stored, and a reload starts
 *    from the device's setting again;
 *  - the title in the bar at the top, shown once the page title scrolls away.
 *
 * `enhance` is what the project's own page runs. `enhancePage` is the same for
 * a page placed inside another site: it takes the page element and the host's
 * theme, changes nothing outside that element, and returns a way to change
 * the theme later and to undo everything when the host removes the page.
 */
import { mount } from '../widget/index';
import type { WidgetTheme } from '../widget/index';

/** Undoes one thing a script added. */
type Undo = () => void;

/** Shown in place of a calculator that could not start. */
export const CALCULATOR_FAILED = 'The calculator could not load in this browser. The tables on this page show worked examples.';

/** The example shown first: the household insured through a private employer. */
const FIRST_EXAMPLE = 'private';

/**
 * Reads ?theme=light, ?theme=dark or ?theme=auto (follow the reader's system
 * setting). Anything else, or no theme, is undefined: the page keeps the look
 * its element names.
 */
export function themeFrom(search: string): WidgetTheme | undefined {
  const theme = new URLSearchParams(search).get('theme');
  return theme === 'light' || theme === 'dark' || theme === 'auto' ? theme : undefined;
}

/**
 * Puts the page and both calculators in one look. Where the page is the whole
 * document (`ownsDocument`), the browser's own controls follow too; inside a
 * host's document its color-scheme setting is the host's and is left alone.
 */
export function applyTheme(page: HTMLElement, doc: Document, theme: WidgetTheme, ownsDocument = true): void {
  for (const root of [page, ...page.querySelectorAll<HTMLElement>('.oregon-uhp')]) {
    if (theme === 'auto') delete root.dataset['uhpTheme'];
    else root.dataset['uhpTheme'] = theme;
  }
  if (ownsDocument) {
    doc.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme === 'auto' ? 'light dark' : theme);
  }
}

const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/>' +
  '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';

/**
 * Fills a [data-uhp-theme-switch] element with one button that flips the page
 * between light and dark. It names the look it switches to, as the reference
 * page does. Before it is pressed the page follows the device, and the button
 * follows the device too. Returns `sync`, which tells the button of a theme
 * set from outside, and `undo`.
 */
export function themeToggle(
  page: HTMLElement, doc: Document, initial: WidgetTheme, ownsDocument = true,
): { sync(theme: WidgetTheme): void; undo: Undo } {
  const slot = page.querySelector<HTMLElement>('[data-uhp-theme-switch]');
  if (!slot) return { sync() {}, undo() {} };
  const view = doc.defaultView;
  const darkQuery = view?.matchMedia?.('(prefers-color-scheme: dark)');
  let theme = initial;
  const shown = (): 'light' | 'dark' => (theme === 'auto' ? (darkQuery?.matches ? 'dark' : 'light') : theme);

  const button = doc.createElement('button');
  button.type = 'button';
  button.className = 'xp-theme-button';
  function render(): void {
    const next = shown() === 'dark' ? 'light' : 'dark';
    button.innerHTML = next === 'light' ? SUN : MOON;
    button.append(next === 'light' ? 'Light' : 'Dark');
    button.dataset['next'] = next;
    button.setAttribute('aria-label', `Switch to ${next} colors`);
  }
  button.addEventListener('click', () => {
    theme = shown() === 'dark' ? 'light' : 'dark';
    applyTheme(page, doc, theme, ownsDocument);
    render();
  });
  const deviceChanged = () => { if (theme === 'auto') render(); };
  darkQuery?.addEventListener?.('change', deviceChanged);
  render();
  slot.replaceChildren(button);
  return {
    sync(next) {
      theme = next;
      render();
    },
    undo() {
      darkQuery?.removeEventListener?.('change', deviceChanged);
      button.remove();
    },
  };
}

/**
 * Shows the bar's title once the page title has scrolled out of view, and
 * hides it again when the page title comes back. Without IntersectionObserver
 * the title simply stays shown.
 */
export function stickyBar(page: HTMLElement, doc: Document): Undo {
  const bar = page.querySelector<HTMLElement>('[data-uhp-bar]');
  const title = page.querySelector<HTMLElement>('h1');
  const Observer = doc.defaultView?.IntersectionObserver;
  if (!bar || !title || !Observer) return () => {};
  bar.classList.add('xp-bar-quiet');
  const observer = new Observer(([entry]) => {
    // Past the title means it is out of view above the top, not below the bottom.
    const past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    bar.classList.toggle('xp-bar-quiet', !past);
  }, { rootMargin: '-64px 0px 0px 0px' });
  observer.observe(title);
  return () => {
    observer.disconnect();
    bar.classList.remove('xp-bar-quiet');
  };
}

/** Turns the list of example households into one shown at a time, with a button for each. */
export function examplePicker(root: ParentNode, doc: Document): Undo {
  const list = root.querySelector<HTMLElement>('.xp-examples');
  if (!list) return () => {};
  const examples = [...list.querySelectorAll<HTMLElement>('.xp-example')];
  if (examples.length < 2) return () => {};

  const picker = doc.createElement('div');
  picker.className = 'xp-picker';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', 'Example household');

  const buttons = examples.map((example) => {
    const button = doc.createElement('button');
    button.type = 'button';
    button.textContent = example.dataset['tab'] ?? '';
    button.addEventListener('click', () => show(example));
    picker.append(button);
    return button;
  });

  function show(chosen: HTMLElement): void {
    examples.forEach((example, i) => {
      const on = example === chosen;
      example.classList.toggle('xp-off', !on);
      buttons[i].setAttribute('aria-pressed', String(on));
    });
  }

  list.classList.add('xp-picked');
  list.before(picker);
  show(examples.find((example) => example.dataset['example'] === FIRST_EXAMPLE) ?? examples[0]);
  return () => {
    picker.remove();
    list.classList.remove('xp-picked');
    for (const example of examples) example.classList.remove('xp-off');
  };
}

/**
 * Paper has no "show more": open every collapsed section for printing, then
 * put back the ones the reader had left closed.
 */
export function openDetailsForPrint(root: ParentNode, view: Window): Undo {
  let opened: HTMLDetailsElement[] = [];
  const before = () => {
    opened = [...root.querySelectorAll<HTMLDetailsElement>('details:not([open])')];
    for (const details of opened) details.open = true;
  };
  const after = () => {
    for (const details of opened) details.open = false;
    opened = [];
  };
  view.addEventListener('beforeprint', before);
  view.addEventListener('afterprint', after);
  return () => {
    view.removeEventListener('beforeprint', before);
    view.removeEventListener('afterprint', after);
    // Undone in the middle of printing: close what was opened for it.
    after();
  };
}

export interface EnhanceOptions {
  /**
   * The look to start in: `light`, `dark`, or `auto` to follow the reader's device.
   * Left out, the page keeps the look its element names (`data-uhp-theme`), and
   * follows the device if it names none.
   */
  theme?: WidgetTheme;
  /**
   * True where the page is the whole document, as on the project's site. False,
   * the default, inside a host's page: nothing outside the page element changes.
   */
  ownsDocument?: boolean;
  /**
   * `false` opens the household calculator as the full form on the Board's example household,
   * without the guided questions first. The standalone page reads it from `?guided=0`.
   */
  guided?: boolean;
}

export interface Enhanced {
  /** Puts the page and both calculators in a look, for a host with its own light and dark control. */
  setTheme(theme: WidgetTheme): void;
  /** Removes the calculators and everything else scripts added, and stops listening. */
  destroy(): void;
}

/** Each enhanced page element, so enhancing one again starts from the element as it was placed. */
const enhanced = new WeakMap<HTMLElement, Enhanced>();

/** Adds what scripts add to one page element. Enhancing an element again undoes the first time first. */
export function enhancePage(page: HTMLElement, options: EnhanceOptions = {}): Enhanced {
  enhanced.get(page)?.destroy();
  const doc = page.ownerDocument;
  const ownsDocument = options.ownsDocument === true;
  // The look the element was placed with, put back when the page is undone.
  const placed = page.getAttribute('data-uhp-theme');
  const named = options.theme === 'light' || options.theme === 'dark' || options.theme === 'auto' ? options.theme : undefined;
  const theme: WidgetTheme = named ?? (placed === 'light' || placed === 'dark' ? placed : 'auto');
  const undo: Undo[] = [() => {
    if (placed === null) page.removeAttribute('data-uhp-theme');
    else page.setAttribute('data-uhp-theme', placed);
  }];
  // A look the caller names, or a fixed one, is written on the page element (and the calculators
  // are mounted in it below). With none named and none fixed, the element stays as it was placed.
  if (named !== undefined || theme !== 'auto') applyTheme(page, doc, theme, ownsDocument);

  for (const [selector, show] of [
    ['#uhp-household-calculator', 'household'],
    ['#uhp-employer-calculator', 'employer'],
  ] as const) {
    const host = page.querySelector<HTMLElement>(selector);
    if (!host) continue;
    // What a reader without scripts sees there, put back when the page is undone.
    const before = [...host.childNodes];
    try {
      const remove = mount(host, { show, header: false, headingLevel: 3, theme, guided: options.guided !== false });
      undo.push(() => {
        remove();
        host.replaceChildren(...before);
      });
    } catch {
      // The rest of the page does not depend on the calculator; say plainly that it did not load.
      const note = doc.createElement('p');
      note.className = 'xp-noscript';
      note.textContent = CALCULATOR_FAILED;
      host.replaceChildren(note);
      undo.push(() => host.replaceChildren(...before));
    }
  }

  const toggle = themeToggle(page, doc, theme, ownsDocument);
  undo.push(toggle.undo, stickyBar(page, doc), examplePicker(page, doc));
  if (doc.defaultView) undo.push(openDetailsForPrint(page, doc.defaultView));

  let live = true;
  const handle: Enhanced = {
    setTheme(next) {
      if (!live) return;
      applyTheme(page, doc, next, ownsDocument);
      toggle.sync(next);
    },
    destroy() {
      if (!live) return;
      live = false;
      if (enhanced.get(page) === handle) enhanced.delete(page);
      for (const step of undo.splice(0).reverse()) step();
    },
  };
  enhanced.set(page, handle);
  return handle;
}

/** Enhances the project's own page. `search` is the address's query string, which is only read. */
export function enhance(doc: Document, search: string): void {
  const page = doc.querySelector<HTMLElement>('.uhp-page');
  if (!page) return;

  // The address wins (?theme=auto follows the reader's system); otherwise the look the page
  // element names; otherwise the reader's system.
  // ?guided=0 opens the household calculator as the full form, as the PDF of this page needs.
  const guided = new URLSearchParams(search).get('guided') !== '0';
  enhancePage(page, { theme: themeFrom(search), ownsDocument: true, guided });
}
