import { useCallback, useEffect, useState } from 'react';

export function useAsync(asyncFunction, dependencies = [], options = {}) {
  const { immediate = true } = options;
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState('');

  const execute = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await asyncFunction();
      setData(result);
      return result;
    } catch (requestError) {
      setError(requestError.message);
      throw requestError;
    } finally {
      setLoading(false);
    }
  }, dependencies);

  useEffect(() => {
    if (immediate) {
      execute().catch(() => undefined);
    }
  }, [execute, immediate]);

  return { data, setData, loading, error, refetch: execute };
}
