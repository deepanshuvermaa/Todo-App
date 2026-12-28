import React, { useState, useEffect } from 'react';
import Screen, { ScreenChips } from '@/components/Screen';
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
  BookOpen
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
    <Screen title="History" meta={`${stats.total} activities · ${stats.today} today · ${stats.week} this week`}>
      <div className="life-toolbar">
        <select
          className="life-select"
          aria-label="Filter by type"
          value={selectedFilter}
          onChange={(e) => setSelectedFilter(e.target.value)}
        >
          {filters.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
        <ScreenChips
          items={timeframes.map((item) => ({ id: item.value, label: item.label }))}
          value={selectedTimeframe}
          onChange={setSelectedTimeframe}
          label="Timeframe"
        />
        <button type="button" className="life-text-btn" onClick={exportHistory}>
          Export JSON
        </button>
      </div>

      <p className="life-quiet">
        Showing {filteredData.length} activities
        {lastSyncTime ? ` · Last sync: ${new Date(lastSyncTime).toLocaleString()}` : ''}
      </p>

      {filteredData.length === 0 ? (
        <p className="life-quiet">
          {selectedFilter !== 'all' || selectedTimeframe !== 'all'
            ? 'No activities match these filters.'
            : 'No activity yet. Completing a task, logging spend, or writing a note will show up here.'}
        </p>
      ) : (
        <div>
          {filteredData.map((item, index) => {
            const ItemIcon = HISTORY_ICONS[item.iconKey || item.type] || BarChart3;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index, 8) * 0.03 }}
                className="life-plain-row"
                style={{ alignItems: 'flex-start', padding: '10px 0' }}
              >
                <ItemIcon className="w-4 h-4 opacity-60 shrink-0" />
                <div className="flex-1 min-w-0">
                  <strong>{item.title}</strong>
                  <p className="life-quiet">{item.description}</p>
                  <p className="life-quiet">
                    {item.type} · {new Date(item.timestamp).toLocaleString()}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </Screen>
  );
};

export default History;