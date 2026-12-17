import { useState } from 'react';
import { useDemoAuth } from '../../auth/DemoAuthContext.jsx';
import { useDemoOrders, useDemoTables, useDemoMenu } from '../../hooks/useDemoData.js';
import { waiterAcceptOrder, waiterServeItem, waiterAddOrder, waiterConfirmPayment } from '../../services/demoOrderStore.js';
import { STATION_LABELS, readyForServing } from '../../utils/demoOrderWorkflow.js';
import { TABLET_CATEGORIES, addToCart, changeCartQuantity, cartItemCount, cartTotal, createDemoOrder } from '../../utils/tabletCart.js';
import { searchMenu } from '../../utils/menuSearch.js';
import { waiterForTable, openOrders, openTableOrders, billTotal, paymentRequestForTable } from '../../utils/tableBilling.js';
import { getWaiterTables, getWaiterTasks, tableSummaryForWaiter } from '../../utils/waiterMobile.js';
import '../../styles/workflow.css';
import '../../styles/waiterMobile.css';

// Два раздела: текущи задачи и избор на маса с меню.
// Историята на вече сервирани продукти не е необходима в работния екран.
const VIEWS = [
  { id: 'tasks', icon: '🔔', text: 'Задачи' },
  { id: 'tables-menu', icon: '🍽️', text: 'Маси и меню' },
];

function money(value) {
  return `${Number(value || 0).toFixed(2)} €`;
}

// Един селектор замества отделния екран с маси и стария падащ избор в менюто.
// Сумата и заетостта се изчисляват от текущите неплатени поръчки.
function TablePicker({ tables, value, onChange, orders }) {
  return (
    <div className="waiter-table-grid waiter-table-grid--selector" aria-label="Избор на маса">
      {tables.map((table) => {
        const summary = tableSummaryForWaiter(orders, table);
        return (
          <button
            key={table}
            type="button"
            className={`waiter-table-select${value === table ? ' is-selected' : ''}`}
            aria-pressed={value === table}
            onClick={() => onChange(table)}
          >
            <span className="waiter-card-top">
              <strong>Маса №{table}</strong>
              <span className={summary.occupied ? 'waiter-tag is-busy' : 'waiter-tag'}>
                {summary.occupied ? 'Заета' : 'Свободна'}
              </span>
            </span>
            <strong className="waiter-table-select-total">{money(summary.total)}</strong>
            <small>{summary.paymentPending ? 'Чака плащане' : summary.occupied ? `${summary.orderCount} поръчки в сметката` : 'Няма активна сметка'}</small>
          </button>
        );
      })}
    </div>
  );
}

