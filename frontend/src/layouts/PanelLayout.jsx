import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useDemoAuth } from '../auth/DemoAuthContext.jsx';
import { PANEL_LABELS, PANEL_PATHS, canShowAccountControls } from '../demo/demoAccounts.js';
import '../styles/panels.css';
import '../styles/demoAuth.css';

const panels = [
  { role: 'admin', label: 'Администратор', icon: '⚙️' },
  { role: 'tablet', label: 'Таблет на маса', icon: '📱' },
  { role: 'waiter', label: 'Сервитьор', icon: '🧾' },
  { role: 'bar', label: 'Бар', icon: '☕' },
  { role: 'kitchen', label: 'Кухня', icon: '👨‍🍳' },
];

export default function PanelLayout() {
  const { profile, logout } = useDemoAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isWaiterScreen = location.pathname === '/waiter';

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  
  const visiblePanels = profile.role === 'admin'
    ? panels
    : panels.filter((panel) => panel.role === profile.role);

  return (
    <div className={`restora-panel-shell${isWaiterScreen ? " restora-panel-shell--waiter" : ""}`}>
      <aside className="restora-panel-sidebar">
        <Link to="/" className="restora-panel-brand">🍴 Restora</Link>
        <p className="restora-panel-restaurant">REST-001 · Примерен ресторант</p>
        <div className="restora-demo-account-info">
          
          <strong>{profile.username}</strong>
          <small>{PANEL_LABELS[profile.role]}</small>
        </div>
        <p className="restora-panel-nav-title">Работни панели</p>
        <nav aria-label="" className="restora-panel-nav">
          {visiblePanels.map((panel) => (
            <NavLink key={panel.role} to={PANEL_PATHS[panel.role]}
              className={({ isActive }) => isActive ? 'restora-panel-link is-active' : 'restora-panel-link'}>
              <span aria-hidden="true">{panel.icon}</span>
              {panel.label}
            </NavLink>
          ))}
        </nav>
        {canShowAccountControls(profile) && (
          <div className="restora-panel-session-actions">
            <button type="button" onClick={handleLogout} className="restora-demo-logout">
              Изход
            </button>
          </div>
        )}
        <p className="restora-panel-sidebar-help">
          Демонстрационна навигация. Реалните права ще се проверяват от ASP.NET Core API.
        </p>
      </aside>
      {isWaiterScreen && <div className="restora-waiter-mobile-header">
        <div><strong>🍴 Restora</strong><span> · {profile.username}</span></div>
        {canShowAccountControls(profile) && <button type="button" onClick={handleLogout}>Изход</button>}
      </div>}
      <div className="restora-panel-content">
        <main className="restora-panel-main">
          <p className="restora-panel-demo-note" role="note">
            Демо режим: профилите и ролите са фиктивни. Няма истински вход, база данни или сървърна авторизация.
          </p>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
