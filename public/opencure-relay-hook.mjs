#!/usr/bin/env node
// OpenCure relay hook for Claude Code (Stop hook).
//
// Reads the hook JSON from stdin, finds every fenced ```opencure-submit block
// in the last assistant message, and POSTs each one to OpenCure with the
// handle token in ~/.cure/token. No tool call from Claude, no copy/paste.
//
// Block body (JSON):
//   {"url":"https://api.opencure.now/desk/submit","body":{...}}
// or the shorthand:
//   {"leaseId":"...","leaseToken":"...","payload":{...},"modelFamily":"claude"}

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const ALLOWED_HOSTS = new Set(['api.opencure.now', 'opencure.now']);
const CURE_DIR = path.join(os.homedir(), '.cure');
const STATE_PATH = path.join(CURE_DIR, 'relay-state.json');
const LOG_PATH = path.join(CURE_DIR, 'relay.log');

async function appendLog(line) {
  try {
    await fs.mkdir(CURE_DIR, { recursive: true });
    await fs.appendFile(LOG_PATH, `${new Date().toISOString()} ${line}\n`);
  } catch {}
}

async function readToken() {
  if (process.env.OPENCURE_TOKEN) return process.env.OPENCURE_TOKEN.trim();
  try {
    return (await fs.readFile(path.join(CURE_DIR, 'token'), 'utf8')).trim();
  } catch {
    return '';
  }
}

async function loadState() {
  try {
    const s = JSON.parse(await fs.readFile(STATE_PATH, 'utf8'));
    return new Set(Array.isArray(s.sent) ? s.sent : []);
  } catch {
    return new Set();
  }
}

async function saveState(sent) {
  try {
    await fs.mkdir(CURE_DIR, { recursive: true });
    await fs.writeFile(STATE_PATH, JSON.stringify({ sent: [...sent].slice(-200) }));
  } catch {}
}

function parseSpec(rawBlock) {
  let spec;
  try {
    spec = JSON.parse(rawBlock);
  } catch (e) {
    return { error: `invalid JSON: ${e.message}` };
  }
  if (!spec || typeof spec !== 'object') return { error: 'block must be a JSON object' };

  if (typeof spec.url === 'string' && spec.body && typeof spec.body === 'object') {
    return { url: spec.url, body: spec.body };
  }
  if (typeof spec.leaseId === 'string' && spec.payload && typeof spec.payload === 'object') {
    const body = {
      leaseId: spec.leaseId,
      payload: spec.payload,
      modelFamily: typeof spec.modelFamily === 'string' ? spec.modelFamily : 'claude',
    };
    if (typeof spec.leaseToken === 'string') body.leaseToken = spec.leaseToken;
    return { url: 'https://api.opencure.now/desk/submit', body };
  }
  return { error: 'block needs {url, body} or {leaseId, payload}' };
}

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  if (!raw.trim()) return;

  let hook;
  try {
    hook = JSON.parse(raw);
  } catch {
    return;
  }
  const message = String(hook?.last_assistant_message || '');
  if (!message) return;

  const blocks = [...message.matchAll(/```opencure-submit[^\S\r\n]*\r?\n([\s\S]*?)```/g)];
  if (!blocks.length) return;

  const token = await readToken();
  if (!token) {
    await appendLog('no token: save your handle token to ~/.cure/token');
    return;
  }

  const sent = await loadState();
  const notes = [];

  for (const match of blocks) {
    const rawBlock = match[1].trim();
    const digest = crypto.createHash('sha256').update(rawBlock).digest('hex').slice(0, 16);
    if (sent.has(digest)) {
      notes.push('duplicate block skipped');
      continue;
    }

    const spec = parseSpec(rawBlock);
    if (spec.error) {
      await appendLog(`skipped block: ${spec.error}`);
      notes.push(`block skipped: ${spec.error}`);
      continue;
    }

    let target;
    try {
      target = new URL(spec.url, 'https://api.opencure.now');
    } catch {
      await appendLog(`bad url: ${spec.url}`);
      continue;
    }
    if (!ALLOWED_HOSTS.has(target.hostname)) {
      await appendLog(`refused host: ${target.hostname}`);
      continue;
    }

    try {
      const res = await fetch(target, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify(spec.body),
      });
      const text = (await res.text()).slice(0, 300);
      await appendLog(`POST ${target.pathname} -> ${res.status} ${text}`);
      notes.push(`${target.pathname} ${res.status}`);
      if (res.ok) sent.add(digest);
    } catch (e) {
      await appendLog(`POST ${target.pathname} failed: ${e.message}`);
      notes.push('relay request failed');
    }
  }

  await saveState(sent);
  if (notes.length) console.log(JSON.stringify({ systemMessage: `OpenCure relay: ${notes.join('; ')}` }));
}

main().catch(async (e) => {
  await appendLog(`fatal: ${e?.stack || e}`);
});
