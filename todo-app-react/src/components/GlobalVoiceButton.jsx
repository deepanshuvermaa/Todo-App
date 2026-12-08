import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useAppStore from '@/store/useAppStore';
import { executeVoiceCommand } from '@/utils/voiceCommandRouter';
import { Mic, Square, Check, X, Inbox, Calendar } from 'lucide-react';

const GlobalVoiceButton = () => {
  const navigate = useNavigate();
  const store = useAppStore();

  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const recognition = useRef(null);
  const commitTimerRef = useRef(null);
  const handledRef = useRef(false);
  const latestContextRef = useRef({ navigate, store });
  latestContextRef.current = { navigate, store };

  const showQuickFeedback = (message) => {
    setFeedbackMessage(message);
    setShowFeedback(true);
    setTimeout(() => setShowFeedback(false), 3200);
  };

  const commitText = async (text) => {
    if (!text || handledRef.current) return;
    handledRef.current = true;
    setLiveTranscript('');
    try { recognition.current?.stop(); } catch {}
    const res = await executeVoiceCommand(text, latestContextRef.current);
    showQuickFeedback(res.response);
  };

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    setIsSupported(true);
    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setIsListening(true);
      handledRef.current = false;
      setLiveTranscript('');
    };

    rec.onresult = (event) => {
      let full = '';
      let isFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        full += event.results[i][0].transcript;
        if (event.results[i].isFinal) isFinal = true;
      }
      const cleaned = full.trim();
      if (!cleaned) return;
      setLiveTranscript(cleaned);

      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
      if (isFinal) {
        commitText(cleaned);
      } else {
        commitTimerRef.current = setTimeout(() => {
          commitText(cleaned);
        }, 700);
      }
    };

    rec.onerror = (event) => {
      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
      setIsListening(false);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        showQuickFeedback(`Voice error: ${event.error}`);
      }
    };

    rec.onend = () => {
      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
      setIsListening(false);
    };

    recognition.current = rec;
    return () => {
      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
      try { rec.stop(); } catch {}
    };
  }, []);

  const toggleListening = () => {
    if (!recognition.current) return;
    if (isListening) {
      if (liveTranscript) commitText(liveTranscript);
      else try { recognition.current.stop(); } catch {}
    } else {
      try { recognition.current.start(); } catch {}
    }
  };

  useEffect(() => {
    const onOpenCapture = () => {
      if (recognition.current) {
        if (!isListening) {
          try { recognition.current.start(); } catch {}
        }
      } else {
        navigate('/');
      }
    };
    window.addEventListener('life:open-voice-capture', onOpenCapture);
    return () => window.removeEventListener('life:open-voice-capture', onOpenCapture);
  }, [isListening, navigate]);

  if (!isSupported) return null;

  return (
    <div className="relative">
      <button
        data-tour="global-voice"
        onClick={toggleListening}
        className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all ${
          isListening
            ? 'bg-orange-600 border-orange-500 text-white animate-pulse shadow-sm'
            : 'bg-white dark:bg-[#131317] border-zinc-200/90 dark:border-white/[0.09] text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-white/[0.2]'
        }`}
        title={isListening ? 'Listening... Click to confirm' : 'Voice Capture'}
        aria-label={isListening ? 'Stop listening' : 'Start voice command'}
      >
        {isListening ? <Square size={13} className="fill-white" /> : <Mic size={14} />}
      </button>

      {/* Ambient Voice Capture Overlay Sheet (Image 1 Reference Pattern) */}
      <AnimatePresence>
        {isListening && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
            onClick={() => {
              handledRef.current = true;
              try { recognition.current?.stop(); } catch {}
              setIsListening(false);
            }}
          >
            <motion.div
              initial={{ y: 24, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 24, opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border border-gray-200/80 dark:border-white/[0.1] bg-gradient-to-b from-[#FCFBF8] via-[#FDF5F1] to-[#FFE7DF] dark:from-[#121215] dark:via-[#161619] dark:to-[#1A1518] p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <button
                  onClick={() => {
                    handledRef.current = true;
                    try { recognition.current?.stop(); } catch {}
                    setIsListening(false);
                  }}
                  className="w-9 h-9 rounded-full bg-white/80 dark:bg-white/[0.08] flex items-center justify-center text-gray-600 dark:text-gray-300 shadow-xs"
                >
                  <X className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-rose-600 dark:text-rose-400">
                  Live Capture
                </span>
                <div className="w-9" />
              </div>

              {/* Floating Live Parsed Card */}
              <div className="bg-white/95 dark:bg-[#121215]/95 rounded-2xl p-4 shadow-md border border-gray-100 dark:border-white/[0.08] min-h-[76px] mb-8">
                <div className="flex items-start gap-3">
                  <span className="mt-1 w-4 h-4 rounded-full border-2 border-dashed border-gray-300 dark:border-gray-600 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">
                      {liveTranscript || 'Speak a task, expense, or navigation command...'}
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                      <span className="inline-flex items-center gap-1">
                        <Inbox className="w-3 h-3" /> Command / Inbox
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                        <Calendar className="w-3 h-3" /> Instant Route
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Listening State + Animated Waveform */}
              <div className="text-center mb-6">
                <div className="text-sm font-bold text-gray-900 dark:text-white">Listening...</div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Say everything you need to get done.
                </p>

                <div className="mt-5 flex items-center justify-center gap-1 h-7">
                  {[0.3, 0.7, 0.5, 1, 0.6, 0.85, 0.4, 0.9, 0.55, 0.75, 0.45].map((h, i) => (
                    <motion.span
                      key={i}
                      animate={{ scaleY: [0.35, h, 0.35] }}
                      transition={{ duration: 0.75, repeat: Infinity, delay: i * 0.06 }}
                      className="w-1 h-6 rounded-full bg-rose-500/80 origin-center"
                    />
                  ))}
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex items-center justify-center gap-6">
                <button
                  onClick={() => {
                    handledRef.current = true;
                    try { recognition.current?.stop(); } catch {}
                    setIsListening(false);
                  }}
                  className="w-11 h-11 rounded-full bg-black/5 dark:bg-white/[0.08] flex items-center justify-center text-gray-600 dark:text-gray-300"
                  title="Stop"
                >
                  <Square className="w-4 h-4" />
                </button>
                <button
                  onClick={() => liveTranscript && commitText(liveTranscript)}
                  className="w-12 h-12 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg transition"
                  title="Run command"
                >
                  <Check className="w-5 h-5" strokeWidth={2.5} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showFeedback && !isListening && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="absolute right-0 top-11 z-50 px-3.5 py-2 rounded-xl bg-white dark:bg-[#1A1A1D] text-gray-900 dark:text-white text-xs font-semibold shadow-xl whitespace-nowrap border border-gray-200 dark:border-white/10"
          >
            {feedbackMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GlobalVoiceButton;
