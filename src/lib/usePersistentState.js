import { useEffect, useState } from 'react';

// State that is kept in this browser's localStorage only.
// `normalize` turns whatever was saved into a value the app can safely use.
export function usePersistentState(key, initialValue, normalize = (saved) => saved) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? normalize(JSON.parse(saved)) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be full or blocked (private mode). The app still works.
    }
  }, [key, value]);

  return [value, setValue];
}
