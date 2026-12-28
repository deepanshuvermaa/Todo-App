import React from 'react';
import { Check } from 'lucide-react';

const HabitCard = ({
  habit,
  onToggleToday,
  onEdit,
  onDelete,
  onClick
}) => {
  const getFrequencyText = (frequency) => {
    switch (frequency) {
      case 'daily':
        return 'Every day';
      case 'weekly':
        return `${habit.targetDays || 7} days/week`;
      case 'custom':
        return `${habit.targetDays} days/week`;
      default:
        return frequency || 'Daily';
    }
  };

  return (
    <div className="life-plain-row is-clickable group" onClick={onClick}>
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleToday();
          }}
          className={`life-check${habit.completedToday ? ' is-on' : ''}`}
          aria-pressed={habit.completedToday}
        >
          {habit.completedToday && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
        </button>

        <div className="min-w-0">
          <strong>{habit.name}</strong>
          <p className="life-quiet">
            {getFrequencyText(habit.frequency)}
            {habit.reminder ? ` · ${habit.reminder}` : ''}
            {` · ${habit.currentStreak}d streak`}
          </p>
        </div>
      </div>

      <div className="life-row-actions">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          className="life-text-btn"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="life-text-btn"
        >
          Delete
        </button>
      </div>
    </div>
  );
};

export default HabitCard;
