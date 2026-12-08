import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import TaskCard from './TaskCard';
import TaskInput from './TaskInput';
import TaskInspector from './TaskInspector';
import ScheduleTimelineView from './ScheduleTimelineView';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, CheckCircle2, Calendar, AlertTriangle, Layers, Inbox, Clock } from 'lucide-react';
import { getLocalDateStr } from '@/utils/dateUtils';

const TaskManager = () => {
  const {
    tasks,
    currentDate,
    addTask,
    updateTask,
    deleteTask,
    toggleTask
  } = useAppStore();

  const [view, setView] = useState('today'); // today | upcoming | schedule | overdue | all | completed
  const [selectedUpcomingDate, setSelectedUpcomingDate] = useState(null);
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState('smart'); // smart | priority | time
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
    { id: 'today', label: 'Today', count: viewCounts.today, icon: Calendar },
    { id: 'upcoming', label: 'Upcoming', count: viewCounts.upcoming, icon: Layers },
    { id: 'schedule', label: 'Schedule', count: 0, icon: Clock },
    { id: 'overdue', label: 'Overdue', count: viewCounts.overdue, icon: AlertTriangle },
    { id: 'all', label: 'All Open', count: viewCounts.all, icon: Inbox },
    { id: 'completed', label: 'Logbook', count: viewCounts.completed, icon: CheckCircle2 }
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
    <div className="max-w-[1440px] mx-auto space-y-6">
      {/* Editorial Top Header + View Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            {viewTabs.find((t) => t.id === view)?.label || 'Today'}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 font-medium">
            {formattedDate} &nbsp;·&nbsp;{' '}
            <span className={viewCounts.today === 0 && viewCounts.todayTotal > 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
              {viewCounts.todayTotal === 0
                ? 'No tasks scheduled for today'
                : viewCounts.today === 0
                ? 'All of today completed'
                : `${viewCounts.today} remaining today`}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-[#121216] p-1 rounded-xl border border-zinc-200/80 dark:border-white/[0.08] shadow-xs">
          {viewTabs.map((tab) => {
            const Icon = tab.icon;
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setView(tab.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12.5px] font-semibold transition ${
                  active
                    ? 'bg-[#141413] text-white dark:bg-[#FAFAFA] dark:text-[#09090B] shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 hover:bg-zinc-100/80 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Icon size={13} />
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-mono ${
                      active
                        ? 'bg-white/15 dark:bg-black/15'
                        : tab.id === 'overdue'
                        ? 'bg-orange-500/15 text-[#EA580C]'
                        : 'bg-zinc-100 dark:bg-white/[0.08] text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Master-Detail Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Center Primary Stream */}
        <div className={`${view === 'schedule' && !selectedTask ? 'lg:col-span-12' : 'lg:col-span-8'} space-y-4 min-w-0`}>
          <TaskInput onAddTask={addTask} />

          {/* Filter & Search Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 bg-white dark:bg-[#121215] p-1 rounded-xl border border-gray-200/80 dark:border-white/[0.08] self-start">
              {['all', 'high', 'medium', 'low'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPriorityFilter(p)}
                  className={`px-3 py-1 rounded-lg text-[13px] font-semibold capitalize transition ${
                    priorityFilter === p
                      ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-xs'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {p === 'all' ? 'All' : p}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-52">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Filter tasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-[13px] bg-white dark:bg-[#121215] border border-gray-200/80 dark:border-white/[0.08] rounded-xl text-gray-800 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 text-[13px] font-medium bg-white dark:bg-[#121215] border border-gray-200/80 dark:border-white/[0.08] rounded-xl text-gray-700 dark:text-gray-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="smart">Smart Sort</option>
                <option value="priority">By Priority</option>
                <option value="time">By Time</option>
              </select>
            </div>
          </div>

          {/* Compact 7-Day Date Strip for Upcoming */}
          {view === 'upcoming' && (
            <div className="bg-white dark:bg-[#121215] border border-gray-200/80 dark:border-white/[0.08] rounded-2xl p-2 flex items-center gap-1.5 overflow-x-auto shadow-xs">
              {view === 'upcoming' && (
                <button
                  onClick={() => setSelectedUpcomingDate(null)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold shrink-0 transition ${
                    !selectedUpcomingDate
                      ? 'bg-rose-500 text-white shadow-xs'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  All Days
                </button>
              )}
              {upcomingStripDays.map((day) => {
                const active =
                  view === 'schedule'
                    ? (selectedUpcomingDate || todayStr) === day.dateStr
                    : selectedUpcomingDate === day.dateStr;
                return (
                  <button
                    key={day.dateStr}
                    onClick={() => setSelectedUpcomingDate(day.dateStr)}
                    className={`flex-1 min-w-[44px] py-1.5 px-2 rounded-xl flex flex-col items-center transition ${
                      active
                        ? 'bg-rose-500 text-white shadow-xs'
                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="text-[10px] font-medium uppercase opacity-80">{day.shortDay}</span>
                    <span className="text-sm font-bold leading-tight">{day.num}</span>
                    {day.count > 0 && (
                      <span className={`w-1 h-1 rounded-full mt-0.5 ${active ? 'bg-white' : 'bg-rose-500'}`} />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Task Stream or Time-Block Schedule */}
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
            {/* Surface Overdue carryover tasks directly inside Today view (Things 3 / Todoist style) */}
            {view === 'today' && overdueTasksForToday.length > 0 && (
              <div className="life-panel overflow-hidden border-amber-200/70 dark:border-amber-500/20">
                <div className="px-4 py-2.5 bg-amber-50/70 dark:bg-amber-500/[0.07] border-b border-amber-200/60 dark:border-amber-500/15 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle size={14} />
                    Overdue ({overdueTasksForToday.length})
                  </span>
                  <button
                    onClick={rescheduleOverdueToToday}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Reschedule all to Today
                  </button>
                </div>
                <div className="divide-y divide-gray-100 dark:divide-white/[0.06]">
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
              </div>
            )}

          <div className="life-panel overflow-hidden divide-y divide-gray-100 dark:divide-white/[0.06]">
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
                <div className="py-16 px-6 text-center">
                  {view === 'today' && viewCounts.todayTotal > 0 && viewCounts.today === 0 ? (
                    <div className="max-w-sm mx-auto space-y-2">
                      <div className="w-12 h-12 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 size={26} />
                      </div>
                      <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                        All caught up for today
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        You finished every task scheduled for today. Check Upcoming or plan tomorrow.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <p className="text-base font-medium text-gray-700 dark:text-gray-300">
                        {searchQuery ? `No tasks matching "${searchQuery}"` : 'Nothing in this view yet'}
                      </p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">
                        Type above to add a task with date, priority, or #tags.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </AnimatePresence>
          </div>
          </div>
          )}
        </div>

        {/* Right Detail Inspector & Focus Timer */}
        {!(view === 'schedule' && !selectedTask) && (
          <div className="lg:col-span-4 lg:sticky lg:top-6">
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
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskManager;
