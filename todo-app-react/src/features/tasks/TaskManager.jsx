import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import Screen, { ScreenChips, ScreenSearch } from '@/components/Screen';
import TaskCard from './TaskCard';
import TaskInput from './TaskInput';
import TaskInspector from './TaskInspector';
import ScheduleTimelineView from './ScheduleTimelineView';
import { motion, AnimatePresence } from 'framer-motion';
import { getLocalDateStr } from '@/utils/dateUtils';

const TaskManager = () => {
  const {
    tasks,
    addTask,
    updateTask,
    deleteTask,
    toggleTask
  } = useAppStore();

  const [view, setView] = useState('today'); // today | upcoming | schedule | overdue | all | completed
  const [selectedUpcomingDate, setSelectedUpcomingDate] = useState(null);
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy] = useState('smart'); // smart | priority | time
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const todayStr = getLocalDateStr();

  const viewCounts = useMemo(() => {
    const today = tasks.filter((t) => t.date === todayStr);
    const upcoming = tasks.filter((t) => !t.completed && t.date && t.date > todayStr);
    const overdue = tasks.filter((t) => !t.completed && t.date && t.date < todayStr);
    const completed = tasks.filter((t) => t.completed);
    return {
      today: today.filter((t) => !t.completed).length + overdue.length,
      todayOnlyPending: today.filter((t) => !t.completed).length,
      todayTotal: today.length + overdue.length,
      todayDone: today.filter((t) => t.completed).length,
      upcoming: upcoming.length,
      overdue: overdue.length,
      all: tasks.filter((t) => !t.completed).length,
      completed: completed.length
    };
  }, [tasks, todayStr]);

  const overdueTasksForToday = useMemo(() => {
    return tasks.filter((task) => {
      if (task.completed || !task.date || task.date >= todayStr) return false;
      if (searchQuery && !task.text.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      if (priorityFilter !== 'all' && (task.priority || 'medium') !== priorityFilter) return false;
      return true;
    });
  }, [tasks, todayStr, searchQuery, priorityFilter]);

  const rescheduleOverdueToToday = async () => {
    for (const t of overdueTasksForToday) {
      await updateTask(t.id, { date: todayStr, isOverdue: false });
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks
      .filter((task) => {
        if (searchQuery && !task.text.toLowerCase().includes(searchQuery.toLowerCase())) {
          return false;
        }
        if (priorityFilter !== 'all' && (task.priority || 'medium') !== priorityFilter) {
          return false;
        }
        if (view === 'today') return task.date === todayStr;
        if (view === 'upcoming') {
          if (selectedUpcomingDate) return !task.completed && task.date === selectedUpcomingDate;
          return !task.completed && task.date && task.date > todayStr;
        }
        if (view === 'schedule') {
          const targetDate = selectedUpcomingDate || todayStr;
          return task.date === targetDate;
        }
        if (view === 'overdue') return !task.completed && task.date && task.date < todayStr;
        if (view === 'completed') return task.completed;
        return !task.completed; // 'all'
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (sortBy === 'priority') {
          const order = { high: 0, medium: 1, low: 2 };
          return (order[a.priority || 'medium'] ?? 1) - (order[b.priority || 'medium'] ?? 1);
        }
        if (sortBy === 'time') {
          return (a.time || '99:99').localeCompare(b.time || '99:99');
        }
        // Smart sort: overdue/date then high priority
        if ((a.date || '') !== (b.date || '')) return (a.date || '').localeCompare(b.date || '');
        const order = { high: 0, medium: 1, low: 2 };
        return (order[a.priority || 'medium'] ?? 1) - (order[b.priority || 'medium'] ?? 1);
      });
  }, [tasks, todayStr, view, selectedUpcomingDate, priorityFilter, sortBy, searchQuery]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) || null,
    [tasks, selectedTaskId]
  );

  const progressPct =
    viewCounts.todayTotal > 0 ? Math.round((viewCounts.todayDone / viewCounts.todayTotal) * 100) : 0;

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });

  const viewTabs = [
    { id: 'today', label: 'Today', count: viewCounts.today },
    { id: 'upcoming', label: 'Upcoming', count: viewCounts.upcoming },
    { id: 'schedule', label: 'Schedule', count: 0 },
    { id: 'overdue', label: 'Overdue', count: viewCounts.overdue },
    { id: 'all', label: 'All open', count: viewCounts.all },
    { id: 'completed', label: 'Done', count: viewCounts.completed }
  ];

  const upcomingStripDays = useMemo(() => {
    const base = new Date(todayStr + 'T12:00:00');
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const dateStr = getLocalDateStr(d);
      return {
        dateStr,
        shortDay: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        num: d.getDate(),
        count: tasks.filter((t) => !t.completed && t.date === dateStr).length
      };
    });
  }, [todayStr, tasks]);

  return (
    <Screen
      title="Tasks"
      meta={`${formattedDate} · ${
        viewCounts.todayTotal === 0
          ? 'No tasks scheduled for today'
          : viewCounts.today === 0
          ? 'All of today completed'
          : `${viewCounts.today} remaining today`
      }`}
    >
      <ScreenChips items={viewTabs} value={view} onChange={setView} label="Task views" />

      <div className={`life-task-layout${selectedTask ? ' has-inspector' : ''}${view === 'schedule' ? ' is-schedule' : ''}`}>
        <div className="life-task-main">
          <TaskInput onAddTask={addTask} />

          <div className="life-toolbar">
            <select
              className="life-select"
              aria-label="Priority"
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.target.value)}
            >
              <option value="all">Any priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <ScreenSearch
              label="Filter tasks"
              placeholder="Filter tasks"
              value={searchQuery}
              onChange={setSearchQuery}
            />
          </div>

          {view === 'upcoming' && (
            <div className="life-chips">
              <button
                type="button"
                className={`life-chip${!selectedUpcomingDate ? ' is-active' : ''}`}
                onClick={() => setSelectedUpcomingDate(null)}
              >
                All days
              </button>
              {upcomingStripDays.map((day) => {
                const active = selectedUpcomingDate === day.dateStr;
                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    className={`life-chip${active ? ' is-active' : ''}`}
                    onClick={() => setSelectedUpcomingDate(day.dateStr)}
                  >
                    {day.shortDay} {day.num}
                    {day.count > 0 ? ` ${day.count}` : ''}
                  </button>
                );
              })}
            </div>
          )}

          {view === 'schedule' ? (
            <ScheduleTimelineView
              tasks={tasks}
              selectedDate={selectedUpcomingDate}
              onSelectDate={(ds) => setSelectedUpcomingDate(ds)}
              selectedTaskId={selectedTaskId}
              onSelectTask={(id) => setSelectedTaskId(id)}
              onToggleTask={toggleTask}
              onAddTask={addTask}
              onUpdateTask={updateTask}
            />
          ) : (
          <div className="space-y-4">
            {view === 'today' && overdueTasksForToday.length > 0 && (
              <div>
                <div className="life-plain-row">
                  <span>{overdueTasksForToday.length} overdue</span>
                  <button type="button" className="life-text-btn" onClick={rescheduleOverdueToToday}>
                    Move to today
                  </button>
                </div>
                {overdueTasksForToday.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    isSelected={selectedTaskId === task.id}
                    onSelect={(t) => setSelectedTaskId(t.id)}
                    onToggle={() => toggleTask(task.id)}
                    onUpdate={(updates) => updateTask(task.id, updates)}
                    onDelete={() => {
                      if (selectedTaskId === task.id) setSelectedTaskId(null);
                      deleteTask(task.id);
                    }}
                  />
                ))}
              </div>
            )}

          <div>
            <div>
              <AnimatePresence initial={false}>
                {filteredTasks.length > 0 ? (
                  filteredTasks.map((task) => (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14 }}
                    >
                      <TaskCard
                        task={task}
                        isSelected={selectedTaskId === task.id}
                        onSelect={(t) => setSelectedTaskId(t.id)}
                        onToggle={() => toggleTask(task.id)}
                        onUpdate={(updates) => updateTask(task.id, updates)}
                        onDelete={() => {
                          if (selectedTaskId === task.id) setSelectedTaskId(null);
                          deleteTask(task.id);
                        }}
                      />
                    </motion.div>
                  ))
                ) : (view === 'today' && overdueTasksForToday.length > 0) ? null : (
                  <div className="py-6">
                    {view === 'today' && viewCounts.todayTotal > 0 && viewCounts.today === 0 ? (
                      <p className="life-quiet">All caught up for today.</p>
                    ) : (
                      <p className="life-quiet">
                        {searchQuery ? `No tasks matching "${searchQuery}".` : 'Nothing in this view yet. Add a task and it lands here.'}
                      </p>
                    )}
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
          </div>
          )}
        </div>

        {selectedTask && (
          <aside className="life-task-inspector">
            <TaskInspector
              task={selectedTask}
              onUpdate={updateTask}
              onToggle={toggleTask}
              onDelete={(id) => {
                setSelectedTaskId(null);
                deleteTask(id);
              }}
              onClose={() => setSelectedTaskId(null)}
              todayProgress={{
                totalCount: viewCounts.todayTotal,
                completedCount: viewCounts.todayDone,
                progressPct
              }}
            />
          </aside>
        )}
      </div>
    </Screen>
  );
};

export default TaskManager;
