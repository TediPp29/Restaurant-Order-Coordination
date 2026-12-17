import { useState } from 'react';
import { saveTableCount, saveWaiterCount, assignTableWaiter } from '../../services/demoTableStore.js';
import { summarizeTables, waiterForTable, DEMO_WAITER_NAMES } from '../../utils/tableBilling.js';
import { ITEM_STATUS_LABELS } from '../../utils/demoOrderWorkflow.js';

function money(amount) {
  return `${amount.toFixed(2)} €`;
}

export default function TableManagement({ orders, tableConfig }) {
  const [tableCountDraft, setTableCountDraft] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedNumber, setSelectedNumber] = useState(null);
  const [notice, setNotice] = useState('');
  const overview = summarizeTables(orders, tableConfig.count);
  const visibleTables = overview.tables.filter((table) =>
    filter === 'all' || (filter === 'occupied' ? table.occupied : !table.occupied)
  );
  const selectedTable = overview.tables.find((table) => table.number === selectedNumber) ?? null;

  function updateTableCount(event) {
    event.preventDefault();
    try {
      saveTableCount(tableCountDraft === '' ? tableConfig.count : Number(tableCountDraft), orders);
      setTableCountDraft('');
      setNotice('Броят на масите е запазен и панелите са обновени.');
    } catch (cause) {
      setNotice(cause.message || 'Невалиден брой маси.');
    }
  }

  function updateAssignment(number, waiter) {
    try {
      assignTableWaiter(number, waiter);
      setNotice(`Маса №${number} е възложена на ${waiter}.`);
    } catch (cause) {
      setNotice(cause.message || 'Неуспешна промяна.');
    }
  }

 return (
  <div className="restora-admin-tables-page">
    <section className="restora-panel-card restora-panel-card-spaced">
      <div className="restora-admin-section-heading">
        <div>
          <h2>Състояние на масите в заведението</h2>
        </div>
      </div>

      <div
        className="restora-admin-table-stats"
        aria-label="Обобщение на масите"
      >
        <div>
          <span>Всички маси</span>
          <strong>{tableConfig.count}</strong>
        </div>

        <div>
          <span>Заети</span>
          <strong>{overview.occupiedCount}</strong>
        </div>

        <div>
          <span>Свободни</span>
          <strong>{overview.freeCount}</strong>
        </div>

        <div>
          <span>Неплатени сметки</span>
          <strong>{money(overview.openTotal)}</strong>
        </div>

        <div>
          <span>Заявено плащане</span>
          <strong>{overview.awaitingPayment}</strong>
        </div>

        <div>
          <span>Платено общо</span>
          <strong>{money(overview.paidTotal)}</strong>
        </div>
      </div>
    </section>

    <section className="restora-panel-card restora-panel-card-spaced">
      <h2>Настройки на заведението</h2>

      <form
        className="restora-admin-tables-form"
        onSubmit={updateTableCount}
      >
        <div>
          <label
            className="restora-panel-label"
            htmlFor="admin-table-count"
          >
            Брой маси
          </label>

          <input
            id="admin-table-count"
            className="restora-panel-input"
            type="number"
            min="1"
            max="100"
            value={tableCountDraft}
            placeholder={String(tableConfig.count)}
            onChange={(event) =>
              setTableCountDraft(event.target.value)
            }
          />
        </div>

        <button
          type="submit"
          className="restora-panel-primary-btn"
        >
          Запази броя маси
        </button>
      </form>

      <div className="restora-admin-waiter-count">
        <label
          className="restora-panel-label"
          htmlFor="admin-waiter-count"
        >
          Брой активни сервитьори
        </label>

        <select
          id="admin-waiter-count"
          className="restora-panel-input"
          value={tableConfig.waiterCount}
          onChange={(event) => {
            try {
              saveWaiterCount(Number(event.target.value));
              setNotice('Броят сервитьори е актуализиран.');
            } catch (cause) {
              setNotice(cause.message || 'Грешка при запис.');
            }
          }}
        >
          {[1, 2, 3, 4, 5].map((number) => (
            <option value={number} key={number}>
              {number} сервитьор{number === 1 ? '' : 'и'}
            </option>
          ))}
        </select>
      </div>

      {notice && (
        <p className="restora-workflow-notice" role="status">
          {notice}
        </p>
      )}
    </section>

    <section className="restora-panel-card restora-panel-card-spaced">
      <div className="restora-admin-section-heading">
        <div>
          <h2>Карта на масите</h2>
        </div>

        <div
          className="restora-admin-filter"
          role="group"
          aria-label="Филтър за маси"
        >
          {[
            ['all', 'Всички'],
            ['occupied', 'Заети'],
            ['free', 'Свободни'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={filter === value ? 'is-selected' : ''}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="restora-admin-table-grid">
        {visibleTables.map((table) => (
          <article
            key={table.number}
            className={`restora-admin-table restora-admin-table-${table.occupied ? 'occupied' : 'free'}`}
          >
            <div className="restora-admin-table-top">
              <strong>Маса №{table.number}</strong>

              <span
                className={`restora-admin-table-state ${table.occupied ? 'is-occupied' : 'is-free'}`}
              >
                {table.occupied ? 'Заета' : 'Свободна'}
              </span>
            </div>

            <p className="restora-admin-table-amount">
              {money(table.total)}
            </p>

            <p className="restora-panel-muted">
              {table.orderCount} поръчки · {table.itemCount} порции
            </p>

            {table.paymentRequest && (
              <p className="restora-admin-payment-flag">
                🔔 Заявено плащане:{' '}
                {table.paymentRequest.method === 'cash'
                  ? 'в брой'
                  : 'с карта'}
              </p>
            )}

            <label htmlFor={`table-waiter-${table.number}`}>
              Отговорен сервитьор
            </label>

            <select
              id={`table-waiter-${table.number}`}
              className="restora-panel-input"
              value={waiterForTable(table.number, tableConfig)}
              onChange={(event) =>
                updateAssignment(table.number, event.target.value)
              }
            >
              {DEMO_WAITER_NAMES
                .slice(0, tableConfig.waiterCount)
                .map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
            </select>

            <button
              type="button"
              className="restora-panel-secondary-btn restora-admin-detail-btn"
              onClick={() =>
                setSelectedNumber((number) =>
                  number === table.number ? null : table.number
                )
              }
            >
              {selectedNumber === table.number
                ? 'Скрий сметката'
                : 'Виж сметката'}
            </button>
          </article>
        ))}
      </div>

      {visibleTables.length === 0 && (
        <p className="restora-panel-muted">
          Няма маси в избраното състояние.
        </p>
      )}
    </section>

    {selectedTable && (
      <section
        className="restora-panel-card restora-panel-card-spaced restora-admin-table-detail"
        aria-label={`Сметка на маса ${selectedTable.number}`}
      >
        <div className="restora-admin-section-heading">
          <div>
            <h2>
              Маса №{selectedTable.number} ·{' '}
              {selectedTable.occupied
                ? 'Активна сметка'
                : 'Свободна'}
            </h2>

            <p className="restora-panel-muted">
              Отговорен сервитьор:{' '}
              {waiterForTable(selectedTable.number, tableConfig)}
            </p>
          </div>

          <button
            type="button"
            className="restora-panel-secondary-btn"
            onClick={() => setSelectedNumber(null)}
          >
            Затвори
          </button>
        </div>

        {selectedTable.activeOrders.length === 0 ? (
          <p>Няма неплатени поръчки за тази маса.</p>
        ) : (
          <>
            {selectedTable.activeOrders.map((order) => (
              <div
                className="restora-admin-bill-order"
                key={order.id}
              >
                <div className="restora-admin-bill-order-head">
                  <strong>Поръчка {order.id}</strong>

                  <small>
                    {new Date(order.createdAt).toLocaleString('bg-BG')}
                    {' · '}
                    {order.source === 'waiter'
                      ? 'Сервитьор'
                      : 'Таблет'}
                  </small>
                </div>

                {order.items.map((item) => (
                  <div
                    className="restora-admin-bill-item"
                    key={item.id}
                  >
                    <span>
                      {item.quantity} × {item.name}{' '}
                      <small>
                        ({ITEM_STATUS_LABELS[item.status] ?? item.status})
                      </small>
                    </span>

                    <strong>
                      {money(
                        Math.round((item.unitPrice ?? 0) * 100)
                        * item.quantity / 100
                      )}
                    </strong>
                  </div>
                ))}
              </div>
            ))}

            <div className="restora-admin-bill-total">
              <strong>Общо за плащане</strong>
              <strong>{money(selectedTable.total)}</strong>
            </div>
          </>
        )}
      </section>
    )}
  </div>
);
}