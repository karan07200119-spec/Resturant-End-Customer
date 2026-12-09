import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import RestaurantGate from './RestaurantGate';
import AppShell from '../layouts/AppShell';
import LandingPage from '../pages/LandingPage';
import NotFoundPage from '../pages/NotFoundPage';
import MenuPage from '../pages/menu/MenuPage';

// Cart, orders and help load only when opened, so the menu appears as fast as possible.
const CartPage = lazy(() => import('../pages/CartPage'));
const OrdersPage = lazy(() => import('../pages/OrdersPage'));
const BillPage = lazy(() => import('../pages/BillPage'));
const HelpPage = lazy(() => import('../pages/HelpPage'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<div className="screen-center"><div className="spinner spinner--lg" /></div>}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/:slug/:outlet" element={<RestaurantGate />}>
          <Route index element={<Navigate to="menu" replace />} />
          <Route element={<AppShell />}>
            <Route path="menu" element={<MenuPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="bill" element={<BillPage />} />
            <Route path="help" element={<HelpPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
