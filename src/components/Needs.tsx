/** Needs a look: everything not sorted yet. Each item counts as work until sorted, so money is set aside to be safe. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../data/store';
import type { Payment } from '../data/types';
import { shortName, guessKind, guessWord, initials, money, PLATFORM_LABEL, round, setAsideIfWork, shortDate } from '../lib/money';
import { Icon } from './ui';

export const openPath = (p: Payment) => `/payment/${p.id}`;
const plural = (n: number) => (n === 1 ? '1 payment needs' : `${n} payments need`);

function NewTag() {
  return <span className="em-newtag">New</span>;
}

/** Home: the to-do card. One payment opens on its own; several go to the quick list in one tap. */
export function NeedsCard({ needs }: { needs: Payment[] }) {
  const [top] = needs;
  const many = needs.length > 1;
  const names = needs.slice(0, 3).map((p) => shortName(p.name));
  return (
    <section className="sp-card em-needs" aria-labelledby="needs-title">
      <span className="sp-col" style={{ gap: 2 }}>
        <h2 id="needs-title" className="title" style={{ margin: 0 }}>
          {plural(needs.length)} a look
        </h2>
        <span className="caption">
          {many ? 'We guessed from each note. Check them to add them to your totals.' : 'We guessed from the note. Check it to add it to your totals.'}
        </span>
      </span>
      {many ? (
        <>
          <div className="em-needpeople">
            <span className="em-avatars" aria-hidden="true">
              {needs.slice(0, 3).map((p) => (
                <span key={p.id} className="sp-listrow__avatar">
                  {initials(p.name) || '$'}
                </span>
              ))}
            </span>
            <span className="caption em-muted">
              {names.join(', ')}
              {needs.length > 3 ? ` and ${needs.length - 3} more` : ''}
              {needs.some((p) => p.isNew) ? ` · ${needs.filter((p) => p.isNew).length} new` : ''}
            </span>
          </div>
          <Link to="/activity?filter=needs" state={{ from: 'home' }} className="sp-btn sp-btn--primary em-needsgo">
            Sort {needs.length} payments
          </Link>
        </>
      ) : (
        <Link to={openPath(top)} className="em-needrow">
          <span className="sp-listrow__avatar">{initials(top.name) || '$'}</span>
          <span className="sp-listrow__main">
            <span className="body-strong">
              {top.name} {top.isNew && <NewTag />}
            </span>
            <span className="caption em-muted">{top.isNew ? 'Tap to see how much is yours' : `${PLATFORM_LABEL[top.platform]}${top.note ? ` · “${top.note}”` : ''}`}</span>
          </span>
          <span className="body-strong sp-num">{money(top.amount)}</span>
          <Icon name="chevron" size={18} />
        </Link>
      )}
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

/** Activity → Needs a look: the app guesses from the note. One tap approves the guess; Change opens the payment page to fix it. */
/** Split a note so the word the guess came from can be highlighted. */
function notePieces(note: string, word: string | null): Array<{ text: string; hit: boolean }> {
  if (!word) return [{ text: note, hit: false }];
  const i = note.toLowerCase().indexOf(word.toLowerCase());
  if (i < 0) return [{ text: note, hit: false }];
  return [
    { text: note.slice(0, i), hit: false },
    { text: note.slice(i, i + word.length), hit: true },
    { text: note.slice(i + word.length), hit: false },
  ].filter((x) => x.text);
}

export function SortCard({ p }: { p: Payment }) {
  const { resolvePayment, showToast } = useStore();
  const guess = guessKind(p.note);
  const word = guessWord(p.note);
  const ifWork = setAsideIfWork(p);
  const kind = guess ?? 'work';
  const first = shortName(p.name);
  // After "Looks right", ask once whether to sort this person's future payments the same way.
  const [asking, setAsking] = useState(false);

  const approve = (remember: boolean) => {
    const moved = resolvePayment(p.id, kind, remember);
    if (guess === 'personal') showToast(moved > 0 ? `Marked personal. ${money(moved)} less to set aside.` : 'Marked personal. Not counted as income.');
    else showToast(moved < 0 ? `Sorted as work. Added ${money(-moved)} to your set-aside.` : 'Sorted as work.');
  };

  return (
    <article className="sp-card em-sortcard" aria-label={`${p.name}, ${money(p.amount)}`}>
      <Link to={openPath(p)} className="em-sorthead" aria-label={`${p.name}, ${money(p.amount)}: see the full split`}>
        <span className="sp-listrow__avatar">{initials(p.name) || '$'}</span>
        <span className="sp-listrow__main">
          <span className="body-strong">
            {p.name} {p.isNew && <NewTag />}
          </span>
          <span className="caption em-muted">
            {PLATFORM_LABEL[p.platform]} · {shortDate(p.date)}
            {p.note && (
              <>
                {' · “'}
                {notePieces(p.note, word).map((piece, i) =>
                  piece.hit ? (
                    <mark key={i} className={`em-noteword em-noteword--${guess}`}>
                      {piece.text}
                    </mark>
                  ) : (
                    <span key={i}>{piece.text}</span>
                  ),
                )}
                {'”'}
              </>
            )}
          </span>
        </span>
        <span className="body-strong sp-num">{money(p.amount)}</span>
      </Link>

      <div className="em-guess">
        {guess === 'personal' ? (
          <span className="em-guesspill em-guesspill--personal">
            <Icon name="personal" size={14} /> Personal
          </span>
        ) : guess === 'work' ? (
          <span className="em-guesspill em-guesspill--work">
            <Icon name="work" size={14} /> Work
          </span>
        ) : (
          <span className="em-guesspill em-guesspill--unsure">
            <Icon name="unsure" size={14} /> Not sure
          </span>
        )}
        <span className="em-moneyline">
          {guess === 'personal' ? (
            <>
              <strong className="em-yours">All {money(p.amount)} yours</strong> · nothing set aside
            </>
          ) : (
            <>
              {!guess && 'If work: '}
              <strong className="em-taxamt">{money(ifWork)}</strong> set aside · <strong className="em-yours">{money(round(p.amount - p.fee - ifWork))}</strong> yours
            </>
          )}
        </span>
      </div>

      {!asking ? (
        <div className="em-two">
          <button type="button" className="em-softbtn em-softbtn--filled" onClick={() => setAsking(true)}>
            <Icon name="check" size={16} />
            {guess ? 'Looks right' : 'It’s work'}
          </button>
          <Link to={openPath(p)} className="em-softbtn">
            Change
          </Link>
        </div>
      ) : (
        <div className="em-reveal" key="remember">
          <span className="sp-col" style={{ gap: 2 }}>
            <span className="body-strong">Got it, that’s {kind}.</span>
            <span className="body">Sort future payments from {first} this way too?</span>
          </span>
          <div className="em-two">
            <button type="button" className="em-softbtn em-softbtn--filled" onClick={() => approve(true)}>
              Yes
            </button>
            <button type="button" className="em-softbtn" onClick={() => approve(false)}>
              Just this once
            </button>
          </div>
          <button type="button" className="sp-btn sp-btn--text em-left" onClick={() => setAsking(false)}>
            Back
          </button>
        </div>
      )}
    </article>
  );
}
