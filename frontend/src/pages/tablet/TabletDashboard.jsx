import { useRef, useState } from 'react';
import DishDetailsDialog from '../../components/tablet/DishDetailsDialog.jsx';
import { searchMenu } from '../../utils/menuSearch.js';
import { formatDemoDateTime } from '../../utils/clientOrderVisibility.js';
import { openTableOrders, billTotal, tableIsReadyToPay, paymentRequestForTable, waiterForTable } from '../../utils/tableBilling.js';
import { useDemoTables, useDemoKitchenLoad, useDemoOrders, useDemoMenu } from '../../hooks/useDemoData.js';
import { estimateDemoOrderMinutes } from '../../utils/orderPrediction.js';
import { useNavigate } from 'react-router';
import { useDemoAuth } from '../../auth/DemoAuthContext.jsx';
import { canShowAccountControls } from '../../demo/demoAccounts.js';
import { submitDemoOrder, customerRequestPayment } from '../../services/demoOrderStore.js';
import { ITEM_STATUS_LABELS } from '../../utils/demoOrderWorkflow.js';
import { demoRestaurant } from '../../data/mockRestaurant.js';
import {
  TABLET_CATEGORIES,
  DEMO_TABLE_NUMBER,
  addToCart,
  changeCartQuantity,
  removeFromCart,
  cartItemCount,
  cartTotal,
  createDemoOrder,
} from '../../utils/tabletCart.js';
import '../../styles/tablet.css';
import '../../styles/tableOperations.css';

const categoryIcons = {
  'Напитки': '🥤',
  'Основни': '🍝',
  'Предястия': '🥗',
  'Десерти': '🍰',
};

