import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AlarmSoundManager from './AlarmSoundManager';

const DigitalTimer = ({ currentTime }) => {
  const [timerMode, setTimerMode] = useState('clock'); // clock, countdown, stopwatch
  const [countdownTime, setCountdownTime] = useState(0);
  const [countdownActive, setCountdownActive] = useState(false);
  const [isRinging, setIsRinging] = useState(false);
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [stopwatchActive, setStopwatchActive] = useState(false);
  const [countdownInput, setCountdownInput] = useState({ hours: 0, minutes: 5, seconds: 0 });
  const [lapTimes, setLapTimes] = useState([]);

  const countdownRef = useRef(null);
  const stopwatchRef = useRef(null);
  const countdownStartedRef = useRef(false);

  useEffect(() => {
    if (countdownActive && countdownTime > 0) {
      countdownStartedRef.current = true;
      countdownRef.current = setInterval(() => {
        setCountdownTime(prev => Math.max(0, prev - 1));
      }, 1000);
    } else if (countdownActive && countdownTime === 0 && countdownStartedRef.current) {
      countdownStartedRef.current = false;
      setCountdownActive(false);
      setIsRinging(true);
      AlarmSoundManager.startAlarm('classic', 0.85, 'LIFE Countdown Timer');
      AlarmSoundManager.showPWANotification('Timer Finished', 'Your countdown timer has reached zero.');
    } else {
      clearInterval(countdownRef.current);
    }

    return () => clearInterval(countdownRef.current);
  }, [countdownActive, countdownTime]);

  useEffect(() => {
    if (stopwatchActive) {
      stopwatchRef.current = setInterval(() => {
        setStopwatchTime(prev => prev + 1);
      }, 10); // Update every 10ms for more precision
    } else {
      clearInterval(stopwatchRef.current);
    }

    return () => clearInterval(stopwatchRef.current);
  }, [stopwatchActive]);

  const formatTime = (seconds, includeMs = false) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const ms = includeMs ? Math.floor((seconds * 100) % 100) : 0;

    if (includeMs) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
    }
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startCountdown = () => {
    const totalSeconds = countdownInput.hours * 3600 + countdownInput.minutes * 60 + countdownInput.seconds;
    if (totalSeconds > 0) {
      AlarmSoundManager.stopAlarm();
      setIsRinging(false);
      AlarmSoundManager.unlockAudio();
      AlarmSoundManager.requestWakeLock();
      countdownStartedRef.current = true;
      setCountdownTime(totalSeconds);
      setCountdownActive(true);
    }
  };

  const stopRinging = () => {
    AlarmSoundManager.stopAlarm();
    setIsRinging(false);
  };

  const resetCountdown = () => {
    countdownStartedRef.current = false;
    stopRinging();
    setCountdownActive(false);
    setCountdownTime(0);
  };

  const startStopwatch = () => {
    setStopwatchActive(!stopwatchActive);
  };

  const resetStopwatch = () => {
    setStopwatchActive(false);
    setStopwatchTime(0);
    setLapTimes([]);
  };

  const addLap = () => {
    setLapTimes(prev => [...prev, stopwatchTime / 100]);
  };

  const renderClock = () => (
    <div className="text-center">
      <motion.div
        key={currentTime.getSeconds()}
        initial={{ scale: 1 }}
        animate={{ scale: [1, 1.02, 1] }}
        transition={{ duration: 0.5 }}
        className="text-5xl md:text-6xl font-mono font-semibold mb-2"
      >
        {currentTime.toLocaleTimeString()}
      </motion.div>
      <p className="life-quiet">
        {currentTime.toLocaleDateString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })}
      </p>
    </div>
  );

  const renderCountdown = () => (
    <div className="text-center">
      <div className="mb-6">
        <h2>Timer</h2>

        {!countdownActive && countdownTime === 0 && (
          <div className="grid grid-cols-3 gap-4 max-w-xs mx-auto mb-4">
            <div>
              <label className="life-quiet">Hours</label>
              <input
                type="number"
                min="0"
                max="23"
                value={countdownInput.hours}
                onChange={(e) => setCountdownInput(prev => ({ ...prev, hours: parseInt(e.target.value) || 0 }))}
                className="input-field text-center"
              />
            </div>
            <div>
              <label className="life-quiet">Minutes</label>
              <input
                type="number"
                min="0"
                max="59"
                value={countdownInput.minutes}
                onChange={(e) => setCountdownInput(prev => ({ ...prev, minutes: parseInt(e.target.value) || 0 }))}
                className="input-field text-center"
              />
            </div>
            <div>
              <label className="life-quiet">Seconds</label>
              <input
                type="number"
                min="0"
                max="59"
                value={countdownInput.seconds}
                onChange={(e) => setCountdownInput(prev => ({ ...prev, seconds: parseInt(e.target.value) || 0 }))}
                className="input-field text-center"
              />
            </div>
          </div>
        )}

        <motion.div
          animate={{
            scale: countdownActive && countdownTime <= 10 && countdownTime > 0 ? [1, 1.1, 1] : 1
          }}
          transition={{ duration: 0.5, repeat: countdownTime <= 10 && countdownTime > 0 ? Infinity : 0 }}
          className="text-5xl md:text-6xl font-mono font-semibold mb-2"
        >
          {formatTime(countdownTime)}
        </motion.div>

        <div className="flex flex-wrap gap-3 justify-center">
          {isRinging && (
            <button
              onClick={stopRinging}
              className="lw-btn lw-btn-primary lw-btn-small"
            >
              Stop alarm
            </button>
          )}
          {!countdownActive ? (
            <button
              onClick={startCountdown}
              className="lw-btn lw-btn-primary lw-btn-small"
              disabled={countdownInput.hours === 0 && countdownInput.minutes === 0 && countdownInput.seconds === 0}
            >
              Start
            </button>
          ) : (
            <button
              onClick={() => setCountdownActive(false)}
              className="lw-btn lw-btn-secondary lw-btn-small"
            >
              Pause
            </button>
          )}

          <button
            onClick={resetCountdown}
            className="lw-btn lw-btn-secondary lw-btn-small"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );

  const renderStopwatch = () => (
    <div className="text-center">
      <div className="mb-6">
        <h2>Stopwatch</h2>

        <div className="text-5xl md:text-6xl font-mono font-semibold mb-2">
          {formatTime(stopwatchTime / 100, true)}
        </div>

        <div className="flex gap-2 justify-center mb-6">
          <button
            onClick={startStopwatch}
            className="lw-btn lw-btn-primary lw-btn-small"
          >
            {stopwatchActive ? 'Stop' : 'Start'}
          </button>

          {stopwatchActive && (
            <button
              onClick={addLap}
              className="lw-btn lw-btn-secondary lw-btn-small"
            >
              Lap
            </button>
          )}

          <button
            onClick={resetStopwatch}
            className="lw-btn lw-btn-secondary lw-btn-small"
          >
            Reset
          </button>
        </div>

        {lapTimes.length > 0 && (
          <div className="max-w-md mx-auto">
            <p className="life-quiet">Lap times</p>
            <div className="max-h-40 overflow-y-auto">
              {lapTimes.map((lap, index) => (
                <div key={index} className="flex justify-between py-1">
                  <span>Lap {index + 1}</span>
                  <span className="font-mono">{formatTime(lap, true)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="digital-timer">
      <div className="life-chips">
        <button type="button" className={`life-chip${timerMode === 'clock' ? ' is-active' : ''}`} onClick={() => setTimerMode('clock')}>
          Clock
        </button>
        <button type="button" className={`life-chip${timerMode === 'countdown' ? ' is-active' : ''}`} onClick={() => setTimerMode('countdown')}>
          Timer
        </button>
        <button type="button" className={`life-chip${timerMode === 'stopwatch' ? ' is-active' : ''}`} onClick={() => setTimerMode('stopwatch')}>
          Stopwatch
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={timerMode}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.16 }}
        >
          {timerMode === 'clock' && renderClock()}
          {timerMode === 'countdown' && renderCountdown()}
          {timerMode === 'stopwatch' && renderStopwatch()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default DigitalTimer;