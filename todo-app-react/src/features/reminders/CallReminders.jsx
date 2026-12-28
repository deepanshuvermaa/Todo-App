import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import Screen, { ScreenAction, ScreenChips, ScreenSearch } from '@/components/Screen';
import ReminderForm from './ReminderForm';
import ReminderCard from './ReminderCard';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';
import { getLocalDateStr, addLocalDaysStr } from '@/utils/dateUtils';
import { loadConnectorCache } from '@/services/googleConnectorsService';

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
    <Screen
      title="Reminders"
      meta={`${stats.total} active · ${stats.overdue} overdue · ${stats.today} due today`}
      actions={
        <ScreenAction
          label="Add reminder"
          primary
          onClick={() => {
            setEditingReminder(null);
            setShowForm(true);
          }}
        />
      }
    >
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      <div className="life-toolbar">
        <ScreenChips
          items={[
            { id: 'pending', label: 'Pending', count: callReminders.length },
            { id: 'completed', label: 'Completed', count: completedCallReminders.length },
            { id: 'all', label: 'All' }
          ]}
          value={filter}
          onChange={setFilter}
          label="Reminder status"
        />
        <ScreenSearch
          label="Search reminders"
          placeholder="Search reminders"
          value={searchTerm}
          onChange={setSearchTerm}
        />
      </div>

      {/* Synced Google Contacts Quick-Call Strip */}
      {googleContacts.length > 0 && (
        <div className="life-chips">
          {googleContacts.slice(0, 8).map((c, idx) => (
            <button
              key={idx}
              type="button"
              className="life-chip"
              onClick={() => {
                setEditingReminder({ name: `Call ${c.name}`, phone: c.phone, date: todayStr, time: '10:00', priority: 'medium' });
                setShowForm(true);
              }}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {overdueReminders.length > 0 && filter !== 'completed' && (
        <p className="life-quiet">{overdueReminders.length} overdue</p>
      )}

      {/* Add/Edit Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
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
                transition={{ delay: index * 0.04 }}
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
            <div>
              <p className="life-quiet">
                {searchTerm ? 'No reminders match this search.' : 'No reminders yet. Add a person and a time, and LIFE will remind you to call.'}
              </p>
              {!searchTerm && (
                <button type="button" className="life-text-btn" onClick={() => setShowForm(true)}>
                  Add a reminder
                </button>
              )}
            </div>
          )}
        </AnimatePresence>
      </div>
    </Screen>
  );
};

export default CallReminders;