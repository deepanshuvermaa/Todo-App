import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Gem,
  Layers,
  Star,
  Briefcase,
  User,
  Wallet,
  Heart,
  Calendar,
  Target,
  Search,
  Zap,
  Flame,
  Check,
  Plus,
  ChevronLeft,
  ChevronRight,
  Lock,
  X
} from 'lucide-react';
import useAppStore from '@/store/useAppStore';

// Helpers
const toSundayDate = (date = new Date()) => {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split('T')[0];
};

const addWeeks = (dateStr, n) => {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + n * 7);
  return d.toISOString().split('T')[0];
};

const addDays = (dateStr, n) => {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return {
    dayNum: d.getDate(),
    monthShort: d.toLocaleDateString('en-US', { month: 'short' })
  };
};

const formatDisplay = (dateStr) => {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const TODAY_SUNDAY = toSundayDate();
const makeId = () => Math.random().toString(36).slice(2, 9);

const emptySession = () => ({
  monthlyGoal: '',
  magicHabits: '',
  completedAt: null,
  wins: ['', '', ''],
  lessons: ['', '', ''],
  stars: ['', '', ''],
  work: '',
  personal: '',
  wealth: '',
  relationships: '',
  monday: [{ id: makeId(), text: '', done: false }],
  tuesday: [{ id: makeId(), text: '', done: false }],
  wednesday: [{ id: makeId(), text: '', done: false }],
  thursday: [{ id: makeId(), text: '', done: false }],
  fyf: '',
  updatedAt: new Date().toISOString()
});

const buildStreakData = (rituals) => {
  const now = new Date();
  const history = [];
  for (let i = 25; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - d.getDay() - i * 7);
    const key = d.toISOString().split('T')[0];
    if (key > TODAY_SUNDAY) continue;
    history.push({ date: key, completed: !!rituals[key]?.completedAt });
  }

  let streak = 0;
  const past = history.filter((h) => h.date < TODAY_SUNDAY);
  for (let i = past.length - 1; i >= 0; i--) {
    if (past[i].completed) streak++;
    else break;
  }
  const missed = past.filter((h) => !h.completed).length;
  const total = past.filter((h) => h.completed).length;
  const rate = past.length > 0 ? Math.round((total / past.length) * 100) : 0;
  return { streak, missed, total, rate, history };
};

const SectionLabel = ({ icon, label, hint }) => (
  <div className="flex items-center gap-3 pt-1">
    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-[0.08em]">
      {icon}
      <span>{label}</span>
    </span>
    <div className="flex-1 h-px bg-gray-200/80 dark:bg-white/[0.08]" />
    <span className="text-[11px] text-gray-400 dark:text-gray-500">{hint}</span>
  </div>
);

const FillPips = ({ filled, total, color = 'bg-indigo-500' }) => (
  <div className="flex items-center gap-1">
    {Array.from({ length: total }).map((_, i) => (
      <span
        key={i}
        className={`inline-block w-1.5 h-1.5 rounded-full ${
          i < filled ? color : 'bg-gray-200 dark:bg-white/[0.1]'
        }`}
      />
    ))}
    <span className="text-[10px] font-mono text-gray-400 ml-1">
      {filled}/{total}
    </span>
  </div>
);

const PaperCard = ({ onClick, children, className = '' }) => (
  <motion.div
    whileHover={{ y: -2 }}
    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
    onClick={onClick}
    className={`bg-[#FCFBF8] dark:bg-[#121215] border border-gray-200/85 dark:border-white/[0.08] rounded-2xl shadow-xs hover:border-gray-300 dark:hover:border-white/[0.16] cursor-pointer p-5 group transition-colors ${className}`}
  >
    {children}
  </motion.div>
);

