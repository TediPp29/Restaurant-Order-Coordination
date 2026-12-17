import {
  addWaiterOrder, requestTablePayment, confirmTablePayment, openTableOrders,
  paymentRequestForTable, waiterForTable,
} from '../utils/tableBilling.js';
import { readTableConfig } from './demoTableStore.js';
import {
  DEMO_ORDERS_KEY,
  loadDemoOrders,
  saveDemoOrder,
} from '../utils/tabletCart.js';
import {
  acceptDemoOrder,
  advanceDemoOrderItem,
  completeDemoOrder,
  serveDemoOrderItem,
} from '../utils/demoOrderWorkflow.js';

export const DEMO_ORDERS_CHANGED = 'restora:demo-orders-changed';

function emitOrdersChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(DEMO_ORDERS_CHANGED));
  }
}

export function readDemoOrders() {
  if (typeof window === 'undefined') return [];
  try {
    return loadDemoOrders(window.localStorage);
  } catch {
    return [];
  }
}

export function submitDemoOrder(order) {
  const config = readTableConfig();
  if (order.tableNumber > config.count) throw new Error('Тази маса не е конфигурирана.');
  if (paymentRequestForTable(readDemoOrders(), order.tableNumber)) {
    throw new Error('За тази маса се обработва плащане.');
  }
  saveDemoOrder(window.localStorage, order);
  emitOrdersChanged();
}

export function updateStoredOrder(storage, orderId, transformer) {
  const orders = loadDemoOrders(storage);
  const index = orders.findIndex((order) => order.id === orderId);
  if (index < 0) throw new Error('Поръчката не е намерена.');

  const nextOrder = transformer(orders[index]);
  const nextOrders = orders.map((order, position) => position === index ? nextOrder : order);
  storage.setItem(DEMO_ORDERS_KEY, JSON.stringify(nextOrders));
  return nextOrder;
}

function updateAndNotify(orderId, transformer) {
  const updated = updateStoredOrder(window.localStorage, orderId, transformer);
  emitOrdersChanged();
  return updated;
}

export function waiterAcceptOrder(orderId, username) {
  return updateAndNotify(orderId, (order) => {
    if (waiterForTable(order.tableNumber, readTableConfig()) !== username) {
      throw new Error('Масата е възложена на друг сервитьор.');
    }
    return acceptDemoOrder(order, username, new Date().toISOString());
  });
}

export function stationAdvanceItem(orderId, itemId, station, username) {
  return updateAndNotify(orderId, (order) =>
    advanceDemoOrderItem(order, itemId, station, username, new Date().toISOString()),
  );
}

export function waiterServeItem(orderId, itemId, username) {
  return updateAndNotify(orderId, (order) => {
    if (waiterForTable(order.tableNumber, readTableConfig()) !== username) {
      throw new Error('Масата е възложена на друг сервитьор.');
    }
    return serveDemoOrderItem(order, itemId, username, new Date().toISOString());
  });
}

export function waiterAddOrder(order, username) {
  const next = addWaiterOrder(readDemoOrders(), order, username, readTableConfig());
  window.localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(next));
  emitOrdersChanged();
}

export function customerRequestPayment(tableNumber, method) {
  const next = requestTablePayment(readDemoOrders(), tableNumber, method, new Date().toISOString());
  window.localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(next));
  emitOrdersChanged();
}

export function waiterConfirmPayment(tableNumber, username) {
  const next = confirmTablePayment(readDemoOrders(), tableNumber, username, new Date().toISOString(), readTableConfig());
  window.localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(next));
  emitOrdersChanged();
}

export function waiterCompleteOrder(orderId, username) {
  return updateAndNotify(orderId, (order) => completeDemoOrder(order, username, new Date().toISOString()));
}

export function clearDemoOrders() {
  window.localStorage.removeItem(DEMO_ORDERS_KEY);
  emitOrdersChanged();
}
