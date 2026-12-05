import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import MealForm from './MealForm';
import MealCard from './MealCard';
import MealCalendar from './MealCalendar';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Sunrise,
  Sun,
  Moon,
  Coffee,
  Search,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Copy
} from 'lucide-react';

const MEAL_GROUPS = [
  { key: 'breakfast', label: 'Breakfasts', Icon: Sunrise, badgeBg: 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  { key: 'lunch', label: 'Lunch', Icon: Sun, badgeBg: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  { key: 'dinner', label: 'Dinner', Icon: Moon, badgeBg: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400' },
  { key: 'snack', label: 'Snacks', Icon: Coffee, badgeBg: 'bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400' }
];

const MealTracker = () => {
  const { meals, addMeal, updateMeal, deleteMeal } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [defaultMealType, setDefaultMealType] = useState('lunch');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [viewMode, setViewMode] = useState('today'); // today, week, calendar
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmState, setConfirmState] = useState(null);

  const todayStr = new Date().toISOString().split('T')[0];

  // Build 7-day strip centered around selectedDate's week (Mon..Sun)
  const weekDays = useMemo(() => {
    const sel = new Date(selectedDate + 'T12:00:00');
    const day = sel.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const monday = new Date(sel);
    monday.setDate(sel.getDate() + mondayOffset);
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      return {
        dateStr,
        letter: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        num: d.getDate(),
        isToday: dateStr === todayStr,
        isSelected: dateStr === selectedDate
      };
    });
  }, [selectedDate, todayStr]);

  const weekSpanLabel = useMemo(() => {
    if (weekDays.length < 7) return '';
    const first = new Date(weekDays[0].dateStr + 'T12:00:00');
    const last = new Date(weekDays[6].dateStr + 'T12:00:00');
    const fmt = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${fmt(first)} - ${fmt(last)}`;
  }, [weekDays]);

  const filteredMeals = useMemo(() => {
    let filtered = [...meals];

    if (viewMode === 'today') {
      filtered = filtered.filter((meal) => meal.date === selectedDate);
    } else if (viewMode === 'week') {
      const weekSet = new Set(weekDays.map((w) => w.dateStr));
      filtered = filtered.filter((meal) => weekSet.has(meal.date));
    }

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (meal) =>
          (meal.name || '').toLowerCase().includes(q) ||
          meal.ingredients?.some((ing) => ing.toLowerCase().includes(q))
      );
    }

    return filtered.sort((a, b) => {
      if (a.date === b.date) {
        const typeOrder = { breakfast: 0, lunch: 1, dinner: 2, snack: 3 };
        return (typeOrder[a.type] || 99) - (typeOrder[b.type] || 99);
      }
      return new Date(b.date) - new Date(a.date);
    });
  }, [meals, selectedDate, viewMode, searchTerm, weekDays]);

  const dailyStats = useMemo(() => {
    const todayMeals = meals.filter((meal) => meal.date === selectedDate);
    return {
      totalCalories: todayMeals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0),
      totalProtein: todayMeals.reduce((sum, m) => sum + (Number(m.protein) || 0), 0),
      totalCarbs: todayMeals.reduce((sum, m) => sum + (Number(m.carbs) || 0), 0),
      totalFat: todayMeals.reduce((sum, m) => sum + (Number(m.fat) || 0), 0),
      mealCount: todayMeals.length,
      calorieGoal: 2000,
      proteinGoal: 50,
      carbGoal: 250,
      fatGoal: 65
    };
  }, [meals, selectedDate]);

  const handleSaveMeal = async (mealData) => {
    if (editingMeal) {
      await updateMeal(editingMeal.id, mealData);
      setEditingMeal(null);
    } else {
      await addMeal(mealData);
    }
    setShowForm(false);
  };

  const handleDeleteMeal = (id) => {
    setConfirmState({
      message: 'Delete this meal?',
      detail: 'This meal entry will be permanently deleted.',
      confirmLabel: 'Delete Meal',
      danger: true,
      onConfirm: () => deleteMeal(id)
    });
  };

  const shiftWeek = (days) => {
    const d = new Date(selectedDate + 'T12:00:00');
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  return (
    <div className="meal-tracker max-w-[1440px] mx-auto space-y-6 pb-10">
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />

      {/* Clean Meal Plan Header (Image 5) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Meal plan
          </h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <button onClick={() => shiftWeek(-7)} className="p-0.5 hover:text-gray-900 dark:hover:text-white">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-medium">{weekSpanLabel}</span>
            <button onClick={() => shiftWeek(7)} className="p-0.5 hover:text-gray-900 dark:hover:text-white">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex bg-white dark:bg-[#12151E] border border-gray-200/80 dark:border-white/[0.08] rounded-xl p-1 shadow-xs">
            {[
              { id: 'today', label: 'Day' },
              { id: 'week', label: 'Week' },
              { id: 'calendar', label: 'Calendar' }
            ].map((mode) => (
              <button
                key={mode.id}
                onClick={() => setViewMode(mode.id)}
                className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold transition ${
                  viewMode === mode.id
                    ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-xs'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              setEditingMeal(null);
              setDefaultMealType('lunch');
              setShowForm(true);
            }}
            className="btn-primary inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Log Meal</span>
          </button>
        </div>
      </div>

      {/* 7-Day Horizontal Strip + Compact Macro Bar */}
      {viewMode !== 'calendar' && (
        <div className="space-y-4">
          <div className="grid grid-cols-7 gap-2 bg-[#EFEFF1] dark:bg-[#151822] p-1.5 rounded-2xl border border-gray-200/60 dark:border-white/[0.06]">
            {weekDays.map((day) => (
              <button
                key={day.dateStr}
                onClick={() => setSelectedDate(day.dateStr)}
                className={`py-2.5 rounded-xl flex flex-col items-center justify-center transition ${
                  day.isSelected
                    ? 'bg-white dark:bg-[#1F2433] shadow-sm text-gray-900 dark:text-white'
                    : 'text-gray-500 dark:text-gray-400 hover:bg-white/60 dark:hover:bg-white/[0.05]'
                }`}
              >
                <span className="text-[11px] font-medium uppercase">{day.letter}</span>
                <span className="text-sm font-bold mt-0.5">{day.num}</span>
              </button>
            ))}
          </div>

          {/* Slim Macro Strip */}
          <div className="bg-white dark:bg-[#12151E] border border-gray-200/80 dark:border-white/[0.08] rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 shadow-xs">
            {[
              { label: 'Calories', val: `${dailyStats.totalCalories}`, target: `${dailyStats.calorieGoal} kcal`, pct: (dailyStats.totalCalories / dailyStats.calorieGoal) * 100, bar: 'bg-indigo-600' },
              { label: 'Protein', val: `${dailyStats.totalProtein}g`, target: `${dailyStats.proteinGoal}g`, pct: (dailyStats.totalProtein / dailyStats.proteinGoal) * 100, bar: 'bg-emerald-500' },
              { label: 'Carbs', val: `${dailyStats.totalCarbs}g`, target: `${dailyStats.carbGoal}g`, pct: (dailyStats.totalCarbs / dailyStats.carbGoal) * 100, bar: 'bg-amber-500' },
              { label: 'Fat', val: `${dailyStats.totalFat}g`, target: `${dailyStats.fatGoal}g`, pct: (dailyStats.totalFat / dailyStats.fatGoal) * 100, bar: 'bg-rose-500' }
            ].map((m) => (
              <div key={m.label}>
                <div className="flex items-baseline justify-between text-xs mb-1.5">
                  <span className="font-medium text-gray-500 dark:text-gray-400">{m.label}</span>
                  <span className="font-mono font-semibold text-gray-900 dark:text-white">
                    {m.val} <span className="text-gray-400 font-normal">/ {m.target}</span>
                  </span>
                </div>
                <div className="h-1.5 bg-gray-100 dark:bg-white/[0.07] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${m.bar}`}
                    style={{ width: `${Math.min(100, Math.round(m.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search meals or ingredients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-white dark:bg-[#12151E] border border-gray-200/80 dark:border-white/[0.08] rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      )}

      {/* Add/Edit Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <MealForm
              meal={editingMeal}
              defaultType={defaultMealType}
              defaultDate={selectedDate}
              onSave={handleSaveMeal}
              onCancel={() => {
                setShowForm(false);
                setEditingMeal(null);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content */}
      {viewMode === 'calendar' ? (
        <MealCalendar
          meals={meals}
          onDateSelect={(ds) => {
            setSelectedDate(ds);
            setViewMode('today');
          }}
          onAddMeal={() => setShowForm(true)}
        />
      ) : viewMode === 'today' ? (
        /* Image 5 Grouped Meal Plan Cards (Breakfasts, Lunch, Dinner, Snacks) */
        <div className="space-y-4">
          {MEAL_GROUPS.map(({ key, label, Icon, badgeBg }) => {
            const groupMeals = filteredMeals.filter((m) => (m.type || 'snack') === key);
            return (
              <div
                key={key}
                className="bg-white dark:bg-[#12151E] border border-gray-200/85 dark:border-white/[0.08] rounded-2xl p-5 shadow-xs"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                    {label}
                  </span>
                  <button
                    onClick={() => {
                      setEditingMeal(null);
                      setDefaultMealType(key);
                      setShowForm(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>

                {groupMeals.length > 0 ? (
                  <div className="divide-y divide-gray-100 dark:divide-white/[0.06]">
                    {groupMeals.map((meal) => (
                      <div key={meal.id} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4 group">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${badgeBg}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-semibold text-[15px] text-gray-900 dark:text-white truncate">
                              {meal.name}
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                              {meal.calories || 0} kcal
                              {meal.protein ? ` · ${meal.protein}g protein` : ''}
                              {meal.time ? ` · ${meal.time}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition shrink-0">
                          <button
                            onClick={async () => {
                              const newMeal = { ...meal, id: undefined, date: selectedDate };
                              await addMeal(newMeal);
                            }}
                            className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.06]"
                            title="Duplicate"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingMeal(meal);
                              setShowForm(true);
                            }}
                            className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.06]"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteMeal(meal.id)}
                            className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setEditingMeal(null);
                      setDefaultMealType(key);
                      setShowForm(true);
                    }}
                    className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 italic"
                  >
                    Nothing logged yet — click to add
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMeals.length > 0 ? (
            filteredMeals.map((meal) => (
              <MealCard
                key={meal.id}
                meal={meal}
                onEdit={() => {
                  setEditingMeal(meal);
                  setShowForm(true);
                }}
                onDelete={() => handleDeleteMeal(meal.id)}
                onDuplicate={async () => {
                  const newMeal = { ...meal, id: undefined, date: selectedDate };
                  await addMeal(newMeal);
                }}
              />
            ))
          ) : (
            <div className="life-panel py-12 text-center text-gray-400 text-sm">
              No meals logged in this week yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MealTracker;
