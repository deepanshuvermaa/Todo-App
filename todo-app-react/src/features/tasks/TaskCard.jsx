import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { haptics } from '@/utils/haptics';
import {
  Clock, MapPin, Timer, Folder, RotateCcw,
  Pencil, Trash2, Check, AlertCircle
} from 'lucide-react';

const TaskCard = ({ task, onToggle, onUpdate, onDelete }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(task.text);
  const [showActions, setShowActions] = useState(false);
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
    setIsEditing(!isEditing);
  };

  const handleToggleClick = (e) => {
    e.stopPropagation();
    haptics.tick();
    onToggle();
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    setShowDeleteConfirm(false);
    onDelete();
  };

  const isOverdue = task.isOverdue && !task.completed;

  const recurrenceLabel = () => {
    if (!task.recurrence) return null;
    const r = task.recurrence;
    if (r === 'daily') return 'Daily';
    if (r === 'weekly') return 'Weekly';
    if (r === 'monthly') return 'Monthly';
    if (r === 'weekdays') return 'Weekdays';
    if (r === 'weekends') return 'Weekends';
    if (r && typeof r === 'object') return 'Custom';
    return null;
  };

  return (
    <div
      className={`group relative rounded-xl border transition-all duration-200 ${
        task.completed
          ? 'bg-gray-50/50 dark:bg-gray-900/20 border-gray-200/40 dark:border-gray-800/40 opacity-60'
          : isOverdue
          ? 'bg-red-50/20 dark:bg-red-950/10 border-red-200/60 dark:border-red-900/40 shadow-sm'
          : 'bg-white dark:bg-[#0E1017] border-gray-200/70 dark:border-gray-800/80 shadow-sm hover:border-gray-300 dark:hover:border-gray-700/80 hover:shadow-md'
      } p-3.5 sm:p-4`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Inline delete confirmation */}
      {showDeleteConfirm && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/95 dark:bg-[#0E1017]/95 rounded-xl backdrop-blur-sm px-4">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
              Delete task?
            </span>
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="px-2.5 py-1 text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition"
            >
              Cancel
            </button>
            <button
              onClick={confirmDelete}
              className="px-2.5 py-1 text-xs font-medium bg-red-600 hover:bg-red-500 text-white rounded-md transition"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      <div className="flex items-start gap-3.5">
        {/* Things 3 Tactile Circular Checkbox */}
        <button
          onClick={handleToggleClick}
          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
          style={{ width: '20px', height: '20px', minWidth: '20px', minHeight: '20px', maxWidth: '20px', maxHeight: '20px' }}
          className={`mt-1 w-5 h-5 min-w-[20px] min-h-[20px] max-w-[20px] max-h-[20px] aspect-square rounded-full border flex items-center justify-center shrink-0 self-start transition-all duration-200 ${
            task.completed
              ? 'bg-emerald-500 border-emerald-500 text-white scale-95 shadow-sm'
              : isOverdue
              ? 'border-red-400 dark:border-red-500 hover:border-red-600 hover:scale-105'
              : 'border-gray-300 dark:border-gray-600 hover:border-indigo-500 hover:scale-105 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/30'
          }`}
        >
          {task.completed && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            >
              <Check size={11} strokeWidth={3} />
            </motion.div>
          )}
        </button>

        {/* Task Title & Inline Edit */}
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <input
              type="text"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onBlur={handleEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleEdit();
                if (e.key === 'Escape') {
                  setIsEditing(false);
                  setEditText(task.text);
                }
              }}
              className="w-full px-2 py-1 text-sm bg-gray-50 dark:bg-gray-800 border border-indigo-400 rounded-lg text-gray-900 dark:text-white focus:outline-none"
              autoFocus
              aria-label="Edit task"
            />
          ) : (
            <p
              onClick={() => setIsEditing(true)}
              className={`text-sm leading-relaxed cursor-text transition-all ${
                task.completed
                  ? 'line-through text-gray-400 dark:text-gray-500'
                  : isOverdue
                  ? 'text-red-950 dark:text-red-300 font-medium'
                  : 'text-gray-900 dark:text-gray-100 font-medium'
              }`}
            >
              {task.text}
            </p>
          )}

          {/* Clean Micro Badges (Zero Cartoon Emojis) */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {/* Overdue */}
            {isOverdue && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-red-100/80 dark:bg-red-950/40 text-red-700 dark:text-red-400 rounded-md border border-red-200/50 dark:border-red-800/40">
                <AlertCircle size={10} />
                <span>Overdue</span>
              </span>
            )}

            {/* Recurring */}
            {recurrenceLabel() && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 rounded-md border border-purple-200/40 dark:border-purple-800/40">
                <RotateCcw size={10} />
                <span>{recurrenceLabel()}</span>
              </span>
            )}

            {/* Priority */}
            {task.priority && task.priority !== 'medium' && (
              <span
                className={`inline-flex items-center px-2 py-0.5 text-[10px] font-semibold rounded-md uppercase tracking-wider ${
                  task.priority === 'high'
                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/50 dark:border-rose-900/40'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-900/40'
                }`}
              >
                {task.priority === 'high' ? 'High' : 'Low'}
              </span>
            )}

            {/* Time */}
            {task.time && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-md">
                <Clock size={10} />
                <span>{task.time}</span>
              </span>
            )}

            {/* Location */}
            {task.location && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-md">
                <MapPin size={10} />
                <span>{task.location}</span>
              </span>
            )}

            {/* Duration */}
            {task.duration && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-md">
                <Timer size={10} />
                <span>{task.duration}m</span>
              </span>
            )}

            {/* Category */}
            {task.category && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 rounded-md border border-indigo-200/40 dark:border-indigo-800/40">
                <Folder size={10} />
                <span>{task.category}</span>
              </span>
            )}

            {/* Tags */}
            {task.tags && task.tags.map((tag) => (
              <span
                key={tag}
                className="px-1.5 py-0.5 text-[10px] font-medium bg-gray-100 dark:bg-gray-800/80 text-gray-500 dark:text-gray-400 rounded"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Hover Quick Actions */}
        <div
          className={`flex items-center gap-1 transition-opacity duration-150 ${
            showActions ? 'opacity-100' : 'opacity-0 sm:opacity-0 group-hover:opacity-100'
          }`}
        >
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition"
            title="Edit task"
            aria-label="Edit task"
          >
            <Pencil size={13} />
          </button>
          <button
            onClick={handleDelete}
            className="p-1.5 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition"
            title="Delete task"
            aria-label="Delete task"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskCard;
