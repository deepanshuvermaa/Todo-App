import React from 'react';
import { Flame, Dumbbell, Wheat, Droplet, Utensils } from 'lucide-react';

const MealStats = ({ stats }) => {
  const getMacroPercentage = (value, goal) => Math.min(Math.round((value / (goal || 1)) * 100), 100);
  const calPct = Math.min(Math.round((stats.totalCalories / (stats.calorieGoal || 2000)) * 100), 100);

  return (
    <div className="life-panel overflow-hidden grid grid-cols-2 md:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-zinc-200/80 dark:divide-white/[0.07] mb-6">
      <div className="px-4 py-3.5 space-y-1.5 col-span-2 md:col-span-1">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">Calories</span>
          <Flame className="w-3.5 h-3.5 text-[#EA580C]" />
        </div>
        <div className="text-xl font-semibold font-mono text-zinc-900 dark:text-white">
          {stats.totalCalories}
        </div>
        <div className="h-1 bg-zinc-100 dark:bg-white/[0.07] rounded-full overflow-hidden">
          <div className="h-full bg-[#EA580C] rounded-full" style={{ width: `${calPct}%` }} />
        </div>
      </div>

      <div className="px-4 py-3.5 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">Protein</span>
          <Dumbbell className="w-3.5 h-3.5 text-emerald-500" />
        </div>
        <div className="text-xl font-semibold font-mono text-zinc-900 dark:text-white">{stats.totalProtein}g</div>
        <div className="text-[10.5px] font-mono text-zinc-400">{getMacroPercentage(stats.totalProtein, stats.proteinGoal)}%</div>
      </div>

      <div className="px-4 py-3.5 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">Carbs</span>
          <Wheat className="w-3.5 h-3.5 text-amber-500" />
        </div>
        <div className="text-xl font-semibold font-mono text-zinc-900 dark:text-white">{stats.totalCarbs}g</div>
        <div className="text-[10.5px] font-mono text-zinc-400">{getMacroPercentage(stats.totalCarbs, stats.carbGoal)}%</div>
      </div>

      <div className="px-4 py-3.5 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">Fat</span>
          <Droplet className="w-3.5 h-3.5 text-rose-500" />
        </div>
        <div className="text-xl font-semibold font-mono text-zinc-900 dark:text-white">{stats.totalFat}g</div>
        <div className="text-[10.5px] font-mono text-zinc-400">{getMacroPercentage(stats.totalFat, stats.fatGoal)}%</div>
      </div>

      <div className="px-4 py-3.5 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">Meals Today</span>
          <Utensils className="w-3.5 h-3.5 text-zinc-400" />
        </div>
        <div className="text-xl font-semibold font-mono text-zinc-900 dark:text-white">{stats.mealCount}</div>
        <div className="text-[10px] font-mono text-zinc-400">
          {stats.mealsByType.breakfast}B · {stats.mealsByType.lunch}L · {stats.mealsByType.dinner}D
        </div>
      </div>

      <div className="px-4 py-3.5 space-y-1">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400">7d Avg</span>
        <div className="text-xl font-semibold font-mono text-zinc-900 dark:text-white">
          {stats.weeklyAvgCalories}
        </div>
        <div className="text-[10px] font-mono text-zinc-400">kcal / day</div>
      </div>
    </div>
  );
};

export default MealStats;
