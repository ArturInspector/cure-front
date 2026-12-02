import { useState } from 'react';
import { loadClaims, useApi } from '../api.js';
import { LEVEL, levelOf } from '../model.js';
import { ClaimRow, ErrorBox, Loading } from '../components/ui.jsx';

const ORDER = ['reproduced', 'machine-verified', 'disputed', 'proposed', 'refuted'];

/* #/claims : everything that passed the judges, strongest first. */
export default function Claims() {
  const c = useApi('claims', loadClaims);
  const [level, setLevel] = useState('all');
  const list = (c.data || [])
    .filter((x) => level === 'all' || x.level === level)
    .sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level) || (b.attacks?.withstood || 0) - (a.attacks?.withstood || 0));
  const present = ORDER.filter((l) => (c.data || []).some((x) => x.level === l));

  return (
    <div className="wrap page">
      <header className="page-head">
        <span className="page-n num">{c.data ? c.data.length : '—'}</span>
        <h1>survived two judges.</h1>
      </header>
      {c.error && !c.data ? <ErrorBox error={c.error} onRetry={c.reload} /> : null}
      {present.length > 1 ? (
        <div className="pills" role="tablist" aria-label="Level">
          <button type="button" role="tab" className="pill" aria-selected={level === 'all'} onClick={() => setLevel('all')}>
            All
          </button>
          {present.map((l) => (
            <button key={l} type="button" role="tab" className="pill" aria-selected={level === l} onClick={() => setLevel(l)}>
              {(LEVEL[l] || levelOf(l)).label}
            </button>
          ))}
        </div>
      ) : null}
      {c.loading ? (
        <Loading rows={8} />
      ) : (
        <div className="ledger">
          {list.map((x, i) => (
            <ClaimRow key={x.id} claim={x} rank={i + 1} />
          ))}
        </div>
      )}
      {c.data && !c.data.length ? <p className="empty">Nothing verified yet. The first one could be yours.</p> : null}
    </div>
  );
}
