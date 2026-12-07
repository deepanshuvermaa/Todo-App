import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import useAppStore from '@/store/useAppStore';
import { planSmartIntents, executeSmartIntents } from '@/utils/smartIntentRouter';
import { pushLiveNotification } from '@/services/notificationService';
import { haptics } from '@/utils/haptics';
import {
  Mic,
  MicOff,
  Sparkles,
  CornerDownLeft,
  CheckCircle2,
  ArrowRight,
  RotateCcw
} from 'lucide-react';

const EXAMPLE_PROMPTS = [
  'I need to finish the client deck by 4pm today',
  'Spent 340 on McDonald\'s',
  'Had oats & coffee 380 kcal for breakfast',
  'Call Rohan tomorrow at 11am'
];

const BADGE_TONES = {
  task: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  reminder: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  expense: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  meal: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
  note: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-white/[0.08] dark:text-zinc-200 dark:border-white/[0.14]',
  link: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  habit_toggle: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
  habit_create: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
  movie: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30'
};

const OmniCaptureBar = () => {
  const navigate = useNavigate();
  const store = useAppStore();
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [lastResult, setLastResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const recognitionRef = useRef(null);
  const inputRef = useRef('');

  useEffect(() => {
    inputRef.current = input;
  }, [input]);

  useEffect(() => {
    return () => {
      try { recognitionRef.current?.stop(); } catch {}
    };
  }, []);

  const plannedActions = useMemo(
    () => (input.trim() ? planSmartIntents(input, store.habits) : []),
    [input, store.habits]
  );

  const runCapture = async (textOverride) => {
    const raw = (textOverride ?? input).trim();
    if (!raw || submitting) return;
    setSubmitting(true);
    setVoiceError('');
    try {
      const actions = planSmartIntents(raw, store.habits);
      const saved = await executeSmartIntents(actions, store);
      haptics.tick();
      setInput('');
      setLastResult({
        raw,
        saved,
        timestamp: Date.now()
      });

      const primary = saved[0];
      await pushLiveNotification({
        category: 'Smart Auto-Sort',
        headline: saved.map((s) => s.label).join(' + '),
        subtitle: primary?.summary || raw,
        badgeText: `${saved.length} Routed`,
        badgeTone: 'emerald',
        progress: 100
      });
    } catch (err) {
      setVoiceError(err?.message || 'Failed to route entry');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUndo = async () => {
    if (!lastResult?.saved?.length) return;
    const snapshot = lastResult;
    setInput(snapshot.raw);
    setLastResult(null);
    for (const item of snapshot.saved) {
      if (!item.recordId) continue;
      if (item.type === 'task') await store.deleteTask(item.recordId);
      else if (item.type === 'reminder') await store.deleteCallReminder(item.recordId);
      else if (item.type === 'expense') await store.deleteExpense(item.recordId);
      else if (item.type === 'meal') await store.deleteMeal(item.recordId);
      else if (item.type === 'habit_create') await store.deleteHabit(item.recordId);
      else if (item.type === 'link') await store.deleteLink(item.recordId);
      else if (item.type === 'movie') await store.deleteMovie(item.recordId);
      else if (item.type === 'note') await store.deleteNote(item.recordId);
    }
  };

  const toggleMic = () => {
    if (listening) {
      try { recognitionRef.current?.stop(); } catch {}
      setListening(false);
      return;
    }

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setVoiceError('Speech recognition is not supported in this browser.');
      return;
    }

    setVoiceError('');
    setLastResult(null);
    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognitionRef.current = recognition;

    let finalText = '';
    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalText += (finalText ? ' ' : '') + res[0].transcript.trim();
        } else {
          interim += res[0].transcript;
        }
      }
      setInput((finalText + (interim ? ' ' + interim : '')).trim());
    };
    recognition.onerror = (ev) => {
      if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        setVoiceError(`Voice error: ${ev.error}`);
      }
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div className="life-panel p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          <Sparkles size={13} className="text-[#EA580C]" />
          <span>Universal Voice & Smart Router</span>
        </div>
        <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
          tasks · reminders · expenses · meals · notes
        </span>
      </div>

      {/* Main Input + Mic Row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCapture();
        }}
        className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 transition ${
          listening
            ? 'border-[#EA580C] bg-orange-50/40 dark:bg-orange-500/10 ring-2 ring-orange-500/20'
            : 'border-zinc-200/90 dark:border-white/[0.1] bg-[#FAF9F5] dark:bg-[#16161B] focus-within:border-zinc-400 dark:focus-within:border-white/25'
        }`}
      >
        <button
          type="button"
          onClick={toggleMic}
          title={listening ? 'Stop listening' : 'Speak naturally'}
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition ${
            listening
              ? 'bg-[#EA580C] text-white animate-pulse shadow-sm'
              : 'bg-[#141413] hover:bg-black text-white dark:bg-[#FAFAFA] dark:hover:bg-white dark:text-[#09090B]'
          }`}
        >
          {listening ? <MicOff size={15} /> : <Mic size={15} />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            listening
              ? 'Listening... speak naturally (e.g. "Finish client deck by 4pm today")'
              : 'Speak or type anything — "Spent 340 on McDonald\'s" or "Finish deck by 4pm today"'
          }
          className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none min-w-0 px-1"
        />

        {input.trim() && (
          <button
            type="submit"
            onMouseDown={(e) => e.preventDefault()}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141413] hover:bg-black text-white dark:bg-[#FAFAFA] dark:hover:bg-white dark:text-[#09090B] text-xs font-semibold transition shrink-0"
          >
            <span>{submitting ? 'Routing...' : 'Auto-Sort'}</span>
            <CornerDownLeft size={12} />
          </button>
        )}
      </form>

      {/* Live Preview Route Chips OR Subtle Prompt Chips */}
      {plannedActions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Will route to:</span>
          {plannedActions.map((act, idx) => (
            <span
              key={idx}
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold ${
                BADGE_TONES[act.type] || BADGE_TONES.note
              }`}
            >
              <span>{act.label}</span>
              <span className="opacity-75 font-normal truncate max-w-[160px]">· {act.summary}</span>
            </span>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 mr-1">Examples:</span>
          {EXAMPLE_PROMPTS.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setInput(ex)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-zinc-100/90 dark:bg-white/[0.05] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-white/[0.1] border border-transparent hover:border-zinc-200 dark:hover:border-white/10 transition truncate max-w-[260px]"
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      {/* Confirmation Banner */}
      {lastResult && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-xs">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-medium">
            <CheckCircle2 size={14} className="shrink-0" />
            <span>
              Sorted into{' '}
              <strong>{lastResult.saved.map((s) => s.label).join(' + ')}</strong>
            </span>
          </div>
          <div className="flex items-center gap-3">
            {lastResult.saved[0]?.targetPath && (
              <button
                type="button"
                onClick={() => navigate(lastResult.saved[0].targetPath)}
                className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-semibold hover:underline"
              >
                <span>Open</span>
                <ArrowRight size={12} />
              </button>
            )}
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 text-gray-600 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white"
            >
              <RotateCcw size={12} />
              <span>Undo</span>
            </button>
          </div>
        </div>
      )}

      {voiceError && (
        <p className="text-xs text-rose-600 dark:text-rose-400">{voiceError}</p>
      )}
    </div>
  );
};

export default OmniCaptureBar;
