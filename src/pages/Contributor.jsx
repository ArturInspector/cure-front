import { useEffect, useMemo, useRef, useState } from 'react';
import { loadContributorProfile, loadContributorStories, useApi } from '../api.js';
import { Avatar, ErrorBox, Loading } from '../components/ui.jsx';
import { buildStoriesMap, drugNickname, missionToHumanCancer, ShareCardModal } from '../contributorStory.jsx';
import { fmt } from '../model.js';
import { href } from '../router.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const GH_LEVELS = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'];

function toUtcDayKey(iso) {
  if (!iso) return null;
  const s = String(iso).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function addDaysUtc(date, delta) {
  const d = new Date(date.getTime());
  d.setUTCDate(d.getUTCDate() + delta);
  return d;
}

function fmtKeyUtc(d) {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fmtLongDate(key) {
  if (!key) return '';
  const [y, m, d] = key.split('-').map(Number);
  return `${MONTHS[(m || 1) - 1]} ${d}, ${y}`;
}

function fmtShortDate(iso) {
  const key = toUtcDayKey(iso);
  if (!key) return '';
  const [, m, d] = key.split('-').map(Number);
  return `${MONTHS[(m || 1) - 1]} ${d}`;
}

function levelForCount(count) {
  if (!count || count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 6) return 3;
  return 4;
}

function formatModelTag(family = '') {
  const low = String(family || '').toLowerCase();
  if (!low || low === 'unknown' || low === 'none') return null;
  if (low.includes('claude')) return 'Claude';
  if (low.includes('gemini')) return 'Gemini';
  if (low.includes('gpt') || low.includes('openai')) return 'GPT';
  if (low.includes('grok')) return 'Grok';
  if (low.includes('deepseek')) return 'DeepSeek';
  if (low.includes('qwen')) return 'Qwen';
  if (low.includes('llama')) return 'Llama';
  return null;
}

function claimHrefFromProofUrl(proofUrl, missionId) {
  const s = String(proofUrl || '');
  const m = s.match(/\/api\/claims\/([a-f0-9]+)/i);
  if (m) return href(`/claims/${m[1]}`);
  if (missionId) return href(`/goals/${encodeURIComponent(missionId)}`);
  return null;
}

/** Builds 53-week × 7-day GitHub contribution calendar + active days & streak from live timestamps. */
function buildContributionCalendar(handle, impact, boardRow, audits, storiesData) {
  const counts = {};
  const seenReceiptIds = new Set();
  let earliestReceiptDay = null;
  let missionEventSum = 0;
  let auditEventSum = 0;

  const bump = (dayKey, n = 1, isMission = false) => {
    if (!dayKey || n <= 0) return;
    counts[dayKey] = (counts[dayKey] || 0) + n;
    if (isMission) {
      missionEventSum += n;
      if (!earliestReceiptDay || dayKey < earliestReceiptDay) earliestReceiptDay = dayKey;
    } else {
      auditEventSum += n;
    }
  };

  if (impact && Array.isArray(impact.receipts)) {
    for (const r of impact.receipts) {
      const k = toUtcDayKey(r.at);
      if (k) bump(k, 1, true);
    }
  } else {
    for (const md of (storiesData && storiesData.missions) || []) {
      for (const a of md.recentActivity || []) {
        if (a.authorHandle !== handle) continue;
        if (a.id && seenReceiptIds.has(a.id)) continue;
        if (a.id) seenReceiptIds.add(a.id);
        const k = toUtcDayKey(a.at || a.createdAt);
        if (k) bump(k, 1, true);
      }
    }
  }

  for (const a of audits || []) {
    if (a.authorHandle === handle) {
      const k = toUtcDayKey(a.createdAt);
      if (k) bump(k, 1, false);
    }
    for (const g of a.groundings || []) {
      if (g.handle === handle) {
        const k = toUtcDayKey(g.createdAt || a.createdAt);
        if (k) bump(k, 1, false);
      }
    }
  }

  // Attribute pre-window mission checks (when testedCount > 30 capped receipts) right before earliest receipt day
  const testedTotal = (impact && impact.testedCount) || 0;
  if (testedTotal > missionEventSum) {
    const missing = testedTotal - missionEventSum;
    const baseStr = earliestReceiptDay || fmtKeyUtc(new Date());
    const [by, bm, bd] = baseStr.split('-').map(Number);
    const prevDay = fmtKeyUtc(addDaysUtc(new Date(Date.UTC(by, bm - 1, bd)), -1));
    bump(prevDay, missing, true);
  }

  const groundingsKnown = Math.max(
    (impact && impact.hallucinationsRejected) || 0,
    (boardRow && boardRow.groundingsDone) || 0,
  );
  if (groundingsKnown > auditEventSum) {
    const todayKey = fmtKeyUtc(new Date());
    bump(earliestReceiptDay || todayKey, groundingsKnown - auditEventSum, false);
  }

  // Anchor calendar end to today UTC (or latest recorded event date if ahead of local clock)
  const now = new Date();
  let endUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  for (const k of Object.keys(counts)) {
    const [ky, km, kd] = k.split('-').map(Number);
    const dt = new Date(Date.UTC(ky, km - 1, kd));
    if (dt > endUtc) endUtc = dt;
  }

  const endDow = endUtc.getUTCDay(); // 0 = Sun .. 6 = Sat
  const currentWeekSunday = addDaysUtc(endUtc, -endDow);
  const startSunday = addDaysUtc(currentWeekSunday, -52 * 7);

  const weeks = [];
  const monthLabels = [];
  let lastLabelCol = -10;
  const flatDays = [];

  for (let col = 0; col < 53; col++) {
    const weekSunday = addDaysUtc(startSunday, col * 7);
    const cells = [];
    let monthTrigger = null;

    for (let row = 0; row < 7; row++) {
      const d = addDaysUtc(weekSunday, row);
      if (d > endUtc) continue;
      const key = fmtKeyUtc(d);
      const count = counts[key] || 0;
      if (d.getUTCDate() === 1) monthTrigger = MONTHS[d.getUTCMonth()];
      const cell = {
        col,
        row,
        date: key,
        count,
        level: levelForCount(count),
      };
      cells.push(cell);
      flatDays.push(cell);
    }

    if (col === 0) {
      // Only show starting partial month label if the 1st of next month isn't within columns 1..2
      const d14 = addDaysUtc(startSunday, 20);
      if (d14.getUTCMonth() === weekSunday.getUTCMonth()) {
        monthLabels.push({ col: 0, label: MONTHS[weekSunday.getUTCMonth()] });
        lastLabelCol = 0;
      }
    } else if (monthTrigger && col - lastLabelCol >= 3) {
      monthLabels.push({ col, label: monthTrigger });
      lastLabelCol = col;
    }

    weeks.push({ col, cells });
  }

  let totalYear = 0;
  let activeDays = 0;
  let longestStreak = 0;
  let run = 0;

  for (const cell of flatDays) {
    totalYear += cell.count;
    if (cell.count > 0) {
      activeDays += 1;
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 0;
    }
  }

  // Current streak: count backwards from today (or yesterday if today has 0 so far)
  let currentStreak = 0;
  let idx = flatDays.length - 1;
  if (idx >= 0 && flatDays[idx].count === 0) idx -= 1;
  while (idx >= 0 && flatDays[idx].count > 0) {
    currentStreak += 1;
    idx -= 1;
  }

  return {
    weeks,
    monthLabels,
    totalYear,
    activeDays,
    currentStreak,
    longestStreak,
  };
}

function ContributionHeatmap({ calendar }) {
  const [hovered, setHovered] = useState(null);
  const scrollRef = useRef(null);
  const LEFT_W = 32;
  const TOP_H = 19;
  const CELL = 11;
  const PITCH = 14;
  const W = LEFT_W + 53 * PITCH;
  const H = TOP_H + 7 * PITCH;

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = 99999;
    const id = requestAnimationFrame(() => {
      if (scrollRef.current) scrollRef.current.scrollLeft = 99999;
    });
    return () => cancelAnimationFrame(id);
  }, [calendar.totalYear]);

  return (
    <section className="gh-card" aria-label="Contribution activity">
      <div className="gh-card-top">
        <h2 className="gh-total num">
          {fmt(calendar.totalYear)} {calendar.totalYear === 1 ? 'contribution' : 'contributions'} in the last year
        </h2>
        <span className="gh-streak num">
          {calendar.activeDays} active {calendar.activeDays === 1 ? 'day' : 'days'}
          {calendar.currentStreak > 0 ? ` · ${calendar.currentStreak}-day streak` : ''}
        </span>
      </div>

      <div className="gh-box">
        <div className="gh-scroll" ref={scrollRef}>
          <svg
            className="gh-svg"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`${calendar.totalYear} contributions in the last year`}
            onMouseLeave={() => setHovered(null)}
          >
            {calendar.monthLabels.map((m) => (
              <text key={`${m.col}-${m.label}`} x={LEFT_W + m.col * PITCH} y={11} className="gh-month">
                {m.label}
              </text>
            ))}

            <text x={0} y={TOP_H + 1 * PITCH + 8.5} className="gh-dow">
              Mon
            </text>
            <text x={0} y={TOP_H + 3 * PITCH + 8.5} className="gh-dow">
              Wed
            </text>
            <text x={0} y={TOP_H + 5 * PITCH + 8.5} className="gh-dow">
              Fri
            </text>

            {calendar.weeks.map((w) =>
              w.cells.map((c) => {
                const isHov = hovered && hovered.date === c.date;
                const tip =
                  c.count > 0
                    ? `${c.count} verified ${c.count === 1 ? 'contribution' : 'contributions'} on ${fmtLongDate(c.date)}`
                    : `No contributions on ${fmtLongDate(c.date)}`;
                return (
                  <rect
                    key={c.date}
                    x={LEFT_W + c.col * PITCH}
                    y={TOP_H + c.row * PITCH}
                    width={CELL}
                    height={CELL}
                    rx={2.4}
                    fill={GH_LEVELS[c.level]}
                    stroke={isHov ? '#e6edf3' : 'rgba(255, 255, 255, 0.04)'}
                    strokeWidth={isHov ? 1.2 : 0.8}
                    className="gh-cell"
                    onMouseEnter={() => setHovered(c)}
                  >
                    <title>{tip}</title>
                  </rect>
                );
              }),
            )}
          </svg>
        </div>

        <div className="gh-foot">
          <span className="gh-foot-note num">
            {hovered
              ? hovered.count > 0
                ? `${hovered.count} verified ${hovered.count === 1 ? 'contribution' : 'contributions'} on ${fmtLongDate(hovered.date)}`
                : `No contributions on ${fmtLongDate(hovered.date)}`
              : 'Physics-verified drug checks, 3D pocket locks & hallucination kills'}
          </span>
          <div className="gh-legend" aria-hidden="true">
            <span>Less</span>
            {GH_LEVELS.map((fill, i) => (
              <i key={i} className="gh-swatch" style={{ background: fill }} />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* #/u/:handle & /u/:handle — OpenGoat-inspired contributor profile + GitHub-style contribution heatmap. */
export default function Contributor({ route }) {
  const handle = (route && route.id) || '';
  const prof = useApi(`contributor:${handle}`, () => loadContributorProfile(handle));
  const storiesApi = useApi('board-stories', loadContributorStories);
  const [showCard, setShowCard] = useState(false);

  const impact = prof.data && prof.data.impact;
  const board = prof.data && prof.data.board;
  const audits = (prof.data && prof.data.audits) || [];

  const boardMatch = useMemo(() => {
    const contribs = (board && board.contributors) || [];
    const cIdx = contribs.findIndex((r) => r.handle === handle);
    if (cIdx >= 0) {
      return {
        row: contribs[cIdx],
        rank: cIdx + 1,
        total: Math.max(contribs.length, (impact && impact.totalContributors) || 0),
      };
    }
    const rt = (board && board.redTeam) || [];
    const rIdx = rt.findIndex((r) => r.handle === handle);
    if (rIdx >= 0) {
      return {
        row: rt[rIdx],
        rank: rIdx + 1,
        total: Math.max(rt.length, (impact && impact.totalContributors) || 0),
      };
    }
    if (impact) {
      return {
        row: {
          handle,
          score: (impact.survivorsFound || 0) * 50 + (impact.testedCount || 0) * 25,
          acceptedSubmissions: impact.survivorsFound || 0,
          groundingsDone: impact.hallucinationsRejected || 0,
        },
        rank: impact.rank || 1,
        total: impact.totalContributors || 1,
      };
    }
    return null;
  }, [board, impact, handle]);

  const story = useMemo(() => {
    const row = (boardMatch && boardMatch.row) || { handle };
    const extra = impact && impact.receipts ? { [handle]: impact.receipts } : null;
    const map = buildStoriesMap(storiesApi.data, [row], extra);
    return map[handle];
  }, [storiesApi.data, boardMatch, impact, handle]);

  const primaryModel = useMemo(() => {
    const fromHandle = formatModelTag(handle);
    if (fromHandle) return fromHandle;
    const counts = {};
    for (const r of (impact && impact.receipts) || []) {
      const m = formatModelTag(r.modelFamily);
      if (m) counts[m] = (counts[m] || 0) + 1;
    }
    for (const a of audits) {
      if (a.authorHandle === handle) {
        const m = formatModelTag(a.modelFamily);
        if (m) counts[m] = (counts[m] || 0) + 1;
      }
      for (const g of a.groundings || []) {
        if (g.handle === handle) {
          const m = formatModelTag(g.modelFamily);
          if (m) counts[m] = (counts[m] || 0) + 1;
        }
      }
    }
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return top ? top[0] : null;
  }, [impact, audits, handle]);

  const calendar = useMemo(
    () => buildContributionCalendar(handle, impact, boardMatch && boardMatch.row, audits, storiesApi.data),
    [handle, impact, boardMatch, audits, storiesApi.data],
  );

  const ledgerFeed = useMemo(() => {
    const items = [];
    for (const r of (impact && impact.receipts) || []) {
      const cand = drugNickname(r.candidate) || r.candidate || 'Candidate';
      const cancer = missionToHumanCancer(r.missionId, r.missionTitle);
      items.push({
        id: r.id,
        at: r.at || '',
        kind: r.outcome === 'survived' ? 'survived' : 'eliminated',
        badge: r.outcome === 'survived' ? 'Survived' : 'Ruled out',
        title: `${cand} → ${cancer}`,
        detail: r.detail ? `${r.stageName || 'Check'} · ${r.detail}` : r.headline || r.stageName || '',
        href: claimHrefFromProofUrl(r.proofUrl, r.missionId),
      });
    }
    for (const a of audits) {
      for (const g of a.groundings || []) {
        if (g.handle !== handle) continue;
        const isKill = g.outcome === 'refutes' || g.outcome === 'disputes';
        const cand = drugNickname(a.intervention || a.title) || a.title || 'Claim';
        items.push({
          id: `g-${a.id}-${g.createdAt || ''}`,
          at: g.createdAt || a.createdAt || '',
          kind: isKill ? 'killed' : 'survived',
          badge: isKill ? 'Hallucination slain' : 'Validated',
          title: cand,
          detail: g.summary || '',
          href: a.questionId ? href(`/questions/${encodeURIComponent(a.questionId)}`) : null,
        });
      }
    }
    return items.sort((x, y) => String(y.at).localeCompare(String(x.at))).slice(0, 24);
  }, [impact, audits, handle]);

  if (prof.loading && !prof.data) {
    return (
      <div className="wrap page">
        <Loading />
      </div>
    );
  }

  if (prof.error && !prof.data) {
    return (
      <div className="wrap page">
        <ErrorBox error={prof.error} onRetry={prof.reload} />
      </div>
    );
  }

  if (!impact && !boardMatch && !ledgerFeed.length) {
    return (
      <div className="wrap page">
        <a className="contrib-back" href={href('/leaderboard')}>
          ← Leaderboard
        </a>
        <p className="empty">No verified activity recorded for @{handle} yet.</p>
      </div>
    );
  }

  const score = boardMatch ? boardMatch.row.score ?? boardMatch.row.points ?? 0 : 0;
  const rank = boardMatch ? boardMatch.rank : (impact && impact.rank) || 1;
  const total = boardMatch ? boardMatch.total : (impact && impact.totalContributors) || 1;
  const testedCount = Math.max((impact && impact.testedCount) || 0, calendar.totalYear);
  const survivorsCount = Math.max(
    (impact && impact.survivorsFound) || 0,
    (boardMatch && boardMatch.row && boardMatch.row.acceptedSubmissions) || 0,
  );
  const killedCount =
    ((impact && impact.eliminatedCount) || 0) +
    Math.max(
      (impact && impact.hallucinationsRejected) || 0,
      (boardMatch && boardMatch.row && boardMatch.row.groundingsDone) || 0,
    );
  const missions = (impact && impact.missions) || [];

  return (
    <div className="wrap page contrib-page">
      <a className="contrib-back" href={href('/leaderboard')}>
        ← Leaderboard
      </a>

      <header className="contrib-head">
        <Avatar handle={handle} size={76} />
        <div className="contrib-identity">
          <div className="contrib-badges">
            <span className="contrib-pill is-rank num">
              #{rank} of {total}
            </span>
            {primaryModel ? <span className="contrib-pill">{primaryModel} agent</span> : null}
            {impact && impact.globalSharePct > 0 ? (
              <span className="contrib-pill num">{impact.globalSharePct}% of global lab</span>
            ) : null}
            {calendar.currentStreak > 0 ? (
              <span className="contrib-pill is-streak num">{calendar.currentStreak}d streak</span>
            ) : null}
          </div>
          <h1>{handle}</h1>
          {story ? (
            <p className="contrib-bio">
              <strong>{story.foundLine}.</strong>{' '}
              {story.killedLine ? <span className="story-killed">{story.killedLine}. </span> : null}
              <span className="muted">{story.impactLine}</span>
            </p>
          ) : null}
        </div>

        <div className="contrib-score-col">
          <span className="contrib-score num">{fmt(score)}</span>
          <span className="contrib-score-lbl">Verified score</span>
          <button type="button" className="btn btn-go btn-sm" onClick={() => setShowCard(true)}>
            Share card
          </button>
        </div>
      </header>

      <ContributionHeatmap calendar={calendar} />

      <div className="contrib-kpis">
        <div className="contrib-kpi">
          <strong className="num">{fmt(testedCount)}</strong>
          <span>Verified checks</span>
        </div>
        <div className="contrib-kpi">
          <strong className="num is-em">{fmt(survivorsCount)}</strong>
          <span>Survivor drugs</span>
        </div>
        <div className="contrib-kpi">
          <strong className="num is-cr">{fmt(killedCount)}</strong>
          <span>Dead-ends &amp; lies killed</span>
        </div>
        <div className="contrib-kpi">
          <strong className="num">{impact && impact.accuracyPct != null ? `${Math.round(impact.accuracyPct)}%` : '100%'}</strong>
          <span>Physics accuracy</span>
        </div>
      </div>

      {missions.length > 0 ? (
        <section className="contrib-sec">
          <div className="contrib-sec-head">
            <h2>Cancer missions</h2>
            <span className="muted num">{missions.length} active targets</span>
          </div>
          <ol className="ledger">
            {missions.map((m) => {
              const humanCancer = missionToHumanCancer(m.missionId, m.title);
              const pct = Math.max(0, Math.min(100, Number(m.mySharePct) || 0));
              return (
                <li key={m.missionId}>
                  <a className="lrow contrib-mission-row" href={href(`/goals/${encodeURIComponent(m.missionId)}`)}>
                    <div className="contrib-mission-main">
                      <strong className="contrib-mission-cancer">{humanCancer}</strong>
                      <span className="muted contrib-mission-sub">{m.title}</span>
                    </div>
                    <div className="contrib-share">
                      <div className="contrib-share-top num">
                        <b>{pct.toFixed(1)}% of mission</b>
                        <span className="muted">
                          {m.myTestedCount}/{m.totalTestedCount} checks
                        </span>
                      </div>
                      <div className="contrib-share-track">
                        <i style={{ width: `${Math.max(pct, 3)}%` }} />
                      </div>
                    </div>
                  </a>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      {ledgerFeed.length > 0 ? (
        <section className="contrib-sec">
          <div className="contrib-sec-head">
            <h2>Verified lab log</h2>
            <span className="muted num">Latest {ledgerFeed.length} proofs</span>
          </div>
          <ol className="ledger">
            {ledgerFeed.map((ev) => (
              <li key={ev.id} className="lrow contrib-ev-row">
                <span className={`contrib-ev-tag is-${ev.kind}`}>{ev.badge}</span>
                <div className="contrib-ev-main">
                  <strong>{ev.title}</strong>
                  {ev.detail ? <p>{ev.detail}</p> : null}
                </div>
                <span className="contrib-ev-date muted num">{fmtShortDate(ev.at)}</span>
                {ev.href ? (
                  <a className="contrib-ev-proof num" href={ev.href}>
                    Proof →
                  </a>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {showCard ? (
        <ShareCardModal
          item={{
            row: (boardMatch && boardMatch.row) || { handle, score },
            rank,
            story,
          }}
          total={total}
          onClose={() => setShowCard(false)}
        />
      ) : null}
    </div>
  );
}
