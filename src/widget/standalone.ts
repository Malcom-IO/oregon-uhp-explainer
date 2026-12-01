import { mount } from './index';
import type { WidgetTheme } from './index';
import { copy } from './strings';

const host = document.querySelector<HTMLElement>('#calculator');
if (host) {
  document.title = copy.title;
  // A page that frames the calculator can pin its look: index.html?theme=light or ?theme=dark.
  const theme = new URLSearchParams(location.search).get('theme');
  if (theme === 'light' || theme === 'dark') {
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme);
  }
  // What the page says without the calculator. A successful mount replaces it; if the
  // mount throws, it goes back, with a line saying the calculator did not load.
  const fallback = [...host.childNodes];
  try {
    mount(host, { headingLevel: 1, theme: (theme ?? 'auto') as WidgetTheme });
  } catch {
    host.replaceChildren(...fallback);
    const failed = host.querySelector<HTMLElement>('[data-uhp-failed]');
    if (failed) {
      failed.textContent = copy.standaloneFailed;
      failed.hidden = false;
    }
  }
}
