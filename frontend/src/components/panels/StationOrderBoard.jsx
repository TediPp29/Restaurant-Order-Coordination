import { useState } from 'react';
import { useDemoAuth } from '../../auth/DemoAuthContext.jsx';
import { useDemoOrders } from '../../hooks/useDemoData.js';
import { stationAdvanceItem } from '../../services/demoOrderStore.js';
import { stationItems } from '../../utils/demoOrderWorkflow.js';
import { OrderStatusBadge } from './PanelComponents.jsx';
import '../../styles/workflow.css';

const columns = [
  { status: 'Pending', label: 'Чакащи' },
  { status: 'InProgress', label: 'Приготвят се' },
  { status: 'Ready', label: 'Готови' },
];

export default function StationOrderBoard({ station }) {
  const orders = useDemoOrders();
  const { profile } = useDemoAuth();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const rows = stationItems(orders, station);

  function handleAdvance(row) {
    setError('');
    setNotice('');
    try {
      const nextStatus = row.status === 'Pending' ? 'В подготовка' : 'Готово';
      stationAdvanceItem(row.orderId, row.id, station, profile.username);
      setNotice(`${row.name} · маса №${row.tableNumber}: ${nextStatus}.`);
    } catch (cause) {
      setError(cause.message || 'Неуспешна промяна на артикула.');
    }
  }

 return (
  <div>
    {notice && (
      <p className="restora-workflow-notice" role="status">
        {notice}
      </p>
    )}

    {error && (
      <p className="restora-workflow-error" role="alert">
        {error}
      </p>
    )}

    <div className="restora-workflow-board">
      {columns.map(({ status, label }) => {
        const list = rows.filter((row) => row.status === status);

        return (
          <section className="restora-workflow-column" key={status}>
            <h2>{label} <span>{list.length}</span></h2>

            {list.map((row) => (
              <article
                className="restora-workflow-station-card"
                key={row.id}
              >
                <span className="restora-workflow-overline">
                  Маса №{row.tableNumber} · {row.orderId}
                </span>

                <h3>{row.quantity} × {row.name}</h3>

                <OrderStatusBadge item status={row.status} />

                {row.status !== 'Ready' && (
                  <button
                    type="button"
                    className="restora-workflow-btn"
                    onClick={() => handleAdvance(row)}
                  >
                    {row.status === 'Pending'
                      ? 'Започни приготвяне'
                      : 'Маркирай готово'}
                  </button>
                )}
              </article>
            ))}
          </section>
        );
      })}
    </div>
  </div>
);
}
