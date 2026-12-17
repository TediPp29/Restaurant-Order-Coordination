import {
  TABLE_CONFIG_KEY, loadTableConfig, validateTableCount, DEMO_WAITER_NAMES,
} from '../utils/tableBilling.js';

export const TABLE_CONFIG_CHANGED = 'restora:demo-tables-changed';

export function readTableConfig() {
  return loadTableConfig(window.localStorage);
}

export function saveTableCount(count, orders) {
  const nextCount = validateTableCount(count, orders);
  const config = readTableConfig();
  window.localStorage.setItem(TABLE_CONFIG_KEY, JSON.stringify({ ...config, count: nextCount }));
  window.dispatchEvent(new Event(TABLE_CONFIG_CHANGED));
}

export function assignTableWaiter(tableNumber, waiter) {
  const config = readTableConfig();
  if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > config.count) throw new Error('Невалидна маса.');
  if (!DEMO_WAITER_NAMES.slice(0, config.waiterCount).includes(waiter)) throw new Error('Невалиден или неактивен сервитьор.');
  window.localStorage.setItem(TABLE_CONFIG_KEY, JSON.stringify({ ...config, assignments: { ...config.assignments, [tableNumber]: waiter } }));
  window.dispatchEvent(new Event(TABLE_CONFIG_CHANGED));
}

export function saveWaiterCount(count) {
  const number = Number(count);
  if (!Number.isInteger(number) || number < 1 || number > 5) throw new Error('Демо броят сервитьори трябва да е от 1 до 5.');
  const config = readTableConfig();
  const assignments = Object.fromEntries(Object.entries(config.assignments)
    .filter(([, waiter]) => DEMO_WAITER_NAMES.slice(0, number).includes(waiter)));
  window.localStorage.setItem(TABLE_CONFIG_KEY, JSON.stringify({ ...config, waiterCount: number, assignments }));
  window.dispatchEvent(new Event(TABLE_CONFIG_CHANGED));
}
