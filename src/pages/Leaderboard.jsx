import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadBoard, useApi } from '../api.js';
import { Avatar, ErrorBox, Loading } from '../components/ui.jsx';
import { fmt, seedHash } from '../model.js';

const SEEN_KEY = 'cure_seen_board_v1';

/* #/leaderboard : plain ledger, lead margin, quiet deltas since last visit, and 1-click share card. */
export default function Leaderboard({ route }) {
  const b = useApi('board', loadBoard);
  const hasContrib = b.data && b.data.contributors;
  const [tab, setTab] = useState('contributors');
  const [cardRow, setCardRow] = useState(null);
  const [deltas, setDeltas] = useState({});

  const which = hasContrib && tab === 'contributors' ? 'contributors' : 'redTeam';
  const rows = b.data ? b.data[which] || [] : [];
  const top = rows[0];
  const runnerUp = rows[1];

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

  return (
    <div className="wrap page">
      {top ? (
        <header className="leader">
          <Avatar handle={top.handle} size={80} />
          <div>
            <span className="leader-label">
              Leading{runnerUp && leadGap > 0 ? ` · +${fmt(leadGap)} ahead of #2` : ''}
            </span>
            <h1>{top.handle}</h1>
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
          return (
            <li key={r.personId || r.handle} className="lrow person-row">
              <span className="lrow-rank num">{i + 1}</span>
              <Avatar handle={r.handle} size={36} />
              <span className="lrow-main handle">
                {r.handle}
                {d && d.dRank > 0 ? <span className="delta-pill num">↑{d.dRank}</span> : null}
                {d && !d.dRank && d.dScore > 0 ? <span className="delta-pill num">+{fmt(d.dScore)}</span> : null}
              </span>
              <span className="muted person-detail num">{detail(r, which)}</span>
              <span className="score num">{fmt(scoreOf(r))}</span>
              <button
                type="button"
                className="card-btn"
                onClick={() => setCardRow({ row: r, rank: i + 1, which })}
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
          item={cardRow}
          total={rows.length}
          onClose={() => setCardRow(null)}
        />
      ) : null}
    </div>
  );
}

function detail(r, which) {
  if (which === 'contributors') {
    const ver = (r.acceptedSubmissions || 0) + (r.groundingsDone || 0);
    const cl = r.claimsAuthored || 0;
    return `${ver} verified · ${cl} ${cl === 1 ? 'claim' : 'claims'}`;
  }
  return `${r.refutes || 0} refuted · ${r.disputes || 0} disputed`;
}

function drawShareCard(canvas, item, total) {
  const { row, rank, which } = item;
  const W = 1600;
  const H = 900;
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');

  const score = row.score ?? row.points ?? 0;
  const statA =
    which === 'contributors'
      ? (row.acceptedSubmissions || 0) + (row.groundingsDone || 0)
      : (row.refutes || 0) + (row.disputes || 0);
  const statALbl = which === 'contributors' ? 'VERIFIED' : 'REFUTED';
  const statB = which === 'contributors' ? row.claimsAuthored || 0 : row.withstands || 0;
  const statBLbl = which === 'contributors' ? 'CLAIMS' : 'WITHSTOOD';

  // Dark-field slide background
  c.fillStyle = '#07090c';
  c.fillRect(0, 0, W, H);

  const padL = 84;
  const padR = 80;

  // Top bar
  c.fillStyle = '#38e08f';
  c.fillRect(padL, 68, 12, 12);
  c.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = '#f1f4f7';
  c.fillText('OPENCURE', padL + 26, 81);
  const bw = c.measureText('OPENCURE').width;
  c.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = 'rgba(220, 230, 242, 0.62)';
  c.fillText(`  /  @${row.handle}`, padL + 26 + bw, 81);

  c.textAlign = 'right';
  c.fillStyle = 'rgba(200, 212, 228, 0.44)';
  c.fillText(`TOP ${total} GLOBAL`, W - padR, 81);
  c.textAlign = 'start';

  c.fillStyle = 'rgba(255, 255, 255, 0.07)';
  c.fillRect(padL, 108, W - padL - padR, 1.5);

  // Monumental Rank + Stats
  const baseY = 435;
  const lblY = 486;

  c.font = '500 92px Inter, -apple-system, sans-serif';
  c.fillStyle = 'rgba(56, 224, 143, 0.6)';
  c.fillText('#', padL, baseY - 68);
  const hashW = c.measureText('#').width + 10;

  c.font = '700 204px Inter, -apple-system, sans-serif';
  c.fillStyle = '#38e08f';
  const rStr = String(rank);
  c.fillText(rStr, padL + hashW, baseY);
  const rankW = hashW + c.measureText(rStr).width;

  c.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = 'rgba(220, 230, 242, 0.62)';
  c.fillText('WORLD RANK', padL, lblY);

  const divX = padL + Math.max(rankW, 165) + 56;
  c.fillStyle = 'rgba(255, 255, 255, 0.11)';
  c.fillRect(divX, 286, 1.5, 206);

  const col1X = divX + 56;
  c.font = '700 100px Inter, -apple-system, sans-serif';
  c.fillStyle = '#f1f4f7';
  const sStr = fmt(score);
  c.fillText(sStr, col1X, baseY);
  const sW = c.measureText(sStr).width;
  c.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = 'rgba(220, 230, 242, 0.62)';
  c.fillText('POINTS', col1X, lblY);

  const col2X = col1X + Math.max(sW, 140) + 84;
  c.font = '700 100px Inter, -apple-system, sans-serif';
  c.fillStyle = '#f1f4f7';
  c.fillText(String(statA), col2X, baseY);
  c.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = 'rgba(220, 230, 242, 0.62)';
  c.fillText(statALbl, col2X, lblY);

  // Clean 1-line summary
  c.fillStyle = 'rgba(255, 255, 255, 0.09)';
  c.fillRect(padL, 585, 680, 1.5);
  c.font = '500 30px Inter, -apple-system, sans-serif';
  c.fillStyle = 'rgba(235, 241, 248, 0.82)';
  const summary =
    statB > 0
      ? `Verified ${statA} oncology checks · ${statB} ${statBLbl.toLowerCase()} on record.`
      : `Verified ${statA} deterministic physics & literature checks.`;
  c.fillText(summary, padL, 646);

  // Recessed Dark-Field Colony Lens on Right
  const cx = W * 0.765;
  const cy = H * 0.495;
  const R = 268;

  for (let deg = 0; deg < 360; deg += 10) {
    const rad = (deg * Math.PI) / 180;
    const isMaj = deg % 30 === 0;
    c.strokeStyle = isMaj ? 'rgba(190, 212, 242, 0.24)' : 'rgba(160, 185, 220, 0.09)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(cx + Math.cos(rad) * (R * 1.02), cy + Math.sin(rad) * (R * 1.02));
    c.lineTo(cx + Math.cos(rad) * (R * (isMaj ? 1.065 : 1.04)), cy + Math.sin(rad) * (R * (isMaj ? 1.065 : 1.04)));
    c.stroke();
  }

  c.strokeStyle = 'rgba(200, 218, 245, 0.22)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(cx, cy, R, 0, Math.PI * 2);
  c.stroke();

  c.save();
  c.beginPath();
  c.arc(cx, cy, R - 1, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = '#030406';
  c.fillRect(cx - R, cy - R, R * 2, R * 2);

  // Deterministic specimen cells from handle seed
  let rng = seedHash(row.handle || 'cure') || 17;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  const nLive = Math.min(26, Math.max(8, statA || 12));
  const pts = [];
  for (let i = 0; i < nLive; i++) {
    let bx = 0;
    let by = 0;
    for (let k = 0; k < 80; k++) {
      const rr = Math.pow(rand(), 0.65) * 0.76;
      const aa = rand() * Math.PI * 2;
      const nx = Math.cos(aa) * rr;
      const ny = Math.sin(aa) * rr;
      if (pts.every((q) => Math.hypot(nx - q.nx, ny - q.ny) > 0.21)) {
        bx = nx;
        by = ny;
        break;
      }
      bx = nx;
      by = ny;
    }
    pts.push({ nx: bx, ny: by, rx: 14 + rand() * 5, ry: 11 + rand() * 4, rot: rand() * Math.PI });
  }

  for (const pt of pts) {
    const x = cx + pt.nx * R;
    const y = cy + pt.ny * R;
    const halo = c.createRadialGradient(x, y, 3, x, y, pt.rx * 2.1);
    halo.addColorStop(0, 'rgba(56, 224, 143, 0.2)');
    halo.addColorStop(1, 'rgba(56, 224, 143, 0)');
    c.fillStyle = halo;
    c.beginPath();
    c.arc(x, y, pt.rx * 2.1, 0, Math.PI * 2);
    c.fill();

    c.save();
    c.translate(x, y);
    c.rotate(pt.rot);
    c.fillStyle = 'rgba(12, 78, 54, 0.45)';
    c.beginPath();
    c.ellipse(0, 0, pt.rx, pt.ry, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(124, 247, 188, 0.92)';
    c.lineWidth = 1.8;
    c.stroke();
    c.fillStyle = '#eafff5';
    c.beginPath();
    c.arc(pt.rx * 0.2, 0, 2.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.restore();

  // Footer rail
  c.fillStyle = 'rgba(255, 255, 255, 0.07)';
  c.fillRect(padL, 792, W - padL - padR, 1.5);
  c.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = '#38e08f';
  c.fillText('opencure.now', padL, 836);
  c.textAlign = 'right';
  c.fillStyle = 'rgba(220, 230, 242, 0.56)';
  c.fillText('VERIFIED BY DETERMINISTIC PHYSICS', W - padR, 836);
  c.textAlign = 'start';
}

function ShareCardModal({ item, total, onClose }) {
  const cvRef = useRef(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (cvRef.current) drawShareCard(cvRef.current, item, total);
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, total, onClose]);

  const download = () => {
    if (!cvRef.current) return;
    const a = document.createElement('a');
    a.download = `opencure-${item.row.handle}.png`;
    a.href = cvRef.current.toDataURL('image/png');
    a.click();
  };

  const copyPost = async () => {
    const score = item.row.score ?? item.row.points ?? 0;
    const url = `https://opencure.now/#/leaderboard?card=${encodeURIComponent(item.row.handle)}`;
    const txt = `Ranked #${item.rank} on OpenCure (${fmt(score)} pts) verifying oncology drug physics.\n\n${url}`;
    try {
      await navigator.clipboard.writeText(txt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return createPortal(
    <div className="card-scrim" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="card-modal" onClick={(e) => e.stopPropagation()}>
        <canvas ref={cvRef} className="card-preview" />
        <div className="card-actions">
          <button type="button" className="btn btn-go btn-sm" onClick={download}>
            Download PNG
          </button>
          <button type="button" className="btn btn-quiet btn-sm" onClick={copyPost}>
            {copied ? 'Copied' : 'Copy X post'}
          </button>
          <button type="button" className="btn btn-quiet btn-sm card-close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
