/**
 * Every string the calculator shows. A translation replaces this module.
 * `employerLabel` and `modelName` pass through the English text that lives
 * with the engine and the proposal data; a translation would map `kind` and
 * `id` to its own wording there.
 */
import { version } from '../../package.json';
import { SNAPSHOT } from '../edition';

export const locale = 'en-US';

export const copy = {
  title: 'Oregon Universal Health Plan calculator (unofficial)',
  snapshot: `Version ${version} · Source snapshot · ${SNAPSHOT}`,
  intro: (models: number) =>
    `Estimates calculated from the ${countWord(models)} financing models in the Universal Health Plan Governance Board’s ` +
    `${SNAPSHOT}. Unofficial: not published, reviewed or endorsed by the Board or the State of Oregon.`,
  household: 'Household calculator',
  coverage: 'How you are covered today',
  size: 'People in your household',
  exemptFrom: (amount: string, models: string) => `the first ${amount} of income in ${models}`,
  exemptHint: (parts: string, size: number) => `Not taxed for a household of ${size}: ${parts}.`,
  exemptOurMath:
    'The Board’s report lists these amounts for one to five people. For a larger household this is our math, from the same federal poverty guideline.',
  everyModel: 'every model',
  income: 'Household income per year',
  incomeHint: 'Use the “adjusted gross income” line on your federal tax return, in today’s dollars.',
  incomeMoreSummary: 'Social Security or self-employed?',
  incomeMore:
    'If you get Social Security, subtract only the “taxable amount” shown beside your Social Security benefits ' +
    'on the return. The rest of your benefits was never part of adjusted gross income. If you are ' +
    'self-employed, count profit after expenses, not sales. If the result is below zero, enter 0: the ' +
    'contribution is $0 at any income inside the exemption.',
  slider: 'Adjust household income',
  sliderWages: 'Adjust wages from this employer',
  sliderPayroll: 'Adjust the employer’s total payroll',
  sliderCost: 'Adjust what you pay now',
  wageSource: 'Who pays your wages',
  payroll: 'Its total payroll per year, roughly',
  payrollHint: 'Roughly: employees times typical pay.',
  wages: 'Wages from this employer',
  wagesHint: 'Leave blank if all income is wages.',
  /** In the empty wages box: the amount it stands for. */
  wagesAllIncome: (amount: string) => `${amount}, all of your income`,
  wagesMoreSummary: 'Two earners, or other income?',
  wagesMore:
    'Only wages earn the worker credit, so investment, ' +
    'rental or business income does not. The calculator applies this one employer’s payroll tax rate to all ' +
    'the wages entered. With two earners at different employers, use the larger employer; the real credit ' +
    'will differ if the other employer is smaller or owes no payroll tax. With wages entered, the chart keeps ' +
    'the same share of income as wages at every income.',
  wagesAboveIncomeNote:
    'These wages are more than the income entered. That usually means a year with a loss somewhere else, such ' +
    'as a business loss. The contribution is figured on income and the worker credit on wages. The credit can ' +
    'bring the bill down to $0, but nothing is paid back. The Board’s examples do not include a case like this.',
  /** The name of the "?" button at the end of a field's label. */
  helpFor: (label: string) => `Help with “${label}”`,
  /** The same note in the full calculator: its first sentence shows, the rest opens under it. */
  wagesAboveIncomeLead: 'These wages are more than the income entered.',
  wagesAboveIncomeSummary: 'How is that figured?',
  wagesAboveIncomeRest:
    'That usually means a year with a loss somewhere else, such ' +
    'as a business loss. The contribution is figured on income and the worker credit on wages. The credit can ' +
    'bring the bill down to $0, but nothing is paid back. The Board’s examples do not include a case like this.',
  currentCost: 'What you pay now for care, per year',
  useExample: (amount: string) => `Use the example, ${amount}`,
  costCarried: (amount: string, from: string, to: string) =>
    `Still ${amount}, the amount you entered for “${from}”. Change it if you pay something else with “${to}”.`,
  useZero: (amount: string) => `Set this to ${amount}`,
  amountPrompt: 'Enter a dollar amount in digits, such as 85,000 or 85000.50.',
  positivePrompt: 'Enter a payroll above $0.',
  enterIncome: 'Enter a yearly household income to see results.',
  fieldMessage: (label: string, message: string) => `${label}: ${message}`,
  enterPayroll: 'Enter your employer’s total yearly payroll to see results.',
  enterBusinessPayroll: 'Enter a total yearly payroll to see results.',
  results: 'Estimated yearly household contribution',
  employerAssumptions:
    'If it keeps its plan, the Board has not said what you would owe. If it drops it, a memo published ' +
    'with the report says it is not clear anything would force your pay up. Public employee? Choose ' +
    '“A public employer” under “Who pays your wages.”',
  employerAssumptionsLead: 'Assumes your employer drops its plan and your pay stays the same.',
  rangeLead: (models: number) => `Your household contribution across the ${countWord(models)} models:`,
  range: (low: string, high: string) =>
    `${low} to ${high} a year, in today’s (2026) dollars. None has been chosen, and the Board calls them design scenarios, not final tax schedules.`,
  singleAmount: (amount: string) =>
    `${amount} a year in every model, in today’s (2026) dollars. None has been chosen, and the Board calls them design scenarios, not final tax schedules.`,
  sticky: 'Your range:',
  stickyRange: (low: string, high: string) => (low === high ? low : `${low} to ${high}`),
  stickyYear: 'a year',
  stickyGo: 'See all results',
  model: (id: string | number) => `Model ${id}`,
  models: (ids: string) => `Models ${ids}`,
  modelRun: (first: string, last: string) => `Models ${first} to ${last}`,
  topRate: (rate: string, stepped: boolean) => (stepped ? `up to ${rate}` : rate),
  perYear: '/ year',
  lessThanNow: (amount: string) => `${amount} less than you pay now`,
  moreThanNow: (amount: string) => `${amount} more than you pay now`,
  sameAsNow: 'About what you pay now',
  lessThanExample: (amount: string, example: string) => `${amount} less than the ${example} example`,
  moreThanExample: (amount: string, example: string) => `${amount} more than the ${example} example`,
  sameAsExample: (example: string) => `About the ${example} example`,
  /** Said above the results while they rest on amounts this calculator filled in, not the reader's. */
  exampleLead: 'Uses example amounts, not yours:',
  exampleSize: (size: number) => `a household of ${size} people`,
  exampleIncome: (amount: string) => `income ${amount}`,
  examplePayroll: (amount: string) => `employer payroll ${amount}`,
  exampleCost: (amount: string) => `what you pay now ${amount}`,
  exampleTail: 'Enter your own to see your results.',
  thanNow: 'than you pay now',
  thanExample: (example: string) => `than the ${example} example`,
  lessRange: (least: string, most: string, than: string) => `${least} to ${most} less ${than}`,
  moreRange: (least: string, most: string, than: string) => `${least} to ${most} more ${than}`,
  eitherSide: (less: string, more: string, than: string) => `Depends on your employer: from ${less} less to ${more} more ${than}`,
  amountRange: (low: string, high: string) => `${low} to ${high}`,
  rangeEnds: (low: string, lowAt: string, high: string, highAt: string) => `${low} ${lowAt}, up to ${high} ${highAt}`,
  atLargest: 'at the very largest employers',
  atSmallest: 'at a very small one',
  rangeChart: 'Each model’s range at your income',
  rangeChartLabel: 'A bar for each model from its lowest to its highest amount. The rows above give the amounts.',
  rangeChartNow: (label: string, amount: string) => `Dashed line: ${label.toLowerCase()}, ${amount}.`,
  rangeChartScale: (top: string) => `Each bar runs from $0 at the left to ${top} at the right.`,
  rangeDetail: (gross: string, credit: string, least?: string) =>
    `${gross} before a worker credit of ${least ? `${least} to ${credit}` : `up to ${credit}`}.`,
  payrollUnknown: 'I don’t know. Show me the range',
  payrollUnknownNote:
    'A larger payroll means a higher payroll tax rate for the employer and a bigger worker credit for you, so the bill is lower. ' +
    'An employer with a payroll under $500,000 owes no payroll tax, so there is no credit. Models without a worker credit show one amount.',
  chartNeedsPayroll: 'For the chart by income, clear “I don’t know” under the payroll question and enter an amount.',
  startOver: 'Go through the questions again',
  answerQuestions: 'Answer the questions for your household',
  changeAnswers: 'Change your answers',
  hideAnswers: 'Hide your answers',
  answersSummary: (coverage: string, size: number, income: string) =>
    `${coverage} · ${size} ${size === 1 ? 'person' : 'people'} · ${income} a year`,
  exampleSummary: 'The Board’s example household',
  partialSummary: 'Your answers so far, with examples for the rest',
  employerFold: 'Are you an employer? See the payroll tax calculator',
  oweNothing: 'You would owe nothing',
  oweNothingCovered: 'You would owe nothing and be covered',
  payAndBeCovered: 'You would pay this contribution and be covered',
  zeroExempt: 'Your income is within this model’s exemption.',
  zeroCredit: 'The worker credit covers the whole bill, if your employer pays the payroll tax shown below.',
  creditUsed: (credit: string, gross: string) => `${gross} before a ${credit} worker credit.`,
  employerOnWages: (amount: string) =>
    `Employer payroll tax on your wages: about ${amount} in every model. Your employer would pay this, not you.`,
  employerOnWagesBy: (parts: string) =>
    `Employer payroll tax on your wages: about ${parts}. Your employer would pay this, not you.`,
  employerOnWagesIn: (amount: string, models: string) => `${amount} in ${models}`,
  currentCostSource: (amount: string) => `About the ${amount} example`,
  noEmployerNote: 'No employer pays payroll tax on this income, so there is no worker credit.',
  noPayrollTax: 'A payroll of that size owes no payroll tax in any model, so there is no worker credit.',
  lessThan: (amount: string) => `less than ${amount}`,
  rateInEveryModel: (rate: string) => `${rate} of wages in every model`,
  rateUnder: (rate: string, models: string) => `${rate} of wages under ${models}`,
  privateRates: (rates: string) => `On that payroll the tax works out to ${rates}.`,
  publicTopRates: (rates: string) =>
    `Public employers would pay the top payroll rate from the first dollar: ${rates}.`,
  householdContext: (income: string, size: number, employer: string, payroll?: string, wages?: string) =>
    [`Yearly income ${income}, household size ${size}. ${employer}.`, payroll && `Employer payroll ${payroll}.`,
      wages && `Wages ${wages}.`]
      .filter(Boolean).join(' '),
  comparisonSummary: (amount: string) => `Compared with ${amount} in yearly spending today.`,
  comparisonExample: (amount: string) => `Compared with an example of ${amount} in yearly spending today, not yours.`,
  coverageHint: 'Pick the one that covers most of your household. A job can be a family member’s; your own plan ' +
    'includes Marketplace plans.',
  comparisonSkipped: 'The amount to compare with is not a valid dollar amount, so no comparison is shown.',
  chart: 'Household contribution by income',
  chartContext: (size: number, cost?: string, isExample = false) =>
    `${cost === undefined ? `Household of ${size}`
      : isExample ? `Household of ${size}, compared with an example of ${cost} a year today`
        : `Household of ${size}, ${cost} a year today`}. ` +
    'Amounts are in today’s (2026) dollars.',
  chartDescription: (limit: string, models: number) =>
    `Line chart of the yearly household contribution under all ${models} models at incomes up to ${limit}. ` +
    'The table below gives the figures.',
  chartTable: 'Show these figures as a table',
  chartIncome: 'Household income per year',
  chartContribution: 'Contribution per year',
  tableIncome: 'Income',
  selectedIncome: 'You',
  currentLine: 'What you pay now',
  exampleLine: 'Example cost today',
  tipIncome: (income: string) => `${income} income`,
  business: 'Employer payroll tax calculator',
  businessKind: 'Type of employer',
  businessPayroll: 'Total payroll per year',
  businessSpend: 'What you spend on employee health benefits now, per year',
  businessSpendHint:
    'The figures shown are an example. Count the employer’s share only: premiums, or if you are self-funded, ' +
    'claims, stop-loss and administration, less what employees pay in. Enter 0 if you do not offer coverage.',
  businessResults: 'Estimated yearly employer payroll tax',
  businessAssumption: 'The comparison assumes the employer drops its health plan. The tax is owed either way.',
  businessScope:
    'This is the employer payroll tax only. It does not include the add-ons to the corporate income tax and ' +
    'the Corporate Activity Tax, or Model 1’s lodging tax add-on.',
  standaloneFailed: 'The calculator could not load in this browser.',
  businessShare: (rate: string) => `${rate} of payroll.`,
  lessThanSpend: (amount: string) => `${amount} less than you spend now`,
  moreThanSpend: (amount: string) => `${amount} more than you spend now`,
  sameAsSpend: 'About what you spend now',
  businessSummary: (rates: string) => `Estimated yearly payroll tax. ${rates}`,
  modelAmount: (model: string, amount: string) => `${model} ${amount}.`,
  privacy: 'Your entries stay in this browser.',
} as const;