const Modal = ({ open, title, icon, onClose, onSave, children }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ scale: 0.96, y: 16 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.96, y: 16 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="bg-[#FCFBF8] dark:bg-[#121215] border border-gray-200 dark:border-white/[0.1] rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200/80 dark:border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              {icon}
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="px-6 py-5 max-h-[60vh] overflow-y-auto">{children}</div>
          <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-gray-200/80 dark:border-white/[0.08]">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.06] rounded-xl"
            >
              Cancel
            </button>
            <button
              onClick={onSave}
              className="px-5 py-2 text-xs font-semibold bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:opacity-90 rounded-xl transition"
            >
              Save
            </button>
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

const BulletEditor = ({ items, onChange, placeholder, dotColor }) => {
  const add = () => onChange([...items, '']);
  const update = (i, val) => {
    const a = [...items];
    a[i] = val;
    onChange(a);
  };
  const remove = (i) => onChange(items.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-2.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2.5">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dotColor}`} />
          <input
            autoFocus={i === items.length - 1 && item === ''}
            className="flex-1 bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/[0.1] rounded-xl px-3.5 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-indigo-500"
            placeholder={placeholder}
            value={item}
            onChange={(e) => update(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
              if (e.key === 'Backspace' && item === '' && items.length > 1) {
                e.preventDefault();
                remove(i);
              }
            }}
          />
          {items.length > 1 && (
            <button
              onClick={() => remove(i)}
              className="p-1 text-gray-300 dark:text-gray-600 hover:text-rose-500"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ))}
      <button
        onClick={add}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline pt-1"
      >
        <Plus className="w-3.5 h-3.5" />
        Add another
      </button>
    </div>
  );
};

