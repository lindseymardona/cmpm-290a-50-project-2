/**
 * Money math. Pure functions only.
 * The set-aside rate is ILLUSTRATIVE for the prototype, not tax advice.
 * Verify every tax number on IRS.gov before presenting real figures.
 */
import type { Expense, Payment, Source } from '../data/types';

/** Share of gig profit set aside for taxes (self-employment tax plus a rough income tax share). */
export const SET_ASIDE_RATE = 0.25;

/** Totals from January to October, before the payments listed in the app. */
export const PRIOR = {
  paycheck: 16200,
  gigIncome: 3842,
  fees: 96,
  workCosts: 140,
  setAside: 950,
};

/** Months of 2026 covered by the data (Jan through Nov). Used to project the full year. */
export const MONTHS_SO_FAR = 11;

export const round = (n: number) => Math.round(n * 100) / 100;
export const sum = (xs: number[]) => round(xs.reduce((a, b) => a + b, 0));

const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const fmt0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const money = (n: number) => fmt.format(n);
export const money0 = (n: number) => fmt0.format(n);
/** "−$3.46" with a real minus sign. */
export const minus = (n: number) => `−${fmt.format(Math.abs(n))}`;

export const earned = (p: Payment) => round(p.amount - p.fee);
export const gigCostTotal = (p: Payment) => sum(p.gigCosts.map((c) => c.amount));

/** Counted as self-employed work, so money gets set aside (unsorted ones count, to be safe). */
export const countsAsWork = (p: Payment, sources: Source[]) =>
  (p.status === 'work' || p.status === 'unsorted') &&
  sources.find((s) => s.id === p.sourceId)?.taxType === 'self-employed';

export function setAsideFor(p: Payment, sources: Source[]): number {
  if (!countsAsWork(p, sources)) return 0;
  return Math.max(0, round((earned(p) - gigCostTotal(p)) * SET_ASIDE_RATE));
}

/** What's hers after taxes from this payment. Gig costs aren't subtracted: she already paid them. */
export function yoursAfterTaxes(p: Payment, sources: Source[]): number {
  if (p.status === 'personal' || p.status === 'paycheck') return p.amount;
  return round(earned(p) - setAsideFor(p, sources));
}

export interface MonthSummary {
  paycheck: number;
  gigsYours: number;
  gigsSetAside: number;
  total: number;
}

export function monthSummary(payments: Payment[], sources: Source[]): MonthSummary {
  const paycheck = sum(payments.filter((p) => p.status === 'paycheck').map((p) => p.amount));
  const gigs = payments.filter((p) => countsAsWork(p, sources));
  const gigsSetAside = sum(gigs.map((p) => setAsideFor(p, sources)));
  const gigsYours = sum(gigs.map((p) => yoursAfterTaxes(p, sources)));
  return { paycheck, gigsYours, gigsSetAside, total: sum([paycheck, gigsYours, gigsSetAside]) };
}

/** How much of her gig money to keep for taxes so far this year. Expenses lower it by about the set-aside rate. */
export function setAsideSoFar(payments: Payment[], sources: Source[], expenses: Expense[]): number {
  const fromGigs = PRIOR.setAside + sum(payments.map((p) => setAsideFor(p, sources)));
  return Math.max(0, round(fromGigs - sum(expenses.map((e) => e.amount)) * SET_ASIDE_RATE));
}

/** Projected total for the year: what's kept so far, plus the rest of the year at her average month. Rounded to $10. */
export function estimateOwed(payments: Payment[], sources: Source[], expenses: Expense[]): number {
  const soFar = setAsideSoFar(payments, sources, expenses);
  return Math.round((soFar * 12) / MONTHS_SO_FAR / 10) * 10;
}

export interface YearSummary {
  paycheck: number;
  gigIncome: number;
  personal: number;
  fees: number;
  workCosts: number;
  profit: number;
  setAside: number;
}

export function yearSummary(payments: Payment[], expenses: Expense[], sources: Source[]): YearSummary {
  const gigs = payments.filter((p) => countsAsWork(p, sources));
  const paycheck = round(PRIOR.paycheck + sum(payments.filter((p) => p.status === 'paycheck').map((p) => p.amount)));
  const gigIncome = round(PRIOR.gigIncome + sum(gigs.map((p) => p.amount)));
  const personal = sum(payments.filter((p) => p.status === 'personal').map((p) => p.amount));
  const fees = round(PRIOR.fees + sum(gigs.map((p) => p.fee)));
  const workCosts = round(PRIOR.workCosts + sum(gigs.map(gigCostTotal)) + sum(expenses.map((e) => e.amount)));
  return {
    paycheck,
    gigIncome,
    personal,
    fees,
    workCosts,
    profit: round(gigIncome - fees - workCosts),
    setAside: setAsideSoFar(payments, sources, expenses),
  };
}

export const PLATFORM_LABEL: Record<string, string> = {
  paypal: 'PayPal',
  venmo: 'Venmo',
  cash: 'Cash',
  'direct-deposit': 'Direct deposit',
  invoice: 'Invoice',
};

export function shortDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function initials(name: string): string {
  return name
    .replace(/[^A-Za-z ]/g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

let counter = 0;
export const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}`;