/** The guided questions (#71). */
export const guide = {
  progress: (step: number, of: number) => `Question ${step} of ${of}`,
  startOver: 'Start over',
  skip: 'Skip to the calculator',
  coverage: 'How is your household covered today?',
  coverageMore: {
    employer: 'Your job or a family member’s, at a private or public employer.',
    own: 'A plan you pay for yourself, including a Marketplace plan, with or without a subsidy.',
    medicare: '',
    ohp: 'Oregon’s Medicaid program.',
    none: '',
  } as Record<string, string>,
  coverageHint: 'If more than one applies, pick the one that covers most of your household.',
  size: 'How many people are in your household?',
  income: 'What is your household’s income per year?',
  employer: 'Who pays most of your household’s wages?',
  allWages: 'Is all of your household income wages from this employer?',
  yes: 'Yes',
  no: 'No',
  answerWages: 'Say whether all of your household income is wages from this employer.',
  enterIncome: 'Enter your household’s yearly income.',
  payroll: 'What is that employer’s total payroll per year?',
  payrollWhy: 'That is everything it pays all of its employees in a year. In some models, a bigger payroll lowers your bill.',
  payrollUnknown: 'I don’t know. Show me the range',
  payrollUnknownMore: 'Most people don’t know it. Your results will show each model’s lowest and highest amount.',
  payrollBox: 'Employer’s total payroll per year',
  enterPayroll: 'Enter the payroll, or choose “I don’t know” below.',
  cost: 'What does your household pay for care now, per year?',
  enterCost: 'Enter what you pay now, or choose the example below.',
  enterCostOrNothing: 'Enter what you pay now, or choose “I pay nothing” below.',
  enterWages: 'Enter the wages from this employer.',
  useExample: (amount: string) => `I’m not sure. Use the example for a household like mine, ${amount}`,
  payNothing: 'I pay nothing',
  exampleLabeled: 'The results will say they are compared with an example, not your own cost.',
  chooseOne: 'Choose one to go on.',
  noAnswer: 'No amount yet',
  or: 'or',
  back: 'Back',
  next: 'Next',
  results: 'See your results',
  explore: 'Just looking. Show me the Board’s example household',
  payrollSpread: 'Part of this spread comes from your employer’s payroll, which is not known exactly.',
} as const;

