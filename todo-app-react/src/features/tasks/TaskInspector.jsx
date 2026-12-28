import React, { useState, useEffect } from 'react';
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
    return (
      <div className="life-form">
        <h2>Daily focus</h2>
        <p className="life-quiet">
          {completedCount} of {totalCount} done · {progressPct}%
        </p>
        <p className="life-quiet">Select a task to schedule it or run a timer.</p>
        <div className="life-quiet">
          <div>Priority · !high / !low</div>
          <div>Schedule · tomorrow at 3pm</div>
          <div>Tag · #work for 30m</div>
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
    <div className="life-form">
      <div className="life-toolbar">
        <button
          type="button"
          className={`life-chip${task.completed ? ' is-active' : ''}`}
          onClick={() => {
            haptics.tick();
            onToggle(task.id);
          }}
        >
          {task.completed ? 'Done' : 'Mark done'}
        </button>
        <button type="button" className="life-text-btn" onClick={() => onDelete(task.id)}>
          Delete
        </button>
        {onClose && (
          <button type="button" className="life-text-btn" onClick={onClose}>
            Close
          </button>
        )}
      </div>

      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={handleTitleBlur}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className="life-field"
        placeholder="Task title"
        aria-label="Task title"
      />

      <textarea
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={handleNotesBlur}
        placeholder="Notes"
        className="life-write"
      />

      <section className="life-section">
        <h2>Focus</h2>
        <div className="life-chips">
          {[15, 25, 45].map((mins) => (
            <button
              key={mins}
              type="button"
              className={`life-chip${timerMinutes === mins ? ' is-active' : ''}`}
              onClick={() => {
                setTimerRunning(false);
                setTimerMinutes(mins);
                setSecondsLeft(mins * 60);
                onUpdate(task.id, { duration: mins });
              }}
            >
              {mins}m
            </button>
          ))}
        </div>
        <div className="life-toolbar">
          <strong>{formatTimer(secondsLeft)}</strong>
          <button
            type="button"
            className="lw-btn lw-btn-primary lw-btn-small"
            onClick={() => setTimerRunning(!timerRunning)}
          >
            {timerRunning ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            className="life-text-btn"
            onClick={() => {
              setTimerRunning(false);
              setSecondsLeft(timerMinutes * 60);
            }}
          >
            Reset
          </button>
        </div>
      </section>

      <section className="life-section">
        <h2>Schedule</h2>
        <div className="life-chips">
          <button
            type="button"
            className={`life-chip${task.date === todayStr ? ' is-active' : ''}`}
            onClick={() => onUpdate(task.id, { date: todayStr, isOverdue: false })}
          >
            Today
          </button>
          <button
            type="button"
            className={`life-chip${task.date === tomorrowStr ? ' is-active' : ''}`}
            onClick={() => onUpdate(task.id, { date: tomorrowStr, isOverdue: false })}
          >
            Tomorrow
          </button>
        </div>
        <div className="life-form-grid">
          <div>
            <label htmlFor="task-inspector-date">Date</label>
            <input
              id="task-inspector-date"
              type="date"
              value={task.date || ''}
              onChange={(e) => onUpdate(task.id, { date: e.target.value, isOverdue: false })}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="task-inspector-time">Time</label>
            <input
              id="task-inspector-time"
              type="time"
              value={task.time || ''}
              onChange={(e) => onUpdate(task.id, { time: e.target.value || null })}
              className="input-field"
            />
          </div>
          <div className="life-form-span">
            <label htmlFor="task-inspector-repeat">Repeat</label>
            <select
              id="task-inspector-repeat"
              value={typeof task.recurrence === 'string' ? task.recurrence : ''}
              onChange={(e) => onUpdate(task.id, { recurrence: e.target.value || null })}
              className="input-field"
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
      </section>

      <section className="life-section">
        <h2>Priority</h2>
        <div className="life-chips">
          {['low', 'medium', 'high'].map((p) => (
            <button
              key={p}
              type="button"
              className={`life-chip${(task.priority || 'medium') === p ? ' is-active' : ''}`}
              onClick={() => onUpdate(task.id, { priority: p })}
            >
              {p}
            </button>
          ))}
        </div>
      </section>

      <section className="life-section">
        <h2>Tags</h2>
        {(task.tags || []).length > 0 && (
          <div className="life-chips">
            {(task.tags || []).map((tag) => (
              <button
                key={tag}
                type="button"
                className="life-chip"
                onClick={() => handleRemoveTag(tag)}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
        <form onSubmit={handleAddTag} className="life-toolbar">
          <input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder="Add tag"
            className="input-field"
          />
          <button type="submit" className="lw-btn lw-btn-secondary lw-btn-small">
            Add
          </button>
        </form>
      </section>
    </div>
  );
};

export default TaskInspector;
