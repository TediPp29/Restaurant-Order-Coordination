export const PANEL_PATHS = Object.freeze({
  Customer: '/tablet',
  Waiter: '/waiter',
  Chef: '/kitchen',
  Manager: '/admin',
});

export const PANEL_LABELS = Object.freeze({
  Customer: 'Клиент',
  Waiter: 'Сервитьор',
  Chef: 'Кухня',
  Manager: 'Администратор',
});

export function isKnownRole(role) {
  return typeof role === 'string' && Object.hasOwn(PANEL_PATHS, role);
}

export function canAccessRole(profile, role) {
  return Boolean(profile && isKnownRole(role) && profile.role === role);
}

// Номерът на масата се извежда от договореното име на клиентския таблет.
// Това е правило на интерфейса, а не сървърна авторизация за маса.
const TABLET_PREFIX = 'table-';
const MAX_TABLE_NUMBER = 2147483647; // int в backend DTO

export function tabletUsername(value) {
  const text = String(value ?? '').trim();
  if (!/^[1-9][0-9]*$/.test(text)) return null;
  const number = Number(text);
  if (!Number.isSafeInteger(number) || number > MAX_TABLE_NUMBER) return null;
  return `${TABLET_PREFIX}${number}`;
}

export function reservedTabletUsername(username) {
  return typeof username === 'string' && username.trim().toLowerCase().startsWith(TABLET_PREFIX);
}

export function tabletTableNumber(profile) {
  if (profile?.role !== 'Customer' || !reservedTabletUsername(profile.username)) return null;
  const username = profile.username.trim().toLowerCase();
  const numberText = username.slice(TABLET_PREFIX.length);
  return tabletUsername(numberText) === username ? Number(numberText) : null;
}
