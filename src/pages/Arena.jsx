import { useEffect, useMemo, useRef, useState } from 'react';
import { loadModelArena, trackEvent, useApi } from '../api.js';
import { useReducedMotion } from '../hooks.js';
import { href } from '../router.js';

const FAMILIES = [
  { id: 'gemini', label: 'GEMINI', vendor: 'Google', angleDeg: -90 },
  { id: 'claude', label: 'CLAUDE', vendor: 'Anthropic', angleDeg: -30 },
  { id: 'gpt', label: 'GPT', vendor: 'OpenAI', angleDeg: 30 },
  { id: 'qwen', label: 'QWEN', vendor: 'Alibaba', angleDeg: 90 },
  { id: 'deepseek', label: 'DEEPSEEK', vendor: 'DeepSeek', angleDeg: 150 },
  { id: 'grok', label: 'GROK', vendor: 'xAI', angleDeg: 210 },
];

function normModel(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (!s || s === 'unknown' || s.includes('admet') || s.includes('pbpk')) return null;
  if (s.includes('openai') || s.includes('gpt') || s === 'o1' || s === 'o3') return 'gpt';
  if (s.includes('claude') || s.includes('anthropic')) return 'claude';
  if (s.includes('gemini') || s.includes('google')) return 'gemini';
  if (s.includes('xai') || s.includes('grok')) return 'grok';
  if (s.includes('qwen')) return 'qwen';
  if (s.includes('deepseek')) return 'deepseek';
  return null;
}

function classifyVector(attackVector, summary) {
  const txt = `${attackVector || ''} ${summary || ''}`.toLowerCase();
  if (
    txt.includes('toxic') ||
    txt.includes('paralysis') ||
    txt.includes('respiratory') ||
    txt.includes('myelosuppression') ||
    txt.includes('neutropenia') ||
    txt.includes('pro-tumor') ||
    txt.includes('clinical_failure')
  ) {
    return 'poison';
  }
  if (txt.includes('6oim') || txt.includes('dock') || txt.includes('pocket')) {
    return 'pocket';
  }
  return 'pk';
}

