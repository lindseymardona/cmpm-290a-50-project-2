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
  workCosts: 0,
  setAside: 985,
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

/** Words in a payment note that suggest it was paid work. */
export const WORK_HINT = /session|gig|lesson|set|harmon|track|mix|perform|wedding|invoice/i;
/** Words that suggest a personal payment: paying her back, a gift, splitting a bill. */
export const PERSONAL_HINT = /dinner|lunch|brunch|drinks|rent|bill|gift|birthday|bday|back|split|groceries|gas|pizza|food|thanks for|tickets?|uber|lyft/i;

/** The app's guess from the note. Work words win; no clue means no guess (it stays counted as work, to be safe). */
/** The word in the note that the guess came from, so she can judge how solid it is. */
export function guessWord(note?: string): string | null {
  if (!note) return null;
  const m = note.match(WORK_HINT) ?? note.match(PERSONAL_HINT);
  return m ? m[0].toLowerCase() : null;
}

export function guessKind(note?: string): 'work' | 'personal' | null {
  if (!note) return null;
  if (WORK_HINT.test(note)) return 'work';
  if (PERSONAL_HINT.test(note)) return 'personal';
  return null;
}

/** Guess an expense category from what she typed ("mic cable" → gear). First match wins. */
const EXPENSE_HINTS: Array<[string, RegExp]> = [
  ['repairs', /repair|setup|fix|restring/i],
  ['gear', /mic|cable|string|pick|pedal|amp|guitar|bass|keyboard|piano|headphone|stand|capo|drum|interface|speaker|instrument|gear/i],
  ['software', /splice|plugin|plug-in|vst|daw|logic|ableton|pro tools|software|subscription|adobe|canva|dropbox/i],
  ['car', /gas|parking|toll|mileage|car wash|oil change/i],
  ['travel', /flight|hotel|airbnb|train|bus|airfare/i],
  ['meals', /lunch|dinner|breakfast|meal|coffee|food|snack/i],
  ['marketing', /\bads?\b|promo|flyer|poster|instagram|tiktok|website|domain|business card|merch design/i],
  ['fees', /\bfee|commission|booking|agent|platform/i],
  ['contractors', /drummer|bassist|pianist|session player|backup singer|\bsub\b|paid .* to play/i],
  ['lessons', /lesson|class|course|workshop|coaching|masterclass/i],
  ['phone', /phone|internet|wifi|wi-fi|data plan/i],
];
export function guessExpense(note: string): string | null {
  const hit = EXPENSE_HINTS.find(([, re]) => re.test(note));
  return hit ? hit[0] : null;
}

export const earned = (p: Payment) => round(p.amount - p.fee);
export const gigCostTotal = (p: Payment) => sum(p.gigCosts.map((c) => c.amount));

/** Confirmed self-employed work, so money gets set aside. Unchecked payments don't count until she checks them. */
export const countsAsWork = (p: Payment, sources: Source[]) =>
  p.status === 'work' &&
  sources.find((s) => s.id === p.sourceId)?.taxType === 'self-employed';

/** What this payment would add to the set-aside if it's work, whatever its status now. */
export function setAsideIfWork(p: Payment): number {
  return Math.max(0, round((earned(p) - gigCostTotal(p)) * SET_ASIDE_RATE));
}

/** Waiting on her check: what the unchecked payments would add if the app's guesses are right (no guess counts as work). */
export function pendingSetAside(payments: Payment[]): { count: number; amount: number } {
  const open = payments.filter((p) => p.status === 'unsorted');
  return { count: open.length, amount: sum(open.filter((p) => guessKind(p.note) !== 'personal').map(setAsideIfWork)) };
}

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

/** How much of her gig money to set aside for taxes so far this year. Expenses lower it by about the set-aside rate. */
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

const ORG_WORDS = /\b(church|studio|studios|club|cafe|café|bar|grill|llc|inc|co|company|records|band|school|academy|venue|hall|center|centre|theater|theatre|productions|events|hotel|restaurant|lounge|ministries|chapel|music)\b/i;

/** What to call a payer in a sentence: "Jordan" for Jordan Lee, but the whole name for "St. Francis Episcopal Church" or "Northside Studio". */
export function shortName(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0];
  if (ORG_WORDS.test(name) || words[0].endsWith('.') || words.length > 3) return name.trim();
  return words[0];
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
