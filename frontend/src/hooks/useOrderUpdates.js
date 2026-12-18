import { useEffect, useRef, useState } from 'react';
import { normalizeOrderIds, watchOrders } from '../services/orderUpdates.js';

export function useOrderUpdates({ token, role, orderIds = [], onRefresh }) {
  const [status, setStatus] = useState('idle');
  const callbackRef = useRef(onRefresh);
  const groupKey = role === 'Customer' ? normalizeOrderIds(orderIds).join(',') : '';

  useEffect(() => {
    callbackRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    const ids = groupKey ? groupKey.split(',').map(Number) : [];
    try {
      return watchOrders({
        token, role, orderIds: ids,
        onRefresh: () => callbackRef.current(),
        onStatus: setStatus,
      });
    } catch {
      setStatus('fallback');
    }
  }, [token, role, groupKey]);

  return status;
}
