import { KITCHEN_LOAD_LEVELS } from '../../utils/kitchenOrders.js';

export default function KitchenLoadControls({ state, loading, error, busy, onChange }) {
  return (
    <section className="restora-kitchen-load" aria-labelledby="kitchen-load-title">
      <div>
        <h2 id="kitchen-load-title">⏱️ Натоварване на кухнята</h2>
        {state ? (
          <small>Активни поръчки в опашката: <strong>{state.activeOrders}</strong></small>
        ) : (
          <small>{loading ? 'Зареждане…' : 'Няма налични данни.'}</small>
        )}
      </div>
      <label htmlFor="kitchen-load-level">
        Ниво на натоварване
        <select id="kitchen-load-level" value={state?.loadLevel ?? ''}
          disabled={!state || loading || busy || Boolean(error)}
          onChange={(event) => onChange(Number(event.target.value))}>
          {!state && <option value="">Не е заредено</option>}
          {KITCHEN_LOAD_LEVELS.map(({ value, label }) => (
            <option key={value} value={value}>{value} – {label}</option>
          ))}
        </select>
      </label>
      {error && <p className="restora-workflow-error" role="alert">{error}</p>}
    </section>
  );
}