export type CoverageKind = 'employer' | 'own' | 'medicare' | 'ohp' | 'none';

/** Wording for each "how you are covered today" choice. `currentCostHint` words the example amount. */
export const coverageCopy: Record<CoverageKind, {
  label: string;
  note?: string;
}> = {
  employer: {
    label: 'Through a job',
  },
  own: {
    label: 'I buy my own plan',
  },
  medicare: {
    label: 'Medicare',
    note:
      'Social Security does not count toward the contribution. The note under the income box says how to ' +
      'take it out of the figure from your tax return. The comparison ' +
      'follows the Board’s example, which assumes the plan pays your Part B premium and your out-of-pocket ' +
      'costs go away. The Board’s models have the plan pay Part B; the report says the Legislature could ' +
      'leave that out.',
  },
  ohp: {
    label: 'Oregon Health Plan (Medicaid)',
    note:
      'You would keep your coverage. The Board says most people who qualify for the Oregon Health Plan by ' +
      'income would have no health care costs under the plan.',
  },
  none: {
    label: 'No insurance',
    note:
      'You would be covered. The amounts below are the household contribution you would pay toward the plan; in return, care would ' +
      'be covered with no premium and, if the Board keeps its goal, no deductible or copay. If an employer pays ' +
      'you wages, choose it under “Who pays your wages”; in the models with a worker credit, that lowers your bill.',
  },
};

