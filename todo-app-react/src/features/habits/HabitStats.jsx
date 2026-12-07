import React from 'react';
import { Flame, CheckCircle2, Layers, TrendingUp, Award } from 'lucide-react';

const HabitStats = ({ stats }) => {
  const metrics = [
    {
      label: 'Active Habits',
      value: stats.totalHabits,
      Icon: Layers,
      accent: 'text-zinc-500 dark:text-zinc-400'
    },
    {
      label: 'Done Today',
      value: stats.activeToday,
      Icon: CheckCircle2,
      accent: 'text-emerald-600 dark:text-emerald-400'
    },
    {
      label: '30d Consistency',
      value: `${stats.avgCompletionRate}%`,
      Icon: TrendingUp,
      accent: 'text-zinc-700 dark:text-zinc-200',
      progress: stats.avgCompletionRate
    },
    {
      label: 'Total Streaks',
      value: `${stats.totalStreakDays}d`,
      Icon: Flame,
      accent: 'text-[#EA580C]'
    },
    {
      label: 'Day Status',
      value: stats.perfectToday ? 'Complete' : stats.activeToday > 0 ? 'In Motion' : 'Ready',
      Icon: Award,
      accent: stats.perfectToday ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-500 dark:text-zinc-400'
    }
  ];

  return (
    <div className="life-panel overflow-hidden grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-zinc-200/80 dark:divide-white/[0.07]">
      {metrics.map((m) => {
        const Icon = m.Icon;
        return (
          <div key={m.label} className="px-4 py-3.5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                {m.label}
              </span>
              <Icon className={`w-3.5 h-3.5 ${m.accent}`} strokeWidth={1.9} />
            </div>
            <div className="text-2xl font-semibold font-mono tracking-tight text-zinc-900 dark:text-white">
              {m.value}
            </div>
            {typeof m.progress === 'number' && (
              <div className="h-1 bg-zinc-100 dark:bg-white/[0.06] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#EA580C] rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, m.progress)}%` }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default HabitStats;
