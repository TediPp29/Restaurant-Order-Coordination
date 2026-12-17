// Общи правила за формите. Не съдържат заявки към сървър и не записват пароли.

export function validateLogin(values) {
  const errors = {};
  const code = values.restaurantCode?.trim() ?? '';
  const username = values.username?.trim() ?? '';
  const password = values.password ?? '';

  if (!code) errors.restaurantCode = 'Въведи кода на ресторанта.';
  if (!username) errors.username = 'Въведи потребителско име.';
  if (!password) errors.password = 'Въведи парола.';
  return errors;
}

export function validateRestaurantRegistration(values) {
  const errors = {};
  const restaurantName = values.restaurantName?.trim() ?? '';
  const ownerName = values.ownerName?.trim() ?? '';
  const username = values.username?.trim() ?? '';
  const password = values.password ?? '';
  const confirmPassword = values.confirmPassword ?? '';

  if (restaurantName.length < 2) {
    errors.restaurantName = 'Името на ресторанта трябва да е поне 2 символа.';
  }
  if (ownerName.length < 2) {
    errors.ownerName = 'Въведи име на собственика (поне 2 символа).';
  }
  if (!/^[A-Za-z0-9._-]{3,24}$/.test(username)) {
    errors.username = 'Използвай 3–24 латински букви, цифри, точка, _ или -.';
  }
  if (password.length < 8) {
    errors.password = 'Паролата трябва да е поне 8 символа.';
  }
  if (!confirmPassword) {
    errors.confirmPassword = 'Потвърди паролата.';
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Двете пароли не съвпадат.';
  }
  return errors;
}

// Чиста JavaScript функция: не зависи от React и може да бъде тествана самостоятелно.
export function validateDish(values) {
  const errors = {};
  const name = String(values.name ?? '').trim();
  const price = String(values.price ?? '').trim();
  const preparationMinutes = String(values.preparationMinutes ?? '').trim();

  if (!name) errors.name = 'Въведи име на артикул.';
  if (!['Предястия', 'Основни', 'Десерти', 'Напитки'].includes(values.category)) {
    errors.category = 'Избери валидна категория.';
  }
  if (!['BAR', 'KITCHEN'].includes(values.station)) {
    errors.station = 'Избери бар или кухня.';
  }
  if (price === '' || !Number.isFinite(Number(price)) || Number(price) < 0) {
    errors.price = 'Въведи валидна цена (0 или повече).';
  }
  if (
    preparationMinutes === '' ||
    !Number.isInteger(Number(preparationMinutes)) ||
    Number(preparationMinutes) <= 0
  ) {
    errors.preparationMinutes = 'Времето трябва да е положително цяло число.';
  }
  return errors;
}
