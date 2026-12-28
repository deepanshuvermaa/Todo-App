import React, { useEffect, useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Theme } from '@astryxdesign/core/theme';
import { Text } from '@astryxdesign/core/Text';
import { themes, defaultThemeSlug } from '@/astryx-themes';
import useAppStore from '@/store/useAppStore';
import Sidebar from './components/Sidebar';
import MobileBottomNav from './components/MobileBottomNav';
import GlobalSearch from './components/GlobalSearch';
import ErrorBoundary from './components/ErrorBoundary';
import TaskManager from '@/features/tasks/TaskManager';
import Dashboard from '@/features/dashboard/Dashboard';
import GlobalVoiceButton from './components/GlobalVoiceButton';
import LivePushBanner from './components/LivePushBanner';
import InteractiveOnboarding from './components/Onboarding/InteractiveOnboarding';
import LoadingScreen from './components/LoadingScreen';
import { consumeAndRunPendingGoogleSync } from './services/googleConnectorsService';
import { pushLiveNotification } from './services/notificationService';
import AuthModal from '@/features/auth/AuthModal';
import LandingPage from '@/pages/LandingPage';
import useKeyboardShortcuts from '@/hooks/useKeyboardShortcuts';
import NavIcon from './components/NavIcons';
import { canvasAppRoutes, canvasPublicRoutes, configureCanvas } from '@/features/canvas';
import './index.css';
import './styles/life-world.css';

const ExpenseManager = lazy(() => import('@/features/expenses/ExpenseManager'));
const NotesManager = lazy(() => import('@/features/notes/NotesManager'));
const HabitTracker = lazy(() => import('@/features/habits/HabitTracker'));
const MealTracker = lazy(() => import('@/features/meals/MealTracker'));
const AlarmManager = lazy(() => import('@/features/alarms/AlarmManager'));
const SimpleMovieRecommendations = lazy(() => import('@/features/movies/SimpleMovieRecommendations'));
const CallReminders = lazy(() => import('@/features/reminders/CallReminders'));
const DailyJournal = lazy(() => import('@/features/journal/DailyJournal'));
const BucketList = lazy(() => import('@/features/bucket/BucketList'));
const Settings = lazy(() => import('@/features/settings/Settings'));
const VoiceCommands = lazy(() => import('@/features/voice/VoiceCommands'));
const TextExtraction = lazy(() => import('@/features/ocr/TextExtraction'));
const LinkManager = lazy(() => import('@/features/links/LinkManager'));
const History = lazy(() => import('@/features/history/History'));
const About = lazy(() => import('@/features/about/About'));
const SundayRitual = lazy(() => import('@/features/sundayRitual/SundayRitual'));
const AdminPanel = lazy(() => import('@/features/admin/AdminPanel'));

