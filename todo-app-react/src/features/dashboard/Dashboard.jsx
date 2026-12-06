import React, { useState, useEffect, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import { useNavigate } from 'react-router-dom';
import TaskInput from '@/features/tasks/TaskInput';
import OmniCaptureBar from '@/components/OmniCaptureBar';
import GoogleConnectorsHub from '@/components/GoogleConnectorsHub';
import { haptics } from '@/utils/haptics';
import { getLocalDateStr } from '@/utils/dateUtils';
import {
  Check, ChevronLeft, ChevronRight, ArrowRight, Flame,
  DollarSign, Repeat, Bell, BookOpen, Utensils, Clock, Sun, Sparkles, FileText, Calendar
} from 'lucide-react';

const defaultQuotes = [
  { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
  { text: 'Your time is limited, don’t waste it living someone else’s life.', author: 'Steve Jobs' },
  { text: 'Focus is about saying no to a hundred other good ideas.', author: 'Steve Jobs' },
  { text: 'In the middle of difficulty lies opportunity.', author: 'Albert Einstein' },
  { text: 'The way to get started is to quit talking and begin doing.', author: 'Walt Disney' }
];

const Dashboard = () => {
  const navigate = useNavigate();
  const {
    tasks,
    expenses,
    habits,
    habitHistory,
    meals,
    callReminders,
    notes,
    journalEntries,
    quotes,
    userEmail,
    addTask,
    toggleTask,
    toggleHabitDay,
    completeCallReminder
  } = useAppStore();

  const [quoteIndex, setQuoteIndex] = useState(0);
  const [homeTab, setHomeTab] = useState('workspace'); // workspace | connectors

  const quotesToUse = quotes.length > 0 ? quotes : defaultQuotes;
  const currentQuote = quotesToUse[quoteIndex % quotesToUse.length];

  useEffect(() => {
    const id = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % quotesToUse.length);
    }, 8000);
    return () => clearInterval(id);
  }, [quotesToUse.length]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const userName = userEmail ? userEmail.split('@')[0] : 'there';

  const todayStr = getLocalDateStr();

  const data = useMemo(() => {
    const todayTasks = tasks.filter((t) => t.date === todayStr);
    const pendingToday = todayTasks.filter((t) => !t.completed);
    const completedToday = todayTasks.filter((t) => t.completed);
    const overdueTasks = tasks.filter((t) => !t.completed && t.date && t.date < todayStr);

    // Fallback focus tasks if today is empty: show upcoming open tasks
    const focusList =
      todayTasks.length > 0
        ? [...pendingToday, ...completedToday]
        : tasks.filter((t) => !t.completed).slice(0, 6);

    const taskRate =
      todayTasks.length > 0 ? Math.round((completedToday.length / todayTasks.length) * 100) : 0;

    // Monthly spend
    const now = new Date();
    const monthExpenses = expenses.filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const monthlySpend = monthExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    const byCategory = monthExpenses.reduce((acc, e) => {
      const cat = e.category || 'Other';
      acc[cat] = (acc[cat] || 0) + (Number(e.amount) || 0);
      return acc;
    }, {});
    const topCategories = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    // Habits
    const habitsCompletedToday = habits.filter((h) => habitHistory[h.id]?.[todayStr]).length;
    const habitRate = habits.length > 0 ? Math.round((habitsCompletedToday / habits.length) * 100) : 0;

    // Meals
    const todayCalories = meals
      .filter((m) => m.date === todayStr)
      .reduce((sum, m) => sum + (Number(m.calories) || 0), 0);

    // Journal
    const hasJournalToday = journalEntries.some((j) => j.date === todayStr);

    return {
      todayTasks,
      pendingToday,
      completedToday,
      overdueTasks,
      focusList,
      taskRate,
      monthlySpend,
      monthExpensesCount: monthExpenses.length,
      recentExpenses: [...monthExpenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3),
      topCategories,
      habitsCompletedToday,
      habitRate,
      todayCalories,
      hasJournalToday,
      upcomingReminders: callReminders.slice(0, 3)
    };
  }, [tasks, expenses, habits, habitHistory, meals, journalEntries, callReminders, todayStr]);

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (data.taskRate / 100) * circumference;

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Top Editorial Banner */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white capitalize">
            {greeting}, {userName}
          </h1>
          <p className="mt-1 text-[15px] text-gray-500 dark:text-gray-400">
            {formattedDate} &nbsp;·&nbsp;{' '}
            <span className="font-medium text-gray-700 dark:text-gray-200">
              {data.pendingToday.length} tasks remaining
            </span>
            {data.overdueTasks.length > 0 && (
              <span className="text-rose-600 dark:text-rose-400 font-medium">
                {' '}· {data.overdueTasks.length} overdue
              </span>
            )}
          </p>
        </div>

        {/* Quiet Quote & Ritual Shortcut */}
        <div className="flex flex-wrap items-center gap-3">
          {currentQuote && (
            <div className="flex items-center gap-3 bg-white dark:bg-[#121215] border border-gray-200/80 dark:border-white/[0.08] rounded-2xl px-4 py-2.5 max-w-md shadow-xs">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] italic text-gray-700 dark:text-gray-200 truncate">
                  “{currentQuote.text}”
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">— {currentQuote.author}</p>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  onClick={() => setQuoteIndex((prev) => (prev - 1 + quotesToUse.length) % quotesToUse.length)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition"
                  aria-label="Previous quote"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  onClick={() => setQuoteIndex((prev) => (prev + 1) % quotesToUse.length)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition"
                  aria-label="Next quote"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}

          <button
            onClick={() => navigate('/sunday-ritual')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#121215] border border-gray-200/80 dark:border-white/[0.08] text-sm font-semibold text-gray-700 dark:text-gray-200 hover:border-indigo-400 transition shadow-xs"
          >
            <Sun size={16} className="text-amber-500" />
            <span>Weekly Ritual</span>
          </button>
        </div>
      </div>

      {/* Universal Smart Voice & Text Omni-Capture Hub */}
      <OmniCaptureBar />

      {/* Workspace / Google Connectors Segmented Tabs (ClickUp & Notion style) */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex bg-white dark:bg-[#121215] border border-gray-200/80 dark:border-white/[0.1] rounded-xl p-1 shadow-xs">
          <button
            onClick={() => setHomeTab('workspace')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              homeTab === 'workspace'
                ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                : 'text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
            }`}
          >
            Workspace & Jump Back In
          </button>
          <button
            onClick={() => setHomeTab('connectors')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              homeTab === 'connectors'
                ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                : 'text-gray-600 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
            }`}
          >
            Google Ecosystem Hub
          </button>
        </div>

        <button
          onClick={() => navigate('/tasks')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#121215] border border-gray-200/80 dark:border-white/[0.1] text-xs font-semibold text-gray-700 dark:text-zinc-200 hover:border-indigo-400 transition"
        >
          <Calendar size={14} className="text-indigo-500" />
          <span>Open Calendar & Timeline</span>
        </button>
      </div>

      {homeTab === 'connectors' ? (
        <GoogleConnectorsHub onOpenSettings={() => navigate('/settings')} />
      ) : (
        <>
          {/* Notion-Inspired "Jump back in" Strip */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
              Jump back in
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(notes || []).slice(0, 2).map((note) => (
                <button
                  key={note.id}
                  onClick={() => navigate('/notes')}
                  className="bg-white dark:bg-[#121215] border border-gray-200/85 dark:border-white/[0.1] rounded-2xl p-3.5 text-left hover:border-indigo-400 transition flex flex-col justify-between min-h-[92px]"
                >
                  <FileText size={16} className="text-indigo-500" />
                  <div className="mt-2">
                    <div className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                      {note.title || 'Untitled Document'}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-zinc-400 mt-0.5 truncate">
                      {note.folder || 'Notes Vault'}
                    </div>
                  </div>
                </button>
              ))}
              <button
                onClick={() => navigate('/expenses')}
                className="bg-white dark:bg-[#121215] border border-gray-200/85 dark:border-white/[0.1] rounded-2xl p-3.5 text-left hover:border-emerald-400 transition flex flex-col justify-between min-h-[92px]"
              >
                <DollarSign size={16} className="text-emerald-500" />
                <div className="mt-2">
                  <div className="text-xs font-semibold text-gray-900 dark:text-white">Receipt OCR & Spend</div>
                  <div className="text-[11px] text-gray-500 dark:text-zinc-400 mt-0.5">₹{data.monthlySpend.toLocaleString()} this month</div>
                </div>
              </button>
              <button
                onClick={() => navigate('/sunday-ritual')}
                className="bg-white dark:bg-[#121215] border border-gray-200/85 dark:border-white/[0.1] rounded-2xl p-3.5 text-left hover:border-amber-400 transition flex flex-col justify-between min-h-[92px]"
              >
                <Sun size={16} className="text-amber-500" />
                <div className="mt-2">
                  <div className="text-xs font-semibold text-gray-900 dark:text-white">Sunday Ritual</div>
                  <div className="text-[11px] text-gray-500 dark:text-zinc-400 mt-0.5">Weekly review & spine</div>
                </div>
              </button>
            </div>
          </div>

      {/* Main 12-Col Bento Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Primary Execution Column (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Interactive Focus Stream Card */}
          <section className="life-panel p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {data.todayTasks.length > 0 ? "Today's Execution Queue" : 'Active Tasks'}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Capture quickly or check off what’s done right from home
                </p>
              </div>

              <button
                onClick={() => navigate('/tasks')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
              >
                <span>Open Full Workspace</span>
                <ArrowRight size={15} />
              </button>
            </div>

            <TaskInput
              compact
              onAddTask={addTask}
              placeholder="Quick add for today... (try 'Review budget at 4pm !high #finance')"
            />

            <div className="divide-y divide-gray-100 dark:divide-white/[0.06] border border-gray-100 dark:border-white/[0.06] rounded-xl overflow-hidden">
              {data.focusList.slice(0, 7).map((task) => (
                <div
                  key={task.id}
                  onClick={() => {
                    haptics.tick();
                    toggleTask(task.id);
                  }}
                  className="flex items-center gap-3.5 px-4 py-3 hover:bg-gray-50 dark:hover:bg-white/[0.03] cursor-pointer transition"
                >
                  <button
                    type="button"
                    aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                    style={{ width: '20px', height: '20px', minWidth: '20px', minHeight: '20px' }}
                    className={`rounded-full border-[1.75px] flex items-center justify-center shrink-0 transition ${
                      task.completed
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : task.priority === 'high'
                        ? 'border-rose-500'
                        : 'border-gray-300 dark:border-gray-600 hover:border-indigo-500'
                    }`}
                  >
                    {task.completed && <Check size={12} strokeWidth={3} />}
                  </button>

                  <span
                    className={`flex-1 text-[15px] truncate ${
                      task.completed
                        ? 'line-through text-gray-400 dark:text-gray-500'
                        : 'text-gray-900 dark:text-gray-100 font-medium'
                    }`}
                  >
                    {task.text}
                  </span>

                  <div className="flex items-center gap-2 shrink-0 text-xs">
                    {task.priority === 'high' && !task.completed && (
                      <span className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-semibold">
                        High
                      </span>
                    )}
                    {task.time && (
                      <span className="text-indigo-600 dark:text-indigo-400 font-medium">{task.time}</span>
                    )}
                    {task.date && task.date !== todayStr && (
                      <span className="text-gray-400 font-mono">{task.date}</span>
                    )}
                  </div>
                </div>
              ))}

              {data.focusList.length === 0 && (
                <div className="py-10 text-center text-sm text-gray-400 dark:text-gray-500">
                  No open tasks right now. Add one above to get rolling.
                </div>
              )}
            </div>
          </section>

          {/* Interactive Daily Habits Matrix */}
          <section className="life-panel p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Repeat size={18} className="text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Daily Habits</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {data.habitsCompletedToday} of {habits.length} completed today
                  </p>
                </div>
              </div>

              <button
                onClick={() => navigate('/habits')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <span>Manage Habits</span>
                <ArrowRight size={15} />
              </button>
            </div>

            {habits.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {habits.map((habit) => {
                  const doneToday = !!habitHistory[habit.id]?.[todayStr];
                  return (
                    <button
                      key={habit.id}
                      onClick={() => {
                        haptics.tick();
                        toggleHabitDay(habit.id, todayStr);
                      }}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-left transition ${
                        doneToday
                          ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
                          : 'bg-gray-50/60 dark:bg-[#1A1A1D] border-gray-200/70 dark:border-white/[0.08] hover:border-indigo-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className={`text-sm font-semibold truncate ${doneToday ? 'text-emerald-800 dark:text-emerald-300' : 'text-gray-900 dark:text-gray-100'}`}>
                          {habit.name}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 capitalize">
                          {habit.frequency || 'Daily'}
                        </p>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition ${
                          doneToday
                            ? 'bg-emerald-500 text-white'
                            : 'border border-gray-300 dark:border-gray-600'
                        }`}
                      >
                        {doneToday && <Check size={14} strokeWidth={2.5} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="life-panel-muted p-6 flex items-center justify-between">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  No daily habits configured yet.
                </p>
                <button
                  onClick={() => navigate('/habits')}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
                >
                  Create Habit
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Right Context Rail (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Today's Momentum Card */}
          <section className="life-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">Daily Momentum</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {data.completedToday.length}/{data.todayTasks.length} tasks done
                </p>
              </div>

              <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                <svg className="w-16 h-16 transform -rotate-90">
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth="4.5"
                    className="text-gray-200 dark:text-gray-800"
                    fill="transparent"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    stroke="currentColor"
                    strokeWidth="4.5"
                    className="text-indigo-600 dark:text-indigo-400 transition-all duration-500"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-xs font-mono font-bold text-gray-900 dark:text-white">
                  {data.taskRate}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate('/alarms')}
                className="life-panel-muted p-3 text-left hover:border-indigo-400 transition"
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Clock size={13} className="text-indigo-500" />
                  <span>Focus Timer</span>
                </div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">Pomodoro & Clock</p>
              </button>

              <button
                onClick={() => navigate('/journal')}
                className="life-panel-muted p-3 text-left hover:border-indigo-400 transition"
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <BookOpen size={13} className="text-rose-500" />
                  <span>Journal</span>
                </div>
                <p className={`text-sm font-semibold mt-1 ${data.hasJournalToday ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                  {data.hasJournalToday ? 'Written Today' : 'Write Reflection'}
                </p>
              </button>
            </div>
          </section>

          {/* Financial Pulse Card */}
          <section className="life-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign size={18} className="text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">Monthly Spend</h3>
              </div>
              <button
                onClick={() => navigate('/expenses')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Ledger →
              </button>
            </div>

            <div>
              <p className="text-3xl font-bold font-mono tracking-tight text-gray-900 dark:text-white">
                ₹{data.monthlySpend.toLocaleString()}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {data.monthExpensesCount} transactions this month
              </p>
            </div>

            {data.topCategories.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-gray-100 dark:border-white/[0.06]">
                {data.topCategories.map(([cat, amt]) => {
                  const pct = data.monthlySpend > 0 ? Math.round((amt / data.monthlySpend) * 100) : 0;
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-gray-700 dark:text-gray-300 truncate">{cat}</span>
                        <span className="font-mono text-gray-900 dark:text-white">₹{amt.toLocaleString()}</span>
                      </div>
                      <div className="h-1.5 bg-gray-100 dark:bg-white/[0.06] rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Daily Radar: Reminders & Nutrition */}
          <section className="life-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell size={17} className="text-amber-500" />
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">Reminders & Nutrition</h3>
              </div>
              <button
                onClick={() => navigate('/reminders')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                View All →
              </button>
            </div>

            {data.upcomingReminders.length > 0 ? (
              <div className="space-y-2">
                {data.upcomingReminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-gray-50/80 dark:bg-[#1A1A1D] border border-gray-100 dark:border-white/[0.06]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{rem.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {rem.date} {rem.time ? `· ${rem.time}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => completeCallReminder(rem.id)}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#121215] border border-gray-200 dark:border-white/10 text-xs font-medium text-gray-700 dark:text-gray-200 hover:border-emerald-500 hover:text-emerald-600 transition shrink-0"
                    >
                      Done
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400 dark:text-gray-500">No pending call reminders.</p>
            )}

            <button
              onClick={() => navigate('/meals')}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-gray-50/80 dark:bg-[#1A1A1D] border border-gray-100 dark:border-white/[0.06] hover:border-indigo-400 transition"
            >
              <div className="flex items-center gap-2.5">
                <Utensils size={16} className="text-orange-500" />
                <span className="text-sm font-medium text-gray-800 dark:text-gray-200">Today’s Calories</span>
              </div>
              <span className="text-sm font-mono font-bold text-gray-900 dark:text-white">
                {data.todayCalories} kcal
              </span>
            </button>
          </section>
        </div>
      </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
