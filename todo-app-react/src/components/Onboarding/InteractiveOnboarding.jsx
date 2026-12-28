import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BrandMark from '@/components/BrandMark';
import useAppStore from '@/store/useAppStore';
import { requestNotificationAccess } from '@/services/notificationService';
import '@/pages/landing.css';
import '@/styles/life-world.css';

const STORAGE_KEY = 'life_onboarding_v2';
const PREFS_KEY = 'life_user_ritual_prefs';
const LAST_STEP = 6;

const FOCUS_OPTIONS = [
  { id: 'tasks', label: 'Tasks', desc: 'Plan the day and time-block it' },
  { id: 'habits', label: 'Habits', desc: 'Keep a simple daily streak' },
  { id: 'expenses', label: 'Money', desc: 'Log spending against a budget' },
  { id: 'sunday', label: 'Week in review', desc: 'Look back on Sunday' },
  { id: 'meals', label: 'Meals', desc: 'Track what you eat' },
  { id: 'notes', label: 'Notes', desc: 'Keep writing close by' }
];

const TIME_CHIPS = ['07:00', '08:00', '09:00', '21:00'];

function readSavedTime() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    const saved = raw ? JSON.parse(raw)?.checkInTime : null;
    if (!saved) return '08:00';
    const match = String(saved).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return '08:00';
    let hour = Number(match[1]);
    const minute = match[2];
    const period = match[3].toUpperCase();
    if (period === 'PM' && hour < 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
    return `${String(hour).padStart(2, '0')}:${minute}`;
  } catch {
    return '08:00';
  }
}

function formatCheckInTime(value) {
  const [hourStr, minute] = value.split(':');
  let hour = Number(hourStr);
  const period = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${String(hour).padStart(2, '0')}:${minute} ${period}`;
}

function formatChipLabel(value) {
  const [hourStr, minute] = value.split(':');
  let hour = Number(hourStr);
  const period = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${hour}:${minute} ${period}`;
}


