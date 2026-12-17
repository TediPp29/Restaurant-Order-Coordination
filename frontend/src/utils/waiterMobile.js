import { openOrders, openTableOrders, billTotal, paymentRequestForTable, waiterForTable } from './tableBilling.js';

// Чисти функции за телефонния изглед. Не променят съхранените поръчки.
export function getWaiterTables(config, username) {
  return Array.from({ length: config.count }, (_, index) => index + 1)
    .filter((table) => waiterForTable(table, config) === username);
}

export function getWaiterTasks(orders, assignedTables) {
  const mine = openOrders(orders).filter((order) => assignedTables.includes(order.tableNumber));
  const payments = assignedTables.map((tableNumber) => ({
    tableNumber,
    payment: paymentRequestForTable(orders, tableNumber),
  })).filter((row) => row.payment);
  return { payments, newOrders: mine.filter((order) => order.status === 'New')
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')) };
}

export function tableSummaryForWaiter(orders, tableNumber) {
  const active = openTableOrders(orders, tableNumber);
  return {
    occupied: active.length > 0,
    orderCount: active.length,
    total: billTotal(active),
    paymentPending: Boolean(paymentRequestForTable(orders, tableNumber)),
  };
}
