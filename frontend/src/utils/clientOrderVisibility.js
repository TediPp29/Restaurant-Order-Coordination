// Локално филтриране за интерфейса; НЕ е механизъм за сигурност.
// Истинската проверка на собствеността трябва да бъде в ASP.NET Core API.
export function ordersForTabletSession(orders, clientSessionId) {
  if (typeof clientSessionId !== 'string' || !clientSessionId) return [];
  return orders
    .filter((order) => order.clientSessionId === clientSessionId)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}

export function formatDemoDateTime(value) {
  if (!value || Number.isNaN(new Date(value).getTime())) return 'Не е налична дата';
  return new Intl.DateTimeFormat('bg-BG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
