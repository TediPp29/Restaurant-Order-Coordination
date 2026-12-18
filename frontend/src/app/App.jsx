import { Navigate, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from '../auth/AuthContext.jsx';
import { PANEL_PATHS, canAccessRole } from '../auth/roles.js';
import AppLayout from '../layouts/AppLayout.jsx';
import AuthLayout from '../layouts/AuthLayout.jsx';
import PanelLayout from '../layouts/PanelLayout.jsx';
import HomePage from '../pages/HomePage.jsx';
import Login from '../pages/auth/Login.jsx';
import Register from '../pages/auth/Register.jsx';
import AdminDashboard from '../pages/admin/AdminDashboard.jsx';
import TabletDashboard from '../pages/tablet/TabletDashboard.jsx';
import WaiterDashboard from '../pages/waiter/WaiterDashboard.jsx';
import { KitchenDashboard } from '../pages/StationDashboards.jsx';

function AuthGate({ role, children }) {
  const { profile } = useAuth();
  if (!profile) return <Navigate to="/login" replace />;
  if (role && !canAccessRole(profile, role)) {
    return <Navigate to={PANEL_PATHS[profile.role]} replace />;
  }
  return children;
}

function AppRoutes() {
  const { profile } = useAuth();
  const home = profile ? <Navigate to={PANEL_PATHS[profile.role]} replace /> : <HomePage />;

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={home} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
      </Route>

      <Route path="tablet" element={<AuthGate role="Customer"><TabletDashboard /></AuthGate>} />
      <Route element={<AuthGate><PanelLayout /></AuthGate>}>
        <Route path="waiter" element={<AuthGate role="Waiter"><WaiterDashboard /></AuthGate>} />
        <Route path="kitchen" element={<AuthGate role="Chef"><KitchenDashboard /></AuthGate>} />
        <Route path="admin" element={<AuthGate role="Manager"><AdminDashboard /></AuthGate>} />
      </Route>

      <Route path="*" element={<Navigate to={profile ? PANEL_PATHS[profile.role] : '/'} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
