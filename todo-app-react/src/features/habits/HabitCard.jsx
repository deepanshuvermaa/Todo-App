import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  TrendingUp,
  BookOpen,
  Brain,
  Users,
  Palette,
  DollarSign,
  Star,
  Target,
  Dumbbell,
  PenLine,
  Droplets,
  Utensils,
  Moon,
  Pill,
  Ban,
  Smartphone,
  Flame,
  Check,
  Clock,
  Pencil,
  Trash2
} from 'lucide-react';

const HABIT_ICONS = {
  health: Activity,
  fitness: Dumbbell,
  run: Activity,
  productivity: TrendingUp,
  learning: BookOpen,
  book: BookOpen,
  write: PenLine,
  mindfulness: Brain,
  water: Droplets,
  meal: Utensils,
  sleep: Moon,
  social: Users,
  creativity: Palette,
  finance: DollarSign,
  pill: Pill,
  no: Ban,
  phone: Smartphone,
  other: Star
};

function buildHeatmapColumns(history = {}, weeks = 12) {
  const today = new Date();
  const todayDay = today.getDay();
  const cols = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const diffDays = w * 7 + (todayDay - d);
      const dt = new Date(today);
      dt.setDate(today.getDate() - diffDays);
      const dateStr = dt.toISOString().split('T')[0];
      col.push({
        dateStr,
        done: !!history[dateStr],
        isFuture: dt > today
      });
    }
    cols.push(col);
  }
  return cols;
}

const HabitCard = ({
  habit,
  history = {},
  viewMode,
  onToggleToday,
  onToggleDate,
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

  const renderHabitIcon = (category, iconKey, size = 'w-4 h-4') => {
    const Icon = HABIT_ICONS[iconKey] || HABIT_ICONS[category] || Target;
    return <Icon className={`${size} text-orange-600 dark:text-orange-400`} />;
  };

  const heatmapCols = buildHeatmapColumns(history, 12);
  const todayStr = new Date().toISOString().split('T')[0];

  if (viewMode === 'list') {
    return (
      <motion.div
        whileHover={{ y: -1 }}
        onClick={onClick}
        className="bg-[#FCFBF8] dark:bg-[#121215] border border-gray-200/85 dark:border-white/[0.08] rounded-2xl p-4 cursor-pointer flex items-center justify-between gap-4 shadow-xs hover:border-gray-300 dark:hover:border-white/[0.16] transition"
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleToday();
            }}
            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
              habit.completedToday
                ? 'bg-orange-500 border-orange-500 text-white'
                : 'border-gray-300 dark:border-gray-600 hover:border-orange-500'
            }`}
          >
            {habit.completedToday && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
          </button>

          <div className="min-w-0">
            <h3 className="font-semibold text-[15px] text-gray-900 dark:text-white truncate">
              {habit.name}
            </h3>
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              <span>{getFrequencyText(habit.frequency)}</span>
              {habit.reminder && (
                <>
                  <span>·</span>
                  <span>{habit.reminder}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <div className="text-right">
            <div className="text-sm font-bold font-mono text-gray-900 dark:text-white">
              {habit.totalDays || 0} reps
            </div>
            <div className="text-[11px] text-orange-600 dark:text-orange-400 font-medium">
              {habit.currentStreak}d streak
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.06]"
              title="Edit"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  // Atomic Editorial Habit Card with 12-Week Dot Matrix Heatmap (Image 1 Right)
  return (
    <motion.div
      whileHover={{ y: -2 }}
      onClick={onClick}
      className={`bg-[#FCFBF8] dark:bg-[#121215] border rounded-2xl p-5 cursor-pointer flex flex-col justify-between shadow-xs transition group ${
        habit.completedToday
          ? 'border-orange-300/90 dark:border-orange-500/40'
          : 'border-gray-200/85 dark:border-white/[0.08] hover:border-gray-300 dark:hover:border-white/[0.16]'
      }`}
    >
      {/* Top Commitment Statement Row */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
            <span className="p-1.5 rounded-lg bg-orange-50 dark:bg-orange-500/15">
              {renderHabitIcon(habit.category, habit.icon)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {getFrequencyText(habit.frequency)}
              {habit.reminder ? ` at ${habit.reminder}` : ''}
            </span>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleToday();
            }}
            aria-label="Toggle today"
            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition ${
              habit.completedToday
                ? 'bg-orange-500 border-orange-500 text-white shadow-xs'
                : 'border-gray-300 dark:border-gray-600 hover:border-orange-500'
            }`}
          >
            {habit.completedToday && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
          </button>
        </div>

        <h3 className="mt-3.5 text-[22px] font-editorial tracking-tight text-zinc-900 dark:text-white leading-snug">
          I will{' '}
          <span className="underline decoration-[#EA580C]/60 underline-offset-4">
            {habit.name}
          </span>
          ,{' '}
          <span className="italic text-zinc-600 dark:text-zinc-300">
            {getFrequencyText(habit.frequency).toLowerCase()}
            {habit.reminder ? ` at ${habit.reminder}` : ''}
          </span>
        </h3>
        {habit.description && (
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
            {habit.description}
          </p>
        )}
      </div>

      {/* Total Repetitions + 12-Week Square Matrix Heatmap */}
      <div className="mt-4 pt-3.5 border-t border-gray-200/70 dark:border-white/[0.06] bg-white dark:bg-[#18181B] rounded-xl p-3.5 border border-gray-100 dark:border-white/[0.05]">
        <div className="flex items-baseline justify-between mb-2.5">
          <div>
            <div className="text-[11px] font-medium text-gray-400">Total repetitions</div>
            <div className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white leading-none mt-0.5">
              {habit.totalDays || 0}
            </div>
          </div>
          <div className="text-right">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
              <Flame className="w-3.5 h-3.5" />
              {habit.currentStreak}d
            </span>
            <div className="text-[10px] font-mono text-gray-400 mt-0.5">
              {habit.completionRate}% (30d)
            </div>
          </div>
        </div>

        {/* 12x7 GitHub/Atomic Square Matrix */}
        <div className="grid grid-cols-12 gap-1" onClick={(e) => e.stopPropagation()}>
          {heatmapCols.map((col, ci) => (
            <div key={ci} className="grid grid-rows-7 gap-1">
              {col.map((cell) => {
                const isToday = cell.dateStr === todayStr;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    disabled={cell.isFuture}
                    onClick={() => !cell.isFuture && onToggleDate && onToggleDate(cell.dateStr)}
                    title={cell.dateStr}
                    className={`w-full aspect-square rounded-[3px] transition ${
                      cell.isFuture
                        ? 'bg-transparent'
                        : cell.done
                        ? 'bg-orange-500 hover:bg-orange-600'
                        : 'bg-gray-200/75 dark:bg-white/[0.08] hover:bg-gray-300 dark:hover:bg-white/[0.15]'
                    } ${isToday ? 'ring-1 ring-gray-900 dark:ring-white' : ''}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Subtle Footer Actions */}
      <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
        <span>Best streak: {habit.bestStreak}d</span>
        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="p-1.5 hover:text-indigo-600 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.06]"
            title="Edit"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-1.5 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10"
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default HabitCard;
