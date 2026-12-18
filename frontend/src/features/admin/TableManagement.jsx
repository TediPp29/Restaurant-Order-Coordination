import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useApiList } from '../../hooks/useApiList.js';
import { useOrderUpdates } from '../../hooks/useOrderUpdates.js';
import LiveConnectionStatus from '../../components/shared/LiveConnectionStatus.jsx';
import { useKitchenState } from '../../hooks/useKitchenState.js';
import { listOrders, setKitchenLoad } from '../../services/api.js';
import { ORDER_STATUS_LABELS, formatOrderDate, isActiveOrder } from '../../utils/orders.js';
import { isKitchenLoadLevel } from '../../utils/kitchenOrders.js';
import { groupOrdersByTable, orderTiming, summarizeOrders, filterMonitoringOrders } from '../../utils/adminMonitoring.js';
import KitchenLoadControls from '../../components/panels/KitchenLoadControls.jsx';
import '../../styles/workflow.css';

const STATUS_FILTERS = [
  ['active', 'Активни'],
  ['above', 'Над прогнозата'],
  ['New', 'Нови'],
  ['Pending', 'Приети'],
  ['InProgress', 'В подготовка'],
  ['Completed', 'Завършени'],
  ['Cancelled', 'Отказани'],
  ['all', 'Всички'],
];

