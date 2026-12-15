import { LAB_PROTOCOLS } from './labProtocols.js';

export const SPONSOR_CONTACT = {
  xHandle: '@ASampovic',
  xUrl: 'https://x.com/ASampovic',
  siteUrl: 'https://opencure.now',
};

const FUNDING_META = {
  'SOW-AML-01': {
    targetUsd: 15000,
    raisedUsd: 0,
    turnaround: '3–4 weeks',
    assayTrack: '6×6 CTG · Annexin V/PI · 72h SLC5A8 RT-qPCR · 1% O₂ hypoxia',
    labFit: 'CRO or automated workcell (96 / 384-well)',
    fundingStatus: 'Seeking sponsor',
    sponsors: [],
  },
  'SOW-SOLID-02': {
    targetUsd: 20000,
    raisedUsd: 0,
    turnaround: '4 weeks',
    assayTrack: 'DRUG-seq / 6×6 CTG · 7d washout regrowth · HLA / PD-L1 surface flow',
    labFit: 'Transcriptomics workcell (DRUG-seq) or oncology CRO',
    fundingStatus: 'Seeking sponsor',
    sponsors: [],
  },
  'SOW-SOLID-03': {
    targetUsd: 12000,
    raisedUsd: 0,
    turnaround: '3 weeks',
    assayTrack: 'GSH/GSSG · BODIPY C11 ferroptosis · HLA / CALR surface flow',
    labFit: 'Standard oncology CRO (100% FDA generics)',
    fundingStatus: 'Seeking sponsor',
    sponsors: [],
  },
  'SOW-PDAC-04': {
    targetUsd: 13000,
    raisedUsd: 0,
    turnaround: '3–4 weeks',
    assayTrack: '3-line PDAC 6×6 CTG · Annexin V/PI · 7d washout · HLA / PD-L1 flow',
    labFit: 'Transcriptomics workcell or PDAC CRO',
    fundingStatus: 'Seeking sponsor',
    sponsors: [],
  },
};

export const SPONSOR_RUNS = LAB_PROTOCOLS.map((p) => ({
  ...p,
  ...(FUNDING_META[p.id] || {
    targetUsd: 15000,
    raisedUsd: 0,
    turnaround: '3–4 weeks',
    assayTrack: p.keyGate,
    labFit: 'Preclinical CRO',
    fundingStatus: 'Seeking sponsor',
    sponsors: [],
  }),
}));

export const SPONSOR_GUARANTEES = [
  {
    id: 'open-data',
    label: '01 · Open data',
    title: 'Raw files published under CC0',
    body: 'Every CSV plate read, SynergyFinder matrix, raw FCS flow file, and confirmed-negative outcome is released publicly with zero embargo.',
  },
  {
    id: 'go-nogo',
    label: '02 · Pre-registered gates',
    title: 'Strict human Cmax bounds',
    body: 'All concentrations stay inside clinical unbound plasma exposure with Z-prime >= 0.50 QC and explicit kill criteria locked before dosing.',
  },
  {
    id: 'credit',
    label: '03 · Attribution',
    title: 'Permanent dossier credit',
    body: 'Sponsors are credited on the protocol ledger, the sealed experimental dossier, and any downstream preprint or open wet-lab dataset.',
  },
];

export const SPONSOR_PATHWAYS = [
  {
    id: 'angel',
    tag: 'Individual or Angel',
    range: '$1,000 – $20,000',
    title: 'Co-fund or fully unlock one screen',
    body: 'Back a single protocol or split a run with other donors. Funds go directly to CRO or automated workcell execution with public receipts.',
  },
  {
    id: 'grant',
    tag: 'Grant or DeSci Fund',
    range: '$15,000 – $60,000+',
    title: 'Fund the full 4-protocol Season 1 slate',
    body: 'Ideal for Emergent Ventures, VitaDAO, Bio Protocol, Manifund, or Astera. Covers all four oncology SOWs plus full negative-run archival.',
  },
  {
    id: 'lab',
    tag: 'Robotic Lab or CRO',
    range: 'In-kind or co-authored run',
    title: 'Run on your automated workcell',
    body: 'Contribute DRUG-seq transcriptomics or high-content plate capacity in exchange for co-authored open publication and public benchmark data.',
  },
];

export function buildSponsorBrief(run, pathway) {
  const targetLine = run
    ? `Protocol: ${run.code} (${run.title}) — Target $${run.targetUsd.toLocaleString('en-US')}`
    : `Scope: Season 1 Wet-Lab Slate (${SPONSOR_RUNS.length} ready oncology SOWs) — Total $${SPONSOR_RUNS.reduce((s, r) => s + r.targetUsd, 0).toLocaleString('en-US')}`;
  const pathLine = pathway ? `Pathway: ${pathway.tag} (${pathway.range})` : 'Pathway: Wet-lab sponsorship / grant';
  return [
    'OpenCure Wet-Lab Sponsorship Inquiry',
    targetLine,
    pathLine,
    'Deliverables: CC0 raw plate reads, FCS flow / transcriptomics, SynergyFinder matrices, and confirmed-negative results.',
    'Protocols & live board: https://opencure.now/#/sponsor',
  ].join('\n');
}

export const BREAK_UI_FIXTURES = {
  worst: [
    {
      ...SPONSOR_RUNS[0],
      id: 'SOW-WORST-01',
      code: 'SOW-MULTIORGAN-EPIGENETIC-SYNTHETIC-LETHALITY-2026-EXTENDED-01',
      title: 'Sequential Epigenetic Priming with Ultra-Low-Dose 5-Aza-2-Deoxycytidine (72h Daily Refresh) Followed by Micromolar Sodium Dichloroacetate + Allopurinol',
      indication: 'Relapsed / Refractory Acute Myeloid Leukemia (MLL-PTD+ / FLT3-ITD+ / TP53-mutant) across Normoxia and 1% O2 Bone-Marrow Hypoxia',
      shortTag: 'AML · Extreme-Length-Label-Test-2026',
      targetUsd: 1250000,
      raisedUsd: 987650,
      turnaround: '12–16 weeks',
      assayTrack: '6×6 CTG · Annexin V/PI · 72h SLC5A8 RT-qPCR · Mitochondrial MitoSOX / TMRM · Primary CD34+ counter-screen',
      labFit: 'Multi-site GLP/Non-GLP Oncology CRO Consortium (North America + EU)',
      fundingStatus: 'Partially funded',
      sponsors: ['Dr. Aleksandra Wiśniewska-Kowalczyk (Northwind Oncology Foundation)', 'Open Science Collective'],
    },
    {
      ...SPONSOR_RUNS[1],
      id: 'SOW-WORST-02',
      code: 'S-2',
      title: 'X',
      indication: '',
      shortTag: 'N',
      targetUsd: 1,
      raisedUsd: 1,
      turnaround: '1d',
      assayTrack: 'DRUG-seq',
      labFit: 'Workcell',
      fundingStatus: 'Funded',
      sponsors: ['Jo'],
    },
  ],
  empty: [],
  funded: SPONSOR_RUNS.map((r, i) => ({
    ...r,
    raisedUsd: r.targetUsd,
    fundingStatus: 'Funded · queued for lab',
    sponsors: [i % 2 === 0 ? 'Open Science Grant' : 'Robotic Workcell Partner'],
  })),
};
