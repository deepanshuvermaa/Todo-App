import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import useAppStore from '@/store/useAppStore';
import { planSmartIntents, executeSmartIntents } from '@/utils/smartIntentRouter';
import { collectSpeechTranscript } from '@/utils/speechCapture';
import { pushLiveNotification } from '@/services/notificationService';
import { haptics } from '@/utils/haptics';
import { Mic, MicOff } from 'lucide-react';

const OmniCaptureBar = () => {
  const navigate = useNavigate();
  const store = useAppStore();
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [lastResult, setLastResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    };
  }, []);

  const plannedActions = useMemo(
    () => (input.trim() ? planSmartIntents(input, store.habits) : []),
    [input, store.habits]
  );

  const runCapture = async (textOverride) => {
    const raw = (typeof textOverride === 'string' ? textOverride : input).trim();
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
      try { recognitionRef.current?.stop(); } catch { /* ignore */ }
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
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      const { transcript } = collectSpeechTranscript(event.results);
      if (transcript) {
        setInput(transcript);
      }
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
    <div className="life-capture">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCapture();
        }}
        className={listening ? 'is-listening' : undefined}
      >
        <button
          type="button"
          className="life-text-btn"
          aria-label={listening ? 'Stop listening' : 'Speak naturally'}
          onClick={toggleMic}
        >
          {listening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            listening
              ? 'Listening...'
              : 'Capture a task, expense, or note...'
          }
        />

        {input.trim() && (
          <button
            type="submit"
            className="lw-btn lw-btn-primary lw-btn-small"
            disabled={submitting}
          >
            {submitting ? 'Saving…' : 'Add'}
          </button>
        )}
      </form>

      {plannedActions.length > 0 && (
        <p className="life-quiet">
          Saves to {plannedActions.map((act) => act.label).join(', ')}
        </p>
      )}

      {lastResult && (
        <div className="life-plain-row">
          <span>Saved to {lastResult.saved.map((s) => s.label).join(', ')}</span>
          <span>
            {lastResult.saved[0]?.targetPath && (
              <button
                type="button"
                className="life-text-btn"
                onClick={() => navigate(lastResult.saved[0].targetPath)}
              >
                Open
              </button>
            )}
            <button type="button" className="life-text-btn" onClick={handleUndo}>
              Undo
            </button>
          </span>
        </div>
      )}

      {voiceError && <p className="life-quiet">{voiceError}</p>}
    </div>
  );
};

export default OmniCaptureBar;
