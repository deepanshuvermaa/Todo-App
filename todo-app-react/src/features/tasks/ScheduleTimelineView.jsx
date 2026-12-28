import React, { useState, useMemo, useEffect } from 'react';
import { getLocalDateStr } from '@/utils/dateUtils';
import {
  loadConnectorCache,
  loadConnectorState,
  getStoredAccessToken,
  pushTaskToGoogleCalendar
} from '@/services/googleConnectorsService';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Calendar as CalendarIcon
} from 'lucide-react';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const HOURS = Array.from({ length: 15 }, (_, idx) => idx + 7); // 7 AM - 9 PM
const DURATION_OPTIONS = [30, 60, 90];

const ScheduleTimelineView = ({
  tasks,
  selectedDate,
  onSelectDate,
  selectedTaskId,
  onSelectTask,
  onToggleTask,
  onAddTask,
  onUpdateTask
}) => {
  const todayStr = getLocalDateStr();
  const activeDate = selectedDate || todayStr;
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date(activeDate + 'T12:00:00');
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [leftView, setLeftView] = useState('month'); // month | week
  const [quickHour, setQuickHour] = useState(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [workingText, setWorkingText] = useState('');
  const [workingSeconds, setWorkingSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [googleEvents, setGoogleEvents] = useState(() => loadConnectorCache().calendarEvents || []);
  const [dragTaskId, setDragTaskId] = useState(null);
  const [dragOverHour, setDragOverHour] = useState(null);
  const [gcalSyncMap, setGcalSyncMap] = useState({});

  const canPushToGoogle = Boolean(
    loadConnectorState().enabled?.includes('calendar') && getStoredAccessToken()?.accessToken
  );

  useEffect(() => {
    const handler = (e) => {
      if (Array.isArray(e.detail)) setGoogleEvents(e.detail);
    };
    window.addEventListener('life:google-calendar-updated', handler);
    return () => window.removeEventListener('life:google-calendar-updated', handler);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setWorkingSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const tasksByDate = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      if (!t.date) return;
      if (!map[t.date]) map[t.date] = [];
      map[t.date].push(t);
    });
    googleEvents.forEach((ev) => {
      if (!ev.date) return;
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push({ ...ev, isGoogleEvent: true, text: ev.title });
    });
    return map;
  }, [tasks, googleEvents]);

  const monthCells = useMemo(() => {
    const firstDay = new Date(calMonth.year, calMonth.month, 1);
    const startOffset = firstDay.getDay(); // 0=Sun
    const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < startOffset; i++) {
      const d = new Date(calMonth.year, calMonth.month, 1 - (startOffset - i));
      cells.push({ dateStr: getLocalDateStr(d), dayNum: d.getDate(), outside: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(calMonth.year, calMonth.month, d);
      cells.push({ dateStr: getLocalDateStr(dt), dayNum: d, outside: false });
    }
    while (cells.length % 7 !== 0) {
      const extra = cells.length - (startOffset + daysInMonth) + 1;
      const dt = new Date(calMonth.year, calMonth.month + 1, extra);
      cells.push({ dateStr: getLocalDateStr(dt), dayNum: dt.getDate(), outside: true });
    }
    return cells;
  }, [calMonth]);

  // Vertical 7-day stacked list (Image 1 left)
  const stackedWeekDays = useMemo(() => {
    const base = new Date(activeDate + 'T12:00:00');
    const day = base.getDay();
    const monday = new Date(base);
    monday.setDate(base.getDate() - (day === 0 ? 6 : day - 1));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = getLocalDateStr(d);
      return {
        dateStr,
        dow: d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
        num: d.getDate(),
        items: tasksByDate[dateStr] || []
      };
    });
  }, [activeDate, tasksByDate]);

  const dayItems = tasksByDate[activeDate] || [];
  const unscheduled = dayItems.filter((t) => !t.time);
  const scheduled = dayItems.filter((t) => !!t.time);

  const shiftMonth = (delta) => {
    const dt = new Date(calMonth.year, calMonth.month + delta, 1);
    setCalMonth({ year: dt.getFullYear(), month: dt.getMonth() });
  };

  const handleQuickBlockSubmit = async (hourNum) => {
    const title = quickTitle.trim();
    if (!title) return;
    const hh = String(hourNum).padStart(2, '0');
    await onAddTask({
      text: title,
      date: activeDate,
      time: `${hh}:00`,
      duration: 60,
      priority: 'medium'
    });
    setQuickTitle('');
    setQuickHour(null);
  };

  const formatTimer = (secs) => {
    const h = String(Math.floor(secs / 3600)).padStart(1, '0');
    const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const selectedLabel = new Date(activeDate + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="life-schedule">
      <div>
        <div className="life-schedule-pane">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="life-text-btn"
                aria-label="Previous month"
              >
                <ChevronLeft size={16} />
              </button>
              <strong>
                {MONTH_NAMES[calMonth.month]} {calMonth.year}
              </strong>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="life-text-btn"
                aria-label="Next month"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="life-chips">
              <button
                type="button"
                onClick={() => setLeftView('month')}
                className={`life-chip${leftView === 'month' ? ' is-active' : ''}`}
              >
                Month
              </button>
              <button
                type="button"
                onClick={() => setLeftView('week')}
                className={`life-chip${leftView === 'week' ? ' is-active' : ''}`}
              >
                Week
              </button>
            </div>
          </div>

          {leftView === 'month' ? (
            <div>
              <div className="life-cal-weekdays">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="life-cal-grid">
                {monthCells.map((cell) => {
                  const items = tasksByDate[cell.dateStr] || [];
                  const isSelected = cell.dateStr === activeDate;
                  const isToday = cell.dateStr === todayStr;

                  return (
                    <button
                      key={cell.dateStr}
                      onClick={() => onSelectDate(cell.dateStr)}
                      className={`life-cal-day${isSelected ? ' is-active' : ''}${isToday ? ' is-today' : ''}${cell.outside ? ' is-outside' : ''}`}
                    >
                      <span>{cell.dayNum}</span>
                      {items.length > 0 && (
                        <div className="life-cal-dots">
                          {items.slice(0, 3).map((it, i) => (
                            <i key={i} />
                          ))}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Bold Black Date Spine Week View (Image 4 Left) */
            <div>
              {stackedWeekDays.map((day) => {
                const isSel = day.dateStr === activeDate;
                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    onClick={() => onSelectDate(day.dateStr)}
                    className={`life-plain-row${isSel ? ' is-active' : ''}`}
                    style={{ alignItems: 'flex-start' }}
                  >
                    <div>
                      <strong>{day.dow} {day.num}</strong>
                      {day.items.length > 0 ? (
                        day.items.map((item) => (
                          <p key={item.id} className="life-quiet">
                            {item.text}
                            {item.time ? ` · ${item.time}` : ''}
                          </p>
                        ))
                      ) : (
                        <p className="life-quiet">Open day</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Unscheduled / Day Agenda */}
        <div className="life-block">
          <div className="life-block-head">
            <h2>
              All-day and unscheduled · {selectedLabel}
            </h2>
            <span className="life-quiet">
              {unscheduled.length} items
            </span>
          </div>
          {unscheduled.length > 0 ? (
            <div className="space-y-1.5">
              {unscheduled.map((t) => (
                <div
                  key={t.id}
                  draggable={!t.isGoogleEvent && Boolean(onUpdateTask)}
                  onDragStart={(e) => {
                    if (t.isGoogleEvent) return;
                    e.dataTransfer.setData('text/plain', String(t.id));
                    e.dataTransfer.effectAllowed = 'move';
                    setDragTaskId(t.id);
                  }}
                  onDragEnd={() => {
                    setDragTaskId(null);
                    setDragOverHour(null);
                  }}
                  onClick={() => !t.isGoogleEvent && onSelectTask(t.id)}
                  className={`life-plain-row${selectedTaskId === t.id ? ' is-active' : ''}${dragTaskId === t.id ? ' is-dragging' : ''}`}
                >
                  {!t.isGoogleEvent ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleTask(t.id);
                      }}
                      className={`life-check${t.completed ? ' is-on' : ''}`}
                      aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                    >
                      {t.completed && <Check size={10} strokeWidth={3} />}
                    </button>
                  ) : (
                    <CalendarIcon size={13} className="shrink-0" />
                  )}
                  <span className={t.completed ? 'line-through' : ''}>
                    {t.text}
                  </span>
                  {t.isGoogleEvent ? (
                    <span className="life-quiet">Google</span>
                  ) : (
                    onUpdateTask && (
                      <span className="life-quiet">Drag to slot</span>
                    )
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="life-quiet">
              Click any hour slot on the right timeline to drop a scheduled block.
            </p>
          )}
        </div>
      </div>

      {/* Right: Structured Vertical Time-Blocking Timeline + Sticky "I'm working on..." Bar */}
      <div className="life-schedule-pane">
        <div className="life-block-head">
          <h2>{selectedLabel}</h2>
          <span className="life-quiet">
            Click or drop tasks onto any hour
          </span>
        </div>

        <div className="relative divide-y divide-gray-200/60 dark:divide-white/[0.06] max-h-[540px] overflow-y-auto">
          {HOURS.map((hourNum) => {
            const hourStr = String(hourNum).padStart(2, '0');
            const displayHour =
              hourNum === 12 ? '12:00 PM' : hourNum > 12 ? `${hourNum - 12}:00 PM` : `${hourNum}:00 AM`;
            const isCurrentHour = new Date().getHours() === hourNum && activeDate === todayStr;
            const hourItems = scheduled.filter((t) => t.time && t.time.startsWith(`${hourStr}:`));
            const isDropTarget = dragOverHour === hourNum;
            return (
              <div
                key={hourNum}
                onDragOver={(e) => {
                  if (!onUpdateTask) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverHour !== hourNum) setDragOverHour(hourNum);
                }}
                onDragLeave={() => {
                  if (dragOverHour === hourNum) setDragOverHour(null);
                }}
                onDrop={async (e) => {
                  e.preventDefault();
                  setDragOverHour(null);
                  const droppedId = e.dataTransfer.getData('text/plain') || dragTaskId;
                  setDragTaskId(null);
                  if (!droppedId || !onUpdateTask) return;
                  const targetTask = tasks.find((tk) => String(tk.id) === String(droppedId));
                  await onUpdateTask(droppedId, {
                    date: activeDate,
                    time: `${hourStr}:00`,
                    duration: targetTask?.duration || 30
                  });
                }}
                onClick={() => {
                  setQuickHour(hourNum);
                  setQuickTitle('');
                }}
                className={`life-hour${isDropTarget ? ' is-target' : ''}${isCurrentHour ? ' is-now' : ''}`}
              >
                <div className="life-quiet life-hour-label">
                  {displayHour}
                </div>

                <div className="flex-1 py-1.5 space-y-1.5">
                  {hourItems.map((t) => {
                    const gcalState = gcalSyncMap[t.id];
                    return (
                    <div
                      key={t.id}
                      draggable={!t.isGoogleEvent && Boolean(onUpdateTask)}
                      onDragStart={(e) => {
                        if (t.isGoogleEvent) return;
                        e.stopPropagation();
                        e.dataTransfer.setData('text/plain', String(t.id));
                        e.dataTransfer.effectAllowed = 'move';
                        setDragTaskId(t.id);
                      }}
                      onDragEnd={() => {
                        setDragTaskId(null);
                        setDragOverHour(null);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!t.isGoogleEvent) onSelectTask(t.id);
                      }}
                      className={`life-plain-row${t.completed ? ' is-done' : ''}`}
                    >
                      <div className="min-w-0 flex-1">
                        <strong>{t.text}</strong>
                        <p className="life-quiet">
                          {t.time}
                          {t.duration ? ` · ${t.duration}m` : ''}
                          {t.isGoogleEvent ? ' · Google Calendar' : ''}
                        </p>
                      </div>
                      {!t.isGoogleEvent && (
                        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                          {onUpdateTask && (
                            <div className="life-chips">
                              {DURATION_OPTIONS.map((mins) => (
                                <button
                                  key={mins}
                                  type="button"
                                  onClick={() => onUpdateTask(t.id, { duration: mins })}
                                  className={`life-chip${Number(t.duration) === mins ? ' is-active' : ''}`}
                                >
                                  {mins}m
                                </button>
                              ))}
                            </div>
                          )}
                          {canPushToGoogle && (
                            <button
                              type="button"
                              disabled={gcalState === 'syncing' || gcalState === 'synced'}
                              onClick={async () => {
                                setGcalSyncMap((m) => ({ ...m, [t.id]: 'syncing' }));
                                try {
                                  await pushTaskToGoogleCalendar(t);
                                  setGcalSyncMap((m) => ({ ...m, [t.id]: 'synced' }));
                                } catch {
                                  setGcalSyncMap((m) => ({ ...m, [t.id]: 'error' }));
                                }
                              }}
                              title="Push block to Google Calendar"
                              className="life-text-btn"
                            >
                              {gcalState === 'syncing'
                                ? 'Pushing'
                                : gcalState === 'synced'
                                ? 'Synced'
                                : gcalState === 'error'
                                ? 'Retry'
                                : 'GCal'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleTask(t.id);
                            }}
                            className={`life-check${t.completed ? ' is-on' : ''}`}
                            aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                          >
                            {t.completed && <Check size={10} strokeWidth={3} />}
                          </button>
                        </div>
                      )}
                    </div>
                    );
                  })}

                  {quickHour === hourNum ? (
                    <form
                      onClick={(e) => e.stopPropagation()}
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleQuickBlockSubmit(hourNum);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        autoFocus
                        type="text"
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        onKeyDown={(e) => e.key === 'Escape' && setQuickHour(null)}
                        placeholder={`Block ${displayHour}...`}
                        className="input-field"
                      />
                      <button
                        type="submit"
                        className="lw-btn lw-btn-primary lw-btn-small"
                      >
                        Add
                      </button>
                    </form>
                  ) : (
                    hourItems.length === 0 && (
                      <div className="life-hour-add">
                        Add block at {displayHour}
                      </div>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky "I'm working on..." Focus Dock (Image 3 Bottom Right) */}
        <div className="life-toolbar">
          <span className="life-quiet">{formatTimer(workingSeconds)}</span>
          <input
            type="text"
            value={workingText}
            onChange={(e) => setWorkingText(e.target.value)}
            placeholder="I'm working on..."
            className="input-field"
          />
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            className="lw-btn lw-btn-secondary lw-btn-small"
            title={timerRunning ? 'Pause timer' : 'Start focus timer'}
          >
            {timerRunning ? 'Pause' : 'Start'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScheduleTimelineView;
