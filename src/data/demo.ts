/** Sample data for Maya, a bartender and session musician. All numbers are made up for the prototype. */
import type { Client, Expense, IncomingEvent, Payment, Source } from './types';

export const SOURCES: Source[] = [
  { id: 'bar', name: 'Bar job', taxType: 'paycheck', rhythm: 'every 2 weeks · taxes taken out' },
  { id: 'music', name: 'Music gigs', taxType: 'self-employed', rhythm: '25% set aside' },
  { id: 'personal', name: 'Personal', taxType: 'personal', rhythm: 'not income' },
];

const musicClients: Array<[string, Client['platform']]> = [
  ['Riverside Jazz Club', 'cash'],
  ['Dani R.', 'paypal'],
  ['Sam K.', 'venmo'],
  ['Northside Studio', 'invoice'],
  ['Maple Street Café', 'cash'],
  ['Lena O.', 'paypal'],
  ['Chris T.', 'venmo'],
  ['The Blue Door', 'cash'],
  ['Ana M.', 'paypal'],
  ['Kevin W.', 'paypal'],
  ['Second Street Church', 'invoice'],
  ['Hana Y.', 'venmo'],
  ['Marcus B.', 'paypal'],
  ['Golden Hour Weddings', 'invoice'],
];

export const CLIENTS: Client[] = [
  { id: 'c_bar', name: 'Bar paycheck', platform: 'direct-deposit', sourceId: 'bar', frequency: 'regular' },
  ...musicClients.map(([name, platform], i) => ({ id: `c_m${i}`, name, platform, sourceId: 'music', frequency: 'sometimes' as const })),
  { id: 'c_mom', name: 'Mom', platform: 'venmo', sourceId: 'personal' },
  { id: 'c_alex', name: 'Alex', platform: 'venmo', sourceId: 'personal' },
  { id: 'c_priya', name: 'Priya', platform: 'paypal', sourceId: 'personal' },
];

/** The $85 PayPal payment from a new client: the start of Flow 1. Lands in Needs a look, counted as work. */
export const JORDAN_PAYMENT: Payment = {
  id: 'p_jordan',
  name: 'Jordan Lee',
  sourceId: 'music',
  platform: 'paypal',
  amount: 85,
  fee: 3.46,
  date: '2026-11-30',
  note: 'thanks for the session today!',
  status: 'unsorted',
  isNew: true,
  gigCosts: [],
};


export const PAYMENTS: Payment[] = [
  JORDAN_PAYMENT,
  { id: 'p1', auto: true, name: 'Bar paycheck', clientId: 'c_bar', sourceId: 'bar', platform: 'direct-deposit', amount: 812.4, fee: 0, date: '2026-11-27', status: 'paycheck', gigCosts: [] },
  { id: 'p2', auto: true, name: 'Riverside Jazz Club', clientId: 'c_m0', sourceId: 'music', platform: 'cash', amount: 150, fee: 0, date: '2026-11-26', note: 'Friday set', status: 'work', gigCosts: [] },
  { id: 'p9', name: 'Marcus T.', sourceId: 'music', platform: 'venmo', amount: 60, fee: 0, date: '2026-11-29', note: 'thanks for saturday!', status: 'unsorted', gigCosts: [] },
  { id: 'p3', name: 'Jess', sourceId: 'music', platform: 'venmo', amount: 40, fee: 0, date: '2026-11-25', note: 'dinner', status: 'unsorted', gigCosts: [] },
  { id: 'p4', auto: true, name: 'Dani R.', clientId: 'c_m1', sourceId: 'music', platform: 'paypal', amount: 97, fee: 3.11, date: '2026-11-21', note: 'thanks for the harmonies!', status: 'work', gigCosts: [] },
  { id: 'p5', auto: true, name: 'Sam K.', clientId: 'c_m2', sourceId: 'music', platform: 'venmo', amount: 80, fee: 0, date: '2026-11-20', note: 'demo session', status: 'work', gigCosts: [] },
  { id: 'p6', name: 'Cash (logged)', sourceId: 'music', platform: 'cash', amount: 120, fee: 0, date: '2026-11-19', note: 'venue', status: 'work', unsure: true, gigCosts: [] },
  { id: 'p7', auto: true, name: 'Bar paycheck', clientId: 'c_bar', sourceId: 'bar', platform: 'direct-deposit', amount: 807.6, fee: 0, date: '2026-11-13', status: 'paycheck', gigCosts: [] },
  { id: 'p8', auto: true, name: 'Northside Studio', clientId: 'c_m3', sourceId: 'music', platform: 'invoice', amount: 120, fee: 0, date: '2026-11-03', note: 'Invoice #14', status: 'work', gigCosts: [{ id: 'g1', label: 'Parking at the studio', category: 'travel', amount: 8 }] },
];

/** Work expenses logged earlier in the year ($140 in all). */
export const EXPENSES: Expense[] = [
  { id: 'x1', amount: 24.99, category: 'gear', date: '2026-10-12', note: 'Mic cable' },
  { id: 'x2', amount: 18.5, category: 'gear', date: '2026-09-03', note: 'Guitar strings' },
  { id: 'x3', amount: 22.55, category: 'car', date: '2026-08-15', note: 'Gas to Riverside gig' },
  { id: 'x4', amount: 39.96, category: 'software', date: '2026-06-30', note: 'Splice, 4 months' },
  { id: 'x5', amount: 15, category: 'marketing', date: '2026-05-02', note: 'Instagram ad for open mic' },
  { id: 'x6', amount: 19, category: 'lessons', date: '2026-03-18', note: 'Vocal lesson' },
];

/** A PayPal-to-bank transfer that bundles payments she already logged. */
export function transferEvent(paymentIds: string[], amount: number): IncomingEvent {
  return {
    id: 'evt_transfer',
    kind: 'transfer',
    name: 'PayPal transfer to your bank',
    platform: 'direct-deposit',
    amount,
    fee: 0,
    date: '2026-11-30',
    matchedPaymentIds: paymentIds,
  };
}

export const TODAY = '2026-11-30';
