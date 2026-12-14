import { useCallback, useEffect, useRef, useState } from 'react';

// Thin client for plural-engine (cure-back/modules/1-engine). Same origin: Vite
// proxies /api and /desk in dev; production serves the build behind the engine.
const BASE = import.meta.env.VITE_ENGINE_URL || '';

export class ApiError extends Error {
  constructor(status, body) {
    super((body && body.error && body.error.message) || `HTTP ${status}`);
    this.status = status;
    this.code = body && body.error && body.error.code;
  }
}

export async function api(path, { method = 'GET', body, token, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    cache: 'no-store',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Go's default mux answers unknown routes with plain text.
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// Optional endpoints (phase 9 views) answer 404 on older engines: resolve to null,
// and stop asking for the rest of the session.
const missing = new Set();
export const maybe = (path) =>
  missing.has(path)
    ? Promise.resolve(null)
    : api(path).catch((e) => {
        if (e.status !== 404) throw e;
        missing.add(path);
        return null;
      });

const cache = new Map();
const POLL_MS = 15000;

/** Fetches with a shared cache, keeps the last good data while refreshing, polls while visible. */
export function useApi(key, fetcher, { poll = true } = {}) {
  const [state, setState] = useState(() => ({ data: key ? cache.get(key) : undefined, error: null }));
  const fn = useRef(fetcher);
  fn.current = fetcher;

  const load = useCallback(() => {
    if (!key) return;
    fn
      .current()
      .then((data) => {
        cache.set(key, data);
        setState({ data, error: null });
      })
      .catch((error) => setState((s) => ({ data: s.data, error })));
  }, [key]);

  useEffect(() => {
    setState({ data: key ? cache.get(key) : undefined, error: null });
    load();
    if (!poll || !key) return undefined;
    const t = setInterval(() => document.visibilityState === 'visible' && load(), POLL_MS);
    return () => clearInterval(t);
  }, [key, load, poll]);

  return { data: state.data, error: state.error, loading: state.data === undefined && !state.error, reload: load };
}

/* Composite loaders */

export const loadGoals = () => api('/api/goals').then((d) => d.goals || []);

export async function loadAllTasks() {
  const goals = await loadGoals();
  const lists = await Promise.all(
    goals.map((g) => api(`/api/goals/${encodeURIComponent(g.id)}/tasks`).then((d) => d.tasks || [])),
  );
  return { goals, tasks: lists.flat() };
}

export async function loadClaims() {
  const [claimsRes, graphRes] = await Promise.all([
    api('/api/claims'),
    maybe('/api/views/graph'),
  ]);
  const list = claimsRes.claims || [];
  const nodes = (graphRes && graphRes.graph && graphRes.graph.nodes) || [];
  if (!nodes.length) return list;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return list.map((c) => {
    const n = byId.get(c.id);
    if (!n) return c;
    return {
      ...c,
      attacks: c.attacks || n.attacks,
      dossierId: c.dossierId || n.dossierId,
      dossierStatus: c.dossierStatus || n.dossierStatus,
    };
  });
}

export const loadQuestions = () => maybe('/api/questions?limit=20').then((d) => (d && d.questions) || []);
export const loadQuestion = (id) => api(`/api/questions/${encodeURIComponent(id)}`);

/** Contributors + red team. Uses /api/views/leaderboard when the engine has it. */
export async function loadBoard() {
  const v = await maybe('/api/views/leaderboard');
  if (v) {
    const lb = v.leaderboard || v;
    return { contributors: lb.contributors || [], redTeam: lb.redTeam || [] };
  }
  const rt = await api('/api/redteam/leaderboard');
  return { contributors: null, redTeam: rt.leaderboard || [] };
}

/** Pulls real molecules found & eliminated per contributor across missions and cross-model audits. */
export async function loadContributorStories() {
  const [missionsRes, auditsRes] = await Promise.all([
    maybe('/api/missions'),
    maybe('/api/audits?limit=100'),
  ]);
  const missions = (missionsRes && missionsRes.missions) || [];
  const missionDetails = await Promise.all(
    missions.slice(0, 12).map((m) => maybe(`/api/missions/${encodeURIComponent(m.id)}`)),
  );
  return {
    missions: missionDetails.filter(Boolean),
    audits: (auditsRes && auditsRes.audits) || [],
  };
}

export const loadOverview = () => maybe('/api/views/overview').then((d) => (d && d.overview) || null);

/** Pulls full profile for a contributor (/u/:handle): impact, leaderboard standing, and timestamped audits. */
export async function loadContributorProfile(handle) {
  const [impact, board, auditsRes] = await Promise.all([
    maybe(`/api/contributors/${encodeURIComponent(handle)}`),
    loadBoard(),
    maybe('/api/audits?limit=120'),
  ]);
  return {
    impact,
    board,
    audits: (auditsRes && auditsRes.audits) || [],
  };
}

/** Live cross-model combat telemetry: physics judge rejections + adversarial groundings + 6OIM pocket runs. */
export async function loadModelArena() {
  const [modelsRes, auditsRes, krasRes] = await Promise.all([
    maybe('/api/leaderboard/models'),
    maybe('/api/audits?limit=120'),
    maybe('/api/missions/kras-g12c-4floor-live-v1'),
  ]);
  return {
    models: (modelsRes && modelsRes.models) || [],
    audits: (auditsRes && auditsRes.audits) || [],
    krasActivity: (krasRes && krasRes.recentActivity) || [],
    generatedAt: (modelsRes && modelsRes.generatedAt) || null,
  };
}

export const adminMe = (token) =>
  api('/api/admin/me', { token, headers: token ? { 'X-Admin-Key': token } : undefined });

export const adminSnapshot = (token, limit = 60) =>
  api(`/api/admin/snapshot?limit=${encodeURIComponent(limit)}`, {
    token,
    headers: token ? { 'X-Admin-Key': token } : undefined,
  });

export const loadFunnel = (win = 'all') =>
  maybe(`/api/stats/funnel?window=${encodeURIComponent(win)}`);

/** Non-blocking funnel telemetry (page_view | connect_click | copy_command). */
export function trackEvent(event = 'page_view', path) {
  if (typeof window === 'undefined') return;
  const rawPath =
    path ||
    (window.location.hash ? window.location.hash.replace(/^#/, '').split('?')[0] : window.location.pathname) ||
    '/';
  const cleanPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  if (cleanPath.startsWith('/admin')) return;
  try {
    fetch(BASE + '/api/events/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event,
        path: cleanPath,
        referrer: document.referrer || '',
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}
