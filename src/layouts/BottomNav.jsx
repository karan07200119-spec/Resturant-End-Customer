import { NavLink } from 'react-router-dom';
import { UtensilsCrossed, ClipboardList, LifeBuoy } from 'lucide-react';
import useBase from '../hooks/useBase';
import { useOrders } from '../context/OrdersContext';

export default function BottomNav() {
  const base = useBase();
  const { activeCount } = useOrders();
  const items = [
    { to: `${base}/menu`, label: 'Menu', icon: UtensilsCrossed },
    { to: `${base}/orders`, label: 'My orders', icon: ClipboardList, badge: activeCount },
    { to: `${base}/help`, label: 'Help', icon: LifeBuoy },
  ];
  return (
    <nav className="tabbar" aria-label="Main">
      {items.map(({ to, label, icon: Icon, badge }) => (
        <NavLink key={to} to={to} className={({ isActive }) => `tabbar__item ${isActive ? 'is-active' : ''}`}>
          <span className="tabbar__icon"><Icon size={22} />{badge > 0 && <span className="tabbar__badge">{badge}</span>}</span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
