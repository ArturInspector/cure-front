import { Suspense, lazy, useEffect } from 'react';
import { href, useRoute } from './router.js';
import { useTheme } from './hooks.js';
import { useLang } from './i18n.js';
import Home from './pages/Home.jsx';

const Goal = lazy(() => import('./pages/Goal.jsx'));
const Question = lazy(() => import('./pages/Question.jsx'));
const Claims = lazy(() => import('./pages/Claims.jsx'));
const Claim = lazy(() => import('./pages/Claim.jsx'));
const Protocols = lazy(() => import('./pages/Protocols.jsx'));
const Leaderboard = lazy(() => import('./pages/Leaderboard.jsx'));
const Connect = lazy(() => import('./pages/Connect.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

const PAGES = { home: Home, goal: Goal, question: Question, claims: Claims, claim: Claim, protocols: Protocols, leaderboard: Leaderboard, connect: Connect, admin: Admin };
const TITLES = {
  en: { question: 'Arena', claims: 'Verified', protocols: 'Lab Protocols', leaderboard: 'Leaderboard', connect: 'Connect', admin: 'Admin', 'not-found': 'Not found' },
  ru: { question: 'Арена', claims: 'Проверено', protocols: 'Протоколы', leaderboard: 'Рейтинг', connect: 'Подключение', admin: 'Управление', 'not-found': 'Не найдено' },
};
const NAV = [
  { name: 'home', en: 'Work', ru: 'Задачи', path: '/' },
  { name: 'protocols', en: 'Lab Protocols', ru: 'Протоколы', path: '/protocols' },
  { name: 'claims', en: 'Verified', ru: 'Проверено', path: '/claims' },
  { name: 'leaderboard', en: 'Leaderboard', ru: 'Рейтинг', path: '/leaderboard' },
];

export default function App() {
  const route = useRoute();
  const theme = useTheme();
  const { lang, toggle: toggleLang } = useLang();
  const Page = PAGES[route.name] || NotFound;
  const active = route.name === 'goal' || route.name === 'question' ? 'home' : route.name === 'claim' ? 'claims' : route.name;

  useEffect(() => {
    const title = TITLES[lang][route.name];
    document.title = title ? `${title} · CURE` : 'CURE';
  }, [route.name, lang]);

  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <a className="brand" href={href('/')} aria-label="CURE, home">
            <Mark />
            CURE
          </a>
          <nav className="nav" aria-label="Main">
            {NAV.map((n) => (
              <a key={n.name} href={href(n.path)} className="nav-link" aria-current={active === n.name ? 'page' : undefined}>
                {n[lang]}
              </a>
            ))}
          </nav>
          <button type="button" className="lang-btn" onClick={toggleLang} aria-label="Switch language">
            {lang === 'ru' ? 'EN' : 'RU'}
          </button>
          <button type="button" className="icon-btn" onClick={theme.toggle} aria-label={`Switch to ${theme.resolved === 'dark' ? 'light' : 'dark'} theme`}>
            {theme.resolved === 'dark' ? <Sun /> : <Moon />}
          </button>
          <a className="btn btn-go btn-sm" href={href('/connect')} aria-current={route.name === 'connect' ? 'page' : undefined}>
            {lang === 'ru' ? 'Подключить' : 'Connect'}
          </a>
        </div>
      </header>
      <main id="main" key={route.name + (route.id || '')} className="enter">
        <Suspense fallback={<div className="page-fallback" aria-busy="true" />}>
          <Page route={route} />
        </Suspense>
      </main>
      <footer className="footer">
        <div className="footer-in">
          <a className="brand" href={href('/')}>
            <Mark />
            CURE
          </a>
          <nav className="footer-links" aria-label="Footer">
            <a href={href('/connect')}>{lang === 'ru' ? 'Подключить' : 'Connect'}</a>
            <a href={href('/protocols')}>{lang === 'ru' ? 'Протоколы' : 'Lab Protocols'}</a>
            <a href={href('/claims')}>{lang === 'ru' ? 'Проверено' : 'Verified'}</a>
            <a href={href('/leaderboard')}>{lang === 'ru' ? 'Рейтинг' : 'Leaderboard'}</a>
            <a href={href('/admin')}>{lang === 'ru' ? 'Управление' : 'Admin'}</a>
          </nav>
          <p className="footer-note">
            {lang === 'ru'
              ? 'Исследовательский прототип. Не является медицинской рекомендацией или способом лечения.'
              : 'Proof of concept. Not medical advice. Nothing here is a treatment.'}
          </p>
        </div>
      </footer>
    </>
  );
}

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="6.6" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.6" />
      <path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="12" r="2.6" fill="var(--go)" />
    </svg>
  );
}

const Sun = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
const Moon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);
