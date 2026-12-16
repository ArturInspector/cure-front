import { useEffect, useState } from 'react';

// Hash routes (plus clean pathname fallback so direct /arena links open Arena immediately).
const ROUTES = [
  ['home', /^\/$/],
  ['arena', /^\/arena$/],
  ['wild', /^\/wild$/],
  ['contributor', /^\/u\/([^/]+)$/],
  ['contributor', /^\/contributors\/([^/]+)$/],
  ['goal', /^\/goals\/([^/]+)$/],
  ['question', /^\/questions\/([^/]+)$/],
  ['claims', /^\/claims$/],
  ['claim', /^\/claims\/([^/]+)$/],
  ['protocols', /^\/protocols$/],
  ['sponsor', /^\/sponsor$/],
  ['leaderboard', /^\/leaderboard$/],
  ['connect', /^\/connect$/],
  ['admin', /^\/admin$/],
];

export function parse(hash) {
  let raw = (hash || '').replace(/^#/, '');
  if (!raw && typeof window !== 'undefined' && window.location.pathname && window.location.pathname !== '/') {
    raw = window.location.pathname + (window.location.search || '');
  }
  if (!raw) raw = '/';
  const [path, qs = ''] = raw.split('?');
  for (const [name, re] of ROUTES) {
    const m = path.match(re);
    if (m) return { name, path, id: m[1] ? decodeURIComponent(m[1]) : null, query: new URLSearchParams(qs) };
  }
  return { name: 'not-found', path, id: null, query: new URLSearchParams(qs) };
}

export const href = (path) => `#${path}`;

export function navigate(path) {
  window.location.hash = path;
}

export function useRoute() {
  const [route, setRoute] = useState(() => parse(window.location.hash));
  useEffect(() => {
    const on = () => {
      const next = parse(window.location.hash);
      // A query change (opening a task sheet) keeps the scroll position.
      setRoute((prev) => {
        if (prev.path !== next.path) window.scrollTo(0, 0);
        return next;
      });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
