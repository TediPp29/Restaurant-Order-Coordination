import { useState } from 'react';
import { DEMO_WAITER_NAMES } from '../../utils/tableBilling.js';
import { availablePaidDays, dailyRevenueByWaiter, paymentDateKey } from '../../utils/waiterRevenue.js';
import '../../styles/waiterRevenue.css';

const money = (value) => `${Number(value || 0).toFixed(2)} €`;

export default function WaiterRevenue({ orders }) {
  const [day, setDay] = useState(() => paymentDateKey(new Date().toISOString()));
  const report = dailyRevenueByWaiter(orders, day, DEMO_WAITER_NAMES);
  const days = availablePaidDays(orders);

  return (
    <section className="restora-panel-card restora-revenue" aria-labelledby="restora-revenue-heading">
      <h2 id="restora-revenue-heading">Дневен оборот по сервитьори</h2>
      <p className="restora-panel-muted">
        Отчитат се само сметките с потвърдено плащане.
      </p>
      <div className="restora-revenue-toolbar">
        <label htmlFor="restora-revenue-day">Избери ден</label>
        <input id="restora-revenue-day" type="date" value={day}
          onChange={(event) => setDay(event.target.value)} />
        {days.length > 0 && <div className="restora-revenue-shortcuts">
          <span>Дни с плащания:</span>
          {days.slice(0, 8).map((value) => (
            <button type="button" className={value === day ? 'is-selected' : ''}
              key={value} onClick={() => setDay(value)}>{value.split('-').reverse().join('.')}</button>
          ))}
        </div>}
      </div>
      <div className="restora-revenue-summary" aria-live="polite">
        <div><small>Платен оборот за деня</small><strong>{money(report.total)}</strong></div>
        <div><small>Приключени сметки</small><strong>{report.billCount}</strong></div>
      </div>
      <div className="restora-revenue-overflow">
        <table className="restora-revenue-table">
          <thead><tr><th>Сервитьор</th><th>Платени сметки</th><th>В брой</th><th>С карта</th><th>Общо</th></tr></thead>
          <tbody>{report.rows.map((row) => (
            <tr key={row.username}>
              <th scope="row">{row.username}</th>
              <td>{row.billCount}</td>
              <td>{money(row.cash)}</td>
              <td>{money(row.card)}</td>
              <td><strong>{money(row.total)}</strong></td>
            </tr>
          ))}</tbody>
          <tfoot><tr><th scope="row">Общо</th><td>{report.billCount}</td>
            <td>{money(report.rows.reduce((sum, row) => sum + row.cash, 0))}</td>
            <td>{money(report.rows.reduce((sum, row) => sum + row.card, 0))}</td>
            <td><strong>{money(report.total)}</strong></td>
          </tr></tfoot>
        </table>
      </div>    
    </section>
  );
}
