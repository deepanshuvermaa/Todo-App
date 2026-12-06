import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useAppStore from '@/store/useAppStore';
import {
  LayoutDashboard, CheckSquare, DollarSign, FileText,
  Repeat, Utensils, Bell, Sun, BookOpen, Sparkles,
  Mic, ScanText, Bookmark, Clock, Settings as SettingsIcon,
  Shield, Moon, LogOut, X, Plus, Film, History as HistoryIcon
} from 'lucide-react';
import SyncStatus from './SyncStatus';
import { getLocalDateStr } from '@/utils/dateUtils';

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
    userEmail
  } = useAppStore();

  const todayStr = getLocalDateStr();
  const pendingTasksCount = tasks.filter(t => !t.completed && (!t.date || t.date <= todayStr)).length;

  const navigationSections = [
    {
      title: 'Workspace',
      items: [
        { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, path: '/', count: null },
        { id: 'tasks', label: 'Tasks', icon: CheckSquare, path: '/tasks', count: pendingTasksCount },
        { id: 'reminders', label: 'Reminders', icon: Bell, path: '/reminders', count: callReminders.length }
      ]
    },
    {
      title: 'Life Systems',
      items: [
        { id: 'habits', label: 'Habits', icon: Repeat, path: '/habits', count: habits.length },
        { id: 'sunday-ritual', label: 'Sunday Ritual', icon: Sun, path: '/sunday-ritual', count: null },
        { id: 'journal', label: 'Daily Journal', icon: BookOpen, path: '/journal', count: journalEntries.length },
        { id: 'meals', label: 'Meal Tracker', icon: Utensils, path: '/meals', count: meals.filter(m => m.date === todayStr).length }
      ]
    },
    {
      title: 'Vault & Finance',
      items: [
        { id: 'expenses', label: 'Expenses', icon: DollarSign, path: '/expenses', count: expenses.length },
        { id: 'notes', label: 'Notes', icon: FileText, path: '/notes', count: notes.length },
        { id: 'links', label: 'Link Manager', icon: Bookmark, path: '/links', count: null },
        { id: 'bucket', label: 'Bucket List', icon: Sparkles, path: '/bucket', count: bucketList.filter(b => b.status !== 'completed').length }
      ]
    },
    {
      title: 'Tools',
      items: [
        { id: 'alarms', label: 'Focus & Alarms', icon: Clock, path: '/alarms', count: null },
        { id: 'movies', label: 'Movies', icon: Film, path: '/movies', count: null },
        { id: 'voice', label: 'Voice Commands', icon: Mic, path: '/voice', count: null },
        { id: 'ocr', label: 'Text Extract', icon: ScanText, path: '/ocr', count: null },
        { id: 'history', label: 'History', icon: HistoryIcon, path: '/history', count: null },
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
  ];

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
        className="fixed md:sticky top-0 left-0 h-screen bg-white dark:bg-[#0E0E10] border-r border-gray-200/80 dark:border-white/[0.08] z-50 w-72 md:w-[256px] flex flex-col shrink-0 select-none"
      >
        {/* Top Workspace Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-gray-100 dark:border-white/[0.06] shrink-0">
          <button
            onClick={() => handleNavigation('/')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-7 h-7 rounded-lg bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white shadow-sm font-bold text-xs tracking-tight">
              L
            </div>
            <span className="font-bold text-[15px] tracking-tight text-gray-900 dark:text-white">
              LIFE
            </span>
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={() => handleNavigation('/tasks')}
              title="Quick Add Task"
              className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition"
            >
              <Plus size={16} />
            </button>
            <button
              onClick={onToggle}
              className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {navigationSections.map((section) => (
            <div key={section.title} className="space-y-1">
              <h3 className="px-3 pb-1 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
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
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all duration-150 ${
                      active
                        ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-100/80 dark:hover:bg-white/[0.05] hover:text-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <IconComponent
                        size={17}
                        strokeWidth={active ? 2.2 : 1.8}
                        className={active ? 'text-indigo-600 dark:text-indigo-400 shrink-0' : 'text-gray-400 dark:text-gray-500 shrink-0'}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    {item.count !== null && item.count > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium tabular-nums ${
                          active
                            ? 'bg-indigo-100 dark:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300'
                            : 'bg-gray-100 dark:bg-white/[0.06] text-gray-500 dark:text-gray-400'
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
        </nav>

        {/* Footer Dock */}
        <div className="p-3.5 border-t border-gray-100 dark:border-white/[0.06] space-y-3 shrink-0 bg-gray-50/70 dark:bg-[#0B0B0D]">
          <SyncStatus />

          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-semibold text-xs shrink-0 uppercase">
                {displayName.charAt(0)}
              </div>
              <p className="text-[13px] font-medium text-gray-700 dark:text-gray-300 truncate">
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
