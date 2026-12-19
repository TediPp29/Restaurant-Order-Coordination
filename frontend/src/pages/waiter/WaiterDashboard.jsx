import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useApiList } from '../../hooks/useApiList.js';
import { useOrderUpdates } from '../../hooks/useOrderUpdates.js';
import LiveConnectionStatus from '../../components/shared/LiveConnectionStatus.jsx';
import { listOrders, getActiveDishes, getOrderById, createOrder, updateOrder, changeOrderStatus } from '../../services/api.js';
import { addToCart, changeCartQuantity, cartItemCount, cartTotal,
  orderItemsFromCart, synchronizeCart } from '../../utils/tabletCart.js';
import { ORDER_STATUS_LABELS, isActiveOrder, estimatedMinutesDisplay, formatOrderDate } from '../../utils/orders.js';
import { parseTableNumber, canWaiterEdit, canWaiterChangeStatus, newWaiterOrders,
  knownTableNumbers, activeOrdersAtTable, cartFromOrder, sameOrderForEdit, newlyCompletedOrders } from '../../utils/waiterOrders.js';
import '../../styles/workflow.css';
import '../../styles/waiterMobile.css';

const VIEWS = [
  { id: 'tasks', icon: '🔔', text: 'Задачи' },
  { id: 'tables-menu', icon: '🍽️', text: 'Маси и меню' },
];

function money(value) {
  return `${value.toFixed(2)} €`;
}

function tableLabel(number) {
  return number === null ? 'Без номер на маса' : `Маса №${number}`;
}

