import React from 'react';
import { Wallet, Receipt, Calendar, TrendingUp } from 'lucide-react';

const ExpenseStats = ({ stats }) => {
  const categoryColors = {
    'Food & Dining': 'bg-orange-500',
    Food: 'bg-orange-500',
    Transportation: 'bg-sky-500',
    Transport: 'bg-sky-500',
    Shopping: 'bg-amber-500',
    Entertainment: 'bg-rose-500',
    'Bills & Utilities': 'bg-zinc-500',
    Bills: 'bg-zinc-500',
    Healthcare: 'bg-emerald-500',
    Health: 'bg-emerald-500',
    Education: 'bg-indigo-500',
    Travel: 'bg-teal-500',
    'Personal Care': 'bg-fuchsia-500',
    Other: 'bg-zinc-400'
  };

  const topCategories = Object.entries(stats.byCategory || {})
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const cards = [
    { label: 'Total Spent', value: `₹${stats.total.toFixed(2)}`, Icon: Wallet, accent: 'text-[#EA580C]' },
    { label: 'Transactions', value: stats.count, Icon: Receipt, accent: 'text-zinc-500 dark:text-zinc-400' },
    { label: 'Daily Burn', value: `₹${stats.dailyAverage.toFixed(2)}`, Icon: Calendar, accent: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Largest Entry', value: `₹${stats.largestExpense.toFixed(2)}`, Icon: TrendingUp, accent: 'text-zinc-500 dark:text-zinc-400' }
  ];

  return (
    <div className="space-y-4">
      <div className="life-panel overflow-hidden grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-zinc-200/80 dark:divide-white/[0.07]">
        {cards.map(({ label, value, Icon, accent }) => (
          <div key={label} className="px-4 py-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
                {label}
              </span>
              <Icon className={`w-3.5 h-3.5 ${accent}`} strokeWidth={1.9} />
            </div>
            <div className="text-2xl font-semibold font-mono tracking-tight text-zinc-900 dark:text-white">
              {value}
            </div>
          </div>
        ))}
      </div>

      {topCategories.length > 0 && (
        <div className="life-panel p-4 sm:p-5 space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">
            Top Spend Allocation
          </div>
          <div className="space-y-2.5">
            {topCategories.map(([cat, amount]) => {
              const pct = stats.total > 0 ? Math.round((amount / stats.total) * 100) : 0;
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">{cat}</span>
                    <span className="font-mono text-zinc-600 dark:text-zinc-300">
                      ₹{amount.toFixed(0)} · {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-zinc-100 dark:bg-white/[0.07] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${categoryColors[cat] || 'bg-zinc-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpenseStats;
