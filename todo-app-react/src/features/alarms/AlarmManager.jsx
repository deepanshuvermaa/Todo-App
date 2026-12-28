import React, { useState, useEffect, useRef } from 'react';
import Screen, { ScreenAction, ScreenChips } from '@/components/Screen';
import { motion, AnimatePresence } from 'framer-motion';
import useAppStore from '@/store/useAppStore';
import ConfirmDialog from '@/components/ConfirmDialog';
import AlarmForm from './AlarmForm';
import FlipClock from './FlipClock';
import DigitalTimer from './DigitalTimer';
import PomodoroTimer from './PomodoroTimer';
import AlarmModal from './AlarmModal';
import AlarmSoundManager from './AlarmSoundManager';

const AlarmManager = () => {
  const { alarms, addAlarm, updateAlarm, deleteAlarm, checkPreTaskReminders } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeAlarms, setActiveAlarms] = useState([]);
  const [viewMode, setViewMode] = useState('list'); // list, clock, digital, pomodoro
  const [snoozedAlarms, setSnoozedAlarms] = useState(new Map());
  const [alarmSettings, setAlarmSettings] = useState({
    soundType: 'classic',
    volume: 0.7,
    snoozeEnabled: true,
    vibrationEnabled: true
  });
  const [confirmState, setConfirmState] = useState(null);
  const soundManagerRef = useRef(AlarmSoundManager);

  // Track the last time we checked alarms so we can detect missed windows
  const lastCheckTimeRef = useRef(Date.now());

  useEffect(() => {
    let minuteCounter = 0;
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      lastCheckTimeRef.current = Date.now();
      // F13: Check pre-task reminders every 60 seconds (not every second)
      minuteCounter++;
      if (minuteCounter >= 60) {
        minuteCounter = 0;
        checkPreTaskReminders();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [checkPreTaskReminders]);

  // M1: Missed alarm recovery — when tab becomes visible again after being hidden,
  // check if any alarms fired while the interval was throttled
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const now = new Date();
        const gapMs = Date.now() - lastCheckTimeRef.current;
        // If tab was hidden for more than 90 seconds, we may have missed alarms
        if (gapMs > 90_000) {
          const missedFrom = new Date(lastCheckTimeRef.current);
          const alarmsCopy = useAppStore.getState().alarms;
          alarmsCopy.forEach(alarm => {
            if (!alarm.enabled) return;
            // Check each minute in the gap
            const candidate = new Date(missedFrom);
            candidate.setSeconds(0, 0);
            while (candidate <= now) {
              const candidateStr = candidate.toTimeString().slice(0, 5);
              const candidateDay = candidate.getDay();
              const shouldRing = alarm.repeat === 'once' || alarm.repeat === 'daily' ||
                (alarm.repeat === 'weekdays' && candidateDay >= 1 && candidateDay <= 5) ||
                (alarm.repeat === 'weekends' && (candidateDay === 0 || candidateDay === 6)) ||
                (alarm.repeat === 'custom' && alarm.customDays?.includes(candidateDay));

              if (shouldRing && candidateStr === alarm.time) {
                // Fire a "missed alarm" notification
                if ('Notification' in window && Notification.permission === 'granted') {
                  new Notification(`Missed Alarm: ${alarm.label || 'Alarm'}`, {
                    body: `This alarm was scheduled for ${alarm.time} but fired while the app was in the background.`,
                    icon: '/pwa-192x192.png'
                  });
                }
                break;
              }
              candidate.setMinutes(candidate.getMinutes() + 1);
            }
          });
        }
        lastCheckTimeRef.current = Date.now();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    const checkAlarms = () => {
      const now = new Date();
      const currentTimeStr = now.toTimeString().slice(0, 5);
      const currentDay = now.getDay();

      alarms.forEach(alarm => {
        if (!alarm.enabled || activeAlarms.includes(alarm.id)) return;

        // Check if alarm is snoozed
        const snoozeInfo = snoozedAlarms.get(alarm.id);
        if (snoozeInfo && now < snoozeInfo.wakeTime) return;

        const alarmTime = alarm.time;
        const shouldRing = alarm.repeat === 'once' ||
          (alarm.repeat === 'daily') ||
          (alarm.repeat === 'weekdays' && currentDay >= 1 && currentDay <= 5) ||
          (alarm.repeat === 'weekends' && (currentDay === 0 || currentDay === 6)) ||
          (alarm.repeat === 'custom' && alarm.customDays?.includes(currentDay));

        if (shouldRing && currentTimeStr === alarmTime) {
          triggerAlarm(alarm);
        }
      });

      // Check snoozed alarms
      snoozedAlarms.forEach((snoozeInfo, alarmId) => {
        if (now >= snoozeInfo.wakeTime) {
          const alarm = alarms.find(a => a.id === alarmId);
          if (alarm && alarm.enabled) {
            setSnoozedAlarms(prev => {
              const newMap = new Map(prev);
              newMap.delete(alarmId);
              return newMap;
            });
            triggerAlarm(alarm);
          }
        }
      });
    };

    checkAlarms();
  }, [currentTime, alarms, activeAlarms, snoozedAlarms]);

  const triggerAlarm = async (alarm) => {
    setActiveAlarms(prev => [...prev, alarm.id]);

    // Start continuous HTML5 + WebAudio alarm sound + WakeLock + OS MediaSession
    try {
      await soundManagerRef.current.startAlarm(
        alarm.soundType || alarmSettings.soundType,
        alarmSettings.volume,
        alarm.label || 'LIFE Alarm'
      );
    } catch (error) {
      console.error('Failed to start alarm sound:', error);
    }

    if (alarmSettings.vibrationEnabled) {
      soundManagerRef.current.startVibratingAlarm();
    }

    // PWA-safe ServiceWorker notification (works on mobile installed PWA)
    soundManagerRef.current.showPWANotification(
      alarm.label || 'LIFE Alarm',
      alarm.message || `Scheduled for ${formatTime(alarm.time)}`
    );

    const alarmId = alarm.id;
    setTimeout(() => {
      setActiveAlarms(prev => {
        if (prev.includes(alarmId)) {
          soundManagerRef.current.stopAlarm();
          return prev.filter(id => id !== alarmId);
        }
        return prev;
      });
    }, 10 * 60 * 1000);
  };

  const dismissAlarm = (alarmId) => {
    setActiveAlarms(prev => prev.filter(id => id !== alarmId));
    soundManagerRef.current.stopAlarm();

    setSnoozedAlarms(prev => {
      const newMap = new Map(prev);
      newMap.delete(alarmId);
      return newMap;
    });

    const alarm = alarms.find(a => a.id === alarmId);
    if (alarm && alarm.repeat === 'once') {
      updateAlarm(alarmId, { ...alarm, enabled: false });
    }
  };

  const snoozeAlarm = (alarmId, minutes = 5) => {
    setActiveAlarms(prev => prev.filter(id => id !== alarmId));
    soundManagerRef.current.stopAlarm();

    const wakeTime = new Date(Date.now() + minutes * 60 * 1000);
    setSnoozedAlarms(prev => new Map(prev).set(alarmId, { wakeTime, minutes }));

    soundManagerRef.current.showPWANotification(
      'Alarm Snoozed',
      `Will ring again in ${minutes} minutes at ${wakeTime.toTimeString().slice(0, 5)}`
    );
  };

  const requestNotificationPermission = async () => {
    soundManagerRef.current.unlockAudio();
    soundManagerRef.current.requestWakeLock();
    if ('Notification' in window && Notification.permission !== 'granted') {
      await Notification.requestPermission();
    }
    soundManagerRef.current.playTestSound(alarmSettings.soundType, 700);
  };

  const handleSaveAlarm = (alarmData) => {
    soundManagerRef.current.unlockAudio();
    soundManagerRef.current.requestWakeLock();
    addAlarm({
      ...alarmData,
      id: Date.now().toString(),
      enabled: true,
      createdAt: new Date().toISOString()
    });
    setShowForm(false);
  };

  const toggleAlarm = (alarmId) => {
    soundManagerRef.current.unlockAudio();
    const alarm = alarms.find(a => a.id === alarmId);
    if (alarm) {
      updateAlarm(alarmId, { ...alarm, enabled: !alarm.enabled });
    }
  };

  const deleteAlarmHandler = (alarmId) => {
    setConfirmState({
      message: 'Delete this alarm?',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        deleteAlarm(alarmId);
        dismissAlarm(alarmId);
      },
    });
  };

  const formatTime = (time) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const renderActiveAlarms = () => {
    if (activeAlarms.length === 0) return null;

    return (
      <AnimatePresence>
        {activeAlarms.map(alarmId => {
          const alarm = alarms.find(a => a.id === alarmId);
          if (!alarm) return null;

          return (
            <AlarmModal
              key={alarmId}
              alarm={alarm}
              onDismiss={dismissAlarm}
              onSnooze={snoozeAlarm}
              formatTime={formatTime}
            />
          );
        })}
      </AnimatePresence>
    );
  };

  const testAlarmSound = (soundType) => {
    soundManagerRef.current.playTestSound(soundType, 3000);
  };

  return (
    <Screen
      title="Focus"
      meta="Pomodoro sessions, countdown timers, and alarms"
      actions={
        viewMode === 'list' ? (
          <ScreenAction label="Add alarm" primary onClick={() => setShowForm(true)} />
        ) : null
      }
    >
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />
      {renderActiveAlarms()}
      <ScreenChips
        items={[
          { id: 'list', label: 'Alarms' },
          { id: 'digital', label: 'Timer' },
          { id: 'pomodoro', label: 'Focus' }
        ]}
        value={viewMode}
        onChange={setViewMode}
        label="Focus views"
      />

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-6"
          >
            <AlarmForm
              onSave={handleSaveAlarm}
              onCancel={() => setShowForm(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {viewMode === 'digital' && <DigitalTimer currentTime={currentTime} />}
      {viewMode === 'pomodoro' && <PomodoroTimer />}

      {viewMode === 'list' && (
        <div className="space-y-4">
          {alarms.length > 0 ? (
            alarms.map((alarm) => (
              <motion.div
                key={alarm.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="life-plain-row"
              >
                <div className="flex items-center justify-between" style={{ width: '100%' }}>
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="text-2xl font-mono font-bold">
                      {formatTime(alarm.time)}
                    </div>
                    <div>
                      <div className="font-medium">{alarm.label || 'Alarm'}</div>
                      {alarm.message && (
                        <p className="life-quiet">{alarm.message}</p>
                      )}
                      <p className="life-quiet">
                        Repeat: {alarm.repeat}
                        {alarm.repeat === 'custom' && alarm.customDays && (
                          <span> ({['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
                            .filter((_, i) => alarm.customDays.includes(i))
                            .join(', ')})</span>
                        )}
                      </p>

                      {/* Snooze Status */}
                      {snoozedAlarms.has(alarm.id) && (
                        <div className="text-xs text-amber-600 dark:text-amber-400 mt-1 font-medium">
                          Snoozed until {snoozedAlarms.get(alarm.id).wakeTime.toTimeString().slice(0, 5)}
                        </div>
                      )}

                      {/* Active Status */}
                      {activeAlarms.includes(alarm.id) && (
                        <div className="text-xs text-rose-600 dark:text-rose-400 mt-1 font-semibold">
                          Ringing now
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleAlarm(alarm.id)}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        alarm.enabled
                          ? 'bg-zinc-900 dark:bg-white'
                          : 'bg-gray-200 dark:bg-gray-600'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          alarm.enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteAlarmHandler(alarm.id)}
                      className="life-text-btn"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div>
              <p className="life-quiet">No alarms set.</p>
              <button type="button" className="life-text-btn" onClick={() => setShowForm(true)}>
                Add an alarm
              </button>
            </div>
          )}
        </div>
      )}

      {viewMode === 'list' && (
        <section className="life-section">
          <div className="life-block-head">
            <h2>Audio</h2>
            <button type="button" className="life-text-btn" onClick={requestNotificationPermission}>
              Allow notifications
            </button>
          </div>

          <div className="life-plain-row">
            <span>Sound</span>
            <div className="flex items-center gap-2">
              <select
                value={alarmSettings.soundType}
                onChange={(e) => setAlarmSettings(prev => ({ ...prev, soundType: e.target.value }))}
                className="life-select"
              >
                {soundManagerRef.current.getSoundTypes().map(type => (
                  <option key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
              <button type="button" className="life-text-btn" onClick={() => testAlarmSound(alarmSettings.soundType)}>
                Test
              </button>
            </div>
          </div>
          <div className="life-plain-row">
            <span>Volume {Math.round(alarmSettings.volume * 100)}%</span>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.1"
              value={alarmSettings.volume}
              onChange={(e) => {
                const volume = parseFloat(e.target.value);
                setAlarmSettings(prev => ({ ...prev, volume }));
                soundManagerRef.current.setVolume(volume);
              }}
            />
          </div>
          <label className="life-plain-row">
            <span>Vibration</span>
            <input
              type="checkbox"
              checked={alarmSettings.vibrationEnabled}
              onChange={(e) => setAlarmSettings(prev => ({ ...prev, vibrationEnabled: e.target.checked }))}
            />
          </label>
          <label className="life-plain-row">
            <span>Snooze</span>
            <input
              type="checkbox"
              checked={alarmSettings.snoozeEnabled}
              onChange={(e) => setAlarmSettings(prev => ({ ...prev, snoozeEnabled: e.target.checked }))}
            />
          </label>
        </section>
      )}
    </Screen>
  );
};

export default AlarmManager;