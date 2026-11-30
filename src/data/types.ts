/** Earmark data model. Every screen reads and writes these through the store. */

/** How the tax system treats a group of income. */
export type TaxType = 'paycheck' | 'self-employed' | 'personal';

export type Platform = 'paypal' | 'venmo' | 'cash' | 'direct-deposit' | 'invoice';

/** A group of income with one rule: Bar job, Music gigs, Personal. */
export interface Source {
  id: string;
  name: string;
  taxType: TaxType;
  /** Short line for the You screen, e.g. "every 2 weeks". */
  rhythm: string;
}

/** Someone who pays her. Joins a source and follows its rule. */
export interface Client {
  id: string;
  name: string;
  platform: Platform;
  sourceId: string;
  frequency?: 'once' | 'sometimes' | 'regular';
}

/** What a payment counts as. */
/** 'unsorted' = in Needs a look. It counts as work until she sorts it, so money is set aside to be safe. */
export type Status = 'work' | 'paycheck' | 'personal' | 'unsorted';

/** A cost tied to one gig, like parking. Lowers the set-aside, not what landed. */
export interface GigCost {
  id: string;
  label: string;
  category: 'travel' | 'other';
  amount: number;
}

export interface Payment {
  id: string;
  name: string;
  clientId?: string;
  sourceId: string;
  platform: Platform;
  /** What arrived, before the app's fee. */
  amount: number;
  /** Fee the platform took (a work cost). */
  fee: number;
  /** ISO date, e.g. "2026-11-28". */
  date: string;
  note?: string;
  status: Status;
  /** Just arrived from a new payer and not opened yet. Opening it starts the intake questions. */
  isNew?: boolean;
  /** Sorted by a rule she set ("Sort future payments from them this way"), so it never needed a look. */
  auto?: boolean;
  /** She answered "Not sure": counted as work, listed in the year-end summary to check before filing. */
  unsure?: boolean;
  gigCosts: GigCost[];
}

/** Each one maps to a Schedule C expense line (see EXPENSE_TAX_LINE). */
export type ExpenseCategory = 'gear' | 'software' | 'car' | 'travel' | 'meals' | 'marketing' | 'fees' | 'contractors' | 'lessons' | 'phone' | 'repairs' | 'other';

export interface Expense {
  id: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  note?: string;
}

/** A bank deposit the app noticed that may bundle payments already logged. */
export interface IncomingEvent {
  id: string;
  kind: 'transfer';
  name: string;
  platform: Platform;
  amount: number;
  fee: number;
  date: string;
  note?: string;
  /** For a transfer: the payments it bundles. */
  matchedPaymentIds?: string[];
}

/** How she covers her gig taxes (Tax setup). */
export type CoverPlan = 'withholding' | 'pay-as-you-go' | 'savings' | 'track';
