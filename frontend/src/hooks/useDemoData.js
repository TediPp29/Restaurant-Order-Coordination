import { useCallback, useEffect, useState } from 'react';
import { DEMO_LOAD_CHANGED, DEMO_LOAD_KEY, readKitchenLoad } from '../services/demoKitchenLoad.js';
import { DEMO_MENU_CHANGED, DEMO_MENU_KEY, readDemoMenu, writeDemoMenu } from '../services/demoMenuStore.js';
import { DEMO_ORDERS_KEY } from '../utils/tabletCart.js';
import { DEMO_ORDERS_CHANGED, readDemoOrders } from '../services/demoOrderStore.js';
import { TABLE_CONFIG_KEY } from '../utils/tableBilling.js';
import { TABLE_CONFIG_CHANGED, readTableConfig } from '../services/demoTableStore.js';

export function useDemoKitchenLoad() {
  const [level, setLevel] = useState(() => readKitchenLoad(window.localStorage));

  useEffect(() => {
    const refresh = () => setLevel(readKitchenLoad(window.localStorage));
    const onStorage = (event) => {
      if (event.key === DEMO_LOAD_KEY || event.key === null) refresh();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(DEMO_LOAD_CHANGED, refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(DEMO_LOAD_CHANGED, refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return level;
}

export function useDemoMenu() {
  const [dishes, setDishes] = useState(readDemoMenu);

  useEffect(() => {
    const refresh = () => setDishes(readDemoMenu());
    const onStorage = (event) => {
      if (event.key === DEMO_MENU_KEY || event.key === null) refresh();
    };
    window.addEventListener(DEMO_MENU_CHANGED, refresh);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', refresh);
    refresh();
    return () => {
      window.removeEventListener(DEMO_MENU_CHANGED, refresh);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const updateDishes = useCallback((next) => {
    const latest = readDemoMenu();
    writeDemoMenu(typeof next === 'function' ? next(latest) : next);
  }, []);

  return [dishes, updateDishes];
}

export function useDemoOrders() {
  const [orders, setOrders] = useState(readDemoOrders);

  useEffect(() => {
    const refresh = () => setOrders(readDemoOrders());
    const onStorage = (event) => {
      if (event.key === DEMO_ORDERS_KEY || event.key === null) refresh();
    };

    window.addEventListener('storage', onStorage);
    window.addEventListener(DEMO_ORDERS_CHANGED, refresh);
    window.addEventListener('focus', refresh);
    refresh();

    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(DEMO_ORDERS_CHANGED, refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return orders;
}

export function useDemoTables() {
  const [config, setConfig] = useState(readTableConfig);
  useEffect(() => {
    const update = () => setConfig(readTableConfig());
    const onStorage = (event) => {
      if (event.key === TABLE_CONFIG_KEY || event.key === null) update();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', update);
    window.addEventListener(TABLE_CONFIG_CHANGED, update);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', update);
      window.removeEventListener(TABLE_CONFIG_CHANGED, update);
    };
  }, []);
  return config;
}
