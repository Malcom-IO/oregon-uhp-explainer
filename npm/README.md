# oregon-uhp-explainer

Code from the [Oregon Universal Health Plan explainer](https://malcom-io.github.io/oregon-uhp-explainer/),
starting with its household and employer calculator: what a household or an employer
would pay under each of the five financing models in the Universal Health Plan
Governance Board's December 2026 final report, beside what they pay today.

**Unofficial.** Not published, reviewed or endorsed by the Board or the State of Oregon.
Each version names the Board documents its numbers come from; see the
[changelog](https://github.com/Malcom-IO/oregon-uhp-explainer/blob/main/CHANGELOG.md).
Every input and the Board's own worked examples are on
[Check the numbers](https://github.com/Malcom-IO/oregon-uhp-explainer/blob/main/docs/numbers.md).

## Use

```sh
npm install oregon-uhp-explainer
```

The package's main import is the calculator. The explainer page itself is under
`oregon-uhp-explainer/explainer`, and its example households, as data, under
`oregon-uhp-explainer/households`.

```js
import { mount } from 'oregon-uhp-explainer';
import 'oregon-uhp-explainer/oregon-uhp.css';

const remove = mount(document.getElementById('uhp-calculator'), { theme: 'light', headingLevel: 2 });
```

`mount(host, options)` fills the host element and returns a function that removes the
calculator. It has no dependencies, sends nothing over the network and stores nothing.
Options, colors and themes are in the
[embedding guide](https://github.com/Malcom-IO/oregon-uhp-explainer/blob/main/docs/reuse.md).
Types are included.

## The whole explainer page

```js
import { explainerHtml, enhanceExplainer } from 'oregon-uhp-explainer/explainer';
import 'oregon-uhp-explainer/explainer.css';
import 'oregon-uhp-explainer/oregon-uhp.css';

const html = explainerHtml({ bar: false, anchorBase: '/health-plan' }); // while building the page
const explainer = enhanceExplainer(document.querySelector('.uhp-page'), { theme: 'light' }); // in the browser
```

`explainerHtml()` returns the page's text, tables and charts as one
`<div class="uhp-page">` element, with every figure filled in, so it reads complete
without scripts. `enhanceExplainer()` adds the calculators and returns `setTheme` and
`destroy`. The page's text is under CC BY 4.0 (`LICENSE-CONTENT.md`). See the
[embedding guide](https://github.com/Malcom-IO/oregon-uhp-explainer/blob/main/docs/reuse.md#the-whole-explainer-page-in-your-own-site).

## The example households, as data

```js
import { exampleHouseholds } from 'oregon-uhp-explainer/households';
```

The twelve households in the explainer's table: each one's size, income, wages, employer,
what it pays today with the table or figure that amount comes from, and its contribution
under the five models. No page or calculator code comes with it. The households are this
project's choice; the guide says what to state beside them. See the
[embedding guide](https://github.com/Malcom-IO/oregon-uhp-explainer/blob/main/docs/reuse.md#the-example-households-as-data).

## License and credit

Code: MIT. The explainer page's text: CC BY 4.0. Keep the license notice at the top of `oregon-uhp.js`; if your bundler moves
license comments into a separate file (Angular's `3rdpartylicenses.txt`, for example),
publish that file with your site. If you publish results,
please cite the project and its source snapshot:

> Oregon Universal Health Plan explainer and calculator (unofficial), December 2026
> final report snapshot. https://github.com/Malcom-IO/oregon-uhp-explainer

Report a wrong number or an unfair description in the
[issues](https://github.com/Malcom-IO/oregon-uhp-explainer/issues).
