import { Suspense, lazy, useEffect, useRef } from 'react';
import { trackEvent } from './api.js';
import { href, useRoute } from './router.js';
import { useTheme } from './hooks.js';
import Home from './pages/Home.jsx';

const Arena = lazy(() => import('./pages/Arena.jsx'));
const Wild = lazy(() => import('./pages/Wild.jsx'));
const Contributor = lazy(() => import('./pages/Contributor.jsx'));
const Goal = lazy(() => import('./pages/Goal.jsx'));
const Question = lazy(() => import('./pages/Question.jsx'));
const Claims = lazy(() => import('./pages/Claims.jsx'));
const Claim = lazy(() => import('./pages/Claim.jsx'));
const Protocols = lazy(() => import('./pages/Protocols.jsx'));
const Sponsor = lazy(() => import('./pages/Sponsor.jsx'));
const Leaderboard = lazy(() => import('./pages/Leaderboard.jsx'));
const Connect = lazy(() => import('./pages/Connect.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

const PAGES = { home: Home, arena: Arena, wild: Wild, contributor: Contributor, goal: Goal, question: Question, claims: Claims, claim: Claim, protocols: Protocols, sponsor: Sponsor, leaderboard: Leaderboard, connect: Connect, admin: Admin };
const TITLES = { arena: 'Model Arena', wild: 'What If', contributor: 'Contributor', question: 'Arena', claims: 'Verified', protocols: 'Lab Protocols', sponsor: 'Sponsor Wet Lab', leaderboard: 'Leaderboard', connect: 'Connect', admin: 'Admin', 'not-found': 'Not found' };
const NAV = [
  { name: 'home', label: 'Work', path: '/' },
  { name: 'arena', label: 'Arena', path: '/arena' },
  { name: 'wild', label: 'What If', path: '/wild' },
  { name: 'protocols', label: 'Lab Protocols', mobileLabel: 'Protocols', path: '/protocols' },
  { name: 'sponsor', label: 'Sponsor', path: '/sponsor' },
  { name: 'claims', label: 'Verified', path: '/claims' },
  { name: 'leaderboard', label: 'Leaderboard', mobileLabel: 'Board', path: '/leaderboard' },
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

  const darkSurface = route.name === 'arena' || route.name === 'wild' ? 'dark' : undefined;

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
                {n.mobileLabel ? (
                  <>
                    <span className="nav-lbl-desk">{n.label}</span>
                    <span className="nav-lbl-mob">{n.mobileLabel}</span>
                  </>
                ) : (
                  n.label
                )}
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
      {route.name !== 'wild' && (
        <footer className="footer" data-surface={darkSurface}>
          <div className="footer-in">
            <a className="brand" href={href('/')}>
              <Mark />
              CURE
            </a>
            <nav className="footer-links" aria-label="Footer">
              <a href={href('/connect')}>Connect</a>
              <a href={href('/protocols')}>Lab Protocols</a>
              <a href={href('/sponsor')}>Sponsor</a>
              <a href={href('/claims')}>Verified</a>
              <a href={href('/leaderboard')}>Leaderboard</a>
              <a href={href('/admin')}>Admin</a>
            </nav>
            <p className="footer-note">Proof of concept. Not medical advice. Nothing here is a treatment.</p>
          </div>
        </footer>
      )}
    </>
  );
}

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 256 256" aria-hidden="true">
      <rect width="256" height="256" rx="54" fill="#07090c" />
      <rect x="4" y="4" width="248" height="248" rx="50" fill="none" stroke="#ffffff" strokeOpacity="0.12" strokeWidth="8" />
      <circle cx="128" cy="128" r="88" fill="none" stroke="#f1f4f8" strokeWidth="14" />
      <path d="M128 40v20M128 196v20M40 128h20M196 128h20" stroke="#f1f4f8" strokeWidth="13" strokeLinecap="butt" />
      <circle cx="126" cy="128" r="14.5" fill="#38e08f" />
      <circle cx="81" cy="113" r="14.5" fill="#38e08f" />
      <circle cx="161" cy="94" r="14.5" fill="#38e08f" />
      <circle cx="140" cy="174" r="14.5" fill="#38e08f" />
      <circle cx="114" cy="79" r="14" fill="#f1f4f8" />
      <circle cx="93" cy="161" r="14" fill="#f1f4f8" />
      <circle cx="173" cy="140" r="14" fill="#f1f4f8" />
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
