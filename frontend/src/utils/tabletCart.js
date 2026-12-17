// Помощни функции за локалната демонстрация на клиентския таблет.
// Тези функции не извършват API заявки и не обработват реални плащания.
export const TABLET_CATEGORIES = Object.freeze([
  'Напитки',
  'Основни',
  'Предястия',
  'Десерти',
]);

export const DEMO_TABLE_NUMBER = 5;
export const DEMO_ORDERS_KEY = 'restora-demo-orders-v1';

export function addToCart(cart, dish) {
  if (!dish || !dish.isAvailable) return cart;

  const existing = cart.find((item) => item.dishId === dish.id);
  if (existing) {
    return cart.map((item) =>
      item.dishId === dish.id ? { ...item, quantity: item.quantity + 1 } : item,
    );
  }

  return [
    ...cart,
    {
      dishId: dish.id,
      name: dish.name,
      unitPrice: dish.price,
      station: dish.station,
      quantity: 1,
    },
  ];
}

export function changeCartQuantity(cart, dishId, delta) {
  if (!Number.isInteger(delta) || delta === 0) return cart;

  return cart
    .map((item) =>
      item.dishId === dishId ? { ...item, quantity: item.quantity + delta } : item,
    )
    .filter((item) => item.quantity > 0);
}

export function removeFromCart(cart, dishId) {
  return cart.filter((item) => item.dishId !== dishId);
}

export function cartItemCount(cart) {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

export function cartTotal(cart) {
  // Сумираме в центове, за да не натрупваме грешки от дробни числа.
  const cents = cart.reduce(
    (total, item) => total + Math.round(item.unitPrice * 100) * item.quantity,
    0,
  );
  return cents / 100;
}

export function createDemoOrder(cart, { id, tableNumber, createdAt, clientSessionId }) {
  if (!cart.length) throw new Error('Не може да бъде изпратена празна поръчка.');
  if (!id || !Number.isInteger(tableNumber) || tableNumber < 1) {
    throw new Error('Невалиден номер на поръчка или маса.');
  }

  return {
    id,
    tableNumber,
    createdAt,
    ...(clientSessionId ? { clientSessionId } : {}),
    status: 'New',
    total: cartTotal(cart),
    items: cart.map((item) => ({
      id: `${id}-${item.dishId}`,
      dishId: item.dishId,
      name: item.name,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      station: item.station,
      status: 'Pending',
    })),
  };
}

export function loadDemoOrders(storage) {
  const raw = storage.getItem(DEMO_ORDERS_KEY);
  if (!raw) return [];
  const orders = JSON.parse(raw);
  if (!Array.isArray(orders)) throw new Error('Невалиден формат на демо поръчките.');
  return orders;
}

export function saveDemoOrder(storage, order) {
  const orders = loadDemoOrders(storage);
  if (orders.some((existing) => existing.id === order.id)) {
    throw new Error('Поръчка с този номер вече съществува.');
  }
  storage.setItem(DEMO_ORDERS_KEY, JSON.stringify([...orders, order]));
}
