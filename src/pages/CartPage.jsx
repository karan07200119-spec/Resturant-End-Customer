import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, StickyNote, Trash2, ClipboardList, UtensilsCrossed, Package } from 'lucide-react';
import { placeOrder, previewCart, startCheckout, verifyCheckout } from '../services/customerService';
import { openCheckout, confirmPayment } from '../utils/razorpay';
import { useCart } from '../context/CartContext';
import { useOrders } from '../context/OrdersContext';
import { useMenu } from '../context/MenuContext';
import { useSession } from '../context/SessionContext';
import { useToast } from '../context/ToastContext';
import useBase from '../hooks/useBase';
import useOnline from '../hooks/useOnline';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Button from '../components/Button';
import SmartImg from '../components/SmartImg';
import FoodMark from '../components/FoodMark';
import { QtyStepper } from '../components/QtyStepper';
import ItemSheet from './menu/ItemSheet';
import { toPayload } from '../utils/options';
import { apiError } from '../utils/apiResponse';
import { formatCurrency, gstOn, plural } from '../utils/format';
import { tap } from '../utils/haptics';

function Success({ order, onTrack, onMore }) {
  return (
    <div className="success">
      <svg className="success__check" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" fill="none" /><path fill="none" d="M14 27l8 8 16-17" /></svg>
      <h1>Order placed!</h1>
      <p className="success__code">{order.code}</p>
      <p className="muted">The kitchen will confirm it in a moment. You can follow every step live under My orders.</p>
      <div className="success__actions">
        <Button size="lg" block icon={ClipboardList} onClick={onTrack}>Track my order</Button>
        <Button size="lg" block variant="soft" onClick={onMore}>Order something more</Button>
      </div>
    </div>
  );
}

