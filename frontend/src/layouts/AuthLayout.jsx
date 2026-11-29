import { Link, Outlet } from 'react-router';

export default function AuthLayout() {
  return (
    <div className="auth-shell">
      <div className="auth-top"><Link to="/" className="brand">🍴 Restora</Link><Link to="/">← Начало</Link></div>
      
      <main className="auth-main"><Outlet /></main>
    </div>
  );
}
