import { useEffect, useState } from 'react';

// Hash routes, so the build is plain static files on any host.
const ROUTES = [
  ['home', /^\/$/],
  ['goal', /^\/goals\/([^/]+)$/],
  ['question', /^\/questions\/([^/]+)$/],
  ['claims', /^\/claims$/],
  ['claim', /^\/claims\/([^/]+)$/],
  ['protocols', /^\/protocols$/],
  ['leaderboard', /^\/leaderboard$/],
  ['connect', /^\/connect$/],
  ['admin', /^\/admin$/],
];

export function parse(hash) {
  const raw = (hash || '').replace(/^#/, '') || '/';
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
