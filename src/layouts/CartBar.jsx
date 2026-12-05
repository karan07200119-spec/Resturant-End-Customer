import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, ChevronRight } from 'lucide-react';
import useBase from '../hooks/useBase';
import { useCart } from '../context/CartContext';
import { formatCurrency, plural } from '../utils/format';

// Floating "view cart" pill above the tab bar, shown on the menu once something is added.
export default function CartBar() {
  const { count, subtotal } = useCart();
  const base = useBase();
  const { pathname } = useLocation();
  if (!count || !pathname.endsWith('/menu')) return null;
  return (
    <Link to={`${base}/cart`} className="cartbar">
      <span key={count} className="cartbar__bag"><ShoppingBag size={20} /><b>{count}</b></span>
      <span className="cartbar__text"><strong>{plural(count, 'item')}</strong><small>{formatCurrency(subtotal)} + taxes</small></span>
      <span className="cartbar__cta">View cart <ChevronRight size={18} /></span>
    </Link>
  );
}
