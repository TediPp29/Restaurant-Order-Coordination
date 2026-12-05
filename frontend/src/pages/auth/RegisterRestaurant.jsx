import { useState } from 'react';
import { Link } from 'react-router';
import { validateRestaurantRegistration } from '../../utils/validation.js';

const initialValues = {
  restaurantName: '',
  ownerName: '',
  username: '',
  password: '',
  confirmPassword: '',
};

export default function RegisterRestaurant() {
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
    const nextErrors = validateRestaurantRegistration(values);
    setErrors(nextErrors);
    setNotice('');

    if (Object.keys(nextErrors).length > 0) return;

    setValues((previous) => ({ ...previous, password: '', confirmPassword: '' }));
    setNotice('Данните са попълнени правилно. Това е демонстрация: ресторант НЕ е регистриран и данните НЕ са изпратени.');
  }

  function fieldError(name) {
    return errors[name] ? <span id={`${name}-error`} className="field-error" role="alert">{errors[name]}</span> : null;
  }

  return (
    <section className="auth-card">
      <span className="eyebrow">Нов ресторант</span>
      <h1>Регистрация на обект</h1>
      <p>Попълни данните за ресторанта и собственика.</p>

      <form onSubmit={handleSubmit} noValidate className="form">
        <label htmlFor="restaurantName">Име на ресторанта</label>
        <input id="restaurantName" name="restaurantName" type="text" autoComplete="organization"
          value={values.restaurantName} onChange={handleChange} aria-invalid={Boolean(errors.restaurantName)} aria-describedby={errors.restaurantName ? 'restaurantName-error' : undefined} />
        {fieldError('restaurantName')}

        <label htmlFor="ownerName">Име на собственика</label>
        <input id="ownerName" name="ownerName" type="text" autoComplete="name"
          value={values.ownerName} onChange={handleChange} aria-invalid={Boolean(errors.ownerName)} aria-describedby={errors.ownerName ? 'ownerName-error' : undefined} />
        {fieldError('ownerName')}

        <label htmlFor="username">Потребителско име</label>
        <input id="username" name="username" type="text" autoComplete="username"
          value={values.username} onChange={handleChange} aria-invalid={Boolean(errors.username)} aria-describedby={errors.username ? 'username-error' : 'username-help'} />
        <small id="username-help" className="field-help">От 3 до 24 символа на латиница, цифри, точка, _ или -.</small>
        {fieldError('username')}

        <label htmlFor="password">Парола</label>
        <input id="password" name="password" type="password" autoComplete="new-password"
          value={values.password} onChange={handleChange} aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-error' : 'password-help'} />
        <small id="password-help" className="field-help">Минимум 8 символа. Не използвай истинска парола в демото.</small>
        {fieldError('password')}

        <label htmlFor="confirmPassword">Повтори паролата</label>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password"
          value={values.confirmPassword} onChange={handleChange} aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined} />
        {fieldError('confirmPassword')}

        <button className="button" type="submit">Провери данните</button>
      </form>
      {notice && <p role="status" className="form-notice form-notice-success">{notice}</p>}
      <p className="auth-after">Вече имаш ресторант? <Link to="/login">Към вход</Link></p>
    </section>
  );
}
