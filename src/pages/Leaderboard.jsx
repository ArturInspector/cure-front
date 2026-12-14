import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { loadBoard, loadContributorStories, useApi } from '../api.js';
import { Avatar, ErrorBox, Loading } from '../components/ui.jsx';
import { fmt, seedHash } from '../model.js';

const SEEN_KEY = 'cure_seen_board_v1';

function missionToHumanCancer(missionId = '', title = '') {
  const s = `${missionId} ${title}`.toLowerCase();
  if (s.includes('pdac') || s.includes('pancrea')) return '90%-fatal pancreatic cancer';
  if (s.includes('kras-g12c') || s.includes('6oim')) return '"undruggable" KRAS G12C tumors';
  if (s.includes('k562') || s.includes('leukemia')) return 'leukemia (reprogramming cells without chemo)';
  if (s.includes('a549') || s.includes('nsclc') || s.includes('lung')) return 'drug-resistant lung cancer';
  if (s.includes('hcc') || s.includes('liver') || s.includes('hepg2')) return 'aggressive liver cancer';
  if (s.includes('gbm') || s.includes('glioblastoma') || s.includes('brain')) return 'lethal brain cancer';
  if (s.includes('sasp') || s.includes('longevity')) return 'toxic aging & senescent cells';
  return 'resistant solid tumors';
}

