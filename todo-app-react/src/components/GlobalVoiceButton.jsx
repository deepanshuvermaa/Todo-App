import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useAppStore from '@/store/useAppStore';
import { executeVoiceCommand } from '@/utils/voiceCommandRouter';
import { Mic, Square } from 'lucide-react';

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
        }, 600);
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

  if (!isSupported) return null;

  return (
    <div className="relative">
      <button
        onClick={toggleListening}
        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
          isListening
            ? 'bg-rose-600 text-white animate-pulse shadow-sm'
            : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs'
        }`}
        title={isListening ? 'Listening... Click to run' : 'Quick Voice Command'}
        aria-label={isListening ? 'Stop listening' : 'Start voice command'}
      >
        {isListening ? <Square size={15} className="fill-white" /> : <Mic size={16} />}
      </button>

      <AnimatePresence>
        {(isListening && liveTranscript) && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="absolute right-0 top-11 z-50 px-3 py-2 rounded-xl bg-gray-900 text-white text-xs font-medium shadow-lg whitespace-nowrap border border-white/10"
          >
            Hearing: "{liveTranscript}"
          </motion.div>
        )}

        {showFeedback && !isListening && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="absolute right-0 top-11 z-50 px-3.5 py-2 rounded-xl bg-white dark:bg-[#181C27] text-gray-900 dark:text-white text-xs font-semibold shadow-xl whitespace-nowrap border border-gray-200 dark:border-white/10"
          >
            {feedbackMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GlobalVoiceButton;
