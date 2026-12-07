import React from 'react';
import { BookOpen, Flame, PenLine, Smile, Heart, Trophy } from 'lucide-react';

const JournalStats = ({ stats }) => {
  const cells = [
    { label: 'Entries', value: stats.totalEntries, Icon: BookOpen, accent: 'text-zinc-500 dark:text-zinc-400' },
    { label: 'Streak', value: `${stats.currentStreak}d`, Icon: Flame, accent: 'text-[#EA580C]' },
    { label: 'Avg Words', value: stats.avgWords, Icon: PenLine, accent: 'text-zinc-500 dark:text-zinc-400' },
    { label: 'Tone', value: stats.dominantMood || 'Neutral', Icon: Smile, accent: 'text-emerald-600 dark:text-emerald-400', capitalize: true },
    { label: 'Gratitude', value: stats.gratitudeItems || 0, Icon: Heart, accent: 'text-rose-500' },
    { label: 'Total Words', value: stats.totalWords || 0, Icon: Trophy, accent: 'text-zinc-500 dark:text-zinc-400' }
  ];

  return (
    <div className="life-panel overflow-hidden grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-zinc-200/80 dark:divide-white/[0.07]">
      {cells.map(({ label, value, Icon, accent, capitalize }) => (
        <div key={label} className="px-4 py-3.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
              {label}
            </span>
            <Icon className={`w-3.5 h-3.5 ${accent}`} strokeWidth={1.9} />
          </div>
          <div className={`text-xl font-semibold font-mono tracking-tight text-zinc-900 dark:text-white ${capitalize ? 'capitalize font-sans text-lg' : ''}`}>
            {value}
          </div>
        </div>
      ))}
    </div>
  );
};

export default JournalStats;
