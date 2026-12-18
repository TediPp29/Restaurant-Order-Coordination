import { newestOrders } from './orders.js';

export const KITCHEN_LOAD_LEVELS = Object.freeze([
  { value: 1, label: 'Нормално' },
  { value: 2, label: 'Натоварено' },
  { value: 3, label: 'Много натоварено' },
]);

export function isKitchenLoadLevel(value) {
  return KITCHEN_LOAD_LEVELS.some((level) => level.value === value);
}

export function isKitchenState(state) {
  return Boolean(state && isKitchenLoadLevel(state.loadLevel) &&
    Number.isInteger(state.activeOrders) && state.activeOrders >= 0);
}

export function nextChefStatus(status) {
  if (status === 'Pending') return 'InProgress';
  if (status === 'InProgress') return 'Completed';
  return null;
}

export function kitchenOrderColumns(orders) {
  const newest = newestOrders(orders);
  return [
    { status: 'Pending', label: 'Чакащи', orders: newest.filter((order) => order.status === 'Pending').reverse() },
    { status: 'InProgress', label: 'Приготвят се', orders: newest.filter((order) => order.status === 'InProgress').reverse() },
   
    { status: 'Completed', label: 'Завършени', orders: newest.filter((order) => order.status === 'Completed').slice(0, 10) },
  ];
}
