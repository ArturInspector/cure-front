import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, loadClaims, useApi } from '../api.js';
import { CHANNEL_LABEL, channelOf, cleanTitle, fmt, isAttack, isWork, levelOf, shortId, stageLabel } from '../model.js';
import { href, navigate } from '../router.js';
import { Dish } from '../components/Dish.jsx';
import { Ch, Demo, ErrorBox, Loading, TaskRow } from '../components/ui.jsx';

const FILTERS = ['all', 'open', 'working', 'checked'];

/* #/goals/:id : the goal's own dish beside its task ledger; ?task= opens one. */
export default function Goal({ route }) {
  const id = route.id;
  const g = useApi(`goal:${id}`, () => api(`/api/goals/${encodeURIComponent(id)}`).then((d) => d.goal));
  const t = useApi(`tasks:${id}`, () => api(`/api/goals/${encodeURIComponent(id)}/tasks`).then((d) => d.tasks || []));
  const [filter, setFilter] = useState('all');
  const taskId = route.query.get('task');

  const work = useMemo(() => (t.data || []).filter(isWork), [t.data]);
  const attacks = useMemo(() => (t.data || []).filter(isAttack), [t.data]);
  const shown = filter === 'all' ? work : work.filter((x) => channelOf(x) === filter);
  const done = work.filter((x) => channelOf(x) === 'checked').length;
  const open = work.filter((x) => channelOf(x) === 'open').length;
  const selected = taskId ? (t.data || []).find((x) => x.id === taskId) : null;
  const pick = useCallback((x) => navigate(`/goals/${encodeURIComponent(id)}?task=${encodeURIComponent(x.id)}`), [id]);

  if (g.error && !g.data) {
    return (
      <div className="wrap page">
        {g.error.status === 404 ? <h1>No such goal.</h1> : <ErrorBox error={g.error} onRetry={g.reload} />}
      </div>
    );
  }
  const title = g.data ? cleanTitle(g.data.title) : { text: '', demo: false };

  return (
    <div className="goal">
      <section className="goal-lens">
        <Dish tasks={work} onPick={pick} centered selected={taskId} className="dish-lens" />
        <div className="goal-lens-copy">
          <a className="back back-dark" href={href('/')}>
            ← All goals
          </a>
          <h1>
            {title.text || '…'} <Demo on={title.demo} />
          </h1>
          <div className="goal-lens-n">
            <span className="hero-n num">{fmt(open)}</span>
            <span className="hero-n-label">open</span>
          </div>
          <span className="goal-lens-meta num">
            {done}/{work.length} checked · {attacks.length} red-team attacks
          </span>
          <a className="btn btn-go btn-lg" href={href('/connect')}>
            Take one
          </a>
        </div>
      </section>

      <section className="goal-list">
        <div className="pills" role="tablist" aria-label="Filter">
          {FILTERS.map((f) => (
            <button key={f} type="button" role="tab" aria-selected={filter === f} className="pill" onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : CHANNEL_LABEL[f]}
              <span className="num">{f === 'all' ? work.length : work.filter((x) => channelOf(x) === f).length}</span>
            </button>
          ))}
        </div>
        {t.loading ? (
          <Loading rows={10} />
        ) : (
          <div className="ledger">
            {shown.map((x) => (
              <TaskRow key={x.id} task={x} active={x.id === taskId} />
            ))}
          </div>
        )}
      </section>

      {selected ? <TaskSheet task={selected} goalId={id} onClose={() => navigate(`/goals/${encodeURIComponent(id)}`)} /> : null}
    </div>
  );
}

function TaskSheet({ task, goalId, onClose }) {
  const subs = useApi(`subs:${goalId}`, () => api(`/api/goals/${encodeURIComponent(goalId)}/submissions`).then((d) => d.submissions || []));
  const claims = useApi('claims', loadClaims);
  const mine = (subs.data || []).filter((s) => s.taskId === task.id);
  const claim = (claims.data || []).find((c) => c.taskId === task.id);
  const ch = channelOf(task);
  const tt = cleanTitle(task.title);

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  return (
    <div className="sheet-scrim" onClick={onClose}>
      <aside className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="sheet-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="sheet-body">
          <Ch ch={ch}>{CHANNEL_LABEL[ch]}</Ch>
          <h2 id="sheet-title">
            {tt.text} <Demo on={tt.demo} />
          </h2>
          <dl className="facts">
            <dt>Stage</dt>
            <dd>{stageLabel(task.stage)}</dd>
            <dt>Handed back</dt>
            <dd className="num">{task.releases || 0}</dd>
            <dt>Id</dt>
            <dd className="mono">{task.id}</dd>
          </dl>

          {claim ? (
            <a className="lrow sheet-claim" href={href(`/claims/${encodeURIComponent(claim.id)}`)} data-ch={levelOf(claim.level).ch}>
              <span className="lrow-main">
                {claim.subject} <span className="claim-arrow">→</span> {claim.object}
              </span>
              <Ch ch={levelOf(claim.level).ch}>{levelOf(claim.level).label}</Ch>
            </a>
          ) : null}

          {mine.length ? (
            <>
              <h3>Answers</h3>
              <ul className="subs">
                {mine.map((s) => (
                  <li key={s.id}>
                    <Ch ch={s.verdict === 'accept' ? 'checked' : s.verdict === 'reject' ? 'refuted' : 'working'}>{s.verdict || s.status}</Ch>
                    <span className="mono">{shortId(s.personId)}</span>
                    {s.modelFamily ? <span className="muted">{s.modelFamily}</span> : null}
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {ch === 'open' ? (
            <a className="btn btn-go btn-lg btn-block" href={href('/connect')}>
              Take it with your agent
            </a>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
