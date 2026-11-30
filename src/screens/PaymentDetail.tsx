import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import type { Payment, Status } from '../data/types';
import { guessKind, money, shortName, PLATFORM_LABEL, setAsideFor, shortDate } from '../lib/money';
import { GigCosts, Receipt } from '../components/Receipt';
import { Badge, ChoiceGroup, Icon, TopBar, WhatsThis } from '../components/ui';

const CATEGORY: Record<string, string> = {
  work: 'Work · Self-employed',
  unsorted: 'Needs a look · not counted yet',
  personal: 'Personal · not income',
  paycheck: 'Taxes already taken out',
};

type Answer = 'work' | 'personal' | 'unsure' | 'withheld';
const PREVIEW: Record<Answer, Status> = { work: 'work', personal: 'personal', unsure: 'work', withheld: 'paycheck' };

export default function PaymentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { payments, sources, resolvePayment, markSeen, markUnsure, markWithheld, showToast } = useStore();
  const p = payments.find((x) => x.id === id);
  const [changing, setChanging] = useState(false);
  const suggested = p?.status === 'unsorted' ? guessKind(p.note) : null;
  const [answer, setAnswer] = useState<Answer | null>(suggested);
  const [step, setStep] = useState<'what' | 'remember'>('what');

  useEffect(() => {
    if (p?.isNew) markSeen(p.id);
  }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const first = shortName(p.name);

  // While she's choosing, the split below shows what her answer would mean.
  const preview: Payment = sorting
    ? answer
      ? { ...p, status: PREVIEW[answer], sourceId: answer === 'personal' ? 'personal' : answer === 'withheld' ? p.sourceId : 'music' }
      : { ...p, status: 'work', sourceId: 'music' }
    : p;
  const shown = sources.find((s) => s.id === preview.sourceId);

  const done = (msg: string) => {
    showToast(msg);
    setChanging(false);
    setStep('what');
    navigate(-1);
  };

  const next = () => {
    if (answer === 'unsure') {
      markUnsure(p.id);
      done("Saved as work, to be safe. We’ll remind you to check it before you file.");
    } else if (answer === 'withheld') {
      markWithheld(p.id);
      done('Saved. Taxes were already taken out, so nothing to set aside.');
    } else if (answer) setStep('remember');
  };

  const finish = (remember: boolean) => {
    if (answer !== 'work' && answer !== 'personal') return;
    const moved = resolvePayment(p.id, answer, remember);
    if (answer === 'personal') done(moved > 0 ? `Marked personal. ${money(moved)} less to set aside.` : 'Marked personal. It’s all yours.');
    else done(moved < 0 ? `Sorted as work. Added ${money(-moved)} to your set-aside.` : 'Sorted as work.');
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
        {!sorting && !p.auto && <span className="caption em-muted">In {source?.name}. Tap the name to see how it’s handled.</span>}
        {!sorting && p.auto && (
          <span className="em-autonote">
            <Icon name="check" size={16} />{' '}
            {p.sourceId === 'bar'
              ? 'Sorted automatically as your bar job paycheck. Taxes are already taken out, so nothing extra is set aside.'
              : `Sorted automatically. You asked to sort payments from ${first} this way, so it didn’t need a look.`}
          </span>
        )}
        {p.unsure && !sorting && <span className="caption em-review">You weren’t sure about this one, so it counts as work. Change it if you know now.</span>}
      </div>

      {sorting && (
        <section className="sp-card sp-card--review" style={{ color: 'var(--ink)' }}>
          {step === 'what' ? (
            <>
              {p.status === 'unsorted' && <span className="label" style={{ color: 'var(--review)' }}>Not counted yet. Your answer adds it to your totals.</span>}
              <h2 className="title" style={{ margin: 0 }}>
                What was this for?
              </h2>
              <ChoiceGroup
                label="What was this for?"
                value={answer === 'withheld' ? null : answer}
                onChange={setAnswer}
                choices={[
                  { value: 'work', label: 'Paid for my work', hint: suggested === 'work' ? 'Suggested from the note' : 'A gig, session, or lesson' },
                  { value: 'personal', label: 'Personal, not work', hint: suggested === 'personal' ? 'Suggested from the note' : 'Like paying you back, a gift, or splitting a bill' },
                  { value: 'unsure', label: 'Not sure', hint: 'We’ll count it as work, to be safe, and remind you before you file' },
                ]}
              />
              <div className="em-split" style={{ alignItems: 'center' }}>
                <WhatsThis>If someone paid you for something you did, like a gig, session, or lesson, it counts as work income, even if they’re a friend.</WhatsThis>
                <button type="button" className={`em-textlink ${answer === 'withheld' ? 'is-on' : ''}`} aria-pressed={answer === 'withheld'} onClick={() => setAnswer(answer === 'withheld' ? null : 'withheld')}>
                  {answer === 'withheld' ? '✓ ' : ''}Taxes were taken out
                </button>
              </div>
              <button type="button" className="sp-btn sp-btn--primary" disabled={!answer} onClick={next}>
                Continue
              </button>
            </>
          ) : (
            <>
              <span className="sp-col" style={{ gap: 2 }}>
                <span className="body-strong">Got it, that’s {answer === 'work' ? 'work' : 'personal'}.</span>
                <span className="body">Sort future payments from {first} this way too?</span>
              </span>
              <div className="em-two">
                <button type="button" className="sp-btn sp-btn--tonal" onClick={() => finish(true)}>
                  Yes
                </button>
                <button type="button" className="sp-btn sp-btn--secondary" onClick={() => finish(false)}>
                  Just this once
                </button>
              </div>
              <button type="button" className="sp-btn sp-btn--text em-left" onClick={() => setStep('what')}>
                Back
              </button>
            </>
          )}
        </section>
      )}

      <Receipt p={preview} />
      {preview.status === 'work' || preview.status === 'unsorted' ? shown?.taxType === 'self-employed' && <GigCosts p={p} /> : null}

      {!sorting && (
        <>
          <div className="em-split em-rowline">
            <span className="sp-col" style={{ gap: 2 }}>
              <span className="caption em-muted">Category</span>
              <span className="body-strong">{p.unsure ? 'Work · you weren’t sure' : CATEGORY[p.status]}</span>
            </span>
            <span className="sp-row" style={{ gap: 8 }}>
              {!p.unsure && p.sourceId !== 'bar' && <Badge status={p.status} />}
              {p.sourceId !== 'bar' && (
                <button
                  type="button"
                  className="sp-btn sp-btn--text"
                  onClick={() => {
                    setAnswer(null);
                    setChanging(true);
                  }}
                >
                  Change
                </button>
              )}
            </span>
          </div>
          <button type="button" className="sp-btn sp-btn--primary em-bottom" onClick={() => navigate(-1)}>
            Done
          </button>
        </>
      )}
    </div>
  );
}
