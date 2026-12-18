import { getKitchenState } from '../services/api.js';
import { isKitchenState } from '../utils/kitchenOrders.js';
import { useApiResource } from './useApiList.js';

export function useKitchenState(token) {
  return useApiResource(getKitchenState, token, 10000, null, isKitchenState);
}