const InteractiveOnboarding = ({ forceOpen = false, onClose }) => {
  const isGuest = useAppStore((state) => state.isGuest);
  const addTask = useAppStore((state) => state.addTask);
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedFocus, setSelectedFocus] = useState(['tasks', 'habits', 'sunday']);
  const [checkInTime, setCheckInTime] = useState(readSavedTime);
  const [firstTask, setFirstTask] = useState('');
  const [savingTask, setSavingTask] = useState(false);
  const [notifStatus, setNotifStatus] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const titleRef = useRef(null);
  const pageRef = useRef(null);

  const progress = useMemo(() => step / LAST_STEP, [step]);

  useEffect(() => {
    if (forceOpen) {
      setVisible(true);
      setStep(1);
      return;
    }
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, [forceOpen]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      const savedFocus = raw ? JSON.parse(raw)?.focusAreas : null;
      if (Array.isArray(savedFocus) && savedFocus.length > 0) setSelectedFocus(savedFocus);
    } catch {
      // Keep the default focus areas.
    }
  }, []);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          focusAreas: selectedFocus,
          checkInTime: formatCheckInTime(checkInTime),
          updatedAt: new Date().toISOString()
        })
      );
      window.dispatchEvent(new Event('life:prefs-updated'));
    } catch {
      // Local storage can be unavailable; setup still closes.
    }
    setVisible(false);
    if (onClose) onClose();
  }, [selectedFocus, checkInTime, onClose]);

  useEffect(() => {
    if (!visible) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const app = document.querySelector('.app');
    const hidden = [];
    if (app) {
      for (const child of app.children) {
        if (child === pageRef.current || child.classList.contains('ob-page')) continue;
        if (!child.hasAttribute('inert')) {
          child.setAttribute('inert', '');
          hidden.push(child);
        }
      }
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        finish();
        return;
      }
      if (event.key !== 'Tab' || !pageRef.current) return;
      const focusable = [...pageRef.current.querySelectorAll('button, input, [href], [tabindex]:not([tabindex="-1"])')]
        .filter((el) => !el.hasAttribute('disabled'));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    titleRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      hidden.forEach((el) => el.removeAttribute('inert'));
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, finish, step]);

  const toggleFocus = (id) => {
    setSelectedFocus((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((item) => item !== id) : prev) : [...prev, id]
    );
  };

  const allowReminders = async () => {
    const permission = await requestNotificationAccess();
    setNotifStatus(permission);
  };

  const goNext = async () => {
    if (step === 5 && firstTask.trim()) {
      setSavingTask(true);
      try {
        await addTask(firstTask.trim());
        setFirstTask('');
      } finally {
        setSavingTask(false);
      }
    }
    if (step >= LAST_STEP) {
      finish();
      return;
    }
    setStep((current) => current + 1);
  };

  if (!visible) return null;

  const reminderCopy =
    notifStatus === 'granted'
      ? 'Reminders are already allowed in this browser.'
      : notifStatus === 'denied'
        ? 'Reminders are blocked in this browser. You can still open the workspace.'
        : notifStatus === 'unsupported'
          ? 'This browser does not support reminders. You can still open the workspace.'
          : 'LIFE can notify you about tasks, alarms, and the daily check-in.';

  return (
    <div
      ref={pageRef}
      className="life-public life-linear ob-page"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="lp-shell ob-top">
        <div className="lp-brand">
          <BrandMark size={28} />
          <span className="lp-wordmark">LIFE</span>
        </div>
        <button type="button" className="lp-text-btn" onClick={finish}>Skip setup</button>
      </div>

      <div className="lp-shell ob-main">
        <div className="ob-stage">
          <div className="ob-progress-bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${progress})` }} />
          </div>

          <div className="ob-card">
            {step === 1 && (
              <>
                <h1 id="onboarding-title" ref={titleRef} tabIndex={-1}>Set up LIFE</h1>
                <p>
                  {isGuest
                    ? 'You are trying LIFE on this device. Sign in later if you want the same workspace on your phone.'
                    : 'You are signed in. These choices stay with this workspace.'}
                </p>
              </>
            )}

            {step === 2 && (
              <>
                <h1 id="onboarding-title" ref={titleRef} tabIndex={-1}>What should stay close?</h1>
                <p>Tap the parts you want in reach. Keep at least one.</p>
                <div className="ob-options">
                  {FOCUS_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className="ob-option"
                      aria-pressed={selectedFocus.includes(option.id)}
                      onClick={() => toggleFocus(option.id)}
                    >
                      <strong>{option.label}</strong>
                      <span>{option.desc}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h1 id="onboarding-title" ref={titleRef} tabIndex={-1}>When should LIFE check in?</h1>
                <p>This time stays on this device.</p>
                <div className="ob-chips" role="group" aria-label="Suggested check-in times">
                  {TIME_CHIPS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      className="ob-chip"
                      aria-pressed={checkInTime === value}
                      onClick={() => setCheckInTime(value)}
                    >
                      {formatChipLabel(value)}
                    </button>
                  ))}
                </div>
                <div className="ob-time">
                  <label htmlFor="life-check-in-time">Check-in time</label>
                  <input
                    id="life-check-in-time"
                    type="time"
                    value={checkInTime}
                    onChange={(event) => setCheckInTime(event.target.value || '08:00')}
                  />
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h1 id="onboarding-title" ref={titleRef} tabIndex={-1}>Can I remind you?</h1>
                <p>{reminderCopy}</p>
                {notifStatus === 'default' && (
                  <div className="ob-time">
                    <button type="button" className="lw-btn lw-btn-secondary" onClick={allowReminders}>
                      Allow reminders
                    </button>
                  </div>
                )}
              </>
            )}

            {step === 5 && (
              <>
                <h1 id="onboarding-title" ref={titleRef} tabIndex={-1}>Add the first thing</h1>
                <p>Type one real task. You can skip this and add it later.</p>
                <div className="ob-first-task">
                  <label className="lp-skip" htmlFor="life-first-task">First task for today</label>
                  <input
                    id="life-first-task"
                    value={firstTask}
                    onChange={(event) => setFirstTask(event.target.value)}
                    placeholder="What is one thing for today?"
                  />
                </div>
              </>
            )}

            {step === 6 && (
              <div className="ob-celebrate">
                <h1 id="onboarding-title" ref={titleRef} tabIndex={-1}>Your day is open</h1>
                <p>Today is ready. Search, capture, and the modules stay available from the sidebar.</p>
              </div>
            )}

            <div className="ob-actions">
              {step > 1 ? (
                <button type="button" className="lw-btn lw-btn-secondary" onClick={() => setStep((current) => current - 1)}>
                  Back
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                className="lw-btn lw-btn-primary"
                onClick={goNext}
                disabled={savingTask}
              >
                {step === LAST_STEP ? 'Open my day' : step === 5 && !firstTask.trim() ? 'Skip for now' : 'Continue'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InteractiveOnboarding;
