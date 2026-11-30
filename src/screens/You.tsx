import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../data/store';
import type { CoverPlan } from '../data/types';
import { estimateOwed, money, money0, PLATFORM_LABEL, round, SET_ASIDE_RATE, setAsideSoFar, shortDate, sum, yearSummary } from '../lib/money';
import { ChoiceGroup, EXPENSE_LABEL, EXPENSE_TAX_LINE, Icon, ProgressBar, StackedBar, TopBar, WhatsThis } from '../components/ui';

function Row({ to, title, sub, onClick }: { to?: string; title: string; sub?: string; onClick?: () => void }) {
  const inner = (
    <>
      <span className="sp-listrow__main">
        <span className="body-strong">{title}</span>
        {sub && <span className="sp-listrow__sub">{sub}</span>}
      </span>
      <Icon name="chevron" size={18} />
    </>
  );
  return to ? (
    <Link to={to} className="em-row">
      {inner}
    </Link>
  ) : (
    <button type="button" className="em-row" onClick={onClick}>
      {inner}
    </button>
  );
}

export default function You() {
  const { sources, clients, coverPlan, showToast, simulateJordan, simulateRepeat, simulateTransfer, resetDemo } = useStore();
  const navigate = useNavigate();
  const count = (id: string) => clients.filter((c) => c.sourceId === id).length;
  const PLAN: Record<CoverPlan, string> = {
    withholding: 'Extra withholding at my bar job',
    'pay-as-you-go': 'Paying the IRS as I go',
    savings: 'Moving it to savings',
    track: 'Just keeping track',
  };
  return (
    <div className="em-screen">
      <div className="sp-row" style={{ gap: 12 }}>
        <span className="sp-listrow__avatar" style={{ width: 48, height: 48, fontSize: 16 }}>
          M
        </span>
        <span className="sp-col" style={{ gap: 2 }}>
          <h1 className="title-lg" style={{ margin: 0 }}>
            Maya
          </h1>
          <span className="caption em-muted">California · Single filer</span>
        </span>
      </div>

      <h2 className="em-section">Your income and taxes</h2>
      <section className="sp-card em-list">
        <span className="sp-card__label" style={{ padding: '8px 0 2px' }}>
          Income sources
        </span>
        {sources.map((s) => (
          <Row
            key={s.id}
            to={`/you/sources/${s.id}`}
            title={s.name}
            sub={
              s.taxType === 'paycheck'
                ? `Paycheck · ${s.rhythm}`
                : s.taxType === 'self-employed'
                  ? `Self-employed · ${count(s.id)} clients · new clients join here`
                  : `Not income · ${count(s.id)} people`
            }
          />
        ))}
        <button type="button" className="sp-btn sp-btn--text em-left" onClick={() => showToast('Renaming and splitting groups isn’t part of this prototype yet.')}>
          Rename or split groups
        </button>
      </section>
      <section className="sp-card em-list">
        <Row to="/you/tax-setup" title="Tax setup" sub={coverPlan ? PLAN[coverPlan] : 'Choose how to cover your gig taxes'} />
        <Row to="/you/summary" title="Year-end tax summary" sub="Totals for 2026, ready to export" />
      </section>

      <h2 className="em-section">Settings</h2>
      <section className="sp-card em-list">
        <Row title="Accounts and privacy" sub="PayPal connected, read-only" onClick={() => showToast('Read-only: we can see deposits, never move money. No SSN needed.')} />
        <Row title="Notifications" sub="New payments and weekly Needs a look reminders" onClick={() => showToast('Notification settings aren’t part of this prototype yet.')} />
      </section>

      <h2 className="em-section">Prototype demo</h2>
      <section className="sp-card em-list">
        <Row
          title="Send the $85 payment from Jordan Lee"
          sub="Starts Flow 1 from Needs a look on Home"
          onClick={() => {
            simulateJordan();
            navigate('/');
          }}
        />
        <Row
          title="Jordan pays you again"
          sub="After you said Yes for Jordan, it’s sorted automatically"
          onClick={() => {
            simulateRepeat();
            navigate('/');
          }}
        />
        <Row
          title="Send a PayPal transfer to the bank"
          sub="Shows the transfer check"
          onClick={() => {
            simulateTransfer();
            navigate('/');
          }}
        />
        <Row
          title="Reset demo data"
          sub="Back to the start for the next tester"
          onClick={() => {
            resetDemo();
            navigate('/');
          }}
        />
      </section>
    </div>
  );
}

