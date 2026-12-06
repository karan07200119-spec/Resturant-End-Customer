import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useRealtime } from '../context/RealtimeContext';
import { useSession } from '../context/SessionContext';
import { lastPath } from '../utils/storage';
import Banners from '../components/Banners';
import BottomNav from './BottomNav';
import CartBar from './CartBar';
import useRestaurantManifest from '../hooks/useRestaurantManifest';

export default function AppShell() {
  const { pathname } = useLocation();
  const { subscribe } = useRealtime();
  const { session, end } = useSession();
  useRestaurantManifest({ name: session.restaurant.name, slug: session.slug, outlet: session.outlet, logo: session.restaurant.logo });

  // remember where the guest was, so the installed app reopens on the same screen
  useEffect(() => { lastPath.write(pathname); }, [pathname]);
  useEffect(() => { if (!pathname.endsWith('/menu')) window.scrollTo(0, 0); }, [pathname]);

  // the host closed the table, or the bill was paid
  useEffect(() => {
    const offClosed = subscribe('session:closed', () => end('closed'));
    const offPaid = subscribe('bill:paid', (p) => end('paid', { billNo: p?.billNo, total: p?.total }));
    return () => { offClosed(); offPaid(); };
  }, [subscribe, end]);

  return (
    <div className="shell">
      <Banners live />
      <div className="shell__page"><Outlet /></div>
      <CartBar />
      <BottomNav />
    </div>
  );
}
