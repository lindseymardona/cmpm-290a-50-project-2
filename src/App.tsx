/** App shell: phone frame, routes, bottom tabs, the Add sheet and toasts. */
import { useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Icon, TabBar, Toast } from './components/ui';
import Activity from './screens/Activity';
import { AddIncome, ExpenseEntry, TransferCheck } from './screens/Add';
import Home from './screens/Home';
import Intake from './screens/Intake';
import PaymentDetail from './screens/PaymentDetail';
import You, { SourceDetail, TaxSetup, YearSummary } from './screens/You';

function AddSheet({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const go = (to: string) => {
    onClose();
    navigate(to);
  };
  return (
    <div className="em-scrim" onClick={onClose}>
      <div className="em-sheet" role="dialog" aria-modal="true" aria-label="Add" onClick={(e) => e.stopPropagation()}>
        <span className="em-grabber" aria-hidden="true" />
        <h2 className="title" style={{ margin: '4px 0 0' }}>
          Add
        </h2>
        <button ref={first} type="button" className="sp-choice" onClick={() => go('/add/income')}>
          <span className="em-sheetopt">
            <span className="sp-listrow__avatar" style={{ background: 'var(--yours-soft)', color: 'var(--yours)' }}>
              <Icon name="in" size={18} />
            </span>
            <span className="sp-col" style={{ gap: 2 }}>
              <span className="body-strong">Income</span>
              <span className="caption em-muted">A payment you received, including cash</span>
            </span>
          </span>
        </button>
        <button type="button" className="sp-choice" onClick={() => go('/add/expense')}>
          <span className="em-sheetopt">
            <span className="sp-listrow__avatar" style={{ background: 'var(--tax-soft)', color: 'var(--tax)' }}>
              <Icon name="out" size={18} />
            </span>
            <span className="sp-col" style={{ gap: 2 }}>
              <span className="body-strong">Expense</span>
              <span className="caption em-muted">Something you bought for work, like gear or software</span>
            </span>
          </span>
        </button>
        <button type="button" className="sp-btn sp-btn--text" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const [adding, setAdding] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const showTabs = pathname === '/' || pathname.startsWith('/activity') || pathname.startsWith('/you');

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="em-stage">
      <div className="em-phone">
        <div ref={scroller} className={`em-scroll ${showTabs ? 'has-tabs' : ''}`}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/activity" element={<Activity />} />
            <Route path="/payment/:id" element={<PaymentDetail />} />
            <Route path="/intake/:paymentId" element={<Intake />} />
            <Route path="/you" element={<You />} />
            <Route path="/you/sources/:sourceId" element={<SourceDetail />} />
            <Route path="/you/tax-setup" element={<TaxSetup />} />
            <Route path="/you/summary" element={<YearSummary />} />
            <Route path="/add/income" element={<AddIncome />} />
            <Route path="/add/expense" element={<ExpenseEntry />} />
            <Route path="/transfer/:eventId" element={<TransferCheck />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        {showTabs && <TabBar onAdd={() => setAdding(true)} />}
        {adding && <AddSheet onClose={() => setAdding(false)} />}
        <Toast />
      </div>
    </div>
  );
}
