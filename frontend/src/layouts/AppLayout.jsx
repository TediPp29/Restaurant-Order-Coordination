
import { Link, NavLink, Outlet } from 'react-router';

export default function AppLayout() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          🍴 Restora
        </Link>

        <nav
          className="top-links"
          aria-label="Главна навигация"
        >
          <NavLink to="/" end>
            Начало
          </NavLink>

          <NavLink to="/login">
            Вход
          </NavLink>

          <NavLink to="/register">
            Регистрация
          </NavLink>
        </nav>
      </header>

      <main className="main-container">
        <Outlet />
      </main>

      <footer className="footer">
        Restaurant Order Coordination
      </footer>
    </div>
  );
}
