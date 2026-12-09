import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckSquare,
  Flame,
  ReceiptText,
  Compass,
  Utensils,
  FileText,
  Bell,
  Volume2,
  Check,
  ChevronRight,
  ChevronLeft,
  X
} from 'lucide-react';
import { LivePushCard } from '@/components/LivePushBanner';
import { pushLiveNotification, requestNotificationAccess } from '@/services/notificationService';
import AlarmSoundManager from '@/features/alarms/AlarmSoundManager';
import BrandMark from '@/components/BrandMark';

const STORAGE_KEY = 'life_onboarding_v2';
const PREFS_KEY = 'life_user_ritual_prefs';

const FOCUS_OPTIONS = [
  { id: 'tasks', label: 'Tasks & Schedule', desc: 'Daily focus & time blocks', Icon: CheckSquare },
  { id: 'habits', label: 'Atomic Habits', desc: '12-week heatmap & streaks', Icon: Flame },
  { id: 'expenses', label: 'Receipt OCR', desc: 'Scan bills into categories', Icon: ReceiptText },
  { id: 'sunday', label: 'Sunday Ritual', desc: 'Weekly review & execution spine', Icon: Compass },
  { id: 'meals', label: 'Meal Plan', desc: '7-day nutrition groups', Icon: Utensils },
  { id: 'notes', label: 'Notes Vault', desc: 'Code, links & paper previews', Icon: FileText }
];

const HOURS = ['06', '07', '08', '09', '10', '11', '12'];
const MINUTES = ['00', '15', '30', '45'];
const PERIODS = ['AM', 'PM'];

const TOUR_STOPS = [
  {
    selector: '[data-tour="new-task"]',
    title: 'Capture tasks cleanly',
    body: 'Open Tasks or type natural language like "Submit deck tomorrow at 3pm !high".'
  },
  {
    selector: '[data-tour="global-search"]',
    title: 'Instant command search',
    body: 'Press Ctrl+K anytime to jump directly to any task, note, receipt, or view.'
  },
  {
    selector: '[data-tour="global-voice"]',
    title: 'Fast ambient voice capture',
    body: 'Speak hands-free to navigate anywhere or dictate tasks and expenses live.'
  },
  {
    selector: '[data-tour="sidebar-ritual"]',
    title: 'Weekly Sunday Ritual',
    body: 'Review wins, set focus pillars, and plan Mon–Thu on your dark execution spine.'
  }
];

