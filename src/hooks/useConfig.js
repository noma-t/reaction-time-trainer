import { useState, useEffect } from 'react';

export function useConfig() {
  const [config, setConfig] = useState(null);

  useEffect(() => {
    fetch(import.meta.env.BASE_URL + 'config.json')
      .then(r => r.json())
      .then(setConfig);
  }, []);

  return config;
}
