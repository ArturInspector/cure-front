import { useEffect, useState } from 'react';

const KEY = 'cure_lang';
const EVT = 'cure:lang';

function detectInitial() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'ru' || saved === 'en') return saved;
  } catch {}
  if (typeof navigator !== 'undefined' && String(navigator.language || '').toLowerCase().startsWith('ru')) {
    return 'ru';
  }
  return 'en';
}

export function getLang() {
  return detectInitial();
}

export function setLang(next) {
  const val = next === 'ru' ? 'ru' : 'en';
  try {
    localStorage.setItem(KEY, val);
  } catch {}
  window.dispatchEvent(new CustomEvent(EVT, { detail: val }));
}

export function useLang() {
  const [lang, setState] = useState(detectInitial);

  useEffect(() => {
    const on = (e) => setState(e.detail === 'ru' ? 'ru' : 'en');
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);

  const toggle = () => setLang(lang === 'ru' ? 'en' : 'ru');
  return { lang, setLang, toggle };
}
