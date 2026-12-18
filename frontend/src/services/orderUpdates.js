import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { apiBaseUrl } from './api.js';

export const ORDER_EVENT = 'OrderStatusChanged';

export function normalizeOrderIds(ids) {
  return [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0 && id <= 2147483647))]
    .sort((a, b) => a - b);
}

export function createOrdersConnection(token) {
  return new HubConnectionBuilder()
    .withUrl(`${apiBaseUrl}/hubs/orders`, { accessTokenFactory: () => token })
    .withAutomaticReconnect([0, 2000, 10000, 30000])
    .configureLogging(LogLevel.None)
    .build();
}

export function watchOrders({
  token, role, orderIds = [], onRefresh, onStatus,
  createConnection = createOrdersConnection, retryMs = 10000, batchMs = 150,
}) {
  const customer = role === 'Customer';
  const ids = normalizeOrderIds(orderIds);
  const staff = ['Waiter', 'Chef', 'Manager'].includes(role);
  if (!token || (!staff && (!customer || ids.length === 0))) {
    onStatus('idle');
    return () => {};
  }

  const connection = createConnection(token);
  const allowedIds = new Set(ids);
  let disposed = false;
  let generation = 0;
  let retryTimer = null;
  let refreshTimer = null;

  function current(version) {
    return !disposed && generation === version;
  }

  function queueRefresh() {
    if (disposed || refreshTimer !== null) return;
    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      if (!disposed) onRefresh();
    }, batchMs);
  }

  function handleUpdate(update) {
    const id = update?.orderId ?? update?.OrderId;
    if (Number.isInteger(id) && id > 0 && (staff || allowedIds.has(id))) {
      queueRefresh();
    }
  }

  function scheduleRetry() {
    if (disposed || retryTimer !== null) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      void start();
    }, retryMs);
  }

  async function synchronize(version) {
    if (customer) {
      for (const id of ids) {
        if (!current(version)) return;
        const joined = await connection.invoke('JoinOrderGroup', id);
        if (!joined) throw new Error('Няма достъп до групата на поръчката.');
      }
    }
    if (!current(version)) return;
    onStatus('connected');
    queueRefresh();
  }

  function recover(version) {
    if (!current(version)) return;
    generation++;
    onStatus('fallback');
    void connection.stop().catch(() => {}).finally(scheduleRetry);
  }

  async function start() {
    if (disposed) return;
    const version = ++generation;
    onStatus('connecting');
    try {
      await connection.start();
      if (current(version)) await synchronize(version);
    } catch {
      recover(version);
    }
  }

  connection.on(ORDER_EVENT, handleUpdate);
  connection.onreconnecting(() => {
    generation++;
    if (!disposed) onStatus('reconnecting');
  });
  connection.onreconnected(() => {
    if (disposed) return;
    const version = ++generation;
    void synchronize(version).catch(() => recover(version));
  });
  connection.onclose(() => {
    generation++;
    if (disposed) return;
    onStatus('fallback');
    scheduleRetry();
  });
  void start();

  return () => {
    disposed = true;
    generation++;
    clearTimeout(retryTimer);
    clearTimeout(refreshTimer);
    connection.off(ORDER_EVENT, handleUpdate);
    void connection.stop().catch(() => {});
  };
}
