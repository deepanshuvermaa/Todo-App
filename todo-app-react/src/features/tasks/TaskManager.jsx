import React, { useState } from 'react';
import useAppStore from '@/store/useAppStore';
import TaskCard from './TaskCard';
import TaskInput from './TaskInput';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, CheckCircle2, Sparkles, Filter } from 'lucide-react';

const TaskManager = () => {
  const {
    tasks,
    currentDate,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    getMetrics
  } = useAppStore();

  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Get today's tasks
  const todayStr = currentDate.split('T')[0];
  const todayTasks = tasks.filter(task => task.date === todayStr);

  // Apply filters
  const filteredTasks = todayTasks.filter(task => {
    if (searchQuery && !task.text.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (filter === 'completed') return task.completed;
    if (filter === 'pending') return !task.completed;
    return true;
  });

  // Sort tasks: pending first, then completed
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (a.completed === b.completed) return 0;
    return a.completed ? 1 : -1;
  });

  const metrics = getMetrics();
  const totalCount = todayTasks.length;
  const completedCount = todayTasks.filter(t => t.completed).length;
  const pendingCount = totalCount - completedCount;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // SVG circular ring metrics (Things 3 style)
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* ─── Things 3 / Linear Focus Header ─── */}
      <header className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 dark:text-white">
            Today
          </h1>
          <p className="mt-1 text-sm font-medium text-gray-500 dark:text-gray-400">
            {formattedDate} &nbsp;·&nbsp;{' '}
            <span className={pendingCount === 0 && totalCount > 0 ? 'text-emerald-500 font-semibold' : ''}>
              {totalCount === 0
                ? 'No tasks scheduled'
                : pendingCount === 0
                ? 'All completed'
                : `${pendingCount} ${pendingCount === 1 ? 'task' : 'tasks'} remaining`}
            </span>
          </p>
        </div>

        {/* Dynamic Progress Ring */}
        {totalCount > 0 && (
          <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-800/60 px-3.5 py-2 rounded-2xl border border-gray-200/60 dark:border-gray-700/60 shadow-sm">
            <div className="relative w-12 h-12 flex items-center justify-center">
              <svg className="w-12 h-12 transform -rotate-90">
                <circle
                  cx="24"
                  cy="24"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="3.5"
                  className="text-gray-200 dark:text-gray-700"
                  fill="transparent"
                />
                <circle
                  cx="24"
                  cy="24"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="3.5"
                  className="text-indigo-600 dark:text-indigo-400 transition-all duration-500 ease-out"
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-[11px] font-mono font-semibold text-gray-700 dark:text-gray-200">
                {progressPct}%
              </span>
            </div>
            <div className="text-right hidden sm:block">
              <p className="text-[11px] font-semibold tracking-wide text-gray-400 uppercase">Focus</p>
              <p className="text-xs font-medium text-gray-700 dark:text-gray-200">
                {completedCount}/{totalCount} done
              </p>
            </div>
          </div>
        )}
      </header>

      {/* ─── Inline Capture Bar ─── */}
      <div className="mb-6">
        <TaskInput onAddTask={addTask} />
      </div>

      {/* ─── Filter Pills & Search Row ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-2 border-b border-gray-200/60 dark:border-gray-800/80">
        <div className="flex items-center gap-1.5 overflow-x-auto py-1">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              filter === 'all'
                ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800/80'
            }`}
          >
            All &nbsp;<span className="opacity-60">{todayTasks.length}</span>
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              filter === 'pending'
                ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800/80'
            }`}
          >
            Pending &nbsp;<span className="opacity-60">{pendingCount}</span>
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              filter === 'completed'
                ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800/80'
            }`}
          >
            Completed &nbsp;<span className="opacity-60">{completedCount}</span>
          </button>
        </div>

        {/* Quiet Search */}
        <div className="relative w-full sm:w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-gray-50/80 dark:bg-gray-800/50 border border-gray-200/60 dark:border-gray-700/60 rounded-lg text-gray-800 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-indigo-500/50"
          />
        </div>
      </div>

      {/* ─── Task Rows ─── */}
      <div className="space-y-2">
        <AnimatePresence mode="popLayout">
          {sortedTasks.length > 0 ? (
            sortedTasks.map((task, index) => (
              <motion.div
                key={task.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18, delay: index * 0.02 }}
              >
                <TaskCard
                  task={task}
                  onToggle={() => toggleTask(task.id)}
                  onUpdate={(updates) => updateTask(task.id, updates)}
                  onDelete={() => deleteTask(task.id)}
                />
              </motion.div>
            ))
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-16 text-center"
            >
              {searchQuery ? (
                <div className="text-gray-400 dark:text-gray-500 text-sm">
                  No tasks found matching "{searchQuery}"
                </div>
              ) : filter === 'completed' ? (
                <div className="text-gray-400 dark:text-gray-500 text-sm">
                  No completed tasks for today yet.
                </div>
              ) : totalCount > 0 && pendingCount === 0 ? (
                /* Serene All Done State */
                <div className="flex flex-col items-center max-w-sm mx-auto">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-center text-emerald-500 mb-3 shadow-sm">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-1">
                    All caught up for today
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                    You've finished everything on your plate. Enjoy your evening or plan ahead for tomorrow.
                  </p>
                </div>
              ) : (
                /* Empty state */
                <div className="text-gray-400 dark:text-gray-500 text-sm">
                  No tasks for today. Type above to add your first task.
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default TaskManager;
