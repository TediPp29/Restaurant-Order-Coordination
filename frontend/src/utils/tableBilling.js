// Чисти функции за демонстрационните маси, разпределяне и сметки.
// Данните НЕ представляват реални плащания или защитена регистрация.
export const DEFAULT_TABLE_COUNT = 12;
export const DEMO_WAITER_NAMES = Object.freeze(['waiter1', 'waiter2', 'waiter3', 'waiter4', 'waiter5']);
export const TABLE_CONFIG_KEY = 'restora-demo-table-config-v1';

export function defaultTableConfig() {
  return { count: DEFAULT_TABLE_COUNT, waiterCount: 5, assignments: {} };
}

export function validateTableCount(value, orders = []) {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    throw new Error('Броят маси трябва да е цяло число между 1 и 100.');
  }
  const highestOpen = Math.max(0, ...openOrders(orders).map((order) => order.tableNumber));
  if (count < highestOpen) {
    throw new Error(`Не може да намалиш броя под маса №${highestOpen}, която има неплатена сметка.`);
  }
  return count;
}

export function loadTableConfig(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(TABLE_CONFIG_KEY) || 'null');
    if (!parsed || !Number.isInteger(parsed.count) || parsed.count < 1 || parsed.count > 100) return defaultTableConfig();
    return { count: parsed.count, waiterCount: [1,2,3,4,5].includes(parsed.waiterCount) ? parsed.waiterCount : 5, assignments: parsed.assignments && typeof parsed.assignments === 'object' ? parsed.assignments : {} };
  } catch {
    return defaultTableConfig();
  }
}

export function waiterForTable(tableNumber, config = defaultTableConfig()) {
  if (!Number.isInteger(tableNumber) || tableNumber < 1) throw new Error('Невалиден номер на маса.');
  const activeWaiters = DEMO_WAITER_NAMES.slice(0, [1,2,3,4,5].includes(config.waiterCount) ? config.waiterCount : 5);
  const selected = config.assignments?.[tableNumber];
  return activeWaiters.includes(selected)
    ? selected
    : activeWaiters[tableNumber % activeWaiters.length];
}

export function openOrders(orders) {
  return orders.filter((order) => !order.paidAt);
}

export function openTableOrders(orders, tableNumber) {
  return openOrders(orders).filter((order) => order.tableNumber === tableNumber);
}

export function billTotal(orders) {
  return Math.round(orders.reduce((sum, order) => sum + Math.round((order.total || 0) * 100), 0)) / 100;
}

export function paymentRequestForTable(orders, tableNumber) {
  return openTableOrders(orders, tableNumber).find((order) => order.paymentRequest)?.paymentRequest ?? null;
}

export function tableIsFree(orders, tableNumber) {
  return openTableOrders(orders, tableNumber).length === 0;
}

export function tableIsReadyToPay(orders, tableNumber) {
  const rows = openTableOrders(orders, tableNumber);
  return rows.length > 0 && rows.every((order) => order.items.every((item) => item.status === 'Served'));
}

export function requestTablePayment(orders, tableNumber, method, at) {
  if (!['cash', 'card'].includes(method)) throw new Error('Непознат начин на плащане.');
  if (!tableIsReadyToPay(orders, tableNumber)) throw new Error('Плащане може да се заяви след сервиране на всички артикули.');
  if (paymentRequestForTable(orders, tableNumber)) throw new Error('Вече има активна заявка за плащане.');
  const paymentRequest = { method, requestedAt: at };
  return orders.map((order) => (!order.paidAt && order.tableNumber === tableNumber)
    ? { ...order, paymentRequest, updatedAt: at }
    : order);
}

export function confirmTablePayment(orders, tableNumber, username, at, config = defaultTableConfig()) {
  const request = paymentRequestForTable(orders, tableNumber);
  if (!request) throw new Error('Няма заявка за плащане на тази маса.');
  if (waiterForTable(tableNumber, config) !== username) throw new Error('Тази маса е разпределена към друг сервитьор.');
  if (!tableIsReadyToPay(orders, tableNumber)) throw new Error('Още има несервирани артикули.');
  return orders.map((order) => (!order.paidAt && order.tableNumber === tableNumber)
    ? { ...order, paidAt: at, paidBy: username, paymentMethod: request.method, paymentRequest: null, updatedAt: at,
      history: [...(order.history || []), { action: 'BillClosed', username, at }] }
    : order);
}

export function addWaiterOrder(orders, order, username, config = defaultTableConfig()) {
  if (waiterForTable(order.tableNumber, config) !== username) throw new Error('Масата е разпределена към друг сервитьор.');
  if (order.tableNumber > config.count) throw new Error('Масата не съществува.');
  if (paymentRequestForTable(orders, order.tableNumber)) throw new Error('Тече плащане. Не могат да се добавят артикули.');
  if (orders.some((existing) => existing.id === order.id)) throw new Error('Дублиран номер на поръчка.');
  return [...orders, { ...order, source: 'waiter', enteredBy: username, status: 'Pending', acceptedBy: username,
    acceptedAt: order.createdAt, history: [{ action: 'Accepted', username, at: order.createdAt }] }];
}

// Чисти функции за административния изглед. "Заета" означава неплатена сметка.
// Затворените поръчки остават в историята и НЕ заемат маса.
export function summarizeTables(orders, tableCount) {
  const tables = Array.from({ length: tableCount }, (_, index) => {
    const number = index + 1;
    const activeOrders = openTableOrders(orders, number);
    const total = billTotal(activeOrders);
    const paymentRequest = paymentRequestForTable(orders, number);
    return {
      number,
      occupied: activeOrders.length > 0,
      orderCount: activeOrders.length,
      itemCount: activeOrders.reduce((sum, order) =>
        sum + order.items.reduce((quantity, item) => quantity + item.quantity, 0), 0),
      total,
      paymentRequest,
      activeOrders,
    };
  });

  const occupiedCount = tables.filter((table) => table.occupied).length;
  const awaitingPayment = tables.filter((table) => Boolean(table.paymentRequest)).length;
  const openTotalCents = tables.reduce((sum, table) => sum + Math.round(table.total * 100), 0);
  const paidTotalCents = orders.filter((order) => order.paidAt)
    .reduce((sum, order) => sum + Math.round((order.total ?? 0) * 100), 0);

  return {
    tables,
    occupiedCount,
    freeCount: tableCount - occupiedCount,
    awaitingPayment,
    openTotal: openTotalCents / 100,
    paidTotal: paidTotalCents / 100,
  };
}
