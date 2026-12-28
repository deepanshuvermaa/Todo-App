import React, { useState } from 'react';

const ReminderCard = ({ reminder, onEdit, onDelete, onComplete, onSnooze }) => {
  const [showSnoozeOptions, setShowSnoozeOptions] = useState(false);

  const formatTime = (time) => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const formatDate = (dateStr) => {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const todayStr = today.toISOString().split('T')[0];
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    if (dateStr === todayStr) return 'Today';
    if (dateStr === tomorrowStr) return 'Tomorrow';
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const isOverdue = () => {
    if (reminder.completedDate) return false;
    return new Date(`${reminder.date} ${reminder.time || '00:00'}`) < new Date();
  };

  const overdue = isOverdue();
  const snoozeOptions = [
    { label: '15 min', value: 15 },
    { label: '30 min', value: 30 },
    { label: '1 hour', value: 60 },
    { label: '2 hours', value: 120 },
    { label: 'Tomorrow', value: 1440 }
  ];

  const meta = [
    formatDate(reminder.date),
    reminder.time ? formatTime(reminder.time) : null,
    reminder.priority,
    reminder.category,
    reminder.recurring && reminder.recurring !== 'none' ? reminder.recurring : null,
    overdue ? 'Overdue' : null,
    reminder.completedDate ? 'Done' : null
  ].filter(Boolean);

  return (
    <div className="life-plain-row" style={{ alignItems: 'flex-start', padding: '10px 0' }}>
      <div className="min-w-0 flex-1">
        <strong className={reminder.completedDate ? 'line-through' : ''}>{reminder.name}</strong>
        <p className="life-quiet">{meta.join(' · ')}</p>
        {reminder.company && <p className="life-quiet">{reminder.company}</p>}
        {reminder.phone && (
          <a className="life-quiet" href={`tel:${reminder.phone.replace(/\D/g, '')}`}>
            {reminder.phone}
          </a>
        )}
        {reminder.notes && <p className="life-quiet">{reminder.notes}</p>}
        {reminder.tags?.length > 0 && <p className="life-quiet">{reminder.tags.join(' · ')}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0 relative">
        {!reminder.completedDate && (
          <>
            <button type="button" className="life-text-btn" onClick={onComplete}>Done</button>
            {reminder.time && (
              <button type="button" className="life-text-btn" onClick={() => setShowSnoozeOptions((value) => !value)}>
                Snooze
              </button>
            )}
          </>
        )}
        <button type="button" className="life-text-btn" onClick={onEdit}>Edit</button>
        <button type="button" className="life-text-btn" onClick={onDelete}>Delete</button>
        {showSnoozeOptions && (
          <div className="absolute right-0 top-full z-20 mt-1 min-w-[120px] rounded-lg border border-black/10 bg-white p-1 dark:border-white/10 dark:bg-[#1A1A1D]">
            {snoozeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className="life-plain-row"
                onClick={() => {
                  onSnooze(option.value);
                  setShowSnoozeOptions(false);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReminderCard;
