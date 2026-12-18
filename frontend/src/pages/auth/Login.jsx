import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useAuth } from '../../auth/AuthContext.jsx';
import { PANEL_PATHS } from '../../auth/roles.js';
import { validateCredentials } from '../../utils/validation.js';

const initialValues = { username: '', password: '' };

export default function Login() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { profile, login } = useAuth();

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
    const nextErrors = validateCredentials(values);
    setErrors(nextErrors);
    setNotice('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login(values);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setValues((previous) => ({ ...previous, password: '' }));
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
      <h1>Вход в Restora</h1>
      <form onSubmit={handleSubmit} noValidate className="form" aria-busy={submitting}>
        <label htmlFor="loginUsername">Потребителско име</label>
        <input id="loginUsername" name="username" autoComplete="username"
          value={values.username} onChange={handleChange} disabled={submitting}
          aria-invalid={Boolean(errors.username)}
          aria-describedby={errors.username ? 'username-error' : undefined} />
        {fieldError('username')}

        <label htmlFor="loginPassword">Парола</label>
        <input id="loginPassword" name="password" type="password" autoComplete="current-password"
          value={values.password} onChange={handleChange} disabled={submitting}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'password-error' : undefined} />
        {fieldError('password')}

        <button className="button" type="submit" disabled={submitting}>
          {submitting ? 'Влизане…' : 'Вход'}
        </button>
      </form>
      {notice && <p role="alert" className="form-notice">{notice}</p>}
      <p className="auth-after">Нямаш профил? <Link to="/register">Регистрация</Link></p>
    </section>
  );
}
