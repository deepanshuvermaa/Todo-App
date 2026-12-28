import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const AlarmModal = ({ alarm, onDismiss, onSnooze, formatTime }) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [timeElapsed, setTimeElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      setTimeElapsed(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const snoozeOptions = [
    { label: '5 min', value: 5 },
    { label: '10 min', value: 10 },
    { label: '15 min', value: 15 },
    { label: '30 min', value: 30 },
  ];

  const handleSnooze = (minutes) => {
    onSnooze(alarm.id, minutes);
  };

  const formatElapsedTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="life-dialog"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="life-dialog-panel"
      >
        <p className="life-quiet">Alarm · ringing for {formatElapsedTime(timeElapsed)}</p>
        <h2>{formatTime(alarm.time)}</h2>
        <p>{alarm.label || 'Alarm'}</p>
        {alarm.message ? <p className="life-quiet">{alarm.message}</p> : null}
        <p className="life-quiet">
          {currentTime.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric'
          })}
        </p>

        <div className="life-form-actions">
          <button
            type="button"
            onClick={() => onDismiss(alarm.id)}
            className="lw-btn lw-btn-primary"
          >
            Stop alarm
          </button>
        </div>
        <div className="life-chips">
          {snoozeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleSnooze(option.value)}
              className="life-chip"
            >
              Snooze {option.label}
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default AlarmModal;
