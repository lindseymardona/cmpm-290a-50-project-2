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
  date: '2026-11-28',
  note: 'thanks for the session today!',
  status: 'unsorted',
  isNew: true,
  gigCosts: [],
};


export const PAYMENTS: Payment[] = [
  JORDAN_PAYMENT,
  { id: 'p1', name: 'Bar paycheck', clientId: 'c_bar', sourceId: 'bar', platform: 'direct-deposit', amount: 812.4, fee: 0, date: '2026-11-27', status: 'paycheck', gigCosts: [] },
  { id: 'p2', name: 'Riverside Jazz Club', clientId: 'c_m0', sourceId: 'music', platform: 'cash', amount: 150, fee: 0, date: '2026-11-26', note: 'Friday set', status: 'work', gigCosts: [] },
  { id: 'p3', name: 'Jess', sourceId: 'music', platform: 'venmo', amount: 40, fee: 0, date: '2026-11-25', note: 'dinner', status: 'unsorted', gigCosts: [] },
  { id: 'p4', name: 'Dani R.', clientId: 'c_m1', sourceId: 'music', platform: 'paypal', amount: 97, fee: 3.11, date: '2026-11-21', note: 'thanks for the harmonies!', status: 'work', gigCosts: [] },
  { id: 'p5', name: 'Sam K.', clientId: 'c_m2', sourceId: 'music', platform: 'venmo', amount: 80, fee: 0, date: '2026-11-20', note: 'demo session', status: 'work', gigCosts: [] },
  { id: 'p6', name: 'Cash (logged)', sourceId: 'music', platform: 'cash', amount: 120, fee: 0, date: '2026-11-19', note: 'venue', status: 'work', unsure: true, gigCosts: [] },
  { id: 'p7', name: 'Bar paycheck', clientId: 'c_bar', sourceId: 'bar', platform: 'direct-deposit', amount: 807.6, fee: 0, date: '2026-11-13', status: 'paycheck', gigCosts: [] },
  { id: 'p8', name: 'Northside Studio', clientId: 'c_m3', sourceId: 'music', platform: 'invoice', amount: 120, fee: 0, date: '2026-11-03', note: 'Invoice #14', status: 'work', gigCosts: [{ id: 'g1', label: 'Parking at the studio', category: 'travel', amount: 8 }] },
];

export const EXPENSES: Expense[] = [];

/** A PayPal-to-bank transfer that bundles payments she already logged. */
export function transferEvent(paymentIds: string[], amount: number): IncomingEvent {
  return {
    id: 'evt_transfer',
    kind: 'transfer',
    name: 'PayPal transfer to your bank',
    platform: 'direct-deposit',
    amount,
    fee: 0,
    date: '2026-11-29',
    matchedPaymentIds: paymentIds,
  };
}

export const TODAY = '2026-11-29';
