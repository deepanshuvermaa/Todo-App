import React, { useState, useMemo } from 'react';
import { TabList, Tab } from '@astryxdesign/core/TabList';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading, Text } from '@astryxdesign/core/Text';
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
    <div className="space-y-6">
      {/* Editorial Top Header + View Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <Heading level={1} weight="bold">
            {viewTabs.find((t) => t.id === view)?.label || 'Today'}
          </Heading>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-mono text-xs opacity-70">{formattedDate}</span>
            <Text type="supporting" color="secondary">·</Text>
            <Text type="supporting" weight="medium">
              {viewCounts.todayTotal === 0
                ? 'No tasks scheduled for today'
                : viewCounts.today === 0
                ? 'All of today completed'
                : `${viewCounts.today} remaining today`}
            </Text>
          </div>
        </div>

        <div className="overflow-x-auto max-w-full">
          <TabList value={view} onChange={(val) => setView(val)} size="sm">
            {viewTabs.map((tab) => (
              <Tab
                key={tab.id}
                value={tab.id}
                label={tab.count > 0 ? `${tab.label} (${tab.count})` : tab.label}
                icon={<tab.icon size={16} />}
              />
            ))}
          </TabList>
        </div>
      </div>

      {/* Master-Detail Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Center Primary Stream */}
        <div className={`${view === 'schedule' && !selectedTask ? 'lg:col-span-12' : 'lg:col-span-8'} space-y-4 min-w-0`}>
          <TaskInput onAddTask={addTask} />

          {/* Filter & Search Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="overflow-x-auto max-w-full">
              <SegmentedControl
                label="Priority filter"
                value={priorityFilter}
                size="sm"
                onChange={(val) => setPriorityFilter(val)}
              >
                <SegmentedControlItem value="all" label="All" />
                <SegmentedControlItem value="high" label="High" />
                <SegmentedControlItem value="medium" label="Medium" />
                <SegmentedControlItem value="low" label="Low" />
              </SegmentedControl>
            </div>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
              <div className="w-full sm:w-52">
                <TextInput
                  label="Filter tasks"
                  isLabelHidden
                  placeholder="Filter tasks..."
                  value={searchQuery}
                  onChange={(val) => setSearchQuery(val)}
                  startIcon={Search}
                  size="sm"
                  hasClear
                />
              </div>

              <div className="w-40">
                <Selector
                  label="Sort order"
                  isLabelHidden
                  value={sortBy}
                  onChange={(val) => setSortBy(val || 'smart')}
                  size="sm"
                  options={[
                    { value: 'smart', label: 'Smart Sort' },
                    { value: 'priority', label: 'By Priority' },
                    { value: 'time', label: 'By Time' }
                  ]}
                />
              </div>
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
            {view === 'today' && overdueTasksForToday.length > 0 && (
              <div className="space-y-2">
                <Banner
                  status="warning"
                  container="card"
                  title={`Overdue (${overdueTasksForToday.length})`}
                  endContent={
                    <Button
                      label="Reschedule all to Today"
                      variant="secondary"
                      size="sm"
                      onClick={rescheduleOverdueToToday}
                    />
                  }
                />
                <Card elevation="low" padding={0}>
                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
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
                </Card>
              </div>
            )}

          <Card elevation="low" padding={0}>
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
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
                  <div className="py-12 px-6">
                    {view === 'today' && viewCounts.todayTotal > 0 && viewCounts.today === 0 ? (
                      <EmptyState
                        title="All caught up for today"
                        description="You finished every task scheduled for today. Check Upcoming or plan tomorrow."
                        icon={<CheckCircle2 size={24} />}
                        isCompact
                      />
                    ) : (
                      <EmptyState
                        title={searchQuery ? `No tasks matching "${searchQuery}"` : 'Nothing in this view yet'}
                        description="Type above to add a task with date, priority, or #tags."
                        isCompact
                      />
                    )}
                  </div>
                )}
              </AnimatePresence>
            </div>
          </Card>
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