const TaskEditor = ({ tasks, onChange }) => {
  const add = () => onChange([...tasks, { id: makeId(), text: '', done: false }]);
  const update = (id, patch) => onChange(tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const remove = (id) => {
    if (tasks.length > 1) onChange(tasks.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-2.5">
      {tasks.map((task, i) => (
        <div key={task.id} className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => update(task.id, { done: !task.done })}
            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition ${
              task.done
                ? 'bg-emerald-500 border-emerald-500 text-white'
                : 'border-gray-300 dark:border-gray-600 hover:border-indigo-500'
            }`}
          >
            {task.done && <Check className="w-3 h-3" strokeWidth={3} />}
          </button>
          <input
            autoFocus={i === tasks.length - 1 && task.text === ''}
            className={`flex-1 bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/[0.1] rounded-xl px-3.5 py-2 text-sm placeholder-gray-400 focus:outline-none focus:border-indigo-500 ${
              task.done ? 'line-through text-gray-400' : 'text-gray-900 dark:text-white'
            }`}
            placeholder={`Task ${i + 1}...`}
            value={task.text}
            onChange={(e) => update(task.id, { text: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
              if (e.key === 'Backspace' && task.text === '' && tasks.length > 1) {
                e.preventDefault();
                remove(task.id);
              }
            }}
          />
          <button
            type="button"
            onClick={() => remove(task.id)}
            className="p-1 text-gray-300 dark:text-gray-600 hover:text-rose-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline pt-1"
      >
        <Plus className="w-3.5 h-3.5" />
        Add task
      </button>
    </div>
  );
};

const SundayRitual = () => {
  const { sundayRituals, saveSundayRitual } = useAppStore();
  const [currentSunday, setCurrentSunday] = useState(TODAY_SUNDAY);
  const [modal, setModal] = useState(null);

  const session = useMemo(
    () => ({ ...emptySession(), ...(sundayRituals[currentSunday] || {}) }),
    [sundayRituals, currentSunday]
  );

  const { streak, missed, total, rate, history } = useMemo(
    () => buildStreakData(sundayRituals),
    [sundayRituals]
  );

  const isCurrentWeek = currentSunday === TODAY_SUNDAY;
  const isFuture = currentSunday > TODAY_SUNDAY;

  const save = useCallback(
    async (patch) => {
      await saveSundayRitual(currentSunday, { ...session, ...patch, updatedAt: new Date().toISOString() });
    },
    [saveSundayRitual, currentSunday, session]
  );

  const markComplete = async () => {
    await save({ completedAt: session.completedAt ? null : new Date().toISOString() });
  };

  const handleMetaBlur = (field, value) => save({ [field]: value });

  const toggleDayTask = async (dayKey, taskId) => {
    if (isFuture) return;
    const updated = session[dayKey].map((t) => (t.id === taskId ? { ...t, done: !t.done } : t));
    await save({ [dayKey]: updated });
  };

  const openModal = (type) => {
    const draftMap = {
      wins: session.wins,
      lessons: session.lessons,
      stars: session.stars,
      work: session.work,
      personal: session.personal,
      wealth: session.wealth,
      relationships: session.relationships,
      monday: session.monday,
      tuesday: session.tuesday,
      wednesday: session.wednesday,
      thursday: session.thursday,
      fyf: session.fyf
    };
    setModal({ type, draft: draftMap[type] });
  };

  const closeModal = () => setModal(null);

  const saveModal = async () => {
    if (!modal) return;
    await save({ [modal.type]: modal.draft });
    closeModal();
  };

  const updateDraft = (val) => setModal((m) => ({ ...m, draft: val }));

  const bulletsFilled = (arr) => arr.filter((s) => s.trim()).length;
  const hasText = (s) => s && s.trim().length > 0;

  const modalConfig = {
    wins: { icon: <Gem className="w-4 h-4 text-amber-500" />, title: 'Diamond / Wins', hint: 'Your biggest wins this past week. Press Enter for another.' },
    lessons: { icon: <Layers className="w-4 h-4 text-blue-500" />, title: 'Rocks / Lessons', hint: 'What did you learn? What needs adjustment?' },
    stars: { icon: <Star className="w-4 h-4 text-emerald-500" />, title: 'Stars / Excited for...', hint: 'What are you genuinely looking forward to?' },
    work: { icon: <Briefcase className="w-4 h-4 text-indigo-500" />, title: 'Work Focus', hint: 'Your key professional priorities for this week.' },
    personal: { icon: <User className="w-4 h-4 text-teal-500" />, title: 'Personal Focus', hint: 'Health, habits, and personal growth priorities.' },
    wealth: { icon: <Wallet className="w-4 h-4 text-emerald-500" />, title: 'Wealth Focus', hint: 'Financial targets, savings, or budget discipline.' },
    relationships: { icon: <Heart className="w-4 h-4 text-rose-500" />, title: 'Relationships Focus', hint: 'Intentional time for family, friends, and collaborators.' },
    monday: { icon: <Calendar className="w-4 h-4 text-indigo-500" />, title: 'Monday Execution', hint: 'Define the concrete tasks for Monday.' },
    tuesday: { icon: <Calendar className="w-4 h-4 text-indigo-500" />, title: 'Tuesday Execution', hint: 'Define the concrete tasks for Tuesday.' },
    wednesday: { icon: <Calendar className="w-4 h-4 text-indigo-500" />, title: 'Wednesday Execution', hint: 'Define the concrete tasks for Wednesday.' },
    thursday: { icon: <Calendar className="w-4 h-4 text-indigo-500" />, title: 'Thursday Execution', hint: 'Define the concrete tasks for Thursday.' },
    fyf: { icon: <Target className="w-4 h-4 text-indigo-500" />, title: 'FYF End-of-Week Targets', hint: 'Measurable deliverables to close out the week.' }
  };

  const isBulletType = (t) => ['wins', 'lessons', 'stars'].includes(t);
  const isTaskType = (t) => ['monday', 'tuesday', 'wednesday', 'thursday'].includes(t);
  const isTextType = (t) => ['work', 'personal', 'wealth', 'relationships', 'fyf'].includes(t);

  const dotColors = { wins: 'bg-amber-500', lessons: 'bg-blue-500', stars: 'bg-emerald-500' };

  const weekNav = (dir) => {
    const next = addWeeks(currentSunday, dir);
    if (next > TODAY_SUNDAY) return;
    setCurrentSunday(next);
  };

  const executionDays = [
    { key: 'monday', short: 'MON', offset: 1, accent: 'bg-indigo-500' },
    { key: 'tuesday', short: 'TUE', offset: 2, accent: 'bg-emerald-500' },
    { key: 'wednesday', short: 'WED', offset: 3, accent: 'bg-amber-500' },
    { key: 'thursday', short: 'THU', offset: 4, accent: 'bg-rose-500' }
  ];

  return (
    <div className="sunday-ritual max-w-[1440px] mx-auto space-y-6 pb-10">
      {/* Studio Editorial Header */}
      <div className="bg-[#FCFBF8] dark:bg-[#121215] border border-gray-200/85 dark:border-white/[0.08] rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-widest text-gray-400">
              <span>Weekly Ritual</span>
              <span>·</span>
              <span>Week of {formatDisplay(currentSunday)}</span>
            </div>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              Sunday Review & Plan
            </h1>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Compact Stats Pill */}
            <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-xl bg-gray-100/80 dark:bg-[#1A1A1D] text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold">
                <Flame className="w-3.5 h-3.5" />
                {streak}w streak
              </span>
              <span className="text-gray-300 dark:text-white/15">|</span>
              <span className="text-gray-700 dark:text-gray-300 font-mono">{total} done</span>
              <span className="text-gray-300 dark:text-white/15">|</span>
              <span className="text-gray-500 dark:text-gray-400 font-mono">{rate}% rate</span>
            </div>

            {/* Week Switcher */}
            <div className="inline-flex items-center bg-gray-100/80 dark:bg-[#1A1A1D] rounded-xl p-0.5 border border-gray-200/60 dark:border-white/[0.06]">
              <button
                onClick={() => weekNav(-1)}
                className="p-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-[#121215] transition"
                title="Previous week"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-xs font-semibold text-gray-900 dark:text-white min-w-[104px] text-center">
                {formatDisplay(currentSunday)}
              </span>
              <button
                onClick={() => weekNav(1)}
                disabled={isCurrentWeek}
                className={`p-2 rounded-lg transition ${
                  isCurrentWeek
                    ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-[#121215]'
                }`}
                title="Next week"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Complete Pill */}
            {session.completedAt ? (
              <button
                onClick={() => isCurrentWeek && markComplete()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 text-xs font-semibold"
                title={isCurrentWeek ? 'Click to undo completion' : 'Completed'}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>Reviewed</span>
              </button>
            ) : (
              isCurrentWeek && (
                <button
                  onClick={markComplete}
                  className="px-4 py-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-semibold hover:opacity-90 transition"
                >
                  Mark Reviewed
                </button>
              )
            )}
          </div>
        </div>

        {/* Inline Editorial Prompts (Craft / Atomic Paper Style) */}
        <div className="mt-5 pt-4 border-t border-gray-200/70 dark:border-white/[0.06] grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 shrink-0">
              Monthly Goal
            </span>
            <input
              defaultValue={session.monthlyGoal}
              key={currentSunday + '-mg'}
              onBlur={(e) => handleMetaBlur('monthlyGoal', e.target.value)}
              disabled={isFuture}
              placeholder="Write your single focal target this month..."
              className="flex-1 bg-transparent border-b border-dashed border-gray-300 dark:border-white/[0.15] focus:border-indigo-500 pb-1 text-sm font-medium text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none disabled:opacity-50"
            />
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 shrink-0">
              Magic Habits
            </span>
            <input
              defaultValue={session.magicHabits}
              key={currentSunday + '-mh'}
              onBlur={(e) => handleMetaBlur('magicHabits', e.target.value)}
              disabled={isFuture}
              placeholder="e.g. Deep work · Lift · Read 20 pages"
              className="flex-1 bg-transparent border-b border-dashed border-gray-300 dark:border-white/[0.15] focus:border-indigo-500 pb-1 text-sm font-medium text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>
      </div>

      {/* Section 1: Review / Preview */}
      <SectionLabel
        icon={<Search className="w-3.5 h-3.5" />}
        label="Review & Preview"
        hint="Reflect honestly before planning"
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <PaperCard onClick={() => !isFuture && openModal('wins')}>
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
              <Gem className="w-4 h-4 text-amber-500" />
              Diamond / Wins
            </span>
            <span className="text-[11px] text-gray-400 group-hover:text-indigo-500 transition">
              {isFuture ? <Lock className="w-3.5 h-3.5" /> : 'Edit'}
            </span>
          </div>
          <ul className="space-y-2 min-h-[68px] mb-3">
            {session.wins
              .filter((w) => w.trim())
              .slice(0, 3)
              .map((w, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span>{w}</span>
                </li>
              ))}
            {!session.wins.some((w) => w.trim()) && (
              <li className="text-sm text-gray-400 italic">Capture your wins this week...</li>
            )}
          </ul>
          <div className="pt-3 border-t border-gray-200/70 dark:border-white/[0.06]">
            <FillPips filled={bulletsFilled(session.wins)} total={session.wins.length} color="bg-amber-500" />
          </div>
        </PaperCard>

        <PaperCard onClick={() => !isFuture && openModal('lessons')}>
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
              <Layers className="w-4 h-4 text-blue-500" />
              Rocks / Lessons
            </span>
            <span className="text-[11px] text-gray-400 group-hover:text-indigo-500 transition">
              {isFuture ? <Lock className="w-3.5 h-3.5" /> : 'Edit'}
            </span>
          </div>
          <ul className="space-y-2 min-h-[68px] mb-3">
            {session.lessons
              .filter((l) => l.trim())
              .slice(0, 3)
              .map((l, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                  <span>{l}</span>
                </li>
              ))}
            {!session.lessons.some((l) => l.trim()) && (
              <li className="text-sm text-gray-400 italic">Note what friction taught you...</li>
            )}
          </ul>
          <div className="pt-3 border-t border-gray-200/70 dark:border-white/[0.06]">
            <FillPips filled={bulletsFilled(session.lessons)} total={session.lessons.length} color="bg-blue-500" />
          </div>
        </PaperCard>

        <PaperCard onClick={() => !isFuture && openModal('stars')}>
          <div className="flex items-center justify-between mb-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
              <Star className="w-4 h-4 text-emerald-500" />
              Excited For
            </span>
            <span className="text-[11px] text-gray-400 group-hover:text-indigo-500 transition">
              {isFuture ? <Lock className="w-3.5 h-3.5" /> : 'Edit'}
            </span>
          </div>
          <ul className="space-y-2 min-h-[68px] mb-3">
            {session.stars
              .filter((s) => s.trim())
              .slice(0, 3)
              .map((s, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>{s}</span>
                </li>
              ))}
            {!session.stars.some((s) => s.trim()) && (
              <li className="text-sm text-gray-400 italic">List what energizes you next...</li>
            )}
          </ul>
          <div className="pt-3 border-t border-gray-200/70 dark:border-white/[0.06]">
            <FillPips filled={bulletsFilled(session.stars)} total={session.stars.length} color="bg-emerald-500" />
          </div>
        </PaperCard>
      </div>

      {/* Section 2: Stacked Black-Spine Weekly Execution + Right Focus Pillars */}
      <SectionLabel
        icon={<Zap className="w-3.5 h-3.5" />}
        label="Weekly Execution & Life Pillars"
        hint="Click any task circle to toggle · click day row to edit"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Stacked Left Dark-Spine Weekly Execution Card (Image 4 Left Pattern) */}
        <div className="lg:col-span-8 bg-white dark:bg-[#121215] border border-gray-200/85 dark:border-white/[0.08] rounded-2xl overflow-hidden shadow-xs divide-y divide-gray-100 dark:divide-white/[0.06]">
          {executionDays.map(({ key, short, offset, accent }) => {
            const tasks = (session[key] || []).filter((t) => t.text.trim());
            const doneCount = tasks.filter((t) => t.done).length;
            const { dayNum } = addDays(currentSunday, offset);

            return (
              <div key={key} className="flex items-stretch min-h-[78px]">
                {/* Iconic High-Contrast Dark Spine */}
                <button
                  type="button"
                  onClick={() => !isFuture && openModal(key)}
                  className="w-20 shrink-0 bg-[#101218] dark:bg-black text-white flex flex-col items-center justify-center py-3 px-2 hover:bg-[#1E1E22] transition text-center border-b border-white/[0.08]"
                >
                  <span className="text-[10px] font-semibold tracking-widest text-gray-400">
                    {short}
                  </span>
                  <span className="text-xl font-bold leading-tight mt-0.5">{dayNum}</span>
                  {tasks.length > 0 && (
                    <span className="text-[10px] font-mono text-gray-400 mt-1">
                      {doneCount}/{tasks.length}
                    </span>
                  )}
                </button>

                {/* Crisp White Hairline Task Rows */}
                <div className="flex-1 px-4 py-3 flex flex-col justify-center">
                  {tasks.length > 0 ? (
                    <div className="space-y-2">
                      {tasks.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center gap-3 group/row"
                        >
                          <div className={`w-1 h-4 rounded-full ${accent} shrink-0`} />
                          <button
                            type="button"
                            onClick={() => toggleDayTask(key, t.id)}
                            className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center shrink-0 transition ${
                              t.done
                                ? 'bg-emerald-500 border-emerald-500 text-white'
                                : 'border-gray-300 dark:border-gray-600 hover:border-indigo-500'
                            }`}
                          >
                            {t.done && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                          </button>
                          <span
                            onClick={() => !isFuture && openModal(key)}
                            className={`text-sm flex-1 cursor-pointer ${
                              t.done
                                ? 'line-through text-gray-400'
                                : 'text-gray-800 dark:text-gray-200'
                            }`}
                          >
                            {t.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => !isFuture && openModal(key)}
                      className="text-left text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 italic flex items-center gap-2"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Plan {key} tasks...</span>
                    </button>
                  )}
                </div>

                {!isFuture && (
                  <button
                    type="button"
                    onClick={() => openModal(key)}
                    className="px-4 text-xs font-medium text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition shrink-0"
                  >
                    Edit
                  </button>
                )}
              </div>
            );
          })}

          {/* FYF End-of-Week Spine Row */}
          <div className="flex items-stretch min-h-[78px]">
            <button
              type="button"
              onClick={() => !isFuture && openModal('fyf')}
              className="w-20 shrink-0 bg-indigo-950 dark:bg-[#141418] text-white flex flex-col items-center justify-center py-3 px-2 hover:bg-indigo-900 transition text-center"
            >
              <span className="text-[10px] font-semibold tracking-widest text-indigo-300">FYF</span>
              <Target className="w-4 h-4 mt-1 text-indigo-200" />
            </button>
            <div
              onClick={() => !isFuture && openModal('fyf')}
              className="flex-1 px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50/70 dark:hover:bg-white/[0.02] transition"
            >
              {hasText(session.fyf) ? (
                <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed">{session.fyf}</p>
              ) : (
                <span className="text-sm text-gray-400 italic">
                  Set measurable end-of-week targets...
                </span>
              )}
              {!isFuture && <span className="text-xs font-medium text-gray-400 ml-4 shrink-0">Edit</span>}
            </div>
          </div>
        </div>

        {/* Right Focus Pillars (Work, Personal, Wealth, Relationships) */}
        <div className="lg:col-span-4 space-y-3">
          {[
            { key: 'work', icon: <Briefcase className="w-4 h-4 text-indigo-500" />, label: 'Work Focus', bar: 'bg-indigo-500', empty: 'Set top work outcome...' },
            { key: 'personal', icon: <User className="w-4 h-4 text-teal-500" />, label: 'Personal Focus', bar: 'bg-teal-500', empty: 'Health & habit commitment...' },
            { key: 'wealth', icon: <Wallet className="w-4 h-4 text-emerald-500" />, label: 'Wealth Focus', bar: 'bg-emerald-500', empty: 'Financial focus this week...' },
            { key: 'relationships', icon: <Heart className="w-4 h-4 text-rose-500" />, label: 'Relationships', bar: 'bg-rose-500', empty: 'People to connect with...' }
          ].map(({ key, icon, label, bar, empty }) => (
            <PaperCard
              key={key}
              onClick={() => !isFuture && openModal(key)}
              className="p-4 relative overflow-hidden"
            >
              <div className={`absolute top-0 left-0 right-0 h-0.5 ${bar}`} />
              <div className="flex items-center justify-between mb-1.5">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {icon}
                  {label}
                </span>
                <span className="text-[11px] text-gray-400 group-hover:text-indigo-500">
                  {isFuture ? <Lock className="w-3 h-3" /> : 'Edit'}
                </span>
              </div>
              {hasText(session[key]) ? (
                <p className="text-sm text-gray-800 dark:text-gray-200 line-clamp-3 leading-relaxed">
                  {session[key]}
                </p>
              ) : (
                <p className="text-xs text-gray-400 italic">{empty}</p>
              )}
            </PaperCard>
          ))}
        </div>
      </div>

      {/* Section 3: Compact 26-Week Ritual Matrix (Image 1 Right Heatmap Style) */}
      <div className="bg-[#FCFBF8] dark:bg-[#121215] border border-gray-200/85 dark:border-white/[0.08] rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500" />
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              26-Week Review History
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-500" /> Reviewed ({total})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-rose-300 dark:bg-rose-500/40" /> Missed ({missed})
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {history.map((h) => {
            const isSelected = h.date === currentSunday;
            const isFut = h.date > TODAY_SUNDAY;
            return (
              <button
                key={h.date}
                onClick={() => setCurrentSunday(h.date)}
                title={`${formatDisplay(h.date)}${h.completed ? ' — Reviewed' : isFut ? '' : ' — Missed'}`}
                className={`w-7 h-7 rounded-lg transition-all flex items-center justify-center text-[10px] font-mono ${
                  isFut
                    ? 'bg-gray-100 dark:bg-white/[0.04] text-gray-400'
                    : h.completed
                    ? 'bg-emerald-500 text-white'
                    : 'bg-gray-200/80 dark:bg-white/[0.08] text-gray-500 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-white/[0.14]'
                } ${isSelected ? 'ring-2 ring-offset-2 ring-gray-900 dark:ring-white ring-offset-[#FCFBF8] dark:ring-offset-[#121215]' : ''}`}
              >
                {new Date(h.date + 'T12:00:00').getDate()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Edit Modal */}
      {modal && (
        <Modal
          open={!!modal}
          icon={modalConfig[modal.type]?.icon}
          title={modalConfig[modal.type]?.title}
          onClose={closeModal}
          onSave={saveModal}
        >
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
            {modalConfig[modal.type]?.hint}
          </p>

          {isBulletType(modal.type) && (
            <BulletEditor
              items={modal.draft}
              onChange={updateDraft}
              placeholder={
                modal.type === 'wins'
                  ? 'Add a win...'
                  : modal.type === 'lessons'
                  ? 'Add a lesson...'
                  : 'Add something you are excited for...'
              }
              dotColor={dotColors[modal.type]}
            />
          )}

          {isTaskType(modal.type) && (
            <TaskEditor tasks={modal.draft} onChange={updateDraft} />
          )}

          {isTextType(modal.type) && (
            <textarea
              autoFocus
              className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/[0.1] rounded-xl px-3.5 py-3 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-indigo-500 resize-none h-36"
              placeholder="Write clearly and concisely..."
              value={modal.draft}
              onChange={(e) => updateDraft(e.target.value)}
            />
          )}
        </Modal>
      )}
    </div>
  );
};

export default SundayRitual;
