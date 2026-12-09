import React, { useState, useEffect, useMemo } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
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
  Check, ChevronLeft, ChevronRight, ArrowRight,
  DollarSign, Repeat, Bell, BookOpen, Utensils, Clock, Sun, FileText, Calendar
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
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="space-y-1">
          <Heading level={1} weight="bold">
            {greeting},{' '}
            <span className="font-editorial italic font-normal capitalize">{userName}</span>
          </Heading>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{formattedDate}</span>
            <Text type="supporting" color="secondary">·</Text>
            <Text type="supporting" weight="medium">{data.pendingToday.length} tasks remaining</Text>
            {data.overdueTasks.length > 0 && (
              <Badge label={`${data.overdueTasks.length} overdue`} variant="warning" />
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentQuote && (
            <Card elevation="none" padding={3}>
              <div className="flex items-center gap-3 max-w-md">
                <div className="min-w-0 flex-1">
                  <p className="text-xs italic truncate">“{currentQuote.text}”</p>
                  <Text type="supporting" color="secondary">— {currentQuote.author}</Text>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <IconButton
                    label="Previous quote"
                    icon={<ChevronLeft size={16} />}
                    variant="ghost"
                    size="sm"
                    onClick={() => setQuoteIndex((prev) => (prev - 1 + quotesToUse.length) % quotesToUse.length)}
                  />
                  <IconButton
                    label="Next quote"
                    icon={<ChevronRight size={16} />}
                    variant="ghost"
                    size="sm"
                    onClick={() => setQuoteIndex((prev) => (prev + 1) % quotesToUse.length)}
                  />
                </div>
              </div>
            </Card>
          )}

          <Button
            label="Weekly Ritual"
            icon={<Sun size={16} />}
            variant="secondary"
            size="md"
            onClick={() => navigate('/sunday-ritual')}
          />
        </div>
      </div>

      {/* Universal Smart Voice & Text Omni-Capture Hub */}
      <OmniCaptureBar />

      {/* Workspace / Google Connectors Tabs */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <SegmentedControl
          label="Dashboard mode"
          value={homeTab}
          size="sm"
          onChange={(val) => setHomeTab(val)}
        >
          <SegmentedControlItem value="workspace" label="Workspace & Jump Back In" />
          <SegmentedControlItem value="connectors" label="Google Ecosystem Hub" />
        </SegmentedControl>

        <Button
          label="Open Calendar & Timeline"
          icon={<Calendar size={16} />}
          variant="secondary"
          size="sm"
          onClick={() => navigate('/tasks')}
        />
      </div>

      {homeTab === 'connectors' ? (
        <GoogleConnectorsHub onOpenSettings={() => navigate('/settings')} />
      ) : (
        <>
          {/* Jump back in Strip */}
          <div className="space-y-2.5">
            <Heading level={5} color="secondary">
              Jump back in
            </Heading>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(notes || []).slice(0, 2).map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => navigate('/notes')}
                  className="text-left"
                >
                  <Card elevation="low" padding={4}>
                    <div className="flex flex-col justify-between min-h-[72px]">
                      <FileText size={16} className="text-[#225BFF]" />
                      <div className="mt-2">
                        <div className="text-xs font-semibold truncate">{note.title || 'Untitled Document'}</div>
                        <Text type="supporting" color="secondary">{note.folder || 'Notes Vault'}</Text>
                      </div>
                    </div>
                  </Card>
                </button>
              ))}
              <button type="button" onClick={() => navigate('/expenses')} className="text-left">
                <Card elevation="low" padding={4}>
                  <div className="flex flex-col justify-between min-h-[72px]">
                    <DollarSign size={16} className="text-emerald-500" />
                    <div className="mt-2">
                      <div className="text-xs font-semibold">Receipt OCR &amp; Spend</div>
                      <Text type="supporting" color="secondary">Rs. {data.monthlySpend.toLocaleString()} this month</Text>
                    </div>
                  </div>
                </Card>
              </button>
              <button type="button" onClick={() => navigate('/sunday-ritual')} className="text-left">
                <Card elevation="low" padding={4}>
                  <div className="flex flex-col justify-between min-h-[72px]">
                    <Sun size={16} className="text-amber-500" />
                    <div className="mt-2">
                      <div className="text-xs font-semibold">Sunday Ritual</div>
                      <Text type="supporting" color="secondary">Weekly review &amp; spine</Text>
                    </div>
                  </div>
                </Card>
              </button>
            </div>
          </div>

      {/* Main 12-Col Bento Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <Card elevation="low" padding={5}>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <Heading level={4} weight="semibold">
                    {data.todayTasks.length > 0 ? "Today's Execution Queue" : 'Active Tasks'}
                  </Heading>
                  <Text type="supporting" color="secondary">
                    Capture quickly or check off what is done right from home
                  </Text>
                </div>

                <Button
                  label="Open Full Workspace"
                  icon={<ArrowRight size={16} />}
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/tasks')}
                />
              </div>

              <TaskInput
                compact
                onAddTask={addTask}
                placeholder="Quick add for today... (try 'Review budget at 4pm !high #finance')"
              />

              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] rounded-xl overflow-hidden">
                {data.focusList.slice(0, 7).map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition"
                  >
                    <CheckboxInput
                      label={task.text}
                      value={!!task.completed}
                      onChange={() => {
                        haptics.tick();
                        toggleTask(task.id);
                      }}
                      size="sm"
                    />

                    <div className="flex items-center gap-2 shrink-0 text-xs">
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
                      title="No open tasks right now"
                      description="Add a quick task above to get rolling."
                      isCompact
                    />
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card elevation="low" padding={5}>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Repeat size={18} className="text-[#225BFF]" />
                  <div>
                    <Heading level={4} weight="semibold">Daily Habits</Heading>
                    <Text type="supporting" color="secondary">
                      {data.habitsCompletedToday} of {habits.length} completed today
                    </Text>
                  </div>
                </div>

                <Button
                  label="Manage Habits"
                  icon={<ArrowRight size={16} />}
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/habits')}
                />
              </div>

              {habits.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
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
                        className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-left transition ${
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
                  title="No daily habits configured yet"
                  description="Track consistency streaks directly from home."
                  actions={<Button label="Create Habit" variant="primary" size="sm" onClick={() => navigate('/habits')} />}
                  isCompact
                />
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <Card elevation="low" padding={5}>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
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

              <div className="grid grid-cols-2 gap-3 pt-1">
                <Button label="Focus Timer" icon={<Clock size={16} />} variant="secondary" size="sm" onClick={() => navigate('/alarms')} />
                <Button
                  label={data.hasJournalToday ? 'Written Today' : 'Journal'}
                  icon={<BookOpen size={16} />}
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/journal')}
                />
              </div>
            </div>
          </Card>

          <Card elevation="low" padding={5}>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign size={18} className="text-emerald-500" />
                  <Heading level={4} weight="semibold">Monthly Spend</Heading>
                </div>
                <Button label="Ledger" icon={<ArrowRight size={16} />} variant="ghost" size="sm" onClick={() => navigate('/expenses')} />
              </div>

              <div>
                <p className="text-3xl font-bold font-mono tracking-tight">
                  ₹{data.monthlySpend.toLocaleString()}
                </p>
                <Text type="supporting" color="secondary">
                  {data.monthExpensesCount} {data.monthExpensesCount === 1 ? 'transaction' : 'transactions'} this month
                </Text>
              </div>

              {data.topCategories.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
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

          <Card elevation="low" padding={5}>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Bell size={17} className="text-amber-500 shrink-0" />
                  <Heading level={4} weight="semibold">Reminders &amp; Nutrition</Heading>
                </div>
                <Button label="All" icon={<ArrowRight size={16} />} variant="ghost" size="sm" onClick={() => navigate('/reminders')} />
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
                <Text type="supporting" color="secondary">No pending call reminders.</Text>
              )}

              <div className="pt-1">
                <Button
                  label={`Today calories: ${data.todayCalories} kcal`}
                  icon={<Utensils size={16} />}
                  variant="secondary"
                  width="full"
                  onClick={() => navigate('/meals')}
                />
              </div>
            </div>
          </Card>
        </div>
      </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
