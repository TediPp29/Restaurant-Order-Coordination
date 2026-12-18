import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext.jsx';
import { PANEL_LABELS, reservedTabletUsername, tabletUsername, tabletTableNumber } from '../../auth/roles.js';
import { createManagedUser } from '../../services/api.js';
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

  const fixedUsername = tablet ? tabletUsername(values.tableNumber) : null;

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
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
    const { password } = values;

    try {
      const user = await createManagedUser({ username, password, role }, profile.token);
      setCreated(user);
      setValues({ ...initialValues, role: tablet ? initialValues.role : role });
    } catch (cause) {
      setError(cause.message || 'Профилът не може да бъде създаден.');
      setValues((previous) => ({ ...previous, password: '', confirmPassword: '' }));
    } finally {
      setSubmitting(false);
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
    <section className="restora-panel-card">
      <h2>{tablet ? 'Нов клиентски таблет' : 'Нов служебен профил'}</h2>
      <form className="restora-panel-form" onSubmit={handleSubmit} noValidate aria-busy={submitting}>
        {tablet ? (
          <>
            <label className="restora-panel-label" htmlFor="staff-table-number">Номер на маса</label>
            <input id="staff-table-number" name="tableNumber" type="number" min="1" max="2147483647" step="1"
              className="restora-panel-input" disabled={submitting} value={values.tableNumber}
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
              autoComplete="off" disabled={submitting} value={values.username}
              onChange={handleChange} aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? 'staff-username-error' : 'staff-username-help'} />
            <small id="staff-username-help" className="restora-panel-muted">3–24 латински букви, цифри, точка, _ или -.</small>
            {fieldError('username')}

            <label className="restora-panel-label" htmlFor="staff-role">Роля</label>
            <select id="staff-role" name="role" className="restora-panel-input"
              disabled={submitting} value={values.role} onChange={handleChange}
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
          autoComplete="new-password" disabled={submitting} value={values.password}
          onChange={handleChange} aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'staff-password-error' : 'staff-password-help'} />
        <small id="staff-password-help" className="restora-panel-muted">Минимум 8 символа.</small>
        {fieldError('password')}

        <label className="restora-panel-label" htmlFor="staff-password-confirm">Повтори паролата</label>
        <input id="staff-password-confirm" name="confirmPassword" type="password" className="restora-panel-input"
          autoComplete="new-password" disabled={submitting} value={values.confirmPassword}
          onChange={handleChange} aria-invalid={Boolean(errors.confirmPassword)}
          aria-describedby={errors.confirmPassword ? 'staff-confirmPassword-error' : undefined} />
        {fieldError('confirmPassword')}

        <div className="restora-panel-actions">
          <button type="submit" className="restora-panel-primary-btn" disabled={submitting}>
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
  );
}
