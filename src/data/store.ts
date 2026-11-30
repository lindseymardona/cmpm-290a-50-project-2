/** One store for the whole prototype. Saved in the browser so a test session survives a reload. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CLIENTS, EXPENSES, JORDAN_PAYMENT, PAYMENTS, SOURCES, TODAY, transferEvent } from './demo';
import type { Client, CoverPlan, Expense, ExpenseCategory, GigCost, IncomingEvent, Payment, Source, Status } from './types';
import { earned, newId, round, setAsideFor, sum } from '../lib/money';

export interface IntakeAnswers {
  kind: 'work' | 'personal' | 'not-sure';
  withheld: boolean;
  frequency?: Client['frequency'];
}

interface State {
  sources: Source[];
  clients: Client[];
  payments: Payment[];
  expenses: Expense[];
  /** Bank transfers waiting for a "did we already count this?" check. */
  events: IncomingEvent[];
  coverPlan: CoverPlan | null;
  toast: string | null;

  showToast: (msg: string) => void;
  clearToast: () => void;
  /** Answer the intake questions. "Not sure" files it as work, flagged for the year-end check. */
  completeIntake: (paymentId: string, answers: IntakeAnswers) => void;
  /** She closed intake early: it stays in Needs a look, counted as work. */
  skipIntake: (paymentId: string) => void;
  addGigCost: (paymentId: string, cost: Omit<GigCost, 'id'>) => void;
  removeGigCost: (paymentId: string, costId: string) => void;
  /** Sort a payment from Needs a look. Returns how much moved out of the set-aside. */
  resolvePayment: (paymentId: string, kind: 'work' | 'personal', rememberClient: boolean) => number;
  /** Returns `payment:<id>` for a known payer (split right away) or `intake:<id>` for a new one. */
  addIncome: (name: string, platform: Payment['platform'], amount: number, note?: string) => string;
  addExpense: (amount: number, category: ExpenseCategory, note?: string) => void;
  setCoverPlan: (plan: CoverPlan) => void;
  simulateJordan: () => void;
  simulateTransfer: () => void;
  resolveTransfer: (eventId: string, alreadyCounted: boolean) => void;
  resetDemo: () => void;
}

const initial = () => ({
  sources: SOURCES,
  clients: CLIENTS,
  payments: PAYMENTS,
  expenses: EXPENSES,
  events: [] as IncomingEvent[],
  coverPlan: null as CoverPlan | null,
  toast: null as string | null,
});

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initial(),

      showToast: (msg) => set({ toast: msg }),
      clearToast: () => set({ toast: null }),

      completeIntake: (paymentId, answers) => {
        const p = get().payments.find((x) => x.id === paymentId);
        if (!p) return;
        if (answers.kind === 'not-sure') {
          set({ payments: get().payments.map((x) => (x.id === paymentId ? { ...x, status: 'work', sourceId: 'music', unsure: true, isNew: false } : x)) });
          return;
        }
        const status: Status = answers.kind === 'personal' ? 'personal' : answers.withheld ? 'paycheck' : 'work';
        const sourceId = answers.kind === 'personal' ? 'personal' : answers.withheld ? 'bar' : 'music';
        const client: Client = { id: newId('c'), name: p.name, platform: p.platform, sourceId, frequency: answers.frequency };
        set({
          clients: [...get().clients, client],
          payments: get().payments.map((x) => (x.id === paymentId ? { ...x, status, sourceId, clientId: client.id, isNew: false } : x)),
        });
      },

      skipIntake: (paymentId) => set({ payments: get().payments.map((x) => (x.id === paymentId ? { ...x, isNew: false } : x)) }),

      addGigCost: (paymentId, cost) =>
        set({
          payments: get().payments.map((p) => (p.id === paymentId ? { ...p, gigCosts: [...p.gigCosts, { ...cost, id: newId('g') }] } : p)),
        }),

      removeGigCost: (paymentId, costId) =>
        set({
          payments: get().payments.map((p) => (p.id === paymentId ? { ...p, gigCosts: p.gigCosts.filter((c) => c.id !== costId) } : p)),
        }),

      resolvePayment: (paymentId, kind, rememberClient) => {
        const { payments, sources, clients } = get();
        const p = payments.find((x) => x.id === paymentId);
        if (!p) return 0;
        const before = setAsideFor(p, sources);
        const updated: Payment = { ...p, status: kind, sourceId: kind === 'personal' ? 'personal' : 'music', isNew: false, unsure: false };
        const after = setAsideFor(updated, sources);
        let nextClients = clients;
        if (rememberClient && !p.clientId) {
          const client: Client = { id: newId('c'), name: p.name, platform: p.platform, sourceId: updated.sourceId };
          updated.clientId = client.id;
          nextClients = [...clients, client];
        }
        set({ payments: payments.map((x) => (x.id === paymentId ? updated : x)), clients: nextClients });
        return round(before - after);
      },

      addIncome: (name, platform, amount, note) => {
        const known = get().clients.find((c) => c.name.toLowerCase() === name.trim().toLowerCase());
        const base = { id: newId('p'), platform, amount, fee: 0, date: TODAY, note, gigCosts: [] };
        if (known) {
          const source = get().sources.find((s) => s.id === known.sourceId)!;
          const status: Status = source.taxType === 'paycheck' ? 'paycheck' : source.taxType === 'personal' ? 'personal' : 'work';
          set({ payments: [{ ...base, name: known.name, clientId: known.id, sourceId: known.sourceId, status }, ...get().payments] });
          return `payment:${base.id}`;
        }
        set({ payments: [{ ...base, name: name.trim(), sourceId: 'music', status: 'unsorted', isNew: true }, ...get().payments] });
        return `intake:${base.id}`;
      },

      addExpense: (amount, category, note) =>
        set({ expenses: [{ id: newId('e'), amount, category, date: TODAY, note }, ...get().expenses] }),

      setCoverPlan: (plan) => set({ coverPlan: plan }),

      /** Replays Flow 1: Jordan's payment arrives fresh, as if from a new client. */
      simulateJordan: () =>
        set({
          payments: [JORDAN_PAYMENT, ...get().payments.filter((p) => p.id !== JORDAN_PAYMENT.id)],
          clients: get().clients.filter((c) => c.name !== JORDAN_PAYMENT.name),
        }),

      simulateTransfer: () => {
        const paypal = get()
          .payments.filter((p) => (p.platform === 'paypal' || p.platform === 'venmo') && p.status === 'work')
          .slice(0, 4);
        const total = sum(paypal.map(earned));
        set({ events: [transferEvent(paypal.map((p) => p.id), total), ...get().events.filter((e) => e.kind !== 'transfer')] });
      },

      resolveTransfer: (eventId, alreadyCounted) => {
        const ev = get().events.find((e) => e.id === eventId);
        if (!ev) return;
        set({ events: get().events.filter((e) => e.id !== eventId) });
        if (!alreadyCounted) get().addIncome('PayPal transfer', 'direct-deposit', ev.amount);
      },

      resetDemo: () => set({ ...initial() }),
    }),
    { name: 'earmark-demo-v3', partialize: (s) => ({ ...s, toast: null }) },
  ),
);
