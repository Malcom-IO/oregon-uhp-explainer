/**
 * The published types (oregon-uhp-explainer.d.ts, shipped as explainer.d.ts)
 * must describe the real module. These checks run in `npm run typecheck`: a
 * field added, removed or retyped on one side and not the other is a type
 * error here.
 */
import type * as Published from './oregon-uhp-explainer';
import type * as Actual from './explainer';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
const same = <T extends true>(value: T) => value;

same<Equal<Published.WidgetTheme, Actual.WidgetTheme>>(true);
same<Equal<Published.ExplainerHtmlOptions, Actual.ExplainerHtmlOptions>>(true);
same<Equal<Published.EnhanceExplainerOptions, Actual.EnhanceExplainerOptions>>(true);
same<Equal<Published.EnhancedExplainer, Actual.EnhancedExplainer>>(true);
same<Equal<typeof Published.explainerHtml, typeof Actual.explainerHtml>>(true);
same<Equal<typeof Published.enhanceExplainer, typeof Actual.enhanceExplainer>>(true);
same<Equal<typeof Published.version, typeof Actual.version>>(true);
same<Equal<typeof Published.snapshot, typeof Actual.snapshot>>(true);
same<Equal<typeof Published.siteUrl, typeof Actual.siteUrl>>(true);
// Nothing is exported on one side only.
same<Equal<keyof typeof Published, keyof typeof Actual>>(true);

it('keeps the published explainer types in step with the module', () => {
  // The checks above are compile-time; this keeps the file in the test run.
  expect(true).toBe(true);
});
