import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useAppStore from '@/store/useAppStore';
import {
  LayoutDashboard, CheckSquare, DollarSign, FileText,
  Repeat, Utensils, Bell, Film, Sun, BookOpen, Sparkles,
  Mic, ScanText, Bookmark, Clock, Settings as SettingsIcon,
  Shield, Moon, LogOut, X
} from 'lucide-react';
import SyncStatus from './SyncStatus';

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

  const todayStr = new Date().toISOString().split('T')[0];
  const pendingTasksCount = tasks.filter(t => !t.completed && t.date === todayStr).length;

  const navigationSections = [
    {
      title: 'Focus',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/', count: null },
        { id: 'tasks', label: 'Today', icon: CheckSquare, path: '/tasks', count: pendingTasksCount },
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
      title: 'Vault',
      items: [
        { id: 'notes', label: 'Notes', icon: FileText, path: '/notes', count: notes.length },
        { id: 'expenses', label: 'Expenses', icon: DollarSign, path: '/expenses', count: expenses.length },
        { id: 'links', label: 'Link Manager', icon: Bookmark, path: '/links', count: null },
        { id: 'bucket', label: 'Bucket List', icon: Sparkles, path: '/bucket', count: bucketList.filter(b => b.status !== 'completed').length }
      ]
    },
    {
      title: 'Tools & Settings',
      items: [
        { id: 'voice', label: 'Voice Commands', icon: Mic, path: '/voice', count: null },
        { id: 'ocr', label: 'Text Extract', icon: ScanText, path: '/ocr', count: null },
        { id: 'alarms', label: 'Alarms', icon: Clock, path: '/alarms', count: null },
        { id: 'settings', label: 'Settings', icon: SettingsIcon, path: '/settings', count: null },
        ...(userEmail?.toLowerCase() === 'deepanshuverma966@gmail.com' ? [{
          id: 'admin',
          label: 'Admin Panel',
          icon: Shield,
          path: '/admin',
          count: 'Admin'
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

  return (
    <>
      {/* Mobile Backdrop */}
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

      {/* Sidebar Panel */}
      <motion.aside
        initial={false}
        animate={{
          x: isOpen ? 0 : window.innerWidth >= 768 ? 0 : -320
        }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed md:sticky top-0 left-0 h-screen bg-[#FDFDFD] dark:bg-[#0B0D12] border-r border-gray-200/70 dark:border-gray-800/80 z-50 w-72 md:w-64 flex flex-col shrink-0 select-none"
      >
        {/* Header Branding */}
        <div className="h-14 px-5 flex items-center justify-between border-b border-gray-200/50 dark:border-gray-800/60 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 dark:bg-indigo-500 flex items-center justify-center text-white shadow-sm font-black text-xs tracking-tighter">
              LF
            </div>
            <span className="font-bold text-sm tracking-tight text-gray-900 dark:text-white">
              LIFE
            </span>
            <span className="px-1.5 py-0.5 text-[9px] font-mono font-medium rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
              PRO
            </span>
          </div>

          <button
            onClick={onToggle}
            className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5 scrollbar-thin">
          {navigationSections.map((section) => (
            <div key={section.title} className="space-y-0.5">
              <h3 className="px-3 pb-1 text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                {section.title}
              </h3>
              {section.items.map((item) => {
                const IconComponent = item.icon;
                const active = isActive(item.path);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigation(item.path)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                      active
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-semibold'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100/70 dark:hover:bg-gray-850/60 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <IconComponent
                        size={15}
                        className={active ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400 dark:text-gray-500'}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>

                    {item.count !== null && item.count > 0 && (
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-medium font-mono ${
                          active
                            ? 'bg-indigo-200/60 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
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

        {/* Profile & Dock Footer */}
        <div className="p-3 border-t border-gray-200/50 dark:border-gray-800/60 space-y-2 shrink-0 bg-gray-50/40 dark:bg-[#0E1017]/60">
          <SyncStatus />

          {/* User pill & quick toggles */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 flex items-center justify-center font-bold text-[10px] shrink-0">
                {userEmail ? userEmail.charAt(0).toUpperCase() : 'U'}
              </div>
              <p className="text-[11px] font-mono text-gray-600 dark:text-gray-400 truncate">
                {userEmail || 'Guest'}
              </p>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                onClick={toggleDarkMode}
                title={darkMode ? 'Light mode' : 'Dark mode'}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
              >
                {darkMode ? <Sun size={14} /> : <Moon size={14} />}
              </button>

              {signOut && (
                <button
                  onClick={async () => {
                    await signOut();
                    window.location.reload();
                  }}
                  title="Logout"
                  className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                >
                  <LogOut size={14} />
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
