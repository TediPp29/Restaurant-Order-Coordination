// Само ЛОКАЛНА демонстрация на евристиката от архитектурния проект.
// При реална интеграция PredictionService в ASP.NET Core е единственият източник на прогнозата.
export const LOAD_MULTIPLIERS = Object.freeze({ 1: 1, 2: 1.2, 3: 1.5 });

export function calculatePrediction(times, queueCount, loadLevel) {
  if (!Array.isArray(times) || times.length === 0 ||
      times.some((time) => typeof time !== 'number' || !Number.isFinite(time) || time <= 0)) {
    throw new Error('Времената за приготвяне трябва да са положителни числа.');
  }
  if (!Number.isInteger(queueCount) || queueCount < 0) {
    throw new Error('Броят чакащи поръчки трябва да е неотрицателно цяло число.');
  }
  if (![1, 2, 3].includes(loadLevel)) {
    throw new Error('Натоварването трябва да е ниво 1, 2 или 3.');
  }
  return Math.max(...times) * LOAD_MULTIPLIERS[loadLevel] + queueCount * 2;
}

export function countQueuedOrders(orders) {
  return orders.filter((order) => !order.paidAt && ['Pending', 'InProgress'].includes(order.status)).length;
}

// Не използваме quantity като множител: това е изрично одобрено правило на екипа.
// При липса на валидно време не показваме измислена прогноза.
export function estimateDemoOrderMinutes(order, dishes, orders, loadLevel) {
  if (!order?.items?.length || order.status === 'Completed') return null;
  const byId = new Map(dishes.map((dish) => [dish.id, dish]));
  const times = order.items.map((item) => byId.get(item.dishId)?.preparationMinutes);
  try {
    return Math.ceil(calculatePrediction(times, countQueuedOrders(orders), loadLevel));
  } catch {
    return null;
  }
}
