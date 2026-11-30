import { useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../data/store';
import type { Expense, Payment } from '../data/types';
import { shortDate } from '../lib/money';
import { ExpenseRow, Icon, PaymentRow } from '../components/ui';
import { NeedsBanner, SortCard } from '../components/Needs';

type Filter = 'all' | 'needs' | 'income' | 'not-income' | 'expenses';
type Item = { kind: 'payment'; date: string; p: Payment } | { kind: 'expense'; date: string; e: Expense };

export default function Activity() {
  const { payments, expenses, sources } = useStore();
  const [params, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const fromHome = (location.state as { from?: string } | null)?.from === 'home';
  // Keep the "came from Home" note when switching filters, so Back still works.
  const setParams = (next: Record<string, string>) => setSearchParams(next, { replace: true, state: location.state });
  const filter = (params.get('filter') as Filter) || 'all';
  const [query, setQuery] = useState('');
  const [sourceId, setSourceId] = useState('all');

  const needsCount = payments.filter((p) => p.status === 'unsorted').length;
  const chips: Array<[Filter, string]> = [
    ['all', 'All'],
    ['needs', 'Needs a look'],
    ['income', 'Income'],
    ['not-income', 'Not income'],
    ['expenses', 'Expenses'],
  ];

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const ps: Item[] = payments
      .filter((p) => {
        if (filter === 'expenses') return false;
        if (filter === 'needs' && p.status !== 'unsorted') return false;
        if (filter === 'income' && !(p.status === 'work' || p.status === 'paycheck')) return false;
        if (filter === 'not-income' && p.status !== 'personal') return false;
        if (sourceId !== 'all' && p.sourceId !== sourceId) return false;
        return !q || p.name.toLowerCase().includes(q) || (p.note ?? '').toLowerCase().includes(q);
      })
      .map((p) => ({ kind: 'payment', date: p.date, p }));
    const es: Item[] =
      filter === 'all' || filter === 'expenses'
        ? expenses
            .filter((e) => sourceId === 'all' || sourceId === 'music')
            .filter((e) => !q || (e.note ?? '').toLowerCase().includes(q) || e.category.includes(q))
            .map((e) => ({ kind: 'expense', date: e.date, e }))
        : [];
    return [...ps, ...es].sort((a, b) => b.date.localeCompare(a.date));
  }, [payments, expenses, filter, query, sourceId]);

  const groups = items.reduce<Record<string, Item[]>>((acc, it) => {
    (acc[it.date] ||= []).push(it);
    return acc;
  }, {});

  return (
    <div className="em-screen">
      <div className="em-titlerow">
        {fromHome && (
          <button type="button" className="em-iconbtn" aria-label="Back to Home" onClick={() => navigate(-1)}>
            <Icon name="back" />
          </button>
        )}
        <h1 className="title-lg" style={{ margin: 0 }}>
          Activity
        </h1>
      </div>
      <label className="sp-field em-fill">
        <span className="sp-field__box">
          <Icon name="search" size={18} />
          <input type="search" aria-label="Search activity" placeholder="Search by name or note" value={query} onChange={(e) => setQuery(e.target.value)} />
        </span>
      </label>
      <div className="sp-row" style={{ gap: 8 }} role="group" aria-label="Filter">
        {chips.map(([value, label]) => (
          <button key={value} type="button" className="sp-chip" aria-pressed={filter === value} onClick={() => setParams(value === 'all' ? {} : { filter: value })}>
            {label}
            {value === 'needs' && needsCount > 0 && <span className="em-chipcount">{needsCount}</span>}
          </button>
        ))}
      </div>
      <div className="em-two">
        <label className="sp-field em-fill">
          <span className="sp-field__label">Source</span>
          <span className="sp-field__box">
            <select value={sourceId} onChange={(e) => setSourceId(e.target.value)} className="em-select">
              <option value="all">All sources</option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </span>
        </label>
        <label className="sp-field em-fill">
          <span className="sp-field__label">Month</span>
          <span className="sp-field__box">
            <select className="em-select" defaultValue="nov">
              <option value="nov">November 2026</option>
            </select>
          </span>
        </label>
      </div>

      {filter !== 'needs' && needsCount > 0 && <NeedsBanner count={needsCount} onGo={() => setParams({ filter: 'needs' })} />}
      {filter === 'needs' && items.length > 0 && (
        <p className="body em-muted" style={{ margin: 0 }}>
          Each one counts as work until you sort it, to be safe.
        </p>
      )}

      {items.length === 0 ? (
        <div className="em-empty">
          {filter === 'needs' ? (
            <>
              <Icon name="check" size={28} />
              <span className="title">All payments are sorted.</span>
            </>
          ) : (
            <span className="body em-muted">Nothing here yet.</span>
          )}
        </div>
      ) : filter === 'needs' ? (
        items.map((it) => (it.kind === 'payment' ? <SortCard key={it.p.id} p={it.p} /> : null))
      ) : (
        Object.entries(groups).map(([date, list]) => (
          <section key={date} aria-label={shortDate(date)}>
            <h2 className="caption em-muted em-datehead">{shortDate(date).toUpperCase()}</h2>
            {list.map((it) => (it.kind === 'payment' ? <PaymentRow key={it.p.id} p={it.p} /> : <ExpenseRow key={it.e.id} e={it.e} />))}
          </section>
        ))
      )}
    </div>
  );
}