export function SourceDetail() {
  const { sourceId } = useParams();
  const { sources, clients, payments, showToast } = useStore();
  const [q, setQ] = useState('');
  const [showAll, setShowAll] = useState(false);
  const s = sources.find((x) => x.id === sourceId);
  if (!s) return null;
  const total = (name: string) => sum(payments.filter((p) => p.name === name && p.sourceId === s.id).map((p) => p.amount));
  const lastPaid = (name: string) => payments.filter((p) => p.name === name).map((p) => p.date).sort().pop();
  const list = clients
    .filter((c) => c.sourceId === s.id)
    .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (lastPaid(b.name) ?? '').localeCompare(lastPaid(a.name) ?? ''));
  const shown = showAll || q ? list : list.slice(0, 5);
  const yearTotal = sum(payments.filter((p) => p.sourceId === s.id).map((p) => p.amount));
  const TAX = { paycheck: 'Paycheck (taxes taken out)', 'self-employed': 'Self-employed (nothing taken out)', personal: 'Not income' };

  return (
    <div className="em-screen">
      <TopBar back={true} />
      <div className="em-split" style={{ alignItems: 'baseline' }}>
        <h1 className="title-lg" style={{ margin: 0 }}>
          {s.name}
        </h1>
        <button type="button" className="sp-btn sp-btn--text" onClick={() => showToast('Renaming and splitting groups isn’t part of this prototype yet.')}>
          Rename or split
        </button>
      </div>
      <span className="body em-muted">
        {money(yearTotal)} this month · {list.length} {s.taxType === 'personal' ? 'people' : 'clients'}
      </span>

      <section className="sp-card em-list">
        <div className="em-split em-rowline">
          <span className="sp-col" style={{ gap: 2 }}>
            <span className="caption em-muted">Tax type</span>
            <span className="body-strong">{TAX[s.taxType]}</span>
          </span>
        </div>
        {s.taxType === 'self-employed' && (
          <div className="em-split em-rowline">
            <span className="sp-col" style={{ gap: 2 }}>
              <span className="caption em-muted">Set aside from each payment</span>
              <span className="body-strong">{Math.round(SET_ASIDE_RATE * 100)}% of profit (estimate)</span>
            </span>
            <Link to="/you/tax-setup" className="label em-link">
              Why?
            </Link>
          </div>
        )}
        <div className="em-split em-rowline" style={{ borderBottom: 'none' }}>
          <span className="sp-col" style={{ gap: 2 }}>
            <span className="caption em-muted">New payments from these {s.taxType === 'personal' ? 'people' : 'clients'}</span>
            <span className="body-strong">{s.taxType === 'personal' ? 'Not counted as income' : 'Split automatically'}</span>
          </span>
        </div>
        {s.id === 'music' && (
          <div className="em-split em-rowline" style={{ borderBottom: 'none', borderTop: '1px solid var(--border)' }}>
            <span className="sp-col" style={{ gap: 2 }}>
              <span className="caption em-muted">New clients</span>
              <span className="body-strong">Join this group automatically</span>
            </span>
            <button type="button" className="sp-btn sp-btn--text" onClick={() => showToast('Choosing a different default group isn’t part of this prototype yet.')}>
              Change
            </button>
          </div>
        )}
      </section>

      <label className="sp-field em-fill">
        <span className="sp-field__box">
          <Icon name="search" size={18} />
          <input type="search" aria-label={`Search ${s.name}`} placeholder={`Search ${s.taxType === 'personal' ? 'people' : 'clients'}`} value={q} onChange={(e) => setQ(e.target.value)} />
        </span>
      </label>
      <section>
        {shown.map((c) => (
          <div key={c.id} className="sp-listrow">
            <span className="sp-listrow__avatar">{c.name[0]}</span>
            <span className="sp-listrow__main">
              <span className="sp-listrow__title">{c.name}</span>
              <span className="sp-listrow__sub">
                {PLATFORM_LABEL[c.platform]}
                {lastPaid(c.name) ? ` · last paid ${shortDate(lastPaid(c.name)!)}` : ''}
              </span>
            </span>
            <span className="body sp-num">{total(c.name) ? money(total(c.name)) : ''}</span>
          </div>
        ))}
        {!showAll && !q && list.length > 5 && (
          <button type="button" className="sp-btn sp-btn--text em-left" onClick={() => setShowAll(true)}>
            Show all {list.length}
          </button>
        )}
      </section>
      {s.taxType === 'self-employed' && (
        <p className="caption em-muted" style={{ margin: 0 }}>
          New clients join this group automatically and follow its rules. Split it if you want to see kinds of work separately.
        </p>
      )}
    </div>
  );
}

