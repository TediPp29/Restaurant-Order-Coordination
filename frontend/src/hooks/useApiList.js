import { useCallback, useEffect, useState } from 'react';

// Зарежда данни от API, отменя старите заявки и по желание ги обновява периодично.
export function useApiResource(load, token, intervalMs, initialData, validateData) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => {
    setLoading(true);
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;

    async function read() {
      if (inFlight) return;
      inFlight = true;
      setLoading(true);
      try {
        const result = await load(token, controller.signal);
        if (!validateData(result)) throw new Error('Сървърът върна неочаквани данни.');
        if (!controller.signal.aborted) {
          setData(result);
          setError('');
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause.message || 'Данните не могат да бъдат заредени.');
      } finally {
        inFlight = false;
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    read();
    const timer = intervalMs > 0 ? setInterval(read, intervalMs) : null;
    return () => {
      controller.abort();
      if (timer !== null) clearInterval(timer);
    };
  }, [load, token, intervalMs, revision, validateData]);

  return { data, loading, error, refresh };
}

export function useApiList(load, token, intervalMs = 0) {
  return useApiResource(load, token, intervalMs, [], Array.isArray);
}
