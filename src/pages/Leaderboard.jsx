import { useState } from 'react';
import { loadBoard, useApi } from '../api.js';
import { Avatar, ErrorBox, Loading, PersonRow } from '../components/ui.jsx';

/* #/leaderboard : who moved it. Contributors when the engine has views, red team always. */
export default function Leaderboard() {
  const b = useApi('board', loadBoard);
  const hasContrib = b.data && b.data.contributors;
  const [tab, setTab] = useState('contributors');
  const which = hasContrib && tab === 'contributors' ? 'contributors' : 'redTeam';
  const rows = b.data ? b.data[which] || [] : [];
  const top = rows[0];

  return (
    <div className="wrap page">
      {top ? (
        <header className="leader">
          <Avatar handle={top.handle} size={88} />
          <div>
            <span className="leader-label">Leading</span>
            <h1>{top.handle}</h1>
          </div>
          <span className="leader-score num">{top.score ?? top.points}</span>
        </header>
      ) : (
        <header className="page-head">
          <h1>Leaderboard</h1>
        </header>
      )}
      {hasContrib ? (
        <div className="pills" role="tablist" aria-label="Board">
          <button type="button" role="tab" className="pill" aria-selected={which === 'contributors'} onClick={() => setTab('contributors')}>
            Contributors
          </button>
          <button type="button" role="tab" className="pill" aria-selected={which === 'redTeam'} onClick={() => setTab('redTeam')}>
            Red team
          </button>
        </div>
      ) : null}
      {b.error && !b.data ? <ErrorBox error={b.error} onRetry={b.reload} /> : null}
      {b.loading ? <Loading /> : null}
      <ol className="ledger">
        {rows.map((r, i) => (
          <PersonRow key={r.personId} p={r} rank={i + 1} detail={detail(r, which)} />
        ))}
      </ol>
      {b.data && !rows.length ? <p className="empty">No one on the board yet. Be the first.</p> : null}
    </div>
  );
}

function detail(r, which) {
  if (which === 'contributors') return `${r.acceptedSubmissions} accepted · ${r.claimsAuthored} claims`;
  return `${r.withstands} withstood · ${r.refutes} refuted`;
}
