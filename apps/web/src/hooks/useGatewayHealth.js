import { useState, useEffect } from 'react';
import { fetchGatewayHealth } from '../services/api.js';

export function useGatewayHealth(pollIntervalMs = 10000) {
  const [health, setHealth] = useState({ status: 'checking', service: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function check() {
      const data = await fetchGatewayHealth();
      if (isMounted) {
        setHealth(data);
        setLoading(false);
      }
    }

    check();
    const interval = setInterval(check, pollIntervalMs);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [pollIntervalMs]);

  return { health, loading };
}

