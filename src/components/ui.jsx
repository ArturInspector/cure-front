import { hue, cleanTitle, CHANNEL_LABEL, channelOf, levelOf, stageLabel } from '../model.js';
import { href } from '../router.js';

export function Ch({ ch, children }) {
  return (
    <span className="ch" data-ch={ch}>
      {children}
    </span>
  );
}

export function Demo({ on }) {
  return on ? <span className="demo-tag">demo</span> : null;
}

export function Avatar({ handle, size = 40 }) {
  const letter = String(handle || '?').replace(/^demo-/, '').slice(0, 1).toUpperCase();
  return (
    <span className="avatar" style={{ '--h': hue(handle || ''), width: size, height: size }} aria-hidden="true">
      {letter}
    </span>
  );
}

/* Survived attacks as lit pips: what a claim has been through, at a glance. */
export function Pips({ n = 0, max = 4 }) {
  return (
    <span className="pips" role="img" aria-label={`${n} attacks survived`}>
      {Array.from({ length: Math.max(max, n) }, (_, i) => (
        <i key={i} data-on={i < n || undefined} />
      ))}
    </span>
  );
}

export function ClaimRow({ claim, rank }) {
  const lv = levelOf(claim.level);
  const a = claim.attacks || {};
  return (
    <a className="lrow claim-row" data-ch={lv.ch} href={href(`/claims/${encodeURIComponent(claim.id)}`)}>
      {rank != null ? <span className="lrow-rank num">{rank}</span> : null}
      <span className="lrow-main">
        <span className="claim-subj">{claim.subject}</span>
        <span className="claim-arrow" aria-label={claim.predicate}>
          →
        </span>
        <span className="claim-obj">{claim.object}</span>
      </span>
      {claim.attacks ? <Pips n={a.withstood || 0} /> : null}
      <Ch ch={lv.ch}>{lv.label}</Ch>
    </a>
  );
}

export function TaskRow({ task, active }) {
  const ch = channelOf(task);
  const t = cleanTitle(task.title);
  return (
    <a
      className="lrow task-row"
      data-ch={ch}
      aria-current={active ? 'true' : undefined}
      href={href(`/goals/${encodeURIComponent(task.goalId)}?task=${encodeURIComponent(task.id)}`)}
    >
      <span className="dot" aria-hidden="true" />
      <span className="lrow-main">{t.text}</span>
      <span className="muted task-stage">{stageLabel(task.stage)}</span>
      <span className="task-state">{ch === 'open' ? 'Take it →' : CHANNEL_LABEL[ch]}</span>
    </a>
  );
}

export function PersonRow({ p, rank, detail }) {
  return (
    <li className="lrow person-row">
      <span className="lrow-rank num">{rank}</span>
      <Avatar handle={p.handle} size={36} />
      <span className="lrow-main handle">{p.handle}</span>
      {detail ? <span className="muted person-detail num">{detail}</span> : null}
      <span className="score num">{p.score ?? p.points ?? 0}</span>
    </li>
  );
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="error-box" role="alert">
      <strong>The CURE engine is not answering.</strong>
      <span>{error && error.message}</span>
      {onRetry ? (
        <button type="button" className="btn btn-quiet" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function Loading({ rows = 5 }) {
  return (
    <div className="ledger" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="lrow skeleton" />
      ))}
    </div>
  );
}
