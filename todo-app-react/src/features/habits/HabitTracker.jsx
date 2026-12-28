import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import Screen, { ScreenAction, ScreenChips } from '@/components/Screen';
import HabitCard from './HabitCard';
import HabitForm from './HabitForm';
import HabitCalendar from './HabitCalendar';
import ConfirmDialog from '@/components/ConfirmDialog';
import { getLocalDateStr } from '@/utils/dateUtils';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Clock, X } from 'lucide-react';

const HabitTracker = () => {
  const { habits, habitHistory, addHabit, updateHabit, deleteHabit, toggleHabitDay } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [selectedHabit, setSelectedHabit] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // grid, list, calendar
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

  return (
    <Screen
      title="Habits"
      meta="Check in once a day. The streak follows from that."
      actions={
        <ScreenAction
          label="New habit"
          primary
          onClick={() => {
            setEditingHabit(null);
            setShowForm(true);
          }}
        />
      }
    >
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />
      <ScreenChips
        items={[
          { id: 'list', label: 'List' },
          { id: 'calendar', label: 'Calendar' }
        ]}
        value={viewMode === 'grid' ? 'list' : viewMode}
        onChange={setViewMode}
        label="Habit views"
      />

      <p className="life-quiet">
        {overallStats.perfectToday
          ? 'All habits done today'
          : overallStats.totalHabits === 0
          ? 'No habits yet'
          : `${overallStats.activeToday} of ${overallStats.totalHabits} done today`}
        {' · '}
        {overallStats.totalStreakDays} day streak
        {' · '}
        {overallStats.avgCompletionRate}% over 30 days
      </p>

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

      {viewMode === 'calendar' ? (
        <HabitCalendar
          habits={habitsWithStats}
          habitHistory={habitHistory}
          onToggleDay={handleToggleDay}
        />
      ) : (
        <div className={viewMode === 'grid'
          ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
          : 'space-y-1'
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
              <div className="col-span-full">
                <div>
                  <p className="life-quiet">No habits yet. Add one, then check it off on the day you do it.</p>
                  <button type="button" className="life-text-btn" onClick={() => setShowForm(true)}>
                    New habit
                  </button>
                </div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {selectedHabit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="life-dialog"
            onClick={() => setSelectedHabit(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="life-dialog-panel"
            >
              <div className="life-block-head">
                <p className="life-quiet">{selectedHabit.currentStreak} day streak</p>
                <div className="life-toolbar">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingHabit(selectedHabit);
                      setSelectedHabit(null);
                      setShowForm(true);
                    }}
                    className="life-text-btn"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedHabit(null)}
                    className="life-text-btn"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <h2>{selectedHabit.name}</h2>
                <p className="life-quiet">
                  <Clock className="w-3.5 h-3.5" />
                  {' '}
                  {(selectedHabit.frequency || 'Daily')}
                  {selectedHabit.reminder ? ` · ${selectedHabit.reminder}` : ''}
                  {' · '}
                  {selectedHabit.completionRate}% over 30 days
                </p>
              </div>

              <div>
                <div className="life-block-head">
                  <div>
                    <p className="life-quiet">Total repetitions</p>
                    <strong>{habitsWithStats.find((h) => h.id === selectedHabit.id)?.totalDays || 0}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleDay(selectedHabit.id, getLocalDateStr())}
                    className="lw-btn lw-btn-primary lw-btn-small"
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    <span>
                      {habitsWithStats.find((h) => h.id === selectedHabit.id)?.completedToday
                        ? 'Done today'
                        : 'Log today'}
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
                        type="button"
                        onClick={() => handleToggleDay(selectedHabit.id, ds)}
                        title={ds}
                        className={`life-chip${done ? ' is-active' : ''}`}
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
    </Screen>
  );
};

export default HabitTracker;