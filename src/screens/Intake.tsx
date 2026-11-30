/**
 * New-payment intake: at most three quick questions, then the split receipt.
 * Known clients never see this. "Not sure" or closing early leaves it in Needs a look, counted as work to be safe.
 */
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useStore, type IntakeAnswers } from '../data/store';
import type { Client } from '../data/types';
import { money, PLATFORM_LABEL, setAsideFor } from '../lib/money';
import { GigCosts, Receipt } from '../components/Receipt';
import { ChoiceGroup, Icon, WhatsThis } from '../components/ui';

type Step = 'what' | 'withheld' | 'often' | 'receipt';

const WORK_HINT = /session|gig|lesson|set|harmon|track|mix|perform|wedding|invoice/i;

export default function Intake() {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const { payments, sources, completeIntake, skipIntake, showToast } = useStore();
  const payment = payments.find((p) => p.id === paymentId);
  const suggested = payment?.note && WORK_HINT.test(payment.note) ? 'work' : null;

  const [step, setStep] = useState<Step>('what');
  const [kind, setKind] = useState<IntakeAnswers['kind'] | null>(suggested);
  const [withheld, setWithheld] = useState<'no' | 'yes' | 'not-sure'>('no');
  const [often, setOften] = useState<NonNullable<Client['frequency']> | null>(null);

  if (!payment) return <Navigate to="/" replace />;
  if (payment.status !== 'unsorted' && step !== 'receipt') return <Navigate to={`/payment/${payment.id}`} replace />;
  const first = payment.name.split(' ')[0];

  const finish = (answers: IntakeAnswers) => {
    completeIntake(payment.id, answers);
    setStep('receipt');
  };

  const skip = () => {
    skipIntake(payment.id);
    showToast('Left in Needs a look. It counts as work until you sort it.');
    navigate('/');
  };

  const save = () => {
    if (payment.unsure) showToast('Saved as work. We’ll remind you to check it before you file.');
    else {
      const set = setAsideFor(payment, sources);
      showToast(set > 0 ? `Saved. Keep ${money(set)} of it for April taxes.` : 'Saved.');
    }
    navigate('/');
  };

  const stepNo = step === 'what' ? 1 : step === 'withheld' ? 2 : 3;

  return (
    <div className="em-screen em-flow">
      <div className="em-topbar">
        <button type="button" className="em-iconbtn" aria-label={step === 'receipt' ? 'Close' : 'Close and finish later'} onClick={step === 'receipt' ? save : skip}>
          <Icon name="close" />
        </button>
        <span className="label em-muted">{step === 'receipt' ? 'All set' : `Step ${stepNo} of 3`}</span>
        <span style={{ width: 44 }} />
      </div>
      {step !== 'receipt' && (
        <div className="em-steps" role="img" aria-label={`Step ${stepNo} of 3`}>
          {[1, 2, 3].map((n) => (
            <span key={n} className={n <= stepNo ? 'is-done' : ''} />
          ))}
        </div>
      )}

      {step !== 'receipt' && (
        <div className="sp-card em-eventcard">
          <span className="sp-listrow__avatar">{first[0]}</span>
          <span className="sp-col" style={{ gap: 2 }}>
            <span className="body-strong">
              You received {money(payment.amount)} from {payment.name}
            </span>
            <span className="caption em-muted">
              {PLATFORM_LABEL[payment.platform]}
              {payment.note ? ` · “${payment.note}”` : ''}
            </span>
          </span>
        </div>
      )}

      {step === 'what' && (
        <>
          <h1 className="title-lg em-q">What was this for?</h1>
          <ChoiceGroup
            label="What was this for?"
            value={kind}
            onChange={setKind}
            choices={[
              { value: 'work', label: 'Paid for my work', hint: suggested === 'work' ? 'Suggested from the note' : 'A gig, session, or lesson' },
              { value: 'personal', label: 'Personal, not work', hint: 'Like paying you back, a gift, or splitting a bill' },
              { value: 'not-sure', label: 'Not sure', hint: 'We’ll count it as work, to be safe, and remind you before you file' },
            ]}
          />
          <WhatsThis>If someone paid you for something you did, like a gig, session, or lesson, it counts as work income, even if they’re a friend or used Friends &amp; Family.</WhatsThis>
          <div className="em-bottom sp-col">
            <button
              type="button"
              className="sp-btn sp-btn--primary"
              disabled={!kind}
              onClick={() => {
                if (kind === 'personal') finish({ kind: 'personal', withheld: false });
                else if (kind === 'not-sure') finish({ kind: 'not-sure', withheld: false });
                else setStep('withheld');
              }}
            >
              Continue
            </button>
            <button type="button" className="sp-btn sp-btn--text" onClick={skip}>
              Skip for now
            </button>
          </div>
        </>
      )}

      {step === 'withheld' && (
        <>
          <h1 className="title-lg em-q">It looks like the full amount came through with no taxes taken out. Sound right?</h1>
          <ChoiceGroup
            label="Were taxes taken out?"
            value={withheld}
            onChange={setWithheld}
            choices={[
              { value: 'no', label: 'Yes, nothing was taken out', hint: 'Usual for PayPal, Venmo, and cash' },
              { value: 'yes', label: 'No, taxes were taken out', hint: 'Like a paycheck from an employer' },
              { value: 'not-sure', label: 'Not sure', hint: 'We’ll assume nothing was taken out, to be safe' },
            ]}
          />
          <WhatsThis>
            When you work for yourself, nobody takes taxes out of your pay, so you set some aside yourself. A job that pays you a paycheck usually takes
            taxes out for you. That’s called withholding.
          </WhatsThis>
          <div className="em-bottom sp-col">
            <button type="button" className="sp-btn sp-btn--primary" onClick={() => setStep('often')}>
              Continue
            </button>
            <button type="button" className="sp-btn sp-btn--text" onClick={() => setStep('what')}>
              Back
            </button>
          </div>
        </>
      )}

      {step === 'often' && (
        <>
          <h1 className="title-lg em-q">How often do you expect payments from {first}?</h1>
          <ChoiceGroup
            label="How often?"
            value={often}
            onChange={setOften}
            choices={[
              { value: 'once', label: 'Just this once' },
              { value: 'sometimes', label: 'Every so often' },
              { value: 'regular', label: 'Regularly' },
            ]}
          />
          <p className="caption em-muted" style={{ margin: 0 }}>
            Optional. It helps us notice when a month is slower than usual.
          </p>
          <div className="em-bottom sp-col">
            <button type="button" className="sp-btn sp-btn--primary" onClick={() => finish({ kind: 'work', withheld: withheld === 'yes', frequency: often ?? undefined })}>
              See my split
            </button>
            <button type="button" className="sp-btn sp-btn--text" onClick={() => finish({ kind: 'work', withheld: withheld === 'yes' })}>
              Skip this question
            </button>
          </div>
        </>
      )}

      {step === 'receipt' && (
        <>
          <h1 className="title-lg em-q">
            {payment.status === 'personal' ? `Payment from ${first}` : `Here’s your split for ${money(payment.amount)}`}
          </h1>
          <Receipt p={payment} />
          {(payment.status === 'work' || payment.status === 'unsorted') && <GigCosts p={payment} />}
          <p className="body em-muted" style={{ margin: 0 }}>
            {payment.unsure
              ? 'We counted this as work, to be safe. It’s on your year-end summary so you can check it before you file.'
              : `You’re all set. Payments from ${first} will be ${payment.status === 'personal' ? 'treated as personal' : 'split automatically'} from now on.`}
          </p>
          <div className="em-bottom">
            <button type="button" className="sp-btn sp-btn--primary" style={{ width: '100%' }} onClick={save}>
              Save
            </button>
          </div>
        </>
      )}
    </div>
  );
}
