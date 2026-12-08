import { useEffect, useState } from 'react';

const KEY = 'marlow-saved';

export function readSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function useSaved() {
  const [saved, setSaved] = useState(readSaved);

  useEffect(() => {
    const sync = () => setSaved(readSaved());
    window.addEventListener('storage', sync);
    window.addEventListener('saved-cars', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('saved-cars', sync);
    };
  }, []);

  function toggle(id) {
    const key = String(id);
    const next = saved.includes(key) ? saved.filter((item) => item !== key) : [...saved, key];
    localStorage.setItem(KEY, JSON.stringify(next));
    setSaved(next);
    window.dispatchEvent(new Event('saved-cars'));
  }

  return { saved, toggle, has: (id) => saved.includes(String(id)) };
}
