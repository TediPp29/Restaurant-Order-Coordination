import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext.jsx';
import { searchMeals, getMeal, importMeal } from '../../services/api.js';
import { validatePriceAndTime } from '../../utils/validation.js';

const emptyValues = { price: '', preparationTimeMinutes: '' };

export default function MealImport({ dishes, onImported }) {
  const { profile } = useAuth();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('name');
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const [selected, setSelected] = useState(null);
  const [values, setValues] = useState(emptyValues);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function alreadyImported(id) {
    return dishes.some((dish) => dish.externalId === id);
  }

  const importTooLong = selected && (
    (selected.name ?? '').trim().length > 200 ||
    (selected.instructions ?? '').trim().length > 2000 ||
    (selected.thumbnailUrl ?? '').trim().length > 500 ||
    selected.externalId.length > 50
  );

  async function handleSearch(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    if (!query.trim()) {
      setError('Въведи име или категория за търсене.');
      return;
    }

    setBusy('search');
    setSelected(null);
    setResults([]);
    setSearched(false);
    try {
      setResults(await searchMeals(query, mode, profile.token));
      setSearched(true);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy('');
    }
  }

  async function selectMeal(id) {
    if (busy) return;
    setBusy('details');
    setError('');
    setNotice('');
    setSelected(null);
    setErrors({});
    setValues(emptyValues);
    try {
      setSelected(await getMeal(id, profile.token));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy('');
    }
  }

  function changeField(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setError('');
  }

  async function handleImport(event) {
    event.preventDefault();
    if (busy || !selected || importTooLong || alreadyImported(selected.externalId)) return;
    const nextErrors = validatePriceAndTime(values);
    setErrors(nextErrors);
    setError('');
    setNotice('');
    if (Object.keys(nextErrors).length > 0) return;

    setBusy('import');
    try {
      const dish = await importMeal(selected.externalId, values, profile.token);
      onImported(dish);
      setNotice(`„${dish.name}“ е добавено в менюто.`);
      setValues(emptyValues);
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <div>
      {error && <p className="restora-panel-error" role="alert">{error}</p>}
      {notice && <p className="restora-panel-success" role="status">{notice}</p>}
      <div className="restora-panel-admin-grid">
        <section className="restora-panel-card">
          <h2>Търсене в TheMealDB</h2>
          <form className="restora-panel-form" onSubmit={handleSearch}>
            <label htmlFor="meal-mode" className="restora-panel-label">Търси по</label>
            <select id="meal-mode" className="restora-panel-input" value={mode} disabled={Boolean(busy)}
              onChange={(event) => setMode(event.target.value)}>
              <option value="name">Име на ястие</option>
              <option value="category">Категория</option>
            </select>
            <label className="restora-panel-label" htmlFor="meal-search">
              {mode === 'category' ? 'Категория (на английски)' : 'Име (на английски)'}
            </label>
            <input id="meal-search" className="restora-panel-input" value={query} disabled={Boolean(busy)}
              placeholder={mode === 'category' ? 'Seafood' : 'Chicken'}
              onChange={(event) => setQuery(event.target.value)} />
            <button type="submit" className="restora-panel-primary-btn" disabled={Boolean(busy)}>
              {busy === 'search' ? 'Търсене…' : 'Търси'}
            </button>
          </form>
          <div className="restora-panel-menu-list">
            {searched && results.length === 0 && <p>Няма намерени ястия.</p>}
            {results.map((meal) => (
              <article className="restora-panel-menu-row" key={meal.externalId}>
                <div className="restora-admin-menu-entry">
                  {meal.thumbnailUrl && (
                    <img className="restora-admin-menu-thumb" src={meal.thumbnailUrl}
                      alt={meal.name ?? 'Ястие'} loading="lazy" />
                  )}
                  <div>
                    <strong>{meal.name ?? 'Ястие'}</strong>
                    <p>{[meal.category, meal.area].filter(Boolean).join(' · ')}</p>
                    {alreadyImported(meal.externalId) && <span className="restora-panel-available">В менюто</span>}
                  </div>
                </div>
                <button type="button" className="restora-panel-secondary-btn" disabled={Boolean(busy)}
                  onClick={() => selectMeal(meal.externalId)}>Детайли</button>
              </article>
            ))}
          </div>
        </section>

        <section className="restora-panel-card" aria-busy={busy === 'details' || busy === 'import'}>
          <h2>Импортиране на ястие</h2>
          {busy === 'details' ? <p role="status">Зареждане на рецептата…</p> : !selected ? (
            <p className="restora-panel-muted">Избери ястие от резултатите.</p>
          ) : (
            <>
              <div className="restora-admin-image-preview">
                {selected.thumbnailUrl && <img src={selected.thumbnailUrl} alt={selected.name ?? 'Ястие'} />}
                <h3>{selected.name}</h3>
              </div>
              <p className="restora-panel-muted">{[selected.category, selected.area].filter(Boolean).join(' · ')}</p>
              {Boolean(selected.ingredientsWithMeasures?.length) && (
                <details>
                  <summary>Продукти</summary>
                  <ul>{selected.ingredientsWithMeasures.map((ingredient, index) => <li key={index}>{ingredient}</li>)}</ul>
                </details>
              )}
              {selected.instructions && (
                <details>
                  <summary>Рецепта</summary>
                  <p>{selected.instructions}</p>
                </details>
              )}

              {alreadyImported(selected.externalId) ? (
                <p className="restora-panel-success">Ястието вече е добавено към менюто.</p>
              ) : importTooLong ? (
                <p className="restora-panel-error" role="alert">
                  Данните на рецептата надхвърлят допустимата дължина в базата. Добави артикул ръчно с по-кратко описание.
                </p>
              ) : (
                <form className="restora-panel-form" onSubmit={handleImport} noValidate>
                  <div className="restora-panel-form-split">
                    <div>
                      <label className="restora-panel-label" htmlFor="meal-price">Цена (€)</label>
                      <input id="meal-price" name="price" type="number" min="0" step="0.01"
                        className="restora-panel-input" value={values.price} onChange={changeField}
                        disabled={Boolean(busy)} aria-invalid={Boolean(errors.price)}
                        aria-describedby={errors.price ? 'meal-price-error' : undefined} />
                      {errors.price && <span id="meal-price-error" className="restora-panel-error" role="alert">{errors.price}</span>}
                    </div>
                    <div>
                      <label className="restora-panel-label" htmlFor="meal-time">Време (мин.)</label>
                      <input id="meal-time" name="preparationTimeMinutes" type="number" min="1" step="1"
                        className="restora-panel-input" value={values.preparationTimeMinutes} onChange={changeField}
                        disabled={Boolean(busy)} aria-invalid={Boolean(errors.preparationTimeMinutes)}
                        aria-describedby={errors.preparationTimeMinutes ? 'meal-time-error' : undefined} />
                      {errors.preparationTimeMinutes && <span id="meal-time-error" className="restora-panel-error" role="alert">{errors.preparationTimeMinutes}</span>}
                    </div>
                  </div>
                  <button type="submit" className="restora-panel-primary-btn" disabled={Boolean(busy)}>
                    {busy === 'import' ? 'Импортиране…' : 'Добави в менюто'}
                  </button>
                </form>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
