import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import { money, PLATFORM_LABEL, shortDate } from '../lib/money';
import { GigCosts, Receipt } from '../components/Receipt';
import { Badge, ChoiceGroup, Icon, TopBar, WhatsThis } from '../components/ui';

const CATEGORY: Record<string, string> = {
  work: 'Work · Self-employed',
  unsorted: 'Needs a look · counted as work for now',
  personal: 'Personal · not income',
  paycheck: 'Paycheck · taxes taken out',
};

export default function PaymentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { payments, sources, resolvePayment, showToast } = useStore();
  const p = payments.find((x) => x.id === id);
  const [changing, setChanging] = useState(false);
  const [kind, setKind] = useState<'work' | 'personal' | null>(null);
  const [step, setStep] = useState<'what' | 'remember'>('what');

  if (!p) {
    return (
      <div className="em-screen">
        <TopBar back="/activity" />
        <p className="body">This payment isn’t here anymore.</p>
      </div>
    );
  }
  const source = sources.find((s) => s.id === p.sourceId);
  const sorting = p.status === 'unsorted' || changing;
  const first = p.name.split(' ')[0];

  const finish = (remember: boolean) => {
    if (!kind) return;
    const moved = resolvePayment(p.id, kind, remember);
    setChanging(false);
    setStep('what');
    setKind(null);
    if (kind === 'personal') showToast(moved > 0 ? `Marked personal. ${money(moved)} less to keep for taxes.` : 'Marked as personal.');
    else showToast(moved < 0 ? `Sorted as work. ${money(-moved)} more to keep for taxes.` : 'Sorted as work.');
    navigate('/activity?filter=needs');
  };

  return (
    <div className="em-screen">
      <TopBar back={true} />
      <div className="sp-col" style={{ gap: 4 }}>
        <Link to={`/you/sources/${p.sourceId}`} className="title-lg em-namelink">
          {p.name} <Icon name="chevron" size={18} />
        </Link>
        <span className="body em-muted">
          {PLATFORM_LABEL[p.platform]} · {shortDate(p.date)}
          {p.note ? ` · “${p.note}”` : ''}
        </span>
        <span className="caption em-muted">In {source?.name}. Tap the name to see how it’s handled.</span>
        {p.unsure && <span className="caption em-review">You weren’t sure about this one, so it counts as work. Change it if you know now.</span>}
      </div>

      {sorting ? (
        <section className="sp-card sp-card--review" style={{ color: 'var(--ink)' }}>
          {step === 'what' ? (
            <>
              {p.status === 'unsorted' && <span className="label" style={{ color: 'var(--review)' }}>Counted as work for now, to be safe</span>}
              <h2 className="title" style={{ margin: 0 }}>
                What was this for?
              </h2>
              <ChoiceGroup
                label="What was this for?"
                value={kind}
                onChange={setKind}
                choices={[
                  { value: 'work', label: 'Paid for my work', hint: 'A gig, session, or lesson' },
                  { value: 'personal', label: 'Personal, not work', hint: 'Like paying you back, a gift, or splitting a bill' },
                ]}
              />
              <WhatsThis>If someone paid you for something you did, like a gig, session, or lesson, it counts as work income, even if they’re a friend.</WhatsThis>
              <button type="button" className="sp-btn sp-btn--primary" disabled={!kind} onClick={() => setStep('remember')}>
                Continue
              </button>
            </>
          ) : (
            <>
              <h2 className="title" style={{ margin: 0 }}>
                Sort future payments from {first} this way too?
              </h2>
              <div className="sp-col">
                <button type="button" className="sp-btn sp-btn--tonal" onClick={() => finish(true)}>
                  Yes
                </button>
                <button type="button" className="sp-btn sp-btn--secondary" onClick={() => finish(false)}>
                  Just this once
                </button>
              </div>
            </>
          )}
        </section>
      ) : null}

      <Receipt p={p} />
      {(p.status === 'work' || p.status === 'unsorted') && source?.taxType === 'self-employed' && <GigCosts p={p} />}

      {!sorting && (
        <div className="em-split em-rowline">
          <span className="sp-col" style={{ gap: 2 }}>
            <span className="caption em-muted">Category</span>
            <span className="body-strong">{p.unsure ? 'Work · you weren’t sure' : CATEGORY[p.status]}</span>
          </span>
          <span className="sp-row" style={{ gap: 8 }}>
            {!p.unsure && <Badge status={p.status} />}
            {p.status !== 'paycheck' && (
              <button type="button" className="sp-btn sp-btn--text" onClick={() => setChanging(true)}>
                Change
              </button>
            )}
          </span>
        </div>
      )}

      <button type="button" className="sp-btn sp-btn--primary em-bottom" onClick={() => navigate(-1)}>
        Done
      </button>
    </div>
  );
}