const MEMO = 'a memo published with the Board’s report';

/** The households the memo's examples describe. */
const MEMO_HOUSEHOLD: Record<number, string> = {
  1: 'one person',
  2: 'two adults',
  4: 'two adults and two children',
};

/** Said of a household of five or more, whose example is this project's sum (issue 77). */
const LARGER = 'The memo has no larger household; the sum is this project’s.';

/**
 * The words under "what you pay now": what to count, and where the example amount comes
 * from. The amount follows the household, so the wording says whether it is the Board's
 * figure, the memo's, or this project's arithmetic on the memo's (see SOURCES.md).
 */
export function currentCostHint(
  kind: CoverageKind,
  sample: { basis: string; band?: 'zero' | 'rising' | 'subsidized' | 'unsubsidized' },
  household: { amount: string; size: number; publicEmployer: boolean },
): { lead: string; source?: string } {
  const full = currentCostText(kind, sample, household);
  if (kind === 'medicare') {
    const cut = full.indexOf(MEDIGAP);
    // What the example assumes changes what the reader should enter, so it stays in view.
    const assumes = household.size > 1
      ? ' The example assumes two people on Medicare; change it if that is not your household.' : '';
    return { lead: `Part B premiums plus out-of-pocket costs. ${MEDIGAP}${assumes}`, source: full.slice(0, cut).trim() };
  }
  const lead = kind === 'employer' ? JOB_LEAD : kind === 'own' ? OWN_LEAD : undefined;
  return lead ? { lead: lead.trim(), source: full.slice(lead.length) } : { lead: full };
}

