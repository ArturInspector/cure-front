export const LAB_PROTOCOLS = [
  {
    id: 'SOW-AML-01',
    code: 'SOW-AML-DEC-DCA-01',
    status: 'Already sent to laboratories',
    sentDate: '2026-12-04',
    indication: 'Acute Myeloid Leukemia (MLL-PTD+ / FLT3-ITD+)',
    shortTag: 'AML · Hypoxia-gated',
    title: 'Sequential Decitabine (72h) → Sodium Dichloroacetate (DCA)',
    drugs: 'Decitabine ≤ 0.3 µM (daily refresh) + Sodium DCA ≤ 250 µM',
    cellLines: 'EOL-1, MOLM-13, K562, THP-1 + healthy human PBMCs / CD34+',
    evidence:
      'Bridges SLC5A8 promoter hypermethylation & decitabine reactivation in MLL-PTD+ AML (Blood 2008, PMID 18566324) with high-affinity SLC5A8 transport of micromolar DCA (Km = 36 µM; Oncogene 2011, PMID 21499304).',
    keyGate:
      'Mandatory parallel 21% O₂ normoxia vs. 1% O₂ bone-marrow hypoxia arm (testing against K562 hypoxic rescue, PMID 35802257), SLC5A8 RT-qPCR at 72h, Annexin V/PI non-ATP confirmation, and ≥3× selectivity over healthy PBMCs.',
    novelty: 'PubMed: 0 · ClinicalTrials.gov: 0',
    pdfEn: '/protocols/SOW-AML-01_Decitabine_DCA_Protocol.pdf',
    pdfRu: '/protocols/SOW-AML-01_Decitabine_DCA_Protocol_RU.pdf',
  },
  {
    id: 'SOW-SOLID-02',
    code: 'SOW-SOLID-NSCLC-02',
    status: 'Already sent to laboratories',
    sentDate: '2026-12-04',
    indication: 'KRAS / KEAP1 / STK11-Mutant NSCLC & Clear-Cell RCC',
    shortTag: 'NSCLC + RCC · 2 modules',
    title: 'Bortezomib + Camonsertib (A) & Binimetinib + Peposertib / AZD7648 (B)',
    drugs: 'Module A: Bortezomib ≤ 50 nM + Camonsertib ≤ 500 nM · Module B: Binimetinib ≤ 100 nM + Peposertib / AZD7648 ≤ 500 nM',
    cellLines: 'A549, NCI-H460, A498 + normal human lung fibroblasts (MRC-5)',
    evidence:
      'Mined directly from Tahoe-100M live-cell DESeq2 profiles (n = 570–3,096 cells/arm) across lung (A549) and kidney (A498): pharmacological BRCAness synthetic lethality with reciprocal VIM/STAT3 + SLC7A11/GCLC blockade (Module A) and cross-organ MHC-I upregulation with 4-fold PD-L1 suppression (Module B).',
    keyGate:
      'Module A: concurrent vs. 24h→48h sequential pulse, Annexin V/PI ≥ 50%, ≥ 70% suppression of 7-day post-washout regrowth. Module B: enzyme-free live-cell surface flow cytometry (HLA-A/B/C W6/32 ≥ 2×, PD-L1 29E.2A3 −50%) + clinical peposertib parity.',
    novelty: 'ClinicalTrials.gov: 0 (both modules)',
    pdfEn: '/protocols/SOW-SOLID-02_KRAS_NSCLC_Protocol.pdf',
    pdfRu: '/protocols/SOW-SOLID-02_KRAS_NSCLC_Protocol_RU.pdf',
  },
  {
    id: 'SOW-SOLID-03',
    code: 'SOW-SOLID-DEC-ALLO-03',
    status: 'Already sent to laboratories',
    sentDate: '2026-12-04',
    indication: 'KRAS / KEAP1 / STK11-Mutant NSCLC (100% FDA Generics)',
    shortTag: 'NSCLC · Ferroptosis + MHC-I',
    title: 'Low-Dose Decitabine + Allopurinol / Oxypurinol',
    drugs: 'Decitabine ≤ 0.5 µM (daily refresh) + Allopurinol ≤ 11 µM / Oxypurinol ≤ 100 µM',
    cellLines: 'A549, NCI-H460 + normal human lung fibroblasts (MRC-5)',
    evidence:
      'Confirmed in Tahoe-100M live A549 cells (Decitabine 0.5 µM n = 1,338; Allopurinol 5 µM n = 3,352): both FDA generics independently collapse the KEAP1/NRF2 glutathione-ferroptosis shield (SLC7A11 −1.35 & −0.92; GCLC/GCLM/TXNRD1 ↓) while inducing CALR (+0.70 & +0.67) and B2M/HLA-B without PD-L1 escape.',
    keyGate:
      'GSH/GSSG depletion ≥ 50%, BODIPY 581/591 C11 lipid peroxidation ≥ 2× reversed by 1 µM ferrostatin-1, active hepatic metabolite oxypurinol parity (≥ 70%), and live surface HLA-A/B/C + CALR induction.',
    novelty: 'PubMed: 0 (NSCLC) · ClinicalTrials.gov: 0',
    pdfEn: '/protocols/SOW-SOLID-03_Decitabine_Allopurinol_NSCLC.pdf',
    pdfRu: '/protocols/SOW-SOLID-03_Decitabine_Allopurinol_NSCLC_RU.pdf',
  },
  {
    id: 'SOW-PDAC-04',
    code: 'SOW-PDAC-ELRA-MEK-04',
    status: 'Already sent to laboratories',
    sentDate: '2026-12-04',
    indication: 'KRAS-Mutant Pancreatic Ductal Adenocarcinoma (PDAC)',
    shortTag: 'PDAC · 3/3 lines',
    title: 'Elraglusib (9-ING-41, GSK-3βi) + Trametinib / Binimetinib (MEK1/2i)',
    drugs: 'Elraglusib ≤ 0.5–1.0 µM + Trametinib ≤ 5 nM (or Binimetinib ≤ 100 nM)',
    cellLines: 'PANC-1, AsPC-1, MIA PaCa-2 + normal human pancreatic ductal cells (hTERT-HPNE)',
    evidence:
      'Replicated across 3/3 independent KRAS-mutant PDAC lines in Tahoe-100M (n = 428–1,438 live cells/arm): active Phase 2 elraglusib (Nat Med 2026, PMID 41981308) drives MHC-I (B2M +1.10..+1.57, HLA-A/B) and BBC3/MCL1 death but triggers 3/3 MAPK/EMT escape (DUSP6 +0.63..+1.37, VIM +0.98..+1.28); MEK1/2i extinguishes VIM/FN1/GCLM in 3/3 lines and adds HLA-C without PD-L1 surge.',
    keyGate:
      'ZIP/Bliss ≥ +15 in ≥2/3 PDAC lines, Annexin V/PI ≥ 50%, ≥70% suppression of 7-day washout regrowth, ≥3× selectivity over normal hTERT-HPNE pancreas, p-ERK/DUSP6/VIM knockdown, and live surface HLA-A/B/C ≥ 2× without PD-L1 surge.',
    novelty: 'PubMed: 0 · ClinicalTrials.gov: 0',
    pdfEn: '/protocols/SOW-PDAC-04_Elraglusib_MEKi_PDAC.pdf',
    pdfRu: '/protocols/SOW-PDAC-04_Elraglusib_MEKi_PDAC_RU.pdf',
  },
];
