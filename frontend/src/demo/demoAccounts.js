export const DEMO_RESTAURANT_CODE = 'REST-001';

export const DEMO_ACCOUNTS = Object.freeze([
  { username: 'test1', password: '1234', role: 'tablet', label: 'Клиентски таблет' },
  ...[1, 2, 3, 4, 5].map((number) => ({ username: `waiter${number}`, password: '1234', role: 'waiter', label: `Сервитьор ${number}` })),
  { username: 'bar1', password: '1234', role: 'bar', label: 'Барман' },
  { username: 'kitchen1', password: '1234', role: 'kitchen', label: 'Кухня' },
  { username: 'admin1', password: '1234', role: 'admin', label: 'Администратор' },
]);

export const PANEL_PATHS = Object.freeze({
  tablet: '/tablet',
  waiter: '/waiter',
  bar: '/bar',
  kitchen: '/kitchen',
  admin: '/admin',
});

export const PANEL_LABELS = Object.freeze({
  tablet: 'Клиентски таблет',
  waiter: 'Сервитьор',
  bar: 'Бар',
  kitchen: 'Кухня',
  admin: 'Администратор',
});

export function checkDemoCredentials({ restaurantCode, username, password }) {
  if (restaurantCode.trim().toUpperCase() !== DEMO_RESTAURANT_CODE) return null;

  const account = DEMO_ACCOUNTS.find(
    (item) => item.username === username.trim().toLowerCase() && item.password === password,
  );

  if (!account) return null;

  return {
    restaurantCode: DEMO_RESTAURANT_CODE,
    username: account.username,
    role: account.role,
  };
}

export function isKnownDemoProfile(profile) {
  if (!profile || typeof profile !== 'object') return false;
  if (profile.restaurantCode !== DEMO_RESTAURANT_CODE) return false;
  return DEMO_ACCOUNTS.some(
    (item) => item.username === profile.username && item.role === profile.role,
  );
}

export function canOpenLogin(profile) {
  return !profile || profile.role !== 'admin';
}

export function canShowAccountControls(profile) {
  return Boolean(profile);
}

export function canVisitTabletPath(profile, pathname) {
  if (profile?.role !== 'tablet') return true;
  return pathname === '/tablet' || pathname === '/login';
}
