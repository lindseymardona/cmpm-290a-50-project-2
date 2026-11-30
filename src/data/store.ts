/** One store for the whole prototype. Saved in the browser so a test session survives a reload. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CLIENTS, EXPENSES, JORDAN_PAYMENT, PAYMENTS, SOURCES, TODAY, transferEvent } from './demo';
import type { Client, CoverPlan, Expense, ExpenseCategory, GigCost, IncomingEvent, Payment, Source, Status } from './types';
import { earned, newId, round, setAsideFor, sum } from '../lib/money';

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
  /** She opened a new payment, so it loses its New tag (it stays in Needs a look until sorted). */
  markSeen: (paymentId: string) => void;
  /** "Not sure": filed as work, flagged for the year-end check. */
  markUnsure: (paymentId: string) => void;
  /** Taxes were already taken out (rare for gigs): nothing to set aside. */
  markWithheld: (paymentId: string) => void;
  addGigCost: (paymentId: string, cost: Omit<GigCost, 'id'>) => void;
  removeGigCost: (paymentId: string, costId: string) => void;
  /** Sort a payment from Needs a look. Returns how much moved out of the set-aside. */
  resolvePayment: (paymentId: string, kind: 'work' | 'personal', rememberClient: boolean) => number;
  /** Returns the new payment's id. Known payers are split right away; new ones land in Needs a look. */
  addIncome: (name: string, platform: Payment['platform'], amount: number, note?: string) => { id: string; known: boolean };
  addExpense: (amount: number, category: ExpenseCategory, note?: string) => void;
  setCoverPlan: (plan: CoverPlan) => void;
  simulateJordan: () => void;
  /** Jordan pays again: auto-sorted if she said Yes for Jordan, otherwise it lands in Needs a look. */
  simulateRepeat: () => void;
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

      markSeen: (paymentId) => set({ payments: get().payments.map((x) => (x.id === paymentId ? { ...x, isNew: false } : x)) }),

      markUnsure: (paymentId) =>
        set({ payments: get().payments.map((x) => (x.id === paymentId ? { ...x, status: 'work', sourceId: 'music', unsure: true, isNew: false } : x)) }),

      markWithheld: (paymentId) =>
        set({ payments: get().payments.map((x) => (x.id === paymentId ? { ...x, status: 'paycheck', unsure: false, isNew: false } : x)) }),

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
        const updated: Payment = { ...p, status: kind, sourceId: kind === 'personal' ? 'personal' : 'music', isNew: false, unsure: false, auto: false };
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
          set({ payments: [{ ...base, name: known.name, clientId: known.id, sourceId: known.sourceId, status, auto: true }, ...get().payments] });
          return { id: base.id, known: true };
        }
        set({ payments: [{ ...base, name: name.trim(), sourceId: 'music', status: 'unsorted', isNew: true }, ...get().payments] });
        return { id: base.id, known: false };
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

      simulateRepeat: () => {
        const { clients, sources, payments } = get();
        const c = clients.find((x) => x.name === JORDAN_PAYMENT.name);
        const base = { ...JORDAN_PAYMENT, id: newId('p'), date: TODAY, note: 'thanks for session #2!', gigCosts: [], isNew: true };
        if (c) {
          const t = sources.find((x) => x.id === c.sourceId)?.taxType;
          const status: Status = t === 'personal' ? 'personal' : t === 'paycheck' ? 'paycheck' : 'work';
          set({ payments: [{ ...base, clientId: c.id, sourceId: c.sourceId, status, auto: true }, ...payments] });
        } else set({ payments: [{ ...base, status: 'unsorted' }, ...payments] });
      },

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
    { name: 'earmark-demo-v10', partialize: (s) => ({ ...s, toast: null }) },
  ),
);
