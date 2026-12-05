import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { haptics } from '@/utils/haptics';
import {
  Clock, MapPin, Timer, Folder, RotateCcw,
  Pencil, Trash2, Check, AlertCircle, Calendar, FileText
} from 'lucide-react';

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

  const todayStr = new Date().toISOString().split('T')[0];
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
    const d = new Date();
    d.setDate(d.getDate() + 1);
    onUpdate({ date: d.toISOString().split('T')[0], isOverdue: false });
  };

  return (
    <div
      onClick={() => onSelect && onSelect(task)}
      className={`group relative px-4 py-3.5 transition-colors duration-150 cursor-pointer ${
        isSelected
          ? 'bg-indigo-50/70 dark:bg-indigo-500/[0.12]'
          : task.completed
          ? 'bg-gray-50/40 dark:bg-transparent opacity-65 hover:bg-gray-50 dark:hover:bg-white/[0.02]'
          : 'hover:bg-gray-50/90 dark:hover:bg-white/[0.03]'
      }`}
    >
      {isSelected && (
        <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-indigo-600 dark:bg-indigo-400" />
      )}

      {showDeleteConfirm && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-20 flex items-center justify-between px-4 bg-white/95 dark:bg-[#12151E]/95 backdrop-blur-xs"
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
        {/* Strict 20x20 Circular Checkbox */}
        <button
          onClick={handleToggleClick}
          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
          style={{ width: '20px', height: '20px', minWidth: '20px', minHeight: '20px', maxWidth: '20px', maxHeight: '20px' }}
          className={`mt-0.5 rounded-full border-[1.75px] flex items-center justify-center shrink-0 transition-all duration-150 ${
            task.completed
              ? 'bg-emerald-500 border-emerald-500 text-white'
              : task.priority === 'high'
              ? 'border-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15'
              : isOverdue
              ? 'border-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/15'
              : 'border-gray-300 dark:border-gray-600 hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-indigo-500/15'
          }`}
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

        {/* Task Content */}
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
              className="w-full px-2.5 py-1 text-[15px] bg-white dark:bg-[#181C27] border border-indigo-500 rounded-lg text-gray-900 dark:text-white focus:outline-none"
              autoFocus
              aria-label="Edit task"
            />
          ) : (
            <p
              onDoubleClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
              }}
              className={`text-[15px] leading-snug transition-colors ${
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
            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs">
              {isOverdue && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 font-semibold bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 rounded-md">
                  <AlertCircle size={12} />
                  <span>Overdue ({task.date})</span>
                </span>
              )}

              {!isOverdue && task.date && task.date !== todayStr && (
                <span className="inline-flex items-center gap-1 text-gray-500 dark:text-gray-400 font-medium">
                  <Calendar size={12} />
                  <span>{task.date}</span>
                </span>
              )}

              {task.priority && task.priority !== 'medium' && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-md font-semibold capitalize ${
                    task.priority === 'high'
                      ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {task.priority}
                </span>
              )}

              {task.time && (
                <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium">
                  <Clock size={12} />
                  <span>{task.time}</span>
                </span>
              )}

              {task.duration && (
                <span className="inline-flex items-center gap-1 text-gray-500 dark:text-gray-400">
                  <Timer size={12} />
                  <span>{task.duration}m</span>
                </span>
              )}

              {recurrenceLabel() && (
                <span className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
                  <RotateCcw size={12} />
                  <span>{recurrenceLabel()}</span>
                </span>
              )}

              {task.location && (
                <span className="inline-flex items-center gap-1 text-gray-500 dark:text-gray-400">
                  <MapPin size={12} />
                  <span>{task.location}</span>
                </span>
              )}

              {task.category && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-white/[0.06] text-gray-600 dark:text-gray-300 font-medium">
                  <Folder size={11} />
                  <span>{task.category}</span>
                </span>
              )}

              {task.notes && (
                <span className="inline-flex items-center gap-1 text-gray-400 dark:text-gray-500" title="Has notes">
                  <FileText size={12} />
                </span>
              )}

              {task.tags && task.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 bg-gray-100 dark:bg-white/[0.07] text-gray-600 dark:text-gray-300 rounded-md font-medium"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Hover Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          {!task.completed && (
            <button
              onClick={handleRescheduleTomorrow}
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-white/[0.06] rounded-lg transition"
              title="Move to Tomorrow"
            >
              Tomorrow
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}
            className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-white/[0.06] rounded-lg transition"
            title="Rename task"
            aria-label="Edit task"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowDeleteConfirm(true);
            }}
            className="p-1.5 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg transition"
            title="Delete task"
            aria-label="Delete task"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskCard;
