import { Navigate, Route, Routes, useLocation } from 'react-router';
import { DemoAuthProvider, useDemoAuth } from '../auth/DemoAuthContext.jsx';
import { PANEL_PATHS, canVisitTabletPath } from '../demo/demoAccounts.js';
import AppLayout from '../layouts/AppLayout.jsx';
import AuthLayout from '../layouts/AuthLayout.jsx';
import PanelLayout from '../layouts/PanelLayout.jsx';
import HomePage from '../pages/HomePage.jsx';
import Login from '../pages/auth/Login.jsx';
import RegisterRestaurant from '../pages/auth/RegisterRestaurant.jsx';
import TabletDashboard from '../pages/tablet/TabletDashboard.jsx';
import WaiterDashboard from '../pages/waiter/WaiterDashboard.jsx';
import { BarDashboard, KitchenDashboard } from '../pages/StationDashboards.jsx';
import AdminDashboard from '../pages/admin/AdminDashboard.jsx';

function DemoGate({ role, children }) {
  const { profile } = useDemoAuth();

  if (!profile) return <Navigate to="/login" replace />;

  if (role && profile.role !== role && profile.role !== 'admin') {
    return <Navigate to={PANEL_PATHS[profile.role]} replace />;
  }

  return children;
}

function AppRoutes() {
  const { profile } = useDemoAuth();
  const location = useLocation();

  if (!canVisitTabletPath(profile, location.pathname)) {
    return <Navigate to={PANEL_PATHS.tablet} replace />;
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<RegisterRestaurant />} />
      </Route>

      
      <Route path="tablet" element={<DemoGate role="tablet"><TabletDashboard /></DemoGate>} />

     
      <Route element={<DemoGate><PanelLayout /></DemoGate>}>
        <Route path="waiter" element={<DemoGate role="waiter"><WaiterDashboard /></DemoGate>} />
        <Route path="bar" element={<DemoGate role="bar"><BarDashboard /></DemoGate>} />
        <Route path="kitchen" element={<DemoGate role="kitchen"><KitchenDashboard /></DemoGate>} />
        <Route path="admin" element={<DemoGate role="admin"><AdminDashboard /></DemoGate>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <DemoAuthProvider>
      <AppRoutes />
    </DemoAuthProvider>
  );
}
