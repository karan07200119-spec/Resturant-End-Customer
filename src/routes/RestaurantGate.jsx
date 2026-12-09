import { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { setInstallManifest } from '../utils/pwaManifest';
import { useSession } from '../context/SessionContext';
import { RealtimeProvider } from '../context/RealtimeContext';
import { MenuProvider } from '../context/MenuContext';
import { CartProvider } from '../context/CartContext';
import { OrdersProvider } from '../context/OrdersContext';
import EntryPage from '../pages/EntryPage';
import EndedPage from '../pages/EndedPage';

// Decides what the guest sees for /:restaurant/:outlet: the end screen, the Visit ID entry, or the app itself.
export default function RestaurantGate() {
  const { slug, outlet } = useParams();
  const { session, ended } = useSession();
  const { pathname } = useLocation();
  const s = slug.toLowerCase();
  const o = outlet.toLowerCase();
  const base = `/${slug}/${outlet}`;

  // "Add to Home Screen" from any page of this restaurant opens its Visit ID screen
  useEffect(() => { setInstallManifest({ slug: s, outlet: o, name: session?.restaurant?.name }); }, [s, o, session?.restaurant?.name]);

  if (!session && ended && ended.slug === s && ended.outlet === o) return <EndedPage />;

  const inSession = session && session.slug === s && session.outlet === o;
  if (!inSession) {
    return pathname.replace(/\/$/, '') === base ? <EntryPage /> : <Navigate to={base} replace />;
  }

  return (
    <RealtimeProvider>
      <MenuProvider>
        <CartProvider>
          <OrdersProvider>
            <Outlet />
          </OrdersProvider>
        </CartProvider>
      </MenuProvider>
    </RealtimeProvider>
  );
}
