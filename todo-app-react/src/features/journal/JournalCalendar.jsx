import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const JournalCalendar = ({ entries, onDateSelect }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const startPad = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date().toISOString().split('T')[0];
  const monthYear = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });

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

          const dateStr = new Date(year, month, day).toISOString().split('T')[0];
          const entry = entries.find((item) => item.date === dateStr);
          const isToday = dateStr === today;
          const isFuture = dateStr > today;

          return (
            <button
              key={dateStr}
              type="button"
              disabled={isFuture}
              className={`life-cal-day${isToday ? ' is-today' : ''}${entry ? ' has-mark' : ''}${isFuture ? ' is-future' : ''}`}
              onClick={() => onDateSelect(dateStr)}
            >
              <span>{day}</span>
              {entry ? <span className="life-cal-meta">{entry.mood || 'Written'}</span> : null}
            </button>
          );
        })}
      </div>

      <p className="life-quiet">Days with an entry open the write view.</p>
    </div>
  );
};

export default JournalCalendar;
