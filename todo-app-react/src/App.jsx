import React, { useEffect, useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Theme } from '@astryxdesign/core/theme';
import { AppShell } from '@astryxdesign/core/AppShell';
import { TopNav, TopNavHeading } from '@astryxdesign/core/TopNav';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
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
import BrandMark from './components/BrandMark';
import { consumeAndRunPendingGoogleSync } from './services/googleConnectorsService';
import { pushLiveNotification } from './services/notificationService';
import AuthModal from '@/features/auth/AuthModal';
import LandingPage from '@/pages/LandingPage';
import useKeyboardShortcuts from '@/hooks/useKeyboardShortcuts';
import { Search, Plus, Compass, Menu } from 'lucide-react';
import { canvasAppRoutes, canvasPublicRoutes, configureCanvas } from '@/features/canvas';
import './index.css';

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

const ROUTE_TITLES = {
  '/': 'Daily Overview',
  '/tasks': 'Tasks & Focus',
  '/expenses': 'Expenses & Budget',
  '/notes': 'Notes Vault',
  '/canvas': 'LIFEDraw',
  '/habits': 'Habits & Streaks',
  '/meals': 'Nutrition & Meals',
  '/alarms': 'Focus Timer & Alarms',
  '/movies': 'Watchlist',
  '/journal': 'Daily Journal',
  '/reminders': 'Reminders',
  '/bucket': 'Bucket List',
  '/sunday-ritual': 'Sunday Weekly Ritual',
  '/links': 'Saved Links',
  '/voice': 'Voice Commands',
  '/ocr': 'Text Extract',
  '/history': 'Activity History',
  '/admin': 'Admin Console',
  '/about': 'About LIFE',
  '/settings': 'Settings'
};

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
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('life_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleSetSidebarCollapsed = (next) => {
    setSidebarCollapsed(next);
    try {
      localStorage.setItem('life_sidebar_collapsed', String(next));
    } catch {}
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

  // Canvas share links open without an account, so they sit outside the sign-in gate.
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
          onLogin={() => setShowAuthModal(true)}
          onTryGuest={() => enterGuestMode()}
        />
        {showAuthModal && (
          <AuthModal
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

  const pageTitle =
    location.pathname === '/admin' && !isAdmin
      ? 'Daily Overview'
      : location.pathname.startsWith('/canvas/')
      ? 'LIFEDraw'
      : ROUTE_TITLES[location.pathname] || 'LIFE Workspace';
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });

  return (
    <Theme theme={themes[defaultThemeSlug]} mode={darkMode ? 'dark' : 'light'}>
      <ErrorBoundary>
        <div className="app min-h-screen">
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

          <AppShell
            height={isMobileViewport ? 'auto' : 'fill'}
            variant="wash"
            contentPadding={0}
            topNav={
              <TopNav
                label="LIFE Workspace"
                heading={
                  <div className="flex items-center gap-2 min-w-0">
                    <IconButton
                      label="Toggle navigation menu"
                      icon={<Menu size={18} />}
                      variant="ghost"
                      size="sm"
                      onClick={handleToggleSidebarMenu}
                      aria-expanded={!sidebarCollapsed}
                    />
                    <TopNavHeading
                      heading={pageTitle}
                      subheading={todayLabel}
                      logo={<BrandMark size={24} />}
                      onClick={() => navigate('/')}
                    />
                  </div>
                }
                endContent={
                  <div className="flex items-center gap-2">
                    <div className="hidden md:block">
                      <Button
                        label="Guide"
                        icon={<Compass size={16} />}
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowOnboarding(true)}
                      />
                    </div>

                    <div className="hidden sm:block" data-tour="global-search">
                      <Button
                        label="Search (Ctrl+K)"
                        icon={<Search size={16} />}
                        variant="secondary"
                        size="sm"
                        onClick={() => setSearchOpen(true)}
                      />
                    </div>
                    <div className="sm:hidden" data-tour="global-search">
                      <IconButton
                        label="Search workspace"
                        icon={<Search size={16} />}
                        variant="secondary"
                        size="sm"
                        onClick={() => setSearchOpen(true)}
                      />
                    </div>

                    <div className="hidden sm:block" data-tour="new-task">
                      <Button
                        label="New Task"
                        icon={<Plus size={16} />}
                        variant="primary"
                        size="sm"
                        onClick={() => navigate('/tasks')}
                      />
                    </div>

                    <GlobalVoiceButton />
                  </div>
                }
              />
            }
            sideNav={
              <Sidebar
                onClose={() => setMobileMenuOpen(false)}
                collapsible={{
                  isCollapsed: sidebarCollapsed,
                  onCollapsedChange: handleSetSidebarCollapsed,
                  hasButton: false
                }}
              />
            }
            mobileNav={{
              hasToggle: false,
              isOpen: mobileMenuOpen,
              onOpenChange: setMobileMenuOpen
            }}
          >
            <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-24 md:pb-8">
              <Suspense
                fallback={
                  <div className="py-20 text-center">
                    <Text type="supporting" color="secondary">
                      Loading workspace module...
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
            </div>
          </AppShell>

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
