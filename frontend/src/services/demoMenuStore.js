import { mockDishes } from '../data/mockRestaurant.js';

export const DEMO_MENU_KEY = 'restora-demo-menu-v1';
export const DEMO_MENU_CHANGED = 'restora:demo-menu-changed';

export function readDemoMenu(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage) return mockDishes;
  try {
    const raw = storage.getItem(DEMO_MENU_KEY);
    if (!raw) return mockDishes;
    const dishes = JSON.parse(raw);
    if (!Array.isArray(dishes) || dishes.some((dish) =>
      typeof dish?.id !== 'number' || typeof dish?.name !== 'string')) return mockDishes;
    return dishes;
  } catch {
    return mockDishes;
  }
}

export function writeDemoMenu(dishes, storage = window.localStorage) {
  if (!Array.isArray(dishes)) throw new Error('Невалидно меню.');
  storage.setItem(DEMO_MENU_KEY, JSON.stringify(dishes));
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DEMO_MENU_CHANGED));
}
