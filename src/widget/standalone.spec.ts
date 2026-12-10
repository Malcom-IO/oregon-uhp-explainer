// @vitest-environment happy-dom
// The standalone page as it is served, before any script runs.
import page from '../../calculator/index.html?raw';

const main = page.match(/<main id="calculator">[\s\S]*<\/main>/)![0];

beforeEach(() => {
  vi.resetModules();
  document.body.innerHTML = main;
});

afterEach(() => {
  vi.doUnmock('./index');
  document.body.replaceChildren();
});

const host = () => document.querySelector<HTMLElement>('#calculator')!;

describe('standalone calculator page', () => {
  it('says what it is, and where the examples are, before any script runs', () => {
    expect(host().querySelector('h1')?.textContent).toBe('Oregon Universal Health Plan calculator (unofficial)');
    const text = host().textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('The calculator needs JavaScript');
    // The line for a browser with scripts off is in a noscript, in the page as served.
    expect(main).toMatch(/<noscript>\s*<p>JavaScript is turned off or not available in this browser, so the calculator cannot run\.<\/p>\s*<\/noscript>/);
    expect([...host().querySelectorAll('a')].map(link => [link.getAttribute('href'), link.textContent]))
      .toEqual([['../#households', 'example households'], ['../#examples', 'the Board\'s own examples']]);
    // The line for a failed start is there but not shown.
    expect(host().querySelector<HTMLElement>('[data-uhp-failed]')?.hidden).toBe(true);
    // The script that replaces all this comes after it.
    expect(page.indexOf('src="/src/widget/standalone.ts"')).toBeGreaterThan(page.indexOf('</main>'));
  });

  it('replaces the fallback with the calculator once it mounts', async () => {
    await import('./standalone');
    expect(host().querySelector('.fallback')).toBeNull();
    expect(host().querySelectorAll('a[href^="../#"]')).toHaveLength(0);
    expect(host().querySelector('.oregon-uhp h1')?.textContent).toBe('Oregon Universal Health Plan calculator (unofficial)');
    // The page opens on the first question; the amounts come once the questions are answered.
    expect(host().querySelector('.uhp-guide')).not.toBeNull();
    expect(host().querySelectorAll('.uhp-guide input[type="radio"]').length).toBeGreaterThan(0);
  });

  it('keeps the fallback, and says the calculator did not load, when the mount throws', async () => {
    vi.doMock('./index', () => ({
      mount: (target: HTMLElement) => {
        // Fail the way a real mount could: after it has already replaced the page's content.
        target.replaceChildren(document.createElement('div'));
        throw new Error('no calculator');
      },
    }));
    await import('./standalone');
    expect(host().querySelector('.oregon-uhp')).toBeNull();
    expect(host().querySelector('h1')?.textContent).toBe('Oregon Universal Health Plan calculator (unofficial)');
    expect([...host().querySelectorAll('a')].map(link => link.getAttribute('href'))).toEqual(['../#households', '../#examples']);
    const failed = host().querySelector<HTMLElement>('[data-uhp-failed]')!;
    expect(failed.hidden).toBe(false);
    expect(failed.textContent).toBe('The calculator could not load in this browser.');
  });
});
