import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AlarmSoundManager from './AlarmSoundManager';

const PomodoroTimer = () => {
  const [timeLeft, setTimeLeft] = useState(25 * 60); // 25 minutes in seconds
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [isRinging, setIsRinging] = useState(false);
  const [sessions, setSessions] = useState(0);
  const [totalSessions, setTotalSessions] = useState(0);
  const [settings, setSettings] = useState({
    workDuration: 25,
    shortBreak: 5,
    longBreak: 15,
    sessionsUntilLongBreak: 4,
    autoStartBreaks: true,
    autoStartWork: false
  });
  const [showSettings, setShowSettings] = useState(false);
  const [motivationalQuote, setMotivationalQuote] = useState('');

  const intervalRef = useRef(null);

  const motivationalQuotes = [
    "Focus on the process, not the outcome.",
    "Small progress is still progress.",
    "You're capable of more than you think.",
    "Every expert was once a beginner.",
    "The only impossible journey is the one you never begin.",
    "Success is the sum of small efforts repeated daily.",
    "Focus is a matter of deciding what things you're not going to do.",
    "Productivity is never an accident. It is always the result of commitment.",
    "Time is what we want most, but what we use worst.",
    "The key is not to prioritize what's on your schedule, but to schedule your priorities."
  ];

  useEffect(() => {
    // Set random motivational quote
    setMotivationalQuote(motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]);
  }, [isBreak, sessions]);

  useEffect(() => {
    if (isActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      handleTimerComplete();
    } else {
      clearInterval(intervalRef.current);
    }

    return () => clearInterval(intervalRef.current);
  }, [isActive, timeLeft]);

  const handleTimerComplete = () => {
    setIsActive(false);

    const message = isBreak ? 'Break time is over. Ready to focus.' : 'Focus session complete. Time for a break.';
    AlarmSoundManager.startAlarm('bell', 0.85, 'LIFE Focus Timer');
    AlarmSoundManager.showPWANotification('Pomodoro Timer', message);
    setIsRinging(true);

    if (isBreak) {
      // Break finished, start work session
      setIsBreak(false);
      setTimeLeft(settings.workDuration * 60);
      if (settings.autoStartWork) {
        setIsActive(true);
      }
    } else {
      // Work session finished
      const newSessions = sessions + 1;
      setSessions(newSessions);
      setTotalSessions(prev => prev + 1);

      // Determine break type
      const isLongBreak = newSessions % settings.sessionsUntilLongBreak === 0;
      const breakDuration = isLongBreak ? settings.longBreak : settings.shortBreak;

      setIsBreak(true);
      setTimeLeft(breakDuration * 60);

      if (settings.autoStartBreaks) {
        setIsActive(true);
      }
    }
  };

  const stopRinging = () => {
    AlarmSoundManager.stopAlarm();
    setIsRinging(false);
  };

  const toggleTimer = () => {
    if (isRinging) {
      stopRinging();
    }
    if (!isActive) {
      AlarmSoundManager.unlockAudio();
      AlarmSoundManager.requestWakeLock();
    }
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    stopRinging();
    setIsActive(false);
    setIsBreak(false);
    setSessions(0);
    setTimeLeft(settings.workDuration * 60);
  };

  const skipSession = () => {
    stopRinging();
    setTimeLeft(0);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgress = () => {
    const totalTime = isBreak
      ? (sessions % settings.sessionsUntilLongBreak === 0 && sessions > 0 ? settings.longBreak : settings.shortBreak) * 60
      : settings.workDuration * 60;
    return ((totalTime - timeLeft) / totalTime) * 100;
  };

  const getStatusText = () => {
    if (isBreak) {
      return sessions % settings.sessionsUntilLongBreak === 0 && sessions > 0 ? 'Long Break' : 'Short Break';
    }
    return 'Focus Time';
  };

  return (
    <div className="pomodoro-timer">
      <div>
        <div className="text-center">
          <p className="life-quiet">{getStatusText()} · Session {sessions + 1}</p>
          <div className="text-5xl md:text-6xl font-mono font-semibold" style={{ margin: '12px 0 16px' }}>
            {formatTime(timeLeft)}
          </div>
          <p className="life-quiet">{Math.round(getProgress())}% · {sessions} done · {totalSessions} today</p>
          {motivationalQuote ? <p className="life-quiet">{motivationalQuote}</p> : null}

          <div className="life-toolbar" style={{ justifyContent: 'center', marginTop: 16 }}>
            {isRinging && (
              <button type="button" onClick={stopRinging} className="lw-btn lw-btn-secondary lw-btn-small">
                Stop sound
              </button>
            )}
            <button type="button" onClick={toggleTimer} className="lw-btn lw-btn-primary lw-btn-small">
              {isActive ? 'Pause' : 'Start'}
            </button>
            <button type="button" onClick={resetTimer} className="lw-btn lw-btn-secondary lw-btn-small">
              Reset
            </button>
            <button type="button" onClick={skipSession} className="lw-btn lw-btn-secondary lw-btn-small">
              Skip
            </button>
            <button type="button" className="life-text-btn" onClick={() => setShowSettings(!showSettings)}>
              Settings
            </button>
          </div>
        </div>
      </div>

      {/* Settings Panel */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="life-form"
          >
            <h2>Focus settings</h2>

            <div className="life-form-grid">
              <div>
                <label>Work duration (minutes)</label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={settings.workDuration}
                  onChange={(e) => setSettings(prev => ({ ...prev, workDuration: parseInt(e.target.value) || 25 }))}
                  className="input-field"
                />
              </div>

              <div>
                <label>Short break (minutes)</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={settings.shortBreak}
                  onChange={(e) => setSettings(prev => ({ ...prev, shortBreak: parseInt(e.target.value) || 5 }))}
                  className="input-field"
                />
              </div>

              <div>
                <label>Long break (minutes)</label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={settings.longBreak}
                  onChange={(e) => setSettings(prev => ({ ...prev, longBreak: parseInt(e.target.value) || 15 }))}
                  className="input-field"
                />
              </div>

              <div>
                <label>Sessions until long break</label>
                <input
                  type="number"
                  min="2"
                  max="10"
                  value={settings.sessionsUntilLongBreak}
                  onChange={(e) => setSettings(prev => ({ ...prev, sessionsUntilLongBreak: parseInt(e.target.value) || 4 }))}
                  className="input-field"
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={settings.autoStartBreaks}
                  onChange={(e) => setSettings(prev => ({ ...prev, autoStartBreaks: e.target.checked }))}
                  className="rounded"
                />
                <span>Auto-start breaks</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={settings.autoStartWork}
                  onChange={(e) => setSettings(prev => ({ ...prev, autoStartWork: e.target.checked }))}
                  className="rounded"
                />
                <span>Auto-start work sessions</span>
              </label>
            </div>

            <div className="life-form-actions">
              <button
                type="button"
                onClick={() => {
                  setTimeLeft(settings.workDuration * 60);
                  setIsBreak(false);
                  setShowSettings(false);
                }}
                className="lw-btn lw-btn-primary lw-btn-small"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="lw-btn lw-btn-secondary lw-btn-small"
              >
                Close
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PomodoroTimer;