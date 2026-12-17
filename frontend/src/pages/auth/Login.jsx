import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useDemoAuth } from '../../auth/DemoAuthContext.jsx';
import { DEMO_ACCOUNTS, DEMO_RESTAURANT_CODE, PANEL_PATHS, canOpenLogin } from '../../demo/demoAccounts.js';
import { validateLogin } from '../../utils/validation.js';
import '../../styles/demoAuth.css';

const initialValues = {
  restaurantCode: DEMO_RESTAURANT_CODE,
  username: '',
  password: '',
};

export default function Login() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const { profile, login } = useDemoAuth();
  const navigate = useNavigate();

  if (!canOpenLogin(profile)) {
    return <Navigate to={PANEL_PATHS.admin} replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setNotice('');
  }

  function selectDemoAccount(username) {
    setValues({ restaurantCode: DEMO_RESTAURANT_CODE, username, password: '' });
    setErrors({});
    setNotice('Въведи демонстрационната парола 1234 и натисни „Вход“.' );
  }

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);
    setNotice('');

    if (Object.keys(nextErrors).length > 0) return;

    const loggedInProfile = login(values);
    setValues((previous) => ({ ...previous, password: '' }));

    if (!loggedInProfile) {
      setNotice('Невалидни демонстрационни данни. Провери кода, потребителското име и паролата.');
      return;
    }

    navigate(PANEL_PATHS[loggedInProfile.role], { replace: true });
  }

  function fieldError(name) {
    return errors[name]
      ? <span id={`${name}-error`} className="field-error" role="alert">{errors[name]}</span>
      : null;
  }

  return (
    <section className="auth-card">
      <span className="eyebrow">Служебен достъп · демонстрация</span>
      <h1>Вход в ресторант</h1>
      <p>
        Избери примерен профил или въведи потребителско име и парола.
        Това е локален демо вход — не е истинска автентикация.
      </p>

      <form onSubmit={handleSubmit} noValidate className="form">
        <label htmlFor="restaurantCode">Код на ресторанта</label>
        <input id="restaurantCode" name="restaurantCode" value={values.restaurantCode}
          autoComplete="off" onChange={handleChange} aria-invalid={Boolean(errors.restaurantCode)}
          aria-describedby={errors.restaurantCode ? 'restaurantCode-error' : undefined} />
        {fieldError('restaurantCode')}

        <label htmlFor="loginUsername">Потребителско име</label>
        <input id="loginUsername" name="username" autoComplete="off" value={values.username}
          onChange={handleChange} aria-invalid={Boolean(errors.username)}
          aria-describedby={errors.username ? 'username-error' : undefined} />
        {fieldError('username')}

        <label htmlFor="loginPassword">Парола</label>
        <input id="loginPassword" name="password" type="password" autoComplete="off"
          value={values.password} onChange={handleChange}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'password-error' : undefined} />
        {fieldError('password')}

        <button className="button" type="submit">Вход в демо панела</button>
      </form>

      {notice && <p role="status" className="form-notice">{notice}</p>}

      <div className="restora-demo-accounts">
        <h2>Тестови профили</h2>
        <p>Код за всички: <strong>{DEMO_RESTAURANT_CODE}</strong> · Парола: <strong>1234</strong></p>
        <div className="restora-demo-account-list">
          {DEMO_ACCOUNTS.map((account) => (
            <button key={account.username} type="button" className="restora-demo-account-btn"
              onClick={() => selectDemoAccount(account.username)}>
              <span>{account.label}</span>
              <strong>{account.username}</strong>
            </button>
          ))}
        </div>
       
      </div>

      <p className="auth-after">Нямаш регистриран обект? <Link to="/register">Регистрация</Link></p>
    </section>
  );
}
