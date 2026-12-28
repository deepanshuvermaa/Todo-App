import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { haptics } from '@/utils/haptics';
import { getLocalDateStr, addLocalDaysStr } from '@/utils/dateUtils';
import { Check } from 'lucide-react';

const TaskCard = ({
  task,
  isSelected = false,
  onSelect,
  onToggle,
  onUpdate,
  onDelete
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(task.text);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setEditText(task.text);
    }
  }, [task.text, isEditing]);

  const handleEdit = () => {
    if (isEditing && editText.trim() && editText !== task.text) {
      onUpdate({ text: editText.trim() });
    }
    setIsEditing(false);
  };

  const handleToggleClick = (e) => {
    e.stopPropagation();
    haptics.tick();
    onToggle();
  };

  const todayStr = getLocalDateStr();
  const isOverdue = !task.completed && task.date && task.date < todayStr;

  const recurrenceLabel = () => {
    if (!task.recurrence) return null;
    const r = task.recurrence;
    if (typeof r === 'string') return r.charAt(0).toUpperCase() + r.slice(1);
    if (typeof r === 'object') return 'Custom';
    return null;
  };

  const handleRescheduleTomorrow = (e) => {
    e.stopPropagation();
    onUpdate({ date: addLocalDaysStr(1), isOverdue: false });
  };

  return (
    <div
      onClick={() => onSelect && onSelect(task)}
      className={`group relative px-1 py-2 transition-colors duration-150 cursor-pointer ${
        isSelected
          ? 'bg-black/[0.04] dark:bg-white/[0.06]'
          : task.completed
          ? 'opacity-65 hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
          : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
      }`}
    >
      {isSelected && (
        <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-current" />
      )}

      {showDeleteConfirm && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-20 flex items-center justify-between px-4 bg-white/95 dark:bg-[#121215]/95 backdrop-blur-xs"
        >
          <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
            Move "{task.text}" to trash?
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.08] rounded-lg transition"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                setShowDeleteConfirm(false);
                onDelete();
              }}
              className="px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      <div className="flex items-start gap-3.5">
        <button
          onClick={handleToggleClick}
          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
          style={{ width: '20px', height: '20px', minWidth: '20px', minHeight: '20px', maxWidth: '20px', maxHeight: '20px' }}
          className={`life-check mt-0.5${task.completed ? ' is-on' : ''}`}
        >
          {task.completed && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            >
              <Check size={12} strokeWidth={3} />
            </motion.div>
          )}
        </button>

        <div className="flex-1 min-w-0">
          {isEditing ? (
            <input
              type="text"
              value={editText}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setEditText(e.target.value)}
              onBlur={handleEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleEdit();
                if (e.key === 'Escape') {
                  setIsEditing(false);
                  setEditText(task.text);
                }
              }}
              className="life-field"
              autoFocus
              aria-label="Edit task"
            />
          ) : (
            <p
              onDoubleClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
              }}
              className={`life-task-title text-[15px] leading-snug transition-colors ${
                task.completed
                  ? 'line-through text-gray-400 dark:text-gray-500'
                  : 'text-gray-900 dark:text-gray-100 font-medium'
              }`}
            >
              {task.text}
            </p>
          )}

          {/* Readable Metadata Row */}
          {(isOverdue ||
            task.date !== todayStr ||
            task.time ||
            task.duration ||
            (task.priority && task.priority !== 'medium') ||
            recurrenceLabel() ||
            task.location ||
            task.category ||
            task.notes ||
            (task.tags && task.tags.length > 0)) && (
            <div className="life-row-meta">
              {isOverdue && <span>Overdue {task.date}</span>}
              {!isOverdue && task.date && task.date !== todayStr && <span>{task.date}</span>}
              {task.priority && task.priority !== 'medium' && <span>{task.priority}</span>}
              {task.time && <span>{task.time}</span>}
              {task.duration && <span>{task.duration}m</span>}
              {recurrenceLabel() && <span>{recurrenceLabel()}</span>}
              {task.location && <span>{task.location}</span>}
              {task.category && <span>{task.category}</span>}
              {task.tags && task.tags.map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </div>
          )}
        </div>

        {/* Hover Actions */}
        <div className="life-row-actions">
          {!task.completed && (
            <button
              type="button"
              onClick={handleRescheduleTomorrow}
              className="life-text-btn"
              title="Move to Tomorrow"
            >
              Tomorrow
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}
            className="life-text-btn"
            title="Rename task"
            aria-label="Edit task"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowDeleteConfirm(true);
            }}
            className="life-text-btn"
            title="Delete task"
            aria-label="Delete task"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskCard;
