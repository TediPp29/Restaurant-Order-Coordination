export const DEMO_LOAD_KEY = 'restora-demo-kitchen-load-v1';
export const DEMO_LOAD_CHANGED = 'restora:demo-load-changed';

export function readKitchenLoad(storage) {
  const value = Number(storage?.getItem(DEMO_LOAD_KEY));
  return [1, 2, 3].includes(value) ? value : 1;
}

export function writeKitchenLoad(storage, level) {
  if (![1, 2, 3].includes(level)) throw new Error('Невалидно ниво на натоварване.');
  storage.setItem(DEMO_LOAD_KEY, String(level));
}

export function setDemoKitchenLoad(level) {
  writeKitchenLoad(window.localStorage, level);
  window.dispatchEvent(new Event(DEMO_LOAD_CHANGED));
}
