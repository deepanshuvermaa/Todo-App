import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useAppStore from '@/store/useAppStore';
import {
  LayoutDashboard, CheckSquare, DollarSign, FileText,
  Repeat, Utensils, Bell, Sun, BookOpen, Sparkles,
  Mic, ScanText, Bookmark, Clock, Settings as SettingsIcon,
  Shield, Moon, LogOut, X, Plus, Film, History as HistoryIcon,
  ChevronDown
} from 'lucide-react';
import SyncStatus from './SyncStatus';
import BrandMark from './BrandMark';
import { getLocalDateStr } from '@/utils/dateUtils';

const FOCUS_TO_ITEM_ID = {
  tasks: 'tasks',
  habits: 'habits',
  expenses: 'expenses',
  sunday: 'sunday-ritual',
  meals: 'meals',
  notes: 'notes'
};

const SECONDARY_TOOL_PATHS = new Set(['/movies', '/voice', '/ocr', '/history']);

const Sidebar = ({ isOpen, onToggle }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    tasks,
    expenses,
    notes,
    habits,
    meals,
    callReminders,
    bucketList,
    journalEntries,
    darkMode,
    toggleDarkMode,
    signOut,
    userEmail,
    isGuest
  } = useAppStore();

  const [focusAreas, setFocusAreas] = useState(() => {
    try {
      const raw = localStorage.getItem('life_user_ritual_prefs');
      return raw ? JSON.parse(raw)?.focusAreas || null : null;
    } catch {
      return null;
    }
  });

  const [moreExpanded, setMoreExpanded] = useState(() =>
    SECONDARY_TOOL_PATHS.has(location.pathname)
  );

  useEffect(() => {
    const syncPrefs = () => {
      try {
        const raw = localStorage.getItem('life_user_ritual_prefs');
        setFocusAreas(raw ? JSON.parse(raw)?.focusAreas || null : null);
      } catch {
        setFocusAreas(null);
      }
    };
    window.addEventListener('life:prefs-updated', syncPrefs);
    return () => window.removeEventListener('life:prefs-updated', syncPrefs);
  }, []);

  useEffect(() => {
    if (SECONDARY_TOOL_PATHS.has(location.pathname)) {
      setMoreExpanded(true);
    }
  }, [location.pathname]);

  const todayStr = getLocalDateStr();
  const pendingTasksCount = tasks.filter(t => !t.completed && (!t.date || t.date <= todayStr)).length;

  const { navigationSections, moreItems } = useMemo(() => {
    const allLifeItems = [
      { id: 'habits', label: 'Habits', icon: Repeat, path: '/habits', count: habits.length },
      { id: 'sunday-ritual', label: 'Sunday Ritual', icon: Sun, path: '/sunday-ritual', count: null },
      { id: 'journal', label: 'Daily Journal', icon: BookOpen, path: '/journal', count: journalEntries.length },
      { id: 'meals', label: 'Meal Tracker', icon: Utensils, path: '/meals', count: meals.filter(m => m.date === todayStr).length }
    ];
    const allVaultItems = [
      { id: 'expenses', label: 'Expenses', icon: DollarSign, path: '/expenses', count: expenses.length },
      { id: 'notes', label: 'Notes', icon: FileText, path: '/notes', count: notes.length },
      { id: 'links', label: 'Link Manager', icon: Bookmark, path: '/links', count: null },
      { id: 'bucket', label: 'Bucket List', icon: Sparkles, path: '/bucket', count: bucketList.filter(b => b.status !== 'completed').length }
    ];
    const secondaryTools = [
      { id: 'movies', label: 'Movies', icon: Film, path: '/movies', count: null },
      { id: 'voice', label: 'Voice Commands', icon: Mic, path: '/voice', count: null },
      { id: 'ocr', label: 'Text Extract', icon: ScanText, path: '/ocr', count: null },
      { id: 'history', label: 'History', icon: HistoryIcon, path: '/history', count: null }
    ];

    const preferredIds = Array.isArray(focusAreas) && focusAreas.length > 0
      ? new Set(focusAreas.map((k) => FOCUS_TO_ITEM_ID[k]).filter(Boolean))
      : null;

    const prioritized = preferredIds
      ? [...allLifeItems, ...allVaultItems].filter((item) => preferredIds.has(item.id) && item.id !== 'tasks')
      : [];

    const sections = [
      {
        title: 'Workspace',
        items: [
          { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, path: '/', count: null },
          { id: 'tasks', label: 'Tasks', icon: CheckSquare, path: '/tasks', count: pendingTasksCount },
          { id: 'reminders', label: 'Reminders', icon: Bell, path: '/reminders', count: callReminders.length }
        ]
      }
    ];

    if (prioritized.length > 0) {
      sections.push({ title: 'Your Focus', items: prioritized });
      const remainingPrimary = [...allLifeItems, ...allVaultItems].filter(
        (item) => !preferredIds.has(item.id)
      );
      return {
        navigationSections: [
          ...sections,
          {
            title: 'System',
            items: [
              { id: 'alarms', label: 'Focus & Alarms', icon: Clock, path: '/alarms', count: null },
              { id: 'settings', label: 'Settings', icon: SettingsIcon, path: '/settings', count: null },
              ...(userEmail?.toLowerCase() === 'deepanshuverma966@gmail.com' ? [{
                id: 'admin',
                label: 'Admin Panel',
                icon: Shield,
                path: '/admin',
                count: null
              }] : [])
            ]
          }
        ],
        moreItems: [...remainingPrimary, ...secondaryTools]
      };
    }

    return {
      navigationSections: [
        ...sections,
        { title: 'Life Systems', items: allLifeItems },
        { title: 'Vault & Finance', items: allVaultItems },
        {
          title: 'System',
          items: [
            { id: 'alarms', label: 'Focus & Alarms', icon: Clock, path: '/alarms', count: null },
            { id: 'settings', label: 'Settings', icon: SettingsIcon, path: '/settings', count: null },
            ...(userEmail?.toLowerCase() === 'deepanshuverma966@gmail.com' ? [{
              id: 'admin',
              label: 'Admin Panel',
              icon: Shield,
              path: '/admin',
              count: null
            }] : [])
          ]
        }
      ],
      moreItems: secondaryTools
    };
  }, [
    focusAreas,
    habits.length,
    journalEntries.length,
    meals,
    todayStr,
    expenses.length,
    notes.length,
    bucketList,
    pendingTasksCount,
    callReminders.length,
    userEmail
  ]);

  const handleNavigation = (path) => {
    navigate(path);
    if (window.innerWidth < 768) {
      onToggle();
    }
  };

  const isActive = (path) => location.pathname === path;

  const displayName = userEmail ? userEmail.split('@')[0] : 'Workspace';

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onToggle}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 md:hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{
          x: isOpen ? 0 : window.innerWidth >= 768 ? 0 : -320
        }}
        transition={{ type: 'spring', damping: 30, stiffness: 320 }}
        className="fixed md:sticky top-0 left-0 h-screen bg-[#FAF9F5] dark:bg-[#09090B] border-r border-zinc-200/80 dark:border-white/[0.07] z-50 w-64 md:w-[238px] flex flex-col shrink-0 select-none"
      >
        {/* Top Workspace Header */}
        <div className="h-12 px-3.5 flex items-center justify-between border-b border-zinc-200/70 dark:border-white/[0.06] shrink-0">
          <button
            onClick={() => handleNavigation('/')}
            className="flex items-center gap-2.5 text-left group"
          >
            <BrandMark size={24} />
            <div className="flex items-baseline gap-1.5">
              <span className="font-semibold text-[13.5px] tracking-tight text-zinc-900 dark:text-white">
                LIFE
              </span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                OS
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={() => handleNavigation('/tasks')}
              title="New Task"
              className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/[0.06] transition"
            >
              <Plus size={15} />
            </button>
            <button
              onClick={onToggle}
              className="md:hidden p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              aria-label="Close menu"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          {navigationSections.map((section) => (
            <div key={section.title} className="space-y-0.5">
              <h3 className="px-2.5 pb-1 text-[10.5px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.08em]">
                {section.title}
              </h3>
              {section.items.map((item) => {
                const IconComponent = item.icon;
                const active = isActive(item.path);
                return (
                  <button
                    key={item.id}
                    data-tour={item.id === 'sunday-ritual' ? 'sidebar-ritual' : undefined}
                    onClick={() => handleNavigation(item.path)}
                    className={`relative w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-all duration-150 ${
                      active
                        ? 'bg-zinc-200/80 dark:bg-white/[0.08] text-zinc-950 dark:text-white font-semibold'
                        : 'text-zinc-600 dark:text-zinc-400 font-medium hover:bg-zinc-200/45 dark:hover:bg-white/[0.04] hover:text-zinc-950 dark:hover:text-zinc-100'
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#EA580C]" />
                    )}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <IconComponent
                        size={15}
                        strokeWidth={active ? 2.1 : 1.7}
                        className={active ? 'text-zinc-900 dark:text-white shrink-0' : 'text-zinc-400 dark:text-zinc-500 shrink-0'}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    {item.count !== null && item.count > 0 && (
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          active
                            ? 'text-zinc-700 dark:text-zinc-200 font-semibold'
                            : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}

          {moreItems.length > 0 && (
            <div className="space-y-0.5 pt-1">
              <button
                type="button"
                onClick={() => setMoreExpanded((prev) => !prev)}
                className="w-full flex items-center justify-between px-2.5 pb-1 text-[10.5px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.08em] hover:text-zinc-700 dark:hover:text-zinc-300 transition"
              >
                <span>More Tools</span>
                <ChevronDown
                  size={12}
                  className={`transition-transform duration-150 ${moreExpanded ? 'rotate-180' : ''}`}
                />
              </button>

              {moreExpanded && moreItems.map((item) => {
                const IconComponent = item.icon;
                const active = isActive(item.path);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigation(item.path)}
                    className={`relative w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] transition-all duration-150 ${
                      active
                        ? 'bg-zinc-200/80 dark:bg-white/[0.08] text-zinc-950 dark:text-white font-semibold'
                        : 'text-zinc-600 dark:text-zinc-400 font-medium hover:bg-zinc-200/45 dark:hover:bg-white/[0.04] hover:text-zinc-950 dark:hover:text-zinc-100'
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#EA580C]" />
                    )}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <IconComponent
                        size={15}
                        strokeWidth={active ? 2.1 : 1.7}
                        className={active ? 'text-zinc-900 dark:text-white shrink-0' : 'text-zinc-400 dark:text-zinc-500 shrink-0'}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        {/* Footer Dock */}
        <div className="p-3 border-t border-zinc-200/70 dark:border-white/[0.06] space-y-2.5 shrink-0 bg-[#F5F4F0]/80 dark:bg-[#0B0B0D]">
          {isGuest ? (
            <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  Guest Workspace
                </span>
                <span className="text-[10px] font-mono text-amber-700/80 dark:text-amber-400/80">
                  Local
                </span>
              </div>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event('life:open-auth'))}
                className="w-full py-1 px-2 rounded-md bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-[11px] font-semibold hover:opacity-90 transition"
              >
                Save & Sign In
              </button>
            </div>
          ) : (
            <SyncStatus />
          )}

          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-6 h-6 rounded-full bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center font-semibold text-[11px] shrink-0 uppercase">
                {displayName.charAt(0)}
              </div>
              <p className="text-[12.5px] font-medium text-zinc-700 dark:text-zinc-300 truncate">
                {displayName}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={toggleDarkMode}
                title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/70 dark:hover:bg-white/[0.08] transition"
              >
                {darkMode ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              {signOut && (
                <button
                  onClick={async () => {
                    await signOut();
                    window.location.reload();
                  }}
                  title="Logout"
                  className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                >
                  <LogOut size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.aside>
    </>
  );
};

export default Sidebar;
