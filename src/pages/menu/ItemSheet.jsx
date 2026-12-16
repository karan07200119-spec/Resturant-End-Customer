import Price from '../../components/Price';
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import Sheet from '../../components/Sheet';
import Button from '../../components/Button';
import { QtyStepper } from '../../components/QtyStepper';
import FoodMark from '../../components/FoodMark';
import Tag from '../../components/Tag';
import SmartImg from '../../components/SmartImg';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';
import { tap } from '../../utils/haptics';
import { hasOptions, defaultPicks, unitPrice, missingRequired, lineKey } from '../../utils/options';

const delta = (n) => (n === 0 ? '' : `${n > 0 ? '+' : '−'}${formatCurrency(Math.abs(n))}`);

// One dish: choices (portion, spice, add-ons), quantity and a note for the kitchen.
// editKey = a cart line being changed. Without it, the dish is added as a new line.
export default function ItemSheet({ item, onClose, editKey = null }) {
  const cart = useCart();
  const editing = editKey ? cart.lineOf(editKey) : null;
  const plain = item && !hasOptions(item);
  const inCart = plain ? cart.qtyOf(item.id) : editing ? editing.qty : 0;
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [picks, setPicks] = useState({});
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!item) return;
    setTried(false);
    if (hasOptions(item)) {
      setPicks(editing ? editing.picks : defaultPicks(item));
      setQty(editing ? editing.qty : 1);
      setNote(editing ? editing.note : '');
    } else {
      setPicks({});
      setQty(cart.qtyOf(item.id) || 1);
      setNote(cart.lineOf(item.id)?.note || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id, editKey]);

  if (!item) return null;

  const attrs = (item.attributes || []).filter((a) => a.value !== false && a.value !== '' && a.value !== null);
  const missing = missingRequired(item, picks);
  const unit = unitPrice(item, picks);
  const min = inCart ? 0 : 1;

  const choose = (g, name) => setPicks((p) => {
    const cur = p[g.name] || [];
    if (!g.multi) return { ...p, [g.name]: cur[0] === name && !g.required ? [] : [name] };
    if (cur.includes(name)) return { ...p, [g.name]: cur.filter((x) => x !== name) };
    if (cur.length >= (g.max || 1)) return p;
    return { ...p, [g.name]: [...cur, name] };
  });

  const submit = () => {
    if (missing.length && qty > 0) { setTried(true); tap(8); return; }
    tap(12);
    cart.upsert(item, qty, note, picks, editKey);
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
            {qty === 0 ? 'Remove from cart' : `${inCart ? 'Update' : 'Add'} · ${formatCurrency(unit * qty)}`}
          </Button>
        </div>
      )}
    >
      {item.image && <div className="isheet__hero"><SmartImg src={item.image} width={900} alt={item.name} className="isheet__img" /></div>}
      <div className={`isheet__content ${item.image ? '' : 'isheet__content--noimg'}`}>
        <div className="mi__top"><FoodMark type={item.foodType} />{item.isCombo && <span className="tag tag--combo">Combo</span>}{item.bestSeller && <Tag kind="best" />}{item.chefsChoice && <Tag kind="chef" />}</div>
        <div className="isheet__head"><h2>{item.name}</h2><strong><Price item={item} /></strong></div>
        {item.includes?.length > 0 && <ul className="incl">{item.includes.map((x) => <li key={x}>{x}</li>)}</ul>}
        {item.description && <p className="isheet__desc">{item.description}</p>}

        {(item.optionGroups || []).map((g) => {
          const chosen = picks[g.name] || [];
          const bad = tried && g.required && !chosen.length;
          return (
            <fieldset className={`ogroup ${bad ? 'ogroup--bad' : ''}`} key={g.name}>
              <legend>
                <strong>{g.name}</strong>
                <span className={g.required ? 'ogroup__req' : 'ogroup__opt'}>{g.required ? 'Required' : g.multi ? `Optional · up to ${g.max}` : 'Optional'}</span>
              </legend>
              {g.options.map((o) => {
                const on = chosen.includes(o.name);
                return (
                  <button key={o.name} type="button" role={g.multi ? 'checkbox' : 'radio'} aria-checked={on} className={`opt ${on ? 'is-on' : ''}`} onClick={() => { tap(6); choose(g, o.name); }}>
                    <span className={`opt__mark ${g.multi ? 'opt__mark--box' : ''}`}>{on && <Check size={13} strokeWidth={3} />}</span>
                    <span className="opt__name">{o.name}</span>
                    <span className="opt__price">{delta(o.price)}</span>
                  </button>
                );
              })}
              {bad && <div className="ogroup__err">Please choose one</div>}
            </fieldset>
          );
        })}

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
          <textarea rows={2} maxLength={200} placeholder="e.g. Less oil, no onion" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
    </Sheet>
  );
}
