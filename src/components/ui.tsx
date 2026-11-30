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
  calendar: (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  work: (
    <>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
      <path d="M9 7.5V5.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5.5v2M3.5 12.5h17" />
    </>
  ),
  personal: (
    <>
      <circle cx="9" cy="9" r="3" />
      <circle cx="16.5" cy="10" r="2.5" />
      <path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5M14.5 15c2.6-.4 4.8.8 5.8 3.5" />
    </>
  ),
  unsure: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.5a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6M12 17.2v.1" />
    </>
  ),
};

export function Icon({ name, size = 22 }: { name: keyof typeof PATHS | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

/* ---------- Bottom-sheet picker (in place of a web <select>) ---------- */
export function PickerButton({ label, value, icon, onClick }: { label: string; value: string; icon: string; onClick: () => void }) {
  return (
    <button type="button" className="em-picker" aria-haspopup="dialog" aria-label={`${label}: ${value}`} onClick={onClick}>
      <span className="em-picker__icon">
        <Icon name={icon} size={16} />
      </span>
      <strong className="em-picker__value">{value}</strong>
      <span className="em-picker__chev">
        <Icon name="chevron" size={14} />
      </span>
    </button>
  );
}

export function PickerSheet<T extends string>({
  title,
  options,
  value,
  onChange,
  onClose,
}: {
  title: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="em-scrim" onClick={onClose}>
      <div className="em-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <span className="em-grabber" aria-hidden="true" />
        <h2 className="title" style={{ margin: '4px 0 0' }}>
          {title}
        </h2>
        <div className="em-sheetlist" role="radiogroup" aria-label={title}>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={o.value === value}
              className="em-sheetrow"
              onClick={() => {
                onChange(o.value);
                onClose();
              }}
            >
              <span>{o.label}</span>
              {o.value === value && <Icon name="check" size={18} />}
            </button>
          ))}
        </div>
      </div>
    </div>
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

/* ---------- Logo (G2: a coin set aside) ---------- */
export function LogoMark({ size = 28, bare = false }: { size?: number; bare?: boolean }) {
  return (
    <svg width={size} height={size} viewBox={bare ? '8 10 84 84' : '0 0 100 100'} aria-hidden="true" style={{ flex: 'none' }}>
      <defs>
        <pattern id="em-logo-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#e9e2fb" />
          <rect width="3" height="6" fill="#8a76c9" />
        </pattern>
      </defs>
      {!bare && <rect x="4" y="4" width="92" height="92" rx="22" fill="#e9e2fb" />}
      <circle cx="36" cy="64" r="25" fill="#2f7a54" />
      <circle cx="42" cy="58" r="25" fill="#3a9064" />
      <circle cx="42" cy="58" r="18" fill="none" stroke="#e9e2fb" strokeWidth="2.5" opacity="0.7" />
      <text x="42" y="66" textAnchor="middle" fontFamily="Nunito, sans-serif" fontWeight="800" fontSize="22" fill="#e9e2fb">
        $
      </text>
      <circle cx="75" cy="27" r="13" fill="url(#em-logo-hatch)" stroke="#8a76c9" strokeWidth="2" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="em-logo" aria-label="Earmark">
      <LogoMark size={28} bare />
      <span aria-hidden="true">earmark</span>
    </span>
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
    <Link to={`/payment/${p.id}`} className="sp-listrow">
      <span className="sp-listrow__avatar">{initials(p.name) || '$'}</span>
      <span className="sp-listrow__main">
        <span className="sp-listrow__title">{p.name}</span>
        <span className="sp-listrow__sub">
          {PLATFORM_LABEL[p.platform]} · {p.note ? `“${p.note}”` : shortDate(p.date)}
        </span>
        {p.auto && (
          <span className="em-autotag">
            <Icon name="check" size={12} /> Sorted automatically
          </span>
        )}
      </span>
      <span className="sp-listrow__end">
        <span className="body-strong sp-num">{money(p.amount)}</span>
        {p.unsure ? <span className="sp-badge em-badge-unsure">Work, unsure</span> : <Badge status={p.status} />}
      </span>
    </Link>
  );
}

export const EXPENSE_LABEL: Record<string, string> = {
  gear: 'Gear',
  software: 'Software',
  car: 'Car and gas',
  travel: 'Travel',
  meals: 'Work meals',
  marketing: 'Marketing',
  fees: 'Booking fees',
  contractors: 'Paying musicians',
  lessons: 'Lessons',
  phone: 'Phone and internet',
  repairs: 'Repairs',
  other: 'Other',
};
/** The tax-form category each expense counts toward. */
export const EXPENSE_TAX_LINE: Record<string, string> = {
  gear: 'Supplies (big items: depreciation)',
  software: 'Office expense',
  car: 'Car and truck expenses',
  travel: 'Travel',
  meals: 'Meals (only part counts)',
  marketing: 'Advertising',
  fees: 'Commissions and fees',
  contractors: 'Contract labor',
  lessons: 'Other expenses',
  phone: 'Utilities (work share)',
  repairs: 'Repairs and maintenance',
  other: 'Other expenses',
};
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
  // Payments waiting in Needs a look show as a count on the Activity tab.
  const waiting = useStore((st) => st.payments.filter((p) => p.status === 'unsorted').length);
  return (
    <>
      <button type="button" className="sp-fab em-fab" aria-label="Add income or an expense" onClick={onAdd}>
        <Icon name="plus" size={24} />
      </button>
      <nav className="sp-nav em-nav" aria-label="Main">
        {tabs.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            aria-label={t.to === '/activity' && waiting > 0 ? `Activity, ${waiting} ${waiting === 1 ? 'payment needs' : 'payments need'} a look` : undefined}
          >
            <span className="em-tabicon">
              <Icon name={t.icon} />
              {t.to === '/activity' && waiting > 0 && (
                <span className="em-tabbadge" aria-hidden="true">
                  {waiting}
                </span>
              )}
            </span>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
