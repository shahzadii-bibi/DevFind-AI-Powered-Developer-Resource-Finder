import { useEffect, useState } from 'react';
import { requestCatalog } from '../api/catalog.js';

export function useCatalogRequest(path) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    requestCatalog(path, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ path, version, data });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ path, version, error: error.message });
        }
      });

    return () => controller.abort();
  }, [path, version]);

  const current = result?.path === path && result.version === version ? result : null;

  return {
    data: current?.data,
    error: current?.error,
    isLoading: current === null,
    retry: () => setVersion((previous) => previous + 1),
  };
}
