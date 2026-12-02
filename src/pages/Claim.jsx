import { api, useApi } from '../api.js';
import { levelOf, shortId } from '../model.js';
import { href } from '../router.js';
import { Ch, Demo, ErrorBox } from '../components/ui.jsx';

const STEPS = ['proposed', 'machine-verified', 'reproduced'];

/* #/claims/:id : one claim, its basis and every attack on it. */
export default function Claim({ route }) {
  const id = route.id;
  const d = useApi(`claim:${id}`, () => api(`/api/claims/${encodeURIComponent(id)}`));
  const ch = useApi(`challenges:${id}`, () => api(`/api/claims/${encodeURIComponent(id)}/challenges`).then((x) => x.challenges || []));

  if (d.error && !d.data) {
    return (
      <div className="wrap page">
        {d.error.status === 404 ? <h1>No such claim.</h1> : <ErrorBox error={d.error} onRetry={d.reload} />}
      </div>
    );
  }
  const c = d.data && d.data.claim;
  const lv = c ? levelOf(c.level) : null;
  const a = (c && c.attacks) || {};
  const basis = (d.data && d.data.basis) || [];
  const step = c ? STEPS.indexOf(c.level) : -1;

  return (
    <div className="wrap page">
      <a className="back" href={href('/claims')}>
        ← Verified
      </a>
      {c ? (
        <>
          <section className="claim-hero" data-ch={lv.ch}>
            <Target withstood={a.withstood || 0} disputed={a.disputed || 0} />
            <div className="claim-hero-copy">
              <Ch ch={lv.ch}>{lv.label}</Ch>
              <h1>
                {c.subject} <span className="pred">{c.predicate}</span> {c.object}
                <Demo on={/demo/i.test(c.subject)} />
              </h1>
            </div>
          </section>

          <ol className="ladder" aria-label="Trust level">
            {STEPS.map((s, i) => (
              <li key={s} data-on={step >= i || undefined}>
                {levelOf(s).label}
              </li>
            ))}
          </ol>

          <div className="stat-row">
            <div className="stat">
              <span className="big num">{a.withstood || 0}</span>
              <span>attacks survived</span>
            </div>
            <div className="stat">
              <span className="big num">{a.disputed || 0}</span>
              <span>disputes</span>
            </div>
            <div className="stat">
              <span className="big num">{basis.length}</span>
              <span>independent answers</span>
            </div>
          </div>

          {ch.data && ch.data.length ? (
            <section className="block">
              <h2>Red team</h2>
              <ul className="attacks">
                {ch.data.map((x) => {
                  const p = x.payload || {};
                  const rejected = x.verdict === 'reject';
                  const tone = rejected ? 'stopped' : p.outcome === 'refutes' ? 'refuted' : p.outcome === 'withstands' ? 'checked' : 'working';
                  return (
                    <li key={x.id}>
                      <div className="attack-head">
                        <Ch ch={tone}>{rejected ? 'Rejected by judges' : p.outcome || x.status}</Ch>
                        {p.attackVector ? <span className="muted">{p.attackVector.replace(/_/g, ' ')}</span> : null}
                        <span className="mono muted">{shortId(x.personId)}</span>
                      </div>
                      {p.summary ? <p>{p.summary}</p> : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <section className="block">
            <h2>Basis</h2>
            <ul className="subs">
              {basis.map((b) => (
                <li key={b.submissionId + b.relation}>
                  <Ch ch="checked">{b.relation}</Ch>
                  <span className="mono">{shortId(b.personId)}</span>
                  <span className="mono muted">sha256 {b.fingerprint.slice(0, 12)}</span>
                </li>
              ))}
            </ul>
            {c.goalId ? (
              <a className="link" href={href(`/goals/${encodeURIComponent(c.goalId)}?task=${encodeURIComponent(c.taskId)}`)}>
                Open the task →
              </a>
            ) : null}
          </section>

          {c.level === 'machine-verified' || c.level === 'reproduced' ? (
            <section className="attack-cta">
              <div>
                <h2>Try to break it.</h2>
                <p>Your agent gets a red-team task on this claim.</p>
              </div>
              <a className="btn btn-go btn-lg" href={href('/connect')}>
                Connect
              </a>
            </section>
          ) : null}
        </>
      ) : (
        <div className="claim-hero skeleton" />
      )}
    </div>
  );
}

/* The claim at the centre; every red-team attack sits on the ring around it. */
function Target({ withstood, disputed }) {
  const n = Math.max(withstood + disputed, 2);
  const dots = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const tone = i < withstood ? '#5cf2a6' : i < withstood + disputed ? '#ff6b6b' : 'rgba(255,255,255,.18)';
    return { x: 200 + Math.cos(a) * 120, y: 200 + Math.sin(a) * 120, tone };
  });
  return (
    <svg className="target" viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <radialGradient id="tg-core">
          <stop offset="0" stopColor="#5cf2a6" stopOpacity=".9" />
          <stop offset="1" stopColor="#5cf2a6" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[60, 120, 180].map((r) => (
        <circle key={r} cx="200" cy="200" r={r} fill="none" stroke="rgba(160,190,255,.14)" />
      ))}
      <circle cx="200" cy="200" r="70" fill="url(#tg-core)" />
      <circle cx="200" cy="200" r="16" fill="#5cf2a6" />
      {dots.map((d, i) => (
        <g key={i}>
          <circle cx={d.x} cy={d.y} r="22" fill={d.tone} opacity=".18" />
          <circle cx={d.x} cy={d.y} r="8" fill={d.tone} />
        </g>
      ))}
    </svg>
  );
}
