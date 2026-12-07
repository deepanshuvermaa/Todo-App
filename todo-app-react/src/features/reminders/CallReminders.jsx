import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import ReminderForm from './ReminderForm';
import ReminderCard from './ReminderCard';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';
import { getLocalDateStr, addLocalDaysStr } from '@/utils/dateUtils';
import { loadConnectorCache } from '@/services/googleConnectorsService';
import { Phone, Plus, Users } from 'lucide-react';

const CallReminders = () => {
  const { callReminders, completedCallReminders, addCallReminder, updateCallReminder, deleteCallReminder, completeCallReminder } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [filter, setFilter] = useState('pending'); // pending, completed, all
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmState, setConfirmState] = useState(null);

  // Filter and sort reminders
  const filteredReminders = useMemo(() => {
    let reminders = [];

    if (filter === 'pending' || filter === 'all') {
      reminders = [...reminders, ...callReminders];
    }
    
    if (filter === 'completed' || filter === 'all') {
      reminders = [...reminders, ...completedCallReminders];
    }

    // Apply search filter
    if (searchTerm) {
      reminders = reminders.filter(reminder => 
        reminder.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        reminder.phone?.includes(searchTerm) ||
        reminder.notes?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Sort by priority and date
    return reminders.sort((a, b) => {
      // Pending reminders come first
      if (!a.completedDate && b.completedDate) return -1;
      if (a.completedDate && !b.completedDate) return 1;
      
      // Then sort by priority
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      const priorityDiff = (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
      if (priorityDiff !== 0) return priorityDiff;
      
      // Finally sort by date/time
      const dateA = new Date(`${a.date} ${a.time || '00:00'}`);
      const dateB = new Date(`${b.date} ${b.time || '00:00'}`);
      return dateA - dateB;
    });
  }, [callReminders, completedCallReminders, filter, searchTerm]);

  // Get upcoming reminders for today and tomorrow
  const upcomingReminders = useMemo(() => {
    const todayStr = getLocalDateStr();
    const tomorrowStr = addLocalDaysStr(1);

    return callReminders.filter(reminder => {
      return reminder.date === todayStr || reminder.date === tomorrowStr;
    });
  }, [callReminders]);

  // Get overdue reminders
  const overdueReminders = useMemo(() => {
    const today = new Date();
    const todayStr = getLocalDateStr(today);
    const now = today.getHours() * 60 + today.getMinutes();

    return callReminders.filter(reminder => {
      if (reminder.date < todayStr) return true;
      
      if (reminder.date === todayStr && reminder.time) {
        const [hours, minutes] = reminder.time.split(':').map(Number);
        const reminderMinutes = hours * 60 + minutes;
        return reminderMinutes < now;
      }
      
      return false;
    });
  }, [callReminders]);

  const handleSaveReminder = async (reminderData) => {
    if (editingReminder) {
      await updateCallReminder(editingReminder.id, reminderData);
      setEditingReminder(null);
    } else {
      await addCallReminder(reminderData);
    }
    setShowForm(false);
  };

  const handleDeleteReminder = (id) => {
    setConfirmState({
      message: 'Delete this reminder?',
      detail: 'This call reminder will be permanently deleted.',
      confirmLabel: 'Delete Reminder',
      danger: true,
      onConfirm: () => deleteCallReminder(id),
    });
  };

  const handleCompleteReminder = async (reminder) => {
    await completeCallReminder(reminder.id);
  };

  const handleSnoozeReminder = async (id, minutes = 30) => {
    const reminder = callReminders.find(r => r.id === id);
    if (!reminder) return;

    const snoozeDate = new Date();
    snoozeDate.setMinutes(snoozeDate.getMinutes() + minutes);

    await updateCallReminder(id, {
      date: getLocalDateStr(snoozeDate),
      time: snoozeDate.toTimeString().slice(0, 5),
      snoozedUntil: snoozeDate.toISOString()
    });
  };

  const todayStr = getLocalDateStr();
  const googleContacts = useMemo(() => loadConnectorCache().contacts || [], []);

  const stats = {
    total: callReminders.length,
    overdue: overdueReminders.length,
    today: upcomingReminders.filter(r => r.date === todayStr).length,
    completed: completedCallReminders.length
  };

  return (
    <div className="call-reminders max-w-[1440px] mx-auto space-y-6">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Reminders
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-zinc-300">
            {stats.total} active · {stats.overdue} overdue · {stats.today} due today
          </p>
        </div>

        <button
          onClick={() => {
            setEditingReminder(null);
            setShowForm(true);
          }}
          className="btn-primary inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Reminder</span>
        </button>
      </div>

      {/* Filter & Search Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex bg-white dark:bg-[#121216] border border-zinc-200/80 dark:border-white/[0.08] rounded-xl p-1 shadow-xs self-start">
          <button
            onClick={() => setFilter('pending')}
            className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold transition ${filter === 'pending' ? 'bg-[#141413] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]' : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'}`}
          >
            Pending ({callReminders.length})
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold transition ${filter === 'completed' ? 'bg-[#141413] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]' : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'}`}
          >
            Completed ({completedCallReminders.length})
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-semibold transition ${filter === 'all' ? 'bg-[#141413] text-white dark:bg-[#FAFAFA] dark:text-[#09090B]' : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06]'}`}
          >
            All
          </button>
        </div>

        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search by name, phone, or notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      <div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="life-panel p-4">
            <p className="text-xs font-medium text-gray-600 dark:text-zinc-300">Total Pending</p>
            <p className="text-2xl font-bold font-mono text-gray-900 dark:text-white mt-1">{stats.total}</p>
          </div>

          <div
            className={`p-4 rounded-2xl border ${
              stats.overdue > 0
                ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30'
                : 'life-panel'
            }`}
          >
            <p className="text-xs font-medium text-gray-600 dark:text-zinc-300">Overdue</p>
            <p className={`text-2xl font-bold font-mono mt-1 ${stats.overdue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-gray-900 dark:text-white'}`}>
              {stats.overdue}
            </p>
          </div>

          <div className="life-panel p-4">
            <p className="text-xs font-medium text-gray-600 dark:text-zinc-300">Due Today</p>
            <p className="text-2xl font-bold font-mono text-indigo-600 dark:text-indigo-400 mt-1">{stats.today}</p>
          </div>

          <div className="life-panel p-4">
            <p className="text-xs font-medium text-gray-600 dark:text-zinc-300">Completed</p>
            <p className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">{stats.completed}</p>
          </div>
        </div>

        {/* Synced Google Contacts Quick-Call Strip */}
        {googleContacts.length > 0 && (
          <div className="life-panel p-3.5 mb-5 flex items-center gap-2 overflow-x-auto">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-zinc-200 shrink-0 mr-1">
              <Users size={14} className="text-indigo-500" />
              Google Contacts:
            </span>
            {googleContacts.slice(0, 8).map((c, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setEditingReminder({ name: `Call ${c.name}`, phone: c.phone, date: todayStr, time: '10:00', priority: 'medium' });
                  setShowForm(true);
                }}
                className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-white/[0.08] text-xs font-medium text-gray-800 dark:text-zinc-100 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 shrink-0 transition"
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        {/* Overdue Alert */}
        {overdueReminders.length > 0 && filter !== 'completed' && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-700 rounded-lg"
          >
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="font-medium text-red-800 dark:text-red-200">
                You have {overdueReminders.length} overdue reminder{overdueReminders.length !== 1 ? 's' : ''}
              </span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Add/Edit Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-6"
          >
            <ReminderForm
              reminder={editingReminder}
              onSave={handleSaveReminder}
              onCancel={() => {
                setShowForm(false);
                setEditingReminder(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reminders List */}
      <div className="space-y-4">
        <AnimatePresence>
          {filteredReminders.length > 0 ? (
            filteredReminders.map((reminder, index) => (
              <motion.div
                key={reminder.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: index * 0.05 }}
              >
                <ReminderCard
                  reminder={reminder}
                  onEdit={() => {
                    setEditingReminder(reminder);
                    setShowForm(true);
                  }}
                  onDelete={() => handleDeleteReminder(reminder.id)}
                  onComplete={() => handleCompleteReminder(reminder)}
                  onSnooze={(minutes) => handleSnoozeReminder(reminder.id, minutes)}
                />
              </motion.div>
            ))
          ) : (
            <div className="life-panel text-center py-14 px-6">
              <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Phone className="w-6 h-6" />
              </div>
              <p className="text-base font-semibold text-gray-900 dark:text-white">
                {searchTerm ? 'No reminders found matching your search' : 'No call reminders yet'}
              </p>
              <p className="text-sm text-gray-600 dark:text-zinc-300 mt-1">
                Dictate on Home ("Call Rahul at 5pm") or create one manually below.
              </p>
              {!searchTerm && (
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-4 btn-primary inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create your first reminder</span>
                </button>
              )}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default CallReminders;