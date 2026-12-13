import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminMe, adminSnapshot, api, loadFunnel } from '../api.js';
import { useLang } from '../i18n.js';
import { fmt } from '../model.js';

const STORAGE_KEY = 'cure_admin_token';
const POLL_MS = 5000;

const T = {
  ru: {
    title: 'Панель управления',
    signInTitle: 'Вход в панель управления',
    signInHint: 'Введите ключ администратора или токен стюарда (проверяется на сервере).',
    tokenPlaceholder: 'Ключ доступа (plu_... или PLURAL_ADMIN_KEY)',
    signIn: 'Войти',
    signingIn: 'Проверка…',
    signOut: 'Выйти',
    refresh: 'Обновить',
    unauthorized: 'Неверный ключ доступа.',
    forbidden: 'У этого участника нет прав администратора или стюарда.',
    roleMap: { admin_key: 'ключ администратора', house: 'администратор', steward: 'стюард' },
    people: 'Люди',
    active24h: (n) => `активны за 24 ч: ${n}`,
    agentsLive: 'Агенты в сети',
    agentsBreak: (l, w) => `исполнители: ${l} · судьи: ${w}`,
    computations: 'Вычисления',
    compBreak: (v, s, u) => `проверки: ${v} · ответы: ${s} · работа: ${u}`,
    tasks: 'Задачи',
    tasksBreak: (o, c, st) => `открыто: ${o} · закрыто: ${c} · остановлено: ${st}`,
    queue: 'Очередь проверок',
    queueBreak: (p, cl) => `в очереди: ${p} · в работе: ${cl}`,
    pendingTitle: 'Ожидают решения',
    splitsTitle: 'Разбиения задач',
    dossiersTitle: 'Досье на утверждение',
    approve: 'Одобрить',
    reject: 'Отклонить',
    childrenCount: (n) => `подзадач: ${n}`,
    actionNeedsPerson: 'Для одобрения или отклонения войдите под токеном стюарда (plu_...).',
    liveAgentsTitle: 'Активные исполнители сейчас',
    workersTitle: 'Узлы-судьи',
    peopleTitle: 'Подключённые люди',
    eventsTitle: 'Лента событий',
    allTypes: 'Все события',
    emptyActive: 'Сейчас нет активных задач в работе.',
    emptyWorkers: 'Узлы-судьи ещё не регистрировались.',
    emptyPeople: 'Пока нет зарегистрированных участников.',
    emptyEvents: 'Событий пока нет.',
    colPerson: 'Участник',
    colAgent: 'Агент',
    colTask: 'Задача',
    colStage: 'Этап',
    colExpires: 'Истекает',
    colWorker: 'Узел',
    colStatus: 'Статус',
    colTier: 'Уровень',
    colJobs: 'Проверок',
    colAgree: 'Согласие',
    colLastSeen: 'Последний сигнал',
    colRole: 'Роль',
    colActive: 'В работе',
    colSubmitted: 'Сдано / принято',
    colLastAct: 'Активность',
    colJoined: 'Регистрация',
    online: 'В сети',
    offline: 'Не в сети',
    trusted: 'Доверенный',
    volunteer: 'Волонтёр',
    house: 'Админ',
    member: 'Участник',
    updatedAt: (s) => `Обновлено: ${s}`,
    trafficTitle: 'Трафик и воронка',
    winLabels: { '24h': '24 ч', '7d': '7 дн', '30d': '30 дн', all: 'Всё время' },
    uniqVisitors: 'Уники (люди)',
    viewsBreak: (v) => `просмотров: ${v}`,
    connectIntent: 'Клики Connect',
    copyBreak: (c) => `копий команд: ${c}`,
    convVisitAcc: 'Визит → аккаунт',
    convVisitClick: (p) => `визит → клик: ${p}%`,
    convAccAgent: 'Аккаунт → боевой агент',
    convVerified: (v, a) => `проверено судьёй: ${v} из ${a}`,
    topRefs: 'Откуда пришли (рефереры)',
    topPaths: 'Популярные страницы',
    colHost: 'Источник',
    colVisitors: 'Уники',
    colViews: 'Просмотры',
    colPath: 'Страница',
    emptyTraffic: 'Живых визитов за выбранное окно пока нет.',
  },
  en: {
    title: 'Control Panel',
    signInTitle: 'Admin Sign In',
    signInHint: 'Enter the admin key or a steward/house token (verified on backend).',
    tokenPlaceholder: 'Access token (plu_... or PLURAL_ADMIN_KEY)',
    signIn: 'Sign in',
    signingIn: 'Checking…',
    signOut: 'Sign out',
    refresh: 'Refresh',
    unauthorized: 'Invalid access token.',
    forbidden: 'This account does not have admin or steward permissions.',
    roleMap: { admin_key: 'admin key', house: 'house admin', steward: 'steward' },
    people: 'People',
    active24h: (n) => `active 24h: ${n}`,
    agentsLive: 'Agents live',
    agentsBreak: (l, w) => `solvers: ${l} · judges: ${w}`,
    computations: 'Computations',
    compBreak: (v, s, u) => `validations: ${v} · submissions: ${s} · unit-work: ${u}`,
    tasks: 'Tasks',
    tasksBreak: (o, c, st) => `open: ${o} · closed: ${c} · stopped: ${st}`,
    queue: 'Validation queue',
    queueBreak: (p, cl) => `pending: ${p} · claimed: ${cl}`,
    pendingTitle: 'Pending decisions',
    splitsTitle: 'Task splits',
    dossiersTitle: 'Dossiers pending approval',
    approve: 'Approve',
    reject: 'Reject',
    childrenCount: (n) => `children: ${n}`,
    actionNeedsPerson: 'Sign in with a steward/house token (plu_...) to approve or reject.',
    liveAgentsTitle: 'Active solvers right now',
    workersTitle: 'Judge workers',
    peopleTitle: 'Connected people',
    eventsTitle: 'Live event feed',
    allTypes: 'All events',
    emptyActive: 'No active leases right now.',
    emptyWorkers: 'No judge workers registered yet.',
    emptyPeople: 'No registered people yet.',
    emptyEvents: 'No events yet.',
    colPerson: 'Person',
    colAgent: 'Agent',
    colTask: 'Task',
    colStage: 'Stage',
    colExpires: 'Expires',
    colWorker: 'Worker',
    colStatus: 'Status',
    colTier: 'Tier',
    colJobs: 'Jobs',
    colAgree: 'Agreement',
    colLastSeen: 'Last seen',
    colRole: 'Role',
    colActive: 'Active',
    colSubmitted: 'Submitted / accepted',
    colLastAct: 'Last active',
    colJoined: 'Joined',
    online: 'Online',
    offline: 'Offline',
    trusted: 'Trusted',
    volunteer: 'Volunteer',
    house: 'Admin',
    member: 'Member',
    updatedAt: (s) => `Updated: ${s}`,
    trafficTitle: 'Traffic & Funnel',
    winLabels: { '24h': '24h', '7d': '7d', '30d': '30d', all: 'All time' },
    uniqVisitors: 'Unique visitors',
    viewsBreak: (v) => `page views: ${v}`,
    connectIntent: 'Connect clicks',
    copyBreak: (c) => `commands copied: ${c}`,
    convVisitAcc: 'Visit → Account',
    convVisitClick: (p) => `visit → click: ${p}%`,
    convAccAgent: 'Account → Live agent',
    convVerified: (v, a) => `judge-verified: ${v} of ${a}`,
    topRefs: 'Top referrers',
    topPaths: 'Top pages',
    colHost: 'Referrer',
    colVisitors: 'Visitors',
    colViews: 'Views',
    colPath: 'Path',
    emptyTraffic: 'No human visits recorded in this window yet.',
  },
};

function shortTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function shortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function timeLeft(iso, lang) {
  if (!iso) return '—';
  const ms = new Date(iso).getTime() - Date.now();
  if (Number.isNaN(ms)) return '—';
  if (ms <= 0) return lang === 'ru' ? 'истекло' : 'expired';
  const mins = Math.ceil(ms / 60000);
  return lang === 'ru' ? `${mins} мин` : `${mins}m`;
}

export default function Admin() {
  const { lang, toggle: toggleLang } = useLang();
  const t = T[lang];

  const [token, setToken] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [input, setInput] = useState('');
  const [admin, setAdmin] = useState(null);
  const [snap, setSnap] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [funnelWin, setFunnelWin] = useState('24h');
  const [funnel, setFunnel] = useState(null);
  const [updatedAt, setUpdatedAt] = useState('');

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {}
    setToken('');
    setAdmin(null);
    setSnap(null);
    setFunnel(null);
    setErr('');
  }, []);

  const load = useCallback(async (tok, win = funnelWin) => {
    if (!tok) return;
    try {
      const [res, funRes] = await Promise.all([
        adminSnapshot(tok, 80),
        loadFunnel(win),
      ]);
      setAdmin(res.admin);
      setSnap(res.snapshot);
      if (funRes) setFunnel(funRes);
      setErr('');
      setUpdatedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        logout();
        setErr(e.status === 403 ? T[lang].forbidden : T[lang].unauthorized);
      } else {
        setErr(e.message || 'Error');
      }
    }
  }, [lang, logout, funnelWin]);

  useEffect(() => {
    if (!token) return undefined;
    load(token);
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load(token);
    }, POLL_MS);
    return () => clearInterval(id);
  }, [token, load]);

  const onLogin = async (e) => {
    e.preventDefault();
    const candidate = input.trim();
    if (!candidate) return;
    setBusy(true);
    setErr('');
    try {
      const res = await adminMe(candidate);
      try {
        sessionStorage.setItem(STORAGE_KEY, candidate);
      } catch {}
      setAdmin(res.admin);
      setToken(candidate);
      setInput('');
    } catch (x) {
      if (x.status === 403) setErr(t.forbidden);
      else if (x.status === 401) setErr(t.unauthorized);
      else setErr(x.message || 'Error');
    } finally {
      setBusy(false);
    }
  };

  const decide = async (kind, id, approve) => {
    if (!token) return;
    if (admin && admin.role === 'admin_key') {
      setErr(t.actionNeedsPerson);
      return;
    }
    const key = `${kind}:${id}`;
    setActionBusy(key);
    setErr('');
    try {
      const path = kind === 'split'
        ? `/api/splits/${encodeURIComponent(id)}/${approve ? 'approve' : 'reject'}`
        : `/api/dossiers/${encodeURIComponent(id)}/${approve ? 'approve' : 'reject'}`;
      await api(path, { method: 'POST', token, body: { note: '' } });
      await load(token);
    } catch (x) {
      setErr(x.message || 'Error');
    } finally {
      setActionBusy('');
    }
  };

  const eventTypes = useMemo(() => {
    const list = (snap && snap.recentEvents) || [];
    return Array.from(new Set(list.map((e) => e.type))).sort();
  }, [snap]);

  const filteredEvents = useMemo(() => {
    const list = (snap && snap.recentEvents) || [];
    return eventFilter ? list.filter((e) => e.type === eventFilter) : list;
  }, [snap, eventFilter]);

  if (token && !admin) {
    return (
      <div className="adm-auth-wrap">
        <p className="muted">{t.signingIn}</p>
      </div>
    );
  }

  if (!token || !admin) {
    return (
      <div className="adm-auth-wrap">
        <form className="adm-auth" onSubmit={onLogin}>
          <div className="adm-sec-head">
            <h1>{t.signInTitle}</h1>
            <button type="button" className="adm-btn" onClick={toggleLang}>
              {lang === 'ru' ? 'English' : 'Русский'}
            </button>
          </div>
          <p className="muted">{t.signInHint}</p>
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.tokenPlaceholder}
            autoComplete="off"
            spellCheck="false"
            required
          />
          {err ? <p className="form-err" role="alert">{err}</p> : null}
          <button type="submit" className="btn btn-go" disabled={busy || !input.trim()}>
            {busy ? t.signingIn : t.signIn}
          </button>
        </form>
      </div>
    );
  }

  const ov = (snap && snap.overview) || {};
  const nw = (snap && snap.network) || { workers: [], activeLeases: [] };
  const people = (snap && snap.people) || [];
  const splits = (snap && snap.pendingSplits) || [];
  const dossiers = (snap && snap.pendingDossiers) || [];

  return (
    <div className="wrap adm">
      <header className="adm-head">
        <div>
          <h1>{t.title}</h1>
          <p className="muted mono">
            @{admin.handle || 'admin'} · {t.roleMap[admin.role] || admin.role}
            {updatedAt ? ` · ${t.updatedAt(updatedAt)}` : ''}
          </p>
        </div>
        <div className="adm-head-actions">
          <button type="button" className="adm-btn" onClick={toggleLang}>
            {lang === 'ru' ? 'English' : 'Русский'}
          </button>
          <button type="button" className="adm-btn" onClick={() => load(token)}>
            {t.refresh}
          </button>
          <button type="button" className="adm-btn" onClick={logout}>
            {t.signOut}
          </button>
        </div>
      </header>

      {err ? <p className="form-err" role="alert">{err}</p> : null}

      <section className="adm-stats">
        <div className="adm-stat">
          <span className="adm-stat-label">{t.people}</span>
          <strong className="adm-stat-val num">{fmt(ov.peopleTotal || 0)}</strong>
          <span className="adm-stat-sub num">{t.active24h(fmt(ov.peopleActive24h || 0))}</span>
        </div>
        <div className="adm-stat">
          <span className="adm-stat-label">{t.agentsLive}</span>
          <strong className="adm-stat-val num">{fmt(ov.agentsLive || 0)}</strong>
          <span className="adm-stat-sub num">{t.agentsBreak(fmt(ov.activeLeases || 0), fmt(ov.workersOnline || 0))}</span>
        </div>
        <div className="adm-stat">
          <span className="adm-stat-label">{t.computations}</span>
          <strong className="adm-stat-val num">{fmt(ov.computationsTotal || 0)}</strong>
          <span className="adm-stat-sub num">{t.compBreak(fmt(ov.validationsDone || 0), fmt(ov.submissionsTotal || 0), fmt(ov.unitWorkEntries || 0))}</span>
        </div>
        <div className="adm-stat">
          <span className="adm-stat-label">{t.tasks}</span>
          <strong className="adm-stat-val num">{fmt(ov.tasksOpen || 0)} / {fmt(ov.tasksClosed || 0)}</strong>
          <span className="adm-stat-sub num">{t.tasksBreak(fmt(ov.tasksOpen || 0), fmt(ov.tasksClosed || 0), fmt(ov.tasksStopped || 0))}</span>
        </div>
        <div className="adm-stat">
          <span className="adm-stat-label">{t.queue}</span>
          <strong className="adm-stat-val num">{fmt(nw.pendingJobs || 0)}</strong>
          <span className="adm-stat-sub num">{t.queueBreak(fmt(nw.pendingJobs || 0), fmt(nw.claimedJobs || 0))}</span>
        </div>
      </section>

      {funnel ? (
        <section className="adm-sec">
          <div className="adm-sec-head">
            <h2>{t.trafficTitle}</h2>
            <div className="adm-head-actions">
              {['24h', '7d', '30d', 'all'].map((w) => (
                <button
                  key={w}
                  type="button"
                  className={`adm-btn ${funnelWin === w ? 'is-on' : ''}`}
                  onClick={() => {
                    setFunnelWin(w);
                    load(token, w);
                  }}
                >
                  {t.winLabels[w]}
                </button>
              ))}
            </div>
          </div>

          <div className="adm-stats">
            <div className="adm-stat">
              <span className="adm-stat-label">{t.uniqVisitors}</span>
              <strong className="adm-stat-val num">{fmt(funnel.uniqueVisitors || 0)}</strong>
              <span className="adm-stat-sub num">{t.viewsBreak(fmt(funnel.pageViews || 0))}</span>
            </div>
            <div className="adm-stat">
              <span className="adm-stat-label">{t.connectIntent}</span>
              <strong className="adm-stat-val num">{fmt(funnel.connectClicks || 0)}</strong>
              <span className="adm-stat-sub num">{t.copyBreak(fmt(funnel.commandsCopied || 0))}</span>
            </div>
            <div className="adm-stat">
              <span className="adm-stat-label">{t.convVisitAcc}</span>
              <strong className="adm-stat-val num">
                {funnel.conversion ? `${funnel.conversion.visitToAccountPct || 0}%` : '0%'}
              </strong>
              <span className="adm-stat-sub num">
                {t.convVisitClick(funnel.conversion ? funnel.conversion.visitToConnectClickPct || 0 : 0)}
              </span>
            </div>
            <div className="adm-stat">
              <span className="adm-stat-label">{t.convAccAgent}</span>
              <strong className="adm-stat-val num">
                {funnel.conversion ? `${funnel.conversion.accountToAgentPct || 0}%` : '0%'}
              </strong>
              <span className="adm-stat-sub num">
                {t.convVerified(fmt(funnel.agentsVerified || 0), fmt(funnel.accountsCreated || 0))}
              </span>
            </div>
          </div>

          {(funnel.topReferrers && funnel.topReferrers.length > 0) || (funnel.topPaths && funnel.topPaths.length > 0) ? (
            <div className="adm-funnel-grid">
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>{t.colHost}</th>
                      <th>{t.colVisitors}</th>
                      <th>{t.colViews}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(funnel.topReferrers || []).map((r) => (
                      <tr key={r.host}>
                        <td className="mono">{r.host}</td>
                        <td className="num">{fmt(r.visitors)}</td>
                        <td className="num">{fmt(r.views)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>{t.colPath}</th>
                      <th>{t.colViews}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(funnel.topPaths || []).map((p) => (
                      <tr key={p.path}>
                        <td className="mono">{p.path}</td>
                        <td className="num">{fmt(p.views)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="muted">{t.emptyTraffic}</p>
          )}
        </section>
      ) : null}

      {splits.length > 0 || dossiers.length > 0 ? (
        <section className="adm-sec">
          <h2>{t.pendingTitle}</h2>
          {splits.length > 0 ? (
            <>
              <h3>{t.splitsTitle} ({splits.length})</h3>
              <div className="adm-list">
                {splits.map((s) => (
                  <div key={s.id} className="adm-row">
                    <div className="adm-row-main">
                      <span className="mono">{s.goalId} / {s.taskId}</span>
                      <span className="muted">@{s.personHandle || '—'} · {t.childrenCount(s.childrenCount)} · {shortDate(s.createdAt)}</span>
                    </div>
                    <div className="adm-row-actions">
                      <button type="button" className="adm-btn adm-btn-ok" disabled={actionBusy === `split:${s.id}`} onClick={() => decide('split', s.id, true)}>
                        {t.approve}
                      </button>
                      <button type="button" className="adm-btn adm-btn-no" disabled={actionBusy === `split:${s.id}`} onClick={() => decide('split', s.id, false)}>
                        {t.reject}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}
          {dossiers.length > 0 ? (
            <>
              <h3>{t.dossiersTitle} ({dossiers.length})</h3>
              <div className="adm-list">
                {dossiers.map((d) => (
                  <div key={d.id} className="adm-row">
                    <div className="adm-row-main">
                      <span>{d.title}</span>
                      <span className="muted mono">{d.goalId} · {shortDate(d.createdAt)}</span>
                    </div>
                    <div className="adm-row-actions">
                      <button type="button" className="adm-btn adm-btn-ok" disabled={actionBusy === `dossier:${d.id}`} onClick={() => decide('dossier', d.id, true)}>
                        {t.approve}
                      </button>
                      <button type="button" className="adm-btn adm-btn-no" disabled={actionBusy === `dossier:${d.id}`} onClick={() => decide('dossier', d.id, false)}>
                        {t.reject}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </section>
      ) : null}

      <section className="adm-sec">
        <h2>{t.liveAgentsTitle} ({nw.activeLeases.length})</h2>
        {nw.activeLeases.length === 0 ? (
          <p className="muted">{t.emptyActive}</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>{t.colPerson}</th>
                  <th>{t.colAgent}</th>
                  <th>{t.colTask}</th>
                  <th>{t.colStage}</th>
                  <th>{t.colExpires}</th>
                </tr>
              </thead>
              <tbody>
                {nw.activeLeases.map((l) => (
                  <tr key={l.leaseId}>
                    <td className="mono">@{l.handle || '—'}</td>
                    <td className="mono">{l.agentLabel || '—'}</td>
                    <td>
                      <span className="mono">{l.goalId}/{l.taskId}</span>
                      {l.taskTitle ? <span className="muted"> · {l.taskTitle}</span> : null}
                    </td>
                    <td className="mono">{l.stage || '—'}</td>
                    <td className="num">{timeLeft(l.expiresAt, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="adm-sec">
        <h2>{t.workersTitle} ({nw.workers.length})</h2>
        {nw.workers.length === 0 ? (
          <p className="muted">{t.emptyWorkers}</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>{t.colWorker}</th>
                  <th>{t.colStatus}</th>
                  <th>{t.colTier}</th>
                  <th>{t.colJobs}</th>
                  <th>{t.colAgree}</th>
                  <th>{t.colLastSeen}</th>
                </tr>
              </thead>
              <tbody>
                {nw.workers.map((w) => (
                  <tr key={w.id}>
                    <td className="mono">{w.name}{w.ownerHandle ? ` (@${w.ownerHandle})` : ''}</td>
                    <td>
                      <span className={`adm-pill ${w.online ? 'is-on' : 'is-off'}`}>
                        {w.online ? t.online : t.offline}
                      </span>
                    </td>
                    <td>{w.trustTier === 'trusted' ? t.trusted : t.volunteer}</td>
                    <td className="num">{fmt(w.jobsDone || 0)}</td>
                    <td className="num">{(w.agreements + w.disagreements) > 0 ? `${Math.round(w.agreementRate * 100)}%` : '—'}</td>
                    <td className="mono">{shortDate(w.lastSeen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="adm-sec">
        <h2>{t.peopleTitle} ({people.length})</h2>
        {people.length === 0 ? (
          <p className="muted">{t.emptyPeople}</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>{t.colPerson}</th>
                  <th>{t.colRole}</th>
                  <th>{t.colActive}</th>
                  <th>{t.colSubmitted}</th>
                  <th>{t.colLastAct}</th>
                  <th>{t.colJoined}</th>
                </tr>
              </thead>
              <tbody>
                {people.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">@{p.handle}</td>
                    <td>{p.isHouse ? t.house : t.member}</td>
                    <td className="num">{p.activeLeases}</td>
                    <td className="num">{p.submissionsTotal} / {p.acceptedTotal}</td>
                    <td className="mono">{shortDate(p.lastActiveAt)}</td>
                    <td className="mono">{shortDate(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="adm-sec">
        <div className="adm-sec-head">
          <h2>{t.eventsTitle} ({filteredEvents.length})</h2>
          <select className="adm-select" value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} aria-label={t.eventsTitle}>
            <option value="">{t.allTypes}</option>
            {eventTypes.map((et) => (
              <option key={et} value={et}>{et}</option>
            ))}
          </select>
        </div>
        {filteredEvents.length === 0 ? (
          <p className="muted">{t.emptyEvents}</p>
        ) : (
          <div className="adm-events">
            {filteredEvents.map((ev) => (
              <div key={ev.seq} className="adm-ev">
                <span className="mono muted">#{ev.seq}</span>
                <span className="mono muted">{shortTime(ev.at)}</span>
                <span className="mono adm-ev-type">{ev.type}</span>
                <span className="mono muted">{[ev.goalId, ev.taskId].filter(Boolean).join('/') || '—'}</span>
                <span className="mono adm-ev-data">{ev.data ? JSON.stringify(ev.data) : ''}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
