
import { Link } from 'react-router';

export default function HomePage() {
  return (
    <section>
      <div className="hero">
        <span className="eyebrow">
          Система за управление на ресторанти
        </span>

        <h1>Добре дошли в Restora</h1>

        <p>
          Единна платформа за управление на
          ресторантски поръчки, персонал и
          ежедневни операции.
        </p>

        <div className="hero-actions">
          <Link className="button" to="/login">
            Вход
          </Link>

          <Link
            className="button button-secondary"
            to="/register"
          >
            Регистрация на ресторант
          </Link>
        </div>
      </div>
    </section>
  );
}
