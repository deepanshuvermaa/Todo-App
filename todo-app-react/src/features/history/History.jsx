import React, { useState, useEffect } from 'react';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Card } from '@astryxdesign/core/Card';
import { Selector } from '@astryxdesign/core/Selector';
import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { motion } from 'framer-motion';
import {
  BarChart3,
  CheckSquare,
  Check,
  DollarSign,
  FileText,
  Target,
  Utensils,
  Phone,
  Trophy,
  BookOpen,
  Download
} from 'lucide-react';
import useAppStore from '@/store/useAppStore';

const HISTORY_ICONS = {
  all: BarChart3,
  tasks: CheckSquare,
  completed: Check,
  expenses: DollarSign,
  notes: FileText,
  habits: Target,
  meals: Utensils,
  reminders: Phone,
  bucket: Trophy,
  journal: BookOpen
};

const History = () => {
  const {
    tasks,
    expenses,
    notes,
    habits,
    meals,
    callReminders,
    bucketList,
    journalEntries,
    lastSyncTime
  } = useAppStore();

  const [historyData, setHistoryData] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [selectedTimeframe, setSelectedTimeframe] = useState('all');

  const filters = [
    { value: 'all', label: 'All Activities' },
    { value: 'tasks', label: 'Tasks' },
    { value: 'expenses', label: 'Expenses' },
    { value: 'notes', label: 'Notes' },
    { value: 'habits', label: 'Habits' },
    { value: 'meals', label: 'Meals' },
    { value: 'reminders', label: 'Reminders' },
    { value: 'bucket', label: 'Bucket List' },
    { value: 'journal', label: 'Journal' }
  ];

  const timeframes = [
    { value: 'all', label: 'All Time' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' }
  ];

  useEffect(() => {
    generateHistoryData();
  }, [tasks, expenses, notes, habits, meals, callReminders, bucketList, journalEntries]);

  const generateHistoryData = () => {
    const history = [];
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    // Process tasks
    tasks.forEach(task => {
      if (task.createdAt) {
        history.push({
          id: `task-${task.id}`,
          type: 'tasks',
          action: 'created',
          title: `Created task: ${task.text}`,
          description: task.text,
          timestamp: task.createdAt,
          iconKey: 'tasks',
          data: task
        });
      }
      if (task.completed && task.completedAt) {
        history.push({
          id: `task-completed-${task.id}`,
          type: 'tasks',
          action: 'completed',
          title: `Completed task: ${task.text}`,
          description: task.text,
          timestamp: task.completedAt,
          iconKey: 'completed',
          data: task
        });
      }
    });

    // Process expenses
    expenses.forEach(expense => {
      if (expense.createdAt) {
        history.push({
          id: `expense-${expense.id}`,
          type: 'expenses',
          action: 'added',
          title: `Added expense: ₹${expense.amount}`,
          description: `${expense.description} (${expense.category})`,
          timestamp: expense.createdAt,
          iconKey: 'expenses',
          data: expense
        });
      }
    });

    // Process notes
    notes.forEach(note => {
      if (note.createdAt) {
        history.push({
          id: `note-${note.id}`,
          type: 'notes',
          action: 'created',
          title: `Created note: ${note.title}`,
          description: note.title,
          timestamp: note.createdAt,
          iconKey: 'notes',
          data: note
        });
      }
      if (note.updatedAt && note.updatedAt !== note.createdAt) {
        history.push({
          id: `note-updated-${note.id}`,
          type: 'notes',
          action: 'updated',
          title: `Updated note: ${note.title}`,
          description: note.title,
          timestamp: note.updatedAt,
          iconKey: 'notes',
          data: note
        });
      }
    });

    // Process habits
    habits.forEach(habit => {
      if (habit.createdAt) {
        history.push({
          id: `habit-${habit.id}`,
          type: 'habits',
          action: 'created',
          title: `Created habit: ${habit.name}`,
          description: `${habit.name} - ${habit.frequency}`,
          timestamp: habit.createdAt,
          iconKey: 'habits',
          data: habit
        });
      }
    });

    // Process meals
    meals.forEach(meal => {
      if (meal.createdAt) {
        history.push({
          id: `meal-${meal.id}`,
          type: 'meals',
          action: 'logged',
          title: `Logged ${meal.type}: ${meal.name}`,
          description: `${meal.name} - ${meal.calories} cal`,
          timestamp: meal.createdAt,
          iconKey: 'meals',
          data: meal
        });
      }
    });

    // Process reminders
    callReminders.forEach(reminder => {
      if (reminder.createdAt) {
        history.push({
          id: `reminder-${reminder.id}`,
          type: 'reminders',
          action: 'created',
          title: `Created reminder: ${reminder.name}`,
          description: `Call ${reminder.name} - ${reminder.phone}`,
          timestamp: reminder.createdAt,
          iconKey: 'reminders',
          data: reminder
        });
      }
      if (reminder.completed && reminder.completedAt) {
        history.push({
          id: `reminder-completed-${reminder.id}`,
          type: 'reminders',
          action: 'completed',
          title: `Completed call: ${reminder.name}`,
          description: `Called ${reminder.name}`,
          timestamp: reminder.completedAt,
          iconKey: 'completed',
          data: reminder
        });
      }
    });

    // Process bucket list
    bucketList.forEach(item => {
      if (item.createdAt) {
        history.push({
          id: `bucket-${item.id}`,
          type: 'bucket',
          action: 'added',
          title: `Added goal: ${item.title}`,
          description: item.title,
          timestamp: item.createdAt,
          iconKey: 'bucket',
          data: item
        });
      }
      if (item.status === 'completed' && item.completedAt) {
        history.push({
          id: `bucket-completed-${item.id}`,
          type: 'bucket',
          action: 'completed',
          title: `Achieved goal: ${item.title}`,
          description: item.title,
          timestamp: item.completedAt,
          iconKey: 'bucket',
          data: item
        });
      }
    });

    // Process journal entries
    journalEntries.forEach(entry => {
      if (entry.updatedAt) {
        history.push({
          id: `journal-${entry.id}`,
          type: 'journal',
          action: 'wrote',
          title: `Journal entry for ${entry.date}`,
          description: entry.content?.substring(0, 100) + '...',
          timestamp: entry.updatedAt,
          iconKey: 'journal',
          data: entry
        });
      }
    });

    // Sort by timestamp (newest first)
    history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    setHistoryData(history);
  };

  const filterHistoryData = () => {
    let filtered = [...historyData];

    // Filter by type
    if (selectedFilter !== 'all') {
      filtered = filtered.filter(item => item.type === selectedFilter);
    }

    // Filter by timeframe
    if (selectedTimeframe !== 'all') {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const thisWeek = new Date(today.getTime() - (7 * 24 * 60 * 60 * 1000));
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      filtered = filtered.filter(item => {
        const itemDate = new Date(item.timestamp);
        switch (selectedTimeframe) {
          case 'today':
            return itemDate >= today;
          case 'week':
            return itemDate >= thisWeek;
          case 'month':
            return itemDate >= thisMonth;
          default:
            return true;
        }
      });
    }

    return filtered;
  };

  const getActivityStats = () => {
    const stats = {
      total: historyData.length,
      today: 0,
      week: 0,
      month: 0
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(today.getTime() - (7 * 24 * 60 * 60 * 1000));
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    historyData.forEach(item => {
      const itemDate = new Date(item.timestamp);
      if (itemDate >= today) stats.today++;
      if (itemDate >= thisWeek) stats.week++;
      if (itemDate >= thisMonth) stats.month++;
    });

    return stats;
  };

  const exportHistory = () => {
    const dataStr = JSON.stringify(historyData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'activity-history.json';
    link.click();
  };

  const filteredData = filterHistoryData();
  const stats = getActivityStats();

  return (
    <div className="history space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-6 h-6 text-[#225BFF]" />
          <Heading level={1} weight="bold">Activity History</Heading>
        </div>
        <Text type="supporting" color="secondary">
          Track your productivity and see all your activities in one place.
        </Text>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-4 grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card elevation="low" padding={4}>
            <div className="text-2xl font-bold font-mono text-[#225BFF]">{stats.total}</div>
            <Text type="supporting" color="secondary">Total Activities</Text>
          </Card>
          <Card elevation="low" padding={4}>
            <div className="text-2xl font-bold font-mono text-emerald-500">{stats.today}</div>
            <Text type="supporting" color="secondary">Today</Text>
          </Card>
          <Card elevation="low" padding={4}>
            <div className="text-2xl font-bold font-mono text-purple-500">{stats.week}</div>
            <Text type="supporting" color="secondary">This Week</Text>
          </Card>
          <Card elevation="low" padding={4}>
            <div className="text-2xl font-bold font-mono text-amber-500">{stats.month}</div>
            <Text type="supporting" color="secondary">This Month</Text>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card elevation="low" padding={5}>
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1 w-full">
                <Selector
                  label="Filter by Type"
                  value={selectedFilter}
                  onChange={(val) => setSelectedFilter(val || 'all')}
                  options={filters}
                />
              </div>
              <div className="flex-1 w-full">
                <Selector
                  label="Timeframe"
                  value={selectedTimeframe}
                  onChange={(val) => setSelectedTimeframe(val || 'all')}
                  options={timeframes}
                />
              </div>
              <Button
                label="Export JSON"
                icon={<Download size={16} />}
                variant="primary"
                onClick={exportHistory}
              />
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card elevation="low" padding={0}>
            <div className="p-5 border-b border-black/[0.06] dark:border-white/[0.08]">
              <Heading level={4} weight="semibold">Activity Timeline</Heading>
              <Text type="supporting" color="secondary">
                Showing {filteredData.length} activities
                {lastSyncTime ? ` · Last sync: ${new Date(lastSyncTime).toLocaleString()}` : ''}
              </Text>
            </div>

            <div className="p-5">
              {filteredData.length === 0 ? (
                <EmptyState
                  title="No activities found"
                  description={
                    selectedFilter !== 'all' || selectedTimeframe !== 'all'
                      ? 'Try adjusting your filters to see more activities.'
                      : 'Start using the app to see your activity history here.'
                  }
                  icon={<BarChart3 size={16} />}
                  isCompact
                />
              ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {filteredData.map((item, index) => {
                    const ItemIcon = HISTORY_ICONS[item.iconKey || item.type] || BarChart3;
                    return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="flex items-start gap-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    >
                      <div className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-indigo-500">
                        <ItemIcon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          {item.title}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                          {item.description}
                        </p>
                        <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                          <span className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded">
                            {item.type}
                          </span>
                          <span>•</span>
                          <span>{new Date(item.timestamp).toLocaleString()}</span>
                        </div>
                      </div>
                    </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default History;