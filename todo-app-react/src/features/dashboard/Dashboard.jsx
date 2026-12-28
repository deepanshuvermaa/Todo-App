import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAppStore from '@/store/useAppStore';
import OmniCaptureBar from '@/components/OmniCaptureBar';
import GoogleConnectorsHub from '@/components/GoogleConnectorsHub';
import Screen from '@/components/Screen';
import { haptics } from '@/utils/haptics';
import { getLocalDateStr } from '@/utils/dateUtils';

const money = (value) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0);

const Dashboard = () => {
  const navigate = useNavigate();
  const {
    tasks,
    expenses,
    habits,
    habitHistory,
    meals,
    callReminders,
    journalEntries,
    notes,
    budget,
    toggleTask,
    toggleHabitDay,
    completeCallReminder
  } = useAppStore();

  const [showConnectors, setShowConnectors] = useState(false);
  const todayStr = getLocalDateStr();

  const data = useMemo(() => {
    const openTasks = tasks
      .filter((task) => !task.completed && (!task.date || task.date <= todayStr))
      .slice(0, 8);
    const spentToday = expenses
      .filter((expense) => expense.date === todayStr)
      .reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
    const calories = meals
      .filter((meal) => meal.date === todayStr)
      .reduce((sum, meal) => sum + (Number(meal.calories) || 0), 0);

    return {
      openTasks,
      openCount: tasks.filter((task) => !task.completed && (!task.date || task.date <= todayStr)).length,
      spentToday,
      calories,
      reminders: callReminders.slice(0, 4),
      latestNote: notes[0] || null,
      hasJournal: journalEntries.some((entry) => entry.date === todayStr),
      budgetAmount: budget?.monthly || null,
      habitsDone: habits.filter((habit) => habitHistory[habit.id]?.[todayStr]).length
    };
  }, [tasks, expenses, habits, habitHistory, meals, callReminders, journalEntries, notes, budget, todayStr]);

  const dateLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  if (showConnectors) {
    return (
      <Screen title="Google apps" actions={
        <button type="button" className="life-text-btn" onClick={() => setShowConnectors(false)}>Back to today</button>
      }>
        <GoogleConnectorsHub onOpenSettings={() => navigate('/settings')} />
      </Screen>
    );
  }

  return (
    <Screen title="Today" meta={`${dateLabel} · ${data.openCount} open`}>
      <OmniCaptureBar />

      <div className="life-day-grid">
        <div>
          <section className="life-block">
            <div className="life-block-head">
              <h2>Tasks</h2>
              <button type="button" className="life-text-btn" onClick={() => navigate('/tasks')}>All tasks</button>
            </div>
            {data.openTasks.length === 0 ? (
              <p className="life-quiet">Nothing open. Capture the next task above.</p>
            ) : (
              data.openTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  className="life-issue"
                  onClick={() => {
                    haptics.tick();
                    toggleTask(task.id);
                  }}
                >
                  <i aria-hidden="true" />
                  <span>{task.text}</span>
                  {task.time && <em>{task.time}</em>}
                </button>
              ))
            )}
          </section>

          <section className="life-block">
            <div className="life-block-head">
              <h2>Habits</h2>
              <button type="button" className="life-text-btn" onClick={() => navigate('/habits')}>
                {data.habitsDone}/{habits.length || 0}
              </button>
            </div>
            {habits.length === 0 ? (
              <p className="life-quiet">No habits yet. Add one from Habits.</p>
            ) : (
              <div className="life-habit-line">
                {habits.map((habit) => {
                  const done = !!habitHistory[habit.id]?.[todayStr];
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      className={`life-habit${done ? ' is-done' : ''}`}
                      aria-pressed={done}
                      onClick={() => {
                        haptics.tick();
                        toggleHabitDay(habit.id, todayStr);
                      }}
                    >
                      {habit.name}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {data.reminders.length > 0 && (
            <section className="life-block">
              <div className="life-block-head">
                <h2>Due</h2>
                <button type="button" className="life-text-btn" onClick={() => navigate('/reminders')}>Reminders</button>
              </div>
              {data.reminders.map((reminder) => (
                <button
                  key={reminder.id}
                  type="button"
                  className="life-issue"
                  onClick={() => completeCallReminder(reminder.id)}
                >
                  <span>{reminder.name}</span>
                  <em>Done</em>
                </button>
              ))}
            </section>
          )}
        </div>

        <aside className="life-day-side">
          <section className="life-block">
            <div className="life-block-head">
              <h2>Also today</h2>
            </div>
            <button type="button" className="life-side-row" onClick={() => navigate('/expenses')}>
              <span>Money</span>
              <strong>{money(data.spentToday)}</strong>
            </button>
            <button type="button" className="life-side-row" onClick={() => navigate('/journal')}>
              <span>Journal</span>
              <strong>{data.hasJournal ? 'Written' : 'Open'}</strong>
            </button>
            <button type="button" className="life-side-row" onClick={() => navigate('/notes')}>
              <span>Notes</span>
              <strong>{notes.length}</strong>
            </button>
            <button type="button" className="life-side-row" onClick={() => navigate('/meals')}>
              <span>Meals</span>
              <strong>{data.calories} kcal</strong>
            </button>
            <button type="button" className="life-side-row" onClick={() => navigate('/sunday-ritual')}>
              <span>Week in review</span>
              <strong>Open</strong>
            </button>
            <button type="button" className="life-side-row" onClick={() => setShowConnectors(true)}>
              <span>Google apps</span>
              <strong>Open</strong>
            </button>
          </section>
        </aside>
      </div>
    </Screen>
  );
};

export default Dashboard;
