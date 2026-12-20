import React, { useState, useMemo } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading, Text } from '@astryxdesign/core/Text';
import useAppStore from '@/store/useAppStore';
import { useNavigate } from 'react-router-dom';
import TaskInput from '@/features/tasks/TaskInput';
import OmniCaptureBar from '@/components/OmniCaptureBar';
import GoogleConnectorsHub from '@/components/GoogleConnectorsHub';
import { haptics } from '@/utils/haptics';
import { getLocalDateStr } from '@/utils/dateUtils';
import {
  Check, ArrowRight, DollarSign, Repeat, Bell, BookOpen, Utensils, Clock
} from 'lucide-react';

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
    userEmail,
    addTask,
    toggleTask,
    toggleHabitDay,
    completeCallReminder
  } = useAppStore();

  const [homeTab, setHomeTab] = useState('workspace'); // workspace | connectors

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const userName = userEmail ? userEmail.split('@')[0] : 'there';

  const todayStr = getLocalDateStr();

  const data = useMemo(() => {
    const todayTasks = tasks.filter((t) => t.date === todayStr);
    const pendingToday = todayTasks.filter((t) => !t.completed);
    const completedToday = todayTasks.filter((t) => t.completed);
    const overdueTasks = tasks.filter((t) => !t.completed && t.date && t.date < todayStr);

    // Show all today tasks (pending first, then completed) or open/recent tasks if today is empty
    const focusList =
      todayTasks.length > 0
        ? [...pendingToday, ...completedToday]
        : [
            ...tasks.filter((t) => !t.completed),
            ...tasks.filter((t) => t.completed).slice(0, 10)
          ];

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
      topCategories,
      habitsCompletedToday,
      habitRate,
      todayCalories,
      hasJournalToday,
      upcomingReminders: callReminders.slice(0, 3)
    };
  }, [tasks, expenses, habits, habitHistory, meals, journalEntries, callReminders, todayStr]);

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Clean Responsive Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <Heading level={2} weight="bold">
            {greeting},{' '}
            <span className="font-editorial italic font-normal capitalize">{userName}</span>
          </Heading>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-zinc-500 dark:text-zinc-400">{formattedDate}</span>
            <Text type="supporting" color="secondary">·</Text>
            <Text type="supporting" weight="medium">{data.pendingToday.length} remaining</Text>
            {data.overdueTasks.length > 0 && (
              <Badge label={`${data.overdueTasks.length} overdue`} variant="warning" />
            )}
          </div>
        </div>

        <div className="self-start sm:self-auto">
          <SegmentedControl
            label="Dashboard view"
            value={homeTab}
            size="sm"
            onChange={(val) => setHomeTab(val)}
          >
            <SegmentedControlItem value="workspace" label="Today" />
            <SegmentedControlItem value="connectors" label="Google Hub" />
          </SegmentedControl>
        </div>
      </div>

      {/* Sleek Universal Capture Bar */}
      <OmniCaptureBar />

      {homeTab === 'connectors' ? (
        <GoogleConnectorsHub onOpenSettings={() => navigate('/settings')} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Primary Stream */}
          <div className="lg:col-span-8 space-y-4 sm:space-y-5 min-w-0">
            <Card elevation="low" padding={4}>
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <Heading level={4} weight="semibold">
                      {data.todayTasks.length > 0 ? "Today's Execution Queue" : 'Active Tasks'}
                    </Heading>
                    <Text type="supporting" color="secondary">
                      {data.focusList.length} {data.focusList.length === 1 ? 'item' : 'items'}
                    </Text>
                  </div>

                  <Button
                    label="All Tasks"
                    icon={<ArrowRight size={15} />}
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/tasks')}
                  />
                </div>

                <TaskInput
                  compact
                  onAddTask={addTask}
                  placeholder="Quick add for today..."
                />

                <div
                  className="divide-y divide-black/[0.06] dark:divide-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] rounded-xl max-h-[340px] sm:max-h-[420px] overflow-y-auto overscroll-contain"
                  data-testid="execution-queue-scroll"
                >
                  {data.focusList.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-start sm:items-center justify-between gap-2.5 px-3 py-2.5 sm:px-4 sm:py-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition"
                    >
                      <div className="min-w-0 flex-1">
                        <CheckboxInput
                          label={task.text}
                          value={!!task.completed}
                          onChange={() => {
                            haptics.tick();
                            toggleTask(task.id);
                          }}
                          size="sm"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 text-xs pt-0.5 sm:pt-0">
                        {task.priority === 'high' && !task.completed && (
                          <Badge label="High" variant="red" />
                        )}
                        {task.time && (
                          <span className="text-[#225BFF] font-mono font-medium">{task.time}</span>
                        )}
                        {task.date && task.date !== todayStr && (
                          <span className="opacity-60 font-mono">{task.date}</span>
                        )}
                      </div>
                    </div>
                  ))}

                  {data.focusList.length === 0 && (
                    <div className="py-8">
                      <EmptyState
                        title="No tasks yet"
                        description="Add one above or speak into the capture bar."
                        isCompact
                      />
                    </div>
                  )}
                </div>
              </div>
            </Card>

            <Card elevation="low" padding={4}>
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Repeat size={17} className="text-[#225BFF] shrink-0" />
                    <div className="min-w-0">
                      <Heading level={4} weight="semibold">Daily Habits</Heading>
                      <Text type="supporting" color="secondary">
                        {data.habitsCompletedToday} of {habits.length} done today
                      </Text>
                    </div>
                  </div>

                  <Button
                    label="Manage"
                    icon={<ArrowRight size={15} />}
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/habits')}
                  />
                </div>

                {habits.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {habits.map((habit) => {
                      const doneToday = !!habitHistory[habit.id]?.[todayStr];
                      return (
                        <button
                          key={habit.id}
                          type="button"
                          onClick={() => {
                            haptics.tick();
                            toggleHabitDay(habit.id, todayStr);
                          }}
                          className={`flex items-center justify-between gap-2.5 p-3 rounded-xl border text-left transition ${
                            doneToday
                              ? 'bg-emerald-500/10 border-emerald-500/30'
                              : 'border-black/[0.08] dark:border-white/[0.1] hover:border-[#225BFF]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className={`text-sm font-semibold truncate ${doneToday ? 'text-emerald-600 dark:text-emerald-300' : ''}`}>
                              {habit.name}
                            </p>
                            <Text type="supporting" color="secondary">{habit.frequency || 'Daily'}</Text>
                          </div>
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition ${
                              doneToday ? 'bg-emerald-500 text-white' : 'border border-zinc-400/50'
                            }`}
                          >
                            {doneToday && <Check size={14} strokeWidth={2.5} />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    title="No habits configured"
                    description="Build daily streaks from the Habits page."
                    actions={<Button label="Create Habit" variant="primary" size="sm" onClick={() => navigate('/habits')} />}
                    isCompact
                  />
                )}
              </div>
            </Card>
          </div>

          {/* Right Summary Rail */}
          <div className="lg:col-span-4 space-y-4 sm:space-y-5 min-w-0">
            <Card elevation="low" padding={4}>
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Heading level={4} weight="semibold">Daily Momentum</Heading>
                    <Text type="supporting" color="secondary">
                      {data.completedToday.length}/{data.todayTasks.length} tasks done
                    </Text>
                  </div>
                  <div className="text-xl font-bold font-mono text-[#225BFF]">{data.taskRate}%</div>
                </div>

                <ProgressBar
                  label="Today completion"
                  value={data.taskRate}
                  max={100}
                  variant="accent"
                  isLabelHidden
                />

                <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                  <Button label="Focus Timer" icon={<Clock size={15} />} variant="secondary" size="sm" width="100%" onClick={() => navigate('/alarms')} />
                  <Button
                    label={data.hasJournalToday ? 'Written Today' : 'Journal'}
                    icon={<BookOpen size={15} />}
                    variant="secondary"
                    size="sm"
                    width="100%"
                    onClick={() => navigate('/journal')}
                  />
                </div>
              </div>
            </Card>

            <Card elevation="low" padding={4}>
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <DollarSign size={17} className="text-emerald-500 shrink-0" />
                    <Heading level={4} weight="semibold">Monthly Spend</Heading>
                  </div>
                  <Button label="Ledger" icon={<ArrowRight size={15} />} variant="ghost" size="sm" onClick={() => navigate('/expenses')} />
                </div>

                <div>
                  <p className="text-2xl sm:text-3xl font-bold font-mono tracking-tight">
                    ₹{data.monthlySpend.toLocaleString()}
                  </p>
                  <Text type="supporting" color="secondary">
                    {data.monthExpensesCount} {data.monthExpensesCount === 1 ? 'transaction' : 'transactions'} this month
                  </Text>
                </div>

                {data.topCategories.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                    {data.topCategories.map(([cat, amt]) => {
                      const pct = data.monthlySpend > 0 ? Math.round((amt / data.monthlySpend) * 100) : 0;
                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-xs font-medium">
                            <span className="truncate">{cat}</span>
                            <span className="font-mono">₹{amt.toLocaleString()}</span>
                          </div>
                          <ProgressBar label={cat} value={pct} max={100} variant="accent" isLabelHidden />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>

            <Card elevation="low" padding={4}>
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Bell size={16} className="text-amber-500 shrink-0" />
                    <Heading level={4} weight="semibold">Reminders &amp; Meals</Heading>
                  </div>
                  <Button label="All" icon={<ArrowRight size={15} />} variant="ghost" size="sm" onClick={() => navigate('/reminders')} />
                </div>

                {data.upcomingReminders.length > 0 ? (
                  <div className="space-y-2">
                    {data.upcomingReminders.map((rem) => (
                      <div
                        key={rem.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-black/[0.06] dark:border-white/[0.08]"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{rem.name}</p>
                          <Text type="supporting" color="secondary">
                            {rem.date} {rem.time ? `· ${rem.time}` : ''}
                          </Text>
                        </div>
                        <Button label="Done" variant="secondary" size="sm" onClick={() => completeCallReminder(rem.id)} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <Text type="supporting" color="secondary">No pending reminders.</Text>
                )}

                <Button
                  label={`Today calories: ${data.todayCalories} kcal`}
                  icon={<Utensils size={15} />}
                  variant="secondary"
                  size="sm"
                  width="100%"
                  onClick={() => navigate('/meals')}
                />
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