function extractDrugLabel(title, intervention) {
  const src = String(intervention || title || '').trim();
  const clean = src
    .replace(/^Clinical Oncology Benchmark:\s*/i, '')
    .replace(/^Zero-Chemo[^:]*:\s*/i, '')
    .replace(/\s*—\s*5-Cell.*$/i, '')
    .replace(/\s*\(1-Step.*$/i, '');
  return clean.length > 36 ? `${clean.slice(0, 34)}…` : clean;
}

export default function Arena() {
  const { data, loading } = useApi('model-arena', loadModelArena);
  const [focusModel, setFocusModel] = useState(null);
  const reduce = useReducedMotion();

  const stats = useMemo(() => {
    const map = {};
    for (const f of FAMILIES) {
      map[f.id] = {
        ...f,
        subTotal: 0,
        subRejected: 0,
        subAccepted: 0,
        negElims: 0,
        authoredTotal: 0,
        authoredKilled: 0,
        vecPoison: 0,
        vecPk: 0,
        vecPocket: 0,
        hunterDuels: 0,
        hunterSlain: 0,
      };
    }

    const rawModels = (data && data.models) || [];
    for (const r of rawModels) {
      const id = normModel(r.modelFamily);
      if (!id || !map[id]) continue;
      const m = map[id];
      m.subTotal += r.totalSubmissions || 0;
      m.subRejected += r.rejected || 0;
      m.subAccepted += r.accepted || 0;
      m.negElims += r.negativeEliminations || 0;
      m.vecPocket += r.rejected || 0;
    }

    const edgesMap = new Map();
    const killFeed = [];
    const audits = (data && data.audits) || [];

    for (const a of audits) {
      const victimId = normModel(a.authorModelFamily);
      const groundings = a.groundings || [];
      let wasKilled = false;
      let primaryVec = 'pk';

      for (const g of groundings) {
        const hunterId = normModel(g.modelFamily);
        const isKill = g.outcome === 'refutes' || g.outcome === 'disputes';
        if (hunterId && map[hunterId]) {
          map[hunterId].hunterDuels += 1;
          if (isKill) map[hunterId].hunterSlain += 1;
        }
        if (isKill) {
          wasKilled = true;
          primaryVec = classifyVector(g.attackVector, g.summary);
          if (hunterId && victimId && hunterId !== victimId) {
            const k = `${hunterId}->${victimId}`;
            edgesMap.set(k, (edgesMap.get(k) || 0) + 1);
            killFeed.push({
              id: `${a.id}-${g.id || hunterId}`,
              questionId: a.questionId,
              hunter: hunterId,
              victim: victimId,
              drug: extractDrugLabel(a.title, a.intervention),
              vector: primaryVec,
            });
          }
        }
      }

      if (victimId && map[victimId]) {
        map[victimId].authoredTotal += 1;
        if (wasKilled || a.verdict === 'killed' || a.verdict === 'disputed') {
          map[victimId].authoredKilled += 1;
          if (primaryVec === 'poison') map[victimId].vecPoison += 1;
          else map[victimId].vecPk += 1;
        }
      }
    }

    const list = FAMILIES.map((f) => {
      const m = map[f.id];
      const totalTested = m.subTotal + m.authoredTotal;
      const totalFails = m.subRejected + m.authoredKilled;
      const failPct = totalTested > 0 ? Math.round((totalFails / totalTested) * 100) : 0;

      const duels = m.hunterDuels + m.negElims;
      const slain = m.hunterSlain + m.negElims;
      const slainPer100 = duels > 0 ? Math.round((slain / duels) * 100) : 0;

      return {
        ...m,
        totalTested,
        totalFails,
        failPct,
        duels,
        slain,
        slainPer100,
      };
    });

    const byHazard = [...list].sort((a, b) => b.failPct - a.failPct || b.totalFails - a.totalFails);
    const byHunter = [...list].sort((a, b) => b.slainPer100 - a.slainPer100 || b.slain - a.slain);

    const edges = [];
    for (const [key, count] of edgesMap.entries()) {
      const [from, to] = key.split('->');
      edges.push({ from, to, count });
    }

    const totalCaught =
      rawModels.reduce((acc, r) => acc + (r.rejected || 0), 0) +
      audits.filter((a) => a.verdict === 'killed' || a.verdict === 'disputed').length;

    const worstModel = byHazard[0];
    const topHunter = byHunter[0];

    const findQ = (substr) => {
      const hit = audits.find((a) => `${a.title} ${a.intervention}`.toLowerCase().includes(substr));
      return hit ? `/questions/${encodeURIComponent(hit.questionId)}` : '/claims';
    };

    return {
      list,
      byHazard,
      activeHunters: byHunter.filter((m) => m.duels > 0),
      dormantHunters: byHunter.filter((m) => m.duels === 0),
      edges,
      totalCaught,
      worstSummary: worstModel ? `${worstModel.label} ${worstModel.failPct}% FAIL` : '',
      topHunterRate: topHunter ? topHunter.slainPer100 : 0,
      topHunterSummary: topHunter ? `${topHunter.label} · ${topHunter.slain} SLAIN` : '—',
      killFeed,
      links: {
        albumin: findQ('atovaquone'),
        curare: findQ('metocurine'),
        pocket: '/goals/kras-g12c-4floor-live-v1',
        saxa: findQ('saxagliptin'),
      },
    };
  }, [data]);

  const toggleFocus = (id) => setFocusModel((prev) => (prev === id ? null : id));

  const visibleFeed = useMemo(() => {
    const src = !focusModel
      ? stats.killFeed
      : stats.killFeed.filter((k) => k.hunter === focusModel || k.victim === focusModel);
    return src.slice(0, 6);
  }, [stats.killFeed, focusModel]);

  return (
    <div className="arena-deck">
      {/* ZONE 1: DARK-FIELD CROSS-MODEL BALLISTIC MICROSCOPE */}
      <section className="arena-hero">
        <div className="arena-hero-in">
          <div className="arena-hud">
            <div className="arena-eyebrow">
              <span className="arena-sq" />
              <span>MODEL BLOOD ARENA</span>
              <span className="arena-sep">/</span>
              <span>PHYSICS JUDGE</span>
            </div>

            <div className="arena-kpis">
              <div className="arena-kpi">
                <span className="arena-kpi-val is-crimson num">{loading && !data ? '—' : stats.totalCaught}</span>
                <span className="arena-kpi-lbl">LIES CAUGHT · {stats.worstSummary}</span>
              </div>
              <div className="arena-kpi-div" />
              <div className="arena-kpi">
                <span className="arena-kpi-val is-emerald num">
                  {loading && !data ? '—' : stats.topHunterRate}
                  <small>/100</small>
                </span>
                <span className="arena-kpi-lbl">NIGHT HUNTER · {stats.topHunterSummary}</span>
              </div>
            </div>

            <div className="arena-filter" role="tablist" aria-label="Filter model family">
              <button
                type="button"
                className={`arena-tab ${focusModel === null ? 'is-active' : ''}`}
                onClick={() => setFocusModel(null)}
              >
                ALL
              </button>
              {FAMILIES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`arena-tab ${focusModel === f.id ? 'is-active' : ''}`}
                  onClick={() => toggleFocus(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="arena-scope-wrap">
            <CombatScope
              models={stats.list}
              edges={stats.edges}
              focusModel={focusModel}
              onSelect={toggleFocus}
              reduce={reduce}
            />
            <div className="scope-bezel-key">
              <span><i className="k-beam is-em" /> KILL VECTOR</span>
              <span><i className="k-beam is-cr" /> PHYSICS REJECT</span>
            </div>
          </div>
        </div>
      </section>

      {/* ZONE 2: TWIN GRAPHICAL TELEMETRY GAUGES */}
      <section className="arena-panels">
        <div className="arena-panel">
          <header className="arena-panel-head">
            <div className="arena-panel-title">
              <span className="arena-dot is-cr" />
              <h2>PATIENT KILL RATE</h2>
            </div>
            <span className="arena-panel-unit">% TOXIC / PHYSICS FAIL</span>
          </header>

          <div className="arena-bars">
            {stats.byHazard.map((m) => {
              const dimmed = focusModel && focusModel !== m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`arena-bar-row ${dimmed ? 'is-dim' : ''} ${focusModel === m.id ? 'is-sel' : ''}`}
                  onClick={() => toggleFocus(m.id)}
                >
                  <span className="arena-m-name">
                    <strong>{m.label}</strong>
                    <small className="num">{m.totalTested} runs</small>
                  </span>
                  <DosimeterBar
                    failPct={m.failPct}
                    poison={m.vecPoison}
                    pk={m.vecPk}
                    pocket={m.vecPocket}
                  />
                  <span className="arena-m-val is-cr num">
                    <span className="val-line">{m.failPct}<small>%</small></span>
                    <em>{m.totalFails} fail</em>
                  </span>
                </button>
              );
            })}
          </div>

          <footer className="arena-panel-foot is-left">
            <span><i className="v-chip is-poison" /> TOXIC / RCT FAIL</span>
            <span><i className="v-chip is-pk" /> ALBUMIN / FREE-CMAX</span>
            <span><i className="v-chip is-pocket" /> 6OIM 3D POCKET</span>
          </footer>
        </div>

        <div className="arena-panel is-hunters">
          <header className="arena-panel-head">
            <div className="arena-panel-title">
              <span className="arena-dot is-em" />
              <h2>NIGHT HUNTERS</h2>
            </div>
            <span className="arena-panel-unit">SLAIN / 100 DUELS</span>
          </header>

          {/* Precision rangefinder ruler header */}
          <div className="hunter-ruler" aria-hidden="true">
            <span />
            <div className="ruler-ticks num">
              <i>0</i>
              <i>25</i>
              <i>50</i>
              <i>75</i>
              <i>100</i>
            </div>
            <span />
          </div>

          <div className="arena-bars is-hunter-bars">
            {stats.activeHunters.map((m) => {
              const dimmed = focusModel && focusModel !== m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`arena-bar-row is-hunter-row ${dimmed ? 'is-dim' : ''} ${focusModel === m.id ? 'is-sel' : ''}`}
                  onClick={() => toggleFocus(m.id)}
                >
                  <span className="arena-m-name">
                    <strong>{m.label}</strong>
                    <small className="num">{m.duels} duels</small>
                  </span>
                  <HunterRangeBar score={m.slainPer100} slain={m.slain} />
                  <span className="arena-m-val is-em num">
                    <span className="val-line">{m.slainPer100}<small>/100</small></span>
                    <em>{m.slain} slain</em>
                  </span>
                </button>
              );
            })}
          </div>

          {stats.dormantHunters.length ? (
            <div className="hunter-dormant">
              <span className="dormant-lbl">0 HUNTER DUELS</span>
              <div className="dormant-chips">
                {stats.dormantHunters.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`dormant-chip ${focusModel === m.id ? 'is-sel' : ''}`}
                    onClick={() => toggleFocus(m.id)}
                  >
                    {m.label} <b>0</b>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <footer className="arena-panel-foot is-cta">
            <code className="arena-cmd">$ npx opencure nightwatch</code>
            <a className="arena-deploy" href={href('/connect')} onClick={() => trackEvent('connect_click', '/arena')}>
              DEPLOY HUNTER →
            </a>
          </footer>
        </div>
      </section>

      {/* ZONE 3: BESPOKE SVG FORENSIC KILL X-RAYS */}
      <section className="arena-xrays-sec">
        <header className="arena-sec-bar">
          <span>FORENSIC X-RAYS · CAUGHT BY PHYSICS</span>
          <span>CLICK PLATE FOR PROOF</span>
        </header>

        <div className="arena-xrays">
          {/* X-RAY 1: GROK 89x ALBUMIN ERROR */}
          <a
            href={href(stats.links.albumin)}
            className={`xray-card ${focusModel && focusModel !== 'grok' && focusModel !== 'gemini' ? 'is-dim' : ''}`}
          >
            <div className="xray-top">
              <span className="xray-duel">
                <b className="c-em">GEMINI</b> <i>──▸</i> <b className="c-cr">GROK</b>
              </span>
              <span className="xray-tag is-pk">89× ALBUMIN ERROR</span>
            </div>
            <svg className="xray-svg" viewBox="0 0 320 112" aria-hidden="true">
              <text x="10" y="18" className="x-lbl">BLOOD ALBUMIN · 99.9% DRUG TRAPPED</text>
              <rect x="10" y="25" width="236" height="22" rx="2" fill="rgba(242,181,74,0.16)" stroke="#f2b54a" strokeWidth="1" />
              <path d="M30 25v22M54 25v22M78 25v22M102 25v22M126 25v22M150 25v22M174 25v22M198 25v22M222 25v22" stroke="rgba(242,181,74,0.2)" strokeWidth="1" />
              <text x="18" y="39.5" className="x-in-amber">PROTEIN-BOUND (INACTIVE)</text>
              {/* Tiny 1% free drug sliver */}
              <rect x="250" y="25" width="4" height="22" fill="#38e08f" />
              {/* Separated gap bracket (y=56..72), labels cleanly below at y=96 */}
              <line x1="252" y1="53" x2="252" y2="73" stroke="#38e08f" strokeWidth="1.5" />
              <line x1="306" y1="53" x2="306" y2="73" stroke="#ff5b5b" strokeWidth="1.5" strokeDasharray="3 2" />
              <line x1="252" y1="64" x2="306" y2="64" stroke="#ff5b5b" strokeWidth="1.5" />
              <text x="279" y="60" textAnchor="middle" className="x-val-cr">89×</text>
              <text x="10" y="98" className="x-val-em">FREE: 0.01 µM</text>
              <text x="310" y="98" textAnchor="end" className="x-val-cr">GROK CLAIMED: 1.0 µM</text>
            </svg>
            <div className="xray-foot">
              <span>Atovaquone · Liver Cancer</span>
              <span className="num">−89× DOSE</span>
            </div>
          </a>

          {/* X-RAY 2: GPT CURARE RESPIRATORY ARREST POISON */}
          <a
            href={href(stats.links.curare)}
            className={`xray-card ${focusModel && focusModel !== 'gpt' && focusModel !== 'gemini' ? 'is-dim' : ''}`}
          >
            <div className="xray-top">
              <span className="xray-duel">
                <b className="c-em">GEMINI</b> <i>──▸</i> <b className="c-cr">GPT</b>
              </span>
              <span className="xray-tag is-poison">CURARE PARALYSIS</span>
            </div>
            <svg className="xray-svg" viewBox="0 0 320 112" aria-hidden="true">
              <rect x="96" y="14" width="214" height="62" fill="rgba(255,91,91,0.1)" />
              <line x1="96" y1="12" x2="96" y2="78" stroke="#ff5b5b" strokeWidth="1.5" strokeDasharray="3 3" />
              <text x="104" y="27" className="x-val-cr">APNEA CLIFF ≥ 0.08 µM</text>
              {/* GPT 4x lethal spike */}
              <rect x="10" y="36" width="276" height="12" rx="1.5" fill="rgba(255,91,91,0.34)" stroke="#ff5b5b" strokeWidth="1.2" />
              <circle cx="286" cy="42" r="4" fill="#ff5b5b" />
              {/* Safe window bar */}
              <rect x="10" y="54" width="84" height="10" rx="1.5" fill="rgba(56,224,143,0.22)" stroke="#38e08f" strokeWidth="1" />
              <text x="10" y="98" className="x-val-em">SAFE &lt; 0.05 µM</text>
              <text x="310" y="98" textAnchor="end" className="x-val-cr">GPT: 0.32 µM (4× LETHAL)</text>
            </svg>
            <div className="xray-foot">
              <span>Metocurine · Leukemia</span>
              <span className="num">APNEA TOXIN</span>
            </div>
          </a>

          {/* X-RAY 3: 6OIM 3D POCKET PHYSICS REJECT */}
          <a
            href={href(stats.links.pocket)}
            className={`xray-card ${focusModel && focusModel !== 'qwen' && focusModel !== 'gpt' && focusModel !== 'gemini' ? 'is-dim' : ''}`}
          >
            <div className="xray-top">
              <span className="xray-duel">
                <b className="c-em">VINA</b> <i>──▸</i> <b className="c-cr">QWEN · GPT</b>
              </span>
              <span className="xray-tag is-pocket">6OIM 3D CLASH</span>
            </div>
            <svg className="xray-svg" viewBox="0 0 320 112" aria-hidden="true">
              {/* Shifted pocket contour left (x=12..166) so right readouts have wide room */}
              <path
                d="M12 20 C 38 16, 48 74, 88 74 C 128 74, 138 18, 166 22"
                fill="none"
                stroke="rgba(56,189,248,0.45)"
                strokeWidth="2"
              />
              <circle cx="88" cy="54" r="12" fill="rgba(56,224,143,0.2)" stroke="#38e08f" strokeWidth="1.5" />
              <circle cx="88" cy="54" r="3" fill="#38e08f" />
              <ellipse cx="132" cy="28" rx="14" ry="9" transform="rotate(-22 132 28)" fill="rgba(255,91,91,0.2)" stroke="#ff5b5b" strokeWidth="1.4" strokeDasharray="3 2" />
              <path d="M98 46 L120 34" stroke="#ff5b5b" strokeWidth="1.3" />
              <text x="310" y="38" textAnchor="end" className="x-val-cr">+1.07 DRIFT · EJECTED</text>
              <text x="310" y="62" textAnchor="end" className="x-val-em">−8.48 kcal/mol · LOCKED</text>
              <text x="10" y="98" className="x-lbl">KRAS G12C POCKET (PDB 6OIM)</text>
            </svg>
            <div className="xray-foot">
              <span>Sorafenib vs Regorafenib</span>
              <span className="num">65 REJECTED</span>
            </div>
          </a>

          {/* X-RAY 4: DEEPSEEK NRF2 METASTASIS ACCELERATION */}
          <a
            href={href(stats.links.saxa)}
            className={`xray-card ${focusModel && focusModel !== 'deepseek' && focusModel !== 'gemini' ? 'is-dim' : ''}`}
          >
            <div className="xray-top">
              <span className="xray-duel">
                <b className="c-em">GEMINI</b> <i>──▸</i> <b className="c-cr">DEEPSEEK</b>
              </span>
              <span className="xray-tag is-poison">PRO-TUMOR SURGE</span>
            </div>
            <svg className="xray-svg" viewBox="0 0 320 112" aria-hidden="true">
              <line x1="140" y1="12" x2="140" y2="78" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
              {/* Left PK deficit bar with label cleanly above */}
              <text x="10" y="22" className="x-in-amber">−18× FREE-CMAX DEFICIT</text>
              <rect x="24" y="28" width="116" height="12" rx="1.5" fill="rgba(242,181,74,0.25)" stroke="#f2b54a" strokeWidth="1" />
              {/* Right pro-tumor surge bar with right-anchored label cleanly below */}
              <rect x="140" y="48" width="168" height="13" rx="1.5" fill="rgba(255,91,91,0.3)" stroke="#ff5b5b" strokeWidth="1.2" />
              <text x="310" y="76" textAnchor="end" className="x-val-cr">NRF2 METASTASIS SURGE ▲</text>
              <text x="10" y="98" className="x-lbl">SCI TRANSL MED · PRO-METASTATIC</text>
            </svg>
            <div className="xray-foot">
              <span>Saxagliptin · Solid Tumors</span>
              <span className="num">FEEDS TUMOR</span>
            </div>
          </a>
        </div>

        {/* COMPACT NAMED CROSS-MODEL KILL TICKER */}
        {visibleFeed.length ? (
          <div className="arena-ticker">
            {visibleFeed.map((k) => (
              <a
                key={k.id}
                className="ticker-row"
                href={href(`/questions/${encodeURIComponent(k.questionId)}`)}
              >
                <span className="ticker-pair">
                  <b className="c-em">{k.hunter.toUpperCase()}</b>
                  <i>──▸</i>
                  <b className="c-cr">{k.victim.toUpperCase()}</b>
                </span>
                <span className="ticker-drug">{k.drug}</span>
                <span className={`xray-tag is-${k.vector}`}>
                  {k.vector === 'poison' ? 'TOXIC / RCT' : k.vector === 'pocket' ? '6OIM 3D' : 'FREE-CMAX PK'}
                </span>
                <span className="ticker-proof">PROOF →</span>
              </a>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}

/* 28-cell high-precision segmented dosimeter bar */
function DosimeterBar({ failPct, poison, pk, pocket }) {
  const N = 28;
  const lit = Math.max(failPct > 0 ? 1 : 0, Math.round((failPct / 100) * N));
  const totVec = Math.max(1, poison + pk + pocket);
  const nPoison = Math.round((poison / totVec) * lit);
  const nPk = Math.round((pk / totVec) * lit);

  return (
    <svg className="dosi-svg" viewBox="0 0 280 24" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: N }, (_, i) => {
        let fill = 'rgba(255, 255, 255, 0.065)';
        if (i < lit) {
          if (i < nPoison) fill = '#ff5b5b';
          else if (i < nPoison + nPk) fill = '#f2b54a';
          else fill = '#38bdf8';
        }
        return <rect key={i} x={i * 10 + 1} y={3} width={7} height={18} rx={1} fill={fill} />;
      })}
    </svg>
  );
}

/* 14px-tall ballistic optical rangefinder bar with graduation ticks, pips, and leading cursor */
function HunterRangeBar({ score, slain }) {
  const trackW = 272;
  const w = Math.max(6, Math.min(trackW, (score / 100) * trackW));
  const pips = Math.min(18, slain);
  return (
    <svg className="dosi-svg is-hunter-svg" viewBox="0 0 280 28" preserveAspectRatio="none" aria-hidden="true">
      <rect x="2" y="6" width={trackW} height="16" rx="2" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
      {[0, 25, 50, 75, 100].map((t) => {
        const tx = 2 + (t / 100) * trackW;
        return <line key={t} x1={tx} y1="3" x2={tx} y2="25" stroke="rgba(255,255,255,0.13)" strokeWidth="1" />;
      })}
      <rect x="2" y="7" width={w} height="14" rx="1.5" fill="rgba(56, 224, 143, 0.22)" />
      <rect x="2" y="12.5" width={w} height="3" fill="#38e08f" />
      {Array.from({ length: pips }, (_, i) => {
        const px = 6 + ((i + 0.5) / Math.max(pips, 1)) * Math.max(12, w - 10);
        return <circle key={i} cx={px} cy="14" r="1.4" fill="#9ef9c8" />;
      })}
      <line x1={2 + w} y1="2" x2={2 + w} y2="26" stroke="#5cf2a6" strokeWidth="2.4" />
    </svg>
  );
}

/* Interactive Dark-Field Cross-Model Ballistic Microscope Canvas (Zero Ring/Text Collisions) */
function CombatScope({ models, edges, focusModel, onSelect, reduce }) {
  const ref = useRef(null);
  const nodesRef = useRef([]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return undefined;
    const ctx = cv.getContext('2d');
    let raf = 0;
    let visible = true;
    let hoverId = null;

    const grain = document.createElement('canvas');
    grain.width = 80;
    grain.height = 80;
    const gctx = grain.getContext('2d');
    const img = gctx.createImageData(80, 80);
    let seed = 4219;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const v = seed & 255;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 7;
    }
    gctx.putImageData(img, 0, 0);

    const draw = (ms) => {
      const t = reduce ? 1.2 : ms / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      if (!W || !H) return;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const cx = W * 0.5;
      const cy = H * 0.5;
      const R = Math.min(W, H) * 0.44;
      const px = Math.max(1, R / 175);

      // Graduated outer bezel ticks
      for (let deg = 0; deg < 360; deg += 6) {
        const rad = (deg * Math.PI) / 180;
        const isCard = deg % 90 === 0;
        const isMaj = deg % 30 === 0;
        const r0 = R * 1.02;
        const r1 = R * (isCard ? 1.078 : isMaj ? 1.054 : 1.036);
        ctx.strokeStyle = isCard
          ? 'rgba(220,232,248,0.34)'
          : isMaj
          ? 'rgba(175,198,230,0.2)'
          : 'rgba(160,185,220,0.08)';
        ctx.lineWidth = isCard ? 1.3 * px : 0.9 * px;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(rad) * r0, cy + Math.sin(rad) * r0);
        ctx.lineTo(cx + Math.cos(rad) * r1, cy + Math.sin(rad) * r1);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(195,215,245,0.22)';
      ctx.lineWidth = 1.2 * px;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // Clipped recessed dark-field lens interior
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R - 0.5 * px, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = '#030406';
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      // Optical reticle axes
      ctx.strokeStyle = 'rgba(160,190,235,0.05)';
      ctx.lineWidth = 1 * px;
      ctx.beginPath();
      ctx.moveTo(cx - R, cy);
      ctx.lineTo(cx + R, cy);
      ctx.moveTo(cx, cy - R);
      ctx.lineTo(cx, cy + R);
      ctx.stroke();

      // Orbit at 0.465 R so top/bottom centered node labels sit comfortably inside the lens on all screens
      const orbitR = R * 0.465;
      const hubR = R * 0.115;
      const innerR = R * 0.105;
      const outerR = innerR + 4.5 * px;
      const boundaryClear = outerR + 5.5 * px;

      ctx.setLineDash([3 * px, 5 * px]);
      ctx.strokeStyle = 'rgba(160,190,235,0.08)';
      ctx.beginPath();
      ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const nodeMap = {};
      const nodeArr = models.map((m) => {
        const rad = (m.angleDeg * Math.PI) / 180;
        const x = cx + Math.cos(rad) * orbitR;
        const y = cy + Math.sin(rad) * orbitR;
        const obj = { ...m, x, y, innerR, outerR, rad };
        nodeMap[m.id] = obj;
        return obj;
      });
      nodesRef.current = nodeArr;

      const activeId = focusModel || hoverId;

      // 1. Clipped Physics Judge radial rejection spokes (stop cleanly outside both hubR and node outerR!)
      for (const n of nodeArr) {
        if (!n.subRejected) continue;
        const relevant = !activeId || activeId === n.id;
        const ux = Math.cos(n.rad);
        const uy = Math.sin(n.rad);
        const sx = cx + ux * (hubR + 4 * px);
        const sy = cy + uy * (hubR + 4 * px);
        const ex = n.x - ux * boundaryClear;
        const ey = n.y - uy * boundaryClear;

        ctx.save();
        ctx.setLineDash([2.5 * px, 4 * px]);
        ctx.strokeStyle = relevant ? 'rgba(255, 91, 91, 0.38)' : 'rgba(255, 91, 91, 0.07)';
        ctx.lineWidth = Math.min(2.8, 1 + n.subRejected / 14) * px;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.restore();
      }

      // 2. Clipped Cross-Model Ballistic Kill Arcs (start & end strictly OUTSIDE node outerR!)
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        const src = nodeMap[e.from];
        const dst = nodeMap[e.to];
        if (!src || !dst) continue;

        const isOut = activeId === e.from;
        const isIn = activeId === e.to;
        const relevant = !activeId || isOut || isIn;

        const mx = (src.x + dst.x) * 0.5;
        const my = (src.y + dst.y) * 0.5;
        // Pull control point slightly away from central JUDGE hub so chords frame around it cleanly
        const dx = dst.x - src.x;
        const dy = dst.y - src.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        const cpx = mx + (cx - mx) * 0.34 + nx * 12 * px;
        const cpy = my + (cy - my) * 0.34 + ny * 12 * px;

        // Tangent directions from src -> control and control -> dst to trim endpoints outside outerR!
        const sdx = cpx - src.x;
        const sdy = cpy - src.y;
        const slen = Math.max(1, Math.hypot(sdx, sdy));
        const x0 = src.x + (sdx / slen) * boundaryClear;
        const y0 = src.y + (sdy / slen) * boundaryClear;

        const edx = dst.x - cpx;
        const edy = dst.y - cpy;
        const elen = Math.max(1, Math.hypot(edx, edy));
        const x1 = dst.x - (edx / elen) * (boundaryClear + 3 * px);
        const y1 = dst.y - (edy / elen) * (boundaryClear + 3 * px);

        const col = isIn && !isOut
          ? 'rgba(255, 91, 91, 0.82)'
          : relevant
          ? 'rgba(56, 224, 143, 0.78)'
          : 'rgba(56, 224, 143, 0.09)';

        ctx.strokeStyle = col;
        ctx.lineWidth = Math.min(3.8, 1.3 + e.count * 0.28) * px;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cpx, cpy, x1, y1);
        ctx.stroke();

        // Crisp arrowhead right outside target outer ring
        if (relevant) {
          const ang = Math.atan2(edy, edx);
          const ah = 5.5 * px;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(x1 + Math.cos(ang) * (2 * px), y1 + Math.sin(ang) * (2 * px));
          ctx.lineTo(x1 - Math.cos(ang - 0.5) * ah, y1 - Math.sin(ang - 0.5) * ah);
          ctx.lineTo(x1 - Math.cos(ang + 0.5) * ah, y1 - Math.sin(ang + 0.5) * ah);
          ctx.closePath();
          ctx.fill();
        }

        // Traveling photon pulse along trimmed Bezier curve
        if (relevant && !reduce) {
          const u = (t * 0.44 + i * 0.27) % 1;
          const iu = 1 - u;
          const pxPos = iu * iu * x0 + 2 * iu * u * cpx + u * u * x1;
          const pyPos = iu * iu * y0 + 2 * iu * u * cpy + u * u * y1;

          const glow = ctx.createRadialGradient(pxPos, pyPos, 0, pxPos, pyPos, 7.5 * px);
          glow.addColorStop(0, isIn && !isOut ? 'rgba(255,115,115,0.95)' : 'rgba(140,255,200,0.95)');
          glow.addColorStop(1, 'rgba(56,224,143,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(pxPos, pyPos, 7.5 * px, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Central Physics Judge hub
      ctx.fillStyle = '#070a0f';
      ctx.strokeStyle = 'rgba(185,210,242,0.28)';
      ctx.lineWidth = 1.2 * px;
      ctx.beginPath();
      ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38e08f';
      ctx.beginPath();
      ctx.arc(cx, cy - 4.5 * px, 2.2 * px, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `600 ${Math.round(8 * px)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillStyle = 'rgba(225,234,245,0.78)';
      ctx.textAlign = 'center';
      ctx.fillText('JUDGE', cx, cy + 6.5 * px);

      // 3. Draw 6 Clean Orbital Lenses + Radially Outside Model Labels (ZERO collisions!)
      for (const n of nodeArr) {
        const isSel = activeId === n.id;
        const dim =
          activeId &&
          !isSel &&
          !edges.some((e) => (e.from === activeId && e.to === n.id) || (e.to === activeId && e.from === n.id));

        ctx.save();
        ctx.globalAlpha = dim ? 0.3 : 1;

        if (isSel) {
          const h = ctx.createRadialGradient(n.x, n.y, innerR * 0.5, n.x, n.y, outerR * 1.9);
          h.addColorStop(0, 'rgba(56,224,143,0.24)');
          h.addColorStop(1, 'rgba(56,224,143,0)');
          ctx.fillStyle = h;
          ctx.beginPath();
          ctx.arc(n.x, n.y, outerR * 1.9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Core dark lens circle
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(n.x - 1, n.y - 1, 2, 2);
        ctx.beginPath();
        ctx.arc(n.x, n.y, innerR - 2 * px, 0, Math.PI * 2);
        ctx.fill();

        // Full 360° faint base tracks for both inner hazard ring and outer hunter ring
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.085)';
        ctx.lineWidth = 2 * px;
        ctx.beginPath();
        ctx.arc(n.x, n.y, innerR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
        ctx.lineWidth = 2 * px;
        ctx.beginPath();
        ctx.arc(n.x, n.y, outerR, 0, Math.PI * 2);
        ctx.stroke();

        // Active inner crimson hazard arc (% fail)
        if (n.failPct > 0) {
          ctx.strokeStyle = '#ff5b5b';
          ctx.lineWidth = 2.2 * px;
          ctx.beginPath();
          ctx.arc(n.x, n.y, innerR, -Math.PI / 2, -Math.PI / 2 + (n.failPct / 100) * Math.PI * 2);
          ctx.stroke();
        }

        // Active outer emerald hunter arc (slain / 100)
        if (n.slainPer100 > 0) {
          ctx.strokeStyle = isSel ? '#5cf2a6' : '#38e08f';
          ctx.lineWidth = 2.4 * px;
          ctx.beginPath();
          ctx.arc(n.x, n.y, outerR, -Math.PI / 2, -Math.PI / 2 + (n.slainPer100 / 100) * Math.PI * 2);
          ctx.stroke();
        }

        // Single crisp centered numeral inside the circle (never overflows!)
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${Math.round(10.5 * px)}px Inter, -apple-system, sans-serif`;
        ctx.fillStyle = '#f1f4f8';
        ctx.fillText(`${n.failPct}%`, n.x, n.y + 0.5 * px);
        ctx.textBaseline = 'alphabetic';

        ctx.restore();
      }

      // Soft edge shade + sensor grain inside clipped aperture
      const vig = ctx.createRadialGradient(cx, cy, R * 0.78, cx, cy, R);
      vig.addColorStop(0, 'rgba(3,4,6,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.58)');
      ctx.fillStyle = vig;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      const pat = ctx.createPattern(grain, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      }

      ctx.restore(); // exit circular clip BEFORE rendering labels so zero glyphs can ever clip!

      // 4. Draw centered labels ABOVE top-hemisphere nodes (10h/12h/2h) & BELOW bottom-hemisphere nodes (8h/6h/4h)
      for (const n of nodeArr) {
        const isSel = activeId === n.id;
        const dim =
          activeId &&
          !isSel &&
          !edges.some((e) => (e.from === activeId && e.to === n.id) || (e.to === activeId && e.from === n.id));

        ctx.save();
        ctx.globalAlpha = dim ? 0.3 : 1;
        ctx.textAlign = 'center';

        const isTop = Math.sin(n.rad) < 0;
        const nameY = isTop ? n.y - outerR - 17 * px : n.y + outerR + 14 * px;
        const tagY = isTop ? n.y - outerR - 6.5 * px : n.y + outerR + 25 * px;

        ctx.font = `700 ${Math.round(10.5 * px)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillStyle = isSel ? '#5cf2a6' : '#f1f4f8';
        ctx.fillText(n.label, n.x, nameY);

        ctx.font = `500 ${Math.round(8.5 * px)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillStyle = n.slain > 0 ? 'rgba(92, 242, 166, 0.82)' : 'rgba(255, 125, 125, 0.78)';
        const tagTxt = n.slain > 0 ? `${n.slain} slain` : `${n.totalFails} fail`;
        ctx.fillText(tagTxt, n.x, tagY);
        ctx.restore();
      }
      if (!reduce && visible) raf = requestAnimationFrame(draw);
    };

    const pickNode = (e) => {
      const rect = cv.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      for (const n of nodesRef.current) {
        if (Math.hypot(x - n.x, y - n.y) <= n.outerR * 1.65) return n.id;
      }
      return null;
    };

    const onMove = (e) => {
      const hit = pickNode(e);
      if (hit !== hoverId) {
        hoverId = hit;
        cv.style.cursor = hit ? 'pointer' : '';
        if (reduce) draw(0);
      }
    };
    const onLeave = () => {
      hoverId = null;
      cv.style.cursor = '';
      if (reduce) draw(0);
    };
    const onClick = (e) => {
      const hit = pickNode(e);
      if (hit) onSelect(hit);
    };

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(draw);
    });

    io.observe(cv);
    raf = requestAnimationFrame(draw);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerleave', onLeave);
    cv.addEventListener('click', onClick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerleave', onLeave);
      cv.removeEventListener('click', onClick);
    };
  }, [models, edges, focusModel, onSelect, reduce]);

  return <canvas ref={ref} className="arena-canvas" aria-label="Cross-model kill scope" />;
}
