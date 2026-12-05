import { useCart } from '../../context/CartContext';
import { AddControl } from '../../components/QtyStepper';
import FoodMark from '../../components/FoodMark';
import Tag from '../../components/Tag';
import SmartImg from '../../components/SmartImg';
import { formatCurrency } from '../../utils/format';
import { tap } from '../../utils/haptics';

// Row layout used on every menu list: text on the left, photo with the ADD button on the right.
export default function MenuItemCard({ item, onOpen }) {
  const cart = useCart();
  const qty = cart.qtyOf(item.id);
  const open = () => onOpen(item);
  const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };

  return (
    <article className="mi">
      <div className="mi__body" role="button" tabIndex={0} onClick={open} onKeyDown={onKey}>
        <div className="mi__top"><FoodMark type={item.foodType} />{item.bestSeller && <Tag kind="best" />}{item.chefsChoice && <Tag kind="chef" />}</div>
        <h3 className="mi__name">{item.name}</h3>
        <div className="mi__price">{formatCurrency(item.price)}</div>
        {item.description && <p className="mi__desc">{item.description}</p>}
      </div>
      <div className={`mi__media ${item.image ? '' : 'mi__media--noimg'}`}>
        {item.image && <div className="mi__imgwrap" onClick={open}><SmartImg src={item.image} width={280} className="mi__img" alt={item.name} /></div>}
        <div className="mi__add"><AddControl qty={qty} onAdd={() => { tap(); cart.add(item); }} onDec={() => cart.decrease(item.id)} /></div>
      </div>
    </article>
  );
}
