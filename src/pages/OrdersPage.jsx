import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Receipt, RefreshCw, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { sendRequest, cancelOrder, getOrders } from '../services/customerService';
import { useOrders } from '../context/OrdersContext';
import { useSession } from '../context/SessionContext';
import { useToast } from '../context/ToastContext';
import useBase from '../hooks/useBase';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Button from '../components/Button';
import StatusTimeline from '../components/StatusTimeline';
import { STATUS_COPY } from '../config/brand';
import { apiError } from '../utils/apiResponse';
import { flagStore } from '../utils/storage';
import { formatCurrency, formatTime, gstOn } from '../utils/format';

const clock = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

// seconds left until the kitchen's promised time; ticks every second only while the order is being prepared
function useCountdown(endAt) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!endAt) return undefined;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [endAt]);
  return endAt ? Math.max(0, Math.ceil((endAt - now) / 1000)) : null;
}

function OrderCard({ order, onCancelled }) {
  const { session } = useSession();
  const toast = useToast();
  const left = useCountdown(order.etaEnd);
  const total = (order.etaMinutes || 0) * 60;
  const pct = total && left !== null ? Math.max(0, Math.min(99, Math.floor(((total - left) / total) * 100))) : 0;
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const cancel = async () => {
    setBusy(true);
    try { await cancelOrder(order.id); toast.success(order.prepaid ? `${order.code} was cancelled. Your refund has started.` : `${order.code} was cancelled`); onCancelled(); } catch (e) { toast.error(apiError(e)); onCancelled(); } finally { setBusy(false); setAsk(false); }
  };
  const typical = session?.outletInfo?.typicalPrepMin;
  const dead = order.status === 'rejected' || order.status === 'cancelled';
  return (
    <article className={`ocard ocard--${order.status}`}>
      <div className="ocard__head">
        <div><strong>{order.code}</strong>{order.orderType === 'takeaway' && <span className="tag-takeaway">Takeaway</span>}{order.prepaid && !dead && <span className="tag-paid">Paid</span>}<span className="muted"> · {formatTime(order.createdAt)}</span></div>
        <span className={`pill pill--${order.status}`}>{order.status === 'pending' ? 'Received' : order.status}</span>
      </div>

      {dead ? (
        <div className="notice notice--danger"><AlertTriangle size={16} /> <div>{STATUS_COPY[order.status]}{order.rejectReason ? `: ${order.rejectReason}` : '.'}{order.prepaid && <strong className="refund-note">{order.refundStatus === 'done' ? 'Your payment for this order has been refunded.' : 'Your refund is on its way.'}</strong>}</div></div>
      ) : (
        <>
          <StatusTimeline status={order.status} />
          <p className="ocard__msg">{order.status === 'preparing' && order.itemsReady > 0 && order.itemsReady < order.itemsTotal ? `${order.itemsReady} of ${order.itemsTotal} items are ready. The rest are on the way.` : STATUS_COPY[order.status]}</p>
          {order.status === 'pending' && typical > 0 && <div className="eta"><Clock size={16} /> Orders here are usually ready in about <strong>{typical} min</strong></div>}
          {order.status === 'preparing' && order.etaMinutes > 0 && (left === null
            ? <div className="eta"><Clock size={16} /> Ready in about <strong>{order.etaMinutes} min</strong></div>
            : (
              <div className="eta eta--live">
                <div className="eta__row"><Clock size={16} /> {left > 0 ? <span>Ready in</span> : <span>Almost there, the kitchen is finishing up</span>}{left > 0 && <strong className="eta__clock">{clock(left)}</strong>}</div>
                <div className="eta__progress">
                  <div className="eta__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div>
                  <b>{pct}%</b>
                </div>
              </div>
            ))}
        </>
      )}

      <ul className="ocard__items">
        {order.items.map((i, idx) => (
          <li key={idx} className={i.ready && order.status === 'preparing' ? 'is-ready' : ''}>
            <span className="ocard__qty">{i.qty}×</span>
            <span>{i.name}{i.options?.length > 0 && <small className="ocard__opts"> ({i.options.map((o) => o.name).join(', ')})</small>}{i.note && <em> · {i.note}</em>}{i.ready && order.status === 'preparing' && <b className="ocard__done"> ✓ ready</b>}</span>
            <span>{formatCurrency(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>
      <div className="ocard__total"><span>Order total</span><strong>{formatCurrency(order.total)}</strong></div>
      {order.status === 'pending' && (ask ? (
        <div className="ocard__cancel ocard__cancel--ask">
          <span>{order.prepaid ? 'Cancel and get your money back?' : 'Cancel this order?'}</span>
          <button type="button" className="btn-keep" onClick={() => setAsk(false)} disabled={busy}>Keep it</button>
          <button type="button" className="btn-cancel" onClick={cancel} disabled={busy}>{busy ? 'Cancelling…' : 'Yes, cancel'}</button>
        </div>
      ) : (
        <div className="ocard__cancel"><button type="button" className="linkdanger" onClick={() => setAsk(true)}>Cancel order</button><small>You can cancel until the kitchen accepts it.</small></div>
      ))}
    </article>
  );
}

export default function OrdersPage() {
  const { orders, loading, error, reload, subtotal, taxRate } = useOrders();
  const { session } = useSession();
  const toast = useToast();
  const navigate = useNavigate();
  const base = useBase();
  const flag = `bill_${session.session.id}`;
  const [asked, setAsked] = useState(() => !!flagStore.read(flag));
  const [busy, setBusy] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  // the server works out offers; asked again whenever the amount to pay changes
  const [soFar, setSoFar] = useState(null);
  useEffect(() => {
    let alive = true;
    if (subtotal > 0) getOrders().then((d) => alive && setSoFar(d.soFar)).catch(() => {});
    return () => { alive = false; };
  }, [subtotal]);
  const calc = soFar && Math.abs(soFar.subtotal - subtotal) < 0.01 ? soFar : null;
  const saved = (calc?.offer?.amount || 0) + (calc?.discount?.amount || 0);
  const tax = calc ? calc.tax : gstOn(subtotal, taxRate);

  const refresh = async () => {
    setRefreshing(true);
    // shown for at least a moment, so a fast reply still looks like something happened
    const [failed] = await Promise.all([reload(true), new Promise((r) => setTimeout(r, 600))]);
    setRefreshing(false);
    if (failed) toast.error(failed);
    else toast.success('Orders are up to date');
  };

  const requestBill = async () => {
    setBusy(true);
    try {
      await sendRequest('request_bill');
      flagStore.write(flag, true);
      setAsked(true);
      toast.success('Your bill is on its way');
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="My orders"
        subtitle={`Table ${session.session.table}`}
        right={<button type="button" className="iconbtn" onClick={refresh} disabled={refreshing} aria-busy={refreshing} aria-label="Refresh"><RefreshCw size={18} className={refreshing ? 'spin' : undefined} /></button>}
      />

      {loading && !orders.length && <div className="skel-list"><div className="skel skel--card" /><div className="skel skel--card" /></div>}
      {error && !orders.length && <EmptyState icon={AlertTriangle} title="Could not load your orders" text={error}><Button onClick={() => reload(false)}>Try again</Button></EmptyState>}

      {!loading && !error && !orders.length && (
        <EmptyState icon={ClipboardList} title="No orders yet" text="When you place an order you can follow it here, step by step.">
          <Button onClick={() => navigate(`${base}/menu`)}>See the menu</Button>
        </EmptyState>
      )}

      <div className={`olist ${refreshing ? 'olist--busy' : ''}`}>
        {orders.map((o) => <OrderCard key={o.id} order={o} onCancelled={() => reload(true)} />)}
      </div>

      {orders.some((o) => o.prepaid) && subtotal === 0 && (
        <div className="olist"><Button size="lg" block variant="soft" icon={Receipt} onClick={() => navigate(`${base}/bill`)}>View receipts</Button></div>
      )}

      {subtotal > 0 && (
        <section className="bill bill--card">
          <h2><Receipt size={18} /> Your bill so far</h2>
          <div className="bill__row"><span>Item total</span><span>{formatCurrency(subtotal)}</span></div>
          {calc?.offer?.amount > 0 && <div className="bill__row bill__row--save"><span>Offer: {calc.offer.name}{calc.offer.detail && <small className="offer-on">{calc.offer.detail}</small>}</span><span>− {formatCurrency(calc.offer.amount)}</span></div>}
          {calc?.discount?.amount > 0 && <div className="bill__row bill__row--save"><span>Discount</span><span>− {formatCurrency(calc.discount.amount)}</span></div>}
          {taxRate > 0 && <div className="bill__row"><span>GST ({taxRate}%)</span><span>{formatCurrency(tax)}</span></div>}
          <div className="bill__row bill__row--total"><span>Estimated total</span><span>{formatCurrency(calc ? calc.total : subtotal + tax)}</span></div>
          {saved > 0 && <p className="save-note">You save {formatCurrency(saved)}</p>}
          <p className="hint">Cancelled and rejected orders are not charged. The final amount is confirmed when the bill is prepared.</p>
          {asked && <div className="notice notice--ok"><CheckCircle2 size={16} /> The bill has been requested. A waiter will bring it shortly.</div>}
          <Button size="lg" block variant="dark" icon={Receipt} onClick={() => navigate(`${base}/bill`)}>View bill and pay</Button>
          {!asked && <Button size="lg" block variant="soft" loading={busy} onClick={requestBill}>Ask a waiter to bring the bill</Button>}
        </section>
      )}
    </>
  );
}