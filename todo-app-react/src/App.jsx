import React, { useEffect, useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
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
import { Search, Menu, Plus, Compass } from 'lucide-react';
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
    isAuthenticated
  } = useAppStore();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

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
    const checkScreenSize = () => {
      if (window.innerWidth >= 768) {
        setSidebarOpen(true);
      }
    };
    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  useEffect(() => {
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
    {
      keys: ['ctrl+k'],
      handler: () => setSearchOpen(true),
      description: 'Open global search'
    },
    {
      keys: ['meta+k'],
      handler: () => setSearchOpen(true),
      description: 'Open global search (Mac)'
    },
    {
      keys: ['Escape'],
      handler: () => setSearchOpen(false),
      description: 'Close search / modals'
    },
    {
      keys: ['d'],
      handler: () => navigate('/'),
      description: 'Go to Dashboard'
    },
    {
      keys: ['t'],
      handler: () => navigate('/tasks'),
      description: 'Go to Tasks'
    },
    {
      keys: ['n'],
      handler: () => navigate('/notes'),
      description: 'Go to Notes'
    },
    {
      keys: ['e'],
      handler: () => navigate('/expenses'),
      description: 'Go to Expenses'
    },
    {
      keys: ['h'],
      handler: () => navigate('/habits'),
      description: 'Go to Habits'
    },
    {
      keys: ['j'],
      handler: () => navigate('/journal'),
      description: 'Go to Journal'
    },
    {
      keys: ['?'],
      handler: () => navigate('/about'),
      description: 'Go to About/Help'
    },
    {
      keys: [','],
      handler: () => navigate('/settings'),
      description: 'Go to Settings'
    },
  ]);

  if (isLoading) {
    return <LoadingScreen />;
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

  const pageTitle = ROUTE_TITLES[location.pathname] || 'LIFE Workspace';
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });

  return (
    <ErrorBoundary>
      <div className="app min-h-screen bg-[#F5F4F0] dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
        {isLoading && <LoadingScreen />}
        <LivePushBanner />
        <InteractiveOnboarding
          forceOpen={showOnboarding}
          onClose={() => setShowOnboarding(false)}
        />

        <GlobalSearch
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          onNavigate={(view) => {
            const viewToPath = {
              tasks: '/tasks', notes: '/notes', expenses: '/expenses',
              habits: '/habits', journal: '/journal', bucket: '/bucket',
              meals: '/meals', alarms: '/alarms', reminders: '/reminders',
              dashboard: '/', settings: '/settings'
            };
            navigate(viewToPath[view] || '/');
          }}
        />

        <div className="flex h-screen overflow-hidden relative">
          <Sidebar
            isOpen={sidebarOpen}
            onToggle={() => setSidebarOpen(!sidebarOpen)}
          />

          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Calm 48px Architectural Top Command Bar */}
            <header className="h-12 shrink-0 bg-[#FAF9F5]/90 dark:bg-[#09090B]/90 backdrop-blur-md border-b border-zinc-200/80 dark:border-white/[0.07] px-4 md:px-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="md:hidden p-1.5 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-white/[0.06]"
                  aria-label="Open sidebar"
                >
                  <Menu size={18} />
                </button>
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-[13.5px] font-semibold text-zinc-900 dark:text-white truncate">
                    {pageTitle}
                  </h2>
                  <span className="hidden sm:inline-block text-zinc-300 dark:text-zinc-700">/</span>
                  <span className="hidden sm:inline-block text-xs font-mono text-zinc-500 dark:text-zinc-400">
                    {todayLabel}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowOnboarding(true)}
                  className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] transition"
                  title="Guided Workspace Tour & Push Preview"
                >
                  <Compass size={13} />
                  <span>Guide</span>
                </button>

                <button
                  data-tour="global-search"
                  onClick={() => setSearchOpen(true)}
                  className="flex items-center gap-2 px-2.5 py-1 bg-white dark:bg-[#131317] hover:border-zinc-300 dark:hover:border-white/[0.16] border border-zinc-200/90 dark:border-white/[0.09] rounded-lg transition-colors text-xs text-zinc-500 dark:text-zinc-400 sm:min-w-[205px]"
                  aria-label="Global search (Ctrl+K)"
                >
                  <Search size={13} className="shrink-0" />
                  <span className="hidden sm:inline">Search or jump...</span>
                  <kbd className="hidden sm:inline-block ml-auto text-[10px] font-mono bg-zinc-100 dark:bg-[#1A1A20] border border-zinc-200/80 dark:border-white/10 rounded px-1.5 py-0.5 text-zinc-500 dark:text-zinc-400">
                    Ctrl K
                  </kbd>
                </button>

                <button
                  data-tour="new-task"
                  onClick={() => navigate('/tasks')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#141413] hover:bg-black text-white dark:bg-[#FAFAFA] dark:hover:bg-white dark:text-[#09090B] text-xs font-semibold transition"
                >
                  <Plus size={13} strokeWidth={2.3} />
                  <span>New Task</span>
                </button>

                <GlobalVoiceButton />
              </div>
            </header>

            {/* Fluid Architectural Canvas */}
            <main className="flex-1 overflow-y-auto bg-[#F5F4F0] dark:bg-[#09090B]" role="main">
              <div className="w-full px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-8">
                <Suspense
                  fallback={
                    <div className="py-20 text-center text-xs font-mono text-zinc-400">
                      Loading workspace module...
                    </div>
                  }
                >
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/tasks" element={<TaskManager />} />
                    <Route path="/expenses" element={<ExpenseManager />} />
                    <Route path="/notes" element={<NotesManager />} />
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
                    <Route path="/admin" element={<AdminPanel />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/settings" element={<Settings />} />
                  </Routes>
                </Suspense>
              </div>
            </main>
          </div>
        </div>
        <MobileBottomNav onOpenMenu={() => setSidebarOpen(true)} />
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
  );
}

function App() {
  const baseUrl = import.meta.env.VITE_BASE_URL || '/todo-app/';
  return (
    <Router basename={baseUrl}>
      <AppContent />
    </Router>
  );
}

export default App;
