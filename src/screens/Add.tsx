import { TODAY } from '../data/demo';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import type { ExpenseCategory, Platform } from '../data/types';
import { guessExpense, money, money0, PLATFORM_LABEL, SET_ASIDE_RATE, shortDate } from '../lib/money';
import { EXPENSE_LABEL, EXPENSE_TAX_LINE, Icon, TopBar, WhatsThis } from '../components/ui';

function MoneyField({ value, onChange, error, label = 'How much?' }: { value: string; onChange: (v: string) => void; error?: string; label?: string }) {
  return (
    <label className={`sp-field em-fill ${error ? 'is-error' : ''}`}>
      <span className="sp-field__label">{label}</span>
      <span className="sp-field__box em-bigbox">
        <span className="sp-field__prefix">$</span>
        <input inputMode="decimal" placeholder="0.00" value={value} onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ''))} />
      </span>
      {error && <span className="sp-field__help">{error}</span>}
    </label>
  );
}

export function AddIncome() {
  const navigate = useNavigate();
  const { addIncome, showToast } = useStore();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [platform, setPlatform] = useState<Platform>('cash');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ name?: string; amount?: string }>({});

  const save = () => {
    const n = Number(amount);
    const e = { name: name.trim() ? undefined : 'Add who paid you.', amount: n > 0 ? undefined : 'Add how much you received.' };
    setErrors(e);
    if (e.name || e.amount) return;
    const { id, known } = addIncome(name, platform, n, note.trim() || undefined);
    if (known) showToast('Saved and split with this client’s usual rule.');
    navigate(`/payment/${id}`, { replace: true });
  };

  return (
    <div className="em-screen em-flow">
      <TopBar close="/" title="Log income" />
      <MoneyField value={amount} onChange={setAmount} error={errors.amount} />
      <label className={`sp-field em-fill ${errors.name ? 'is-error' : ''}`}>
        <span className="sp-field__label">Who paid you?</span>
        <span className="sp-field__box">
          <input value={name} placeholder="e.g. Riverside Jazz Club" onChange={(e) => setName(e.target.value)} />
        </span>
        {errors.name && <span className="sp-field__help">{errors.name}</span>}
      </label>
      <fieldset className="em-fieldset">
        <legend className="sp-field__label">How were you paid?</legend>
        <div className="sp-row" style={{ gap: 8 }}>
          {(['cash', 'paypal', 'venmo', 'invoice'] as Platform[]).map((p) => (
            <button key={p} type="button" className="sp-chip em-chipcheck" aria-pressed={platform === p} onClick={() => setPlatform(p)}>
              {platform === p && <Icon name="check" size={14} />}
              {PLATFORM_LABEL[p]}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="sp-field em-fill">
        <span className="sp-field__label">Note (optional)</span>
        <span className="sp-field__box">
          <input value={note} placeholder="e.g. Friday set" onChange={(e) => setNote(e.target.value)} />
        </span>
      </label>
      <p className="caption em-muted" style={{ margin: 0 }}>
        A new payer gets one quick question. Say Yes, and their future payments are sorted automatically.
      </p>
      <div className="em-bottom">
        <button type="button" className="sp-btn sp-btn--primary" style={{ width: '100%' }} onClick={save}>
          Continue
        </button>
      </div>
    </div>
  );
}

export function ExpenseEntry() {
  const navigate = useNavigate();
  const { addExpense, showToast } = useStore();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ amount?: string; category?: string; note?: string }>({});
  // Category: the app's suggestion from what she typed, until she taps a category herself.
  // Tapping the selected one again clears it; "Use suggestion" brings the app's pick back.
  const suggestion = guessExpense(note) as ExpenseCategory | null;
  const [manual, setManual] = useState<{ cat: ExpenseCategory | null } | null>(null);
  const category = manual ? manual.cat : suggestion;
  const isSuggested = !manual && category !== null;
  const n = Number(amount) || 0;

  const tap = (v: ExpenseCategory) => {
    if (manual && manual.cat === v) setManual({ cat: null }); // tap again to deselect
    else setManual({ cat: v }); // a tap on the suggestion confirms it
  };

  const save = () => {
    const e = {
      amount: n > 0 ? undefined : 'Add how much it cost.',
      category: category ? undefined : 'Pick what it was for.',
      note: !note.trim() ? 'Add what it was, like “mic cable.” You’ll want it at tax time.' : undefined,
    };
    setErrors(e);
    if (e.amount || e.category || e.note) return;
    addExpense(n, category!, note.trim() || undefined);
    showToast(`Expense saved. About ${money0(n * SET_ASIDE_RATE)} less to set aside this year.`);
    navigate('/activity?filter=expenses', { replace: true });
  };

  // The four most common up front; the rest one tap away. A pick from the rest shows as its own tile when folded.
  const MAIN: ExpenseCategory[] = ['gear', 'software', 'car', 'travel'];
  const MORE = (Object.keys(EXPENSE_LABEL) as ExpenseCategory[]).filter((c) => !MAIN.includes(c));
  const [moreOpen, setMoreOpen] = useState(false);
  const extra = !moreOpen && category !== null && MORE.includes(category) ? category : null;

  const tile = (v: ExpenseCategory, wide = false) => (
    <button
      key={v}
      type="button"
      className={`sp-choice em-catbtn ${isSuggested && category === v ? 'is-suggested' : ''} ${wide ? 'em-catwide' : ''}`}
      aria-checked={category === v}
      role="radio"
      onClick={() => tap(v)}
    >
      <span className="em-catlabel">{EXPENSE_LABEL[v]}</span>
      {isSuggested && category === v && <span className="em-suggest">Suggested</span>}
    </button>
  );

  return (
    <div className="em-screen em-flow">
      <TopBar close="/" title="Log an expense" />
      <MoneyField value={amount} onChange={setAmount} error={errors.amount} />
      <label className={`sp-field em-fill ${errors.note ? 'is-error' : ''}`}>
        <span className="sp-field__label">
          What was it?
        </span>
        <span className="sp-field__box">
          <input value={note} placeholder="e.g. mic cable" onChange={(e) => setNote(e.target.value)} />
        </span>
        {errors.note && <span className="sp-field__help">{errors.note}</span>}
      </label>
      <fieldset className="em-fieldset">
        <legend className="sp-field__label">What was it for?</legend>
        <div role="radiogroup" aria-label="What was it for?" className="sp-col" style={{ gap: 8 }}>
          <div className="em-two">{MAIN.map((v) => tile(v))}</div>
          {extra && tile(extra, true)}
          {moreOpen && (
            <div className="em-catmore">
              {MORE.map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`sp-chip em-chipcheck ${isSuggested && category === v ? 'is-suggested' : ''}`}
                  role="radio"
                  aria-checked={category === v}
                  aria-pressed={category === v && !isSuggested}
                  onClick={() => tap(v)}
                >
                  {category === v && !isSuggested && <Icon name="check" size={14} />}
                  {EXPENSE_LABEL[v]}
                  {isSuggested && category === v && <span className="em-suggest">Suggested</span>}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="sp-btn sp-btn--text em-left" aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)}>
            {moreOpen ? 'Fewer categories' : 'More categories'}
          </button>
        </div>
        {category ? (
          <span className="caption em-muted">
            {isSuggested ? 'Suggested from what you typed. Tap it to confirm, or pick another. ' : ''}Counts as {EXPENSE_TAX_LINE[category]} on your taxes.
          </span>
        ) : null}
        {manual && suggestion && manual.cat !== suggestion && (
          <button type="button" className="em-textlink em-left" onClick={() => setManual(null)}>
            Use the suggestion: {EXPENSE_LABEL[suggestion]}
          </button>
        )}
        {errors.category && <span className="sp-field__help" style={{ color: 'var(--error)' }}>{errors.category}</span>}
      </fieldset>
      <div className="em-split body em-muted">
        <span>Date</span>
        <span>{shortDate(TODAY)}</span>
      </div>
      <button type="button" className="em-photo" onClick={() => showToast('Receipt photos aren’t part of this prototype yet.')}>
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        <span className="body-strong">Add a receipt photo</span>
        <span className="caption em-muted">Optional. Kept with your records.</span>
      </button>
      <WhatsThis>Things you buy for your work can lower your taxes. Bigger purchases, or things you also use personally, like a laptop, may count differently.</WhatsThis>
      <div className="em-bottom sp-col">
        {n > 0 && <span className="caption em-muted" style={{ textAlign: 'center' }}>About {money0(n * SET_ASIDE_RATE)} less to set aside this year (estimate)</span>}
        <button type="button" className="sp-btn sp-btn--primary" onClick={save}>
          Save expense
        </button>
      </div>
    </div>
  );
}

export function TransferCheck() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { events, payments, resolveTransfer, showToast } = useStore();
  const ev = events.find((e) => e.id === eventId);
  if (!ev) return <Navigate to="/" replace />;
  const matched = payments.filter((p) => ev.matchedPaymentIds?.includes(p.id));
  return (
    <div className="em-screen em-flow">
      <TopBar close="/" title="New deposit" />
      <div className="sp-card em-eventcard">
        <span className="sp-listrow__avatar">
          <Icon name="in" size={18} />
        </span>
        <span className="sp-col" style={{ gap: 2 }}>
          <span className="body-strong">{money(ev.amount)} from PayPal to your bank</span>
          <span className="caption em-muted">Bank deposit · {shortDate(ev.date)}</span>
        </span>
      </div>
      <h1 className="title-lg em-q">This looks like {matched.length} payments you already logged</h1>
      <p className="body em-muted" style={{ margin: 0 }}>
        They add up to the same amount, so we won’t count this deposit as new income.
      </p>
      <section className="sp-card">
        <div className="sp-receipt">
          {matched.map((p) => (
            <div key={p.id} className="sp-receipt__line">
              <span>
                {p.name} · {shortDate(p.date)}
              </span>
              <span className="sp-num">{money(p.amount - p.fee)}</span>
            </div>
          ))}
          <div className="sp-receipt__line sp-receipt__line--sub">
            <span>Total</span>
            <span className="sp-num">{money(ev.amount)}</span>
          </div>
        </div>
      </section>
      <WhatsThis>When you move money from PayPal to your bank, it’s the same money you already earned. Counting it again would double your taxes.</WhatsThis>
      <div className="em-bottom sp-col">
        <button
          type="button"
          className="sp-btn sp-btn--primary"
          onClick={() => {
            resolveTransfer(ev.id, true);
            showToast('Got it. Not counted twice.');
            navigate('/', { replace: true });
          }}
        >
          Yes, already counted
        </button>
        <button
          type="button"
          className="sp-btn sp-btn--secondary"
          onClick={() => {
            resolveTransfer(ev.id, false);
            const next = useStore.getState().payments.find((p) => p.isNew);
            navigate(next ? `/payment/${next.id}` : '/', { replace: true });
          }}
        >
          No, these are new payments
        </button>
      </div>
    </div>
  );
}
