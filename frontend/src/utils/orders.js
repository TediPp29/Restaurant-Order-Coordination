export const ORDER_STATUS_LABELS = Object.freeze({
  New: 'Нова — очаква приемане',
  Pending: 'Приета',
  InProgress: 'В подготовка',
  Completed: 'Завършена',
  Cancelled: 'Отказана',
});

export function isActiveOrder(order) {
  return ['New', 'Pending', 'InProgress'].includes(order.status);
}

export function estimatedMinutesDisplay(order) {
  return isActiveOrder(order) &&
    Number.isInteger(order.estimatedMinutesDisplay) && order.estimatedMinutesDisplay >= 0
    ? order.estimatedMinutesDisplay
    : null;
}

export function orderTimestamp(value) {
  if (typeof value !== 'string' || !value) return NaN;
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  return Date.parse(hasZone ? value : `${value}Z`);
}

export function newestOrders(orders) {
  return [...orders].sort((a, b) => orderTimestamp(b.createdAt) - orderTimestamp(a.createdAt) || b.id - a.id);
}

export function formatOrderDate(value) {
  const timestamp = orderTimestamp(value);
  if (!Number.isFinite(timestamp)) return 'Няма дата';
  return new Intl.DateTimeFormat('bg-BG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp));
}
