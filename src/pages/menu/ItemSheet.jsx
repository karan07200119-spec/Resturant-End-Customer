import { useEffect, useState } from 'react';
import Sheet from '../../components/Sheet';
import Button from '../../components/Button';
import { QtyStepper } from '../../components/QtyStepper';
import FoodMark from '../../components/FoodMark';
import Tag from '../../components/Tag';
import SmartImg from '../../components/SmartImg';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';
import { tap } from '../../utils/haptics';

// Full details of one dish, with quantity and a note for the kitchen.
export default function ItemSheet({ item, onClose }) {
  const cart = useCart();
  const inCart = item ? cart.qtyOf(item.id) : 0;
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!item) return;
    setQty(cart.qtyOf(item.id) || 1);
    setNote(cart.noteOf(item.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  if (!item) return null;

  const attrs = (item.attributes || []).filter((a) => a.value !== false && a.value !== '' && a.value !== null);
  const min = inCart ? 0 : 1;

  const submit = () => {
    tap(12);
    cart.upsert(item, qty, note);
    onClose();
  };

  return (
    <Sheet
      open={!!item}
      onClose={onClose}
      title={item.name}
      footer={(
        <div className="itemfoot">
          <QtyStepper qty={qty} min={min} onAdd={() => setQty((q) => q + 1)} onDec={() => setQty((q) => q - 1)} size="lg" />
          <Button size="lg" block variant={qty === 0 ? 'danger' : 'primary'} onClick={submit}>
            {qty === 0 ? 'Remove from cart' : `${inCart ? 'Update' : 'Add'} · ${formatCurrency(item.price * qty)}`}
          </Button>
        </div>
      )}
    >
      {item.image && <div className="isheet__hero"><SmartImg src={item.image} width={900} alt={item.name} className="isheet__img" /></div>}
      <div className={`isheet__content ${item.image ? '' : 'isheet__content--noimg'}`}>
        <div className="mi__top"><FoodMark type={item.foodType} />{item.bestSeller && <Tag kind="best" />}{item.chefsChoice && <Tag kind="chef" />}</div>
        <div className="isheet__head"><h2>{item.name}</h2><strong>{formatCurrency(item.price)}</strong></div>
        {item.description && <p className="isheet__desc">{item.description}</p>}

        {attrs.length > 0 && (
          <div className="chips">
            {attrs.map((a) => <span className="chip" key={a.key}>{a.value === true ? a.label : `${a.label}: ${a.value}`}</span>)}
          </div>
        )}

        {item.specs?.length > 0 && (
          <dl className="specs">
            {item.specs.map((s) => <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>)}
          </dl>
        )}

        <label className="notebox">
          <span>Special request <small>(optional)</small></span>
          <textarea rows={2} maxLength={200} placeholder="e.g. Less spicy, no onion" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
    </Sheet>
  );
}
