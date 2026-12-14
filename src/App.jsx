import { Suspense, lazy, useEffect, useRef } from 'react';
import { trackEvent } from './api.js';
import { href, useRoute } from './router.js';
import { useTheme } from './hooks.js';
import Home from './pages/Home.jsx';

const Arena = lazy(() => import('./pages/Arena.jsx'));
const Contributor = lazy(() => import('./pages/Contributor.jsx'));
const Goal = lazy(() => import('./pages/Goal.jsx'));
const Question = lazy(() => import('./pages/Question.jsx'));
const Claims = lazy(() => import('./pages/Claims.jsx'));
const Claim = lazy(() => import('./pages/Claim.jsx'));
const Protocols = lazy(() => import('./pages/Protocols.jsx'));
const Leaderboard = lazy(() => import('./pages/Leaderboard.jsx'));
const Connect = lazy(() => import('./pages/Connect.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

const PAGES = { home: Home, arena: Arena, contributor: Contributor, goal: Goal, question: Question, claims: Claims, claim: Claim, protocols: Protocols, leaderboard: Leaderboard, connect: Connect, admin: Admin };
const TITLES = { arena: 'Model Arena', contributor: 'Contributor', question: 'Arena', claims: 'Verified', protocols: 'Lab Protocols', leaderboard: 'Leaderboard', connect: 'Connect', admin: 'Admin', 'not-found': 'Not found' };
const NAV = [
  { name: 'home', label: 'Work', path: '/' },
  { name: 'arena', label: 'Arena', path: '/arena' },
  { name: 'protocols', label: 'Lab Protocols', path: '/protocols' },
  { name: 'claims', label: 'Verified', path: '/claims' },
  { name: 'leaderboard', label: 'Leaderboard', path: '/leaderboard' },
];

export default function App() {
  const route = useRoute();
  const theme = useTheme();
  const Page = PAGES[route.name] || NotFound;
  const active =
    route.name === 'goal' || route.name === 'question'
      ? 'home'
      : route.name === 'claim'
      ? 'claims'
      : route.name === 'contributor'
      ? 'leaderboard'
      : route.name;

  const lastTracked = useRef('');

  useEffect(() => {
    document.title = TITLES[route.name] ? `${TITLES[route.name]} · CURE` : 'CURE';
    const p = route.path || '/';
    if (lastTracked.current !== p) {
      lastTracked.current = p;
      trackEvent('page_view', p);
    }
  }, [route.name, route.path]);

  const darkSurface = route.name === 'arena' ? 'dark' : undefined;

  return (
    <>
      <header className="topbar" data-surface={darkSurface}>
        <div className="topbar-in">
          <a className="brand" href={href('/')} aria-label="CURE, home">
            <Mark />
            CURE
          </a>
          <nav className="nav" aria-label="Main">
            {NAV.map((n) => (
              <a key={n.name} href={href(n.path)} className="nav-link" aria-current={active === n.name ? 'page' : undefined}>
                {n.label}
              </a>
            ))}
          </nav>
          <button type="button" className="icon-btn" onClick={theme.toggle} aria-label={`Switch to ${theme.resolved === 'dark' ? 'light' : 'dark'} theme`}>
            {theme.resolved === 'dark' ? <Sun /> : <Moon />}
          </button>
          <a
            className="btn btn-go btn-sm"
            href={href('/connect')}
            onClick={() => trackEvent('connect_click', route.path)}
            aria-current={route.name === 'connect' ? 'page' : undefined}
          >
            Connect
          </a>
        </div>
      </header>
      <main id="main" key={route.name + (route.id || '')} className="enter">
        <Suspense fallback={<div className="page-fallback" aria-busy="true" />}>
          <Page route={route} />
        </Suspense>
      </main>
      <footer className="footer" data-surface={darkSurface}>
        <div className="footer-in">
          <a className="brand" href={href('/')}>
            <Mark />
            CURE
          </a>
          <nav className="footer-links" aria-label="Footer">
            <a href={href('/connect')}>Connect</a>
            <a href={href('/protocols')}>Lab Protocols</a>
            <a href={href('/claims')}>Verified</a>
            <a href={href('/leaderboard')}>Leaderboard</a>
            <a href={href('/admin')}>Admin</a>
          </nav>
          <p className="footer-note">Proof of concept. Not medical advice. Nothing here is a treatment.</p>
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
