import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import HabitCard from './HabitCard';
import HabitForm from './HabitForm';
import HabitCalendar from './HabitCalendar';
import ConfirmDialog from '@/components/ConfirmDialog';
import { getLocalDateStr } from '@/utils/dateUtils';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, Flame, Check, Plus } from 'lucide-react';

const HabitTracker = () => {
  const { habits, habitHistory, addHabit, updateHabit, deleteHabit, toggleHabitDay } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [selectedHabit, setSelectedHabit] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // grid, list, calendar
  const [confirmState, setConfirmState] = useState(null);

  // Calculate streaks and statistics
  const habitsWithStats = useMemo(() => {
    return habits.map(habit => {
      const history = habitHistory[habit.id] || {};
      const dates = Object.keys(history).sort();

      // Calculate current streak
      let currentStreak = 0;
      const today = new Date();
      const todayStr = getLocalDateStr(today);

      for (let i = 0; i <= 365; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(checkDate.getDate() - i);
        const dateStr = getLocalDateStr(checkDate);

        if (history[dateStr]) {
          currentStreak++;
        } else if (i > 0) {
          break;
        }
      }

      // Calculate best streak
      let bestStreak = 0;
      let tempStreak = 0;
      let lastDate = null;

      dates.forEach(date => {
        if (!lastDate || isConsecutive(lastDate, date)) {
          tempStreak++;
          bestStreak = Math.max(bestStreak, tempStreak);
        } else {
          tempStreak = 1;
        }
        lastDate = date;
      });

      // Calculate completion rate (last 30 days)
      const last30Days = [];
      for (let i = 0; i < 30; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        last30Days.push(getLocalDateStr(date));
      }

      const completedDays = last30Days.filter(date => history[date]).length;
      const completionRate = Math.round((completedDays / 30) * 100);

      // Check if completed today
      const completedToday = !!history[todayStr];

      return {
        ...habit,
        currentStreak,
        bestStreak,
        completionRate,
        completedToday,
        totalDays: dates.length
      };
    });
  }, [habits, habitHistory]);

  const isConsecutive = (date1, date2) => {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diffTime = Math.abs(d2 - d1);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays === 1;
  };

  const handleSaveHabit = async (habitData) => {
    if (editingHabit) {
      await updateHabit(editingHabit.id, habitData);
      setEditingHabit(null);
    } else {
      await addHabit(habitData);
    }
    setShowForm(false);
  };

  const handleDeleteHabit = (id) => {
    setConfirmState({
      message: 'Delete this habit?',
      detail: 'All tracking history for this habit will be permanently lost.',
      confirmLabel: 'Delete Habit',
      danger: true,
      onConfirm: () => deleteHabit(id),
    });
  };

  const handleToggleDay = async (habitId, date) => {
    await toggleHabitDay(habitId, date);
  };

  // Overall statistics
  const overallStats = useMemo(() => {
    const totalHabits = habits.length;
    const activeToday = habitsWithStats.filter(h => h.completedToday).length;
    const avgCompletionRate = habitsWithStats.reduce((sum, h) => sum + h.completionRate, 0) / (totalHabits || 1);
    const totalStreakDays = habitsWithStats.reduce((sum, h) => sum + h.currentStreak, 0);

    // 7-day continuity strip
    const weekStrip = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - idx));
      const ds = getLocalDateStr(d);
      const doneCount = habits.filter((h) => !!habitHistory[h.id]?.[ds]).length;
      return {
        dateStr: ds,
        letter: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        dayNum: d.getDate(),
        doneCount,
        allDone: totalHabits > 0 && doneCount === totalHabits,
        isToday: idx === 6
      };
    });

    return {
      totalHabits,
      activeToday,
      avgCompletionRate: Math.round(avgCompletionRate),
      totalStreakDays,
      perfectToday: totalHabits > 0 && activeToday === totalHabits,
      weekStrip
    };
  }, [habitsWithStats, habits, habitHistory]);

  const todayPct = overallStats.totalHabits > 0
    ? Math.round((overallStats.activeToday / overallStats.totalHabits) * 100)
    : 0;
  const ringR = 24;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC - (todayPct / 100) * ringC;

  return (
    <div className="habit-tracker max-w-[1440px] mx-auto space-y-6 pb-10">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            Daily Rituals
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Identity-first consistency and multi-month habit tracking
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex bg-white dark:bg-[#121216] border border-zinc-200/80 dark:border-white/[0.08] rounded-xl p-1 shadow-xs">
            {['grid', 'list', 'calendar'].map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold capitalize transition ${
                  viewMode === mode
                    ? 'bg-[#141413] text-white dark:bg-[#FAFAFA] dark:text-[#09090B] shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              setEditingHabit(null);
              setShowForm(true);
            }}
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <Plus size={15} />
            <span>New Ritual</span>
          </button>
        </div>
      </div>

      {/* Bespoke Atoms Ritual Horizon Strip (Zero 5-Box Grid) */}
      <div className="life-panel p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
            <svg className="w-16 h-16 -rotate-90">
              <circle
                cx="32"
                cy="32"
                r={ringR}
                stroke="currentColor"
                strokeWidth="4"
                className="text-zinc-200 dark:text-zinc-800"
                fill="transparent"
              />
              <circle
                cx="32"
                cy="32"
                r={ringR}
                stroke="currentColor"
                strokeWidth="4"
                className="text-[#EA580C] transition-all duration-500"
                fill="transparent"
                strokeDasharray={ringC}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-xs font-mono font-bold text-zinc-900 dark:text-white">
              {todayPct}%
            </span>
          </div>

          <div>
            <div className="font-editorial italic text-xl sm:text-2xl text-zinc-900 dark:text-white leading-snug">
              {overallStats.perfectToday
                ? 'Every ritual locked for today.'
                : overallStats.totalHabits === 0
                ? 'Design your first daily identity ritual.'
                : `${overallStats.activeToday} of ${overallStats.totalHabits} rituals completed today.`}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 font-mono">
              <span className="inline-flex items-center gap-1 text-[#EA580C] font-semibold">
                <Flame size={13} />
                {overallStats.totalStreakDays}d combined streak
              </span>
              <span>·</span>
              <span>{overallStats.avgCompletionRate}% 30d average</span>
            </div>
          </div>
        </div>

        {/* 7-Day Continuity Bubbles */}
        <div className="flex items-center gap-2 self-start lg:self-auto">
          {overallStats.weekStrip.map((day) => (
            <div
              key={day.dateStr}
              className={`w-10 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition ${
                day.isToday
                  ? 'border-zinc-900 dark:border-white bg-zinc-50 dark:bg-white/[0.06]'
                  : 'border-zinc-200/70 dark:border-white/[0.06] bg-transparent'
              }`}
            >
              <span className="text-[10px] font-semibold uppercase text-zinc-400 dark:text-zinc-500">
                {day.letter}
              </span>
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-mono font-bold ${
                  day.allDone
                    ? 'bg-[#EA580C] text-white'
                    : day.doneCount > 0
                    ? 'bg-orange-500/20 text-[#EA580C]'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {day.allDone ? <Check size={11} strokeWidth={3} /> : day.dayNum}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Add/Edit Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-6"
          >
            <HabitForm
              habit={editingHabit}
              onSave={handleSaveHabit}
              onCancel={() => {
                setShowForm(false);
                setEditingHabit(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Habits Display */}
      {viewMode === 'calendar' ? (
        <HabitCalendar
          habits={habitsWithStats}
          habitHistory={habitHistory}
          onToggleDay={handleToggleDay}
        />
      ) : (
        <div className={viewMode === 'grid'
          ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
          : 'space-y-4'
        }>
          <AnimatePresence>
            {habitsWithStats.length > 0 ? (
              habitsWithStats.map((habit, index) => (
                <motion.div
                  key={habit.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <HabitCard
                    habit={habit}
                    history={habitHistory[habit.id] || {}}
                    viewMode={viewMode}
                    onToggleToday={() => handleToggleDay(habit.id, getLocalDateStr())}
                    onToggleDate={(dateStr) => handleToggleDay(habit.id, dateStr)}
                    onEdit={() => {
                      setEditingHabit(habit);
                      setShowForm(true);
                    }}
                    onDelete={() => handleDeleteHabit(habit.id)}
                    onClick={() => setSelectedHabit(habit)}
                  />
                </motion.div>
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-gray-400">
                <svg className="w-16 h-16 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
                <p className="text-lg">No habits yet</p>
                <p className="text-sm mt-2">Create your first habit to start tracking</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Motivational Quote */}
      {overallStats.perfectToday && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 p-4 bg-green-100 dark:bg-green-900/20 rounded-lg text-center"
        >
          <p className="text-green-800 dark:text-green-200 font-semibold">
            Perfect Day! All habits completed.
          </p>
          <p className="text-sm text-green-600 dark:text-green-300 mt-1">
            Keep up the amazing work!
          </p>
        </motion.div>
      )}

      {/* Editorial Habit Detail Sheet (Image 1 Right Pattern) */}
      <AnimatePresence>
        {selectedHabit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
            onClick={() => setSelectedHabit(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#FCFBF8] dark:bg-[#121215] border border-gray-200 dark:border-white/[0.1] rounded-3xl p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                  <Flame className="w-3.5 h-3.5" />
                  {selectedHabit.currentStreak}d active streak
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setEditingHabit(selectedHabit);
                      setSelectedHabit(null);
                      setShowForm(true);
                    }}
                    className="px-3 py-1.5 rounded-full bg-gray-100 dark:bg-white/[0.08] text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-white/[0.14]"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setSelectedHabit(null)}
                    className="p-1.5 rounded-full bg-gray-100 dark:bg-white/[0.08] text-gray-500 hover:text-gray-900 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-serif font-medium leading-snug text-gray-900 dark:text-white">
                  I will <span className="underline decoration-orange-400 underline-offset-4">{selectedHabit.name}</span>
                  {selectedHabit.reminder ? `, at ${selectedHabit.reminder}` : ''}
                </h2>
                <div className="mt-3 flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span className="capitalize">{selectedHabit.frequency || 'Daily'} schedule</span>
                  <span>·</span>
                  <span>{selectedHabit.completionRate}% 30-day rate</span>
                </div>
              </div>

              <div className="bg-white dark:bg-[#18181B] border border-gray-200/80 dark:border-white/[0.06] rounded-2xl p-4">
                <div className="flex items-baseline justify-between mb-3">
                  <div>
                    <div className="text-xs font-semibold text-gray-500 dark:text-gray-400">Total repetitions</div>
                    <div className="text-3xl font-bold text-gray-900 dark:text-white mt-0.5">
                      {habitsWithStats.find((h) => h.id === selectedHabit.id)?.totalDays || 0}
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggleDay(selectedHabit.id, getLocalDateStr())}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                      habitsWithStats.find((h) => h.id === selectedHabit.id)?.completedToday
                        ? 'bg-orange-500 text-white'
                        : 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    <span>
                      {habitsWithStats.find((h) => h.id === selectedHabit.id)?.completedToday
                        ? 'Completed Today'
                        : 'Log Today'}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1.5 pt-2">
                  {Array.from({ length: 28 }).map((_, idx) => {
                    const d = new Date();
                    d.setDate(d.getDate() - (27 - idx));
                    const ds = getLocalDateStr(d);
                    const done = !!(habitHistory[selectedHabit.id] || {})[ds];
                    return (
                      <button
                        key={ds}
                        onClick={() => handleToggleDay(selectedHabit.id, ds)}
                        title={ds}
                        className={`aspect-square rounded-md text-[10px] font-mono flex items-center justify-center transition ${
                          done
                            ? 'bg-orange-500 text-white font-semibold'
                            : 'bg-gray-100 dark:bg-white/[0.06] text-gray-400 hover:bg-gray-200 dark:hover:bg-white/[0.12]'
                        }`}
                      >
                        {d.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HabitTracker;