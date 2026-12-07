import { useEffect, useState } from 'react';

export function go(hash: string) {
  window.location.hash = hash.replace(/^#?/, '#');
  window.scrollTo(0, 0);
}

export function useRoute(): { path: string; params: URLSearchParams } {
  const read = () => {
    const h = window.location.hash.replace(/^#/, '') || '/';
    const [path, q = ''] = h.split('?');
    return { path, params: new URLSearchParams(q) };
  };
  const [r, setR] = useState(read);
  useEffect(() => {
    const on = () => setR(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}
