import { formatCurrency } from '../utils/format';

// A dish price. When an offer lowers it for certain, the old price is crossed out; other offers get a small label.
export default function Price({ item }) {
  const d = item.deal;
  return (
    <>
      {d?.price != null ? <><s className="price-was">{formatCurrency(item.price)}</s> {formatCurrency(d.price)}</> : formatCurrency(item.price)}
      {d && <span className="deal">{d.label}</span>}
    </>
  );
}
