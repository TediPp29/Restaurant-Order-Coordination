export const apiBaseUrl = (import.meta.env?.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const errorMessages = {
  400: 'Провери въведените данни.',
  401: 'Невалидни данни за вход или изтекла сесия.',
  403: 'Нямаш права за тази операция.',
  404: 'Ресурсът не е намерен.',
  409: 'Данните вече съществуват или са променени.',
};

export async function apiRequest(path, { method = 'GET', body, token, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Няма връзка със сървъра. Провери дали API работи.');
  }

  const isJson = response.headers.get('content-type')?.includes('json');
  const data = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    throw new ApiError(
      data?.detail || errorMessages[response.status] || 'Възникна грешка в сървъра.',
      response.status,
    );
  }
  if (response.status !== 204 && data === null) {
    throw new ApiError('Сървърът върна неочакван отговор.', response.status);
  }
  return data;
}

export function createManagedUser({ username, password, role }, token) {
  return apiRequest('/api/admin/users', {
    method: 'POST',
    token,
    body: { username: username.trim(), password, role },
  });
}

export function getManagedUsers(token, signal) {
  return apiRequest('/api/admin/users', { token, signal });
}

export function deleteManagedUser(id, token) {
  return apiRequest(`/api/admin/users/${id}`, { method: 'DELETE', token });
}

export function getAdminDishes(token, signal) {
  return apiRequest('/api/admin/dishes', { token, signal });
}

export function saveAdminDish(values, token, id = null) {
  const body = {
    name: values.name.trim(),
    description: (values.description ?? '').trim() || null,
    preparationTimeMinutes: Number(values.preparationTimeMinutes),
    price: Number(values.price),
    isAvailable: values.isAvailable,
    imageUrl: (values.imageUrl ?? '').trim() || null,
  };
  return apiRequest(id === null ? '/api/admin/dishes' : `/api/admin/dishes/${id}`, {
    method: id === null ? 'POST' : 'PUT',
    body,
    token,
  });
}

export function searchMeals(query, mode, token, signal) {
  const encoded = encodeURIComponent(query.trim());
  const path = mode === 'category'
    ? `/api/admin/meals/categories/${encoded}`
    : `/api/admin/meals/search?name=${encoded}`;
  return apiRequest(path, { token, signal });
}

export function getMeal(id, token, signal) {
  return apiRequest(`/api/admin/meals/${encodeURIComponent(id)}`, { token, signal });
}

export function importMeal(id, values, token) {
  return apiRequest(`/api/admin/meals/${encodeURIComponent(id)}/import`, {
    method: 'POST',
    token,
    body: {
      price: Number(values.price),
      preparationTimeMinutes: Number(values.preparationTimeMinutes),
    },
  });
}

export function getActiveDishes(token, signal) {
  return apiRequest('/api/dishes', { token, signal });
}

export function createOrder({ tableNumber, items }, token) {
  return apiRequest('/api/orders', {
    method: 'POST',
    token,
    body: { tableNumber, items: items.map(({ dishId, quantity }) => ({ dishId, quantity })) },
  });
}

export function getMyOrders(token, signal) {
  return apiRequest('/api/orders/mine', { token, signal });
}

export function getOrderById(id, token, signal) {
  return apiRequest(`/api/orders/${id}`, { token, signal });
}

export function changeOrderStatus(id, status, token) {
  return apiRequest(`/api/orders/${id}/status`, {
    method: 'PATCH',
    token,
    body: { status },
  });
}

export function listOrders(token, signal) {
  return apiRequest('/api/orders', { token, signal });
}

export function updateOrder(id, { tableNumber, items }, token) {
  return apiRequest(`/api/orders/${id}`, {
    method: 'PUT',
    token,
    body: { tableNumber, items: items.map(({ dishId, quantity }) => ({ dishId, quantity })) },
  });
}

export function getKitchenState(token, signal) {
  return apiRequest('/api/kitchen/state', { token, signal });
}

export function setKitchenLoad(loadLevel, token) {
  return apiRequest('/api/kitchen/load', {
    method: 'PUT',
    token,
    body: { loadLevel },
  });
}
