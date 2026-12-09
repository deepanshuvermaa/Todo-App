import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Text } from '@astryxdesign/core/Text';
import useAppStore from '@/store/useAppStore';
import { planSmartIntents, executeSmartIntents } from '@/utils/smartIntentRouter';
import { pushLiveNotification } from '@/services/notificationService';
import { haptics } from '@/utils/haptics';
import {
  Mic,
  MicOff,
  Sparkles,
  CornerDownLeft,
  ArrowRight,
  RotateCcw
} from 'lucide-react';

const EXAMPLE_PROMPTS = [
  'I need to finish the client deck by 4pm today',
  'Spent 340 on McDonald\'s',
  'Had oats & coffee 380 kcal for breakfast',
  'Call Rohan tomorrow at 11am'
];

const BADGE_VARIANTS = {
  task: 'blue',
  reminder: 'yellow',
  expense: 'green',
  meal: 'orange',
  note: 'neutral',
  link: 'cyan',
  habit_toggle: 'purple',
  habit_create: 'purple',
  movie: 'pink'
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
    <Card elevation="low" padding={4}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold">
            <Sparkles size={14} className="text-[#225BFF]" />
            <span>Universal Voice &amp; Smart Router</span>
          </div>
          <Text type="supporting" color="secondary">
            tasks · reminders · expenses · meals · notes
          </Text>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCapture();
          }}
          className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 transition ${
            listening
              ? 'border-[#225BFF] bg-blue-500/10 ring-2 ring-[#225BFF]/20'
              : 'border-black/10 dark:border-white/[0.12] focus-within:border-[#225BFF]'
          }`}
        >
          <IconButton
            label={listening ? 'Stop listening' : 'Speak naturally'}
            icon={listening ? <MicOff size={16} /> : <Mic size={16} />}
            variant={listening ? 'primary' : 'secondary'}
            size="sm"
            onClick={toggleMic}
          />

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              listening
                ? 'Listening... speak naturally (e.g. "Finish client deck by 4pm today")'
                : 'Speak or type anything — "Spent 340 on McDonald\'s" or "Finish deck by 4pm today"'
            }
            className="flex-1 bg-transparent text-sm focus:outline-none min-w-0 px-1 placeholder:text-zinc-400"
          />

          {input.trim() && (
            <Button
              type="submit"
              label={submitting ? 'Routing...' : 'Auto-Sort'}
              icon={<CornerDownLeft size={16} />}
              variant="primary"
              size="sm"
              isDisabled={submitting}
              isLoading={submitting}
              onClick={() => runCapture()}
            />
          )}
        </form>

        {plannedActions.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Text type="supporting" color="secondary">Will route to:</Text>
            {plannedActions.map((act, idx) => (
              <Badge
                key={idx}
                label={`${act.label} · ${act.summary}`}
                variant={BADGE_VARIANTS[act.type] || 'neutral'}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <Text type="supporting" color="secondary">Examples:</Text>
            {EXAMPLE_PROMPTS.map((ex) => (
              <Button
                key={ex}
                label={ex}
                variant="ghost"
                size="sm"
                onClick={() => setInput(ex)}
              />
            ))}
          </div>
        )}

        {lastResult && (
          <Banner
            status="success"
            container="card"
            title={`Sorted into ${lastResult.saved.map((s) => s.label).join(' + ')}`}
            endContent={
              <div className="flex items-center gap-2">
                {lastResult.saved[0]?.targetPath && (
                  <Button
                    label="Open"
                    icon={<ArrowRight size={16} />}
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(lastResult.saved[0].targetPath)}
                  />
                )}
                <Button
                  label="Undo"
                  icon={<RotateCcw size={16} />}
                  variant="ghost"
                  size="sm"
                  onClick={handleUndo}
                />
              </div>
            }
          />
        )}

        {voiceError && <Banner status="error" container="card" title={voiceError} />}
      </div>
    </Card>
  );
};

export default OmniCaptureBar;