const MEDIGAP = 'Leave out Medigap and Part D premiums: the plan would not pay Part D premiums as proposed, ' +
  'and the report does not address Medigap.';
const JOB_LEAD = 'Count your share of premiums, deductibles, copays, prescriptions and other out-of-pocket costs. Leave out what your employer pays. ';
const OWN_LEAD = 'Count your premiums after any subsidy, deductibles, copays, prescriptions and other out-of-pocket costs. ';

function currentCostText(
  kind: CoverageKind,
  sample: { basis: string; band?: 'zero' | 'rising' | 'subsidized' | 'unsubsidized' },
  household: { amount: string; size: number; publicEmployer: boolean },
): string {
  const { amount, size, publicEmployer } = household;
  if (kind === 'ohp') return 'Most Oregon Health Plan members pay nothing today, so the example here is $0.';
  if (kind === 'none') {
    return 'What you spend on care in a typical year, or $0. It is drawn as a line on the chart; with no coverage today, the cards do not compare with it.';
  }
  if (kind === 'medicare') {
    const example = sample.basis === 'memo'
      ? `The example for one person is ${amount}, from ${MEMO}: Part B premiums plus out-of-pocket costs.`
      : sample.basis === 'report'
        ? `The Board’s example for a couple is ${amount}: Part B premiums plus out-of-pocket costs. It assumes both are on Medicare.`
        : `The example is ${amount}, the Board’s figure for a couple who are both on Medicare: Part B premiums plus ` +
          'out-of-pocket costs. Change it if a different number of people in your household are on Medicare.';
    return `${example} ${MEDIGAP}`;
  }
  if (kind === 'employer') {
    const employer = publicEmployer ? 'a public employer' : 'a private employer';
    const lead = JOB_LEAD;
    switch (sample.basis) {
      case 'report':
        return `${lead}The Board’s example for ${size === 2 ? 'a couple' : 'one person'} with ${employer} is ${amount}.`;
      case 'memo-adjusted':
        return `${lead}The example for ${MEMO_HOUSEHOLD[size]} with ${employer} is ${amount}: the premium share in ` +
          `${MEMO}, plus $500 a person out of pocket. The sum is this project’s.`;
      case 'midpoint':
        return publicEmployer
          ? `${lead}The example for three people with ${employer} is ${amount}, halfway between this project’s sums ` +
            `for two and for four: the premium share in ${MEMO}, plus $500 a person out of pocket.`
          : `${lead}The example for three people with ${employer} is ${amount}, halfway between the amounts for ` +
            `two and for four in ${MEMO}. The midpoint is this project’s estimate.`;
      case 'larger':
        return `${lead}The example for ${countWord(size)} people with ${employer} is ${amount}: the premium share ` +
          `for ${MEMO_HOUSEHOLD[4]} in ${MEMO}, plus ${publicEmployer ? '$500' : '$900'} a person out of pocket. ` +
          `${LARGER}`;
      default:
        return `${lead}The example for ${MEMO_HOUSEHOLD[size]} with ${employer} is ${amount}: the premium share ` +
          `and out-of-pocket costs in ${MEMO}.`;
    }
  }
  // A household that buys its own plan: the example follows income.
  const lead = OWN_LEAD;
  const who = sample.basis === 'midpoint' ? 'three people'
    : sample.basis === 'larger' ? `${countWord(size)} people`
    : size === 1 ? 'a 45-year-old' : MEMO_HOUSEHOLD[size];
  const ohp = ' Its author says those are households that qualify for the Oregon Health Plan.';
  if (sample.band === 'zero') {
    return sample.basis === 'midpoint'
      ? `${lead}The example for ${who} at your income is $0: in ${MEMO}, two adults and a family of four both have ` +
        `a $0 premium at the same share of the poverty level.${ohp} The memo has no household of three; the comparison ` +
        'is this project’s.'
      : sample.basis === 'larger'
        ? `${lead}The example for ${who} at your income is $0: at low incomes ${MEMO} shows ${MEMO_HOUSEHOLD[4]} ` +
          `with a $0 premium.${ohp} The memo has no larger household; using its $0 for yours is this project’s choice.`
        : `${lead}The example for ${who} at your income is $0: at low incomes ${MEMO} shows such a household with a ` +
          `$0 premium.${ohp}`;
  }
  if (sample.band === 'rising') {
    return sample.basis === 'midpoint'
      ? `${lead}The example for ${who} at your income is ${amount}. It is this project’s estimate, halfway between ` +
        `the amounts for two adults and for a family of four at the same share of the poverty level in ${MEMO}, ` +
        'which has no household of three. At that share, at least one of them is between the last income the memo ' +
        'shows at $0 and the first it shows with a premium.'
      : sample.basis === 'larger'
        ? `${lead}The example for ${who} at your income is ${amount}: a point on a straight line from $0, at the ` +
          `last income where ${MEMO} shows ${MEMO_HOUSEHOLD[4]} with a $0 premium, to the next income it prints, ` +
          `where the example is their premium plus $900 a person out of pocket. ${LARGER}`
        : `${lead}The example for ${who} at your income is ${amount}: a point on a straight line between the last ` +
          `income ${MEMO} shows at $0 and the first it shows with a premium.`;
  }
  if (sample.basis === 'larger') {
    // The subsidy, or none, is the one the memo shows for four people at this income (issue 77).
    const subsidy = sample.band === 'unsubsidized' ? 'with no subsidy' : 'after subsidies';
    const line = sample.band === 'unsubsidized' ? '' : ' Between the incomes it prints, the example follows a straight line.';
    return `${lead}The example for ${who} at your income is ${amount}: the silver-plan premium ${MEMO} shows for ` +
      `${MEMO_HOUSEHOLD[4]} at this income, ${subsidy}, plus $900 a person out of pocket.${line} ${LARGER} ` +
      'Before subsidies, older buyers pay more.';
  }
  const what = sample.band === 'unsubsidized'
      ? `The example for ${who} at your income is ${amount}: a silver plan with no subsidy, plus $900 a person out of pocket.`
      : `The example for ${who} at your income is ${amount}: a silver plan after subsidies, plus $900 a person out of pocket.`;
  const source = sample.basis === 'midpoint'
    ? ' It is this project’s estimate, halfway between the amounts for two adults and for a family of four at the ' +
      `same share of the poverty level in ${MEMO}, which has no household of three.`
    : sample.band === 'unsubsidized'
        ? ` The figures are from ${MEMO}.`
        : ` The figures are from ${MEMO}; between the incomes it prints, the example follows a straight line.`;
  return `${lead}${what}${source} Before subsidies, older buyers pay more.`;
}

