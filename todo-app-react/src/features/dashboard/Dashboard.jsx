import React, { useState, useEffect, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare, DollarSign, FileText, Utensils,
  Repeat, Clock, Bell, BookOpen, Sparkles,
  ChevronLeft, ChevronRight, Quote, Flame, ArrowUpRight
} from 'lucide-react';

const defaultQuotes = [
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "Innovation distinguishes between a leader and a follower.", author: "Steve Jobs" },
  { text: "Your time is limited, don't waste it living someone else's life.", author: "Steve Jobs" },
  { text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt" },
  { text: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill" },
  { text: "In the middle of difficulty lies opportunity.", author: "Albert Einstein" },
  { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney" }
];

const Dashboard = () => {
  const navigate = useNavigate();
  const {
    tasks,
    expenses,
    notes,
    habits,
    habitHistory,
    meals,
    callReminders,
    bucketList,
    journalEntries,
    quotes,
    setCurrentView,
    userEmail
  } = useAppStore();

  const [currentQuote, setCurrentQuote] = useState(null);
  const [greeting, setGreeting] = useState('');
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');

    const quotesToUse = quotes.length > 0 ? quotes : defaultQuotes;
    setCurrentQuote(quotesToUse[0]);
  }, [quotes]);

  useEffect(() => {
    const quotesToUse = quotes.length > 0 ? quotes : defaultQuotes;
    if (quotesToUse.length === 0) return;
    const interval = setInterval(() => {
      setQuoteIndex(prev => (prev + 1) % quotesToUse.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [quotes.length]);

  useEffect(() => {
    const quotesToUse = quotes.length > 0 ? quotes : defaultQuotes;
    if (quotesToUse.length > 0) {
      setCurrentQuote(quotesToUse[quoteIndex]);
    }
  }, [quoteIndex, quotes.length]);

  const nextQuote = () => {
    const quotesToUse = quotes.length > 0 ? quotes : defaultQuotes;
    setQuoteIndex(prev => (prev + 1) % quotesToUse.length);
  };

  const previousQuote = () => {
    const quotesToUse = quotes.length > 0 ? quotes : defaultQuotes;
    setQuoteIndex(prev => (prev - 1 + quotesToUse.length) % quotesToUse.length);
  };

  const calculateJournalStreak = () => {
    if (journalEntries.length === 0) return 0;
    const sortedEntries = journalEntries
      .map(e => e.date)
      .sort((a, b) => new Date(b) - new Date(a));

    let streak = 1;
    const today = new Date();
    const latestEntry = new Date(sortedEntries[0]);
    const daysDiff = Math.floor((today - latestEntry) / (1000 * 60 * 60 * 24));
    if (daysDiff > 1) return 0;

    for (let i = 1; i < sortedEntries.length; i++) {
      const currentDate = new Date(sortedEntries[i - 1]);
      const prevDate = new Date(sortedEntries[i]);
      const diff = Math.floor((currentDate - prevDate) / (1000 * 60 * 60 * 24));
      if (diff === 1) streak++;
      else break;
    }
    return streak;
  };

  const metrics = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todayTasks = tasks.filter(t => t.date === today);
    const completedTasks = todayTasks.filter(t => t.completed).length;
    const pendingTasks = todayTasks.filter(t => !t.completed).length;

    const thisMonth = new Date().getMonth();
    const thisYear = new Date().getFullYear();
    const monthlyExpenses = expenses.filter(e => {
      const date = new Date(e.date);
      return date.getMonth() === thisMonth && date.getFullYear() === thisYear;
    });
    const monthlyTotal = monthlyExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    const activeHabits = habits.length;
    const habitsCompletedToday = habits.filter(h => habitHistory[h.id] && habitHistory[h.id][today]).length;

    const todayMeals = meals.filter(m => m.date === today);
    const todayCalories = todayMeals.reduce((sum, m) => sum + (m.calories || 0), 0);

    const upcomingReminders = callReminders.filter(r => {
      const reminderDate = new Date(r.date);
      const now = new Date();
      const daysDiff = Math.ceil((reminderDate - now) / (1000 * 60 * 60 * 24));
      return daysDiff >= 0 && daysDiff <= 7;
    }).length;

    const bucketInProgress = bucketList.filter(b => b.status === 'in-progress').length;
    const bucketCompleted = bucketList.filter(b => b.status === 'completed').length;

    const hasJournalToday = journalEntries.some(j => j.date === today);
    const journalStreak = calculateJournalStreak();

    return {
      todayTasks: todayTasks.length,
      completedTasks,
      pendingTasks,
      taskCompletionRate: todayTasks.length > 0 ? Math.round((completedTasks / todayTasks.length) * 100) : 0,
      monthlyExpenses: monthlyTotal,
      notesCount: notes.length,
      activeHabits,
      habitsCompletedToday,
      habitCompletionRate: activeHabits > 0 ? Math.round((habitsCompletedToday / activeHabits) * 100) : 0,
      todayCalories,
      upcomingReminders,
      bucketInProgress,
      bucketCompleted,
      hasJournalToday,
      journalStreak
    };
  }, [tasks, expenses, notes, habits, habitHistory, meals, callReminders, bucketList, journalEntries]);

  const quickActions = [
    { id: 'tasks', label: 'Add Task', icon: CheckSquare, path: '/tasks' },
    { id: 'expenses', label: 'Log Expense', icon: DollarSign, path: '/expenses' },
    { id: 'notes', label: 'New Note', icon: FileText, path: '/notes' },
    { id: 'habits', label: 'Habits', icon: Repeat, path: '/habits' },
    { id: 'meals', label: 'Log Meal', icon: Utensils, path: '/meals' },
    { id: 'journal', label: 'Journal', icon: BookOpen, path: '/journal' },
    { id: 'reminders', label: 'Reminder', icon: Bell, path: '/reminders' },
    { id: 'bucket', label: 'Bucket List', icon: Sparkles, path: '/bucket' }
  ];

  const handleQuickAction = (action) => {
    setCurrentView(action.id);
    navigate(action.path);
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });

  const userName = userEmail ? userEmail.split('@')[0] : 'there';

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      {/* ─── Editorial Header ─── */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 dark:text-white capitalize">
            {greeting}, {userName}
          </h1>
          <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
            {formattedDate} &nbsp;·&nbsp; Complete life operating overview
          </p>
        </div>

        {/* Quiet Quote Carousel Pill */}
        {currentQuote && (
          <div className="max-w-md w-full bg-white dark:bg-[#0E1017] border border-gray-200/80 dark:border-gray-800/80 rounded-2xl p-3 shadow-sm">
            <div className="flex items-start gap-2.5">
              <Quote size={14} className="text-indigo-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs italic text-gray-700 dark:text-gray-300 leading-relaxed truncate">
                  "{currentQuote.text}"
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5 font-medium">
                  — {currentQuote.author}
                </p>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  onClick={previousQuote}
                  className="p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition"
                  title="Previous quote"
                >
                  <ChevronLeft size={12} />
                </button>
                <button
                  onClick={nextQuote}
                  className="p-1 rounded text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition"
                  title="Next quote"
                >
                  <ChevronRight size={12} />
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ─── Quick Actions (Linear Command Grid) ─── */}
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3">
          Quick Capture & Velocity
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                onClick={() => handleQuickAction(action)}
                className="group flex flex-col items-center justify-center p-3 bg-white dark:bg-[#0E1017] hover:bg-gray-50 dark:hover:bg-[#151821] border border-gray-200/70 dark:border-gray-800/80 rounded-xl transition-all duration-150 hover:border-gray-300 dark:hover:border-gray-700 shadow-xs"
              >
                <div className="w-8 h-8 rounded-lg bg-gray-50 dark:bg-gray-800/80 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-950/40 text-gray-600 dark:text-gray-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 flex items-center justify-center transition-colors mb-1.5">
                  <Icon size={16} />
                </div>
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                  {action.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ─── Metric Matrix ─── */}
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-3">
          Life Systems Status
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Today's Tasks */}
          <div
            onClick={() => navigate('/tasks')}
            className="cursor-pointer p-4 bg-white dark:bg-[#0E1017] border border-gray-200/70 dark:border-gray-800/80 rounded-2xl shadow-sm hover:border-indigo-500/40 transition group"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Tasks</span>
              <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckSquare size={13} />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
              {metrics.completedTasks}
              <span className="text-sm font-normal text-gray-400">/{metrics.todayTasks}</span>
            </p>
            <div className="mt-2.5 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${metrics.taskCompletionRate}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-400 mt-1 font-medium">
              {metrics.taskCompletionRate}% completed today
            </p>
          </div>

          {/* Habits */}
          <div
            onClick={() => navigate('/habits')}
            className="cursor-pointer p-4 bg-white dark:bg-[#0E1017] border border-gray-200/70 dark:border-gray-800/80 rounded-2xl shadow-sm hover:border-indigo-500/40 transition group"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Habits</span>
              <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Repeat size={13} />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
              {metrics.habitsCompletedToday}
              <span className="text-sm font-normal text-gray-400">/{metrics.activeHabits}</span>
            </p>
            <div className="mt-2.5 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${metrics.habitCompletionRate}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-400 mt-1 font-medium">
              {metrics.habitCompletionRate}% done today
            </p>
          </div>

          {/* Monthly Spend */}
          <div
            onClick={() => navigate('/expenses')}
            className="cursor-pointer p-4 bg-white dark:bg-[#0E1017] border border-gray-200/70 dark:border-gray-800/80 rounded-2xl shadow-sm hover:border-indigo-500/40 transition group"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Month Spend</span>
              <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <DollarSign size={13} />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
              ₹{metrics.monthlyExpenses.toLocaleString()}
            </p>
            <p className="text-[10px] text-gray-400 mt-3 font-medium">
              Across {expenses.length} records
            </p>
          </div>

          {/* Journal Streak */}
          <div
            onClick={() => navigate('/journal')}
            className="cursor-pointer p-4 bg-white dark:bg-[#0E1017] border border-gray-200/70 dark:border-gray-800/80 rounded-2xl shadow-sm hover:border-indigo-500/40 transition group"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Journal Streak</span>
              <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <Flame size={13} />
              </div>
            </div>
            <p className="text-2xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
              {metrics.journalStreak} <span className="text-sm font-normal text-gray-400">days</span>
            </p>
            <p className="text-[10px] mt-3 font-medium">
              {metrics.hasJournalToday ? (
                <span className="text-emerald-500 font-semibold">Written today</span>
              ) : (
                <span className="text-amber-500">Pending today</span>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* ─── Recent Execution Queue ─── */}
      <section className="bg-white dark:bg-[#0E1017] border border-gray-200/70 dark:border-gray-800/80 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold tracking-tight text-gray-900 dark:text-white">
            Upcoming & Recent Tasks
          </h2>
          <button
            onClick={() => navigate('/tasks')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            Open Today View <ArrowUpRight size={13} />
          </button>
        </div>

        <div className="divide-y divide-gray-100 dark:divide-gray-800/60">
          {tasks.slice(0, 5).map((task) => (
            <div key={task.id} className="py-2.5 flex items-center gap-3">
              <div
                className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  task.completed
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : 'border-gray-300 dark:border-gray-600'
                }`}
              >
                {task.completed && <CheckSquare size={10} />}
              </div>
              <span
                className={`text-xs font-medium flex-1 truncate ${
                  task.completed
                    ? 'line-through text-gray-400 dark:text-gray-500'
                    : 'text-gray-800 dark:text-gray-200'
                }`}
              >
                {task.text}
              </span>
              <span className="text-[10px] text-gray-400 font-mono">
                {task.date}
              </span>
            </div>
          ))}

          {tasks.length === 0 && (
            <p className="text-center text-xs text-gray-400 py-6">
              No tasks in the execution queue.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
