// Демонстрационна справка. Истинският оборот ще се изчислява на сървъра
// от потвърдени плащания, а не от заявки за плащане или нови поръчки.
export const REVENUE_TIME_ZONE = 'Europe/Sofia';

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: REVENUE_TIME_ZONE,
  year: 'numeric', month: '2-digit', day: '2-digit',
});

export function paymentDateKey(timestamp) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  const parts = Object.fromEntries(dateFormatter.formatToParts(date)
    .filter((part) => ['day', 'month', 'year'].includes(part.type))
    .map((part) => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function availablePaidDays(orders) {
  return [...new Set(orders.filter((order) => order.paidAt && order.paidBy)
    .map((order) => paymentDateKey(order.paidAt)).filter(Boolean))].sort().reverse();
}

// Няколко отделни поръчки към една маса съставят ЕДНА платена сметка.
// При потвърждение всички имат един paidAt, paidBy и tableNumber.
export function dailyRevenueByWaiter(orders, day, waiterNames = []) {
  const byWaiter = new Map(waiterNames.map((username) => [username, {
    username, cents: 0, cashCents: 0, cardCents: 0, orders: 0, bills: new Set(),
  }]));

  for (const order of orders) {
    if (!order?.paidBy || paymentDateKey(order.paidAt) !== day) continue;
    const username = order.paidBy;
    if (!byWaiter.has(username)) {
      byWaiter.set(username, { username, cents: 0, cashCents: 0, cardCents: 0, orders: 0, bills: new Set() });
    }
    const row = byWaiter.get(username);
    const amount = Number(order.total);
    if (!Number.isFinite(amount) || amount < 0) continue;
    const cents = Math.round(amount * 100);
    row.cents += cents;
    row.orders += 1;
    row.bills.add(`${order.tableNumber}|${order.paidAt}|${username}`);
    if (order.paymentMethod === 'cash') row.cashCents += cents;
    if (order.paymentMethod === 'card') row.cardCents += cents;
  }

  const rows = [...byWaiter.values()].map(({ username, cents, cashCents, cardCents, orders: orderCount, bills }) => ({
    username,
    total: cents / 100,
    cash: cashCents / 100,
    card: cardCents / 100,
    orderCount,
    billCount: bills.size,
  }));
  return {
    day, rows,
    total: rows.reduce((sum, row) => sum + Math.round(row.total * 100), 0) / 100,
    billCount: rows.reduce((sum, row) => sum + row.billCount, 0),
  };
}