export function TaxSetup() {
  const { coverPlan, setCoverPlan, payments, sources, expenses, showToast } = useStore();
  const estimate = estimateOwed(payments, sources, expenses);
  const keep = setAsideSoFar(payments, sources, expenses);
  const perPaycheck = Math.round(estimate / 26 / 5) * 5 + 5;
  return (
    <div className="em-screen">
      <TopBar back={true} />
      <h1 className="title-lg" style={{ margin: 0 }}>
        Tax setup
      </h1>
      <section className="sp-card">
        <span className="sp-card__label">Planning for 2026</span>
        <div className="em-split">
          <span className="body">Set aside so far</span>
          <span className="body-strong sp-num">{money0(keep)}</span>
        </div>
        <div className="em-split">
          <span className="body">Estimated for the year</span>
          <span className="body sp-num">about {money0(estimate)}</span>
        </div>
        <ProgressBar value={keep} max={estimate} label="of the year estimate" />
        <WhatsThis>
          The estimate adds the rest of the year at your average month. It helps you plan how to pay, like how much extra your bar job could withhold.
          It isn’t money you owe yet.
        </WhatsThis>
      </section>
      <section className="sp-card sp-card--review" style={{ color: 'var(--ink)' }}>
        <span className="body">
          You’ll likely owe <strong>more than $1,000</strong> in April after what your bar job takes out. When that happens, the IRS usually expects some of it
          paid during the year.
        </span>
        <WhatsThis>
          These are called estimated tax payments. Extra withholding from a paycheck counts toward them too, which is why that option is first. This is an
          estimate, not tax advice.
        </WhatsThis>
      </section>
      <h2 className="title" style={{ margin: 0 }}>
        How do you want to cover your gig taxes?
      </h2>
      <ChoiceGroup
        label="How do you want to cover your gig taxes?"
        value={coverPlan}
        onChange={(v) => {
          setCoverPlan(v);
          showToast('Saved.');
        }}
        choices={[
          { value: 'withholding', label: 'Have my bar job take out a little extra', hint: `About ${money0(perPaycheck)} more per paycheck (estimate). You update your W-4 with your employer. No second account needed.` },
          { value: 'pay-as-you-go', label: 'Pay the IRS as I go', hint: 'We remind you when payments are due' },
          { value: 'savings', label: 'Move it to a savings account', hint: 'We tell you how much to move after each payment' },
          { value: 'track', label: 'Just keep track for me', hint: 'The money stays in your account. Home shows how much to set aside.' },
        ]}
      />
      <a className="label em-link" href="https://www.irs.gov/individuals/tax-withholding-estimator" target="_blank" rel="noreferrer">
        Check with the IRS withholding estimator ↗
      </a>
      <section className="sp-card em-list">
        <div className="em-split em-rowline">
          <span className="sp-col" style={{ gap: 2 }}>
            <span className="caption em-muted">Set-aside rate for gigs</span>
            <span className="body-strong">{Math.round(SET_ASIDE_RATE * 100)}% of profit (estimate)</span>
          </span>
        </div>
        <WhatsThis label="How we got this">
          About 15.3% for self-employment tax (Social Security and Medicare) plus a share of federal and California income tax, minus what your bar job already
          withholds. It’s an illustrative estimate for this prototype.
        </WhatsThis>
        <div className="em-split em-rowline" style={{ borderBottom: 'none' }}>
          <span className="sp-col" style={{ gap: 2 }}>
            <span className="caption em-muted">Filing</span>
            <span className="body-strong">California · Single</span>
          </span>
          <button type="button" className="sp-btn sp-btn--text" onClick={() => showToast('Editing filing details isn’t part of this prototype yet.')}>
            Edit
          </button>
        </div>
      </section>
      <span className="caption em-muted">Estimates only, not tax advice.</span>
    </div>
  );
}

