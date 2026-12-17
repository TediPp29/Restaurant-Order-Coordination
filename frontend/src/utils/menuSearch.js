// Търсене без значение от главни/малки букви, с частично съвпадение.
export function searchMenu(dishes, { category = null, query = '' } = {}) {
  const needle = String(query).trim().toLocaleLowerCase('bg-BG');
  return dishes.filter((dish) => {
    // При въведен текст търсим в ЦЯЛОТО меню; иначе използваме избраната категория.
    if (!needle && category && dish.category !== category) return false;
    return String(dish.name).toLocaleLowerCase('bg-BG').includes(needle);
  });
}