const InteractiveOnboarding = ({ forceOpen = false, onClose }) => {
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState('splash'); // splash | steps | tour
  const [step, setStep] = useState(1); // 1: focus, 2: schedule wheel, 3: notifications
  const [selectedFocus, setSelectedFocus] = useState(['tasks', 'habits', 'sunday']);
  const [hour, setHour] = useState('08');
  const [minute, setMinute] = useState('00');
  const [period, setPeriod] = useState('AM');
  const [notifStatus, setNotifStatus] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [previewSample, setPreviewSample] = useState('focus'); // focus | streak
  const [tourIndex, setTourIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);

  useEffect(() => {
    if (forceOpen) {
      setVisible(true);
      setPhase('steps');
      setStep(1);
      setTourIndex(0);
      return;
    }
    try {
      const done = localStorage.getItem(STORAGE_KEY);
      if (!done) {
        setVisible(true);
        setPhase('splash');
      }
    } catch {}
  }, [forceOpen]);

  // Brief brand splash transition (Image 7 Mobbin pattern)
  useEffect(() => {
    if (!visible || phase !== 'splash') return;
    const t = setTimeout(() => setPhase('steps'), 850);
    return () => clearTimeout(t);
  }, [visible, phase]);

  // Spotlight tracker for Guided Tour (Image 5 Swiggy pattern)
  const measureTourTarget = useCallback(() => {
    if (phase !== 'tour') return;
    const stop = TOUR_STOPS[tourIndex];
    if (!stop) return;
    const el = document.querySelector(stop.selector);
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setTargetRect({
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height
        });
        return;
      }
    }
    setTargetRect(null);
  }, [phase, tourIndex]);

  useEffect(() => {
    measureTourTarget();
    window.addEventListener('resize', measureTourTarget);
    return () => window.removeEventListener('resize', measureTourTarget);
  }, [measureTourTarget]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        finishAll(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible]);

  const finishAll = (startTour = false) => {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          focusAreas: selectedFocus,
          checkInTime: `${hour}:${minute} ${period}`,
          updatedAt: new Date().toISOString()
        })
      );
      window.dispatchEvent(new Event('life:prefs-updated'));
    } catch {}

    if (startTour) {
      setPhase('tour');
      setTourIndex(0);
      return;
    }

    setVisible(false);
    if (onClose) onClose();
  };

  const toggleFocus = (id) => {
    setSelectedFocus((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const handleArmNotifications = async () => {
    AlarmSoundManager.unlockAudio();
    AlarmSoundManager.playTestSound('gentle', 500);
    const perm = await requestNotificationAccess();
    setNotifStatus(perm);
    await pushLiveNotification({
      category: 'Focus & Alarms',
      headline: 'Live alerts armed',
      subtitle: `Daily check-in set for ${hour}:${minute} ${period}. PWA sound & push ready.`,
      badgeText: perm === 'granted' ? 'Active' : 'Preview',
      badgeTone: 'emerald',
      progress: 100
    });
  };

  if (!visible) return null;

  // Phase 0: Crisp Brand Splash (Image 7)
  if (phase === 'splash') {
    return (
      <div
        onClick={() => setPhase('steps')}
        className="fixed inset-0 z-[80] bg-[#08080A] flex flex-col items-center justify-center p-6 cursor-pointer"
      >
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex flex-col items-center gap-5"
        >
          <BrandMark size={64} className="shadow-2xl" />
          <div className="text-sm font-semibold tracking-[0.2em] uppercase text-zinc-300">
            Astryx OS
          </div>
          <div className="flex items-center gap-2">
            {[0, 1, 2].map((d) => (
              <motion.span
                key={d}
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.18 }}
                className="w-2 h-2 rounded-full bg-white"
              />
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  // Phase 2: Interactive Guided Workspace Spotlight Tour (Image 5 Swiggy Pattern)
  if (phase === 'tour') {
    const stop = TOUR_STOPS[tourIndex];
    const isLast = tourIndex === TOUR_STOPS.length - 1;
    const calloutTop = targetRect
      ? Math.min(window.innerHeight - 190, targetRect.top + targetRect.height + 24)
      : Math.max(120, window.innerHeight / 2 - 90);
    const calloutLeft = targetRect
      ? Math.max(16, Math.min(window.innerWidth - 336, targetRect.left - 40))
      : Math.max(16, window.innerWidth / 2 - 160);

    return (
      <div className="fixed inset-0 z-[80]">
        {/* Transparent click-catcher outside cutout so the highlighted control stays 100% crisp & legible */}
        <div
          className="absolute inset-0 cursor-pointer"
          onClick={() => (isLast ? finishAll(false) : setTourIndex((i) => i + 1))}
        />

        {/* Highlight Cutout Over Live Element */}
        {targetRect ? (
          <motion.div
            key={tourIndex}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              top: targetRect.top - 6,
              left: targetRect.left - 6,
              width: targetRect.width + 12,
              height: targetRect.height + 12
            }}
            className="fixed rounded-2xl border-2 border-indigo-400 bg-transparent shadow-[0_0_0_9999px_rgba(0,0,0,0.68),0_0_28px_rgba(99,102,241,0.55)] pointer-events-none"
          />
        ) : (
          <div className="absolute inset-0 bg-black/68 pointer-events-none" />
        )}

        {/* Crisp Annotation Pointer + Okay, Got It Pill (Image 5) */}
        <motion.div
          key={`tip-${tourIndex}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ top: calloutTop, left: calloutLeft }}
          className="fixed w-[310px] z-[85] space-y-3"
        >
          {targetRect && (
            <svg width="36" height="28" viewBox="0 0 36 28" fill="none" className="text-amber-400 ml-6">
              <path
                d="M18 26 C 10 18, 12 8, 22 3 M22 3 L14 3 M22 3 L23 11"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          <div className="bg-[#121215] text-white border border-white/15 rounded-2xl p-4 shadow-2xl">
            <div className="flex items-center justify-between text-[11px] font-mono text-gray-400 mb-1">
              <span>TOUR {tourIndex + 1} / {TOUR_STOPS.length}</span>
              <button onClick={() => finishAll(false)} className="hover:text-white">
                Skip
              </button>
            </div>
            <h4 className="text-base font-bold tracking-tight">{stop.title}</h4>
            <p className="text-xs text-gray-300 mt-1 leading-relaxed">{stop.body}</p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                onClick={() => (isLast ? finishAll(false) : setTourIndex((i) => i + 1))}
                className="px-4 py-2 rounded-xl bg-white text-gray-900 text-xs font-bold hover:bg-gray-100 transition shadow"
              >
                {isLast ? 'Okay, Got It' : 'Okay, Got It ->'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // Phase 1: 3-Step Interactive Setup Sheet
  return (
    <div className="fixed inset-0 z-[75] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        style={{
          backgroundColor: 'var(--color-background-surface, #FFFFFF)',
          color: 'var(--color-text-primary, #0A1317)'
        }}
        className="w-full max-w-lg border border-black/10 dark:border-white/[0.12] rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Top Stepper Header (Image 6 Headway / Atoms style) */}
        <div className="px-6 pt-5 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                onClick={() => setStep(n)}
                className={`h-6 px-2.5 rounded-full text-xs font-semibold transition ${
                  step === n
                    ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                    : n < step
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-gray-200/70 dark:bg-white/[0.06] text-gray-500'
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          <button
            onClick={() => finishAll(false)}
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 hover:text-gray-700 dark:hover:text-white"
          >
            <span>Skip</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="px-6 py-4">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="s1"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-4"
              >
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                    What matters most right now?
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Pick the systems you want at the center of your workspace.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {FOCUS_OPTIONS.map(({ id, label, desc, Icon }) => {
                    const active = selectedFocus.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleFocus(id)}
                        className={`p-3.5 rounded-2xl border text-left transition ${
                          active
                            ? 'bg-blue-50/70 dark:bg-blue-500/10 border-[#225BFF] ring-1 ring-[#225BFF]/30 shadow-xs'
                            : 'bg-zinc-50 dark:bg-white/[0.04] border-zinc-200 dark:border-white/[0.08] hover:border-zinc-300 dark:hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <Icon className={`w-4 h-4 ${active ? 'text-[#225BFF] dark:text-blue-400' : 'text-zinc-500 dark:text-zinc-400'}`} />
                          {active && (
                            <span className="w-4 h-4 rounded-full bg-[#225BFF] text-white flex items-center justify-center">
                              <Check className="w-2.5 h-2.5" strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-zinc-900 dark:text-white">{label}</div>
                        <div className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">{desc}</div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="s2"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                    When is your daily check-in?
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Set your preferred reminder window for tasks and habit streaks.
                  </p>
                </div>

                {/* Tactile 3-Column Wheel-Style Selector (Image 4 Pattern) */}
                <div className="relative bg-white dark:bg-[#18181B] border border-gray-200/80 dark:border-white/[0.08] rounded-2xl p-4">
                  <div className="grid grid-cols-3 gap-2 items-center text-center">
                    <div className="space-y-1 max-h-40 overflow-y-auto py-1">
                      {HOURS.map((h) => (
                        <button
                          key={h}
                          onClick={() => setHour(h)}
                          className={`w-full py-1.5 rounded-xl font-mono text-base transition ${
                            hour === h
                              ? 'bg-gray-100 dark:bg-white/[0.1] font-bold text-gray-900 dark:text-white'
                              : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                          }`}
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-1 py-1">
                      {MINUTES.map((m) => (
                        <button
                          key={m}
                          onClick={() => setMinute(m)}
                          className={`w-full py-1.5 rounded-xl font-mono text-base transition ${
                            minute === m
                              ? 'bg-gray-100 dark:bg-white/[0.1] font-bold text-gray-900 dark:text-white'
                              : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-2 py-1">
                      {PERIODS.map((p) => (
                        <button
                          key={p}
                          onClick={() => setPeriod(p)}
                          className={`w-full py-2.5 rounded-xl font-semibold text-sm transition ${
                            period === p
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-gray-50 dark:bg-white/[0.04] text-gray-500 hover:text-gray-900'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-100 dark:border-white/[0.06] text-center text-xs text-gray-500">
                    Daily nudge at <span className="font-semibold text-gray-900 dark:text-white">{hour}:{minute} {period}</span>
                  </div>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="s3"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-4"
              >
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                    Live Progress Notifications
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Preview how Astryx delivers real-time progress alerts and PWA audio.
                  </p>
                </div>

                {/* Card Switcher + Authentic Image 3 Push Notification Preview */}
                <div className="flex gap-2">
                  {[
                    { id: 'focus', label: 'Task / Focus Card' },
                    { id: 'streak', label: 'Milestone Card' }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setPreviewSample(tab.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                        previewSample === tab.id
                          ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'
                          : 'bg-gray-200/70 dark:bg-white/[0.06] text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex justify-center py-2">
                  {previewSample === 'focus' ? (
                    <LivePushCard
                      item={{
                        id: 'preview-1',
                        appLabel: 'Astryx',
                        category: 'Tasks',
                        headline: 'Arriving at Inbox Zero in 2 tasks',
                        subtitle: '4 of 6 today completed · Scheduled check-in ' + hour + ':' + minute + ' ' + period,
                        badgeText: 'On Track',
                        badgeTone: 'emerald',
                        progress: 68,
                        timestamp: `${hour}:${minute}`
                      }}
                    />
                  ) : (
                    <LivePushCard
                      item={{
                        id: 'preview-2',
                        appLabel: 'Astryx',
                        category: 'Focus Session',
                        headline: 'Deep Work Block · Step 3 of 4',
                        subtitle: '25:00 focus sprint ringing cleanly across PWA & speakers',
                        badgeText: 'Active',
                        badgeTone: 'indigo',
                        steps: [
                          { label: 'Queued', done: true },
                          { label: 'Focus', done: true },
                          { label: 'Review', done: false },
                          { label: 'Done', done: false }
                        ],
                        activeStep: 2,
                        timestamp: 'Now'
                      }}
                    />
                  )}
                </div>

                <button
                  onClick={handleArmNotifications}
                  className="w-full py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition"
                >
                  <Bell className="w-4 h-4" />
                  <Volume2 className="w-4 h-4" />
                  <span>
                    {notifStatus === 'granted'
                      ? 'Notifications Armed — Send Live Test Alert'
                      : 'Enable Live Notifications & Sound Preview'}
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Navigation */}
        <div
          style={{ backgroundColor: 'var(--color-background-body, #F1F4F7)' }}
          className="px-6 py-4 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3"
        >
          {step > 1 ? (
            <button
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.06]"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              className="px-6 py-2.5 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition"
            >
              <span>Continue</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => finishAll(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/[0.06]"
              >
                Enter App
              </button>
              <button
                onClick={() => finishAll(true)}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow"
              >
                <span>Start 15s Tour</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default InteractiveOnboarding;