function Stat({ label, value, warning = false }) {
  return (
    <div className={`restora-panel-stat${warning ? ' restora-monitor-stat--warning' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function MonitoredOrder({ order, now }) {
  const timing = orderTiming(order, now);
  return (
    <div className="restora-admin-bill-order">
      <div className="restora-admin-bill-order-head">
        <strong>Поръчка №{order.id}</strong>
        <span className={`restora-workflow-status restora-workflow-status--${order.status}`}>
          {ORDER_STATUS_LABELS[order.status] ?? order.status}
        </span>
      </div>
      <small className="restora-panel-muted">Създадена: {formatOrderDate(order.createdAt)}</small>

      {isActiveOrder(order) && (
        <div className={`restora-monitor-timing${timing.aboveEstimate ? ' is-over' : ''}`}>
          <div><span>Изминало време</span><strong>{timing.elapsed === null ? '—' : `${timing.elapsed} мин.`}</strong></div>
          <div><span>Текуща прогноза</span><strong>{timing.estimate === null ? '—' : `${timing.estimate} мин.`}</strong></div>
          {timing.aboveEstimate && <p>⚠ Над текущата прогноза с {timing.over} мин.</p>}
        </div>
      )}

      <ul className="restora-monitor-items">
        {order.items.map((item) => (
          <li key={item.dishId}>{item.quantity} × {item.dishName}</li>
        ))}
      </ul>
    </div>
  );
}

export default function TableManagement() {
  const { profile } = useAuth();
  const ordersApi = useApiList(listOrders, profile.token, 10000);
  const stateApi = useKitchenState(profile.token);
  const [statusFilter, setStatusFilter] = useState('active');
  const [tableFilter, setTableFilter] = useState('all');
  const [now, setNow] = useState(Date.now);
  const [savingLoad, setSavingLoad] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const loadLock = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const orders = ordersApi.data;
  const summary = summarizeOrders(orders, now);
  const allGroups = groupOrdersByTable(orders);
  const groups = groupOrdersByTable(filterMonitoringOrders(orders, statusFilter, tableFilter, now));
  const isInitialLoad = ordersApi.loading && orders.length === 0;
  const busy = savingLoad || stateApi.loading || ordersApi.loading;

  function refresh() {
    setNow(Date.now());
    ordersApi.refresh();
    stateApi.refresh();
  }

  const liveStatus = useOrderUpdates({ token: profile.token, role: profile.role, onRefresh: refresh });

  async function changeLoad(level) {
    if (loadLock.current || stateApi.loading || stateApi.error || !stateApi.data ||
        !isKitchenLoadLevel(level) || stateApi.data.loadLevel === level) return;
    loadLock.current = true;
    setSavingLoad(true);
    setError('');
    setNotice('');
    try {
      await setKitchenLoad(level, profile.token);
      setNotice('Натоварването е обновено. Прогнозите се преизчисляват от сървъра.');
    } catch (cause) {
      setError(cause.message || 'Натоварването не може да бъде променено.');
    } finally {
      refresh();
      setSavingLoad(false);
      loadLock.current = false;
    }
  }

  return (
    <div className="restora-monitor">
      <header className="restora-admin-section-heading">
        <div><h2>Маси и поръчки</h2><LiveConnectionStatus status={liveStatus} /></div>
        <button type="button" className="restora-panel-secondary-btn" disabled={busy}
          onClick={refresh}>{busy ? 'Обновяване…' : 'Обнови'}</button>
      </header>

      {notice && <p className="restora-workflow-notice" role="status">{notice}</p>}
      {error && <p className="restora-workflow-error" role="alert">{error}</p>}
      <KitchenLoadControls state={stateApi.data} loading={stateApi.loading}
        error={stateApi.error} busy={savingLoad} onChange={changeLoad} />

      {ordersApi.error ? (
        <p className="restora-workflow-error" role="alert">{ordersApi.error}</p>
      ) : isInitialLoad ? (
        <p role="status">Зареждане на поръчките…</p>
      ) : (
        <>
          <div className="restora-panel-stats restora-monitor-stats" aria-label="Обобщение на поръчките">
            <Stat label="Активни поръчки" value={summary.active} />
            <Stat label="Маси с активни поръчки" value={summary.activeTables} />
            <Stat label="Над текущата прогноза" value={summary.aboveEstimate} warning={summary.aboveEstimate > 0} />
            <Stat label="Всички поръчки" value={summary.total} />
            <Stat label="Нови" value={summary.New} />
            <Stat label="Приети" value={summary.Pending} />
            <Stat label="В подготовка" value={summary.InProgress} />
            <Stat label="Завършени" value={summary.Completed} />
          </div>

          <section className="restora-panel-card restora-panel-card-spaced restora-monitor-results" aria-busy={ordersApi.loading}>
            <div className="restora-admin-section-heading">
              <h2>Поръчки по маси</h2>
              <span className="restora-panel-muted">{groups.reduce((count, group) => count + group.orders.length, 0)} показани</span>
            </div>
            <div className="restora-monitor-filters">
              <div>
                <label className="restora-panel-label" htmlFor="monitor-status">Статус</label>
                <select id="monitor-status" className="restora-panel-input" value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}>
                  {STATUS_FILTERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div>
                <label className="restora-panel-label" htmlFor="monitor-table">Маса</label>
                <select id="monitor-table" className="restora-panel-input" value={tableFilter}
                  onChange={(event) => setTableFilter(event.target.value)}>
                  <option value="all">Всички маси</option>
                  {allGroups.map(({ tableNumber }) => (
                    <option key={tableNumber ?? 'none'} value={tableNumber ?? 'none'}>
                      {tableNumber === null ? 'Без номер' : `Маса №${tableNumber}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="restora-panel-muted restora-monitor-explanation">
              „Над прогнозата“ означава, че изминалите цели минути от създаването са повече от текущата прогноза.
              Това е ориентир за възможно забавяне, а не измерено време на приготвяне.
              {summary.withoutTiming > 0 && ` Без достатъчно данни за сравнение: ${summary.withoutTiming} активни поръчки.`}
            </p>
            {groups.length === 0 ? (
              <div className="restora-monitor-empty">
                <p>{orders.length ? 'Няма поръчки за избраните филтри.' : 'Все още няма регистрирани поръчки.'}</p>
                {orders.length > 0 && <button type="button" className="restora-panel-secondary-btn"
                  onClick={() => { setStatusFilter('all'); setTableFilter('all'); }}>Покажи всички</button>}
              </div>
            ) : (
              <div className="restora-admin-table-grid restora-monitor-grid">
                {groups.map((group) => (
                  <article className="restora-panel-card restora-admin-table" key={group.tableNumber ?? 'none'}>
                    <div className="restora-admin-table-top">
                      <strong>{group.tableNumber === null ? 'Без номер на маса' : `Маса №${group.tableNumber}`}</strong>
                      <span className="restora-panel-muted">{group.orders.length} поръчки</span>
                    </div>
                    {group.orders.map((order) => <MonitoredOrder key={order.id} order={order} now={now} />)}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
