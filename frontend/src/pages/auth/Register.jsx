import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useAuth } from '../../auth/AuthContext.jsx';
import { PANEL_PATHS, reservedTabletUsername } from '../../auth/roles.js';
import { validateRegistration } from '../../utils/validation.js';

const initialValues = { username: '', password: '', confirmPassword: '' };

export default function Register() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { profile, register } = useAuth();

  if (profile) return <Navigate to={PANEL_PATHS[profile.role]} replace />;

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setNotice('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validateRegistration(values);
    if (reservedTabletUsername(values.username)) {
      nextErrors.username = 'Имената с префикс table- са предназначени за таблети, създавани от администратора.';
    }
    setErrors(nextErrors);
    setNotice('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register(values);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setValues((previous) => ({ ...previous, password: '', confirmPassword: '' }));
      setSubmitting(false);
    }
  }

  function fieldError(name) {
    return errors[name] ? (
      <span id={`${name}-error`} className="field-error" role="alert">{errors[name]}</span>
    ) : null;
  }

  return (
    <section className="auth-card">
      <h1>Регистрация на клиент</h1>
      <form onSubmit={handleSubmit} noValidate className="form" aria-busy={submitting}>
        <label htmlFor="username">Потребителско име</label>
        <input id="username" name="username" autoComplete="username"
          value={values.username} onChange={handleChange} disabled={submitting}
          aria-invalid={Boolean(errors.username)}
          aria-describedby={errors.username ? 'username-error' : 'username-help'} />
        <small id="username-help" className="field-help">3–24 латински букви, цифри, точка, _ или -.</small>
        {fieldError('username')}

        <label htmlFor="password">Парола</label>
        <input id="password" name="password" type="password" autoComplete="new-password"
          value={values.password} onChange={handleChange} disabled={submitting}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'password-error' : 'password-help'} />
        <small id="password-help" className="field-help">Минимум 8 символа.</small>
        {fieldError('password')}

        <label htmlFor="confirmPassword">Повтори паролата</label>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password"
          value={values.confirmPassword} onChange={handleChange} disabled={submitting}
          aria-invalid={Boolean(errors.confirmPassword)}
          aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined} />
        {fieldError('confirmPassword')}

        <button className="button" type="submit" disabled={submitting}>
          {submitting ? 'Регистриране…' : 'Регистрация'}
        </button>
      </form>
      {notice && <p role="alert" className="form-notice">{notice}</p>}
      <p className="auth-after">Вече имаш профил? <Link to="/login">Вход</Link></p>
    </section>
  );
}
