import { ORDER_STATUS_LABELS, estimatedMinutesDisplay, formatOrderDate } from '../../utils/orders.js';
import { kitchenOrderColumns, nextChefStatus } from '../../utils/kitchenOrders.js';

function KitchenOrderCard({ order, disabled, busyOrderId, onAdvance }) {
  const estimate = estimatedMinutesDisplay(order);
  const nextStatus = nextChefStatus(order.status);

  return (
    <article className="restora-workflow-station-card restora-kitchen-order">
      <div className="restora-kitchen-order-heading">
        <h3>{order.tableNumber === null ? 'Без номер на маса' : `Маса №${order.tableNumber}`}</h3>
        <strong>№{order.id}</strong>
      </div>
      <small className="restora-workflow-muted">{formatOrderDate(order.createdAt)}</small>
      <span className={`restora-workflow-status restora-workflow-status--${order.status}`}>
        {ORDER_STATUS_LABELS[order.status] ?? order.status}
      </span>

      <ul className="restora-kitchen-order-items">
        {order.items.map((item) => (
          <li key={item.dishId}>
            <strong>{item.quantity} × {item.dishName}</strong>
            <small>{item.preparationTimeMinutes} мин. за ястие</small>
          </li>
        ))}
      </ul>

      {nextStatus && (
        <>
          <div className="restora-workflow-prediction">
            {estimate === null ? 'Няма налична прогноза.' : <>Прогнозно време: <strong>{estimate} мин.</strong></>}
          </div>
          <button type="button" className="restora-workflow-btn" disabled={disabled}
            onClick={() => onAdvance(order)}>
            {busyOrderId === order.id ? 'Записване…' :
              order.status === 'Pending' ? 'Започни приготвяне' : 'Завърши поръчката'}
          </button>
        </>
      )}
    </article>
  );
}

export default function StationOrderBoard({ orders, disabled, busyOrderId, loading, onAdvance }) {
  const columns = kitchenOrderColumns(orders);

  return (
    <div className="restora-workflow-board" aria-busy={loading}>
      {columns.map(({ status, label, orders: list }) => (
        <section className="restora-workflow-column" key={status} aria-label={label}>
          <h2>{label} <span>{list.length}</span></h2>
          {status === 'Completed' && <p className="restora-kitchen-completed-note">До 10 по дата на създаване</p>}
          {list.length === 0 ? (
            <p className="restora-workflow-column-empty">{loading ? 'Зареждане…' : 'Няма поръчки.'}</p>
          ) : list.map((order) => (
            <KitchenOrderCard key={order.id} order={order} disabled={disabled}
              busyOrderId={busyOrderId} onAdvance={onAdvance} />
          ))}
        </section>
      ))}
    </div>
  );
}