const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** A small count in words, as in "the five models"; larger counts stay digits. */
export function countWord(n: number): string {
  return COUNT_WORDS[n] ?? String(n);
}

/** The label for a "who pays your wages" option. */
export function employerLabel(_kind: string, english: string): string {
  return english;
}

/** The descriptive name of a financing model. */
export function modelName(_id: string | number, english: string): string {
  return english;
}

export const dollars = new Intl.NumberFormat(locale, {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** An amount written back into a field: digits with group separators, cents only if typed. */
export const fieldAmount = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });

export const compactDollars = new Intl.NumberFormat(locale, {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export const percent = new Intl.NumberFormat(locale, {
  style: 'percent',
  maximumFractionDigits: 2,
});

/** The smallest share the percent format can show. */
const SMALLEST_SHARE = 0.0001;

/** A share of wages or payroll. A share too small to show is never printed as 0%. */
export function share(value: number): string {
  return value > 0 && value < SMALLEST_SHARE / 2
    ? copy.lessThan(percent.format(SMALLEST_SHARE))
    : percent.format(value);
}

export const list = new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' });

/** "Model 1", "Models 4 and 5", "Models 2 to 5": a run of three or more is written as a range. */
export function modelsLabel(ids: readonly (string | number)[]): string {
  if (ids.length === 1) return copy.model(ids[0]);
  const numbers = ids.map(Number);
  const run = ids.length >= 3 && numbers.every((n, i) => Number.isInteger(n) && (i === 0 || n === numbers[i - 1] + 1));
  return run
    ? copy.modelRun(String(ids[0]), String(ids[ids.length - 1]))
    : copy.models(list.format(ids.map(String)));
}
