import { useMemo, useState } from 'react';
import {
  BREAK_UI_FIXTURES,
  SPONSOR_CONTACT,
  SPONSOR_GUARANTEES,
  SPONSOR_PATHWAYS,
  SPONSOR_RUNS,
  buildSponsorBrief,
} from '../data/sponsorship.js';
import { trackEvent } from '../api.js';
import { href } from '../router.js';
import { Ch } from '../components/ui.jsx';

const money = (n) => `$${Math.round(Number(n) || 0).toLocaleString('en-US')}`;

function readDevMode() {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 'normal';
  const qs = window.location.hash.split('?')[1] || window.location.search.slice(1);
  const v = new URLSearchParams(qs).get('data');
  return v && ['normal', 'worst', 'empty', 'funded'].includes(v) ? v : 'normal';
}

export default function Sponsor() {
  const [devMode, setDevMode] = useState(readDevMode);
  const [selectedId, setSelectedId] = useState(null);
  const [pathwayId, setPathwayId] = useState('grant');
  const [copied, setCopied] = useState(false);

  const runs = useMemo(() => {
    if (!import.meta.env.DEV || devMode === 'normal') return SPONSOR_RUNS;
    return BREAK_UI_FIXTURES[devMode] || SPONSOR_RUNS;
  }, [devMode]);

  const totalTarget = useMemo(() => runs.reduce((acc, r) => acc + (r.targetUsd || 0), 0), [runs]);
  const totalRaised = useMemo(() => runs.reduce((acc, r) => acc + (r.raisedUsd || 0), 0), [runs]);
  const totalPct = totalTarget > 0 ? Math.min(100, Math.round((totalRaised / totalTarget) * 100)) : 0;

  const selectedRun = useMemo(() => runs.find((r) => r.id === selectedId) || null, [runs, selectedId]);
  const selectedPathway = useMemo(
    () => SPONSOR_PATHWAYS.find((p) => p.id === pathwayId) || SPONSOR_PATHWAYS[0],
    [pathwayId],
  );
  const briefText = useMemo(() => buildSponsorBrief(selectedRun, selectedPathway), [selectedRun, selectedPathway]);

  const pickRun = (id) => {
    setSelectedId((prev) => (prev === id ? null : id));
    const el = document.getElementById('sponsor-commit');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(briefText);
      setCopied(true);
      trackEvent('copy_command', '/sponsor');
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  return (
    <div className="sponsor-page">
      <section className="sponsor-hero" aria-labelledby="sponsor-title">
        <div className="wrap sponsor-hero-in">
          <div className="sponsor-hero-copy">
            <span className="sponsor-eyebrow">Season 1 · Wet-lab validation</span>
            <h1 id="sponsor-title">Fund physical wet-lab verification.</h1>
            <p className="sponsor-lead">
              Computational screening is done. Four pre-registered oncology protocols are signed, bounded to real human
              C<sub>max,u</sub>, and waiting for physical cell-line runs. Every result — positive or negative — ships
              publicly under CC0.
            </p>
            <div className="sponsor-hero-actions">
              <button
                type="button"
                className="btn btn-go btn-lg"
                onClick={() => document.getElementById('sponsor-commit')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              >
                Sponsor a run
              </button>
              <a className="btn btn-quiet-dark btn-lg" href={href('/protocols')}>
                Inspect {runs.length} SOW {runs.length === 1 ? 'PDF' : 'PDFs'}
              </a>
            </div>
          </div>

          <div className="sponsor-meter-shell">
            <div className="sponsor-meter-core">
              <div className="sponsor-meter-top">
                <span className="mono sponsor-meter-label">OPEN WET-LAB LEDGER</span>
                <span className="sponsor-meter-pct num">{totalPct}%</span>
              </div>
              <div className="sponsor-meter-figures num">
                <strong>{money(totalRaised)}</strong>
                <span>of {money(totalTarget)} target</span>
              </div>
              <div
                className="sponsor-bar"
                role="progressbar"
                aria-valuenow={totalPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Season 1 wet-lab funding progress"
              >
                <div className="sponsor-bar-fill" style={{ width: `${Math.max(totalPct, totalRaised > 0 ? 3 : 0)}%` }} />
              </div>
              <dl className="sponsor-kpis">
                <div>
                  <dt>Protocols ready</dt>
                  <dd className="num">{runs.length}</dd>
                </div>
                <div>
                  <dt>Per-run floor</dt>
                  <dd className="num">{runs.length ? money(Math.min(...runs.map((r) => r.targetUsd))) : '$0'}</dd>
                </div>
                <div>
                  <dt>Data release</dt>
                  <dd className="mono">CC0 · 100%</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <div className="wrap page sponsor-body">
        <section className="section" aria-labelledby="h-runs">
          <header className="section-head">
            <h2 id="h-runs">Protocols queued for physical runs</h2>
            <span className="muted num">
              {runs.length} {runs.length === 1 ? 'protocol' : 'protocols'} · zero prior clinical trials
            </span>
          </header>

          {runs.length === 0 ? (
            <div className="sponsor-empty">
              <h3>No wet-lab runs queued right now</h3>
              <p className="muted">
                All active Season 1 protocols are either in execution or awaiting admission from the verification desk.
              </p>
              <a className="btn btn-quiet btn-sm" href={href('/protocols')}>
                View protocol archive
              </a>
            </div>
          ) : (
            <div className="sponsor-grid">
              {runs.map((r) => {
                const pct = r.targetUsd > 0 ? Math.min(100, Math.round((r.raisedUsd / r.targetUsd) * 100)) : 0;
                const isSelected = selectedId === r.id;
                const isFunded = pct >= 100;
                return (
                  <article key={r.id} className={`sponsor-card${isSelected ? ' is-selected' : ''}`}>
                    <div className="sponsor-card-core">
                      <div className="sponsor-card-head">
                        <div className="sponsor-card-tags">
                          <span className="mono muted">{r.code}</span>
                          <span className="demo-tag">{r.shortTag}</span>
                        </div>
                        <Ch ch={isFunded ? 'checked' : 'working'}>{r.fundingStatus}</Ch>
                      </div>

                      <h3 className="sponsor-card-title">{r.title}</h3>
                      {r.indication ? <p className="sponsor-card-sub">{r.indication}</p> : null}

                      <div className="sponsor-run-meter">
                        <div className="sponsor-run-nums num">
                          <strong>{money(r.raisedUsd)}</strong>
                          <span className="muted">
                            / {money(r.targetUsd)} · {r.turnaround}
                          </span>
                        </div>
                        <div className="sponsor-bar sponsor-bar-light">
                          <div className="sponsor-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>

                      <dl className="sponsor-specs">
                        <div>
                          <dt>Assay</dt>
                          <dd>{r.assayTrack}</dd>
                        </div>
                        <div>
                          <dt>Execution fit</dt>
                          <dd>{r.labFit}</dd>
                        </div>
                        {r.sponsors && r.sponsors.length > 0 ? (
                          <div>
                            <dt>{r.sponsors.length === 1 ? 'Sponsor' : 'Sponsors'}</dt>
                            <dd>{r.sponsors.join(', ')}</dd>
                          </div>
                        ) : null}
                      </dl>

                      <div className="sponsor-card-foot">
                        <button
                          type="button"
                          className={`btn btn-sm ${isSelected ? 'btn-go' : 'btn-quiet'}`}
                          onClick={() => pickRun(r.id)}
                        >
                          {isSelected ? 'Selected for brief' : 'Sponsor this run'}
                        </button>
                        <a className="pdf-pill pdf-pill-quiet" href={r.pdfEn} target="_blank" rel="noopener noreferrer">
                          SOW PDF ↗
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="section" aria-labelledby="h-guarantees">
          <header className="section-head">
            <h2 id="h-guarantees">What every sponsor gets</h2>
            <span className="muted">No black boxes, no buried negatives</span>
          </header>
          <div className="sponsor-trio">
            {SPONSOR_GUARANTEES.map((g) => (
              <div key={g.id} className="sponsor-pillar">
                <span className="mono muted">{g.label}</span>
                <h3>{g.title}</h3>
                <p className="muted">{g.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="sponsor-commit" aria-labelledby="h-commit">
          <header className="section-head">
            <h2 id="h-commit">How to sponsor or partner</h2>
            <span className="muted">Direct wire to CRO / robotic workcell · zero platform cut</span>
          </header>

          <div className="sponsor-commit-grid">
            <div className="sponsor-pathways">
              {SPONSOR_PATHWAYS.map((p) => {
                const active = pathwayId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`sponsor-pathway${active ? ' is-active' : ''}`}
                    onClick={() => setPathwayId(p.id)}
                  >
                    <div className="sponsor-pathway-top">
                      <strong>{p.tag}</strong>
                      <span className="mono muted num">{p.range}</span>
                    </div>
                    <div className="sponsor-pathway-title">{p.title}</div>
                    <p className="muted">{p.body}</p>
                  </button>
                );
              })}
            </div>

            <div className="sponsor-brief-card">
              <div className="sponsor-brief-head">
                <div>
                  <span className="mono muted">READY SPONSOR BRIEF</span>
                  <h3>{selectedRun ? selectedRun.code : 'Full Season 1 Wet-Lab Slate'}</h3>
                </div>
                {selectedRun ? (
                  <button type="button" className="btn btn-quiet btn-sm" onClick={() => setSelectedId(null)}>
                    All {runs.length} runs
                  </button>
                ) : null}
              </div>

              <pre className="sponsor-brief-pre mono">{briefText}</pre>

              <div className="sponsor-brief-actions">
                <button type="button" className="btn btn-go" onClick={copyBrief}>
                  {copied ? 'Brief copied' : 'Copy sponsor brief'}
                </button>
                <a
                  className="btn btn-quiet"
                  href={SPONSOR_CONTACT.xUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  DM {SPONSOR_CONTACT.xHandle} on X ↗
                </a>
              </div>
              <p className="sponsor-brief-note muted">
                Need itemized CRO quotes, full 4-page SOW PDFs, or grant co-application docs? Ping{' '}
                <a href={SPONSOR_CONTACT.xUrl} target="_blank" rel="noopener noreferrer">
                  {SPONSOR_CONTACT.xHandle}
                </a>{' '}
                directly.
              </p>
            </div>
          </div>
        </section>
      </div>

      {import.meta.env.DEV ? (
        <div className="dev-break-bar" role="region" aria-label="Break UI test fixtures">
          {['normal', 'worst', 'empty', 'funded'].map((m) => (
            <button
              key={m}
              type="button"
              className={devMode === m ? 'is-on' : ''}
              onClick={() => setDevMode(m)}
            >
              {m === 'normal' ? 'Normal' : m === 'worst' ? 'Worst case' : m === 'empty' ? 'Empty' : 'Funded'}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
