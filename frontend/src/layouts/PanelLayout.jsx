import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext.jsx';
import { PANEL_LABELS, PANEL_PATHS } from '../auth/roles.js';
import '../styles/panels.css';
import '../styles/account.css';
import '../styles/waiterMobile.css';

export default function PanelLayout() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isWaiterScreen = location.pathname === '/waiter';

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className={`restora-panel-shell${isWaiterScreen ? ' restora-panel-shell--waiter' : ''}`}>
      <aside className="restora-panel-sidebar">
        <Link to={PANEL_PATHS[profile.role]} className="restora-panel-brand">🍴 Restora</Link>
        <div className="restora-panel-account-info">
          <strong>{profile.username}</strong>
          <small>{PANEL_LABELS[profile.role]}</small>
        </div>
        <nav aria-label="Работен панел" className="restora-panel-nav">
          <NavLink to={PANEL_PATHS[profile.role]}
            className={({ isActive }) => isActive ? 'restora-panel-link is-active' : 'restora-panel-link'}>
            {PANEL_LABELS[profile.role]}
          </NavLink>
        </nav>
        <div className="restora-panel-session-actions">
          <button type="button" onClick={handleLogout} className="restora-panel-logout">
            Изход
          </button>
        </div>
      </aside>

      {isWaiterScreen && (
        <div className="restora-waiter-mobile-header">
          <div><strong>🍴 Restora</strong><span> · {profile.username}</span></div>
          <button type="button" onClick={handleLogout}>Изход</button>
        </div>
      )}

      <div className="restora-panel-content">
        <main className="restora-panel-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
