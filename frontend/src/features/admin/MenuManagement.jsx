import { useRef, useState } from 'react';
import { validateDish } from '../../utils/validation.js';
import { processDishImage } from '../../utils/dishImages.js';

const emptyForm = {
  name: '', description: '', category: 'Основни', station: 'KITCHEN',
  price: '', preparationMinutes: '', isAvailable: true, imageUrl: '',
};

const stationName = { BAR: 'Бар', KITCHEN: 'Кухня' };

export default function MenuManagement({ dishes, setDishes }) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const filtered = dishes.filter((dish) =>
    dish.name.toLocaleLowerCase('bg').includes(search.trim().toLocaleLowerCase('bg'))
  );

  function changeField(event) {
    const { name, type, value, checked } = event.target;
    setForm((old) => ({ ...old, [name]: type === 'checkbox' ? checked : value }));
    setErrors((old) => ({ ...old, [name]: undefined }));
    setNotice('');
  }

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrors((previous) => ({ ...previous, imageUrl: undefined }));
    try {
      const imageUrl = await processDishImage(file);
      setForm((previous) => ({ ...previous, imageUrl }));
      setNotice('Снимката е готова за запазване. Натисни „Добави“ или „Запази редакцията“.');
    } catch (cause) {
      setErrors((previous) => ({ ...previous, imageUrl: cause.message || 'Неуспешно зареждане на снимката.' }));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function resetForm() {
    setForm({ ...emptyForm });
    setEditingId(null);
    setErrors({});
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function saveDish(event) {
    event.preventDefault();
    if (uploading) return;
    const nextErrors = validateDish(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const updated = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      station: form.station,
      price: Number(form.price),
      preparationMinutes: Number(form.preparationMinutes),
      isAvailable: form.isAvailable,
      imageUrl: form.imageUrl || '',
    };

    try {
      if (editingId !== null) {
        setDishes((current) => current.map((dish) =>
          dish.id === editingId ? { ...dish, ...updated } : dish
        ));
        setNotice('Артикулът и снимката са обновени в менюто.');
      } else {
        setDishes((current) => [
          ...current,
          { id: Math.max(0, ...current.map((dish) => dish.id)) + 1, ...updated },
        ]);
        setNotice('Артикулът е добавен към менюто.');
      }
      resetForm();
    } catch {
      setErrors((previous) => ({ ...previous, imageUrl: 'Няма достатъчно място в браузъра за запис на менюто. Използвай по-малка снимка или премахни ненужни изображения.' }));
      setNotice('');
    }
  }

  function editDish(dish) {
    setEditingId(dish.id);
    setForm({
      name: dish.name, description: dish.description ?? '', category: dish.category,
      station: dish.station, price: String(dish.price),
      preparationMinutes: String(dish.preparationMinutes), isAvailable: dish.isAvailable,
      imageUrl: dish.imageUrl ?? '',
    });
    setErrors({});
    setNotice('');
  }

  function toggleAvailability(id) {
    try {
      setDishes((current) => current.map((dish) =>
        dish.id === id ? { ...dish, isAvailable: !dish.isAvailable } : dish
      ));
      setNotice('Наличността е променена в менюто.');
    } catch {
      setNotice('Промяната не можа да се запише.');
    }
  }

return (
  <div className="restora-panel-admin-grid">
    <section className="restora-panel-card">
      <h2>Артикули в менюто</h2>

      <label className="restora-panel-label" htmlFor="menu-search">
        Търси по име
      </label>

      <input
        id="menu-search"
        className="restora-panel-input"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      <div className="restora-panel-menu-list">
        {filtered.length === 0 && <p>Няма намерени артикули.</p>}

        {filtered.map((dish) => (
          <article className="restora-panel-menu-row" key={dish.id}>
            <div className="restora-admin-menu-entry">
              {dish.imageUrl ? (
                <img
                  className="restora-admin-menu-thumb"
                  src={dish.imageUrl}
                  alt={`Снимка на ${dish.name}`}
                  loading="lazy"
                />
              ) : (
                <div
                  className="restora-admin-menu-placeholder"
                  aria-hidden="true"
                >
                  🍽️
                </div>
              )}

              <div>
                <strong>{dish.name}</strong>

                <p>
                  {dish.category} · {stationName[dish.station]} · {dish.price.toFixed(2)} €
                </p>

                <span
                  className={
                    dish.isAvailable
                      ? 'restora-panel-available'
                      : 'restora-panel-unavailable'
                  }
                >
                  {dish.isAvailable ? 'Налично' : 'Деактивирано'}
                </span>
              </div>
            </div>

            <div className="restora-panel-actions">
              <button
                type="button"
                className="restora-panel-secondary-btn"
                onClick={() => editDish(dish)}
              >
                Редактирай
              </button>

              <button
                type="button"
                className="restora-panel-secondary-btn"
                onClick={() => toggleAvailability(dish.id)}
              >
                {dish.isAvailable ? 'Деактивирай' : 'Активирай'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>

    <section className="restora-panel-card">
      <h2>
        {editingId === null ? 'Нов артикул' : 'Редакция на артикул'}
      </h2>

      <form onSubmit={saveDish} className="restora-panel-form" noValidate>
        <label className="restora-panel-label" htmlFor="dish-name">
          Име *
        </label>

        <input
          id="dish-name"
          name="name"
          className="restora-panel-input"
          value={form.name}
          onChange={changeField}
          aria-invalid={Boolean(errors.name)}
        />

        {errors.name && (
          <span role="alert" className="restora-panel-error">
            {errors.name}
          </span>
        )}

        <label className="restora-panel-label" htmlFor="dish-description">
          Описание
        </label>

        <textarea
          id="dish-description"
          name="description"
          rows="2"
          className="restora-panel-input"
          value={form.description}
          onChange={changeField}
        />

        <label className="restora-panel-label" htmlFor="dish-category">
          Категория *
        </label>

        <select
          id="dish-category"
          name="category"
          className="restora-panel-input"
          value={form.category}
          onChange={changeField}
        >
          {['Предястия', 'Основни', 'Десерти', 'Напитки'].map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>

        {errors.category && (
          <span role="alert" className="restora-panel-error">
            {errors.category}
          </span>
        )}

        <label className="restora-panel-label" htmlFor="dish-station">
          Работна станция *
        </label>

        <select
          id="dish-station"
          name="station"
          className="restora-panel-input"
          value={form.station}
          onChange={changeField}
        >
          <option value="KITCHEN">Кухня</option>
          <option value="BAR">Бар</option>
        </select>

        {errors.station && (
          <span role="alert" className="restora-panel-error">
            {errors.station}
          </span>
        )}

        <div className="restora-panel-form-split">
          <div>
            <label className="restora-panel-label" htmlFor="dish-price">
              Цена (€) *
            </label>

            <input
              id="dish-price"
              name="price"
              type="number"
              min="0"
              step="0.01"
              className="restora-panel-input"
              value={form.price}
              onChange={changeField}
            />

            {errors.price && (
              <span role="alert" className="restora-panel-error">
                {errors.price}
              </span>
            )}
          </div>

          <div>
            <label className="restora-panel-label" htmlFor="dish-time">
              Време (мин.) *
            </label>

            <input
              id="dish-time"
              name="preparationMinutes"
              type="number"
              min="1"
              step="1"
              className="restora-panel-input"
              value={form.preparationMinutes}
              onChange={changeField}
            />

            {errors.preparationMinutes && (
              <span role="alert" className="restora-panel-error">
                {errors.preparationMinutes}
              </span>
            )}
          </div>
        </div>

        <label className="restora-panel-label" htmlFor="dish-photo">
          Снимка на артикула
        </label>

        <input
          id="dish-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="restora-panel-input"
          ref={fileInputRef}
          onChange={handlePhotoChange}
          disabled={uploading}
          aria-describedby="dish-photo-help"
        />

        <small id="dish-photo-help" className="restora-panel-muted">
          JPG, PNG или WebP до 5 MB.
        </small>

        {uploading && <p role="status">Обработвам снимката…</p>}

        {errors.imageUrl && (
          <span role="alert" className="restora-panel-error">
            {errors.imageUrl}
          </span>
        )}

        {form.imageUrl && (
          <div className="restora-admin-image-preview">
            <img
              src={form.imageUrl}
              alt="Преглед на избраната снимка"
            />

            <button
              type="button"
              className="restora-panel-secondary-btn"
              onClick={() =>
                setForm((previous) => ({
                  ...previous,
                  imageUrl: ''
                }))
              }
            >
              Премахни снимката
            </button>
          </div>
        )}

        <label className="restora-panel-check">
          <input
            type="checkbox"
            name="isAvailable"
            checked={form.isAvailable}
            onChange={changeField}
          />
          Налично за поръчване
        </label>

        <div className="restora-panel-actions">
          <button
            className="restora-panel-primary-btn"
            type="submit"
            disabled={uploading}
          >
            {editingId === null ? 'Добави артикул' : 'Запази редакцията'}
          </button>

          {editingId !== null && (
            <button
              type="button"
              className="restora-panel-secondary-btn"
              onClick={resetForm}
            >
              Откажи
            </button>
          )}
        </div>
      </form>

      {notice && (
        <p role="status" className="restora-panel-success">
          {notice}
        </p>
      )}
    </section>
  </div>
);
}