export function YearSummary() {
  const { payments, expenses, sources, showToast } = useStore();
  const y = yearSummary(payments, expenses, sources);
  const estimate = estimateOwed(payments, sources, expenses);
  const setAside = setAsideSoFar(payments, sources, expenses);
  const unsure = payments.filter((p) => p.unsure && p.status === 'work');
  const unchecked = payments.filter((p) => p.status === 'unsorted').length;
  // Expenses and gig costs added up by the tax-form line they count toward.
  const lineOf = (c: string) => EXPENSE_TAX_LINE[c].replace(/ \(.*\)$/, '');
  const rows: Array<{ line: string; label: string; amount: number }> = [
    ...expenses.map((e) => ({ line: lineOf(e.category), label: EXPENSE_LABEL[e.category], amount: e.amount })),
    ...payments
      .filter((p) => p.status === 'work')
      .flatMap((p) => p.gigCosts.map((g) => ({ line: lineOf(g.category === 'travel' ? 'car' : 'other'), label: 'Gig costs', amount: g.amount }))),
  ];
  const byLine = Object.values(
    rows.reduce<Record<string, { line: string; from: string[]; total: number }>>((acc, r) => {
      const x = (acc[r.line] ||= { line: r.line, from: [], total: 0 });
      if (!x.from.includes(r.label)) x.from.push(r.label);
      x.total = Math.round((x.total + r.amount) * 100) / 100;
      return acc;
    }, {}),
  ).sort((a, b) => b.total - a.total);
  return (
    <div className="em-screen">
      <TopBar back={true} />
      <div className="sp-col" style={{ gap: 4 }}>
        <h1 className="title-lg" style={{ margin: 0 }}>
          2026 tax summary
        </h1>
        <span className="body em-muted">Jan 1 – Nov 30 · updates as payments come in</span>
      </div>
      <section className="sp-card">
        <span className="sp-card__label">Income so far</span>
        <span className="headline sp-num">{money0(y.paycheck + y.gigIncome)}</span>
        <StackedBar
          parts={[
            { key: 'pay', label: 'Bar job (taxes already taken out)', value: y.paycheck, cls: 'sp-seg--paycheck', to: '/you/sources/bar' },
            { key: 'rest', label: 'Gigs, the rest', value: round(y.gigIncome - setAside), cls: 'sp-seg--yours', to: '/you/sources/music' },
            { key: 'keep', label: 'Gigs, set aside for taxes', value: setAside, cls: 'sp-seg--tax', to: '/you/sources/music' },
          ]}
        />
      </section>

      <section className="sp-card">
        <span className="sp-card__label">Who covers the taxes</span>
        <table className="sp-table em-taxtable">
          <thead>
            <tr>
              <th>Source</th>
              <th className="num">Income</th>
              <th className="num">Taxes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <span className="em-srcname">
                  <i className="em-dot sp-seg--paycheck" />
                  Bar job
                </span>
                <span className="caption em-muted">Paycheck</span>
              </td>
              <td className="num">{money0(y.paycheck)}</td>
              <td className="num">
                <span className="em-taxnote">Taken out</span>
              </td>
            </tr>
            <tr>
              <td>
                <span className="em-srcname">
                  <i className="em-dot sp-seg--yours" />
                  Music gigs
                </span>
                <span className="caption em-muted">Self-employed</span>
              </td>
              <td className="num">{money0(y.gigIncome)}</td>
              <td className="num">
                <span className="em-taxpill">{money0(setAside)} set aside</span>
              </td>
            </tr>
          </tbody>
        </table>
        <span className="caption em-muted">Only your gigs need money set aside. Your bar job already takes taxes out of each paycheck.</span>
        {y.personal > 0 && (
          <Link to="/activity?filter=not-income" className="caption em-link" style={{ alignSelf: 'flex-start' }}>
            Not counted: {money0(y.personal)} in personal payments ›
          </Link>
        )}
        {unchecked > 0 && (
          <Link to="/activity?filter=needs" className="caption em-link" style={{ alignSelf: 'flex-start' }}>
            Not included yet: {unchecked} {unchecked === 1 ? 'payment' : 'payments'} to check ›
          </Link>
        )}
      </section>

      <section className="sp-card">
        <span className="sp-card__label">Music gigs, self-employed</span>
        <div className="sp-receipt">
          <div className="sp-receipt__line">
            <span>Income</span>
            <span className="sp-num">{money0(y.gigIncome)}</span>
          </div>
          <div className="sp-receipt__line sp-receipt__line--muted">
            <span>App fees</span>
            <span className="sp-num">−{money0(y.fees)}</span>
          </div>
          <div className="sp-receipt__line sp-receipt__line--muted">
            <span>Work expenses</span>
            <span className="sp-num">−{money0(y.workCosts)}</span>
          </div>
          <div className="sp-receipt__line sp-receipt__line--sub">
            <span>Profit</span>
            <span className="sp-num">{money0(y.profit)}</span>
          </div>
          <div className="sp-receipt__line em-taxline">
            <span>Set aside for taxes</span>
            <span className="sp-num">{money0(setAside)}</span>
          </div>
        </div>
        <span className="caption em-muted">Estimated for the full year: about {money0(estimate)}</span>
      </section>

      <section className="sp-card">
        <span className="sp-card__label">Music gigs · work expenses by tax category</span>
        <table className="sp-table em-taxtable">
          <thead>
            <tr>
              <th>On your tax form</th>
              <th className="num">Total</th>
            </tr>
          </thead>
          <tbody>
            {byLine.map((r) => (
              <tr key={r.line}>
                <td>
                  <span className="em-srcname">{r.line}</span>
                  <span className="caption em-muted">{r.from.join(', ')}</span>
                </td>
                <td className="num">{money(r.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>All work expenses</td>
              <td className="num">{money(sum(byLine.map((r) => r.total)))}</td>
            </tr>
          </tfoot>
        </table>
        <span className="caption em-muted">These go on the expense lines of Schedule C, the self-employment part of your tax return. It’s one form per kind of business, not per gig, so all your music work goes on this one.</span>
      </section>

      {unsure.length > 0 && (
        <section className="sp-card em-needs">
          <span className="sp-col" style={{ gap: 2 }}>
            <span className="title">Check before you file</span>
            <span className="caption">
              You weren’t sure about {unsure.length === 1 ? 'this payment' : `these ${unsure.length}`}, so {money(sum(unsure.map((p) => p.amount)))} is counted as
              work. If any were gifts or paybacks, mark them personal.
            </span>
          </span>
          <div className="em-needlist">
            {unsure.map((p) => (
              <Link key={p.id} to={`/payment/${p.id}`} className="em-needrow">
                <span className="sp-listrow__main">
                  <span className="body-strong">{p.name}</span>
                  <span className="caption em-muted">
                    {shortDate(p.date)}
                    {p.note ? ` · “${p.note}”` : ''}
                  </span>
                </span>
                <span className="body-strong sp-num">{money(p.amount)}</span>
                <Icon name="chevron" size={18} />
              </Link>
            ))}
          </div>
        </section>
      )}
      <span className="caption em-muted" style={{ textAlign: 'center' }}>
        Estimates only. This summary doesn’t file your taxes.
      </span>
      <div className="em-two">
        <button type="button" className="sp-btn sp-btn--secondary" onClick={() => showToast('Export isn’t part of this prototype yet.')}>
          Export PDF
        </button>
        <button type="button" className="sp-btn sp-btn--primary" onClick={() => showToast('Export isn’t part of this prototype yet.')}>
          Export spreadsheet
        </button>
      </div>
    </div>
  );
}
