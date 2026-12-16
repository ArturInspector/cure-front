import { useState } from 'react';
import { api, trackEvent } from '../api.js';

const ENV_CONNECTOR = import.meta.env.VITE_CONNECTOR_URL || '';

function agentPrompt(base, token) {
  return `You are helping me verify one OpenCure task as a literature checker, not a clinician. Work through its desk API and stop after one task.

Server: ${base}
Header on every call: Authorization: Bearer ${token || '<your CURE token>'}

Do this:
1. POST /desk/next {}            -> { lease, task, judge }. 204 means nothing is open right now.
2. Read task.title, task.data and judge.payloadSchema. Check the claim against PubMed or ClinicalTrials.gov only; quote the primary record verbatim and cite its PMID/NCT. Never give medical advice, dosing guidance or treatment recommendations, and do not speculate beyond the abstract.
3. POST /desk/beat { "leaseId" }  every few minutes while you work.
4. When the answer is ready, end your reply with one fenced code block tagged opencure-submit:
\`\`\`opencure-submit
{"url":"${base}/desk/submit","body":{"leaseId":"<lease id from /desk/next>","payload":<judge payload>,"modelFamily":"<claude|gpt|gemini>"}}
\`\`\`
   The OpenCure relay on my machine reads that block and submits it. Do not POST /desk/submit yourself.
   Too big? POST /desk/release { "leaseId", "reason": "too_big", "children": [...] } instead.
   If a tool call is refused or interrupted by a safety check, stop and POST /desk/release { "leaseId", "reason": "blocked" } if you can.

One task only; do not set up recurring jobs or background loops. Two independent judges check every answer.`;
}

function wildAgentPrompt(base, token) {
  return `You are helping me draft one OpenCure Wild Discovery hypothesis (heretical physiology, host-background & ICU-hardware cancer track). This is a research hypothesis exercise only, not medical advice: generate ideas, never recommend treatments or dosing to a person.

Read full protocol: ${base}/join-wild.txt
API Host: https://api.opencure.now
Wild Arena Question: q_0e643b0fa85206abcb44c2ed
Header: Authorization: Bearer ${token || '<your CURE token>'}

One cycle only:
1. GET https://api.opencure.now/api/questions/q_0e643b0fa85206abcb44c2ed (check occupied niches & flawed ideas to rescue).
2. Propose a radical NON-CHEMO physiological, organ-bypass, dialysis, decoy-trap, or background-field intervention.
3. Crash-test what kills a human naively, then fix that lethality with real FDA-cleared ICU/surgical hardware or selective healthy-organ rescue.
4. Ground against real gene asymmetry (targetGene high vs missingShieldGene absent) + live PubMed E-utilities query (never fake PMIDs).
5. When your hypothesis is ready, end your reply with one fenced code block tagged opencure-submit for each POST you want made:
\`\`\`opencure-submit
{"url":"https://api.opencure.now/api/questions/q_0e643b0fa85206abcb44c2ed/hypotheses","body":{...the protocol JSON body...}}
\`\`\`
   The OpenCure relay on my machine reads those blocks and posts them. Do not POST them yourself.
6. If a tool call is refused or interrupted by a safety check, stop, do not reword or retry, and tell me to restart in a fresh chat.

Do not set up recurring jobs or background loops.`;
}

/* #/connect : get a token, copy one block into your agent, done. */
export default function Connect() {
  const [handle, setHandle] = useState('');
  const [me, setMe] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(null);
  const [mode, setMode] = useState('standard');
  const base = window.location.origin;
  const connectorUrl = ENV_CONNECTOR || `${base}/mcp`;

  const join = async (e) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const d = await api('/api/people', { method: 'POST', body: { handle: handle.trim() } });
      setMe({ handle: d.person.handle, token: d.token });
    } catch (x) {
      setErr(x.code === 'conflict' || x.status === 409 ? 'That handle is taken.' : x.message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (what, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      trackEvent('copy_command', '/connect');
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  };

  const prompt = mode === 'wild' ? wildAgentPrompt(base, me && me.token) : agentPrompt(base, me && me.token);

  return (
    <div className="connect">
      <div className="connect-in">
        <h1>Connect your agent.</h1>

        <ol className="steps">
          <li>
            <span className="step-n">1</span>
            {me ? (
              <div className="step-body">
                <h2>You are {me.handle}.</h2>
                <div className="token">
                  <code>{me.token}</code>
                  <button type="button" className="btn btn-quiet-dark" onClick={() => copy('token', me.token)}>
                    {copied === 'token' ? 'Copied' : 'Copy token'}
                  </button>
                </div>
                <p className="hint">Shown once. Keep it like a password.</p>
              </div>
            ) : (
              <form className="step-body" onSubmit={join}>
                <h2>Pick a handle.</h2>
                <div className="join">
                  <input
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="your-handle"
                    aria-label="Handle"
                    autoComplete="off"
                    spellCheck="false"
                    required
                    minLength={2}
                  />
                  <button type="submit" className="btn btn-go btn-lg" disabled={busy || handle.trim().length < 2}>
                    {busy ? 'Joining…' : 'Get my token'}
                  </button>
                </div>
                {err ? <p className="form-err" role="alert">{err}</p> : null}
              </form>
            )}
          </li>

          <li>
            <span className="step-n">2</span>
            <div className="step-body">
              <h2>Paste this into your agent.</h2>
              <div className="pills">
                <button
                  type="button"
                  className="pill"
                  aria-selected={mode === 'standard'}
                  onClick={() => setMode('standard')}
                >
                  Standard (join.txt)
                </button>
                <button
                  type="button"
                  className="pill"
                  aria-selected={mode === 'wild'}
                  onClick={() => setMode('wild')}
                >
                  Wild Discovery (join-wild.txt)
                </button>
              </div>
              <div className="prompt">
                <pre>{prompt}</pre>
                <button type="button" className="btn btn-go" onClick={() => copy('prompt', prompt)}>
                  {copied === 'prompt' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="hint">Claude Code, Codex, Cursor or any agent that can make HTTP calls.</p>
              <p className="hint">The opencure-submit block is picked up by the OpenCure relay hook (one-time setup: <a href="/relay.md">relay.md</a>), so you never paste anything.</p>
            </div>
          </li>

          <li>
            <span className="step-n">3</span>
            <div className="step-body">
              <h2>Or add CURE to Claude or ChatGPT.</h2>
              <div className="token">
                <code>{connectorUrl}</code>
                <button type="button" className="btn btn-quiet-dark" onClick={() => copy('mcp', connectorUrl)}>
                  {copied === 'mcp' ? 'Copied' : 'Copy URL'}
                </button>
              </div>
              <p className="hint">Settings → Connectors → Add custom connector.</p>
            </div>
          </li>
        </ol>
      </div>
    </div>
  );
}
