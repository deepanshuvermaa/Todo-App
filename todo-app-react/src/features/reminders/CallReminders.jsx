import React, { useState, useMemo } from 'react';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Banner } from '@astryxdesign/core/Banner';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import useAppStore from '@/store/useAppStore';
import ReminderForm from './ReminderForm';
import ReminderCard from './ReminderCard';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';
import { getLocalDateStr, addLocalDaysStr } from '@/utils/dateUtils';
import { loadConnectorCache } from '@/services/googleConnectorsService';
import { Phone, Plus, Users, Search } from 'lucide-react';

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
    <div className="call-reminders space-y-6">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <Heading level={1} weight="bold">Reminders</Heading>
          <Text type="supporting" color="secondary">
            {stats.total} active · {stats.overdue} overdue · {stats.today} due today
          </Text>
        </div>

        <Button
          label="Add Reminder"
          icon={<Plus size={16} />}
          variant="primary"
          size="md"
          onClick={() => {
            setEditingReminder(null);
            setShowForm(true);
          }}
        />
      </div>

      {/* Filter & Search Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SegmentedControl
          label="Reminder status"
          value={filter}
          size="sm"
          onChange={(val) => setFilter(val)}
        >
          <SegmentedControlItem value="pending" label={`Pending (${callReminders.length})`} />
          <SegmentedControlItem value="completed" label={`Completed (${completedCallReminders.length})`} />
          <SegmentedControlItem value="all" label="All" />
        </SegmentedControl>

        <div className="w-full sm:w-72">
          <TextInput
            label="Search reminders"
            isLabelHidden
            placeholder="Search by name, phone, or notes..."
            value={searchTerm}
            onChange={(val) => setSearchTerm(val)}
            startIcon={Search}
            size="sm"
            hasClear
          />
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card elevation="low" padding={4}>
          <Text type="supporting" color="secondary">Total Pending</Text>
          <p className="text-2xl font-bold font-mono mt-1">{stats.total}</p>
        </Card>

        <Card elevation="low" padding={4}>
          <Text type="supporting" color="secondary">Overdue</Text>
          <p className={`text-2xl font-bold font-mono mt-1 ${stats.overdue > 0 ? 'text-rose-500' : ''}`}>
            {stats.overdue}
          </p>
        </Card>

        <Card elevation="low" padding={4}>
          <Text type="supporting" color="secondary">Due Today</Text>
          <p className="text-2xl font-bold font-mono text-[#225BFF] mt-1">{stats.today}</p>
        </Card>

        <Card elevation="low" padding={4}>
          <Text type="supporting" color="secondary">Completed</Text>
          <p className="text-2xl font-bold font-mono text-emerald-500 mt-1">{stats.completed}</p>
        </Card>
      </div>

      {/* Synced Google Contacts Quick-Call Strip */}
      {googleContacts.length > 0 && (
        <Card elevation="low" padding={3}>
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 mr-1">
              <Users size={14} className="text-[#225BFF]" />
              Google Contacts:
            </span>
            {googleContacts.slice(0, 8).map((c, idx) => (
              <Button
                key={idx}
                label={c.name}
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditingReminder({ name: `Call ${c.name}`, phone: c.phone, date: todayStr, time: '10:00', priority: 'medium' });
                  setShowForm(true);
                }}
              />
            ))}
          </div>
        </Card>
      )}

      {overdueReminders.length > 0 && filter !== 'completed' && (
        <Banner
          status="error"
          container="card"
          title={`You have ${overdueReminders.length} overdue reminder${overdueReminders.length !== 1 ? 's' : ''}`}
        />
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
            <Card elevation="low" padding={6}>
              <EmptyState
                title={searchTerm ? 'No reminders found matching your search' : 'No call reminders yet'}
                description='Dictate on Home ("Call Rahul at 5pm") or create a reminder below.'
                icon={<Phone size={24} />}
                actions={
                  !searchTerm ? (
                    <Button
                      label="Create your first reminder"
                      icon={<Plus size={16} />}
                      variant="primary"
                      size="sm"
                      onClick={() => setShowForm(true)}
                    />
                  ) : null
                }
              />
            </Card>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default CallReminders;