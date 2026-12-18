import { estimatedMinutesDisplay, isActiveOrder, newestOrders, orderTimestamp } from './orders.js';

export function orderTiming(order, now = Date.now()) {
  const estimate = estimatedMinutesDisplay(order);
  const created = orderTimestamp(order.createdAt);
  const elapsed = isActiveOrder(order) && Number.isFinite(created) &&
    Number.isFinite(now) && now >= created
    ? Math.floor((now - created) / 60000)
    : null;
  const over = elapsed === null || estimate === null ? null : Math.max(0, elapsed - estimate);
  return { elapsed, estimate, over, aboveEstimate: over !== null && over > 0 };
}

export function summarizeOrders(orders, now = Date.now()) {
  const counts = { New: 0, Pending: 0, InProgress: 0, Completed: 0, Cancelled: 0 };
  let aboveEstimate = 0;
  let withoutTiming = 0;
  const activeTableNumbers = new Set();

  for (const order of orders) {
    if (Object.hasOwn(counts, order.status)) counts[order.status]++;
    if (isActiveOrder(order) && order.tableNumber !== null && order.tableNumber !== undefined) {
      activeTableNumbers.add(order.tableNumber);
    }
    if (isActiveOrder(order)) {
      const timing = orderTiming(order, now);
      if (timing.aboveEstimate) aboveEstimate++;
      if (timing.over === null) withoutTiming++;
    }
  }

  return {
    ...counts,
    active: counts.New + counts.Pending + counts.InProgress,
    kitchenQueue: counts.Pending + counts.InProgress,
    total: orders.length,
    activeTables: activeTableNumbers.size,
    aboveEstimate,
    withoutTiming,
  };
}

export function filterMonitoringOrders(orders, status, table, now = Date.now()) {
  return newestOrders(orders.filter((order) => {
    const statusMatches = status === 'all' ||
      (status === 'active' ? isActiveOrder(order) :
       status === 'above' ? orderTiming(order, now).aboveEstimate : order.status === status);
    const tableMatches = table === 'all' ||
      (table === 'none' ? order.tableNumber == null : String(order.tableNumber) === table);
    return statusMatches && tableMatches;
  }));
}

export function groupOrdersByTable(orders) {
  const groups = new Map();
  for (const order of orders) {
    const tableNumber = order.tableNumber ?? null;
    if (!groups.has(tableNumber)) groups.set(tableNumber, { tableNumber, activeCount: 0, orders: [] });
    const group = groups.get(tableNumber);
    group.orders.push(order);
    if (isActiveOrder(order)) group.activeCount++;
  }
  return [...groups.values()].sort((a, b) => {
    if (a.tableNumber === null) return 1;
    if (b.tableNumber === null) return -1;
    return a.tableNumber - b.tableNumber;
  });
}
