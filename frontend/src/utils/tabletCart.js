
export function addToCart(cart, dish) {
  if (!dish || !dish.isAvailable) return cart;

  const existing = cart.find((item) => item.dishId === dish.id);
  if (existing) {
    return cart.map((item) =>
      item.dishId === dish.id ? { ...item, quantity: item.quantity + 1 } : item,
    );
  }

  return [
    ...cart,
    {
      dishId: dish.id,
      name: dish.name,
      unitPrice: dish.price,
      quantity: 1,
    },
  ];
}

export function changeCartQuantity(cart, dishId, delta) {
  if (!Number.isInteger(delta) || delta === 0) return cart;

  return cart
    .map((item) =>
      item.dishId === dishId ? { ...item, quantity: item.quantity + delta } : item,
    )
    .filter((item) => item.quantity > 0);
}

export function removeFromCart(cart, dishId) {
  return cart.filter((item) => item.dishId !== dishId);
}

export function cartItemCount(cart) {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

export function cartTotal(cart) {
  const cents = cart.reduce(
    (total, item) => total + Math.round(item.unitPrice * 100) * item.quantity,
    0,
  );
  return cents / 100;
}

export function orderItemsFromCart(cart) {
  if (!cart.length) throw new Error('Поръчката е празна.');
  if (cart.some((item) => !Number.isInteger(item.dishId) || item.dishId < 1 ||
      !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 2147483647)) {
    throw new Error('Невалидни артикули или количества.');
  }
  return cart.map(({ dishId, quantity }) => ({ dishId, quantity }));
}

export function synchronizeCart(cart, dishes) {
  const active = new Map(dishes.filter((dish) => dish.isAvailable).map((dish) => [dish.id, dish]));
  return cart.map((item) => {
    const dish = active.get(item.dishId);
    return dish
      ? { ...item, name: dish.name, unitPrice: dish.price, unavailable: false }
      : { ...item, unavailable: true };
  });
}
