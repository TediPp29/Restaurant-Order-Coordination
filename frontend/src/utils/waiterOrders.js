import { tabletUsername } from '../auth/roles.js';
import { isActiveOrder, newestOrders } from './orders.js';

export function parseTableNumber(value) {
  return tabletUsername(value) ? Number(value) : null;
}

export function canWaiterEdit(order) {
  return order?.status === 'New' || order?.status === 'Pending';
}

export function canWaiterChangeStatus(order, nextStatus) {
  return (order?.status === 'New' && nextStatus === 'Pending') ||
    (canWaiterEdit(order) && nextStatus === 'Cancelled');
}

export function newWaiterOrders(orders) {
  return newestOrders(orders.filter((order) => order.status === 'New'));
}

export function newlyCompletedOrders(previousOrders, currentOrders) {
  if (previousOrders === null) return [];
  const previous = new Map(previousOrders.map((order) => [order.id, order.status]));
  return currentOrders.filter((order) =>
    order.status === 'Completed' && previous.get(order.id) !== 'Completed');
}

export function knownTableNumbers(orders, manualNumbers = []) {
  return [...new Set([...orders.map((order) => order.tableNumber), ...manualNumbers]
    .filter((number) => Number.isInteger(number) && number > 0))].sort((a, b) => a - b);
}

export function activeOrdersAtTable(orders, number) {
  return newestOrders(orders.filter((order) => order.tableNumber === number && isActiveOrder(order)));
}

export function cartFromOrder(order, dishes) {
  const active = new Map(dishes.filter((dish) => dish.isAvailable).map((dish) => [dish.id, dish]));
  return order.items.map((item) => {
    const dish = active.get(item.dishId);
    return {
      dishId: item.dishId,
      name: dish?.name ?? item.dishName,
      unitPrice: dish?.price ?? null,
      quantity: item.quantity,
      unavailable: !dish,
    };
  });
}

export function sameOrderForEdit(original, latest) {
  if (!latest || original.id !== latest.id || original.status !== latest.status ||
      original.tableNumber !== latest.tableNumber || original.items.length !== latest.items.length) return false;
  const quantities = new Map(latest.items.map((item) => [item.dishId, item.quantity]));
  return original.items.every((item) => quantities.get(item.dishId) === item.quantity);
}
