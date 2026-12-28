import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getLocalDateStr } from '@/utils/dateUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const MealCalendar = ({ meals, onDateSelect, onAddMeal }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const startPad = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = getLocalDateStr();
  const monthYear = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });

  const mealsByDate = useMemo(() => {
    const grouped = {};
    meals.forEach((meal) => {
      if (!grouped[meal.date]) grouped[meal.date] = [];
      grouped[meal.date].push(meal);
    });
    return grouped;
  }, [meals]);

  const cells = [
    ...Array.from({ length: startPad }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1)
  ];

  return (
    <div>
      <div className="life-cal-head">
        <button
          type="button"
          className="life-text-btn"
          aria-label="Previous month"
          onClick={() => setCurrentMonth(new Date(year, month - 1))}
        >
          <ChevronLeft size={16} />
        </button>
        <h3>{monthYear}</h3>
        <button
          type="button"
          className="life-text-btn"
          aria-label="Next month"
          onClick={() => setCurrentMonth(new Date(year, month + 1))}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="life-cal-weekdays">
        {WEEKDAYS.map((day) => (
          <div key={day}>{day}</div>
        ))}
      </div>

      <div className="life-cal-grid">
        {cells.map((day, index) => {
          if (!day) {
            return <div key={`pad-${index}`} className="life-cal-pad" />;
          }

          const dateStr = getLocalDateStr(new Date(year, month, day));
          const dayMeals = mealsByDate[dateStr] || [];
          const totalCalories = dayMeals.reduce((sum, meal) => sum + (Number(meal.calories) || 0), 0);
          const isToday = dateStr === todayStr;
          const isFuture = dateStr > todayStr;

          return (
            <button
              key={dateStr}
              type="button"
              disabled={isFuture}
              className={`life-cal-day${isToday ? ' is-today' : ''}${dayMeals.length > 0 ? ' has-mark' : ''}${isFuture ? ' is-future' : ''}`}
              onClick={() => onDateSelect(dateStr)}
            >
              <span>{day}</span>
              {dayMeals.length > 0 ? (
                <span className="life-cal-meta">{totalCalories}</span>
              ) : isToday ? (
                <span
                  className="life-cal-meta"
                  onClick={(event) => {
                    event.stopPropagation();
                    onAddMeal();
                  }}
                >
                  Add
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <p className="life-quiet">A number is the day’s calories. Open a day to log or edit meals.</p>
    </div>
  );
};

export default MealCalendar;
