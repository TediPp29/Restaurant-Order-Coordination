import { useState } from 'react';
import { Link } from 'react-router';
import { validateLogin } from '../../utils/validation.js';

const initialValues = { restaurantCode: '', username: '', password: '' };

export default function Login() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setNotice('');
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);
    setNotice('');

    if (Object.keys(nextErrors).length > 0) return;

    setValues((previous) => ({ ...previous, password: '' }));
    setNotice('Полетата са попълнени. Вход НЕ е извършен: предстои свързване с API и проверка на ролята.');
  }

  function fieldError(name) {
    return errors[name] ? <span id={`${name}-error`} className="field-error" role="alert">{errors[name]}</span> : null;
  }

  return (
    <section className="auth-card">
      <span className="eyebrow">Служебен достъп</span>
      <h1>Вход в ресторант</h1>
      <p>Влез с код на обекта, потребителско име и парола. </p>

      <form onSubmit={handleSubmit} noValidate className="form">
        <label htmlFor="restaurantCode">Код на ресторанта</label>
        <input id="restaurantCode" name="restaurantCode" placeholder="например REST-001"
          autoComplete="organization" value={values.restaurantCode} onChange={handleChange}
          aria-invalid={Boolean(errors.restaurantCode)} aria-describedby={errors.restaurantCode ? 'restaurantCode-error' : undefined} />
        {fieldError('restaurantCode')}

        <label htmlFor="loginUsername">Потребителско име</label>
        <input id="loginUsername" name="username" autoComplete="username" value={values.username}
          onChange={handleChange} aria-invalid={Boolean(errors.username)} aria-describedby={errors.username ? 'username-error' : undefined} />
        {fieldError('username')}

        <label htmlFor="loginPassword">Парола</label>
        <input id="loginPassword" name="password" type="password" autoComplete="current-password"
          value={values.password} onChange={handleChange} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-error' : undefined} />
        {fieldError('password')}
        <button className="button" type="submit">Провери полетата</button>
      </form>
      {notice && <p role="status" className="form-notice">{notice}</p>}
      <p className="auth-after">Нямаш регистриран обект? <Link to="/register">Регистрация</Link></p>
    </section>
  );
}
