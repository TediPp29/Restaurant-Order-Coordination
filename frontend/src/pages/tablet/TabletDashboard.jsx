import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useOrderUpdates } from '../../hooks/useOrderUpdates.js';
import LiveConnectionStatus from '../../components/shared/LiveConnectionStatus.jsx';
import { tabletTableNumber, tabletUsername } from '../../auth/roles.js';
import DishDetailsDialog from '../../components/tablet/DishDetailsDialog.jsx';
import { getActiveDishes, createOrder, getMyOrders, getOrderById, changeOrderStatus } from '../../services/api.js';
import { addToCart, changeCartQuantity, removeFromCart, cartItemCount, cartTotal,
  orderItemsFromCart, synchronizeCart } from '../../utils/tabletCart.js';
import { ORDER_STATUS_LABELS, isActiveOrder, estimatedMinutesDisplay, newestOrders,
  formatOrderDate } from '../../utils/orders.js';
import { loadVisitOrderIds, saveVisitOrderIds } from '../../utils/tabletVisit.js';
import '../../styles/tablet.css';

export default function TabletDashboard() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();
  const fixedTable = tabletTableNumber(profile);
  const [manualTable, setManualTable] = useState('');
  const [dishes, setDishes] = useState([]);
  const [search, setSearch] = useState('');
  const [menuVisible, setMenuVisible] = useState(true);
  const [selectedDishId, setSelectedDishId] = useState(null);
  const [cart, setCart] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [visitIds, setVisitIds] = useState(() => fixedTable === null ? [] : loadVisitOrderIds(profile.userId));
  const [orders, setOrders] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [menuError, setMenuError] = useState('');
  const [ordersError, setOrdersError] = useState('');
  const [actionError, setActionError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [notice, setNotice] = useState('');
  const [menuRevision, setMenuRevision] = useState(0);
  const [ordersRevision, setOrdersRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const mutationLock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setMenuLoading(true);
    setMenuError('');
    getActiveDishes(profile.token, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setDishes(result);
        setCart((previous) => synchronizeCart(previous, result));
        setConfirmOpen(false);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setMenuError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setMenuLoading(false);
      });
    return () => controller.abort();
  }, [profile.token, menuRevision]);

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;
    async function refreshOrders() {
      if (inFlight) return;
      inFlight = true;
      setOrdersLoading(true);
      try {
        // Споделеният таблет не зарежда всички поръчки на потребителя.
        const result = fixedTable === null
          ? await getMyOrders(profile.token, controller.signal)
          : await Promise.all(visitIds.map((id) => getOrderById(id, profile.token, controller.signal)));
        if (!controller.signal.aborted) {
          setOrders(newestOrders(result.filter((order) => order.userId === profile.userId &&
            (fixedTable === null || visitIds.includes(order.id)))));
          setOrdersError('');
        }
      } catch (cause) {
        if (!controller.signal.aborted) setOrdersError(cause.message);
      } finally {
        inFlight = false;
        if (!controller.signal.aborted) setOrdersLoading(false);
      }
    }
    refreshOrders();
    // Резервна REST проверка при прекъсване или пропуснато събитие.
    const interval = setInterval(refreshOrders, 10000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [profile.token, profile.userId, fixedTable, visitIds, ordersRevision]);

  const visibleDishes = dishes.filter((dish) => dish.isAvailable &&
    dish.name.toLowerCase().includes(search.trim().toLowerCase()));
  const selectedDish = dishes.find((dish) => dish.id === selectedDishId && dish.isAvailable);
  const itemCount = cartItemCount(cart);
  const total = cartTotal(cart);
  const tableInputValid = fixedTable !== null || !manualTable.trim() || Boolean(tabletUsername(manualTable));
  const tableNumber = fixedTable !== null ? fixedTable : manualTable.trim() && tableInputValid ? Number(manualTable) : null;
  const cannotSubmit = busy || menuLoading || Boolean(menuError) ||
    !tableInputValid || cart.length === 0 || cart.some((item) => item.unavailable);
  const hasActiveOrders = orders.some(isActiveOrder);
  const liveStatus = useOrderUpdates({
    token: profile.token,
    role: profile.role,
    orderIds: orders.filter((order) => isActiveOrder(order) && order.userId === profile.userId &&
      (fixedTable === null || visitIds.includes(order.id))).map((order) => order.id),
    onRefresh: () => setOrdersRevision((value) => value + 1),
  });

  function handleAdd(dish) {
    if (busy || menuLoading || menuError || !dish.isAvailable) return;
    setCart((previous) => addToCart(previous, dish));
    setConfirmOpen(false);
    setSubmitError('');
  }

  function handleQuantity(id, delta) {
    if (busy) return;
    setCart((previous) => changeCartQuantity(previous, id, delta));
    setConfirmOpen(false);
  }

  function handleRemove(id) {
    if (busy) return;
    setCart((previous) => removeFromCart(previous, id));
    setConfirmOpen(false);
  }

  function updateOrder(saved) {
    setOrders((previous) => newestOrders([...previous.filter((order) => order.id !== saved.id), saved]));
  }

  async function handleSubmit() {
    if (mutationLock.current || cannotSubmit) return;
    mutationLock.current = true;
    setBusy(true);
    setSubmitError('');
    setActionError('');
    setNotice('');
    try {
      const order = await createOrder({ tableNumber, items: orderItemsFromCart(cart) }, profile.token);
      if (fixedTable !== null) {
        const ids = [...new Set([...visitIds, order.id])];
        setVisitIds(ids);
        const stored = saveVisitOrderIds(profile.userId, ids);
        setNotice(stored ? `Поръчка №${order.id} е изпратена.` :
          `Поръчка №${order.id} е изпратена. Браузърът не може да запази текущото посещение след презареждане.`);
      } else {
        setNotice(`Поръчка №${order.id} е изпратена.`);
      }
      updateOrder(order);
      setCart([]);
      setConfirmOpen(false);
      setMenuVisible(false);
      setOrdersRevision((value) => value + 1);
    } catch (cause) {
      setSubmitError(cause.status === 0 || cause.status >= 500
        ? `${cause.message} Провери със сервитьор дали поръчката е получена, преди да опиташ отново.`
        : cause.message);
      setConfirmOpen(false);
      setMenuRevision((value) => value + 1);
    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  async function cancelOrder(order) {
    if (mutationLock.current || order.status !== 'New') return;
    if (!window.confirm(`Да откажем ли поръчка №${order.id}?`)) return;
    mutationLock.current = true;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const saved = await changeOrderStatus(order.id, 'Cancelled', profile.token);
      updateOrder(saved);
      setNotice(`Поръчка №${saved.id} е отказана.`);
    } catch (cause) {
      setActionError(cause.message);
    } finally {
      mutationLock.current = false;
      setBusy(false);
      setOrdersRevision((value) => value + 1);
    }
  }

  function startNewVisit() {
    if (fixedTable === null || busy || hasActiveOrders || ordersLoading || ordersError) return;
    if (!window.confirm('Да започнем ли ново посещение? Предишните поръчки няма да се показват на таблета.')) return;
    if (!saveVisitOrderIds(profile.userId, [])) {
      setActionError('Браузърът не можа да изчисти запазеното посещение.');
      return;
    }
    setVisitIds([]);
    setOrders([]);
    setCart([]);
    setConfirmOpen(false);
    setSelectedDishId(null);
    setSearch('');
    setNotice('');
    setActionError('');
    setSubmitError('');
    setMenuVisible(true);
    setMenuRevision((value) => value + 1);
  }

  function handleLogout() {
    if (busy) return;
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="restora-tablet-shell">
      <header className="restora-tablet-header">
        <div>
          <span className="restora-tablet-kicker">Дигитално меню</span>
          <strong className="restora-tablet-brand">🍴 Restora</strong>
        </div>
        <div className="restora-tablet-header-right">
          <div className="restora-tablet-table">{fixedTable !== null ? `Маса №${fixedTable}` : profile.username}</div>
          <button type="button" className="restora-tablet-menu-toggle"
            aria-controls="tablet-menu-content" aria-expanded={menuVisible}
            onClick={() => { setMenuVisible((value) => !value); setSelectedDishId(null); }}>
            {menuVisible ? '▴ Скрий менюто' : '▾ Покажи менюто'}
          </button>
          <button className="restora-tablet-logout" type="button" disabled={busy} onClick={handleLogout}>Изход</button>
        </div>
      </header>

      <main>
        <div id="tablet-menu-content" hidden={!menuVisible}>
          <div className="restora-tablet-main">
            <section className="restora-tablet-menu" aria-busy={menuLoading}>
              <div className="restora-tablet-heading">
                <h1>Меню</h1>
                <span>{visibleDishes.length} артикула</span>
              </div>

              <div className="restora-tablet-search-row">
                <label htmlFor="tablet-search">Търси ястие по име</label>
                <div className="restora-tablet-search-controls">
                  <input id="tablet-search" type="search" value={search} placeholder="Име на ястие"
                    onChange={(event) => setSearch(event.target.value)} />
                  {search && <button type="button" onClick={() => setSearch('')}>Изчисти</button>}
                  <button type="button" disabled={busy || menuLoading}
                    onClick={() => setMenuRevision((value) => value + 1)}>Обнови</button>
                </div>
              </div>

              {menuLoading ? <p role="status">Зареждане на менюто…</p>
                : menuError ? <p className="restora-tablet-error" role="alert">{menuError}</p>
                : (
                  <div className="restora-tablet-dishes">
                    {visibleDishes.length === 0 && <p className="restora-tablet-empty">Няма намерени ястия.</p>}
                    {visibleDishes.map((dish) => (
                      <article className="restora-tablet-dish" key={dish.id}>
                        <div className="restora-tablet-dish-art" aria-hidden={!dish.imageUrl}>
                          {dish.imageUrl ? <img src={dish.imageUrl} alt={dish.name} loading="lazy" /> : '🍽️'}
                        </div>
                        <div className="restora-tablet-dish-body">
                          <h2>{dish.name}</h2>
                          {dish.description && <p className="restora-tablet-dish-description">{dish.description}</p>}
                          <button type="button" className="restora-tablet-details-btn"
                            onClick={() => setSelectedDishId(dish.id)}>Виж подробности</button>
                          <div className="restora-tablet-dish-footer">
                            <strong>{dish.price.toFixed(2)} €</strong>
                            <button type="button" className="restora-tablet-add" disabled={busy}
                              onClick={() => handleAdd(dish)} aria-label={`Добави ${dish.name}`}>+ Добави</button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
            </section>

            <aside className="restora-tablet-cart" aria-labelledby="tablet-cart-title">
              <div className="restora-tablet-cart-head">
                <h2 id="tablet-cart-title">🛒 Кошница</h2>
                <span className="restora-tablet-count">{itemCount}</span>
              </div>

              {fixedTable === null && (
                <div className="restora-tablet-search-row">
                  <label htmlFor="manual-table">Номер на маса (по избор)</label>
                  <div className="restora-tablet-search-controls">
                    <input id="manual-table" type="number" min="1" max="2147483647" step="1"
                      value={manualTable} disabled={busy} aria-invalid={!tableInputValid}
                      onChange={(event) => { setManualTable(event.target.value); setConfirmOpen(false); }} />
                  </div>
                  {!tableInputValid && <p className="restora-tablet-error">Въведи положителен цял номер.</p>}
                </div>
              )}

              {cart.length === 0 ? (
                <div className="restora-tablet-cart-empty"><p>Кошницата е празна.</p></div>
              ) : (
                <ul className="restora-tablet-cart-list">
                  {cart.map((item) => (
                    <li className="restora-tablet-cart-item" key={item.dishId}>
                      <div className="restora-tablet-cart-item-title">
                        <strong>{item.name}</strong>
                        <span>{(item.unitPrice * item.quantity).toFixed(2)} €</span>
                      </div>
                      {item.unavailable && <p className="restora-tablet-error">Вече не е налично.</p>}
                      <div className="restora-tablet-cart-controls">
                        <div className="restora-tablet-stepper" aria-label={`Количество за ${item.name}`}>
                          <button type="button" disabled={busy} aria-label={`Намали ${item.name}`}
                            onClick={() => handleQuantity(item.dishId, -1)}>−</button>
                          <span>{item.quantity}</span>
                          <button type="button" disabled={busy || item.unavailable} aria-label={`Увеличи ${item.name}`}
                            onClick={() => handleQuantity(item.dishId, 1)}>+</button>
                        </div>
                        <button className="restora-tablet-remove" type="button" disabled={busy}
                          onClick={() => handleRemove(item.dishId)}>Премахни</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="restora-tablet-total">
                <span>Общо</span><strong>{total.toFixed(2)} €</strong>
              </div>
              {cart.some((item) => item.unavailable) && (
                <p className="restora-tablet-error">Премахни неналичните артикули, за да изпратиш поръчката.</p>
              )}
              {submitError && <p className="restora-tablet-error" role="alert">{submitError}</p>}
              {!confirmOpen ? (
                <button type="button" className="restora-tablet-submit" disabled={cannotSubmit}
                  onClick={() => setConfirmOpen(true)}>Завърши поръчката</button>
              ) : (
                <div className="restora-tablet-confirm" role="group" aria-label="Потвърждение на поръчката">
                  <strong>Да изпратим ли поръчката?</strong>
                  <p>{itemCount} артикула{tableNumber !== null ? ` · Маса №${tableNumber}` : ''} · {total.toFixed(2)} €</p>
                  <button type="button" className="restora-tablet-submit" disabled={cannotSubmit}
                    onClick={handleSubmit}>{busy ? 'Изпращане…' : 'Да, изпрати поръчката'}</button>
                  <button type="button" className="restora-tablet-cancel" disabled={busy}
                    onClick={() => setConfirmOpen(false)}>Назад към кошницата</button>
                </div>
              )}
            </aside>
          </div>
        </div>

        <section className="restora-tablet-orders" aria-labelledby="tablet-orders-title">
          <div className="restora-tablet-orders-heading">
            <h2 id="tablet-orders-title">Моите поръчки</h2>
            <div className="restora-tablet-order-actions">
              <LiveConnectionStatus status={liveStatus} />
              <button type="button" className="restora-tablet-menu-toggle" disabled={ordersLoading || busy}
                onClick={() => setOrdersRevision((value) => value + 1)}>
                {ordersLoading ? 'Обновяване…' : 'Обнови'}
              </button>
              {fixedTable !== null && (
                <button type="button" className="restora-tablet-menu-toggle"
                  disabled={busy || ordersLoading || hasActiveOrders || Boolean(ordersError)}
                  onClick={startNewVisit}>Ново посещение</button>
              )}
            </div>
          </div>

          {notice && <p className="restora-tablet-success" role="status">{notice}</p>}
          {!menuVisible && submitError && <p className="restora-tablet-error" role="alert">{submitError}</p>}
          {actionError && <p className="restora-tablet-error" role="alert">{actionError}</p>}
          {ordersError && <p className="restora-tablet-error" role="alert">{ordersError}</p>}
          {!menuVisible && cart.length > 0 && <p className="restora-tablet-hidden-cart-note">В кошницата има {itemCount} неизпратени артикула.</p>}
          {orders.length === 0 && !ordersLoading && !ordersError && (
            <p className="restora-tablet-orders-empty">Няма изпратени поръчки{fixedTable !== null ? ' за текущото посещение' : ''}.</p>
          )}
          {ordersLoading && orders.length === 0 && <p role="status">Зареждане на поръчките…</p>}
          {orders.map((order) => {
            const estimate = estimatedMinutesDisplay(order);
            return (
              <article className="restora-tablet-order-card" key={order.id}>
                <header className="restora-tablet-real-order-header">
                  <div>
                    <strong>Поръчка №{order.id}{order.tableNumber !== null ? ` · Маса №${order.tableNumber}` : ''}</strong>
                    <small>{formatOrderDate(order.createdAt)}</small>
                  </div>
                  <span className={`restora-tablet-order-status restora-tablet-order-status--${order.status}`}>
                    {ORDER_STATUS_LABELS[order.status] ?? order.status}
                  </span>
                </header>
                <div className="restora-tablet-order-content">
                  {isActiveOrder(order) && (
                    <div className="restora-tablet-order-estimate">
                      {estimate !== null ? <>⏱️ Прогнозно време: <strong>{estimate} мин.</strong></> : 'Няма налична прогноза.'}
                      {estimate !== null && <small>Ориентировъчно време за приготвяне, не обратно отброяване.</small>}
                    </div>
                  )}
                  <ul className="restora-tablet-bill-items">
                    {order.items.map((item) => (
                      <li key={item.dishId}><strong>{item.quantity} × {item.dishName}</strong></li>
                    ))}
                  </ul>
                  {order.status === 'New' && (
                    <button className="restora-tablet-menu-toggle" type="button" disabled={busy}
                      onClick={() => cancelOrder(order)}>Откажи поръчката</button>
                  )}
                </div>
              </article>
            );
          })}
          {fixedTable !== null && hasActiveOrders && (
            <p className="restora-tablet-orders-hint">Ново посещение е достъпно след приключване на активните поръчки.</p>
          )}
        </section>
      </main>

      {selectedDish && menuVisible && <DishDetailsDialog dish={selectedDish} disabled={busy || menuLoading || Boolean(menuError)}
        onClose={() => setSelectedDishId(null)} onAdd={handleAdd} />}
    </div>
  );
}
