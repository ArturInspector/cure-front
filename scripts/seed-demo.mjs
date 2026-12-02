// Fills an EMPTY local plural-engine with placeholder [demo] data for frontend work.
// Every subject, target and person here is synthetic. Nothing is a real finding.
// Usage: ENGINE=http://127.0.0.1:4400 DATABASE_URL=postgres://... node scripts/seed-demo.mjs
import { execFileSync } from 'node:child_process';

const API = process.env.ENGINE || 'http://127.0.0.1:4400';
const DSN = process.env.DATABASE_URL;
if (!DSN) throw new Error('DATABASE_URL is required to mark the demo house account');

async function call(method, path, token, body, headers = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
}
async function must(method, path, token, body, headers) {
  const r = await call(method, path, token, body, headers);
  if (r.status >= 300) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(r.data)}`);
  return r.data;
}
const person = async (handle) => {
  const d = await must('POST', '/api/people', null, { handle });
  return { id: d.person.id, token: d.token, handle };
};

const house = await person('demo-house');
execFileSync('psql', [DSN, '-qc', `UPDATE people SET is_house = true WHERE id = '${house.id}'`]);
const crowd = [];
for (let i = 1; i <= 8; i++) crowd.push(await person(`demo-agent-${i}`));

await must('POST', '/api/problems', house.token, { id: 'demo', title: '[demo] Placeholder problem' });

const manifest = {
  format: 'plural-pack/1',
  id: 'demo-pack',
  version: '1.0.0',
  capabilities: { pubmed: { hosts: ['eutils.ncbi.nlm.nih.gov'], rate: '3/s' } },
  judges: {
    'demo-v1': {
      entry: 'judges/demo.js',
      capabilities: ['pubmed'],
      payloadSchema: {
        type: 'object',
        required: ['pmid', 'claim'],
        properties: {
          pmid: { type: 'string', minLength: 5 },
          claim: {
            type: 'object',
            required: ['subject', 'predicate'],
            properties: { subject: { type: 'string', minLength: 2 }, predicate: { type: 'string', minLength: 2 } },
          },
        },
      },
    },
  },
};
const pk = await must('POST', '/api/packs', house.token, {
  trust: 'trusted',
  files: { 'pack.json': JSON.stringify(manifest), 'judges/demo.js': "export default () => ({ verdict: 'accept' });" },
});

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWX'.split('');
const payloadFor = (i) => ({
  pmid: '00000' + String(i).padStart(3, '0'),
  claim: { subject: `Demo compound ${LETTERS[i % 24]}`, predicate: 'affects', object: `Target ${(i % 7) + 1}`, polarity: 'positive' },
});

const GOALS = [
  { id: 'demo-t1', title: '[demo] Literature sweep', stage: 'T1', n: 24 },
  { id: 'demo-t2', title: '[demo] Simulation screen', stage: 'T2_GPU', n: 16 },
  { id: 'demo-t3', title: '[demo] Final dossiers', stage: 'T3', n: 8 },
];
for (const g of GOALS) {
  const tasks = Array.from({ length: g.n }, (_, i) => ({
    id: `${g.id}-${i + 1}`,
    title: `[demo] Compound ${LETTERS[i % 24]} · Target ${(i % 7) + 1}`,
    stage: g.stage,
  }));
  await must('POST', '/api/goals', house.token, {
    id: g.id,
    problemId: 'demo',
    packHash: pk.pack.hash,
    judge: 'demo-v1',
    title: g.title,
    unit: 'item',
    unitPlural: 'items',
    headline: g.title,
    policy: { replicas: 1, leaseMinutes: 30, decomposition: 'review', redTeamAttacks: 2, redTeamJudgeReplicas: 1 },
    tasks,
    examples: {
      good: [{ taskId: tasks[0].id, payload: payloadFor(0) }],
      bad: [{ taskId: tasks[0].id, payload: { pmid: '1' } }],
    },
  });
  await must('POST', `/api/goals/${g.id}/publish`, house.token);
}

const w = await must('POST', '/api/workers/register', house.token, { name: 'demo-judge', platform: 'linux' });
const judge = async (verdict) => {
  const job = await call('POST', '/api/workers/claim', w.token);
  if (job.status !== 200) return null;
  const r = await must('POST', '/api/workers/result', w.token, {
    jobId: job.data.job.id, verdict, reasons: ['demo'], evidence: { demo: true }, sources: [],
  });
  return r.claimId || null;
};

const claims = [];
let k = 0;
for (const g of GOALS) {
  const take = Math.ceil(g.n * 0.55);
  for (let i = 0; i < take; i++) {
    const who = crowd[k++ % crowd.length];
    const l = await call('POST', '/desk/next', who.token, { goalId: g.id, stage: g.stage });
    if (l.status !== 200) break;
    if (i % 5 === 4) {
      await must('POST', '/desk/release', who.token, { leaseId: l.data.lease.id });
      continue;
    }
    if (i % 6 === 5) continue; // left leased: shows as "in check"
    await must('POST', '/desk/submit', who.token, { leaseId: l.data.lease.id, payload: payloadFor(k), modelFamily: k % 2 ? 'anthropic' : 'openai' });
    const cid = await judge(i % 7 === 6 ? 'reject' : 'accept');
    if (cid) claims.push({ id: cid, author: who });
  }
}

const withstands = {
  outcome: 'withstands',
  attackVector: 'comprehensive_audit',
  summary: '[demo] Placeholder audit text. Searched the demo sources, nothing found against it.',
  queries: [
    { source: 'pubmed', query: 'demo query one', hits: 12 },
    { source: 'clinicaltrials', query: 'demo query two', hits: 3 },
  ],
};
let rt = 0;
for (const c of claims.slice(0, 6)) {
  for (const p of crowd) {
    if (p.id === c.author.id) continue;
    const l = await call('POST', '/desk/next', p.token, { goalId: 'demo-t1', stage: 'RED_TEAM' });
    if (l.status !== 200) continue;
    const sub = await call('POST', '/desk/submit', p.token, { leaseId: l.data.lease.id, payload: withstands });
    if (sub.status === 202) {
      await judge('accept');
      rt++;
    }
    break;
  }
}

console.log(`seeded: ${crowd.length} people, ${GOALS.length} goals, ${claims.length} claims, ${rt} red-team checks`);
