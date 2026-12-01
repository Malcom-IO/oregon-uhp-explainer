// @vitest-environment happy-dom
import page from '../../index.html?raw';
import { renderBlocks } from './blocks';
import { enhancePage } from './enhance';
import { explainerHtml, pageElement, SITE_URL } from './fragment';

const built = renderBlocks(page);
const element = pageElement(built);
const text = (html: string) => {
  const holder = document.createElement('div');
  holder.innerHTML = html;
  return holder.textContent!.replace(/\s+/g, ' ').trim();
};
const count = (html: string, piece: string) => html.split(piece).length - 1;

describe('the page element for another site', () => {
  it('is the page’s one root element, with every word, figure and section of the page', () => {
    expect(element.startsWith('<div class="uhp-page" data-uhp-theme="light">')).toBe(true);
    expect(element.endsWith('</div>')).toBe(true);
    const body = /<body>([\s\S]*)<\/body>/.exec(built)![1];
    // Nothing a reader sees is lost or added.
    // Nothing a reader sees is lost, and one thing is added: the footer's note on which links show the current version.
    const note = /<p class="xp-current-note"[^>]*>[\s\S]*?<\/p>/;
    expect(element).toMatch(note);
    expect(text(explainerHtml(element).replace(note, ''))).toBe(text(body));
    expect(count(element, 'data-fig="')).toBe(count(page, 'data-fig="'));
    expect(count(element, 'data-fig="')).toBeGreaterThan(90);
    expect([...element.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])).toEqual([...built.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    expect(count(element, '<table')).toBe(count(built, '<table'));
  });

  it('carries no script, and no comment once it is adapted', () => {
    expect(element).not.toMatch(/<script/);
    expect(element.match(/<!--[\s\S]*?-->/g)).toEqual([
      '<!-- uhp-part:skip-link -->', '<!-- /uhp-part:skip-link -->', '<!-- uhp-part:bar -->', '<!-- /uhp-part:bar -->',
    ]);
    expect(explainerHtml(element)).not.toContain('<!--');
    expect(explainerHtml(element, { bar: false, skipLink: false })).not.toContain('<!--');
  });

  it('turns links that are relative on the project’s site into full addresses there', () => {
    const links = [...element.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    expect(links.filter((href) => !/^(https:\/\/|#)/.test(href))).toEqual([]);
    expect(SITE_URL).toBe('https://malcom-io.github.io/oregon-uhp-explainer/');
    expect([...new Set(links.filter((href) => href.startsWith(SITE_URL)))].sort()).toEqual(
      ['calculator/', 'compare/', 'demo/', 'oregon-uhp-explainer.pdf'].map((path) => SITE_URL + path));
    // The page itself has exactly those relative links, so none was missed or invented.
    expect([...new Set([...page.matchAll(/<a\b[^>]*\bhref="(?!https?:|#)([^"]*)"/g)].map((m) => m[1]))].sort())
      .toEqual(['calculator/', 'compare/', 'demo/', 'oregon-uhp-explainer.pdf']);
  });

  it('leaves out the top bar and the skip link when asked, and nothing else', () => {
    const whole = explainerHtml(element);
    expect(whole).toContain('class="xp-bar"');
    expect(whole).toContain('class="xp-skip"');
    const noBar = explainerHtml(element, { bar: false });
    expect(noBar).not.toContain('xp-bar');
    expect(noBar).not.toContain('data-uhp-theme-switch');
    expect(noBar).toContain('class="xp-skip"');
    const neither = explainerHtml(element, { bar: false, skipLink: false });
    expect(neither).not.toContain('xp-skip');
    // What is left is the page from its header on, unchanged.
    expect(neither).toBe(`<div class="uhp-page" data-uhp-theme="light">\n${whole.slice(whole.indexOf('      <header class="xp-hero">'))}`);
    const holder = document.createElement('div');
    holder.innerHTML = neither;
    expect(holder.children).toHaveLength(1);
    expect(holder.querySelector('.uhp-page > header h1')).not.toBeNull();
  });

  it('points in-page links at the host’s address, escaped, and leaves other links alone', () => {
    const hosted = explainerHtml(element, { anchorBase: '/health-plan' });
    expect(hosted).toContain('href="/health-plan#sources"');
    expect(hosted).not.toMatch(/href="#/);
    expect(count(hosted, 'href="/health-plan#')).toBe(count(element, 'href="#'));
    expect(count(hosted, 'href="https://')).toBe(count(element, 'href="https://'));
    expect(explainerHtml(element, { anchorBase: '/a"b&c<d' })).toContain('href="/a&quot;b&amp;c&lt;d#sources"');
    expect(explainerHtml(element, { anchorBase: '' })).toBe(explainerHtml(element));
    // A "$" in the address is kept as written.
    expect(explainerHtml(element, { anchorBase: "/p$&q$'r" })).toContain(`href="/p$&amp;q$'r#sources"`);
  });

  it('starts in the look the host names', () => {
    expect(explainerHtml(element, { theme: 'dark' }).startsWith('<div class="uhp-page" data-uhp-theme="dark">')).toBe(true);
    expect(explainerHtml(element, { theme: 'light' })).toBe(explainerHtml(element));
    const auto = explainerHtml(element, { theme: 'auto' });
    expect(auto.startsWith('<div class="uhp-page">')).toBe(true);
    expect(count(auto, 'data-uhp-theme=')).toBe(0);
    // A value that is not a theme, from a caller without types, changes nothing.
    expect(explainerHtml(element, { theme: 'x"><i>' as 'dark' })).toBe(explainerHtml(element));
  });

  it('refuses a page whose body is not the one page element, or that does not mark its parts once', () => {
    expect(() => pageElement('<html><body><p>Hi</p></body></html>')).toThrow(/uhp-page/);
    expect(() => pageElement('<html></html>')).toThrow(/no body/);
    expect(() => pageElement(built.replace('<!-- uhp-part:bar -->', ''))).toThrow(/"bar"/);
    expect(() => pageElement(built.replace('<!-- /uhp-part:skip-link -->', ''))).toThrow(/"skip-link"/);
  });
});

describe('the page inside a host’s document', () => {
  function place(options: Parameters<typeof explainerHtml>[1] = {}): HTMLElement {
    document.head.innerHTML = '<meta name="color-scheme" content="light dark">';
    document.body.innerHTML = `<main id="host">${explainerHtml(element, options)}</main>`;
    return document.querySelector<HTMLElement>('.uhp-page')!;
  }
  const scheme = () => document.querySelector('meta[name="color-scheme"]')!.getAttribute('content');

  it('mounts both calculators and never touches the host’s color-scheme setting', () => {
    const root = place({ bar: false, skipLink: false, theme: 'auto' });
    const enhanced = enhancePage(root, { theme: 'dark' });
    expect(root.querySelectorAll('.oregon-uhp')).toHaveLength(2);
    expect(root.dataset['uhpTheme']).toBe('dark');
    expect([...root.querySelectorAll<HTMLElement>('.oregon-uhp')].map((c) => c.dataset['uhpTheme'])).toEqual(['dark', 'dark']);
    expect(scheme()).toBe('light dark');
    enhanced.setTheme('light');
    expect(root.dataset['uhpTheme']).toBe('light');
    expect([...root.querySelectorAll<HTMLElement>('.oregon-uhp')].map((c) => c.dataset['uhpTheme'])).toEqual(['light', 'light']);
    enhanced.setTheme('auto');
    expect(root.dataset['uhpTheme']).toBeUndefined();
    expect(scheme()).toBe('light dark');
    enhanced.destroy();
  });

  it('keeps the page’s own light and dark button in step with a theme the host sets', () => {
    const root = place();
    const enhanced = enhancePage(root, { theme: 'light' });
    const button = root.querySelector<HTMLButtonElement>('.xp-theme-button')!;
    expect(button.dataset['next']).toBe('dark');
    enhanced.setTheme('dark');
    expect(button.dataset['next']).toBe('light');
    button.click();
    expect(root.dataset['uhpTheme']).toBe('light');
    expect(scheme()).toBe('light dark');
    enhanced.destroy();
  });

  it('starts in the look the placed element names when the host names none, calculators and button included', () => {
    for (const [placedAs, expected, next] of [['light', 'light', 'dark'], ['dark', 'dark', 'light']] as const) {
      const root = place({ theme: placedAs });
      const enhanced = enhancePage(root);
      expect(root.dataset['uhpTheme']).toBe(expected);
      expect([...root.querySelectorAll<HTMLElement>('.oregon-uhp')].map((c) => c.dataset['uhpTheme'])).toEqual([expected, expected]);
      expect(root.querySelector<HTMLButtonElement>('.xp-theme-button')!.dataset['next']).toBe(next);
      enhanced.destroy();
    }
    // Named `auto`, a page placed light follows the device instead, in every part.
    const root = place();
    const enhanced = enhancePage(root, { theme: 'auto' });
    expect(root.dataset['uhpTheme']).toBeUndefined();
    expect([...root.querySelectorAll<HTMLElement>('.oregon-uhp')].map((c) => c.dataset['uhpTheme'])).toEqual([undefined, undefined]);
    enhanced.destroy();
    expect(root.dataset['uhpTheme']).toBe('light');
  });

  it('puts back the look it was placed with, and ignores a theme set after it is undone', () => {
    const root = place();
    const before = root.outerHTML;
    const enhanced = enhancePage(root, { theme: 'dark' });
    enhanced.setTheme('auto');
    enhanced.destroy();
    expect(root.outerHTML).toBe(before);
    enhanced.setTheme('dark');
    expect(root.outerHTML).toBe(before);
  });

  it('undoes the first time when a page is enhanced again', () => {
    const root = place();
    const before = root.outerHTML;
    enhancePage(root, { theme: 'dark' });
    const second = enhancePage(root);
    expect(root.querySelectorAll('.xp-picker')).toHaveLength(1);
    expect(root.querySelectorAll('.oregon-uhp')).toHaveLength(2);
    expect(root.dataset['uhpTheme']).toBe('light');
    second.destroy();
    expect(root.outerHTML).toBe(before);
  });

  it('stops every observer and listener it started, the calculators’ own included', () => {
    const live = { resize: 0, intersection: 0, media: 0 };
    const view = window as unknown as Record<string, unknown>;
    const saved = { ResizeObserver: view['ResizeObserver'], IntersectionObserver: view['IntersectionObserver'], matchMedia: view['matchMedia'] };
    const counted = (key: 'resize' | 'intersection') => class {
      observe(): void { live[key] += 1; }
      unobserve(): void {}
      disconnect(): void { live[key] -= 1; }
    };
    view['ResizeObserver'] = counted('resize');
    view['IntersectionObserver'] = counted('intersection');
    view['matchMedia'] = () => ({
      matches: false,
      addEventListener: () => { live.media += 1; },
      removeEventListener: () => { live.media -= 1; },
    });
    try {
      const root = place();
      const enhanced = enhancePage(root);
      // Each of them is in use while the page is enhanced, so the zeros below mean something.
      expect(live.resize).toBeGreaterThan(0);
      expect(live.intersection).toBe(1);
      expect(live.media).toBeGreaterThan(0);
      enhanced.destroy();
      expect(live).toEqual({ resize: 0, intersection: 0, media: 0 });
    } finally {
      Object.assign(view, saved);
    }
  });

  it('closes sections opened for printing when it is undone in the middle of printing', () => {
    const root = place();
    const enhanced = enhancePage(root);
    window.dispatchEvent(new Event('beforeprint'));
    expect([...root.querySelectorAll<HTMLDetailsElement>('details.xp-details')].map((d) => d.open)).toEqual([true, true]);
    enhanced.destroy();
    expect([...root.querySelectorAll<HTMLDetailsElement>('details.xp-details')].map((d) => d.open)).toEqual([false, false]);
  });

  it('puts the page back exactly as it was placed, and stops listening, when undone', () => {
    for (const options of [{}, { bar: false, skipLink: false, anchorBase: '/health-plan' }]) {
      const root = place(options);
      const before = root.outerHTML;
      const enhanced = enhancePage(root);
      expect(root.outerHTML).not.toBe(before);
      expect(root.querySelector('.xp-picker')).not.toBeNull();
      enhanced.destroy();
      expect(root.outerHTML).toBe(before);
      // Printing no longer opens the collapsed sections.
      window.dispatchEvent(new Event('beforeprint'));
      expect([...root.querySelectorAll<HTMLDetailsElement>('details.xp-details')].map((d) => d.open)).toEqual([false, false]);
      window.dispatchEvent(new Event('afterprint'));
      // Undoing twice is harmless.
      enhanced.destroy();
      expect(root.outerHTML).toBe(before);
    }
  });
});

describe('the page in a host document (docs/reuse.md, "Where it can go in your page")', () => {
  const HOST_BEFORE = '<header id="host-header"><nav id="nav" aria-label="Host"><a href="#sources">The host’s own sources</a></nav></header>'
    + '<form id="host-form"><label for="income">Income</label><input id="income" name="income" value="1"><button id="go">Go</button></form>';
  const HOST_AFTER = '<footer id="host-footer"><a href="about">About the host</a></footer>';

  function host(copies = 1): HTMLElement {
    document.head.innerHTML = '<base href="https://host.example/app/">';
    const placed = explainerHtml(element, { bar: false, skipLink: false, anchorBase: '/health-plan' });
    document.body.innerHTML = `${HOST_BEFORE}<div id="slot">${placed.repeat(copies)}</div>${HOST_AFTER}`;
    return document.querySelector<HTMLElement>('.uhp-page')!;
  }
  const ids = () => [...document.querySelectorAll('[id]')].map((node) => node.id);
  const repeated = (list: string[]) => [...new Set(list.filter((id, i) => list.indexOf(id) !== i))];
  const hostParts = () => ['#host-header', '#host-form', '#host-footer'].map((part) => document.querySelector(part)!.outerHTML);

  it('brings the document’s one main landmark and its one h1 when placed beside the host’s header and footer', () => {
    const root = host();
    expect(document.querySelectorAll('main')).toHaveLength(1);
    expect(root.querySelectorAll('main')).toHaveLength(1);
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(root.querySelector('h1')!.textContent).toContain('(unofficial)');
  });

  it('keeps every id apart from the host’s, before and after scripts run, and gives its fields ids of its own', () => {
    const root = host();
    expect(repeated(ids())).toEqual([]);
    const enhanced = enhancePage(root);
    expect(repeated(ids())).toEqual([]);
    const fields = [...root.querySelectorAll<HTMLElement>('input, select, textarea')];
    expect(fields.length).toBeGreaterThan(5);
    for (const field of fields) expect(field.id, field.outerHTML.slice(0, 80)).toMatch(/^oregon-uhp-/);
    // A label in the page never points at a host field, and the host's label still points at its own.
    for (const label of root.querySelectorAll('label[for]')) expect(root.querySelector(`#${CSS.escape(label.getAttribute('for')!)}`)).not.toBeNull();
    expect(document.querySelector('label[for="income"]')!.closest('form')!.id).toBe('host-form');
    enhanced.destroy();
  });

  it('sends its in-page links to the host’s address under a base element, each to an id inside the page', () => {
    const root = host();
    const links = [...root.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')].map((a) => a.getAttribute('href')!)
      .filter((href) => !/^https?:/.test(href));
    expect(links.length).toBeGreaterThan(5);
    for (const href of links) {
      expect(href).toMatch(/^\/health-plan#/);
      expect(root.querySelector(`#${CSS.escape(href.split('#')[1])}`), href).not.toBeNull();
    }
    // No link is left relative, where the base element would send it to the host's own pages.
    expect([...root.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')!).filter((href) => !/^(https:\/\/|\/health-plan#)/.test(href))).toEqual([]);
  });

  it('leaves the host’s navigation, form and footer exactly as they were, enhanced and undone', () => {
    const root = host();
    const before = hostParts();
    const enhanced = enhancePage(root, { theme: 'dark' });
    document.querySelector<HTMLInputElement>('#income')!.value = '2';
    expect(hostParts()).toEqual(before);
    expect(document.querySelector<HTMLInputElement>('#income')!.value).toBe('2');
    enhanced.destroy();
    expect(hostParts()).toEqual(before);
    expect(document.querySelector('base')!.getAttribute('href')).toBe('https://host.example/app/');
  });

  it('is for one copy a page: a second copy repeats its ids and its main landmark', () => {
    host(2);
    expect(repeated(ids())).toEqual(expect.arrayContaining(['sources', 'calculator', 'households']));
    expect(document.querySelectorAll('main')).toHaveLength(2);
  });
});
