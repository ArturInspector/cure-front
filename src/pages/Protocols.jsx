import { LAB_PROTOCOLS } from '../data/labProtocols.js';
import { Ch } from '../components/ui.jsx';
import { href } from '../router.js';

export default function Protocols() {
  return (
    <div className="wrap page">
      <header className="page-head">
        <span className="page-n num">{LAB_PROTOCOLS.length}</span>
        <div>
          <h1>Sent to laboratories</h1>
          <p className="muted proto-lead">
            Pre-registered non-GLP <em>in vitro</em> Statements of Work signed by Cure Research (Artur Bikkenin) —
            strictly bounded to human unbound plasma C<sub>max,u</sub>, with Z&prime; &ge; 0.50 QC and explicit Go/No-Go
            kill criteria. Already dispatched to wet laboratories and CROs.
          </p>
        </div>
      </header>

      <div className="sponsor-strip sponsor-strip-top">
        <div className="sponsor-strip-copy">
          <strong>Need wet-lab funding to run these on living cells</strong>
          <span className="muted num">
            $12k–$20k per CRO / robotic workcell screen · raw files &amp; negative outcomes published under CC0
          </span>
        </div>
        <a className="btn btn-go btn-sm" href={href('/sponsor')}>
          Sponsor a protocol →
        </a>
      </div>

      <div className="proto-list">
        {LAB_PROTOCOLS.map((p, idx) => (
          <article key={p.id} className="proto-card">
            <div className="proto-card-top">
              <div className="proto-meta-row">
                <span className="lrow-rank num">{idx + 1}</span>
                <span className="mono muted">{p.code}</span>
                <span className="demo-tag">{p.shortTag}</span>
                <span className="muted mono">{p.novelty}</span>
              </div>
              <Ch ch="checked">{p.status}</Ch>
            </div>

            <h2 className="proto-title">{p.title}</h2>
            <p className="proto-indication">{p.indication}</p>

            <dl className="facts proto-facts">
              <dt>Regimen &amp; PK cap</dt>
              <dd>{p.drugs}</dd>
              <dt>Cell panel</dt>
              <dd>{p.cellLines}</dd>
              <dt>Evidence basis</dt>
              <dd>{p.evidence}</dd>
              <dt>Kill-gate assays</dt>
              <dd>{p.keyGate}</dd>
              <dt>Dispatch status</dt>
              <dd>
                <strong>{p.status}</strong> · {p.sentDate} · Signed by Cure Research (Artur Bikkenin)
              </dd>
            </dl>

            <div className="proto-actions">
              <a className="btn btn-go btn-sm" href={p.pdfEn} target="_blank" rel="noopener noreferrer">
                Open SOW PDF (EN) ↗
              </a>
              <a className="btn btn-quiet btn-sm" href={p.pdfRu} target="_blank" rel="noopener noreferrer">
                Открыть ТЗ PDF (RU) ↗
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
