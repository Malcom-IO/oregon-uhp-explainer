import { mount } from './index';
import type { WidgetTheme } from './index';
import { copy } from './strings';

const host = document.querySelector<HTMLElement>('#calculator');
if (host) {
  document.title = copy.title;
  // The page opens light, like the explainer. index.html?theme=dark opens it dark, and
  // ?theme=auto follows the reader's system setting.
  const asked = new URLSearchParams(location.search).get('theme');
  const theme: WidgetTheme = asked === 'dark' || asked === 'auto' ? asked : 'light';
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme === 'auto' ? 'light dark' : theme);
  // What the page says without the calculator. A successful mount replaces it; if the
  // mount throws, it goes back, with a line saying the calculator did not load.
  const fallback = [...host.childNodes];
  try {
    // MOCKUP (#71): the page starts with the guided questions; ?guided=0 opens the form as before.
    const guided = new URLSearchParams(location.search).get('guided') !== '0';
    mount(host, { headingLevel: 1, theme, guided });
  } catch {
    host.replaceChildren(...fallback);
    const failed = host.querySelector<HTMLElement>('[data-uhp-failed]');
    if (failed) {
      failed.textContent = copy.standaloneFailed;
      failed.hidden = false;
    }
  }
}
