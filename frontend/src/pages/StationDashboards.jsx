import { useRef, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import { useApiList } from '../hooks/useApiList.js';
import { useOrderUpdates } from '../hooks/useOrderUpdates.js';
import LiveConnectionStatus from '../components/shared/LiveConnectionStatus.jsx';
import { useKitchenState } from '../hooks/useKitchenState.js';
import { listOrders, changeOrderStatus, setKitchenLoad } from '../services/api.js';
import { isKitchenLoadLevel, nextChefStatus } from '../utils/kitchenOrders.js';
import StationOrderBoard from '../components/panels/StationOrderBoard.jsx';
import KitchenLoadControls from '../components/panels/KitchenLoadControls.jsx';
import '../styles/workflow.css';

export function KitchenDashboard() {
  const { profile } = useAuth();
  const ordersApi = useApiList(listOrders, profile.token, 10000);
  const stateApi = useKitchenState(profile.token);
  const mutationLock = useRef(false);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [savingLoad, setSavingLoad] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const busy = busyOrderId !== null || savingLoad;

  function refresh() {
    ordersApi.refresh();
    stateApi.refresh();
  }

  const liveStatus = useOrderUpdates({ token: profile.token, role: profile.role, onRefresh: refresh });

  async function advance(order) {
    const nextStatus = nextChefStatus(order.status);
    if (!nextStatus || mutationLock.current || ordersApi.loading || ordersApi.error) return;
    if (nextStatus === 'Completed' &&
        !window.confirm(`Всички артикули в поръчка №${order.id} са готови. Да я завършим ли?`)) return;

    mutationLock.current = true;
    setBusyOrderId(order.id);
    setError('');
    setNotice('');
    try {
      const saved = await changeOrderStatus(order.id, nextStatus, profile.token);
      setNotice(`Поръчка №${saved.id} е ${saved.status === 'Completed' ? 'завършена' : 'в подготовка'}.`);
    } catch (cause) {
      setError(cause.message || 'Статусът не може да бъде променен.');
    } finally {
      refresh();
      setBusyOrderId(null);
      mutationLock.current = false;
    }
  }

  async function changeLoad(level) {
    if (!isKitchenLoadLevel(level) || mutationLock.current || stateApi.loading || stateApi.error ||
        !stateApi.data || stateApi.data.loadLevel === level) return;

    mutationLock.current = true;
    setSavingLoad(true);
    setNotice('');
    setError('');
    try {
      await setKitchenLoad(level, profile.token);
      setNotice('Натоварването е обновено. Прогнозите се преизчисляват от сървъра.');
    } catch (cause) {
      setError(cause.message || 'Натоварването не може да бъде променено.');
    } finally {
      refresh();
      setSavingLoad(false);
      mutationLock.current = false;
    }
  }

  return (
    <div>
      <header className="restora-panel-page-header restora-kitchen-heading">
        <div><h1>Кухненска опашка</h1><LiveConnectionStatus status={liveStatus} /></div>
        <button type="button" className="restora-workflow-btn"
          disabled={busy || ordersApi.loading || stateApi.loading} onClick={refresh}>
          {ordersApi.loading || stateApi.loading ? 'Обновяване…' : 'Обнови'}
        </button>
      </header>

      {notice && <p className="restora-workflow-notice" role="status">{notice}</p>}
      {error && <p className="restora-workflow-error" role="alert">{error}</p>}
      <KitchenLoadControls state={stateApi.data} loading={stateApi.loading}
        error={stateApi.error} busy={busy} onChange={changeLoad} />

      {ordersApi.error ? (
        <p className="restora-workflow-error" role="alert">{ordersApi.error}</p>
      ) : (
        <StationOrderBoard orders={ordersApi.data} disabled={busy || ordersApi.loading}
          busyOrderId={busyOrderId} loading={ordersApi.loading} onAdvance={advance} />
      )}
    </div>
  );
}