export default function WaiterDashboard() {
  const allOrders = useDemoOrders();
  const [dishes] = useDemoMenu();
  const config = useDemoTables();
  const { profile } = useDemoAuth();
  const username = profile?.username || '';

  const [view, setView] = useState('tasks');
  const [selectedTable, setSelectedTable] = useState(5);
  const [category, setCategory] = useState('Напитки');
  const [query, setQuery] = useState('');
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const tables = getWaiterTables(config, username);
  const tableNumber = tables.includes(selectedTable) ? selectedTable : tables[0];
  const cart = tableNumber ? (drafts[tableNumber] || []) : [];
  const locked = Boolean(tableNumber && paymentRequestForTable(allOrders, tableNumber));
  const allMine = openOrders(allOrders).filter((order) => tables.includes(order.tableNumber));
  const tasks = getWaiterTasks(allOrders, tables);
  const readyItems = readyForServing(allMine);
  const currentBill = tableNumber ? openTableOrders(allOrders, tableNumber) : [];
  const visibleDishes = searchMenu(dishes, { category, query }).filter((dish) => dish.isAvailable);

  function perform(action, message) {
    setError('');
    setNotice('');
    try {
      action();
      setNotice(message);
      return true;
    } catch (cause) {
      setError(cause?.message || 'Неуспешна операция.');
      return false;
    }
  }

  function selectTable(number) {
    // Кошниците са по маси — смяната не изтрива неизпратените артикули.
    setSelectedTable(number);
    setNotice('');
    setError('');
  }

  function updateCart(change) {
    if (!tableNumber || locked) return;
    setDrafts((previous) => {
      const previousCart = previous[tableNumber] || [];
      return { ...previous, [tableNumber]: change(previousCart) };
    });
  }

  function handleAddOrder() {
    if (!tableNumber || !cart.length || locked) return;
    const number = tableNumber;
    const submittedCart = cart;
    const success = perform(() => {
      const id = `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const order = createDemoOrder(submittedCart, { id, tableNumber: number, createdAt: new Date().toISOString() });
      waiterAddOrder(order, username);
    }, `Поръчката за маса №${number} е изпратена към бара и кухнята и е добавена към сметката.`);
    if (success) {
      setDrafts((previous) => ({ ...previous, [number]: [] }));
      // Оставаме в „Маси и меню“, за да добавим още артикули при нужда.
      window.scrollTo(0, 0);
    }
  }

  function confirmPayment(number) {
    if (!window.confirm(`Получено ли е плащането за маса №${number}? Това ще затвори сметката и освободи масата.`)) return;
    perform(() => waiterConfirmPayment(number, username), `Плащането за маса №${number} е потвърдено. Масата е свободна.`);
  }

  return (
    <div className="waiter-app">
      <header className="waiter-heading">
        <div>
          <span className="waiter-overline">Работен панел · {username}</span>
          <h1>Сервитьорски панел</h1>
        </div>
        <span className="waiter-total-tables">{tables.length} маси</span>
      </header>

      {/* Банерът остава видим, когато сервитьорът разглежда масите и менюто. */}
      {view !== 'tasks' && tasks.newOrders.length > 0 && (
        <div className="waiter-new-alert" role="status">
          <strong>🔔 {tasks.newOrders.length} нови поръчки за приемане</strong>
          <button type="button" onClick={() => { setView('tasks'); window.scrollTo(0, 0); }}>
            Виж и приеми
          </button>
        </div>
      )}

      <nav className="waiter-tabs" aria-label="Раздели на сервитьорския панел">
        {VIEWS.map((tab) => (
          <button type="button" key={tab.id}
            className={view === tab.id ? 'is-current' : ''}
            aria-current={view === tab.id ? 'page' : undefined}
            onClick={() => { setView(tab.id); setError(''); setNotice(''); window.scrollTo(0, 0); }}>
            <span className="waiter-tab-icon" aria-hidden="true">{tab.icon}</span>
            <span>{tab.text}</span>
            {tab.id === 'tasks' && (tasks.payments.length + readyItems.length + tasks.newOrders.length) > 0 && (
              <span className="waiter-tab-count">{tasks.payments.length + readyItems.length + tasks.newOrders.length}</span>
            )}
            {tab.id === 'tables-menu' && cartItemCount(cart) > 0 && <span className="waiter-tab-count">{cartItemCount(cart)}</span>}
          </button>
        ))}
      </nav>

      {notice && <p className="restora-workflow-notice" role="status">{notice}</p>}
      {error && <p className="restora-workflow-error" role="alert">{error}</p>}

      {view === 'tasks' && (
        <div className="waiter-sections">
          <section className="waiter-section" aria-labelledby="waiter-new-title">
            <div className="waiter-section-title"><h2 id="waiter-new-title">🔔 Нови поръчки</h2><span>{tasks.newOrders.length}</span></div>
            {tasks.newOrders.length === 0 ? <p className="waiter-empty">Няма нови поръчки за приемане.</p> : (
              tasks.newOrders.map((order) => (
                <article className="waiter-task-card" key={order.id}>
                  <div className="waiter-card-top"><strong>Маса №{order.tableNumber}</strong><span>{money(order.total)}</span></div>
                  <p>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}</p>
                  <button type="button" className="waiter-primary" onClick={() => perform(
                    () => waiterAcceptOrder(order.id, username), `Поръчката за маса №${order.tableNumber} е приета.`,
                  )}>Приеми поръчката</button>
                </article>
              ))
            )}
          </section>
          <section className="waiter-section" aria-labelledby="waiter-ready-title">
            <div className="waiter-section-title"><h2 id="waiter-ready-title">✅ За сервиране</h2><span>{readyItems.length}</span></div>
            {readyItems.length === 0 ? <p className="waiter-empty">Все още няма готови артикули.</p> : (
              readyItems.map((item) => (
                <article className="waiter-task-card is-ready" key={`${item.orderId}-${item.id}`}>
                  <div className="waiter-card-top"><strong>Маса №{item.tableNumber}</strong><small>{STATION_LABELS[item.station]}</small></div>
                  <h3>{item.quantity} × {item.name}</h3>
                  <button type="button" className="waiter-primary waiter-green" onClick={() => perform(
                    () => waiterServeItem(item.orderId, item.id, username),
                    `${item.quantity} × ${item.name} – маркирано като сервирано.`,
                  )}>Маркирай като сервирано</button>
                </article>
              ))
            )}
          </section>

          <section className="waiter-section" aria-labelledby="waiter-payments-title">
            <div className="waiter-section-title"><h2 id="waiter-payments-title">💳 Плащания</h2><span>{tasks.payments.length}</span></div>
            {tasks.payments.length === 0 ? <p className="waiter-empty">Няма заявки за плащане.</p> : (
              tasks.payments.map(({ tableNumber: number, payment }) => (
                <article className="waiter-task-card is-payment" key={number}>
                  <div className="waiter-card-top"><strong>Маса №{number}</strong><span>{money(billTotal(openTableOrders(allOrders, number)))}</span></div>
                  <p>{payment.method === 'cash' ? 'Плащане в брой' : 'Плащане с карта (външен ПОС терминал)'}</p>
                  <button type="button" className="waiter-primary" onClick={() => confirmPayment(number)}>Потвърди получено плащане</button>
                </article>
              ))
            )}
          </section>
        </div>
      )}

      {view === 'tables-menu' && (
        <div className="waiter-menu-view">
          <section className="waiter-section waiter-select-table">
            <div className="waiter-section-title"><h2>Маси и меню</h2><span>{tables.length} маси</span></div>
            {tables.length === 0 ? <p className="waiter-empty">Нямаш разпределени маси.</p> : (
              <TablePicker tables={tables} value={tableNumber} onChange={(number) => selectTable(number)} orders={allOrders} />
            )}
            {tableNumber && <div className="waiter-selected-summary">
              <span>Маса №{tableNumber} · Текуща сметка</span>
              <strong>{money(billTotal(currentBill))}</strong>
            </div>}
            {locked && <p className="restora-workflow-error">За тази маса е заявено плащане. Не могат да се добавят продукти.</p>}
          </section>

          {tableNumber && <>
            <section className="waiter-section waiter-menu-catalog" aria-labelledby="waiter-menu-title">
              <div className="waiter-section-title"><h2 id="waiter-menu-title">Меню</h2><small>Добави към маса №{tableNumber}</small></div>
              <label className="waiter-search-label" htmlFor="waiter-dish-search">Търси продукт</label>
              <input id="waiter-dish-search" className="waiter-search" type="search"
                placeholder="Например капучино или супа…" value={query} onChange={(event) => setQuery(event.target.value)} />
              <div className="waiter-categories" aria-label="Категории на менюто">
                {TABLET_CATEGORIES.map((item) => (
                  <button type="button" key={item} className={category === item ? 'is-current' : ''}
                    aria-pressed={category === item}
                    onClick={() => { setCategory(item); setQuery(''); }}>{item}</button>
                ))}
              </div>
              {query && <p className="waiter-search-hint">Резултати от всички категории</p>}
              <div className="waiter-dish-list">
                {visibleDishes.length === 0 && <p className="waiter-empty">Няма намерени налични продукти.</p>}
                {visibleDishes.map((dish) => (
                  <article className="waiter-dish-card" key={dish.id}>
                    <div className="waiter-dish-photo">
                      {dish.imageUrl ? <img src={dish.imageUrl} alt={dish.name} /> : <span aria-hidden="true">{dish.station === 'BAR' ? '🥤' : '🍽️'}</span>}
                    </div>
                    <div className="waiter-dish-details"><h3>{dish.name}</h3><p>{dish.description}</p><strong>{money(dish.price)}</strong></div>
                    <button type="button" className="waiter-add-btn" disabled={locked} aria-label={`Добави ${dish.name}`}
                      onClick={() => updateCart((previous) => addToCart(previous, dish))}>+ Добави</button>
                  </article>
                ))}
              </div>
            </section>

            <section className="waiter-section waiter-cart" aria-labelledby="waiter-cart-title">
              <div className="waiter-section-title"><h2 id="waiter-cart-title">Кошница</h2><span>{cartItemCount(cart)} бр.</span></div>
              {cart.length === 0 ? <p className="waiter-empty">Избери продукти от менюто по-горе.</p> : (
                <div className="waiter-cart-list">
                  {cart.map((item) => (
                    <div className="waiter-cart-item" key={item.dishId}>
                      <div><strong>{item.name}</strong><small>{money(item.unitPrice * item.quantity)}</small></div>
                      <div className="waiter-quantity">
                        <button type="button" disabled={locked} aria-label={`Намали ${item.name}`}
                          onClick={() => updateCart((previous) => changeCartQuantity(previous, item.dishId, -1))}>−</button>
                        <span aria-label={`${item.quantity} броя`}>{item.quantity}</span>
                        <button type="button" disabled={locked} aria-label={`Увеличи ${item.name}`}
                          onClick={() => updateCart((previous) => changeCartQuantity(previous, item.dishId, 1))}>+</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="waiter-cart-footer">
                <div><span>За добавяне</span><strong>{money(cartTotal(cart))}</strong></div>
                <button type="button" className="waiter-primary" disabled={cart.length === 0 || locked}
                  onClick={handleAddOrder}>Изпрати към маса №{tableNumber}</button>
                <small>Артикулите влизат в общата сметка и се изпращат към бара или кухнята.</small>
              </div>
            </section>
          </>}
        </div>
      )}

      {view === 'tables-menu' && cartItemCount(cart) > 0 && <button type="button" className="waiter-floating-cart"
        onClick={() => document.getElementById('waiter-cart-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
        🛒 Кошница · {cartItemCount(cart)} бр. · {money(cartTotal(cart))}
      </button>}
      <p className="waiter-demo-footnote">Демонстрационни данни. За различни устройства са необходими backend API и SignalR.</p>
    </div>
  );
}
