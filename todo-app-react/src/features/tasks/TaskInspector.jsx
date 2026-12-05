import React, { useState, useEffect } from 'react';
import {
  Play, Pause, RotateCcw, Check, Calendar, Clock,
  Flag, Repeat, Trash2, X, Timer, Tag, Plus
} from 'lucide-react';
import { haptics } from '@/utils/haptics';

const TaskInspector = ({
  task,
  onUpdate,
  onToggle,
  onDelete,
  onClose,
  todayProgress
}) => {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [newTag, setNewTag] = useState('');

  // Embedded Sunsama-style Focus Timer
  const [timerMinutes, setTimerMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.text || '');
      setNotes(task.notes || '');
      const dur = task.duration ? Number(task.duration) : 25;
      setTimerMinutes(dur);
      setSecondsLeft(dur * 60);
      setTimerRunning(false);
    }
  }, [task?.id]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          haptics.tick();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (!task) {
    const { totalCount = 0, completedCount = 0, progressPct = 0 } = todayProgress || {};
    const radius = 34;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progressPct / 100) * circumference;

    return (
      <div className="life-panel p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Daily Focus</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Select any task to inspect or run a focus timer
            </p>
          </div>
          <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
            <svg className="w-20 h-20 transform -rotate-90">
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="currentColor"
                strokeWidth="5"
                className="text-gray-200 dark:text-gray-800"
                fill="transparent"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="currentColor"
                strokeWidth="5"
                className="text-indigo-600 dark:text-indigo-400 transition-all duration-500"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-sm font-mono font-bold text-gray-900 dark:text-white">
              {progressPct}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100 dark:border-white/[0.06]">
          <div className="life-panel-muted p-3.5">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Completed</p>
            <p className="text-xl font-bold font-mono text-gray-900 dark:text-white mt-0.5">{completedCount}</p>
          </div>
          <div className="life-panel-muted p-3.5">
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Remaining</p>
            <p className="text-xl font-bold font-mono text-gray-900 dark:text-white mt-0.5">{Math.max(0, totalCount - completedCount)}</p>
          </div>
        </div>

        <div className="pt-2 border-t border-gray-100 dark:border-white/[0.06] space-y-2.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
            Quick Capture Syntax
          </h4>
          <div className="space-y-2 text-[13px] text-gray-600 dark:text-gray-300">
            <div className="flex items-center justify-between">
              <span>Priority</span>
              <code className="px-2 py-0.5 rounded bg-gray-100 dark:bg-white/[0.08] font-mono text-xs">!high / !low</code>
            </div>
            <div className="flex items-center justify-between">
              <span>Schedule</span>
              <code className="px-2 py-0.5 rounded bg-gray-100 dark:bg-white/[0.08] font-mono text-xs">tomorrow at 3pm</code>
            </div>
            <div className="flex items-center justify-between">
              <span>Tag & Duration</span>
              <code className="px-2 py-0.5 rounded bg-gray-100 dark:bg-white/[0.08] font-mono text-xs">#work for 30m</code>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowStr = tomorrowDate.toISOString().split('T')[0];

  const handleTitleBlur = () => {
    if (title.trim() && title.trim() !== task.text) {
      onUpdate(task.id, { text: title.trim() });
    }
  };

  const handleNotesBlur = () => {
    if ((notes || '') !== (task.notes || '')) {
      onUpdate(task.id, { notes });
    }
  };

  const handleAddTag = (e) => {
    e.preventDefault();
    const cleaned = newTag.trim().replace(/^#/, '');
    if (!cleaned) return;
    const existing = task.tags || [];
    if (!existing.includes(cleaned)) {
      onUpdate(task.id, { tags: [...existing, cleaned] });
    }
    setNewTag('');
  };

  const handleRemoveTag = (tagToRemove) => {
    onUpdate(task.id, { tags: (task.tags || []).filter((t) => t !== tagToRemove) });
  };

  return (
    <div className="life-panel p-5 space-y-5">
      {/* Inspector Header */}
      <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-white/[0.06]">
        <button
          onClick={() => {
            haptics.tick();
            onToggle(task.id);
          }}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
            task.completed
              ? 'bg-emerald-500 text-white'
              : 'bg-gray-100 dark:bg-white/[0.06] text-gray-700 dark:text-gray-200 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 hover:text-emerald-700 dark:hover:text-emerald-300'
          }`}
        >
          <Check size={14} strokeWidth={2.5} />
          <span>{task.completed ? 'Completed' : 'Mark Complete'}</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => onDelete(task.id)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
            title="Move to Trash"
          >
            <Trash2 size={16} />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition"
              title="Close Inspector"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Editable Title & Notes */}
      <div className="space-y-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={handleTitleBlur}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className="w-full text-lg font-semibold bg-transparent text-gray-900 dark:text-white border-b border-transparent focus:border-indigo-500 focus:outline-none pb-1"
          placeholder="Task title..."
        />

        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={handleNotesBlur}
          placeholder="Add notes, links, or checklist context..."
          className="w-full text-sm bg-gray-50/80 dark:bg-[#181C27] border border-gray-200/70 dark:border-white/[0.08] rounded-xl p-3 text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:border-indigo-500 resize-none"
        />
      </div>

      {/* Sunsama Embedded Focus Timer */}
      <div className="life-panel-muted p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            <Timer size={14} className="text-indigo-500" />
            <span>Focus Timer</span>
          </div>
          <div className="flex items-center gap-1">
            {[15, 25, 45].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerMinutes(mins);
                  setSecondsLeft(mins * 60);
                  onUpdate(task.id, { duration: mins });
                }}
                className={`px-2 py-0.5 rounded-md text-xs font-medium transition ${
                  timerMinutes === mins
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-white/[0.08]'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-2xl font-mono font-bold tracking-tight text-gray-900 dark:text-white">
            {formatTimer(secondsLeft)}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning(!timerRunning)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
            >
              {timerRunning ? <Pause size={14} /> : <Play size={14} />}
              <span>{timerRunning ? 'Pause' : 'Start Focus'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(timerMinutes * 60);
              }}
              className="p-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-200/60 dark:hover:bg-white/[0.08] transition"
              title="Reset timer"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Scheduling & Priority Controls */}
      <div className="space-y-3.5 text-sm">
        {/* Date */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">
            <Calendar size={13} />
            <span>Schedule Date</span>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdate(task.id, { date: todayStr, isOverdue: false })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                task.date === todayStr
                  ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300'
                  : 'border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.04]'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onUpdate(task.id, { date: tomorrowStr, isOverdue: false })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                task.date === tomorrowStr
                  ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300'
                  : 'border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.04]'
              }`}
            >
              Tomorrow
            </button>
            <input
              type="date"
              value={task.date || ''}
              onChange={(e) => onUpdate(task.id, { date: e.target.value, isOverdue: false })}
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white dark:bg-[#181C27] border border-gray-200 dark:border-white/[0.08] rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Time & Recurrence */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">
              <Clock size={13} />
              <span>Time</span>
            </label>
            <input
              type="time"
              value={task.time || ''}
              onChange={(e) => onUpdate(task.id, { time: e.target.value || null })}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#181C27] border border-gray-200 dark:border-white/[0.08] rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">
              <Repeat size={13} />
              <span>Repeat</span>
            </label>
            <select
              value={typeof task.recurrence === 'string' ? task.recurrence : ''}
              onChange={(e) => onUpdate(task.id, { recurrence: e.target.value || null })}
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#181C27] border border-gray-200 dark:border-white/[0.08] rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="">None</option>
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays</option>
              <option value="weekends">Weekends</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>

        {/* Priority */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">
            <Flag size={13} />
            <span>Priority</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {['low', 'medium', 'high'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onUpdate(task.id, { priority: p })}
                className={`py-1.5 rounded-lg text-xs font-semibold capitalize border transition ${
                  (task.priority || 'medium') === p
                    ? p === 'high'
                      ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300'
                      : p === 'low'
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-300 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300'
                    : 'border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/[0.04]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5">
            <Tag size={13} />
            <span>Tags</span>
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {(task.tags || []).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-100 dark:bg-white/[0.08] text-gray-700 dark:text-gray-200"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="text-gray-400 hover:text-rose-500"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
          <form onSubmit={handleAddTag} className="flex gap-2">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="Add tag..."
              className="flex-1 px-2.5 py-1.5 text-xs bg-white dark:bg-[#181C27] border border-gray-200 dark:border-white/[0.08] rounded-lg text-gray-800 dark:text-gray-200 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="px-2.5 py-1.5 rounded-lg bg-gray-100 dark:bg-white/[0.08] text-gray-700 dark:text-gray-200 text-xs font-medium hover:bg-gray-200 dark:hover:bg-white/[0.12] transition"
            >
              <Plus size={14} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TaskInspector;
