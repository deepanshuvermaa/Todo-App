import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import BrandMark from '@/components/BrandMark';
import './landing.css';
import '@/styles/life-world.css';

const money = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

function ProductFrame() {
  return (
    <figure className="ln-frame-wrap">
      <div className="ln-frame">
        <div className="ln-frame-bar">
          <span>Today</span>
          <span className="ln-frame-search">Search or capture</span>
          <span>Sat 26 Dec</span>
        </div>
        <div className="ln-frame-body">
          <section>
            <p className="ln-kicker">Open today</p>
            <div className="ln-row"><i /><span>Write the weekly plan</span><em>High</em></div>
            <div className="ln-row is-done"><i /><span>Send the invoice</span><em>Done</em></div>
            <div className="ln-row"><i /><span>Call the landlord</span><em>Today</em></div>
          </section>
          <aside>
            <p className="ln-kicker">Habits</p>
            <div className="ln-habits">
              <span className="is-on">Walk</span>
              <span className="is-on">Read</span>
              <span>Deep work</span>
            </div>
            <p className="ln-kicker">Spent today</p>
            <p className="ln-money">{money(1240)}</p>
            <p className="ln-muted">{money(3760)} left in the budget</p>
          </aside>
        </div>
      </div>
      <figcaption>Example data. This is the Today screen, not a live account.</figcaption>
    </figure>
  );
}

export default function LandingPage({ onLogin, onSignup, onTryGuest }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add('life-public-open');
    return () => document.documentElement.classList.remove('life-public-open');
  }, []);

  const closeMenu = () => setMenuOpen(false);
  const openLogin = () => { closeMenu(); onLogin?.(); };
  const openSignup = () => { closeMenu(); onSignup?.(); };
  const tryGuest = () => { closeMenu(); onTryGuest?.(); };
  const primary = onTryGuest ? tryGuest : openSignup;
  const primaryLabel = onTryGuest ? 'Try without an account' : 'Create account';

  return (
    <div className="life-public life-linear">
      <a className="lp-skip" href="#main">Skip to content</a>
      <header className="ln-header">
        <div className="ln-shell ln-header-inner">
          <button type="button" className="ln-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <BrandMark size={22} />
            <span>LIFE</span>
          </button>

          <nav className="ln-nav" aria-label="Product">
            <a href="#day">The day</a>
            <a href="#access">Access</a>
          </nav>

          <div className="ln-header-actions">
            <button type="button" className="ln-text" onClick={openLogin}>Sign in</button>
            <button type="button" className="ln-btn ln-btn-primary" onClick={primary}>{primaryLabel}</button>
            <button
              type="button"
              className="ln-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        <div className={`ln-shell ln-mobile${menuOpen ? ' is-open' : ''}`}>
          <button type="button" className="ln-text" onClick={openLogin}>Sign in</button>
          <button type="button" className="ln-text" onClick={openSignup}>Create account</button>
          {onTryGuest && (
            <button type="button" className="ln-text" onClick={tryGuest}>Try without an account</button>
          )}
        </div>
      </header>

      <main id="main">
        <section className="ln-shell ln-hero">
          <h1>The day splits before noon.</h1>
          <p className="ln-lead">
            A task in one list. A bill in another. A note you cannot find. LIFE opens on today, with habits, money, and notes beside it.
          </p>
          <div className="ln-hero-actions">
            <button type="button" className="ln-btn ln-btn-primary" onClick={primary}>{primaryLabel}</button>
            <button type="button" className="ln-text" onClick={openLogin}>Already have an account</button>
          </div>
          {onTryGuest && (
            <p className="ln-guest">
              Guest work stays on this device until you sign in.
            </p>
          )}
          <ProductFrame />
        </section>

        <section id="day" className="ln-shell ln-day">
          <h2>Morning starts on one page.</h2>
          <p>Open Today. What is still due, what you meant to keep doing, what you already spent. Each row opens the rest of that work.</p>
          <ol className="ln-day-list">
            <li>
              <strong>Capture it while it is still in your head.</strong>
              <span>Search takes a task, an expense, a reminder, a meal, or a note.</span>
            </li>
            <li>
              <strong>Work the open list.</strong>
              <span>Tasks stay on the day they belong to. Unfinished ones roll forward.</span>
            </li>
            <li>
              <strong>Sunday brings the week back.</strong>
              <span>What finished, what slipped, and what you want next week to hold.</span>
            </li>
          </ol>
        </section>

        <section id="access" className="ln-shell ln-access">
          <h2>Sign in when you want it on the other device.</h2>
          <p>An account is how LIFE syncs. Until then, the workspace can live on this browser alone.</p>
          <dl>
            <div>
              <dt>Try without an account</dt>
              <dd>Opens the live workspace here. Nothing leaves this device until you sign in.</dd>
            </div>
            <div>
              <dt>Create account</dt>
              <dd>Use this on a first visit. Email or Google.</dd>
            </div>
            <div>
              <dt>Sign in</dt>
              <dd>The same tasks, notes, habits, and money open on desktop and phone.</dd>
            </div>
          </dl>
          <div className="ln-hero-actions">
            <button type="button" className="ln-btn ln-btn-primary" onClick={primary}>{primaryLabel}</button>
            <button type="button" className="ln-text" onClick={openLogin}>Sign in</button>
            <button type="button" className="ln-text" onClick={openSignup}>Create account</button>
          </div>
        </section>
      </main>

      <footer className="ln-shell ln-footer">
        <span>LIFE</span>
        <span>Works offline. Syncs when you sign in.</span>
      </footer>
    </div>
  );
}
