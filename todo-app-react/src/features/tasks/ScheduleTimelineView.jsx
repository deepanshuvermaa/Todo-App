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
  Plus,
  Play,
  Square,
  Check,
  Calendar as CalendarIcon,
  Clock,
  GripVertical,
  UploadCloud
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
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left: Month Calendar Grid OR Bold Vertical Week Spine (Images 2, 3, 4) */}
      <div className="xl:col-span-5 space-y-4">
        <div className="bg-white dark:bg-[#121215] border border-gray-200/90 dark:border-white/[0.1] rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => shiftMonth(-1)}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.08] text-gray-600 dark:text-zinc-300"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                {MONTH_NAMES[calMonth.month]} {calMonth.year}
              </span>
              <button
                onClick={() => shiftMonth(1)}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.08] text-gray-600 dark:text-zinc-300"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="inline-flex bg-gray-100 dark:bg-[#1A1A1D] rounded-lg p-0.5 text-[11px] font-semibold">
              <button
                onClick={() => setLeftView('month')}
                className={`px-2.5 py-1 rounded-md transition ${
                  leftView === 'month'
                    ? 'bg-white dark:bg-[#121215] text-gray-900 dark:text-white shadow-xs'
                    : 'text-gray-500 dark:text-zinc-400'
                }`}
              >
                Month
              </button>
              <button
                onClick={() => setLeftView('week')}
                className={`px-2.5 py-1 rounded-md transition ${
                  leftView === 'week'
                    ? 'bg-white dark:bg-[#121215] text-gray-900 dark:text-white shadow-xs'
                    : 'text-gray-500 dark:text-zinc-400'
                }`}
              >
                Week Stack
              </button>
            </div>
          </div>

          {leftView === 'month' ? (
            <div>
              <div className="grid grid-cols-7 text-center text-[10px] font-semibold uppercase text-gray-400 dark:text-zinc-400 pb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthCells.map((cell) => {
                  const items = tasksByDate[cell.dateStr] || [];
                  const isSelected = cell.dateStr === activeDate;
                  const isToday = cell.dateStr === todayStr;

                  return (
                    <button
                      key={cell.dateStr}
                      onClick={() => onSelectDate(cell.dateStr)}
                      className={`min-h-[54px] rounded-xl p-1 flex flex-col items-center justify-start border transition ${
                        isSelected
                          ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 border-gray-900 dark:border-white shadow-xs'
                          : isToday
                          ? 'bg-indigo-50/70 dark:bg-indigo-500/15 border-indigo-300 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-200'
                          : cell.outside
                          ? 'border-transparent text-gray-300 dark:text-zinc-600'
                          : 'border-gray-100 dark:border-white/[0.06] text-gray-800 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      <span className="text-xs font-bold">{cell.dayNum}</span>
                      {items.length > 0 && (
                        <div className="mt-1 flex flex-wrap justify-center gap-0.5 max-w-full">
                          {items.slice(0, 3).map((it, i) => (
                            <span
                              key={i}
                              className={`w-1.5 h-1.5 rounded-full ${
                                isSelected
                                  ? 'bg-indigo-400 dark:bg-indigo-600'
                                  : it.isGoogleEvent
                                  ? 'bg-emerald-500'
                                  : it.priority === 'high'
                                  ? 'bg-rose-500'
                                  : 'bg-indigo-500'
                              }`}
                            />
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
            <div className="border border-gray-200/80 dark:border-white/[0.08] rounded-xl overflow-hidden divide-y divide-gray-200/60 dark:divide-white/[0.06]">
              {stackedWeekDays.map((day) => {
                const isSel = day.dateStr === activeDate;
                return (
                  <div
                    key={day.dateStr}
                    onClick={() => onSelectDate(day.dateStr)}
                    className="flex cursor-pointer hover:bg-gray-50/70 dark:hover:bg-white/[0.03] transition"
                  >
                    <div
                      className={`w-14 shrink-0 py-3 px-2 flex flex-col items-center justify-center ${
                        isSel
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-900 dark:bg-[#09090B] text-white'
                      }`}
                    >
                      <span className="text-[10px] font-semibold tracking-wider opacity-75">{day.dow}</span>
                      <span className="text-sm font-bold leading-tight">{day.num}</span>
                    </div>
                    <div className="flex-1 p-2.5 space-y-1.5 min-w-0">
                      {day.items.length > 0 ? (
                        day.items.map((item) => (
                          <div key={item.id} className="flex items-center gap-2 text-xs">
                            <span
                              className={`w-1 h-4 rounded-full shrink-0 ${
                                item.isGoogleEvent
                                  ? 'bg-emerald-500'
                                  : item.priority === 'high'
                                  ? 'bg-rose-500'
                                  : 'bg-indigo-500'
                              }`}
                            />
                            <span className={`font-medium truncate text-gray-900 dark:text-zinc-100 ${item.completed ? 'line-through opacity-55' : ''}`}>
                              {item.text}
                            </span>
                            {item.time && (
                              <span className="ml-auto text-[10px] font-mono text-gray-500 dark:text-zinc-400 shrink-0">
                                {item.time}
                              </span>
                            )}
                          </div>
                        ))
                      ) : (
                        <span className="text-[11px] text-gray-400 dark:text-zinc-500 italic">Open day</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Unscheduled / Day Agenda */}
        <div className="bg-white dark:bg-[#121215] border border-gray-200/90 dark:border-white/[0.1] rounded-2xl p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-300">
              All-day & Unscheduled · {selectedLabel}
            </h4>
            <span className="text-[11px] font-mono text-gray-400 dark:text-zinc-400">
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
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition ${
                    dragTaskId === t.id
                      ? 'opacity-50 border-indigo-400'
                      : selectedTaskId === t.id
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-800 dark:text-indigo-200'
                      : 'border-gray-200/70 dark:border-white/[0.08] bg-gray-50/70 dark:bg-[#18181B] text-gray-900 dark:text-zinc-100'
                  }`}
                >
                  {!t.isGoogleEvent && onUpdateTask && (
                    <GripVertical size={12} className="text-gray-400 dark:text-zinc-500 shrink-0 cursor-grab" />
                  )}
                  {!t.isGoogleEvent ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleTask(t.id);
                      }}
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        t.completed
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-gray-400 dark:border-zinc-500'
                      }`}
                    >
                      {t.completed && <Check size={10} strokeWidth={3} />}
                    </button>
                  ) : (
                    <CalendarIcon size={13} className="text-emerald-500 shrink-0" />
                  )}
                  <span className={`font-medium truncate ${t.completed ? 'line-through opacity-55' : ''}`}>
                    {t.text}
                  </span>
                  {t.isGoogleEvent ? (
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
                      Google
                    </span>
                  ) : (
                    onUpdateTask && (
                      <span className="ml-auto text-[10px] text-gray-400 dark:text-zinc-500 hidden sm:inline shrink-0">
                        Drag to slot
                      </span>
                    )
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500 dark:text-zinc-400">
              Click any hour slot on the right timeline to drop a scheduled block.
            </p>
          )}
        </div>
      </div>

      {/* Right: Structured Vertical Time-Blocking Timeline + Sticky "I'm working on..." Bar */}
      <div className="xl:col-span-7 bg-[#FCFBF8] dark:bg-[#121215] border border-gray-200/90 dark:border-white/[0.1] rounded-2xl overflow-hidden shadow-xs flex flex-col">
        <div className="px-4 py-3 border-b border-gray-200/70 dark:border-white/[0.08] flex items-center justify-between bg-white/80 dark:bg-[#16161A]">
          <div className="flex items-center gap-2">
            <Clock size={15} className="text-indigo-600 dark:text-indigo-400" />
            <span className="text-sm font-bold text-gray-900 dark:text-white">{selectedLabel}</span>
          </div>
          <span className="text-xs text-gray-500 dark:text-zinc-400">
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
            const blockBg = [
              'bg-emerald-100/90 dark:bg-emerald-500/20 border-l-emerald-500 text-emerald-950 dark:text-emerald-100',
              'bg-amber-100/90 dark:bg-amber-500/20 border-l-amber-500 text-amber-950 dark:text-amber-100',
              'bg-sky-100/90 dark:bg-sky-500/20 border-l-sky-500 text-sky-950 dark:text-sky-100',
              'bg-indigo-100/90 dark:bg-indigo-500/20 border-l-indigo-500 text-indigo-950 dark:text-indigo-100'
            ];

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
                className={`relative flex min-h-[54px] px-4 cursor-pointer group transition ${
                  isDropTarget
                    ? 'bg-indigo-50/80 dark:bg-indigo-500/15 ring-2 ring-inset ring-indigo-500/60'
                    : 'hover:bg-black/[0.015] dark:hover:bg-white/[0.025]'
                }`}
              >
                {isCurrentHour && (
                  <div className="absolute left-16 right-0 top-1/2 h-[1.5px] bg-fuchsia-500 z-10 pointer-events-none">
                    <span className="absolute -left-1.5 -top-[3.5px] w-2 h-2 rounded-full bg-fuchsia-500" />
                  </div>
                )}

                <div className="w-16 shrink-0 py-2.5 text-[11px] font-mono text-gray-500 dark:text-zinc-400 select-none">
                  {displayHour}
                </div>

                <div className="flex-1 py-1.5 space-y-1.5">
                  {hourItems.map((t, ti) => {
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
                      className={`rounded-xl border-l-4 px-3 py-2 flex items-center justify-between gap-2 transition hover:brightness-95 ${
                        t.isGoogleEvent
                          ? 'bg-emerald-50 dark:bg-emerald-500/15 border-l-emerald-500 text-emerald-950 dark:text-emerald-100'
                          : blockBg[ti % blockBg.length]
                      } ${t.completed ? 'opacity-55 line-through' : ''}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">{t.text}</div>
                        <div className="text-[10px] opacity-80 font-mono flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span>{t.time}</span>
                          {t.duration && <span>· {t.duration}m</span>}
                          {t.isGoogleEvent && <span>· Google Calendar</span>}
                        </div>
                      </div>
                      {!t.isGoogleEvent && (
                        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                          {onUpdateTask && (
                            <div className="hidden sm:flex items-center gap-0.5 rounded-md bg-black/5 dark:bg-white/10 p-0.5">
                              {DURATION_OPTIONS.map((mins) => (
                                <button
                                  key={mins}
                                  type="button"
                                  onClick={() => onUpdateTask(t.id, { duration: mins })}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition ${
                                    Number(t.duration) === mins
                                      ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white font-semibold shadow-2xs'
                                      : 'text-current/70 hover:text-current'
                                  }`}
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
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/75 dark:bg-black/30 text-[10px] font-medium hover:bg-white transition"
                            >
                              <UploadCloud size={10} />
                              <span>
                                {gcalState === 'syncing'
                                  ? 'Pushing'
                                  : gcalState === 'synced'
                                  ? 'Synced'
                                  : gcalState === 'error'
                                  ? 'Retry'
                                  : 'GCal'}
                              </span>
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleTask(t.id);
                            }}
                            className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                              t.completed ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-current/40 bg-white/60 dark:bg-black/20'
                            }`}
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
                        className="flex-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#1A1A1D] border border-indigo-400 text-xs text-gray-900 dark:text-white focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold"
                      >
                        Add
                      </button>
                    </form>
                  ) : (
                    hourItems.length === 0 && (
                      <div className="h-full flex items-center opacity-0 group-hover:opacity-100 transition text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                        <Plus size={12} className="mr-1" /> Add block at {displayHour}
                      </div>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky "I'm working on..." Focus Dock (Image 3 Bottom Right) */}
        <div className="p-3 bg-white dark:bg-[#16161A] border-t border-gray-200/80 dark:border-white/[0.08] flex items-center gap-2.5">
          <div className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-[#1F1F24] text-xs font-mono font-semibold text-gray-800 dark:text-zinc-200">
            {formatTimer(workingSeconds)}
          </div>
          <input
            type="text"
            value={workingText}
            onChange={(e) => setWorkingText(e.target.value)}
            placeholder="I'm working on..."
            className="flex-1 px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-[#1A1A1D] border border-gray-200/80 dark:border-white/[0.1] text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-zinc-400 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            className={`w-9 h-9 rounded-full flex items-center justify-center text-white transition shrink-0 ${
              timerRunning ? 'bg-rose-600 hover:bg-rose-500' : 'bg-fuchsia-600 hover:bg-fuchsia-500'
            }`}
            title={timerRunning ? 'Pause timer' : 'Start focus timer'}
          >
            {timerRunning ? <Square size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScheduleTimelineView;