export default function TabletDashboard() {
  const { profile, logout } = useDemoAuth();
  const navigate = useNavigate();
  const [dishes] = useDemoMenu();
  const [category, setCategory] = useState(TABLET_CATEGORIES[0]);
  const [menuVisible, setMenuVisible] = useState(true); // Скрива само менюто, без да изтрива кошницата.
  const [search, setSearch] = useState('');
  const [selectedDish, setSelectedDish] = useState(null);
  const loadLevel = useDemoKitchenLoad();
  const [cart, setCart] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submittedId, setSubmittedId] = useState(null);
  const orders = useDemoOrders();
  const tableConfig = useDemoTables();
  const tableNumber = Math.min(DEMO_TABLE_NUMBER, tableConfig.count);
  const clientOrders = openTableOrders(orders, tableNumber)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  const lastOrder = clientOrders[0] ?? null;
  const preparingOrder = clientOrders.find((order) => order.status !== 'Completed') ?? null;
  const preparationEstimate = preparingOrder
    ? estimateDemoOrderMinutes(preparingOrder, dishes, orders, loadLevel)
    : null;
  const runningTotal = billTotal(clientOrders);
  const paymentRequest = paymentRequestForTable(orders, tableNumber);
  const canPay = tableIsReadyToPay(orders, tableNumber);
  const assignedWaiter = waiterForTable(tableNumber, tableConfig);
  const [error, setError] = useState('');
  const submissionLock = useRef(false);

  const visibleDishes = searchMenu(dishes, { category, query: search });
  const itemCount = cartItemCount(cart);
  const total = cartTotal(cart);

  function handleAdd(dish) {
    if (paymentRequest) { setError('Плащането вече е заявено.'); return; }
    submissionLock.current = false; 
    setCart((previous) => addToCart(previous, dish));
    setConfirmOpen(false);
    setError('');
    setSubmittedId(null);
  }

  function handleQuantity(dishId, delta) {
    setCart((previous) => changeCartQuantity(previous, dishId, delta));
    setConfirmOpen(false);
  }

  function handleRemove(dishId) {
    setCart((previous) => removeFromCart(previous, dishId));
    setConfirmOpen(false);
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  function handleSubmit() {
    if (submissionLock.current || cart.length === 0) return;
    submissionLock.current = true;
    setError('');

    try {
      const id = `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const order = createDemoOrder(cart, {
        id,
        tableNumber,
        createdAt: new Date().toISOString(),
        clientSessionId: profile?.clientSessionId,
      });
      submitDemoOrder(order);
      setSubmittedId(id);
      setCart([]);
      setConfirmOpen(false);
    } catch {
      submissionLock.current = false;
      setError('Поръчката не е запазена. Моля, опитай отново.');
    }
  }

  function handlePayment(method) {
    setError('');
    try {
      customerRequestPayment(tableNumber, method);
    } catch (cause) {
      setError(cause.message || 'Неуспешна заявка за плащане.');
    }
  }

  return (
    <div className="restora-tablet-shell">
      <header className="restora-tablet-header">
        <div>
          <span className="restora-tablet-kicker">Дигитално меню</span>
          <strong className="restora-tablet-brand">🍴 {demoRestaurant.name}</strong>
        </div>
        <div className="restora-tablet-header-right">
          <div className="restora-tablet-table">Маса №{tableNumber} · {assignedWaiter}</div>
          <button
            type="button"
            className="restora-tablet-menu-toggle"
            aria-controls="tablet-menu-content"
            aria-expanded={menuVisible}
            onClick={() => {
              setMenuVisible((current) => !current);
              setSelectedDish(null);
            }}
          >
            <span aria-hidden="true">{menuVisible ? '▴' : '▾'}</span>
            {menuVisible ? 'Скрий менюто' : 'Покажи менюто'}
          </button>
          {canShowAccountControls(profile) && (
            <div className="restora-tablet-account-actions">
              <button type="button" className="restora-tablet-logout" onClick={handleLogout}>
                Изход
              </button>
            </div>
          )}
        </div>
      </header>

      <div id="tablet-menu-content" hidden={!menuVisible}>
      <nav className="restora-tablet-categories" aria-label="Категории на менюто">
        {TABLET_CATEGORIES.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={category === name}
            className={category === name ? 'restora-tablet-category is-active' : 'restora-tablet-category'}
            onClick={() => { setCategory(name); setSearch(''); }}
          >
            <span aria-hidden="true">{categoryIcons[name]}</span> {name}
          </button>
        ))}
      </nav>

      <main className="restora-tablet-main">
        <section className="restora-tablet-menu" aria-labelledby="tablet-category-title">
          <div className="restora-tablet-heading">
            <div>
              <p>Избери от нашето меню</p>
              <h1 id="tablet-category-title">{search.trim() ? 'Резултати от търсенето' : category}</h1>
            </div>
            <span>{visibleDishes.length} артикула</span>
          </div>

          <div className="restora-tablet-search-row">
            <label htmlFor="tablet-search">Търси ястие по име</label>
            <div className="restora-tablet-search-controls">
              <input
                id="tablet-search"
                type="search"
                value={search}
                placeholder="Напр. капучино, супа, паста…"
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && <button type="button" onClick={() => setSearch('')}>Изчисти</button>}
            </div>
            <small>{search.trim() ? 'Търсим във всички четири категории.' : 'Избери категория или потърси в цялото меню.'}</small>
          </div>

          <div className="restora-tablet-dishes">
            {visibleDishes.map((dish) => (
              <article className="restora-tablet-dish" key={dish.id}>
                <div className="restora-tablet-dish-art" aria-hidden={!dish.imageUrl}>
                  {dish.imageUrl ? <img src={dish.imageUrl} alt={`Снимка на ${dish.name}`} loading="lazy" /> : categoryIcons[dish.category]}
                </div>
                <div className="restora-tablet-dish-body">
                  <h2>{dish.name}</h2>
                  <p>{dish.description}</p>
                  <button type="button" className="restora-tablet-details-btn"
                    onClick={() => setSelectedDish(dish)}
                    aria-label={`Подробности за ${dish.name}`}>
                    Виж подробности
                  </button>
                  <div className="restora-tablet-dish-footer">
                    <strong>{dish.price.toFixed(2)} €</strong>
                    <button
                      type="button"
                      onClick={() => handleAdd(dish)}
                      disabled={!dish.isAvailable || Boolean(paymentRequest)}
                      className="restora-tablet-add"
                      aria-label={`Добави ${dish.name} към поръчката`}
                    >
                      {dish.isAvailable ? '+ Добави' : 'Изчерпано'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {visibleDishes.length === 0 && (
              <p className="restora-tablet-empty">{search.trim() ? `Няма ястия с име „${search.trim()}“.` : 'Все още няма артикули в тази категория.'}</p>
            )}
          </div>
        </section>

        <aside className="restora-tablet-cart" aria-labelledby="tablet-cart-title">
          <div className="restora-tablet-cart-head">
            <div>
              <span className="restora-tablet-kicker">Твоята поръчка</span>
              <h2 id="tablet-cart-title">🛒 Кошница</h2>
            </div>
            <span className="restora-tablet-count" aria-label={`${itemCount} избрани артикула`}>{itemCount}</span>
          </div>

          {cart.length === 0 ? (
            <div className="restora-tablet-cart-empty">
              <span aria-hidden="true">🛍️</span>
              <p>Все още нямаш избрани артикули.</p>
              <small>Избери нещо от менюто, за да започнеш поръчка.</small>
            </div>
          ) : (
            <ul className="restora-tablet-cart-list">
              {cart.map((item) => (
                <li className="restora-tablet-cart-item" key={item.dishId}>
                  <div className="restora-tablet-cart-item-title">
                    <strong>{item.name}</strong>
                    <span>{(item.unitPrice * item.quantity).toFixed(2)} €</span>
                  </div>
                  <div className="restora-tablet-cart-controls">
                    <div className="restora-tablet-stepper" aria-label={`Количество за ${item.name}`}>
                      <button type="button" aria-label={`Намали ${item.name}`} onClick={() => handleQuantity(item.dishId, -1)}>−</button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button type="button" aria-label={`Увеличи ${item.name}`} onClick={() => handleQuantity(item.dishId, 1)}>+</button>
                    </div>
                    <button type="button" className="restora-tablet-remove" onClick={() => handleRemove(item.dishId)}>Премахни</button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="restora-tablet-total">
            <span>Общо</span>
            <strong>{total.toFixed(2)} €</strong>
          </div>

          {!confirmOpen ? (
            <button
              type="button"
              className="restora-tablet-submit"
              disabled={cart.length === 0 || Boolean(paymentRequest)}
              onClick={() => setConfirmOpen(true)}
            >
              Завърши поръчката
            </button>
          ) : (
            <div className="restora-tablet-confirm" role="group" aria-label="Потвърждение на поръчката">
              <strong>Да изпратим ли поръчката?</strong>
              <p>{itemCount} артикула за маса №{tableNumber} · {total.toFixed(2)} €</p>
              <button type="button" className="restora-tablet-submit" onClick={handleSubmit}>
                Да, изпрати поръчката
              </button>
              <button type="button" className="restora-tablet-cancel" onClick={() => setConfirmOpen(false)}>
                Назад към кошницата
              </button>
            </div>
          )}
          {submittedId && clientOrders.some((order) => order.id === submittedId) && <p className="restora-tablet-success" role="status">
            ✅ Поръчка {submittedId} е записана. Можеш да следиш статуса ѝ в „Текуща сметка“.
          </p>}
          {error && <p className="restora-tablet-error" role="alert">{error}</p>}
          <p className="restora-tablet-disclaimer">Демонстрационен режим: няма реално изпращане към ресторант или плащане.</p>
        </aside>
      </main>
      </div>

      {/* Една сметка за всички неплатени поръчки на масата — от таблета и сервитьора. */}
      <section className="restora-tablet-bill restora-tablet-bill--unified" aria-labelledby="table-bill-title">
        <div className="restora-tablet-bill-head">
          <div>
            <span className="restora-tablet-kicker">Текуща сметка и поръчки</span>
            <h2 id="table-bill-title">🧾 Маса №{tableNumber}</h2>
            <p>Всички поръчани артикули остават в сметката до плащането, включително вече сервираните.</p>
            {lastOrder && (
              <small className="restora-tablet-bill-last-order">
                Последна заявка: {lastOrder.id} · {formatDemoDateTime(lastOrder.createdAt)}
              </small>
            )}
          </div>
          <strong className="restora-tablet-bill-amount">{runningTotal.toFixed(2)} €</strong>
        </div>

        {!menuVisible && cart.length > 0 && (
          <p className="restora-tablet-hidden-cart-note" role="status">
            🛒 В кошницата има {itemCount} неизпратени артикула.
            Натисни „Покажи менюто“, за да завършиш поръчката.
          </p>
        )}

        {clientOrders.length === 0 ? (
          <p className="restora-tablet-bill-empty">Масата е свободна. Сметката ще се появи след първата поръчка.</p>
        ) : (
          <>
            {preparingOrder && (
              <div className="restora-tablet-bill-estimate" role="note">
                {preparationEstimate !== null ? (
                  <>
                    <span>⏱️ Демонстрационна прогноза за последната активна поръчка:</span>
                    <strong> около {preparationEstimate} мин.</strong>
                    <small>Това е ориентировъчно време за приготвяне, не оставащо време до сервиране.</small>
                  </>
                ) : (
                  <span>Прогнозата за приготвяне не е налична за текущата поръчка.</span>
                )}
              </div>
            )}

            <ul className="restora-tablet-bill-items" aria-label="Артикули в текущата сметка">
              {clientOrders.flatMap((order) => order.items.map((item) => (
                <li key={`${order.id}-${item.id}`}>
                  <div className="restora-tablet-bill-item-info">
                    <strong>{item.quantity} × {item.name}</strong>
                    <small>{order.source === 'waiter' ? 'Добавено от сервитьор' : 'От таблета'}</small>
                  </div>
                  <div className="restora-tablet-bill-line-right">
                    <strong>{(item.unitPrice * item.quantity).toFixed(2)} €</strong>
                    <span className={item.status === 'Served'
                      ? 'restora-tablet-bill-status is-served'
                      : 'restora-tablet-bill-status'}>
                      {ITEM_STATUS_LABELS[item.status] ?? item.status}
                    </span>
                  </div>
                </li>
              )))}
            </ul>

            {paymentRequest ? (
              <p className="restora-tablet-payment-pending" role="status">
                🔔 Заявено е плащане {paymentRequest.method === 'card' ? 'с карта' : 'в брой'}.
                Уведомен е {assignedWaiter}. Масата ще се освободи, след като сервитьорът потвърди плащането.
              </p>
            ) : (
              <div className="restora-tablet-payment-actions">
                <button type="button" disabled={!canPay || cart.length > 0} onClick={() => handlePayment('cash')}>💶 Плати в брой</button>
                <button type="button" disabled={!canPay || cart.length > 0} onClick={() => handlePayment('card')}>💳 Плати с карта</button>
                {!canPay && <small>Плащане може да бъде заявено, когато всички артикули са сервирани.</small>}
                {cart.length > 0 && <small>Изпрати артикулите от кошницата, преди да поискаш сметката.</small>}
              </div>
            )}
            <p className="restora-tablet-disclaimer">Демо плащане: не се обработват пари или банкови карти. Сервитьорът потвърждава получаването извън системата.</p>
          </>
        )}
        <p className="restora-tablet-live-note">
          Демо: сметката се обновява между раздели в един браузърен профил. В реалната система достъпът до масата ще се защитава от backend.
        </p>
      </section>

      {selectedDish && <DishDetailsDialog
        dish={dishes.find((dish) => dish.id === selectedDish.id) ?? selectedDish}
        icon={categoryIcons[selectedDish.category]}
        onClose={() => setSelectedDish(null)}
        onAdd={handleAdd}
      />}

    </div>
  );
}
