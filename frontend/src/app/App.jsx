
import { Navigate, Route, Routes } from 'react-router';
import AppLayout from '../layouts/AppLayout.jsx';
import AuthLayout from '../layouts/AuthLayout.jsx';
import HomePage from '../pages/HomePage.jsx';
import Login from '../pages/auth/Login.jsx';
import RegisterRestaurant from '../pages/auth/RegisterRestaurant.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="login" element={<Login />} />
        <Route
          path="register"
          element={<RegisterRestaurant />}
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
