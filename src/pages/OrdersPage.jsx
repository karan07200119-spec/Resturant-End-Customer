import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardList, Receipt, RefreshCw, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { sendRequest } from '../services/customerService';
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

function OrderCard({ order }) {
  const { session } = useSession();
  const typical = session?.outletInfo?.typicalPrepMin;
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
          <p className="ocard__msg">{order.status === 'preparing' && order.itemsReady > 0 && order.itemsReady < order.itemsTotal ? `${order.itemsReady} of ${order.itemsTotal} items are ready. The rest are on the way.` : STATUS_COPY[order.status]}</p>
          {order.status === 'pending' && typical > 0 && <div className="eta"><Clock size={16} /> Orders here are usually ready in about <strong>{typical} min</strong></div>}
          {order.status === 'preparing' && order.etaMinutes > 0 && <div className="eta"><Clock size={16} /> Ready in about <strong>{order.etaMinutes} min</strong></div>}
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

  const tax = gstOn(subtotal, taxRate);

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
        right={<button type="button" className="iconbtn" onClick={() => reload(false)} aria-label="Refresh"><RefreshCw size={18} /></button>}
      />

      {loading && !orders.length && <div className="skel-list"><div className="skel skel--card" /><div className="skel skel--card" /></div>}
      {error && !orders.length && <EmptyState icon={AlertTriangle} title="Could not load your orders" text={error}><Button onClick={() => reload(false)}>Try again</Button></EmptyState>}

      {!loading && !error && !orders.length && (
        <EmptyState icon={ClipboardList} title="No orders yet" text="When you place an order you can follow it here, step by step.">
          <Button onClick={() => navigate(`${base}/menu`)}>See the menu</Button>
        </EmptyState>
      )}

      <div className="olist">
        {orders.map((o) => <OrderCard key={o.id} order={o} />)}
      </div>

      {subtotal > 0 && (
        <section className="bill bill--card">
          <h2><Receipt size={18} /> Your bill so far</h2>
          <div className="bill__row"><span>Item total</span><span>{formatCurrency(subtotal)}</span></div>
          {taxRate > 0 && <div className="bill__row"><span>GST ({taxRate}%)</span><span>{formatCurrency(tax)}</span></div>}
          <div className="bill__row bill__row--total"><span>Estimated total</span><span>{formatCurrency(subtotal + tax)}</span></div>
          <p className="hint">Cancelled and rejected orders are not charged. Discounts, if any, are applied when the bill is prepared.</p>
          {asked && <div className="notice notice--ok"><CheckCircle2 size={16} /> The bill has been requested. A waiter will bring it shortly.</div>}
          <Button size="lg" block variant="dark" icon={Receipt} onClick={() => navigate(`${base}/bill`)}>View bill and pay</Button>
          {!asked && <Button size="lg" block variant="soft" loading={busy} onClick={requestBill}>Ask a waiter to bring the bill</Button>}
        </section>
      )}
    </>
  );
}
