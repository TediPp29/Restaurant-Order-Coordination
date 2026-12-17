import { useState } from 'react';
import { useDemoOrders, useDemoKitchenLoad } from '../../hooks/useDemoData.js';
import { setDemoKitchenLoad } from '../../services/demoKitchenLoad.js';
import { countQueuedOrders } from '../../utils/orderPrediction.js';

export default function KitchenLoadControls() {
  const orders = useDemoOrders();
  const loadLevel = useDemoKitchenLoad();
  const [error, setError] = useState('');
  const q = countQueuedOrders(orders);

  function handleChange(event) {
    setError('');
    try {
      setDemoKitchenLoad(Number(event.target.value));
    } catch {
      setError('Неуспешна промяна на натоварването.');
    }
  }

  return (
    <section className="restora-kitchen-load" aria-label="Демонстрационно натоварване">
      <div>
        <h2>⏱️ Натоварване на кухнята</h2>
        <p>Настройка за прогнозата. Броят чакащи поръчки се пресмята автоматично.</p>
        <small>В опашката: <strong>{q}</strong> приети или приготвящи се поръчки.</small>
      </div>
      <label htmlFor="kitchen-load-level">
        Ниво на натоварване
        <select id="kitchen-load-level" value={loadLevel} onChange={handleChange}>
          <option value={1}>Ниво 1 – нормално (×1,00)</option>
          <option value={2}>Ниво 2 – натоварено (×1,20)</option>
          <option value={3}>Ниво 3 – много натоварено (×1,50)</option>
        </select>
      </label>
      {error && <p className="restora-workflow-error" role="alert">{error}</p>}
    </section>
  );
}
