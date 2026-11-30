/** The split receipt: how much of one payment is hers, and how much is set aside for taxes. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../data/store';
import type { Payment } from '../data/types';
import { earned, gigCostTotal, minus, money, PLATFORM_LABEL, SET_ASIDE_RATE, setAsideFor, yoursAfterTaxes } from '../lib/money';
import { Icon, WhatsThis } from './ui';

export function Receipt({ p }: { p: Payment }) {
  const sources = useStore((s) => s.sources);
  if (p.status === 'personal') {
    return (
      <section className="sp-card" aria-label="Receipt">
        <div className="sp-receipt">
          <div className="sp-receipt__line">
            <span>Received</span>
            <span className="sp-num">{money(p.amount)}</span>
          </div>
          <div className="sp-receipt__line sp-receipt__total">
            <span className="body-strong">Not counted as income</span>
            <strong className="headline sp-num">{money(p.amount)}</strong>
          </div>
          <span className="caption em-muted">Nothing is set aside. It’s all yours.</span>
        </div>
      </section>
    );
  }
  if (p.status === 'paycheck') {
    return (
      <section className="sp-card" aria-label="Receipt">
        <div className="sp-receipt">
          <div className="sp-receipt__line sp-receipt__total" style={{ borderTop: 'none', paddingTop: 0 }}>
            <span className="body-strong">Yours after taxes</span>
            <strong className="headline sp-num">{money(p.amount)}</strong>
          </div>
          <span className="caption em-muted">{p.sourceId === 'bar' ? 'Your employer already took taxes out of this paycheck, so nothing extra is set aside.' : 'Taxes were already taken out, so nothing extra is set aside.'}</span>
        </div>
      </section>
    );
  }
  const setAside = setAsideFor(p, sources);
  const costs = gigCostTotal(p);
  return (
    <section className="sp-card" aria-label="Receipt">
      <div className="sp-receipt">
        <div className="sp-receipt__line">
          <span>Received</span>
          <span className="sp-num">{money(p.amount)}</span>
        </div>
        {p.fee > 0 && (
          <div className="sp-receipt__line sp-receipt__line--muted">
            <span>{PLATFORM_LABEL[p.platform]} fee</span>
            <span className="sp-num">{minus(p.fee)}</span>
          </div>
        )}
        <div className="sp-receipt__line sp-receipt__line--sub">
          <span>You earned</span>
          <span className="sp-num">{money(earned(p))}</span>
        </div>
        {costs > 0 && (
          <div className="sp-receipt__line sp-receipt__line--muted">
            <span>
              Gig costs logged
              <br />
              <span className="caption">Already paid. Lowers your taxes.</span>
            </span>
            <span className="sp-num">{money(costs)}</span>
          </div>
        )}
        <div className="sp-receipt__line sp-receipt__line--tax">
          <span>Set aside for taxes</span>
          <span className="sp-num">{minus(setAside)}</span>
        </div>
        <WhatsThis label="Estimate · How we got this">
          We set aside about {Math.round(SET_ASIDE_RATE * 100)}% of what you earned from this gig
          {costs > 0 ? ', after your gig costs' : ''}. That covers self-employment tax (Social Security and Medicare, about 15.3% of
          profit) plus a share of income tax, minus what your bar job already takes out. It’s an estimate, not tax advice.
        </WhatsThis>
        <div className="sp-receipt__line sp-receipt__total">
          <span className="body-strong">Yours after taxes</span>
          <strong className="headline sp-num">{money(yoursAfterTaxes(p, sources))}</strong>
        </div>
      </div>
    </section>
  );
}

/** "Any costs for this gig?" Travel and other gig-specific costs only; gear and software are expenses. */
export function GigCosts({ p }: { p: Payment }) {
  const addGigCost = useStore((s) => s.addGigCost);
  const removeGigCost = useStore((s) => s.removeGigCost);
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<'travel' | 'other'>('travel');
  const [error, setError] = useState('');

  const save = () => {
    const n = Number(amount);
    if (!n || n <= 0) return setError('Add how much it cost.');
    addGigCost(p.id, { label: label.trim() || (category === 'travel' ? 'Travel' : 'Gig cost'), category, amount: n });
    setOpen(false);
    setLabel('');
    setAmount('');
    setError('');
  };

  return (
    <section className="sp-card sp-card--filled">
      <span className="body-strong">Any costs for this gig?</span>
      <span className="caption em-muted">Optional. Like parking, gas, or transit.</span>
      {p.gigCosts.map((c) => (
        <div key={c.id} className="sp-listrow" style={{ minHeight: 48 }}>
          <span className="sp-listrow__main">
            <span className="body">{c.label}</span>
            <span className="sp-listrow__sub">{c.category === 'travel' ? 'Travel' : 'Other gig cost'}</span>
          </span>
          <span className="body sp-num">{money(c.amount)}</span>
          <button type="button" className="sp-btn sp-btn--text" onClick={() => removeGigCost(p.id, c.id)} aria-label={`Remove ${c.label}`}>
            Remove
          </button>
        </div>
      ))}
      {open ? (
        <div className="sp-col" style={{ gap: 10, paddingTop: 4 }}>
          <div className="sp-row" style={{ gap: 8 }}>
            {(['travel', 'other'] as const).map((c) => (
              <button key={c} type="button" className="sp-chip" aria-pressed={category === c} onClick={() => setCategory(c)}>
                {c === 'travel' ? 'Travel' : 'Other gig cost'}
              </button>
            ))}
          </div>
          <label className={`sp-field em-fill ${error ? 'is-error' : ''}`}>
            <span className="sp-field__label">How much?</span>
            <span className="sp-field__box">
              <span className="sp-field__prefix">$</span>
              <input inputMode="decimal" value={amount} placeholder="0.00" onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} />
            </span>
            {error && <span className="sp-field__help">{error}</span>}
          </label>
          <label className="sp-field em-fill">
            <span className="sp-field__label">What was it? (optional)</span>
            <span className="sp-field__box">
              <input value={label} placeholder={category === 'travel' ? 'e.g. parking at the studio' : 'e.g. paid a sub'} onChange={(e) => setLabel(e.target.value)} />
            </span>
          </label>
          <div className="sp-row">
            <button type="button" className="sp-btn sp-btn--secondary" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="button" className="sp-btn sp-btn--primary" onClick={save}>
              Add cost
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="sp-btn sp-btn--text em-left" onClick={() => setOpen(true)}>
          <Icon name="plus" size={18} /> Add a gig cost
        </button>
      )}
      <span className="caption em-muted">
        Bought gear or software? <Link to="/add/expense">Log it as an expense</Link> so it counts for all your work.
      </span>
    </section>
  );
}