function TablePicker({ numbers, hasUnassigned, selected, orders, onSelect, disabled }) {
  const choices = [...numbers, ...(hasUnassigned ? [null] : [])];
  return (
    <div className="waiter-table-grid waiter-table-grid--selector" aria-label="Избор на маса">
      {choices.map((number) => {
        const count = activeOrdersAtTable(orders, number).length;
        const key = number === null ? 'none' : String(number);
        return (
          <button key={key} type="button" disabled={disabled}
            className={`waiter-table-select${selected === key ? ' is-selected' : ''}`}
            aria-pressed={selected === key} onClick={() => onSelect(key)}>
            <span className="waiter-card-top"><strong>{tableLabel(number)}</strong></span>
            <span className={count ? 'waiter-tag is-busy' : 'waiter-tag'}>
              {count ? `${count} активни` : 'Няма активни поръчки'}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function OrderCard({ order, busy, onStatus, onEdit }) {
  const estimate = estimatedMinutesDisplay(order);
  return (
    <article className="waiter-task-card">
      <div className="waiter-card-top">
        <strong>{tableLabel(order.tableNumber)}</strong>
        <span>№{order.id}</span>
      </div>
      <div className="waiter-order-meta">
        <span className="waiter-tag is-busy">{ORDER_STATUS_LABELS[order.status] ?? order.status}</span>
        <small>{formatOrderDate(order.createdAt)}</small>
        {estimate !== null && <small>⏱ {estimate} мин. прогнозно</small>}
      </div>
      <ul className="waiter-order-items">
        {order.items.map((item) => <li key={item.dishId}>{item.quantity} × {item.dishName}</li>)}
      </ul>
      {canWaiterEdit(order) && (
        <div className="waiter-order-actions">
          {canWaiterChangeStatus(order, 'Pending') && (
            <button type="button" className="waiter-primary" disabled={busy}
              onClick={() => onStatus(order, 'Pending')}>Приеми поръчката</button>
          )}
          <button type="button" className="waiter-add-btn" disabled={busy}
            onClick={() => onEdit(order)}>Редактирай</button>
          <button type="button" className="waiter-add-btn" disabled={busy}
            onClick={() => onStatus(order, 'Cancelled')}>Откажи</button>
        </div>
      )}
    </article>
  );
}

export default function WaiterDashboard() {
  const { profile } = useAuth();
  const ordersApi = useApiList(listOrders, profile.token, 10000);
  const menuApi = useApiList(getActiveDishes, profile.token);
  const liveStatus = useOrderUpdates({ token: profile.token, role: profile.role, onRefresh: ordersApi.refresh });
  const orders = ordersApi.data;
  const dishes = menuApi.data;
  const [view, setView] = useState('tasks');
  const [selected, setSelected] = useState('');
  const [tableInput, setTableInput] = useState('');
  const [manualNumbers, setManualNumbers] = useState([]);
  const [query, setQuery] = useState('');
  const [drafts, setDrafts] = useState({});
  const [edit, setEdit] = useState(null);
  const [editCart, setEditCart] = useState([]);
  const [editTableInput, setEditTableInput] = useState('');
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const mutationLock = useRef(false);
  const previousOrders = useRef(null);
  const [readyNotifications, setReadyNotifications] = useState([]);

  useEffect(() => {
    if (ordersApi.loading || ordersApi.error) return;
    const completed = newlyCompletedOrders(previousOrders.current, orders);
    previousOrders.current = orders;
    if (completed.length > 0) {
      setReadyNotifications((previous) => [
        ...completed.filter((order) => !previous.some((item) => item.id === order.id)),
        ...previous,
      ]);
    }
  }, [orders, ordersApi.loading, ordersApi.error]);

  function dismissReady(id) {
    setReadyNotifications((previous) => previous.filter((order) => order.id !== id));
  }

  const tableNumber = selected && selected !== 'none' ? Number(selected) : null;
  const hasUnassigned = selected === 'none' || orders.some((order) => order.tableNumber === null && isActiveOrder(order));
  const tableNumbers = knownTableNumbers(orders, manualNumbers);
  const newOrders = newWaiterOrders(orders);
  const selectedOrders = selected ? activeOrdersAtTable(orders, tableNumber) : [];
  const visibleDishes = dishes.filter((dish) => dish.isAvailable &&
    dish.name.toLowerCase().includes(query.trim().toLowerCase()));
  const rawCart = edit ? editCart : (drafts[selected] || []);
  const cart = synchronizeCart(rawCart, dishes);
  const latestEdit = edit && orders.find((order) => order.id === edit.id);
  const editChanged = Boolean(edit && latestEdit && !sameOrderForEdit(edit, latestEdit));
  const editNumberValid = !edit || edit.tableNumber !== null || !editTableInput.trim() ||
    parseTableNumber(editTableInput) !== null;
  const cartLocked = busy || menuApi.loading || Boolean(menuApi.error);
  const cannotSubmit = cartLocked || !cart.length || cart.some((item) => item.unavailable) ||
    (!edit && tableNumber === null) || (edit && (editChanged || !editNumberValid || Boolean(ordersApi.error)));

  function clearMessages() {
    setError('');
    setFormError('');
    setNotice('');
  }

  function changeView(next) {
    setView(next);
    window.scrollTo(0, 0);
  }

  function discardEdit() {
    if (edit && !window.confirm('Да прекратим ли редакцията без запис?')) return false;
    setEdit(null);
    setEditCart([]);
    setEditTableInput('');
    return true;
  }

  function chooseTable(key) {
    if (busy || (key !== selected && !discardEdit())) return;
    setSelected(key);
    clearMessages();
  }

  function chooseManualTable(event) {
    event.preventDefault();
    const number = parseTableNumber(tableInput);
    if (number === null) {
      setError('Въведи положителен цял номер на маса.');
      return;
    }
    if (busy || !discardEdit()) return;
    setManualNumbers((previous) => [...new Set([...previous, number])]);
    setSelected(String(number));
    setTableInput('');
    clearMessages();
  }

  function beginEdit(order) {
    if (busy || !canWaiterEdit(order) || !discardEdit()) return;
    setSelected(order.tableNumber === null ? 'none' : String(order.tableNumber));
    setEdit(order);
    setEditCart(cartFromOrder(order, dishes));
    setEditTableInput(order.tableNumber === null ? '' : String(order.tableNumber));
    setQuery('');
    clearMessages();
    changeView('tables-menu');
  }

  function updateCart(change) {
    if (cartLocked || (!edit && tableNumber === null)) return;
    if (edit) setEditCart((previous) => change(synchronizeCart(previous, dishes)));
    else setDrafts((previous) => ({
      ...previous,
      [selected]: change(synchronizeCart(previous[selected] || [], dishes)),
    }));
  }

  async function perform(action, message, onSuccess = () => {}, reportError = setError) {
    if (mutationLock.current) return;
    mutationLock.current = true;
    setBusy(true);
    clearMessages();
    try {
      const result = await action();
      onSuccess(result);
      setNotice(message(result));
    } catch (cause) {
      reportError(cause.message || 'Неуспешна операция.');
      menuApi.refresh();
    } finally {
      ordersApi.refresh();
      mutationLock.current = false;
      setBusy(false);
    }
  }

  function handleStatus(order, status) {
    if (busy || ordersApi.error || !canWaiterChangeStatus(order, status)) return;
    if (status === 'Cancelled' && !window.confirm(`Да откажем ли поръчка №${order.id}?`)) return;
    perform(() => changeOrderStatus(order.id, status, profile.token),
      (saved) => `Поръчка №${saved.id} е ${status === 'Pending' ? 'приета' : 'отказана'}.`,
      () => {
        if (edit?.id === order.id) {
          setEdit(null);
          setEditCart([]);
        }
      });
  }

  function submitCart() {
    if (cannotSubmit || mutationLock.current) return;
    const editing = edit;
    const key = selected;
    const number = editing
      ? (editing.tableNumber ?? parseTableNumber(editTableInput))
      : tableNumber;
    if (!window.confirm(editing ? `Да запазим ли редакцията на поръчка №${editing.id}?` :
      `Да изпратим ли поръчката за маса №${number} към кухнята?`)) return;

    perform(async () => {
      const items = orderItemsFromCart(cart);
      if (editing) {
        // Проверка за редакция или промяна на статуса от друго устройство.
        const latest = await getOrderById(editing.id, profile.token);
        if (!canWaiterEdit(latest) || !sameOrderForEdit(editing, latest)) {
          throw new Error('Поръчката е променена. Отвори актуалната версия за редакция.');
        }
        return updateOrder(editing.id, { tableNumber: number, items }, profile.token);
      }
      try {
        return await createOrder({ tableNumber: number, items }, profile.token);
      } catch (cause) {
        if (cause.status === 0 || cause.status >= 500) {
          throw new Error(`${cause.message} Провери списъка с поръчки преди повторно изпращане.`);
        }
        throw cause;
      }
    }, (saved) => editing ? `Поръчка №${saved.id} е редактирана.` : `Поръчка №${saved.id} е изпратена към кухнята.`,
    () => {
      if (editing) {
        setEdit(null);
        setEditCart([]);
        setEditTableInput('');
        if (number !== null) {
          setManualNumbers((previous) => [...new Set([...previous, number])]);
          setSelected(String(number));
        }
      } else {
        setDrafts((previous) => ({ ...previous, [key]: [] }));
      }
      window.scrollTo(0, 0);
    }, setFormError);
  }

  const actionsDisabled = busy || ordersApi.loading || Boolean(ordersApi.error);

  return (
    <div className="waiter-app">
      <header className="waiter-heading">
        <div>
          <span className="waiter-overline">Работен панел · {profile.username}</span>
          <h1>Сервитьорски панел</h1>
          <LiveConnectionStatus status={liveStatus} />
        </div>
        <button type="button" className="waiter-add-btn" disabled={busy || ordersApi.loading}
          onClick={ordersApi.refresh}>{ordersApi.loading ? 'Обновяване…' : 'Обнови'}</button>
      </header>

      <div className="waiter-ready-notifications" role="region" aria-label="Готови поръчки" aria-live="polite">
        {readyNotifications.map((order) => (
          <article className="waiter-ready-notification" key={order.id}>
            <div>
              <strong>✓ Поръчка №{order.id} е готова!</strong>
              <p>{tableLabel(order.tableNumber)}</p>
              <p>{order.items.map((item) => `${item.quantity} × ${item.dishName}`).join(', ')}</p>
            </div>
            <button type="button" onClick={() => dismissReady(order.id)}
              aria-label={`Видях готова поръчка №${order.id}`}>Видях</button>
          </article>
        ))}
      </div>

      {view !== 'tasks' && newOrders.length > 0 && (
        <div className="waiter-new-alert" role="status">
          <strong>🔔 {newOrders.length} нови поръчки за приемане</strong>
          <button type="button" onClick={() => changeView('tasks')}>Виж и приеми</button>
        </div>
      )}

      <nav className="waiter-tabs" aria-label="Раздели на сервитьорския панел">
        {VIEWS.map((tab) => (
          <button type="button" key={tab.id} className={view === tab.id ? 'is-current' : ''}
            aria-current={view === tab.id ? 'page' : undefined} onClick={() => changeView(tab.id)}>
            <span className="waiter-tab-icon" aria-hidden="true">{tab.icon}</span>
            <span>{tab.text}</span>
            {tab.id === 'tasks' && newOrders.length > 0 && <span className="waiter-tab-count">{newOrders.length}</span>}
            {tab.id === 'tables-menu' && cartItemCount(cart) > 0 && <span className="waiter-tab-count">{cartItemCount(cart)}</span>}
          </button>
        ))}
      </nav>

      {notice && <p className="restora-workflow-notice" role="status">{notice}</p>}
      {error && <p className="restora-workflow-error" role="alert">{error}</p>}
      {ordersApi.error && <p className="restora-workflow-error" role="alert">{ordersApi.error}</p>}

      {view === 'tasks' && (
        <section className="waiter-section" aria-labelledby="waiter-new-title">
          <div className="waiter-section-title"><h2 id="waiter-new-title">🔔 Нови поръчки</h2><span>{newOrders.length}</span></div>
          {ordersApi.loading && orders.length === 0 ? <p role="status">Зареждане на поръчките…</p> :
            newOrders.length === 0 && !ordersApi.error ? <p className="waiter-empty">Няма нови поръчки за приемане.</p> :
            newOrders.map((order) => <OrderCard key={order.id} order={order} busy={actionsDisabled} onStatus={handleStatus} onEdit={beginEdit} />)}
        </section>
      )}

      {view === 'tables-menu' && (
        <div className="waiter-menu-view">
          <section className="waiter-section waiter-select-table">
            <div className="waiter-section-title"><h2>Маси и меню</h2></div>
            <form className="waiter-table-number-form" onSubmit={chooseManualTable}>
              <label className="waiter-search-label" htmlFor="waiter-table-number">Номер на маса</label>
              <div>
                <input id="waiter-table-number" className="waiter-search" type="number" min="1" max="2147483647" step="1"
                  value={tableInput} onChange={(event) => setTableInput(event.target.value)} disabled={busy}
                  placeholder="Например 5" />
                <button className="waiter-add-btn" type="submit" disabled={busy}>Избери</button>
              </div>
            </form>
            <TablePicker numbers={tableNumbers} hasUnassigned={hasUnassigned} selected={selected}
              orders={orders} onSelect={chooseTable} disabled={busy} />
            {selected && (
              <div className="waiter-selected-summary"><span>{tableLabel(tableNumber)}</span>
                <strong>{selectedOrders.length} активни</strong></div>
            )}
          </section>

          {selected && (
            <section className="waiter-section">
              <div className="waiter-section-title"><h2>Активни поръчки</h2><span>{selectedOrders.length}</span></div>
              {selectedOrders.length === 0 && !ordersApi.error && <p className="waiter-empty">Няма активни поръчки за избраната маса.</p>}
              {selectedOrders.map((order) => <OrderCard key={order.id} order={order} busy={actionsDisabled}
                onStatus={handleStatus} onEdit={beginEdit} />)}
            </section>
          )}

          {edit && (
            <section className="waiter-section waiter-edit-banner">
              <div className="waiter-section-title"><h2>Редакция на поръчка №{edit.id}</h2></div>
              {editChanged && <p role="alert" className="restora-workflow-error">Поръчката е променена. Откажи редакцията и я отвори отново.</p>}
              {edit.tableNumber === null && <>
                <label htmlFor="waiter-edit-table" className="waiter-search-label">Номер на маса (по избор)</label>
                <input id="waiter-edit-table" className="waiter-search" type="number" min="1" max="2147483647" step="1"
                  value={editTableInput} disabled={busy} onChange={(event) => setEditTableInput(event.target.value)} />
                {!editNumberValid && <p className="restora-workflow-error">Въведи положителен цял номер.</p>}
              </>}
              <button type="button" className="waiter-add-btn" disabled={busy}
                onClick={() => { if (discardEdit()) clearMessages(); }}>Откажи редакцията</button>
            </section>
          )}

          {(tableNumber !== null || edit) && <>
            <section className="waiter-section waiter-menu-catalog" aria-labelledby="waiter-menu-title">
              <div className="waiter-section-title">
                <h2 id="waiter-menu-title">Меню</h2>
                <button type="button" className="waiter-add-btn" disabled={busy || menuApi.loading}
                  onClick={menuApi.refresh}>Обнови</button>
              </div>
              <label className="waiter-search-label" htmlFor="waiter-dish-search">Търси продукт</label>
              <input id="waiter-dish-search" className="waiter-search" type="search"
                placeholder="Име на ястие" value={query} onChange={(event) => setQuery(event.target.value)} />
              {menuApi.loading ? <p role="status">Зареждане на менюто…</p> :
                menuApi.error ? <p role="alert" className="restora-workflow-error">{menuApi.error}</p> :
                <div className="waiter-dish-list">
                  {visibleDishes.length === 0 && <p className="waiter-empty">Няма намерени налични продукти.</p>}
                  {visibleDishes.map((dish) => (
                    <article className="waiter-dish-card" key={dish.id}>
                      <div className="waiter-dish-photo">
                        {dish.imageUrl ? <img src={dish.imageUrl} alt={dish.name} loading="lazy" /> : <span aria-hidden="true">🍽️</span>}
                      </div>
                      <div className="waiter-dish-details"><h3>{dish.name}</h3><p>{dish.description}</p><strong>{money(dish.price)}</strong></div>
                      <button type="button" className="waiter-add-btn" disabled={cartLocked} aria-label={`Добави ${dish.name}`}
                        onClick={() => updateCart((previous) => addToCart(previous, dish))}>+ Добави</button>
                    </article>
                  ))}
                </div>}
            </section>

            <section className="waiter-section waiter-cart" aria-labelledby="waiter-cart-title">
              <div className="waiter-section-title">
                <h2 id="waiter-cart-title">{edit ? 'Позиции за запис' : 'Нова поръчка'}</h2><span>{cartItemCount(cart)} бр.</span>
              </div>
              {cart.length === 0 ? <p className="waiter-empty">Избери продукти от менюто.</p> :
                <div className="waiter-cart-list">
                  {cart.map((item) => (
                    <div className="waiter-cart-item" key={item.dishId}>
                      <div><strong>{item.name}</strong>
                        {item.unavailable ? <small className="waiter-unavailable">Неналичен продукт — премахни го</small> :
                          !edit && <small>{money(item.unitPrice * item.quantity)}</small>}
                      </div>
                      <div className="waiter-quantity">
                        <button type="button" disabled={cartLocked} aria-label={`Намали ${item.name}`}
                          onClick={() => updateCart((previous) => changeCartQuantity(previous, item.dishId, -1))}>−</button>
                        <span>{item.quantity}</span>
                        <button type="button" disabled={cartLocked || item.unavailable} aria-label={`Увеличи ${item.name}`}
                          onClick={() => updateCart((previous) => changeCartQuantity(previous, item.dishId, 1))}>+</button>
                      </div>
                    </div>
                  ))}
                </div>}
              <div className="waiter-cart-footer">
                {!edit && !cart.some((item) => item.unavailable) && <div><span>Общо за новата поръчка</span><strong>{money(cartTotal(cart))}</strong></div>}
                {formError && <p className="restora-workflow-error" role="alert">{formError}</p>}
                <button type="button" className="waiter-primary" disabled={cannotSubmit} onClick={submitCart}>
                  {busy ? 'Изпращане…' : edit ? 'Запази редакцията' : `Изпрати поръчка за маса №${tableNumber}`}
                </button>
              </div>
            </section>
          </>}
        </div>
      )}

      {view === 'tables-menu' && cartItemCount(cart) > 0 && (tableNumber !== null || edit) &&
        <button type="button" className="waiter-floating-cart"
          onClick={() => document.getElementById('waiter-cart-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
          🛒 {edit ? 'Редакция' : 'Кошница'} · {cartItemCount(cart)} бр.
        </button>}
    </div>
  );
}
