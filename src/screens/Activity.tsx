import { useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../data/store';
import type { Expense, Payment } from '../data/types';
import { shortDate } from '../lib/money';
import { ExpenseRow, Icon, PaymentRow, PickerButton, PickerSheet } from '../components/ui';
import { NeedsBanner, SortCard } from '../components/Needs';

type Preset = 'month' | '3mo' | 'year' | 'custom';
type DateRange = { preset: Preset; from: string; to: string }; // ISO dates, inclusive
const TODAY_ISO = '2026-11-30'; // the demo's "today"
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const fmt = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const PRESETS: Array<{ preset: Exclude<Preset, 'custom'>; label: string; from: string }> = [
  { preset: 'month', label: 'This month', from: '2026-11-01' },
  { preset: '3mo', label: 'Last 3 months', from: '2026-09-01' },
  { preset: 'year', label: 'This year', from: '2026-01-01' },
];
const THIS_MONTH: DateRange = { preset: 'month', from: '2026-11-01', to: TODAY_ISO };

function rangeLabel(r: DateRange): string {
  const p = PRESETS.find((x) => x.preset === r.preset);
  if (p) return p.label;
  return r.from === r.to ? fmt(r.from) : `${fmt(r.from)} – ${fmt(r.to)}`;
}

/** Quick picks for the usual ranges; tapping days on the calendar switches to Custom. */
function DateRangeSheet({ value, onApply, onClose }: { value: DateRange; onApply: (r: DateRange) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<DateRange>(value);
  const [step, setStep] = useState<'start' | 'end' | null>(null); // which day the next tap sets
  const end = new Date(value.to + 'T12:00:00');
  const [view, setView] = useState({ y: end.getFullYear(), m: end.getMonth() });
  const first = new Date(view.y, view.m, 1).getDay();
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const canPrev = !(view.y === 2026 && view.m === 0);
  const canNext = iso(view.y, view.m + 1, 1) <= TODAY_ISO;

  const tap = (d: string) => {
    if (step !== 'end') {
      setDraft({ preset: 'custom', from: d, to: d });
      setStep('end');
    } else {
      setDraft(d < draft.from ? { preset: 'custom', from: d, to: draft.from } : { preset: 'custom', from: draft.from, to: d });
      setStep(null);
    }
  };
  const status = step === 'start' ? 'Tap a start day' : step === 'end' ? `${fmt(draft.from)} – tap an end` : draft.from === draft.to ? fmt(draft.from) : `${fmt(draft.from)} – ${fmt(draft.to)}`;

  return (
    <div className="em-scrim" onClick={onClose}>
      <div className="em-sheet" role="dialog" aria-modal="true" aria-label="Dates" onClick={(e) => e.stopPropagation()}>
        <span className="em-grabber" aria-hidden="true" />
        <div className="em-split em-datehead">
          <h2 className="title" style={{ margin: '4px 0 0' }}>
            Dates
          </h2>
          <span className="body-strong" style={{ color: 'var(--action)' }}>
            {status}
          </span>
        </div>
        <div className="em-presets">
          {PRESETS.map((p) => (
            <button
              key={p.preset}
              type="button"
              className="sp-chip"
              aria-pressed={draft.preset === p.preset}
              onClick={() => {
                setDraft({ preset: p.preset, from: p.from, to: TODAY_ISO });
                setStep(null);
                setView({ y: 2026, m: 10 });
              }}
            >
              {p.label}
            </button>
          ))}
          <button type="button" className="sp-chip" aria-pressed={draft.preset === 'custom'} onClick={() => { setDraft({ ...draft, preset: 'custom' }); setStep('start'); }}>
            Custom
          </button>
        </div>
        <div className="em-calhead">
          <button type="button" className="em-iconbtn" aria-label="Previous month" disabled={!canPrev} onClick={() => setView(view.m === 0 ? { y: view.y - 1, m: 11 } : { y: view.y, m: view.m - 1 })}>
            <Icon name="back" size={18} />
          </button>
          <span className="body-strong">
            {MONTH_NAMES[view.m]} {view.y}
          </span>
          <button type="button" className="em-iconbtn" aria-label="Next month" disabled={!canNext} onClick={() => setView(view.m === 11 ? { y: view.y + 1, m: 0 } : { y: view.y, m: view.m + 1 })}>
            <Icon name="chevron" size={18} />
          </button>
        </div>
        <div className="em-cal" role="grid" aria-label={`${MONTH_NAMES[view.m]} ${view.y}`}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
            <span key={i} className="em-calwd" aria-hidden="true">
              {w}
            </span>
          ))}
          {cells.map((d, i) => {
            if (d === null) return <span key={`b${i}`} />;
            const day = iso(view.y, view.m, d);
            const future = day > TODAY_ISO;
            const on = day >= draft.from && day <= draft.to;
            const isStart = day === draft.from;
            const isEnd = day === draft.to;
            return (
              <span key={day} className={`em-calcell ${on ? 'is-in' : ''} ${isStart ? 'is-start' : ''} ${isEnd ? 'is-stop' : ''}`}>
                <button
                  type="button"
                  className={`em-calday ${isStart || isEnd ? 'is-end' : ''} ${day === TODAY_ISO ? 'is-today' : ''}`}
                  disabled={future}
                  aria-pressed={on}
                  aria-label={fmt(day)}
                  onClick={() => tap(day)}
                >
                  {d}
                </button>
              </span>
            );
          })}
        </div>
        <div className="em-two">
          <button
            type="button"
            className="sp-btn sp-btn--secondary"
            onClick={() => {
              setDraft(THIS_MONTH);
              setStep(null);
              setView({ y: 2026, m: 10 });
            }}
          >
            Reset
          </button>
          <button
            type="button"
            className="sp-btn sp-btn--primary"
            disabled={step !== null}
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            Show
          </button>
        </div>
      </div>
    </div>
  );
}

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
  // Dates: This month by default; quick picks or a custom range of days.
  const [range, setRange] = useState<DateRange>(THIS_MONTH);
  const [picking, setPicking] = useState<'source' | 'dates' | null>(null);
  const inRange = (date: string) => date >= range.from && date <= range.to;
  const sourceOptions = [{ value: 'all', label: 'All sources' }, ...sources.map((s) => ({ value: s.id, label: s.name }))];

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
        if (!inRange(p.date)) return false;
        return !q || p.name.toLowerCase().includes(q) || (p.note ?? '').toLowerCase().includes(q);
      })
      .map((p) => ({ kind: 'payment', date: p.date, p }));
    const es: Item[] =
      filter === 'all' || filter === 'expenses'
        ? expenses
            .filter((e) => sourceId === 'all' || sourceId === 'music')
            .filter((e) => inRange(e.date))
            .filter((e) => !q || (e.note ?? '').toLowerCase().includes(q) || e.category.includes(q))
            .map((e) => ({ kind: 'expense', date: e.date, e }))
        : [];
    return [...ps, ...es].sort((a, b) => b.date.localeCompare(a.date));
  }, [payments, expenses, filter, query, sourceId, range]);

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
      <div className="em-chiprow" role="group" aria-label="Filter">
        {chips.map(([value, label]) => (
          <button key={value} type="button" className="sp-chip" aria-pressed={filter === value} onClick={() => setParams(value === 'all' ? {} : { filter: value })}>
            {label}
            {value === 'needs' && needsCount > 0 && <span className="em-chipcount">{needsCount}</span>}
          </button>
        ))}
      </div>
      <div className="em-pickers">
        <PickerButton label="Source" icon="filter" value={sourceOptions.find((o) => o.value === sourceId)!.label} onClick={() => setPicking('source')} />
        <PickerButton label="Dates" icon="calendar" value={rangeLabel(range)} onClick={() => setPicking('dates')} />
      </div>
      {picking === 'source' && <PickerSheet title="Source" options={sourceOptions} value={sourceId} onChange={setSourceId} onClose={() => setPicking(null)} />}
      {picking === 'dates' && <DateRangeSheet value={range} onApply={setRange} onClose={() => setPicking(null)} />}

      {filter !== 'needs' && needsCount > 0 && <NeedsBanner count={needsCount} onGo={() => setParams({ filter: 'needs' })} />}
      {filter === 'needs' && items.length > 0 && (
        <p className="body em-muted" style={{ margin: 0 }}>
          We guessed from each note. Approve it if it’s right, or change it. Checked payments are added to your totals.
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
