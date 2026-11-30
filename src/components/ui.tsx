/** Shared building blocks. Class names come from the Earmark design system (styles/components.css). */
import { useEffect, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useStore } from '../data/store';
import type { Expense, Payment, Status } from '../data/types';
import { initials, minus, money, PLATFORM_LABEL, shortDate } from '../lib/money';

/* ---------- Icons: 24px grid, 2px stroke, round caps, no fill ---------- */
const PATHS: Record<string, ReactNode> = {
  home: <path d="M4 11l8-7 8 7v9H4z" />,
  activity: <path d="M5 7h14M5 12h14M5 17h9" />,
  you: (
    <>
      <circle cx="12" cy="9" r="4" />
      <path d="M4 20c1.5-4 4.5-5 8-5s6.5 1 8 5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  back: <path d="M15 5l-7 7 7 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4.5-4.5" />
    </>
  ),
  in: <path d="M12 4v14M6 12l6 6 6-6" />,
  out: <path d="M12 20V6M6 12l6-6 6 6" />,
  camera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  check: <path d="M5 12l5 5 9-10" />,
};

export function Icon({ name, size = 22 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

/* ---------- Header for pushed screens ---------- */
export function TopBar({ title, back, close }: { title?: string; back?: string | true; close?: string }) {
  const navigate = useNavigate();
  return (
    <div className="em-topbar">
      {back ? (
        <button type="button" className="em-iconbtn" aria-label="Back" onClick={() => (back === true ? navigate(-1) : navigate(back))}>
          <Icon name="back" />
        </button>
      ) : close ? (
        <button type="button" className="em-iconbtn" aria-label="Close" onClick={() => navigate(close)}>
          <Icon name="close" />
        </button>
      ) : (
        <span />
      )}
      {title && <span className="label em-muted">{title}</span>}
      <span style={{ width: 44 }} />
    </div>
  );
}

/* ---------- Badge ---------- */
const BADGE: Record<Status | 'expense', [string, string]> = {
  work: ['yours', 'Work'],
  paycheck: ['paycheck', 'Paycheck'],
  personal: ['personal', 'Personal'],
  unsorted: ['review', 'Needs a look'],
  expense: ['expense', 'Expense'],
};
export function Badge({ status }: { status: Status | 'expense' }) {
  const [tone, label] = BADGE[status];
  return <span className={`sp-badge sp-badge--${tone}`}>{label}</span>;
}

/* ---------- List rows ---------- */
export function PaymentRow({ p }: { p: Payment }) {
  return (
    <Link to={p.isNew ? `/intake/${p.id}` : `/payment/${p.id}`} className="sp-listrow">
      <span className="sp-listrow__avatar">{initials(p.name) || '$'}</span>
      <span className="sp-listrow__main">
        <span className="sp-listrow__title">{p.name}</span>
        <span className="sp-listrow__sub">
          {PLATFORM_LABEL[p.platform]} · {p.note ? `“${p.note}”` : shortDate(p.date)}
        </span>
      </span>
      <span className="sp-listrow__end">
        <span className="body-strong sp-num">{money(p.amount)}</span>
        {p.unsure ? <span className="sp-badge sp-badge--personal">Work, unsure</span> : <Badge status={p.status} />}
      </span>
    </Link>
  );
}

const EXPENSE_LABEL = { gear: 'Gear', software: 'Software', travel: 'Travel', other: 'Other' };
export function ExpenseRow({ e }: { e: Expense }) {
  return (
    <div className="sp-listrow">
      <span className="sp-listrow__avatar">
        <Icon name="out" size={18} />
      </span>
      <span className="sp-listrow__main">
        <span className="sp-listrow__title">{e.note || EXPENSE_LABEL[e.category]}</span>
        <span className="sp-listrow__sub">
          Expense · {EXPENSE_LABEL[e.category]} · {shortDate(e.date)}
        </span>
      </span>
      <span className="sp-listrow__end">
        <span className="body-strong sp-num">{minus(e.amount)}</span>
        <Badge status="expense" />
      </span>
    </div>
  );
}

/* ---------- Progress and stacked bars ---------- */
export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  return (
    <div className="sp-progress" role="img" aria-label={`${pct}% ${label}`}>
      <div className="sp-progress__fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function StackedBar({ parts }: { parts: Array<{ key: string; label: string; value: number; cls: string; to?: string }> }) {
  const shown = parts.filter((p) => p.value > 0);
  return (
    <div className="sp-col" style={{ gap: 12 }}>
      <div className="sp-stack" role="img" aria-label={shown.map((p) => `${p.label} ${money(p.value)}`).join(', ')}>
        {shown.map((p) =>
          p.to ? (
            <Link key={p.key} to={p.to} className={p.cls} style={{ flex: p.value }} aria-label={`${p.label}, ${money(p.value)}`} />
          ) : (
            <span key={p.key} className={p.cls} style={{ flex: p.value }} />
          ),
        )}
      </div>
      <div className="sp-legend">
        {parts.map((p) => (
          <div key={p.key}>
            <span>
              <i className={p.cls} />
              {p.label}
            </span>
            <span className="sp-num">{money(p.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Choice cards (one question per screen) ---------- */
export interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
}
export function ChoiceGroup<T extends string>({ label, choices, value, onChange }: { label: string; choices: Choice<T>[]; value: T | null; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="sp-col">
      {choices.map((c) => (
        <button key={c.value} type="button" role="radio" aria-checked={value === c.value} className="sp-choice" onClick={() => onChange(c.value)}>
          <span>
            <span className="body-strong">{c.label}</span>
            {c.hint && (
              <>
                <br />
                <span className="caption em-muted">{c.hint}</span>
              </>
            )}
          </span>
          <span className="sp-choice__dot" />
        </button>
      ))}
    </div>
  );
}

/* ---------- "What's this?" ---------- */
export function WhatsThis({ children, label = 'What’s this?' }: { children: ReactNode; label?: string }) {
  return (
    <details className="em-whats">
      <summary>{label}</summary>
      <div className="body em-muted">{children}</div>
    </details>
  );
}

/* ---------- Toast ---------- */
export function Toast() {
  const toast = useStore((s) => s.toast);
  const clear = useStore((s) => s.clearToast);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(clear, 3600);
    return () => clearTimeout(t);
  }, [toast, clear]);
  return (
    <div className="em-toast" role="status" aria-live="polite">
      {toast && (
        <div className="em-toast__inner">
          <Icon name="check" size={18} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

/* ---------- Bottom navigation ---------- */
export function TabBar({ onAdd }: { onAdd: () => void }) {
  const tabs = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/activity', label: 'Activity', icon: 'activity', end: false },
    { to: '/you', label: 'You', icon: 'you', end: false },
  ];
  return (
    <>
      <button type="button" className="sp-fab em-fab" aria-label="Add income or an expense" onClick={onAdd}>
        <Icon name="plus" size={24} />
      </button>
      <nav className="sp-nav em-nav" aria-label="Main">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end}>
            <Icon name={t.icon} />
            {t.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
