import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Receipt, RefreshCw, Clock, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { sendRequest } from '../services/customerService';
import { useOrders } from '../context/OrdersContext';
import { useSession } from '../context/SessionContext';
import { useToast } from '../context/ToastContext';
import useBase from '../hooks/useBase';
import useCountdown, { mmss } from '../hooks/useCountdown';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Button from '../components/Button';
import Sheet from '../components/Sheet';
import StatusTimeline from '../components/StatusTimeline';
import { STATUS_COPY } from '../config/brand';
import { apiError } from '../utils/apiResponse';
import { flagStore } from '../utils/storage';
import { formatCurrency, formatTime, gstOn, plural } from '../utils/format';

// Counts down to the time the kitchen promised. Falls back to plain text for older orders.
function EtaClock({ order }) {
  const left = useCountdown(order.endsAt);
  const total = (order.etaMinutes || 0) * 60;
  if (left === null) return <div className="eta"><div className="eta__row"><Clock size={16} /><span>Ready in about <strong>{order.etaMinutes} min</strong></span></div></div>;
  const late = left === 0;
  return (
    <div className={`eta ${late ? 'eta--late' : ''}`}>
      <div className="eta__row">
        <Clock size={16} />
        <span>{late ? 'Almost there, thank you for waiting' : 'Ready in about'}</span>
        {!late && <strong className="eta__time">{mmss(left)}</strong>}
      </div>
      {!late && total > 0 && <div className="eta__bar"><span style={{ width: `${Math.min(100, Math.max(0, 100 - (left / total) * 100))}%` }} /></div>}
    </div>
  );
}

function OrderCard({ order, onCancel }) {
  const dead = order.status === 'rejected' || order.status === 'cancelled';
  return (
    <article className={`ocard ocard--${order.status}`}>
      <div className="ocard__head">
        <div><strong>{order.code}</strong><span className="muted"> · {formatTime(order.createdAt)}</span></div>
        <span className={`pill pill--${order.status}`}>{order.status === 'pending' ? 'Received' : order.status}</span>
      </div>

      {dead ? (
        <div className="notice notice--danger"><AlertTriangle size={16} /> <div>{STATUS_COPY[order.status]}{order.rejectReason ? `: ${order.rejectReason}` : '.'}</div></div>
      ) : (
        <>
          <StatusTimeline status={order.status} />
          <p className="ocard__msg">{STATUS_COPY[order.status]}</p>
          {order.status === 'preparing' && order.etaMinutes > 0 && <EtaClock order={order} />}
        </>
      )}

      <ul className="ocard__items">
        {order.items.map((i, idx) => (
          <li key={idx}><span className="ocard__qty">{i.qty}×</span><span>{i.name}{i.note && <em> · {i.note}</em>}</span><span>{formatCurrency(i.price * i.qty)}</span></li>
        ))}
      </ul>
      <div className="ocard__total"><span>Order total</span><strong>{formatCurrency(order.total)}</strong></div>
      {order.status === 'pending' && <Button variant="danger" size="sm" icon={XCircle} onClick={() => onCancel(order)}>Cancel this order</Button>}
    </article>
  );
}

