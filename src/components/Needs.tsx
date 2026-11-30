/** Needs a look: everything not sorted yet. Each item counts as work until sorted, so money is set aside to be safe. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../data/store';
import type { Payment } from '../data/types';
import { initials, money, PLATFORM_LABEL, setAsideFor, shortDate } from '../lib/money';
import { Icon } from './ui';

export const openPath = (p: Payment) => (p.isNew ? `/intake/${p.id}` : `/payment/${p.id}`);
const plural = (n: number) => (n === 1 ? '1 payment needs' : `${n} payments need`);

function NewTag() {
  return <span className="em-newtag">New</span>;
}

/** Home: the to-do card. Shows the newest payment to sort, and one link to the rest. */
export function NeedsCard({ needs }: { needs: Payment[] }) {
  const [top, ...rest] = needs;
  return (
    <section className="sp-card em-needs" aria-labelledby="needs-title">
      <span className="sp-col" style={{ gap: 2 }}>
        <h2 id="needs-title" className="title" style={{ margin: 0 }}>
          {plural(needs.length)} a look
        </h2>
        <span className="caption">Counted as work until you sort {needs.length === 1 ? 'it' : 'them'}, to be safe</span>
      </span>
      <div className="em-needlist">
        <Link to={openPath(top)} className="em-needrow">
          <span className="sp-listrow__avatar">{initials(top.name) || '$'}</span>
          <span className="sp-listrow__main">
            <span className="body-strong">
              {top.name} {top.isNew && <NewTag />}
            </span>
            <span className="caption em-muted">
              {top.isNew ? 'Tap to see how much is yours' : `${PLATFORM_LABEL[top.platform]}${top.note ? ` · “${top.note}”` : ''}`}
            </span>
          </span>
          <span className="body-strong sp-num">{money(top.amount)}</span>
          <Icon name="chevron" size={18} />
        </Link>
        {rest.length > 0 && (
          <Link to="/activity?filter=needs" state={{ from: 'home' }} className="em-morerow">
            <span>+ {rest.length} more to sort</span>
            <Icon name="chevron" size={18} />
          </Link>
        )}
      </div>
    </section>
  );
}

/** Activity (other filters): a slim reminder that jumps to Needs a look. */
export function NeedsBanner({ count, onGo }: { count: number; onGo: () => void }) {
  return (
    <div className="em-needsbanner">
      <span className="em-chipcount" aria-hidden="true">
        {count}
      </span>
      <span className="body-strong" style={{ flex: 1 }}>
        {plural(count)} a look
      </span>
      <button type="button" className="sp-btn sp-btn--primary em-smallbtn" onClick={onGo}>
        Sort now
      </button>
    </div>
  );
}

/** Activity → Needs a look: each card stays closed until she chooses to sort it here or answer the intake questions. */
export function SortCard({ p }: { p: Payment }) {
  const { sources, resolvePayment, showToast } = useStore();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<'work' | 'personal' | null>(null);
  const first = p.name.split(' ')[0];

  const finish = (remember: boolean) => {
    if (!kind) return;
    const moved = resolvePayment(p.id, kind, remember);
    if (kind === 'personal') showToast(moved > 0 ? `Marked personal. ${money(moved)} less to keep for taxes.` : 'Marked as personal.');
    else showToast('Sorted as work.');
  };

  return (
    <article className="sp-card em-sortcard" aria-label={`${p.name}, ${money(p.amount)}`}>
      <div className="em-sorthead">
        <span className="sp-listrow__avatar">{initials(p.name) || '$'}</span>
        <span className="sp-listrow__main">
          <span className="body-strong">
            {p.name} {p.isNew && <NewTag />}
          </span>
          <span className="caption em-muted">
            {PLATFORM_LABEL[p.platform]} · {shortDate(p.date)}
            {p.note ? ` · “${p.note}”` : ''}
          </span>
        </span>
        <span className="body-strong sp-num">{money(p.amount)}</span>
      </div>

      {!open ? (
        <>
          <span className="caption em-review">Counted as work for now · {money(setAsideFor(p, sources))} toward taxes</span>
          <div className="em-sortactions">
            <button type="button" className="sp-btn sp-btn--tonal em-smallbtn" onClick={() => setOpen(true)}>
              Sort it
            </button>
            <Link to={`/intake/${p.id}`} className="label em-link">
              Answer a few questions
            </Link>
          </div>
        </>
      ) : !kind ? (
        <>
          <span className="body-strong">What was this for?</span>
          <div className="em-two">
            <button type="button" className="sp-btn sp-btn--secondary" onClick={() => setKind('work')}>
              Work
            </button>
            <button type="button" className="sp-btn sp-btn--secondary" onClick={() => setKind('personal')}>
              Personal, not work
            </button>
          </div>
          <button type="button" className="sp-btn sp-btn--text em-left" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </>
      ) : (
        <>
          <span className="sp-col" style={{ gap: 2 }}>
            <span className="body-strong">Got it, that’s {kind === 'work' ? 'work' : 'personal'}.</span>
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
          <button type="button" className="sp-btn sp-btn--text em-left" onClick={() => setKind(null)}>
            Back
          </button>
        </>
      )}
    </article>
  );
}
