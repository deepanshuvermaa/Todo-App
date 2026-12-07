import React from 'react';

const TaskMetrics = ({ metrics }) => {
  return (
    <div className="life-panel overflow-hidden grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-zinc-200/80 dark:divide-white/[0.07] mb-4">
      <div className="px-4 py-3 space-y-1">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">Total Tasks</div>
        <div className="text-2xl font-semibold font-mono text-zinc-900 dark:text-white">{metrics.total}</div>
      </div>

      <div className="px-4 py-3 space-y-1">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">Completed</div>
        <div className="text-2xl font-semibold font-mono text-emerald-600 dark:text-emerald-400">{metrics.completed}</div>
      </div>

      <div className="px-4 py-3 space-y-1">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">Pending</div>
        <div className="text-2xl font-semibold font-mono text-[#EA580C]">{metrics.pending}</div>
      </div>

      <div className="px-4 py-3 space-y-1.5">
        <div className="flex items-baseline justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">Completion</span>
          <span className="text-sm font-semibold font-mono text-zinc-900 dark:text-white">{metrics.completionRate}%</span>
        </div>
        <div className="h-1.5 bg-zinc-100 dark:bg-white/[0.07] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#EA580C] rounded-full transition-all duration-300"
            style={{ width: `${metrics.completionRate}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default TaskMetrics;
