import React, { useState, useMemo } from 'react';
import useAppStore from '@/store/useAppStore';
import Screen, { ScreenAction, ScreenChips, ScreenSearch } from '@/components/Screen';
import MealForm from './MealForm';
import MealCard from './MealCard';
import MealCalendar from './MealCalendar';
import ConfirmDialog from '@/components/ConfirmDialog';
import { getLocalDateStr } from '@/utils/dateUtils';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const MEAL_GROUPS = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snacks' }
];

const MealTracker = () => {
  const { meals, addMeal, updateMeal, deleteMeal } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [defaultMealType, setDefaultMealType] = useState('lunch');
  const [selectedDate, setSelectedDate] = useState(getLocalDateStr());
  const [viewMode, setViewMode] = useState('today'); // today, week, calendar
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmState, setConfirmState] = useState(null);

  const todayStr = getLocalDateStr();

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
      const dateStr = getLocalDateStr(d);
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
    setSelectedDate(getLocalDateStr(d));
  };

  return (
    <Screen
      title="Meals"
      meta={weekSpanLabel}
      actions={
        <>
          <button type="button" className="life-text-btn" aria-label="Previous week" onClick={() => shiftWeek(-7)}>
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="life-text-btn" aria-label="Next week" onClick={() => shiftWeek(7)}>
            <ChevronRight size={16} />
          </button>
          <ScreenAction
            label="Log meal"
            primary
            onClick={() => {
              setEditingMeal(null);
              setDefaultMealType('lunch');
              setShowForm(true);
            }}
          />
        </>
      }
    >
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />
      <ScreenChips
        items={[
          { id: 'today', label: 'Day' },
          { id: 'week', label: 'Week' },
          { id: 'calendar', label: 'Calendar' }
        ]}
        value={viewMode}
        onChange={setViewMode}
        label="Meal views"
      />

      {viewMode === 'today' && (
        <div className="space-y-4">
          <div className="life-day-strip">
            {weekDays.map((day) => (
              <button
                key={day.dateStr}
                type="button"
                onClick={() => setSelectedDate(day.dateStr)}
                className={`life-chip${day.isSelected ? ' is-active' : ''}`}
              >
                {day.letter} {day.num}
              </button>
            ))}
          </div>

          <p className="life-quiet">
            {dailyStats.totalCalories} / {dailyStats.calorieGoal} kcal
            {' · '}
            {dailyStats.totalProtein}g protein
            {' · '}
            {dailyStats.totalCarbs}g carbs
            {' · '}
            {dailyStats.totalFat}g fat
          </p>

          {filteredMeals.length > 0 || searchTerm ? (
            <div className="life-toolbar">
              <ScreenSearch
                label="Search meals"
                placeholder="Search meals or ingredients"
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>
          ) : null}
        </div>
      )}

      {viewMode === 'week' && (meals.some((meal) => weekDays.some((day) => day.dateStr === meal.date)) || searchTerm) && (
        <div className="life-toolbar">
          <ScreenSearch
            label="Search this week"
            placeholder="Search this week"
            value={searchTerm}
            onChange={setSearchTerm}
          />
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
          {MEAL_GROUPS.map(({ key, label }) => {
            const groupMeals = filteredMeals.filter((m) => (m.type || 'snack') === key);
            return (
              <div key={key} className="life-block">
                <div className="life-block-head">
                  <h2>{label}</h2>
                  <button
                    onClick={() => {
                      setEditingMeal(null);
                      setDefaultMealType(key);
                      setShowForm(true);
                    }}
                    className="life-text-btn"
                  >
                    Add
                  </button>
                </div>

                {groupMeals.length > 0 ? (
                  <div>
                    {groupMeals.map((meal) => (
                      <div key={meal.id} className="life-plain-row group">
                        <div className="min-w-0">
                          <strong>{meal.name}</strong>
                          <p className="life-quiet">
                            {meal.calories || 0} kcal
                            {meal.protein ? ` · ${meal.protein}g protein` : ''}
                            {meal.time ? ` · ${meal.time}` : ''}
                          </p>
                        </div>

                        <div className="life-row-actions">
                          <button
                            type="button"
                            onClick={async () => {
                              const newMeal = { ...meal, id: undefined, date: selectedDate };
                              await addMeal(newMeal);
                            }}
                            className="life-text-btn"
                            title="Duplicate"
                          >
                            Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMeal(meal);
                              setShowForm(true);
                            }}
                            className="life-text-btn"
                            title="Edit"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMeal(meal.id)}
                            className="life-text-btn"
                            title="Delete"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="life-quiet">None</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div>
          {filteredMeals.length === 0 ? (
            <p className="life-quiet">
              {searchTerm ? 'No meals match this search.' : 'No meals logged this week. Add breakfast, lunch, or dinner for a day.'}
            </p>
          ) : (
            weekDays.map((day) => {
              const dayMeals = filteredMeals.filter((meal) => meal.date === day.dateStr);
              if (dayMeals.length === 0) return null;
              const label = new Date(day.dateStr + 'T12:00:00').toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
              });
              return (
                <section key={day.dateStr} className="life-section">
                  <div className="life-block-head">
                    <h2>{label}</h2>
                    <button
                      type="button"
                      className="life-text-btn"
                      onClick={() => {
                        setSelectedDate(day.dateStr);
                        setViewMode('today');
                      }}
                    >
                      Open day
                    </button>
                  </div>
                  {dayMeals.map((meal) => (
                    <MealCard
                      key={meal.id}
                      meal={meal}
                      onEdit={() => {
                        setEditingMeal(meal);
                        setShowForm(true);
                      }}
                      onDelete={() => handleDeleteMeal(meal.id)}
                      onDuplicate={async () => {
                        const newMeal = { ...meal, id: undefined, date: meal.date };
                        await addMeal(newMeal);
                      }}
                    />
                  ))}
                </section>
              );
            })
          )}
        </div>
      )}
    </Screen>
  );
};

export default MealTracker;