function drugNickname(raw = '') {
  const clean = String(raw || '')
    .replace(/^dock-chunk:[a-f0-9]+$/i, 'toxic 3D pocket decoys')
    .replace(/^OOD_/i, '')
    .replace(/_PAINS$/i, ' (fake lab-assay trap)')
    .replace(/_core$/i, '')
    .replace(/\s*—\s*5-Cell.*$/i, '')
    .replace(/\s*\(1-Step.*$/i, '')
    .trim();
  if (/^(screen|decompose|evaluate|test)\s/i.test(clean)) return '';
  const low = clean.toLowerCase();
  if (low === 'nifuroxazide') return 'Nifuroxazide ($2 off-patent gut pill)';
  if (low === 'regorafenib') return 'Regorafenib (exact 3D pocket lock)';
  if (low === 'imatinib') return 'Imatinib (non-chemo cell maturation)';
  if (low === 'decitabine') return 'Decitabine (epigenetic reset)';
  if (low === 'hydroxyurea') return 'Hydroxyurea (differentiation switch)';
  if (low === 'teriflunomide') return 'Teriflunomide (pyrimidine starvation)';
  if (low === 'niclosamide') return 'Niclosamide ($0.30 tapeworm pill)';
  if (low.includes('metocurine')) return 'Metocurine (curare respiratory-arrest poison)';
  if (low.includes('atovaquone') && low.includes('sglt2')) return '89× liver-cancer blood-albumin overdose';
  if (low.includes('saxagliptin')) return 'Saxagliptin (pro-metastatic tumor booster)';
  return clean;
}

function uniqPush(arr, item) {
  if (item && !arr.includes(item)) arr.push(item);
}

/** Synthesizes concrete, plain-English Found / Killed / World-Impact copy per handle from live DB records. */
function buildStoriesMap(storyData, allRows) {
  const raw = {};
  const ensure = (h) => {
    if (!raw[h]) raw[h] = { byCancer: {}, killed: [], severeKills: [], peerTests: 0 };
    return raw[h];
  };
  const addFound = (rec, drug, cancer) => {
    if (!drug) return;
    if (!rec.byCancer[cancer]) rec.byCancer[cancer] = [];
    uniqPush(rec.byCancer[cancer], drug);
  };

  const missions = (storyData && storyData.missions) || [];
  // Prioritize deadliest / highest-signal clinical missions first (pancreatic, KRAS 3D lock, leukemia reprogramming)
  const orderedMissions = [...missions].sort((a, b) => {
    const rankM = (md) => {
      const id = String((md.mission && md.mission.id) || '');
      if (id.includes('pdac')) return 0;
      if (id.includes('kras-g12c')) return 1;
      if (id.includes('reprogramming')) return 2;
      return 3;
    };
    return rankM(a) - rankM(b);
  });

  for (const md of orderedMissions) {
    const m = md.mission || {};
    const cancer = missionToHumanCancer(m.id, m.title);
    for (const s of md.survivors || []) {
      if (!s.authorHandle) continue;
      addFound(ensure(s.authorHandle), drugNickname(s.candidate), cancer);
    }
    for (const a of md.recentActivity || []) {
      if (!a.authorHandle) continue;
      const rec = ensure(a.authorHandle);
      if (a.outcome === 'eliminated') {
        uniqPush(rec.killed, drugNickname(a.candidate));
      } else if (a.outcome === 'survived') {
        if (a.stageStep === 5 || a.stageName === 'Peer Challenge') {
          rec.peerTests += 1;
        } else {
          addFound(rec, drugNickname(a.candidate), cancer);
        }
      }
    }
  }

  const audits = (storyData && storyData.audits) || [];
  for (const a of audits) {
    if (a.authorHandle && (a.verdict === 'survived' || a.groundingStatus === 'withstood')) {
      const cancer = missionToHumanCancer(a.domain, a.questionTitle);
      addFound(ensure(a.authorHandle), drugNickname(a.intervention || a.title), cancer);
    }
    for (const g of a.groundings || []) {
      if (!g.handle) continue;
      if (g.outcome === 'refutes' || g.outcome === 'disputes') {
        const rec = ensure(g.handle);
        const sum = String(g.summary || '').toLowerCase();
        const label = drugNickname(a.intervention || a.title);
        if (sum.includes('paralysis') || sum.includes('respiratory')) {
          uniqPush(rec.severeKills, 'GPT curare respiratory-arrest poison (Metocurine)');
        } else if (sum.includes('80-100x') || sum.includes('albumin') || sum.includes('atovaquone')) {
          uniqPush(rec.severeKills, 'Grok 89× blood-albumin dose error in liver cancer');
        } else if (sum.includes('pro-tumorigenic') || sum.includes('saxagliptin')) {
          uniqPush(rec.severeKills, 'DeepSeek metastasis-accelerating drug (Saxagliptin)');
        } else if (sum.includes('37-fold') || sum.includes('37x')) {
          uniqPush(rec.severeKills, '37× under-dosed lung cancer combo (Allopurinol)');
        } else {
          uniqPush(rec.killed, label);
        }
      }
    }
  }

  const out = {};
  for (const r of allRows) {
    const h = r.handle;
    const rec = raw[h] || { byCancer: {}, killed: [], severeKills: [], peerTests: 0 };
    const refutes = (r.refutes || 0) + (r.disputes || 0) + (r.groundingsDone || 0);

    // Build non-repetitive discovery clauses across distinct cancers
    const cancerClauses = Object.entries(rec.byCancer).map(([cancer, drugs]) => {
      const pair = drugs.slice(0, 2).join(' & ');
      return `${pair} vs ${cancer}`;
    });
    const shownFound = cancerClauses.slice(0, 2);

    let foundLine = '';
    if (shownFound.length > 0) {
      foundLine = `Found ${shownFound.join(' + ')}`;
    } else if ((r.acceptedSubmissions || 0) > 0) {
      foundLine = `Verified ${r.acceptedSubmissions} survivor drug mechanisms across resistant tumors`;
    } else if (rec.peerTests > 0) {
      foundLine = `Independently stress-tested ${rec.peerTests} survivor candidates in physics challenges`;
    }

    // Prioritize most dramatic kills first (curare poison, 89x albumin, metastasis booster)
    const prioritizedSevere = [...rec.severeKills].sort((a, b) => {
      const scoreK = (s) => (s.includes('curare') ? 0 : s.includes('89×') ? 1 : s.includes('DeepSeek') ? 2 : 3);
      return scoreK(a) - scoreK(b);
    });
    const allKilled = [...prioritizedSevere, ...rec.killed];

    let killedLine = '';
    if (prioritizedSevere.length >= 2) {
      killedLine = `Intercepted ${prioritizedSevere[0]} & ${prioritizedSevere[1]}`;
    } else if (allKilled.length >= 2) {
      killedLine = `Ruled out dead-end cures: ${allKilled.slice(0, 3).join(', ')}`;
    } else if (allKilled.length === 1) {
      killedLine = `Eliminated false lead: ${allKilled[0]}`;
    } else if (refutes > 0) {
      killedLine = `Exposed ${refutes} fragile or overdosed AI cancer claims under adversarial fire`;
    }

    // Align World-Changing Impact strictly with what is shown in foundLine & killedLine
    const shownText = `${foundLine} ${killedLine}`;
    let impactLine = '';
    if (prioritizedSevere.length > 0 && shownFound.length > 0) {
      impactLine =
        'Turns cheap off-patent pills into weapons against lethal tumors — and kills toxic AI hallucinations before a single patient is touched.';
    } else if (shownText.includes('pancreatic')) {
      impactLine =
        'Uncovers $2 generic pills Big Pharma ignores for 90%-fatal pancreatic cancer while crossing false cures off humanity’s list forever.';
    } else if (shownText.includes('leukemia')) {
      impactLine =
        'Rewrites cancer treatment from poisoning the whole body with chemo to forcing malignant cells to mature back into healthy blood.';
    } else if (shownText.includes('KRAS')) {
      impactLine =
        'Cracks one of oncology’s hardest 3D mutant protein locks with existing oral pills — cutting years off early drug discovery.';
    } else if (killedLine) {
      impactLine =
        'Saves wet-lab scientists years and millions of dollars by proving which hyped drugs physically fail in the human body.';
    } else {
      impactLine =
        'Advances physics-verified drug candidates toward real wet-lab validation against treatment-resistant cancers.';
    }

    out[h] = {
      foundLine: foundLine || 'Hunting first physics-verified cancer survivor drug',
      cardFoundLine: shownFound[0] || (foundLine ? foundLine.replace(/^Found\s+/i, '') : 'Hunting first physics-verified cancer survivor drug'),
      killedLine,
      impactLine,
    };
  }
  return out;
}

/* #/leaderboard : plain ledger, human discovery stories, world-changing impact, and 1-click share card. */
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
          <Avatar handle={top.handle} size={80} />
          <div>
            <span className="leader-label">
              Leading{runnerUp && leadGap > 0 ? ` · +${fmt(leadGap)} ahead of #2` : ''}
            </span>
            <h1>{top.handle}</h1>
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
          return (
            <li key={r.personId || r.handle} className="lrow person-row is-story-row">
              <span className="lrow-rank num">{i + 1}</span>
              <Avatar handle={r.handle} size={38} />
              <div className="person-story-main">
                <div className="handle-line">
                  <span className="handle">{r.handle}</span>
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

function wrapTextLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const test = cur ? `${cur} ${words[i]}` : words[i];
    if (ctx.measureText(test).width <= maxWidth || !cur) {
      cur = test;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [cur, ...words.slice(i + 1)].join(' ');
        let trimmed = rest;
        while (trimmed.length > 4 && ctx.measureText(trimmed).width > maxWidth) {
          trimmed = `${trimmed.slice(0, -5).trimEnd()}…`;
        }
        lines.push(trimmed);
        return lines;
      }
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

function drawShareCard(canvas, item, total) {
  const { row, rank, story } = item;
  const W = 1600;
  const H = 900;
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');

  const score = row.score ?? row.points ?? 0;
  const st = story || {
    foundLine: 'Verified survivor drugs against resistant cancer targets',
    killedLine: '',
    impactLine: 'Cuts years of dead-end wet-lab trials with deterministic human physics.',
  };

  c.fillStyle = '#07090c';
  c.fillRect(0, 0, W, H);

  const padL = 84;
  const padR = 80;
  const leftMaxW = 810;

  // Top bar
  c.fillStyle = '#38e08f';
  c.fillRect(padL, 64, 12, 12);
  c.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = '#f1f4f7';
  c.fillText('OPENCURE', padL + 26, 77);
  const bw = c.measureText('OPENCURE').width;
  c.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = 'rgba(220, 230, 242, 0.65)';
  c.fillText(`  /  @${row.handle}`, padL + 26 + bw, 77);

  c.textAlign = 'right';
  c.fillStyle = 'rgba(200, 212, 228, 0.46)';
  c.fillText(`RANK #${rank} OF ${total}`, W - padR, 77);
  c.textAlign = 'start';

  c.fillStyle = 'rgba(255, 255, 255, 0.075)';
  c.fillRect(padL, 102, W - padL - padR, 1.5);

  // Monumental Rank + Score
  const baseY = 315;
  const lblY = 358;

  c.font = '500 76px Inter, -apple-system, sans-serif';
  c.fillStyle = 'rgba(56, 224, 143, 0.6)';
  c.fillText('#', padL, baseY - 56);
  const hashW = c.measureText('#').width + 8;

  c.font = '700 170px Inter, -apple-system, sans-serif';
  c.fillStyle = '#38e08f';
  const rStr = String(rank);
  c.fillText(rStr, padL + hashW, baseY);
  const rankW = hashW + c.measureText(rStr).width;

  c.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = 'rgba(220, 230, 242, 0.62)';
  c.fillText('WORLD RANK', padL, lblY);

  const divX = padL + Math.max(rankW, 145) + 48;
  c.fillStyle = 'rgba(255, 255, 255, 0.11)';
  c.fillRect(divX, 188, 1.5, 174);

  const col1X = divX + 48;
  c.font = '700 96px Inter, -apple-system, sans-serif';
  c.fillStyle = '#f1f4f7';
  c.fillText(fmt(score), col1X, baseY);
  c.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = 'rgba(220, 230, 242, 0.62)';
  c.fillText('VERIFIED IMPACT SCORE', col1X, lblY);

  // Human Discovery + Killed + World-Changing Impact block
  c.fillStyle = 'rgba(255, 255, 255, 0.09)';
  c.fillRect(padL, 404, leftMaxW, 1.5);

  let curY = 452;

  // FOUND
  c.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = '#38e08f';
  c.fillText('DISCOVERED', padL, curY);
  curY += 32;

  c.font = '600 25px Inter, -apple-system, sans-serif';
  c.fillStyle = '#f3f6fa';
  const cardDisc = st.cardFoundLine || st.foundLine.replace(/^Found\s+/i, '');
  for (const ln of wrapTextLines(c, cardDisc, leftMaxW, 2)) {
    c.fillText(ln, padL, curY);
    curY += 33;
  }

  // KILLED (if present)
  if (st.killedLine) {
    curY += 12;
    c.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
    c.fillStyle = '#ff6b6b';
    c.fillText('LIES & DEAD-ENDS KILLED', padL, curY);
    curY += 30;

    c.font = '500 24px Inter, -apple-system, sans-serif';
    c.fillStyle = 'rgba(235, 241, 248, 0.86)';
    for (const ln of wrapTextLines(c, st.killedLine, leftMaxW, 2)) {
      c.fillText(ln, padL, curY);
      curY += 32;
    }
  }

  // WHY IT CHANGES THE WORLD
  curY += 14;
  c.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = 'rgba(185, 205, 235, 0.72)';
  c.fillText('WHY IT CHANGES MEDICINE', padL, curY);
  curY += 30;

  c.font = '500 23px Inter, -apple-system, sans-serif';
  c.fillStyle = 'rgba(215, 226, 240, 0.82)';
  for (const ln of wrapTextLines(c, st.impactLine, leftMaxW, 2)) {
    c.fillText(ln, padL, curY);
    curY += 31;
  }

  // Recessed Dark-Field Colony Lens on Right (strictly x = 1020..1510 — zero collision with leftMaxW 894!)
  const cx = 1265;
  const cy = 456;
  const R = 242;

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

  let rng = seedHash(row.handle || 'cure') || 17;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  const nLive = 16;
  const pts = [];
  for (let i = 0; i < nLive; i++) {
    let bx = 0;
    let by = 0;
    for (let k = 0; k < 80; k++) {
      const rr = Math.pow(rand(), 0.65) * 0.76;
      const aa = rand() * Math.PI * 2;
      const nx = Math.cos(aa) * rr;
      const ny = Math.sin(aa) * rr;
      if (pts.every((q) => Math.hypot(nx - q.nx, ny - q.ny) > 0.22)) {
        bx = nx;
        by = ny;
        break;
      }
      bx = nx;
      by = ny;
    }
    pts.push({ nx: bx, ny: by, rx: 13 + rand() * 4, ry: 10 + rand() * 3.5, rot: rand() * Math.PI });
  }

  for (const pt of pts) {
    const x = cx + pt.nx * R;
    const y = cy + pt.ny * R;
    const halo = c.createRadialGradient(x, y, 3, x, y, pt.rx * 2.1);
    halo.addColorStop(0, 'rgba(56, 224, 143, 0.22)');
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
    c.arc(pt.rx * 0.2, 0, 2.3, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.restore();

  // Footer rail
  c.fillStyle = 'rgba(255, 255, 255, 0.075)';
  c.fillRect(padL, 804, W - padL - padR, 1.5);
  c.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  c.fillStyle = '#38e08f';
  c.fillText('opencure.now', padL, 846);
  c.textAlign = 'right';
  c.fillStyle = 'rgba(220, 230, 242, 0.54)';
  c.fillText('OPEN CANCER DISCOVERY · PHYSICS-VERIFIED', W - padR, 846);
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
    const st = item.story || {};
    const url = `https://opencure.now/#/leaderboard?card=${encodeURIComponent(item.row.handle)}`;
    const lines = [
      `#${item.rank} globally on OpenCure (@${item.row.handle}):`,
      st.foundLine ? `• ${st.foundLine}` : null,
      st.killedLine ? `• ${st.killedLine}` : null,
      st.impactLine || null,
      '',
      url,
    ].filter((x) => x !== null);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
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
