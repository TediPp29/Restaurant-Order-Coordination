import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLogin, validateRestaurantRegistration } from '../src/utils/validation.js';

test('вход: празните полета показват грешки', () => {
  const errors = validateLogin({ restaurantCode: '', username: ' ', password: '' });
  assert.deepEqual(Object.keys(errors).sort(), ['password', 'restaurantCode', 'username']);
});

test('вход: попълнени полета нямат грешки във формата', () => {
  assert.deepEqual(validateLogin({ restaurantCode: 'REST-001', username: 'maria', password: 'example-password' }), {});
});

test('регистрация: невалидни имена и кратка парола', () => {
  const errors = validateRestaurantRegistration({ restaurantName: ' ', ownerName: '', username: 'a!', password: '1234', confirmPassword: '5678' });
  assert.equal(Object.keys(errors).length, 5);
});

test('регистрация: паролите трябва да съвпадат', () => {
  const errors = validateRestaurantRegistration({ restaurantName: 'Бистро', ownerName: 'Мария', username: 'maria', password: 'strong123', confirmPassword: 'strong456' });
  assert.ok(errors.confirmPassword);
});

test('регистрация: валидни полета преминават клиентската проверка', () => {
  const errors = validateRestaurantRegistration({ restaurantName: 'Бистро 21', ownerName: 'Мария Иванова', username: 'maria_21', password: 'strong123', confirmPassword: 'strong123' });
  assert.deepEqual(errors, {});
});
