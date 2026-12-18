import { useEffect, useState } from 'react';
import { useAuth } from '../../auth/AuthContext.jsx';
import { getAdminDishes, saveAdminDish } from '../../services/api.js';
import { validateDish } from '../../utils/validation.js';
import MealImport from './MealImport.jsx';

const emptyForm = {
  name: '',
  description: '',
  price: '',
  preparationTimeMinutes: '',
  imageUrl: '',
  isAvailable: true,
};

export default function MenuManagement() {
  const { profile } = useAuth();
  const [dishes, setDishes] = useState([]);
  const [mode, setMode] = useState('menu');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    getAdminDishes(profile.token, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setDishes(result);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setLoadError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [profile.token, revision]);

  const filtered = dishes.filter((dish) =>
    dish.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const writesDisabled = busy || loading || Boolean(loadError);

  function changeField(event) {
    const { name, value, checked, type } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setError('');
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setErrors({});
    setError('');
  }

  function editDish(dish) {
    setEditingId(dish.id);
    setForm({
      name: dish.name,
      description: dish.description ?? '',
      price: String(dish.price),
      preparationTimeMinutes: String(dish.preparationTimeMinutes),
      imageUrl: dish.imageUrl ?? '',
      isAvailable: dish.isAvailable,
    });
    setErrors({});
    setError('');
    setNotice('');
  }

  function updateList(saved) {
    setDishes((previous) => {
      const exists = previous.some((dish) => dish.id === saved.id);
      return exists
        ? previous.map((dish) => dish.id === saved.id ? saved : dish)
        : [...previous, saved];
    });
  }

  async function saveDish(event) {
    event.preventDefault();
    if (writesDisabled) return;
    const nextErrors = validateDish(form);
    setErrors(nextErrors);
    setError('');
    setNotice('');
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      const saved = await saveAdminDish(form, profile.token, editingId);
      updateList(saved);
      setNotice(editingId === null ? 'Артикулът е добавен.' : 'Редакцията е запазена.');
      resetForm();
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleAvailability(dish) {
    if (writesDisabled) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const saved = await saveAdminDish({ ...dish, isAvailable: !dish.isAvailable }, profile.token, dish.id);
      updateList(saved);
      if (editingId === dish.id) {
        setForm((previous) => ({ ...previous, isAvailable: saved.isAvailable }));
      }
      setNotice(saved.isAvailable ? 'Артикулът е активиран.' : 'Артикулът е деактивиран.');
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  function fieldError(name) {
    return errors[name] ? (
      <span id={`dish-${name}-error`} className="restora-panel-error" role="alert">{errors[name]}</span>
    ) : null;
  }

  return (
    <div>
      <div className="restora-panel-tabs" role="group" aria-label="Управление на менюто">
        <button type="button" className={mode === 'menu' ? 'is-selected' : ''}
          aria-pressed={mode === 'menu'} disabled={busy} onClick={() => setMode('menu')}>
          Артикули
        </button>
        <button type="button" className={mode === 'import' ? 'is-selected' : ''}
          aria-pressed={mode === 'import'} disabled={busy || loading} onClick={() => setMode('import')}>
          Импорт от TheMealDB
        </button>
      </div>

      {mode === 'import' ? (
        <MealImport dishes={dishes} onImported={updateList} />
      ) : (
        <>
          {notice && <p className="restora-panel-success" role="status">{notice}</p>}
          {error && <p className="restora-panel-error" role="alert">{error}</p>}
          <div className="restora-panel-admin-grid">
            <section className="restora-panel-card" aria-busy={loading}>
              <div className="restora-admin-section-heading">
                <h2>Артикули в менюто</h2>
                <button className="restora-panel-secondary-btn" type="button"
                  disabled={loading || busy} onClick={() => setRevision((value) => value + 1)}>
                  Обнови
                </button>
              </div>

              <label className="restora-panel-label" htmlFor="menu-search">Търси по име</label>
              <input id="menu-search" className="restora-panel-input" value={search}
                onChange={(event) => setSearch(event.target.value)} placeholder="Име на артикул" />

              <div className="restora-panel-menu-list">
                {loading ? <p role="status">Зареждане на менюто…</p>
                  : loadError ? <p className="restora-panel-error" role="alert">{loadError}</p>
                  : filtered.length === 0 ? <p>Няма намерени артикули.</p>
                  : filtered.map((dish) => (
                    <article className="restora-panel-menu-row" key={dish.id}>
                      <div className="restora-admin-menu-entry">
                        {dish.imageUrl ? (
                          <img className="restora-admin-menu-thumb" src={dish.imageUrl}
                            alt={dish.name} loading="lazy" />
                        ) : (
                          <div className="restora-admin-menu-placeholder" aria-hidden="true">🍽️</div>
                        )}
                        <div>
                          <strong>{dish.name}</strong>
                          <p>{dish.price.toFixed(2)} € · {dish.preparationTimeMinutes} мин.</p>
                          <span className={dish.isAvailable ? 'restora-panel-available' : 'restora-panel-unavailable'}>
                            {dish.isAvailable ? 'Налично' : 'Деактивирано'}
                          </span>
                        </div>
                      </div>
                      <div className="restora-panel-actions">
                        <button className="restora-panel-secondary-btn" type="button"
                          disabled={writesDisabled} onClick={() => editDish(dish)}>Редактирай</button>
                        <button className="restora-panel-secondary-btn" type="button"
                          disabled={writesDisabled} onClick={() => toggleAvailability(dish)}>
                          {dish.isAvailable ? 'Деактивирай' : 'Активирай'}
                        </button>
                      </div>
                    </article>
                  ))}
              </div>
            </section>

            <section className="restora-panel-card">
              <h2>{editingId === null ? 'Нов артикул' : 'Редакция на артикул'}</h2>
              <form className="restora-panel-form" onSubmit={saveDish} noValidate aria-busy={busy}>
                <label className="restora-panel-label" htmlFor="dish-name">Име</label>
                <input id="dish-name" name="name" className="restora-panel-input"
                  value={form.name} onChange={changeField} maxLength={200} disabled={writesDisabled}
                  aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'dish-name-error' : undefined} />
                {fieldError('name')}

                <label className="restora-panel-label" htmlFor="dish-description">Описание</label>
                <textarea id="dish-description" name="description" rows="3" maxLength={2000}
                  className="restora-panel-input" value={form.description} onChange={changeField}
                  disabled={writesDisabled} aria-invalid={Boolean(errors.description)}
                  aria-describedby={errors.description ? 'dish-description-error' : undefined} />
                {fieldError('description')}

                <div className="restora-panel-form-split">
                  <div>
                    <label className="restora-panel-label" htmlFor="dish-price">Цена (€)</label>
                    <input id="dish-price" name="price" type="number" min="0" step="0.01"
                      className="restora-panel-input" value={form.price} onChange={changeField}
                      disabled={writesDisabled} aria-invalid={Boolean(errors.price)}
                      aria-describedby={errors.price ? 'dish-price-error' : undefined} />
                    {fieldError('price')}
                  </div>
                  <div>
                    <label className="restora-panel-label" htmlFor="dish-time">Време (мин.)</label>
                    <input id="dish-time" name="preparationTimeMinutes" type="number" min="1" step="1"
                      className="restora-panel-input" value={form.preparationTimeMinutes} onChange={changeField}
                      disabled={writesDisabled} aria-invalid={Boolean(errors.preparationTimeMinutes)}
                      aria-describedby={errors.preparationTimeMinutes ? 'dish-preparationTimeMinutes-error' : undefined} />
                    {fieldError('preparationTimeMinutes')}
                  </div>
                </div>

                <label className="restora-panel-label" htmlFor="dish-image">URL на снимка</label>
                <input id="dish-image" name="imageUrl" type="url" maxLength={500}
                  className="restora-panel-input" placeholder="https://..." value={form.imageUrl}
                  onChange={changeField} disabled={writesDisabled} aria-invalid={Boolean(errors.imageUrl)}
                  aria-describedby={errors.imageUrl ? 'dish-imageUrl-error' : undefined} />
                {fieldError('imageUrl')}

                <label className="restora-panel-check">
                  <input type="checkbox" name="isAvailable" checked={form.isAvailable}
                    disabled={writesDisabled} onChange={changeField} />
                  Налично за поръчване
                </label>

                <div className="restora-panel-actions">
                  <button type="submit" className="restora-panel-primary-btn" disabled={writesDisabled}>
                    {busy ? 'Запазване…' : editingId === null ? 'Добави артикул' : 'Запази редакцията'}
                  </button>
                  {editingId !== null && (
                    <button className="restora-panel-secondary-btn" type="button" disabled={busy}
                      onClick={resetForm}>Откажи</button>
                  )}
                </div>
              </form>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
