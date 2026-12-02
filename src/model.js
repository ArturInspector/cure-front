// How engine states read on screen. One colour per channel, used everywhere.

export function channelOf(task) {
  switch (task.status) {
    case 'closed':
      return 'checked';
    case 'leased':
    case 'judging':
      return 'working';
    case 'stopped':
      return 'stopped';
    default:
      return 'open';
  }
}

export const CHANNEL_LABEL = {
  checked: 'Checked',
  open: 'Open',
  working: 'In work',
  stopped: 'Stopped',
};

export const LEVEL = {
  proposed: { ch: 'open', label: 'Proposed' },
  'machine-verified': { ch: 'checked', label: 'Verified' },
  reproduced: { ch: 'checked', label: 'Reproduced' },
  disputed: { ch: 'working', label: 'Disputed' },
  refuted: { ch: 'refuted', label: 'Refuted' },
};
export const levelOf = (l) => LEVEL[l] || { ch: 'open', label: l };

export const STAGE = {
  T1: 'Search',
  T2_GPU: 'Simulation',
  T2_CPU: 'Recheck',
  T3: 'Dossier',
  RED_TEAM: 'Red team',
};
export const stageLabel = (s) => STAGE[s] || s;

export const isWork = (t) => t.kind !== 'composite' && t.stage !== 'RED_TEAM';
export const isAttack = (t) => t.stage === 'RED_TEAM';

export const fmt = (n) => (n == null ? '—' : new Intl.NumberFormat('en-US').format(n));

export function seedHash(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export const hue = (s) => seedHash(s) % 360;

export const shortId = (id) => (id && id.length > 12 ? id.slice(0, 8) : id);

/** "[demo] Compound A · Target 1" → { demo: true, text: "Compound A · Target 1" } */
export function cleanTitle(t) {
  const m = String(t || '').match(/^\[demo\]\s*(.*)$/i);
  return m ? { demo: true, text: m[1] } : { demo: false, text: t || '' };
}
