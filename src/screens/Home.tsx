import { Link } from 'react-router-dom';
import { useStore } from '../data/store';
import { money, money0, monthSummary, setAsideSoFar } from '../lib/money';
import { NeedsCard } from '../components/Needs';
import { Icon, PaymentRow, StackedBar, WhatsThis } from '../components/ui';

export default function Home() {
  const { payments, sources, expenses, events } = useStore();
  const setAside = setAsideSoFar(payments, sources, expenses);
  const month = monthSummary(payments, sources);
  const needs = payments.filter((p) => p.status === 'unsorted').sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew) || b.date.localeCompare(a.date));
  const transfer = events.find((e) => e.kind === 'transfer');
  const recent = [...payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);

  return (
    <div className="em-screen">
      <header className="em-hello">
        <div>
          <h1 className="title-lg" style={{ margin: 0 }}>
            Hi, Maya
          </h1>
          <span className="caption em-muted">Tax year 2026 · November</span>
        </div>
      </header>

      {transfer && (
        <Link to={`/transfer/${transfer.id}`} className="em-notice">
          <span className="sp-listrow__avatar">
            <Icon name="in" size={18} />
          </span>
          <span className="sp-listrow__main">
            <span className="body-strong">New deposit: {money(transfer.amount)} from PayPal</span>
            <span className="caption em-muted">Tap to check whether it’s new income</span>
          </span>
          <Icon name="chevron" size={18} />
        </Link>
      )}

      {needs.length > 0 ? (
        <NeedsCard needs={needs} />
      ) : (
        <div className="sp-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, color: 'var(--yours)' }}>
          <Icon name="check" size={20} />
          <span className="body-strong">All payments are sorted.</span>
        </div>
      )}

      <section className="sp-card">
        <span className="sp-card__label">Keep for April 2027 taxes</span>
        <span className="display sp-num">{money0(setAside)}</span>
        <span className="em-covered">
          <Icon name="check" size={18} /> Covers everything you’ve earned so far
        </span>
        <div className="em-split">
          <WhatsThis>
            Your gig money comes in with no taxes taken out, so this is how much of it to keep for taxes. It goes up when you get paid and down when
            you log expenses. It’s a number to aim for, not a balance: we don’t hold or move your money, and we can’t see what you spend.
          </WhatsThis>
          <Link to="/you/summary" className="label em-link">
            Year-end summary ›
          </Link>
        </div>
      </section>

      <section className="sp-card">
        <div className="em-split">
          <span className="sp-card__label">This month</span>
          <span className="caption em-muted">November</span>
        </div>
        <div className="em-baseline">
          <span className="headline sp-num">{money(month.total)}</span>
          <span className="body em-muted">earned</span>
        </div>
        <StackedBar
          parts={[
            { key: 'pay', label: 'Paycheck (taxes already taken out)', value: month.paycheck, cls: 'sp-seg--paycheck', to: '/you/sources/bar' },
            { key: 'yours', label: 'Gigs, yours after taxes', value: month.gigsYours, cls: 'sp-seg--yours', to: '/you/sources/music' },
            { key: 'tax', label: 'Gigs, set aside for taxes', value: month.gigsSetAside, cls: 'sp-seg--tax', to: '/you/sources/music' },
          ]}
        />
      </section>

      <section>
        <div className="em-split" style={{ alignItems: 'baseline' }}>
          <h2 className="title" style={{ margin: 0 }}>
            Recent activity
          </h2>
          <Link to="/activity" className="label em-link">
            See all
          </Link>
        </div>
        {recent.map((p) => (
          <PaymentRow key={p.id} p={p} />
        ))}
      </section>
    </div>
  );
}
