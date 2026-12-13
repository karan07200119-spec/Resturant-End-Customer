import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Receipt, CreditCard, Lock, HandCoins, AlertTriangle, ChevronLeft } from 'lucide-react';
import { getMyBill, startOnlinePay, verifyOnlinePay, applyPromo, releaseBill } from '../services/customerService';
import { useRealtime } from '../context/RealtimeContext';
import { useSession } from '../context/SessionContext';
import { useToast } from '../context/ToastContext';
import useBase from '../hooks/useBase';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import BillView from '../components/BillView';
import { apiError } from '../utils/apiResponse';
import { formatCurrency } from '../utils/format';

let sdk;
const loadCheckout = () => {
  if (window.Razorpay) return Promise.resolve();
  sdk ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve; s.onerror = () => { sdk = null; reject(new Error('Could not load the payment window. Check your connection.')); };
    document.body.appendChild(s);
  });
  return sdk;
};

export default function BillPage() {
  const nav = useNavigate();
  const base = useBase();
  const toast = useToast();
  const { subscribe, reconnects } = useRealtime();
  const { session } = useSession();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [applying, setApplying] = useState(false);
  const usePromo = async () => {
    setApplying(true);
    try { const r = await applyPromo(code); toast.success(`${r.name} applied.`); setCode(''); load(); } catch (e) { toast.error(apiError(e)); } finally { setApplying(false); }
  };

  const load = useCallback(async () => {
    try { setData(await getMyBill()); setError(''); } catch (e) { setError(apiError(e)); }
  }, []);

  useEffect(() => { load(); }, [load, reconnects]);
  useEffect(() => {
    const offs = ['bill:generated', 'bill:updated', 'bill:voided', 'order:updated'].map((ev) => subscribe(ev, load));
    return () => offs.forEach((f) => f());
  }, [subscribe, load]);

  const reopen = async () => {
    try { await releaseBill(); toast.success('You can add more dishes now.'); nav(`${base}/menu`); } catch (e) { toast.error(apiError(e)); load(); }
  };

  const pay = async () => {
    setBusy(true);
    try {
      await loadCheckout();
      const o = await startOnlinePay();
      const rzp = new window.Razorpay({
        key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency, name: o.name, description: o.description, prefill: o.prefill,
        theme: { color: '#111827' },
        modal: { ondismiss: () => { setBusy(false); load(); } },
        handler: async (r) => {
          try { await verifyOnlinePay(r); toast.success('Payment received. Thank you!'); } catch (e) { toast.error(apiError(e)); load(); } finally { setBusy(false); }
        },
      });
      rzp.on('payment.failed', (r) => { toast.error(r?.error?.description || 'Payment failed. You can try again.'); setBusy(false); });
      rzp.open();
    } catch (e) { toast.error(apiError(e)); setBusy(false); load(); }
  };

  const bill = data?.bill;
  const est = data?.estimate;
  return (
    <>
      <PageHeader title="Bill" subtitle={`Table ${session.session.table}`} right={<button type="button" className="iconbtn" onClick={() => nav(`${base}/orders`)} aria-label="Back"><ChevronLeft size={18} /></button>} />
      <div className="billpage">
        {error && <div className="notice notice--danger"><AlertTriangle size={16} /> {error}</div>}
        {!data && !error && <div className="skel skel--card" />}

        {bill && (
          <>
            <BillView bill={bill} />
            {bill.status === 'open' && bill.due > 0 && (
              <>
                {data.onlineEnabled
                  ? <Button size="lg" block icon={CreditCard} loading={busy} onClick={pay}>Pay {formatCurrency(bill.due)} online</Button>
                  : null}
                <div className="notice notice--ok"><HandCoins size={16} /> Prefer cash or card? Tell your waiter and pay at the table or counter.</div>
                {bill.selfCheckout && !bill.paid && <Button size="lg" variant="soft" block onClick={reopen}>I want to order more</Button>}
              </>
            )}
          </>
        )}

        {!bill && est && (
          <>
            {data.locked && <div className="notice notice--ok"><Lock size={16} /> Your bill is being prepared. New orders are paused for a moment.</div>}
            {session.session.status !== 'closed' && (
              <div className="promo">
                <input className="promo__input" placeholder="Have a promo code?" maxLength={20} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} aria-label="Promo code" />
                <Button variant="soft" loading={applying} disabled={code.trim().length < 3} onClick={usePromo}>Apply</Button>
              </div>
            )}
            <section className="invoice">
              <div className="bill__row"><span>Item total</span><span>{formatCurrency(est.subtotal)}</span></div>
              {est.offer?.amount > 0 && <div className="bill__row"><span>Offer: {est.offer.name}</span><span>− {formatCurrency(est.offer.amount)}</span></div>}
              {est.tax > 0 && <div className="bill__row"><span>GST</span><span>{formatCurrency(est.tax)}</span></div>}
              <div className="bill__row bill__row--total"><span>Estimated total</span><span>{formatCurrency(est.total)}</span></div>
            </section>
            {est.pendingCount > 0 && <div className="notice notice--danger"><AlertTriangle size={16} /> {est.pendingCount} order{est.pendingCount === 1 ? ' is' : 's are'} still waiting for the kitchen and not included. You can wait, or cancel from My orders.</div>}
            {data.onlineEnabled && est.total > 0 && (
              <>
                <Button size="lg" block icon={CreditCard} loading={busy} disabled={est.openCount > 0} onClick={pay}>Pay {formatCurrency(est.total)} now</Button>
                <p className="hint">{est.openCount > 0 ? 'You can pay here once all your orders are served.' : 'Paying closes your table. No need to wait for a waiter.'}</p>
              </>
            )}
            {!data.onlineEnabled && <p className="hint">The final bill, with any discount, is prepared by the restaurant. You will see it here the moment it is ready.</p>}
            <Button size="lg" variant="soft" block icon={Receipt} onClick={() => nav(`${base}/help`)}>Ask a waiter for the bill</Button>
          </>
        )}
      </div>
    </>
  );
}
