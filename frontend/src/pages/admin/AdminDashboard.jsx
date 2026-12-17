import { useState } from 'react';
import { PanelIntro, OrderStatusBadge } from '../../components/panels/PanelComponents.jsx';
import MenuManagement from '../../features/admin/MenuManagement.jsx';
import { demoRestaurant } from '../../data/mockRestaurant.js';
import TableManagement from '../../features/admin/TableManagement.jsx';
import WaiterRevenue from '../../features/admin/WaiterRevenue.jsx';
import { useDemoMenu, useDemoOrders, useDemoTables } from '../../hooks/useDemoData.js';
import { summarizeTables } from '../../utils/tableBilling.js';
import { clearDemoOrders } from '../../services/demoOrderStore.js';
import '../../styles/tableOperations.css';
import '../../styles/workflow.css';
import '../../styles/adminEnhancements.css';

export default function AdminDashboard() {
  const [section, setSection] = useState('overview');
  const [dishes, setDishes] = useDemoMenu();
  const [notice, setNotice] = useState('');
  const orders = useDemoOrders();
  const tableConfig = useDemoTables();
  const summary = summarizeTables(orders, tableConfig.count);
  const activeCount = dishes.filter((dish) => dish.isAvailable).length;
  const barCount = dishes.filter((dish) => dish.station === 'BAR').length;
  const kitchenCount = dishes.filter((dish) => dish.station === 'KITCHEN').length;
  const newOrders = orders.filter((order) => order.status === 'New').length;
  const activeOrders = orders.filter((order) => order.status !== 'Completed').length;

  function handleClearOrders() {
    if (!window.confirm('Да изтрием ли всички демонстрационни поръчки от този браузър? Това не може да се отмени.')) return;
    clearDemoOrders();
    setNotice('Демонстрационните поръчки са изчистени.');
  }

  return (
    <PanelIntro
      eyebrow="Панел 5 · Собственик"
      title="Административен панел"
      description={`Управление на ${demoRestaurant.name}. Менюто и поръчките са примерни локални данни.`}
    >
      <div className="restora-panel-tabs" role="group" aria-label="Секции на администрацията">
        <button type="button" className={section === 'overview' ? 'is-selected' : ''} onClick={() => setSection('overview')}>Табло</button>
        <button type="button" className={section === 'menu' ? 'is-selected' : ''} onClick={() => setSection('menu')}>Меню и артикули</button>
        <button type="button" className={section === 'tables' ? 'is-selected' : ''} onClick={() => setSection('tables')}>Маси и сервитьори</button>
        <button type="button" className={section === 'revenue' ? 'is-selected' : ''} onClick={() => setSection('revenue')}>Оборот по сервитьори</button>
      </div>

      {section === 'overview' ? (
        <div>
          <div className="restora-panel-stats">
            <div className="restora-panel-stat"><span>Всички артикули</span><strong>{dishes.length}</strong></div>
            <div className="restora-panel-stat"><span>Налични</span><strong>{activeCount}</strong></div>
            <div className="restora-panel-stat"><span>За бара</span><strong>{barCount}</strong></div>
            <div className="restora-panel-stat"><span>За кухнята</span><strong>{kitchenCount}</strong></div>
          </div>

          <section className="restora-panel-card restora-panel-card-spaced">
            <h2>Заетост на заведението</h2>
            <p className="restora-panel-muted">Броят на масите и натрупаните неплатени сметки се обновяват при всяка поръчка и плащане.</p>
            <div className="restora-admin-table-stats">
              <div><span>Всички маси</span><strong>{tableConfig.count}</strong></div>
              <div><span>Заети</span><strong>{summary.occupiedCount}</strong></div>
              <div><span>Свободни</span><strong>{summary.freeCount}</strong></div>
              <div><span>За плащане общо</span><strong>{summary.openTotal.toFixed(2)} €</strong></div>
              <div><span>Чакащи плащане</span><strong>{summary.awaitingPayment}</strong></div>
              <div><span>Платено общо (демо)</span><strong>{summary.paidTotal.toFixed(2)} €</strong></div>
            </div>
            <button type="button" className="restora-panel-primary-btn" onClick={() => setSection('tables')}>Маси, сметки и сервитьори</button>
          </section>

          <section className="restora-panel-card restora-panel-card-spaced">
            <h2>Поръчки — демонстрационен преглед</h2>
            <p className="restora-panel-muted">Всички поръчки, създадени чрез клиентския таблет в този браузърен профил. Служебните панели ги обновяват автоматично.</p>
            <div className="restora-workflow-stats">
              <div className="restora-workflow-stat"><span>Всички поръчки</span><strong>{orders.length}</strong></div>
              <div className="restora-workflow-stat"><span>Нови</span><strong>{newOrders}</strong></div>
              <div className="restora-workflow-stat"><span>Активни</span><strong>{activeOrders}</strong></div>
            </div>
            <div className="restora-workflow-admin-toolbar">
              <p className="restora-panel-muted">Изчистването е само за повторение на теста и не е реално административно изтриване.</p>
              <button className="restora-workflow-danger" type="button" onClick={handleClearOrders} disabled={orders.length === 0}>Изчисти демо поръчките</button>
            </div>
            {notice && <p className="restora-workflow-notice" role="status">{notice}</p>}
            {orders.length === 0 ? <p>Няма изпратени поръчки.</p> : (
              [...orders].reverse().map((order) => (
                <div className="restora-workflow-admin-order" key={order.id}>
                  <div>
                    <strong>Маса №{order.tableNumber} · {order.id}</strong>
                    <small>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}</small>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>
              ))
            )}
          </section>

          <section className="restora-panel-card restora-panel-card-spaced">
            <h2>Следващи функционалности</h2>
            <p>Остават реални служители и роли, допълнителни статистики, настройки и сървърно съхранение.</p>
            <p className="restora-panel-muted">Редакциите в менюто вече се виждат и в таблета и при сервитьорите в същия браузърен профил. Все още няма API и база.</p>
            <button className="restora-panel-primary-btn" type="button" onClick={() => setSection('menu')}>Отвори управлението на менюто</button>
          </section>
        </div>
      ) : section === 'menu' ? (
        <MenuManagement dishes={dishes} setDishes={setDishes} />
      ) : section === 'tables' ? (
        <TableManagement orders={orders} tableConfig={tableConfig} />
      ) : (
        <WaiterRevenue orders={orders} />
      )}
    </PanelIntro>
  );
}
