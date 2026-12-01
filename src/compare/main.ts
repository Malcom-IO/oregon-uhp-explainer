/**
 * What the comparison page adds when scripts run. The build has already written the
 * figures for the Board's example household into the page (render.ts, through `uhp:`
 * markers), with every model's who-pays chart; this shows the household form, redraws the
 * figures for the reader's household, and shows one model's chart at a time. The page's shell (theme, top bar, printing) comes from src/site/main.ts.
 */
import './compare.css';
import { MODELS } from '../model/uhp-model';
import type { EmployerKind } from '../model/uhp-model';
import { announcer, parseAmount, status } from '../widget/dom';
import { usd } from '../site/format';
import { START_MODEL, groupOf2026, owed, whoPaysAll } from './render';

export function start(doc: Document): void {
  const q = <T extends Element>(sel: string) => doc.querySelector<T>(sel);
  const form = q<HTMLFormElement>('[data-cmp-form]'), models = q<HTMLElement>('[data-cmp-models]');
  const picker = q<HTMLElement>('[data-cmp-picker]'), whoBox = q<HTMLElement>('[data-cmp-who]');
  const error = q<HTMLElement>('[data-cmp-error]'), heading = q<HTMLElement>('#who-pays-title');
  const wagesError = q<HTMLElement>('[data-cmp-wages-error]');
  if (!form || !models || !picker || !whoBox || !error || !wagesError || !heading) return;
  const field = form.elements.namedItem('income') as HTMLInputElement;
  const wagesField = form.elements.namedItem('wages') as HTMLInputElement;
  const sizeField = form.elements.namedItem('size') as HTMLSelectElement;
  const employerField = form.elements.namedItem('employer') as HTMLSelectElement;

  // The form and the model buttons only work with scripts, so they start hidden.
  form.hidden = false;
  picker.hidden = false;
  q('[data-cmp-static]')?.setAttribute('hidden', '');
  const live = status(doc);
  live.className = 'xp-vh'; // the site's visually hidden class; the widget's only applies inside the calculator
  form.after(live);
  const say = announcer(live);

  // A link to one model's chart ("#who-pays-model-4", as the page without scripts offers) opens on that model.
  const linked = (): number | undefined => {
    const id = /^#who-pays-model-(\d+)$/.exec(doc.defaultView?.location.hash ?? '')?.[1];
    return id !== undefined && MODELS.some((m) => Number(m.id) === Number(id)) ? Number(id) : undefined;
  };
  let shown = linked() ?? START_MODEL;
  doc.defaultView?.addEventListener('hashchange', () => {
    const model = linked();
    if (model === undefined) return;
    shown = model;
    update();
    heading.scrollIntoView();
  });
  const buttons = MODELS.map((m) => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = `Model ${m.id}`;
    b.addEventListener('click', () => { shown = Number(m.id); update(); });
    picker.append(b);
    return b;
  });

  // "Who pays, by income" under a model: show that model, then move to the chart's heading.
  models.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLElement>('[data-cmp-show]');
    if (!link) return;
    e.preventDefault();
    shown = Number(link.dataset['cmpShow']);
    update();
    const smooth = !doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    heading.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    heading.focus({ preventScroll: true });
  });

  /** Shows or hides a field's message. It is described only while it shows; a hidden one would still be read. */
  function mark(input: HTMLInputElement, message: HTMLElement, ok: boolean): void {
    message.hidden = ok;
    input.setAttribute('aria-invalid', String(!ok));
    if (ok) input.removeAttribute('aria-describedby'); else input.setAttribute('aria-describedby', message.id);
  }

  let first = true;
  function update(): void {
    const typed = parseAmount(field.value);
    const incomeOk = typed !== undefined && Number.isFinite(typed);
    mark(field, error!, incomeOk);

    // Wages are optional: blank counts all income as wages, as in the calculator. They may be
    // more than the income (a year with a loss). With no employer there are no wages to enter.
    const employer = employerField.value as EmployerKind;
    const noWages = employer === 'none';
    wagesField.disabled = noWages;
    wagesField.closest('label')?.toggleAttribute('hidden', noWages);
    const typedWages = noWages ? undefined : parseAmount(wagesField.value);
    const wagesOk = typedWages === undefined || Number.isFinite(typedWages);
    mark(wagesField, wagesError!, wagesOk);

    const ok = incomeOk && wagesOk;
    const yours = ok ? owed(typed, Number(sizeField.value), employer, typedWages) : null;
    MODELS.forEach((m, i) => {
      const out = doc.querySelector(`[data-cmp-you="${m.id}"]`);
      if (out) out.textContent = yours ? usd(yours[i]) : '—';
    });
    // Announced once typing pauses; the state at load is only remembered. An entry that cannot
    // be read replaces any results still waiting to be announced: the figures are dashes now,
    // so results for the earlier entry must not be read out after it.
    const problem = (incomeOk ? wagesError! : error!).textContent!.trim().replace(/\s+/g, ' ');
    say.say(yours
      ? `A year for you: ${MODELS.map((m, i) => `Model ${m.id}, ${usd(yours[i])}`).join('; ')}.`
      : `No figures to show. ${problem}`, first);
    first = false;

    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === shown)));
    // All five stay in the page; only the chosen model's chart and table show.
    whoBox!.innerHTML = whoPaysAll(incomeOk ? groupOf2026(typed) : -1, shown);
  }
  form.addEventListener('input', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  update();
}

if (typeof document !== 'undefined') start(document);