export default function CartPage() {
  const navigate = useNavigate();
  const base = useBase();
  const online = useOnline();
  const toast = useToast();
  const cart = useCart();
  const menu = useMenu();
  const orders = useOrders();
  const { session } = useSession();
  const [placing, setPlacing] = useState(false);
  const [done, setDone] = useState(null);
  const [noteOpen, setNoteOpen] = useState({});
  const [edit, setEdit] = useState(null); // { item, key }
  const [orderType, setOrderType] = useState('dine_in'); // dine_in | takeaway (pack it)
  const lock = useRef(false);

  const taxRate = session.outletInfo?.taxRate || 0;
  const payloadItems = useMemo(() => cart.entries.map((e) => ({ menuItemId: e.id, qty: e.qty, note: e.note || '', options: toPayload(e.picks) })), [cart.entries]);

  // what the bill will really be, with any offer, from the server's own calculation
  const [calc, setCalc] = useState(null);
  const sig = JSON.stringify(payloadItems.map((i) => [i.menuItemId, i.qty, i.options]));
  useEffect(() => {
    if (!payloadItems.length) { setCalc(null); return undefined; }
    let alive = true;
    const t = setTimeout(() => previewCart(payloadItems).then((c) => alive && setCalc(c)).catch(() => alive && setCalc(null)), 300);
    return () => { alive = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  const fresh = calc && Math.abs(calc.subtotal - cart.subtotal) < 0.01 ? calc : null;
  const offer = fresh?.offer;
  const tax = fresh ? fresh.tax : gstOn(cart.subtotal, taxRate);
  const total = fresh ? fresh.total : cart.subtotal + tax;

  const placed = (order) => {
    orders.addOrder(order);
    cart.clear();
    tap(25);
    setDone(order);
  };

  // Nothing is sent to the kitchen until the server has confirmed the money. The cart stays until then.
  const payAndPlace = async (items) => {
    const checkout = await startCheckout(items, orderType);
    if (checkout.free) return placed(checkout.order);
    const proof = await openCheckout(checkout, toast.error);
    if (!proof) return toast.show('Payment not completed. Your order was not placed.');
    try {
      const { order } = await confirmPayment(verifyCheckout, proof);
      if (order) return placed(order);
    } catch (e) {
      if (!e.unconfirmed) throw e;
    }
    // paid but not confirmed yet: the server finishes it on its own, so do not let the guest pay twice
    cart.clear();
    orders.reload(true);
    toast.show('We are confirming your payment. Your order will appear here in a minute, or the money is refunded.', { ms: 9000 });
    navigate(`${base}/orders`, { replace: true });
    return undefined;
  };

  const place = async () => {
    if (lock.current || !cart.count) return;
    lock.current = true;
    setPlacing(true);
    const items = payloadItems;
    try {
      if (menu.payFirst) await payAndPlace(items);
      else placed(await placeOrder(items, orderType));
    } catch (e) {
      // an item was switched off, or the restaurant changed when it takes payment: refresh the menu
      if (e.response?.status === 422 || ['PAYMENT_REQUIRED', 'PAY_LATER'].includes(e.response?.data?.code)) menu.reload(true);
      toast.error(apiError(e));
    } finally {
      lock.current = false;
      setPlacing(false);
    }
  };

  if (done) return <Success order={done} onTrack={() => navigate(`${base}/orders`, { replace: true })} onMore={() => navigate(`${base}/menu`, { replace: true })} />;

  return (
    <>
      <PageHeader title="Your cart" subtitle={cart.count ? plural(cart.count, 'item') : undefined} onBack={() => navigate(`${base}/menu`)} />

      {!cart.count ? (
        <EmptyState icon={ShoppingBag} title="Your cart is empty" text="Add a few dishes from the menu and they will show up here.">
          <Button onClick={() => navigate(`${base}/menu`)}>Browse the menu</Button>
        </EmptyState>
      ) : (
        <div className="cart">
          <section className="cartlist">
            {cart.entries.map(({ item, key: id, qty, note, unit, optionsText }) => (
              <div className="cline" key={id}>
                <div className="cline__main">
                  {item.image && <SmartImg src={item.image} width={160} className="cline__img" alt="" />}
                  <div className="cline__info">
                    <div className="cline__name"><FoodMark type={item.foodType} />{item.name}</div>
                    {optionsText && <div className="cline__opts">{optionsText} <button type="button" className="linkbtn" onClick={() => setEdit({ item, key: id })}>Change</button></div>}
                    <div className="cline__price">{formatCurrency(unit * qty)}</div>
                    <button type="button" className="linkbtn" onClick={() => setNoteOpen((n) => ({ ...n, [id]: !n[id] }))}>
                      <StickyNote size={14} /> {note ? 'Edit request' : 'Add a request'}
                    </button>
                  </div>
                  <QtyStepper qty={qty} size="sm" onAdd={() => cart.inc(id)} onDec={() => cart.decrease(id)} />
                </div>
                {(noteOpen[id] || note) && (
                  <input className="cline__note" maxLength={200} placeholder="e.g. Less spicy, no onion" value={note} onChange={(e) => cart.setNote(id, e.target.value)} aria-label={`Request for ${item.name}`} />
                )}
              </div>
            ))}
            <button type="button" className="linkbtn linkbtn--danger" onClick={() => cart.clear()}><Trash2 size={14} /> Clear cart</button>
          </section>

          <section className="otype" aria-label="How would you like your order?">
            <button type="button" className={orderType === 'dine_in' ? 'is-on' : ''} onClick={() => setOrderType('dine_in')}><UtensilsCrossed size={18} /><span><strong>Dine in</strong><small>Served at your table</small></span></button>
            <button type="button" className={orderType === 'takeaway' ? 'is-on' : ''} onClick={() => setOrderType('takeaway')}><Package size={18} /><span><strong>Takeaway</strong><small>Packed to carry</small></span></button>
          </section>

          <section className="bill">
            <h2>Bill details</h2>
            <div className="bill__row"><span>Item total</span><span>{formatCurrency(cart.subtotal)}</span></div>
            {offer && <div className="bill__row bill__row--save"><span>Offer: {offer.name}{offer.detail && <small className="offer-on">{offer.detail}</small>}</span><span>− {formatCurrency(offer.amount)}</span></div>}
            {taxRate > 0 && <div className="bill__row"><span>GST ({taxRate}%)</span><span>{formatCurrency(tax)}</span></div>}
            <div className="bill__row bill__row--total"><span>{fresh ? 'To pay' : 'To pay (estimate)'}</span><span>{formatCurrency(total)}</span></div>
            {offer && <p className="save-note">You save {formatCurrency(offer.amount)}</p>}
            <p className="hint">{menu.payFirst ? 'You pay now and the order goes to the kitchen. If the restaurant cannot make it, your money is refunded.' : 'You pay at the end of your meal. The final bill is prepared by the restaurant.'}</p>
          </section>

          <div className="checkout">
            <Button size="lg" block loading={placing} disabled={!online} onClick={place}>
              {!online ? 'You are offline' : menu.payFirst ? `Pay & place order · ${formatCurrency(total)}` : `Place order · ${formatCurrency(total)}`}
            </Button>
          </div>
        </div>
      )}
      <ItemSheet item={edit?.item || null} editKey={edit?.key} onClose={() => setEdit(null)} />
    </>
  );
}