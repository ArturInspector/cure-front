import { useEffect, useMemo, useState } from 'react';
import { loadBoard, loadContributorStories, useApi } from '../api.js';
import { Avatar, ErrorBox, Loading } from '../components/ui.jsx';
import { buildStoriesMap, ShareCardModal } from '../contributorStory.jsx';
import { fmt } from '../model.js';
import { href } from '../router.js';

const SEEN_KEY = 'cure_seen_board_v1';

/* #/leaderboard : plain ledger, human discovery stories, clickable /u/:handle profiles, and 1-click share card. */
export default function Leaderboard({ route }) {
  const b = useApi('board', loadBoard);
  const storiesApi = useApi('board-stories', loadContributorStories);
  const hasContrib = b.data && b.data.contributors;
  const [tab, setTab] = useState('contributors');
  const [cardRow, setCardRow] = useState(null);
  const [deltas, setDeltas] = useState({});

  const which = hasContrib && tab === 'contributors' ? 'contributors' : 'redTeam';
  const rows = b.data ? b.data[which] || [] : [];
  const top = rows[0];
  const runnerUp = rows[1];

  const stories = useMemo(() => buildStoriesMap(storiesApi.data, rows), [storiesApi.data, rows]);

  const scoreOf = (r) => (r ? r.score ?? r.points ?? 0 : 0);
  const leadGap = top && runnerUp ? Math.max(0, scoreOf(top) - scoreOf(runnerUp)) : 0;
  const cardParam = route && route.query ? route.query.get('card') : null;

  useEffect(() => {
    if (!cardParam || !rows.length) return;
    const idx = rows.findIndex((r) => r.handle === cardParam);
    if (idx >= 0) setCardRow({ row: rows[idx], rank: idx + 1, which });
  }, [cardParam, rows, which]);

  useEffect(() => {
    if (!rows.length) return;
    const storageKey = `${SEEN_KEY}_${which}`;
    try {
      const prevRaw = localStorage.getItem(storageKey);
      const now = Date.now();
      const snap = {};
      rows.forEach((r, idx) => {
        snap[r.handle] = { score: scoreOf(r), rank: idx + 1 };
      });

      if (prevRaw) {
        const prev = JSON.parse(prevRaw);
        const map = {};
        rows.forEach((r, idx) => {
          const old = prev.items && prev.items[r.handle];
          if (!old) return;
          const dScore = scoreOf(r) - (old.score ?? 0);
          const dRank = (old.rank ?? idx + 1) - (idx + 1);
          if (dScore > 0 || dRank > 0) {
            map[r.handle] = { dScore: Math.max(0, dScore), dRank: Math.max(0, dRank) };
          }
        });
        setDeltas(map);
        if (now - (prev.at || 0) > 180000) {
          localStorage.setItem(storageKey, JSON.stringify({ at: now, items: snap }));
        }
      } else {
        setDeltas({});
        localStorage.setItem(storageKey, JSON.stringify({ at: now, items: snap }));
      }
    } catch {}
  }, [rows, which]);

  const summaryMoves = useMemo(() => {
    return Object.entries(deltas)
      .slice(0, 3)
      .map(([handle, d]) => {
        if (d.dRank > 0) return `${handle} ↑${d.dRank}`;
        return `${handle} +${fmt(d.dScore)}`;
      });
  }, [deltas]);

  const topStory = top ? stories[top.handle] : null;

  return (
    <div className="wrap page">
      {top ? (
        <header className="leader">
          <a className="avatar-link" href={href(`/u/${encodeURIComponent(top.handle)}`)} aria-label={top.handle}>
            <Avatar handle={top.handle} size={80} />
          </a>
          <div>
            <span className="leader-label">
              Leading{runnerUp && leadGap > 0 ? ` · +${fmt(leadGap)} ahead of #2` : ''}
            </span>
            <h1>
              <a className="leader-handle-link" href={href(`/u/${encodeURIComponent(top.handle)}`)}>
                {top.handle}
              </a>
            </h1>
            {topStory ? (
              <p className="leader-story">
                <strong>{topStory.foundLine}.</strong>{' '}
                {topStory.killedLine ? `${topStory.killedLine}. ` : ''}
                <span className="muted">{topStory.impactLine}</span>
              </p>
            ) : null}
          </div>
          <span className="leader-score num">{fmt(scoreOf(top))}</span>
        </header>
      ) : (
        <header className="page-head">
          <h1>Leaderboard</h1>
        </header>
      )}

      {summaryMoves.length > 0 ? (
        <p className="board-since num">Since last visit · {summaryMoves.join(' · ')}</p>
      ) : null}

      {hasContrib ? (
        <div className="pills" role="tablist" aria-label="Board">
          <button
            type="button"
            role="tab"
            className="pill"
            aria-selected={which === 'contributors'}
            onClick={() => setTab('contributors')}
          >
            Contributors
          </button>
          <button
            type="button"
            role="tab"
            className="pill"
            aria-selected={which === 'redTeam'}
            onClick={() => setTab('redTeam')}
          >
            Red team
          </button>
        </div>
      ) : null}

      {b.error && !b.data ? <ErrorBox error={b.error} onRetry={b.reload} /> : null}
      {b.loading ? <Loading /> : null}

      <ol className="ledger">
        {rows.map((r, i) => {
          const d = deltas[r.handle];
          const st = stories[r.handle];
          const profileHref = href(`/u/${encodeURIComponent(r.handle)}`);
          return (
            <li key={r.personId || r.handle} className="lrow person-row is-story-row">
              <span className="lrow-rank num">{i + 1}</span>
              <a className="avatar-link" href={profileHref} aria-label={r.handle}>
                <Avatar handle={r.handle} size={38} />
              </a>
              <div className="person-story-main">
                <div className="handle-line">
                  <a className="handle handle-link" href={profileHref}>
                    {r.handle}
                  </a>
                  {d && d.dRank > 0 ? <span className="delta-pill num">↑{d.dRank}</span> : null}
                  {d && !d.dRank && d.dScore > 0 ? <span className="delta-pill num">+{fmt(d.dScore)}</span> : null}
                </div>
                {st ? (
                  <p className="person-story-text">
                    <span className="story-found">{st.foundLine}</span>
                    {st.killedLine ? <span className="story-killed"> · {st.killedLine}</span> : null}
                    <span className="story-impact"> — {st.impactLine}</span>
                  </p>
                ) : null}
              </div>
              <span className="score num">{fmt(scoreOf(r))}</span>
              <button
                type="button"
                className="card-btn"
                onClick={() => setCardRow({ row: r, rank: i + 1, which, story: st })}
                aria-label={`Share card for ${r.handle}`}
              >
                Card
              </button>
            </li>
          );
        })}
      </ol>

      {b.data && !rows.length ? <p className="empty">No one on the board yet. Be the first.</p> : null}

      {cardRow ? (
        <ShareCardModal
          item={{ ...cardRow, story: stories[cardRow.row.handle] || cardRow.story }}
          total={rows.length}
          onClose={() => setCardRow(null)}
        />
      ) : null}
    </div>
  );
}