function AppContent() {
  const {
    initialize,
    enterGuestMode,
    isLoading,
    darkMode,
    isAuthenticated,
    isGuest,
    userRole
  } = useAppStore();
  const isAdmin = !isGuest && userRole === 'super_admin';

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('life_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleSetSidebarCollapsed = (next) => {
    setSidebarCollapsed(next);
    try {
      localStorage.setItem('life_sidebar_collapsed', String(next));
    } catch { /* ignore */ }
  };

  const handleToggleSidebarMenu = () => {
    if (window.innerWidth < 768) {
      setMobileMenuOpen((prev) => !prev);
      return;
    }
    handleSetSidebarCollapsed(!sidebarCollapsed);
  };

  useEffect(() => {
    const openTour = () => setShowOnboarding(true);
    const openAuth = () => setShowAuthModal(true);
    window.addEventListener('life:open-onboarding', openTour);
    window.addEventListener('life:open-auth', openAuth);
    return () => {
      window.removeEventListener('life:open-onboarding', openTour);
      window.removeEventListener('life:open-auth', openAuth);
    };
  }, []);

  useEffect(() => {
    configureCanvas({
      onAuthExpired: () => useAppStore.getState().signOut(),
      onAddToNotes: async ({ id, title, url, thumbnail }) => {
        let images = [];
        if (thumbnail) {
          const dataUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.onerror = () => resolve('');
            reader.readAsDataURL(thumbnail);
          });
          if (dataUrl) {
            images = [
              {
                id: `canvas_${id}_${Date.now()}`,
                url: dataUrl,
                name: `${title || 'Canvas'}.webp`
              }
            ];
          }
        }
        const safeTitle = title || 'Untitled Canvas';
        const linkMd = `[Open Canvas: ${safeTitle}](${url})`;
        const content =
          images.length > 0
            ? `${linkMd}\n\n![${safeTitle}](image://${images[0].id})`
            : linkMd;
        await useAppStore.getState().addNote({
          title: safeTitle,
          content,
          folder: 'Ideas',
          tags: ['canvas'],
          images
        });
      }
    });
    initialize();
  }, []);

  useEffect(() => {
    if (!isAuthenticated || isLoading) return;
    consumeAndRunPendingGoogleSync(useAppStore.getState()).then((res) => {
      if (res && res.syncedApps.length > 0) {
        pushLiveNotification({
          category: 'Google Ecosystem',
          headline: `Connected ${res.syncedApps.length} Google app${res.syncedApps.length === 1 ? '' : 's'}`,
          subtitle: `Synced ${res.totalItems} item${res.totalItems === 1 ? '' : 's'} into your workspace automatically`,
          badgeText: 'Connected',
          badgeTone: 'emerald',
          progress: 100
        });
      }
    });
  }, [isAuthenticated, isLoading]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    document.documentElement.classList.add('life-app-open');
    return () => document.documentElement.classList.remove('life-app-open');
  }, [isAuthenticated]);

  useKeyboardShortcuts([
    { keys: ['ctrl+k'], handler: () => setSearchOpen(true), description: 'Open global search' },
    { keys: ['meta+k'], handler: () => setSearchOpen(true), description: 'Open global search (Mac)' },
    { keys: ['Escape'], handler: () => setSearchOpen(false), description: 'Close search / modals' },
    { keys: ['d'], handler: () => navigate('/'), description: 'Go to Dashboard' },
    { keys: ['t'], handler: () => navigate('/tasks'), description: 'Go to Tasks' },
    { keys: ['n'], handler: () => navigate('/notes'), description: 'Go to Notes' },
    { keys: ['e'], handler: () => navigate('/expenses'), description: 'Go to Expenses' },
    { keys: ['h'], handler: () => navigate('/habits'), description: 'Go to Habits' },
    { keys: ['j'], handler: () => navigate('/journal'), description: 'Go to Journal' },
    { keys: ['?'], handler: () => navigate('/about'), description: 'Go to About/Help' },
    { keys: [','], handler: () => navigate('/settings'), description: 'Go to Settings' }
  ]);

  if (location.pathname.startsWith('/canvas/s/')) {
    return (
      <Theme theme={themes[defaultThemeSlug]} mode={darkMode ? 'dark' : 'light'}>
        <Suspense fallback={null}>
          <Routes>
            {canvasPublicRoutes.map((r) => <Route key={r.path} path={r.path} element={r.element} />)}
          </Routes>
        </Suspense>
      </Theme>
    );
  }

  if (isLoading) {
    return (
      <Theme theme={themes[defaultThemeSlug]} mode={darkMode ? 'dark' : 'light'}>
        <LoadingScreen />
      </Theme>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <LandingPage
          onLogin={() => {
            setAuthMode('login');
            setShowAuthModal(true);
          }}
          onSignup={() => {
            setAuthMode('signup');
            setShowAuthModal(true);
          }}
          onTryGuest={() => enterGuestMode()}
        />
        {showAuthModal && (
          <AuthModal
            initialMode={authMode}
            onSuccess={() => {
              setShowAuthModal(false);
              initialize();
            }}
            onTryGuest={async () => {
              await enterGuestMode();
              setShowAuthModal(false);
            }}
            onClose={() => setShowAuthModal(false)}
          />
        )}
      </>
    );
  }

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={darkMode ? 'dark' : 'light'}>
      <ErrorBoundary>
        <div className="app life-app min-h-screen">
          <LivePushBanner />
          <InteractiveOnboarding
            forceOpen={showOnboarding}
            onClose={() => setShowOnboarding(false)}
          />

          <GlobalSearch
            isOpen={searchOpen}
            onClose={() => setSearchOpen(false)}
            onNavigate={(view) => {
              if (typeof view === 'string' && view.startsWith('/')) {
                navigate(view);
                return;
              }
              const viewToPath = {
                tasks: '/tasks', notes: '/notes', canvas: '/canvas', expenses: '/expenses',
                habits: '/habits', journal: '/journal', bucket: '/bucket',
                meals: '/meals', alarms: '/alarms', reminders: '/reminders',
                dashboard: '/', settings: '/settings'
              };
              navigate(viewToPath[view] || '/');
            }}
          />

          <div className={`lw-shell${sidebarCollapsed ? ' is-collapsed' : ''}`}>
            <button
              type="button"
              className={`lw-nav-backdrop${mobileMenuOpen ? ' is-open' : ''}`}
              aria-label="Close navigation"
              onClick={() => setMobileMenuOpen(false)}
            />
            <Sidebar
              onClose={() => setMobileMenuOpen(false)}
              mobileOpen={mobileMenuOpen}
              collapsible={{
                isCollapsed: sidebarCollapsed,
                onCollapsedChange: handleSetSidebarCollapsed,
                hasButton: false
              }}
            />

            <div className="lw-stage">
              <header className="lw-top">
                <button
                  type="button"
                  className="lw-icon-btn lw-menu-btn"
                  aria-label="Toggle navigation menu"
                  aria-expanded={window.innerWidth < 768 ? mobileMenuOpen : !sidebarCollapsed}
                  onClick={handleToggleSidebarMenu}
                >
                  <NavIcon name="menu" />
                </button>
                <button
                  type="button"
                  className="lw-search"
                  data-tour="global-search"
                  onClick={() => setSearchOpen(true)}
                >
                  Search or capture
                  <kbd>Ctrl K</kbd>
                </button>
                <button
                  type="button"
                  className="lw-icon-btn"
                  aria-label="Replay setup"
                  onClick={() => setShowOnboarding(true)}
                >
                  <NavIcon name="compass" />
                </button>
                <GlobalVoiceButton />
              </header>

              <main className="lw-main">
                <Suspense
                  fallback={
                    <div className="py-20 text-center">
                      <Text type="supporting" color="secondary">
                        Opening this page
                      </Text>
                    </div>
                  }
                >
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/tasks" element={<TaskManager />} />
                    <Route path="/expenses" element={<ExpenseManager />} />
                    <Route path="/notes" element={<NotesManager />} />
                    {canvasAppRoutes.map((r) => <Route key={r.path} path={r.path} element={r.element} />)}
                    <Route path="/habits" element={<HabitTracker />} />
                    <Route path="/meals" element={<MealTracker />} />
                    <Route path="/alarms" element={<AlarmManager />} />
                    <Route path="/movies" element={<SimpleMovieRecommendations />} />
                    <Route path="/journal" element={<DailyJournal />} />
                    <Route path="/reminders" element={<CallReminders />} />
                    <Route path="/bucket" element={<BucketList />} />
                    <Route path="/voice" element={<VoiceCommands />} />
                    <Route path="/ocr" element={<TextExtraction />} />
                    <Route path="/links" element={<LinkManager />} />
                    <Route path="/history" element={<History />} />
                    <Route path="/sunday-ritual" element={<SundayRitual />} />
                    <Route path="/admin" element={isAdmin ? <AdminPanel /> : <Dashboard />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="*" element={<Dashboard />} />
                  </Routes>
                </Suspense>
              </main>
            </div>
          </div>

          <MobileBottomNav onOpenMenu={() => setMobileMenuOpen(true)} />
          {showAuthModal && (
            <AuthModal
              onSuccess={() => {
                setShowAuthModal(false);
                initialize();
              }}
              onClose={() => setShowAuthModal(false)}
            />
          )}
        </div>
      </ErrorBoundary>
    </Theme>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
