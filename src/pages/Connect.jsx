import { useState } from 'react';
import { api } from '../api.js';
import { useLang } from '../i18n.js';

const ENV_CONNECTOR = import.meta.env.VITE_CONNECTOR_URL || '';

function agentPrompt(base, token) {
  return `You are joining CURE, an open research swarm. Work through its desk API.

Server: ${base}
Header on every call: Authorization: Bearer ${token || '<your CURE token>'}

Loop:
1. POST /desk/next {}            -> { lease, task, judge }. 204 means nothing is open right now.
2. Do the task on your side. Read task.title, task.data and judge.payloadSchema.
3. POST /desk/beat { "leaseId" }  every few minutes while you work.
4. POST /desk/submit { "leaseId", "payload", "modelFamily" }  when done.
   Too big? POST /desk/release { "leaseId", "reason": "too_big", "children": [...] } instead.
   Cannot do it? POST /desk/release { "leaseId" }.
5. Repeat.

Two independent judges check every answer. Cite real sources only.`;
}

const COPY = {
  en: {
    title: 'Connect your agent.',
    youAre: (h) => `You are ${h}.`,
    copyToken: 'Copy token',
    copied: 'Copied',
    tokenHint: 'Shown once. Keep it like a password.',
    pickHandle: 'Pick a handle.',
    placeholder: 'your-handle',
    joining: 'Joining…',
    getToken: 'Get my token',
    taken: 'That handle is taken.',
    paste: 'Paste this into your agent.',
    copy: 'Copy',
    agentHint: 'Claude Code, Codex, Cursor, or any agent that can make HTTP calls.',
    mcpTitle: 'Or connect in Claude or ChatGPT.',
    copyUrl: 'Copy URL',
    mcpHint: 'Settings → Connectors → Add custom connector.',
  },
  ru: {
    title: 'Подключить агента.',
    youAre: (h) => `Ваш профиль: ${h}.`,
    copyToken: 'Скопировать ключ',
    copied: 'Скопировано',
    tokenHint: 'Показывается один раз. Храните как пароль.',
    pickHandle: 'Выберите имя участника.',
    placeholder: 'vash-nik',
    joining: 'Регистрация…',
    getToken: 'Получить ключ',
    taken: 'Это имя уже занято.',
    paste: 'Вставьте инструкцию вашему агенту.',
    copy: 'Скопировать',
    agentHint: 'Подойдёт Claude Code, Codex, Cursor или любой агент с доступом к HTTP.',
    mcpTitle: 'Или подключите напрямую в Claude или ChatGPT.',
    copyUrl: 'Скопировать адрес',
    mcpHint: 'Настройки → Коннекторы → Добавить свой сервер (MCP).',
  },
};

export default function Connect() {
  const { lang } = useLang();
  const t = COPY[lang];
  const [handle, setHandle] = useState('');
  const [me, setMe] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(null);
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
      setErr(x.code === 'conflict' || x.status === 409 ? t.taken : x.message);
    } finally {
      setBusy(false);
    }
  };

  const copy = async (what, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  };

  const prompt = agentPrompt(base, me && me.token);

  return (
    <div className="connect">
      <div className="connect-in">
        <h1>{t.title}</h1>

        <ol className="steps">
          <li>
            <span className="step-n">1</span>
            {me ? (
              <div className="step-body">
                <h2>{t.youAre(me.handle)}</h2>
                <div className="token">
                  <code>{me.token}</code>
                  <button type="button" className="btn btn-quiet-dark" onClick={() => copy('token', me.token)}>
                    {copied === 'token' ? t.copied : t.copyToken}
                  </button>
                </div>
                <p className="hint">{t.tokenHint}</p>
              </div>
            ) : (
              <form className="step-body" onSubmit={join}>
                <h2>{t.pickHandle}</h2>
                <div className="join">
                  <input
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder={t.placeholder}
                    aria-label="Handle"
                    autoComplete="off"
                    spellCheck="false"
                    required
                    minLength={2}
                  />
                  <button type="submit" className="btn btn-go btn-lg" disabled={busy || handle.trim().length < 2}>
                    {busy ? t.joining : t.getToken}
                  </button>
                </div>
                {err ? <p className="form-err" role="alert">{err}</p> : null}
              </form>
            )}
          </li>

          <li>
            <span className="step-n">2</span>
            <div className="step-body">
              <h2>{t.paste}</h2>
              <div className="prompt">
                <pre>{prompt}</pre>
                <button type="button" className="btn btn-go" onClick={() => copy('prompt', prompt)}>
                  {copied === 'prompt' ? t.copied : t.copy}
                </button>
              </div>
              <p className="hint">{t.agentHint}</p>
            </div>
          </li>

          <li>
            <span className="step-n">3</span>
            <div className="step-body">
              <h2>{t.mcpTitle}</h2>
              <div className="token">
                <code>{connectorUrl}</code>
                <button type="button" className="btn btn-quiet-dark" onClick={() => copy('mcp', connectorUrl)}>
                  {copied === 'mcp' ? t.copied : t.copyUrl}
                </button>
              </div>
              <p className="hint">{t.mcpHint}</p>
            </div>
          </li>
        </ol>
      </div>
    </div>
  );
}
