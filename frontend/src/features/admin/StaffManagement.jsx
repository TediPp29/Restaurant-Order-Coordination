import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext.jsx';
import { PANEL_LABELS, reservedTabletUsername, tabletUsername, tabletTableNumber } from '../../auth/roles.js';
import { createManagedUser, getManagedUsers, deleteManagedUser } from '../../services/api.js';
import { useApiList } from '../../hooks/useApiList.js';
import { validateRegistration } from '../../utils/validation.js';

const STAFF_ROLES = ['Waiter', 'Chef', 'Manager'];

const initialValues = {
  username: '',
  password: '',
  confirmPassword: '',
  role: 'Waiter',
  tableNumber: '',
};

export default function StaffManagement({ tablet = false }) {
  const { profile } = useAuth();
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const usersApi = useApiList(getManagedUsers, profile.token);
  const [deletingId, setDeletingId] = useState(null);
  const [listError, setListError] = useState('');
  const [listNotice, setListNotice] = useState('');
  const busy = submitting || deletingId !== null;

  const users = usersApi.data.filter((user) =>
    tablet ? tabletTableNumber(user) !== null : STAFF_ROLES.includes(user.role)
  );
  if (tablet) users.sort((a, b) => tabletTableNumber(a) - tabletTableNumber(b));

  const fixedUsername = tablet ? tabletUsername(values.tableNumber) : null;

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const username = tablet ? fixedUsername : values.username;
    const role = tablet ? 'Customer' : values.role;
    const nextErrors = validateRegistration({ ...values, username });
    if (tablet) {
      delete nextErrors.username;
      if (!fixedUsername) nextErrors.tableNumber = 'Въведи положителен цял номер на маса.';
    } else {
      if (!STAFF_ROLES.includes(role)) nextErrors.role = 'Избери служебна роля.';
      if (reservedTabletUsername(username)) nextErrors.username = 'Имената table-… са за клиентски таблети.';
    }
    setErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setCreated(null);
    setListNotice('');
    setListError('');
    const { password } = values;

    try {
      const user = await createManagedUser({ username, password, role }, profile.token);
      setCreated(user);
      usersApi.refresh();
      setValues({ ...initialValues, role: tablet ? initialValues.role : role });
    } catch (cause) {
      setError(cause.message || 'Профилът не може да бъде създаден.');
      setValues((previous) => ({ ...previous, password: '', confirmPassword: '' }));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(user) {
    if (busy || usersApi.loading || usersApi.error || user.id === profile.userId) return;
    if (!window.confirm(`Да изтрием ли профила ${user.username}?`)) return;

    setDeletingId(user.id);
    setListError('');
    setListNotice('');
    try {
      await deleteManagedUser(user.id, profile.token);
      if (created?.id === user.id) setCreated(null);
      setListNotice(`Профилът ${user.username} е изтрит.`);
      usersApi.refresh();
    } catch (cause) {
      setListError(cause.message || 'Профилът не може да бъде изтрит.');
      if (cause.status === 404) usersApi.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  function fieldError(name) {
    return errors[name] ? (
      <span id={`staff-${name}-error`} role="alert" className="restora-panel-error">
        {errors[name]}
      </span>
    ) : null;
  }

  return (
    <>
    <section className="restora-panel-card">
      <h2>{tablet ? 'Нов клиентски таблет' : 'Нов служебен профил'}</h2>
      <form className="restora-panel-form" onSubmit={handleSubmit} noValidate aria-busy={submitting}>
        {tablet ? (
          <>
            <label className="restora-panel-label" htmlFor="staff-table-number">Номер на маса</label>
            <input id="staff-table-number" name="tableNumber" type="number" min="1" max="2147483647" step="1"
              className="restora-panel-input" disabled={busy} value={values.tableNumber}
              onChange={handleChange} aria-invalid={Boolean(errors.tableNumber)}
              aria-describedby={errors.tableNumber ? 'staff-tableNumber-error' : undefined} />
            {fieldError('tableNumber')}

            <label className="restora-panel-label" htmlFor="tablet-username">Потребителско име</label>
            <input id="tablet-username" className="restora-panel-input"
              value={fixedUsername ?? ''} readOnly placeholder="table-1" />
            <small className="restora-panel-muted">Роля: Клиентски таблет (Customer)</small>
          </>
        ) : (
          <>
            <label className="restora-panel-label" htmlFor="staff-username">Потребителско име</label>
            <input id="staff-username" name="username" className="restora-panel-input"
              autoComplete="off" disabled={busy} value={values.username}
              onChange={handleChange} aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? 'staff-username-error' : 'staff-username-help'} />
            <small id="staff-username-help" className="restora-panel-muted">3–24 латински букви, цифри, точка, _ или -.</small>
            {fieldError('username')}

            <label className="restora-panel-label" htmlFor="staff-role">Роля</label>
            <select id="staff-role" name="role" className="restora-panel-input"
              disabled={busy} value={values.role} onChange={handleChange}
              aria-invalid={Boolean(errors.role)}
              aria-describedby={errors.role ? 'staff-role-error' : undefined}>
              {STAFF_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role === 'Chef' ? 'Готвач' : PANEL_LABELS[role]}
                </option>
              ))}
            </select>
            {fieldError('role')}
          </>
        )}

        <label className="restora-panel-label" htmlFor="staff-password">Парола</label>
        <input id="staff-password" name="password" type="password" className="restora-panel-input"
          autoComplete="new-password" disabled={busy} value={values.password}
          onChange={handleChange} aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'staff-password-error' : 'staff-password-help'} />
        <small id="staff-password-help" className="restora-panel-muted">Минимум 8 символа.</small>
        {fieldError('password')}

        <label className="restora-panel-label" htmlFor="staff-password-confirm">Повтори паролата</label>
        <input id="staff-password-confirm" name="confirmPassword" type="password" className="restora-panel-input"
          autoComplete="new-password" disabled={busy} value={values.confirmPassword}
          onChange={handleChange} aria-invalid={Boolean(errors.confirmPassword)}
          aria-describedby={errors.confirmPassword ? 'staff-confirmPassword-error' : undefined} />
        {fieldError('confirmPassword')}

        <div className="restora-panel-actions">
          <button type="submit" className="restora-panel-primary-btn" disabled={busy}>
            {submitting ? 'Създаване…' : tablet ? 'Създай таблет' : 'Създай профил'}
          </button>
        </div>
      </form>
      {error && <p className="restora-panel-error" role="alert">{error}</p>}
      {created && (
        <p className="restora-panel-success" role="status">
          Създаден профил: <strong>{created.username}</strong> · {tablet ? `Маса №${tabletTableNumber(created)}` : PANEL_LABELS[created.role]}.
          {tablet ? 'Влез на таблета със зададената парола.' : 'Служителят може да влезе със зададената парола.'}
        </p>
      )}
    </section>

    <section className="restora-panel-card restora-panel-card-spaced"
      aria-busy={usersApi.loading || deletingId !== null}>
      <div className="restora-admin-section-heading">
        <h2>{tablet ? 'Регистрирани клиентски таблети' : 'Регистриран персонал'}</h2>
        <button type="button" className="restora-panel-secondary-btn"
          disabled={busy || usersApi.loading} onClick={usersApi.refresh}>Обнови</button>
      </div>
      {usersApi.loading && <p role="status">Зареждане…</p>}
      {usersApi.error && <p className="restora-panel-error" role="alert">{usersApi.error}</p>}
      {!usersApi.loading && !usersApi.error && users.length === 0 && (
        <p className="restora-panel-muted">{tablet ? 'Няма регистрирани таблети.' : 'Няма регистрирани служители.'}</p>
      )}
      {!usersApi.error && users.length > 0 && (
        <ul className="restora-admin-user-list">
          {users.map((user) => (
            <li className="restora-admin-user-row" key={user.id}>
              <div>
                <strong>{user.username}</strong>
                <span className="restora-panel-muted">
                  {tablet ? `Маса №${tabletTableNumber(user)}` : user.role === 'Chef' ? 'Готвач' : PANEL_LABELS[user.role]}
                </span>
              </div>
              {user.id === profile.userId ? (
                <span className="restora-panel-muted">Текущ профил</span>
              ) : (
                <button type="button" className="restora-panel-secondary-btn restora-admin-user-delete"
                  disabled={busy || usersApi.loading}
                  aria-label={`Изтрий профил ${user.username}`}
                  onClick={() => handleDelete(user)}>
                  {deletingId === user.id ? 'Изтриване…' : 'Изтрий'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {listError && <p className="restora-panel-error" role="alert">{listError}</p>}
      {listNotice && <p className="restora-panel-success" role="status">{listNotice}</p>}
    </section>
    </>
  );
}
