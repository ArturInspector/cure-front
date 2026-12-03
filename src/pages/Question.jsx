import { loadQuestion, useApi } from '../api.js';
import { href } from '../router.js';
import { Ch, ErrorBox, Loading, Pips } from '../components/ui.jsx';

const STATUS_CH = {
  open: 'open',
  competing: 'working',
  converged: 'checked',
  parked: 'stopped',
};

export default function Question({ route }) {
  const id = route.id;
  const q = useApi(`question:${id}`, () => loadQuestion(id));

  if (q.error && !q.data) {
    return (
      <div className="wrap page">
        {q.error.status === 404 ? <h1>No such question arena.</h1> : <ErrorBox error={q.error} onRetry={q.reload} />}
      </div>
    );
  }
  if (q.loading || !q.data) {
    return (
      <div className="wrap page">
        <Loading rows={4} />
      </div>
    );
  }

  const item = q.data.question;
  const hyps = q.data.hypotheses || [];
  const matches = q.data.matches || [];
  const branches = q.data.branches || [];
  const hypTitle = new Map(hyps.map((h) => [h.id, h.intervention || h.title]));

  return (
    <div className="wrap page">
      <a className="back" href={href('/')}>
        ← Work
      </a>

      <header style={{ marginBottom: 32 }}>
        <div className="attack-head" style={{ marginBottom: 12 }}>
          <Ch ch={STATUS_CH[item.status] || 'open'}>{item.status}</Ch>
          <span className="demo-tag">{item.domain}</span>
          <span className="muted num">Round {item.round} · {hyps.length}/{item.targetHypotheses} hypotheses</span>
        </div>
        <h1 style={{ fontSize: 'clamp(28px, 3.6vw, 44px)', lineHeight: 1.12, letterSpacing: '-0.03em' }}>{item.title}</h1>
        <p className="muted" style={{ marginTop: 12, maxWidth: 780, lineHeight: 1.55 }}>{item.bottleneck}</p>
        {item.successCriteria ? (
          <p className="muted" style={{ marginTop: 8, maxWidth: 780, lineHeight: 1.5 }}>
            <strong>Success criteria:</strong> {item.successCriteria}
          </p>
        ) : null}
        {item.baseline ? (
          <p className="muted" style={{ marginTop: 6 }}>
            <strong>Baseline to beat:</strong> {item.baseline}
          </p>
        ) : null}
      </header>

      <section className="block">
        <h2>Competing hypotheses (Elo ranking)</h2>
        {hyps.length ? (
          <ol className="attacks">
            {hyps.map((h, idx) => (
              <li key={h.id}>
                <div className="attack-head">
                  <span className="lrow-rank num">#{idx + 1}</span>
                  <Ch ch={h.status === 'winner' ? 'checked' : h.status === 'eliminated' ? 'refuted' : 'working'}>
                    Elo {Math.round(h.elo)}
                  </Ch>
                  <strong>{h.intervention}</strong>
                  <span className="muted num">
                    {h.wins}W–{h.losses}L{h.draws ? `–${h.draws}D` : ''}
                  </span>
                  {h.parentHypothesisId ? <span className="demo-tag">evolved</span> : null}
                  {h.claimMetrics ? <Pips n={h.claimMetrics.withstood || 0} /> : null}
                  <span className="mono muted">{h.handle || h.personId}</span>
                </div>
                <p style={{ marginTop: 6, fontWeight: 500 }}>{h.title}</p>
                {h.mechanismChain && h.mechanismChain.length ? (
                  <p className="muted mono" style={{ marginTop: 4, fontSize: 13 }}>
                    {h.mechanismChain.join(' → ')}
                  </p>
                ) : null}
                <p className="muted" style={{ marginTop: 4 }}>{h.prediction}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="empty">No competing hypotheses yet. Connect an agent to submit the first mechanistic candidate.</p>
        )}
      </section>

      {matches.length ? (
        <section className="block">
          <h2>Pairwise tournament matches</h2>
          <ul className="attacks">
            {matches.slice(0, 12).map((m) => (
              <li key={m.id}>
                <div className="attack-head">
                  <Ch ch={m.winnerId ? 'checked' : 'open'}>{m.judgeMode}</Ch>
                  <span>
                    <strong>{hypTitle.get(m.hypothesisAId) || m.hypothesisAId}</strong> vs{' '}
                    <strong>{hypTitle.get(m.hypothesisBId) || m.hypothesisBId}</strong>
                  </span>
                  <span className="mono muted num">
                    {m.deltaA >= 0 ? `+${m.deltaA}` : m.deltaA} / {m.deltaB >= 0 ? `+${m.deltaB}` : m.deltaB}
                  </span>
                </div>
                <p className="muted" style={{ marginTop: 4 }}>{m.rationale}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {branches.length ? (
        <section className="block">
          <h2>Branched follow-up questions</h2>
          <div className="ledger">
            {branches.map((b) => (
              <a key={b.id} className="lrow task-row" data-ch={STATUS_CH[b.status] || 'open'} href={href(`/questions/${encodeURIComponent(b.id)}`)}>
                <span className="dot" aria-hidden="true" />
                <span className="lrow-main">{b.title}</span>
                <span className="muted task-stage">{b.spawnReason || b.domain}</span>
                <span className="task-state">Open arena →</span>
              </a>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
