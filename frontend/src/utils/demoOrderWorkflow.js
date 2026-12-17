// Етап 7: всяка позиция се сервира независимо от останалите.
// Чисти функции — без React, localStorage или HTTP.
export const ORDER_STATUS_LABELS = Object.freeze({
  New: 'Нова',
  Pending: 'Приета / чака',
  InProgress: 'В изпълнение',
  Ready: 'Готова за сервиране',
  Completed: 'Изцяло сервирана',
});

export const ITEM_STATUS_LABELS = Object.freeze({
  Pending: 'Чака',
  InProgress: 'Приготвя се',
  Ready: 'За сервиране',
  Served: 'Сервирано',
});

export const STATION_LABELS = Object.freeze({ BAR: 'Бар', KITCHEN: 'Кухня' });

function addHistory(order, { action, username, at, itemId = null }) {
  return [
    ...(order.history ?? []),
    { action, username, at, ...(itemId ? { itemId } : {}) },
  ];
}

// Завършена поръчка = всяка позиция е действително сервирана.
// Готовите позиции НЕ чакат останалите, за да бъдат сервирани.
export function deriveOrderStatus(items) {
  if (!items.length) throw new Error('Поръчката трябва да съдържа артикули.');
  if (items.every((item) => item.status === 'Served')) return 'Completed';
  if (items.every((item) => ['Ready', 'Served'].includes(item.status))) return 'Ready';
  if (items.some((item) => ['InProgress', 'Ready', 'Served'].includes(item.status))) return 'InProgress';
  return 'Pending';
}

export function acceptDemoOrder(order, username, at) {
  if (order.status !== 'New') throw new Error('Само нова поръчка може да бъде приета.');
  return {
    ...order,
    status: 'Pending',
    acceptedBy: username,
    acceptedAt: at,
    updatedAt: at,
    history: addHistory(order, { action: 'Accepted', username, at }),
  };
}

export function advanceDemoOrderItem(order, itemId, station, username, at) {
  if (order.paidAt) throw new Error('Платена поръчка не може да се променя.');
  if (order.status === 'New') throw new Error('Поръчката трябва първо да бъде приета от сервитьор.');
  if (order.status === 'Completed') throw new Error('Сервирана поръчка не може да се променя.');
  if (!Object.hasOwn(STATION_LABELS, station)) throw new Error('Невалидна работна станция.');

  const item = order.items.find((entry) => entry.id === itemId);
  if (!item) throw new Error('Артикулът не е намерен.');
  if (item.station !== station) throw new Error('Тази станция няма достъп до артикула.');
  if (item.status === 'Ready') throw new Error('Артикулът вече е готов.');
  if (item.status === 'Served') throw new Error('Артикулът вече е сервиран.');
  if (!['Pending', 'InProgress'].includes(item.status)) throw new Error('Неизвестен статус на артикула.');

  const nextStatus = item.status === 'Pending' ? 'InProgress' : 'Ready';
  const items = order.items.map((entry) => entry.id === itemId
    ? { ...entry, status: nextStatus, updatedAt: at, updatedBy: username }
    : entry,
  );

  return {
    ...order,
    items,
    status: deriveOrderStatus(items),
    updatedAt: at,
    history: addHistory(order, {
      action: nextStatus === 'InProgress' ? 'ItemStarted' : 'ItemReady',
      username, at, itemId,
    }),
  };
}

// Сервитьорът може да сервира една готова позиция, докато други още се готвят.
export function serveDemoOrderItem(order, itemId, username, at) {
  if (order.paidAt) throw new Error('Платена поръчка не може да се променя.');
  if (order.status === 'New') throw new Error('Поръчката трябва първо да бъде приета.');
  if (order.status === 'Completed') throw new Error('Поръчката вече е сервирана.');

  const item = order.items.find((entry) => entry.id === itemId);
  if (!item) throw new Error('Артикулът не е намерен.');
  if (item.status === 'Served') throw new Error('Артикулът вече е сервиран.');
  if (item.status !== 'Ready') throw new Error('Само готов артикул може да бъде сервиран.');

  const items = order.items.map((entry) => entry.id === itemId
    ? { ...entry, status: 'Served', servedBy: username, servedAt: at, updatedAt: at, updatedBy: username }
    : entry,
  );
  const status = deriveOrderStatus(items);
  const nextOrder = {
    ...order,
    items,
    status,
    updatedAt: at,
    history: addHistory(order, { action: 'ItemServed', username, at, itemId }),
  };
  return status === 'Completed'
    ? { ...nextOrder, completedBy: username, completedAt: at }
    : nextOrder;
}

// Съвместимост със стария тест/код на Етап 6. Интерфейсът вече НЕ предлага
// общо сервиране; използва serveDemoOrderItem за всяка готова позиция.
export function completeDemoOrder(order, username, at) {
  if (order.status !== 'Ready' || order.items.some((item) => !['Ready', 'Served'].includes(item.status))) {
    throw new Error('Поръчката може да бъде сервирана само когато всички артикули са готови.');
  }
  return {
    ...order,
    items: order.items.map((item) => item.status === 'Served' ? item : {
      ...item, status: 'Served', servedBy: username, servedAt: at, updatedAt: at, updatedBy: username,
    }),
    status: 'Completed',
    completedBy: username,
    completedAt: at,
    updatedAt: at,
    history: addHistory(order, { action: 'Completed', username, at }),
  };
}

// Позициите за сервиране се показват независимо от статуса на цялата поръчка.
export function readyForServing(orders) {
  return orders
    .filter((order) => !order.paidAt && !['New', 'Completed'].includes(order.status))
    .flatMap((order) => order.items
      .filter((item) => item.status === 'Ready')
      .map((item) => ({
        ...item,
        orderId: order.id,
        tableNumber: order.tableNumber,
        createdAt: order.createdAt,
      })),
    )
    .sort((a, b) => (a.updatedAt ?? a.createdAt ?? '').localeCompare(b.updatedAt ?? b.createdAt ?? ''));
}

export function stationItems(orders, station) {
  return orders
    .filter((order) => !order.paidAt && !['New', 'Completed'].includes(order.status))
    .flatMap((order) => order.items
      .filter((item) => item.station === station && item.status !== 'Served')
      .map((item) => ({
        ...item,
        orderId: order.id,
        tableNumber: order.tableNumber,
        createdAt: order.createdAt,
      })),
    );
}
