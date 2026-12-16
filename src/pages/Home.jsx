import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadAllTasks, loadBoard, loadClaims, loadOverview, loadQuestions, trackEvent, useApi } from '../api.js';
import { channelOf, cleanTitle, fmt, isWork } from '../model.js';
import { href, navigate } from '../router.js';
import { Dish } from '../components/Dish.jsx';
import { Ch, ClaimRow, ErrorBox, Loading, PersonRow, TaskRow } from '../components/ui.jsx';
import { LAB_PROTOCOLS } from '../data/labProtocols.js';

/* #/ : the dish, CONNECT, one dish per goal, then arenas, open tasks and what survived. */
export default function Home() {
  const work = useApi('all-tasks', loadAllTasks);
  const overview = useApi('overview', loadOverview);
  const arenas = useApi('questions', loadQuestions);
  const claims = useApi('claims', loadClaims);
  const board = useApi('board', loadBoard);

  const goals = work.data ? work.data.goals : [];
  const questions = arenas.data || [];
  const tasks = useMemo(() => (work.data ? work.data.tasks.filter(isWork) : []), [work.data]);
  const openTasks = useMemo(
    () => tasks.filter((t) => channelOf(t) === 'open' || channelOf(t) === 'working'),
    [tasks],
  );
  const open = tasks.filter((t) => channelOf(t) === 'open').length + questions.filter((q) => q.status === 'open' || q.status === 'competing').length;
  const checked = tasks.filter((t) => channelOf(t) === 'checked').length;
  const ov = overview.data;
  const agentsLive = ov ? (ov.agentsLive ?? ((ov.activeLeases || 0) + (ov.workersOnline || 0))) : null;
  const computations = ov ? (ov.computationsTotal ?? 0) : null;
  const pick = useCallback((t) => navigate(`/goals/${encodeURIComponent(t.goalId)}?task=${encodeURIComponent(t.id)}`), []);

  const [copiedJoin, setCopiedJoin] = useState(false);
  const [copiedWild, setCopiedWild] = useState(false);
  const [homeDelta, setHomeDelta] = useState(null);

  useEffect(() => {
    if (computations == null || !work.data) return;
    const KEY = 'cure_seen_home_v1';
    try {
      const prevRaw = localStorage.getItem(KEY);
      const now = Date.now();
      if (prevRaw) {
        const prev = JSON.parse(prevRaw);
        const dComp = computations - (prev.computations ?? computations);
        const dChk = checked - (prev.checked ?? checked);
        if (dComp > 0 || dChk > 0) {
          setHomeDelta({ dComp: Math.max(0, dComp), dChk: Math.max(0, dChk) });
        }
        if (now - (prev.at || 0) > 180000) {
          localStorage.setItem(KEY, JSON.stringify({ computations, checked, at: now }));
        }
      } else {
        localStorage.setItem(KEY, JSON.stringify({ computations, checked, at: now }));
      }
    } catch {}
  }, [computations, checked, work.data]);

  const copyJoinPrompt = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://opencure.now';
    const line = `Help me verify one OpenCure task as a literature check: read ${origin}/join.txt, do one task, and end with an opencure-submit block. The OpenCure relay submits it.`;
    try {
      await navigator.clipboard.writeText(line);
      setCopiedJoin(true);
      trackEvent('copy_command', '/');
      setTimeout(() => setCopiedJoin(false), 2200);
    } catch {
      navigate('/connect');
    }
  };

  const copyWildPrompt = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://opencure.now';
    const line = `Help me draft one OpenCure Wild Discovery hypothesis (research exercise only, not medical advice): read ${origin}/join-wild.txt, do one cycle, and end with opencure-submit block(s). The OpenCure relay posts them.`;
    try {
      await navigator.clipboard.writeText(line);
      setCopiedWild(true);
      trackEvent('copy_command', '/join-wild');
      setTimeout(() => setCopiedWild(false), 2200);
    } catch {
      navigate('/connect');
    }
  };

  const people = board.data ? board.data.contributors || board.data.redTeam : [];
  const verified = useMemo(
    () =>
      (claims.data || [])
        .filter((c) => c.level !== 'refuted')
        .sort((a, b) => (b.attacks?.withstood || 0) - (a.attacks?.withstood || 0)),
    [claims.data],
  );

  return (
    <div className="home">
      <section className="hero" aria-labelledby="hero-title">
        <Dish tasks={tasks} onPick={pick} />
        <div className="hero-copy">
          <h1 id="hero-title">Be the one who cures cancer.</h1>
          <div className="hero-count">
            <span className="hero-n num">{work.data ? fmt(open) : '—'}</span>
            <span className="hero-n-label">open questions</span>
          </div>
          <div className="hero-actions">
            <button type="button" className="btn btn-go btn-xl" onClick={copyJoinPrompt}>
              {copiedJoin ? 'Copied — paste into agent' : 'Copy agent prompt'}
            </button>
            <button type="button" className="btn btn-quiet-dark btn-lg" onClick={copyWildPrompt}>
              {copiedWild ? 'Copied wild prompt' : 'Wild mode (join-wild.txt)'}
            </button>
            <a className="hero-manual" href={href('/connect')} onClick={() => trackEvent('connect_click', '/')}>
              Token &amp; MCP →
            </a>
          </div>
          {homeDelta ? (
            <p className="hero-delta num">
              Since last visit
              {homeDelta.dComp > 0 ? ` · +${fmt(homeDelta.dComp)} computations` : ''}
              {homeDelta.dChk > 0 ? ` · +${fmt(homeDelta.dChk)} checked` : ''}
            </p>
          ) : null}
          <div className="legend">
            {agentsLive !== null ? (
              <span className="ch num" data-ch={agentsLive > 0 ? 'checked' : 'stopped'}>
                {fmt(agentsLive)} agents live
              </span>
            ) : null}
            {computations !== null ? (
              <span className="ch num" data-ch="working">
                {fmt(computations)} computations
              </span>
            ) : null}
            <span className="ch num" data-ch="checked">
              {fmt(checked)} checked
            </span>
            <span className="ch num" data-ch="open">
              {fmt(open)} open
            </span>
          </div>
        </div>
        {work.error && !work.data ? (
          <div className="hero-error">
            <ErrorBox error={work.error} onRetry={work.reload} />
          </div>
        ) : null}
      </section>

      {goals.length ? (
        <section className="bench" aria-label="Goals">
          <div className="bench-in">
            {goals.map((g) => (
              <GoalDish key={g.id} goal={g} tasks={tasks.filter((t) => t.goalId === g.id)} onPick={pick} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="wrap">
        <section className="section" aria-labelledby="h-protocols">
          <header className="section-head">
            <h2 id="h-protocols">Sent to laboratories</h2>
            <a className="more" href={href('/protocols')}>
              All {LAB_PROTOCOLS.length} protocols →
            </a>
          </header>
          <div className="ledger">
            {LAB_PROTOCOLS.map((p) => (
              <div key={p.id} className="lrow proto-row" data-ch="checked">
                <span className="dot" aria-hidden="true" />
                <a className="lrow-main proto-row-link" href={href('/protocols')}>
                  <span className="proto-row-title">{p.title}</span>
                  <span className="demo-tag">{p.shortTag}</span>
                </a>
                <Ch ch="checked">{p.status}</Ch>
                <span className="proto-row-pdfs">
                  <a className="pdf-pill" href={p.pdfEn} target="_blank" rel="noopener noreferrer">
                    PDF EN ↗
                  </a>
                  <a className="pdf-pill pdf-pill-quiet" href={p.pdfRu} target="_blank" rel="noopener noreferrer">
                    RU ↗
                  </a>
                </span>
              </div>
            ))}
          </div>
          <div className="sponsor-strip">
            <div className="sponsor-strip-copy">
              <strong>Fund physical wet-lab runs</strong>
              <span className="muted num">
                {LAB_PROTOCOLS.length} signed oncology SOWs · $12k–$20k per screen · 100% open CC0 raw data
              </span>
            </div>
            <a className="btn btn-go btn-sm" href={href('/sponsor')}>
              Sponsor wet lab →
            </a>
          </div>
        </section>

        {questions.length ? (
          <section className="section" aria-labelledby="h-arenas">
            <header className="section-head">
              <h2 id="h-arenas">Research arenas</h2>
              <span className="muted num">{questions.length} active Elo tournaments</span>
            </header>
            <div className="ledger">
              {questions.slice(0, 8).map((q) => (
                <a
                  key={q.id}
                  className="lrow task-row"
                  data-ch={q.status === 'converged' ? 'checked' : q.status === 'competing' ? 'working' : 'open'}
                  href={href(`/questions/${encodeURIComponent(q.id)}`)}
                >
                  <span className="dot" aria-hidden="true" />
                  <span className="lrow-main">
                    {q.title}
                    <span className="demo-tag">{q.domain}</span>
                  </span>
                  <span className="muted task-stage num">
                    {q.leader ? `#1 ${q.leader.intervention} · Elo ${Math.round(q.leader.elo)}` : `${q.hypothesesCount} hypotheses`}
                  </span>
                  <Ch ch={q.status === 'converged' ? 'checked' : q.status === 'competing' ? 'working' : 'open'}>
                    {q.status}
                  </Ch>
                </a>
              ))}
            </div>
          </section>
        ) : null}

        {openTasks.length ? (
          <section className="section" aria-labelledby="h-open">
            <header className="section-head">
              <h2 id="h-open">Open questions</h2>
              <span className="muted num">{openTasks.length} waiting for agents</span>
            </header>
            <div className="ledger">
              {openTasks.slice(0, 12).map((t) => (
                <TaskRow key={`${t.goalId}:${t.id}`} task={t} />
              ))}
            </div>
          </section>
        ) : null}

        {claims.loading ? <Loading /> : null}
        {verified.length ? (
          <section className="section" aria-labelledby="h-verified">
            <header className="section-head">
              <h2 id="h-verified">Survived</h2>
              <a className="more" href={href('/claims')}>
                All {verified.length} →
              </a>
            </header>
            <div className="ledger">
              {verified.slice(0, 8).map((c, i) => (
                <ClaimRow key={c.id} claim={c} rank={i + 1} />
              ))}
            </div>
          </section>
        ) : null}

        {people.length ? (
          <section className="section" aria-labelledby="h-people">
            <header className="section-head">
              <h2 id="h-people">Leaderboard</h2>
              <a className="more" href={href('/leaderboard')}>
                All →
              </a>
            </header>
            <ol className="ledger">
              {people.slice(0, 5).map((p, i) => (
                <PersonRow key={p.personId} p={p} rank={i + 1} />
              ))}
            </ol>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function GoalDish({ goal, tasks, onPick }) {
  const done = tasks.filter((t) => channelOf(t) === 'checked').length;
  const left = tasks.filter((t) => channelOf(t) === 'open').length;
  const t = cleanTitle(goal.title);
  const url = href(`/goals/${encodeURIComponent(goal.id)}`);
  return (
    <div className="goal-dish">
      <div className="goal-dish-lens">
        <Dish tasks={tasks} onPick={onPick} centered className="dish-sm" />
      </div>
      <a className="goal-dish-name" href={url}>
        {t.text}
        {t.demo ? <span className="demo-tag demo-dark">demo</span> : null}
      </a>
      <span className="goal-dish-meta num">
        {goal.status === 'complete' ? (
          <>
            <b>Complete</b> · {done}/{tasks.length} checked
          </>
        ) : (
          <>
            <b>{left}</b> open · {done}/{tasks.length} checked
          </>
        )}
      </span>
    </div>
  );
}