export default function OrdersPage() {
  const { orders, loading, error, reload, cancel, pending, pendingTotal, subtotal, taxRate } = useOrders();
  const { session } = useSession();
  const toast = useToast();
  const navigate = useNavigate();
  const base = useBase();
  const flag = `bill_${session.session.id}`;
  const [asked, setAsked] = useState(() => !!flagStore.read(flag));
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelOne, setCancelOne] = useState(null);   // order the guest is about to cancel
  const [billSheet, setBillSheet] = useState(false);  // "you still have unconfirmed orders" choice

  const tax = gstOn(subtotal, taxRate);

  const refresh = async () => {
    setRefreshing(true);
    const [ok] = await Promise.all([reload(true), new Promise((r) => setTimeout(r, 700))]); // short minimum so the spin is visible
    setRefreshing(false);
    if (ok) toast.show('Orders are up to date', { type: 'success', ms: 1800 });
    else toast.error('Could not refresh. Check your connection.');
  };

  const confirmCancel = async () => {
    setBusy(true);
    try {
      await cancel(cancelOne.id);
      toast.show(`${cancelOne.code} cancelled`, { type: 'success' });
      setCancelOne(null);
    } catch (e) {
      toast.error(apiError(e));
      setCancelOne(null);
      reload(true); // the kitchen may have just accepted it
    } finally {
      setBusy(false);
    }
  };

  const sendBill = async () => {
    await sendRequest('request_bill');
    flagStore.write(flag, true);
    setAsked(true);
    toast.success('Your bill is on its way');
  };

  const requestBill = async () => {
    setBusy(true);
    try { await sendBill(); } catch (e) { toast.error(apiError(e)); } finally { setBusy(false); }
  };

  // Orders the kitchen has not accepted yet are not billed: the guest chooses to wait or cancel them first.
  const startBill = () => (pending.length ? setBillSheet(true) : requestBill());

  const cancelPendingAndBill = async () => {
    setBusy(true);
    try {
      for (const o of pending) await cancel(o.id);
      await sendBill();
      setBillSheet(false);
    } catch (e) {
      toast.error(apiError(e));
      reload(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="My orders"
        subtitle={`Table ${session.session.table}`}
        right={<button type="button" className="iconbtn" onClick={refresh} disabled={refreshing} aria-label="Refresh orders"><RefreshCw size={18} className={refreshing ? 'spin' : ''} /></button>}
      />

      {loading && !orders.length && <div className="skel-list"><div className="skel skel--card" /><div className="skel skel--card" /></div>}
      {error && !orders.length && <EmptyState icon={AlertTriangle} title="Could not load your orders" text={error}><Button onClick={() => reload(false)}>Try again</Button></EmptyState>}

      {!loading && !error && !orders.length && (
        <EmptyState icon={ClipboardList} title="No orders yet" text="When you place an order you can follow it here, step by step.">
          <Button onClick={() => navigate(`${base}/menu`)}>See the menu</Button>
        </EmptyState>
      )}

      <div className="olist">
        {orders.map((o) => <OrderCard key={o.id} order={o} onCancel={setCancelOne} />)}
      </div>

      {subtotal > 0 && (
        <section className="bill bill--card">
          <h2><Receipt size={18} /> Your bill so far</h2>
          <div className="bill__row"><span>Item total</span><span>{formatCurrency(subtotal)}</span></div>
          {taxRate > 0 && <div className="bill__row"><span>GST ({taxRate}%)</span><span>{formatCurrency(tax)}</span></div>}
          <div className="bill__row bill__row--total"><span>Estimated total</span><span>{formatCurrency(subtotal + tax)}</span></div>
          {pending.length > 0 && <p className="hint">{formatCurrency(pendingTotal)} is waiting for the kitchen to confirm and is not included yet.</p>}
          <p className="hint">Cancelled and rejected orders are not charged. Any discount is applied when the bill is prepared.</p>
          {asked
            ? <div className="notice notice--ok"><CheckCircle2 size={16} /> The bill has been requested. A waiter will bring it shortly.</div>
            : <Button size="lg" block variant="dark" icon={Receipt} loading={busy} onClick={startBill}>Request the bill</Button>}
        </section>
      )}

      <Sheet
        open={!!cancelOne}
        onClose={() => setCancelOne(null)}
        title="Cancel order"
        footer={(
          <div className="sheetbtns">
            <Button size="lg" block variant="soft" onClick={() => setCancelOne(null)}>Keep the order</Button>
            <Button size="lg" block variant="danger" loading={busy} onClick={confirmCancel}>Cancel order</Button>
          </div>
        )}
      >
        <div className="sheettext">
          <h2>Cancel {cancelOne?.code}?</h2>
          <p>The kitchen has not accepted it yet, so you can cancel it for free.</p>
        </div>
      </Sheet>

      <Sheet
        open={billSheet}
        onClose={() => setBillSheet(false)}
        title="Orders waiting for the kitchen"
        footer={(
          <div className="sheetbtns">
            <Button size="lg" block variant="soft" onClick={() => setBillSheet(false)}>Wait for the kitchen</Button>
            <Button size="lg" block variant="dark" loading={busy} onClick={cancelPendingAndBill}>Cancel {plural(pending.length, 'order')} and get the bill</Button>
          </div>
        )}
      >
        <div className="sheettext">
          <h2>{plural(pending.length, 'order')} not confirmed yet</h2>
          <p>The kitchen has not accepted {pending.length === 1 ? 'this order' : 'these orders'} yet, so {pending.length === 1 ? 'it is' : 'they are'} not on your bill. You can wait for the kitchen, or cancel and get your bill now.</p>
          <ul className="sheetlist">{pending.map((o) => <li key={o.id}><strong>{o.code}</strong> {o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</li>)}</ul>
        </div>
      </Sheet>
    </>
  );
}