import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getLocalDateStr } from '@/utils/dateUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const HabitCalendar = ({ habits, habitHistory, onToggleDay }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const startPad = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const todayStr = getLocalDateStr(today);
  const monthYear = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });

  const cells = [
    ...Array.from({ length: startPad }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1)
  ];

  const getDayStatus = (day) => {
    const date = new Date(year, month, day);
    const dateStr = getLocalDateStr(date);
    let completedCount = 0;

    habits.forEach((habit) => {
      if (habitHistory[habit.id]?.[dateStr]) completedCount += 1;
    });

    return {
      dateStr,
      completedCount,
      totalHabits: habits.length,
      isToday: dateStr === todayStr,
      isFuture: dateStr > todayStr
    };
  };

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

          const status = getDayStatus(day);

          return (
            <div
              key={status.dateStr}
              className={`life-cal-day${status.isToday ? ' is-today' : ''}${status.completedCount > 0 ? ' has-mark' : ''}${status.isFuture ? ' is-future' : ''}`}
            >
              <span>{day}</span>
              {status.totalHabits > 0 && !status.isFuture ? (
                <span className="life-cal-meta">
                  {status.completedCount}/{status.totalHabits}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="life-section">
        {habits.map((habit) => (
          <div key={habit.id} className="life-block">
            <div className="life-block-head">
              <h2>{habit.name}</h2>
            </div>
            <div className="life-habit-strip">
              {Array.from({ length: daysInMonth }, (_, index) => {
                const day = index + 1;
                const date = new Date(year, month, day);
                const dateStr = getLocalDateStr(date);
                const isCompleted = !!habitHistory[habit.id]?.[dateStr];
                const isFuture = dateStr > todayStr;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    disabled={isFuture}
                    className={`life-chip${isCompleted ? ' is-active' : ''}${dateStr === todayStr ? ' is-today' : ''}`}
                    onClick={() => onToggleDay(habit.id, dateStr)}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HabitCalendar;
