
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

export function validatePriceAndTime(values) {
  const errors = {};
  const price = String(values.price ?? '').trim();
  const time = String(values.preparationTimeMinutes ?? '').trim();

  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(price) || !Number.isFinite(Number(price)) || Number(price) > 99999999.99) {
    errors.price = 'Въведи цена от 0 до 99 999 999.99 с най-много 2 знака след десетичната точка.';
  }
  if (!/^\d+$/.test(time) || Number(time) < 1 || Number(time) > 2147483647) {
    errors.preparationTimeMinutes = 'Въведи положително цяло число минути.';
  }
  return errors;
}

export function validateDish(values) {
  const errors = validatePriceAndTime(values);
  const name = String(values.name ?? '').trim();
  const description = String(values.description ?? '').trim();
  const imageUrl = String(values.imageUrl ?? '').trim();

  if (!name || name.length > 200) errors.name = 'Въведи име до 200 символа.';
  if (description.length > 2000) errors.description = 'Описанието може да бъде до 2000 символа.';
  if (imageUrl) {
    try {
      const url = new URL(imageUrl);
      if (imageUrl.length > 500 || !['http:', 'https:'].includes(url.protocol)) {
        throw new Error('Invalid image URL');
      }
    } catch {
      errors.imageUrl = 'Въведи валиден http:// или https:// адрес до 500 символа.';
    }
  }
  return errors;
}

export function validateCredentials(values) {
  const errors = {};
  if (!values.username?.trim()) errors.username = 'Въведи потребителско име.';
  if (!values.password) errors.password = 'Въведи парола.';
  return errors;
}

export function validateRegistration(values) {
  const errors = {};
  if (!/^[A-Za-z0-9._-]{3,24}$/.test(values.username?.trim() ?? '')) {
    errors.username = 'Използвай 3–24 латински букви, цифри, точка, _ или -.';
  }
  if ((values.password ?? '').length < 8) {
    errors.password = 'Паролата трябва да е поне 8 символа.';
  }
  if (!values.confirmPassword) {
    errors.confirmPassword = 'Потвърди паролата.';
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = 'Двете пароли не съвпадат.';
  }
  return errors;
}
