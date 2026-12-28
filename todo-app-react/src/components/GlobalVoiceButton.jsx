import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useAppStore from '@/store/useAppStore';
import { executeVoiceCommand } from '@/utils/voiceCommandRouter';
import { collectSpeechTranscript } from '@/utils/speechCapture';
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
  const handledRef = useRef(false);
  const latestTranscriptRef = useRef('');
  const latestContextRef = useRef({ navigate, store });
  latestContextRef.current = { navigate, store };

  const showQuickFeedback = (message) => {
    setFeedbackMessage(message);
    setShowFeedback(true);
    setTimeout(() => setShowFeedback(false), 3200);
  };

  const commitText = async (text) => {
    const clean = (text || '').trim();
    if (!clean || handledRef.current) return;
    handledRef.current = true;
    latestTranscriptRef.current = '';
    setLiveTranscript('');
    try { recognition.current?.stop(); } catch { /* ignore */ }
    const res = await executeVoiceCommand(clean, latestContextRef.current);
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
      latestTranscriptRef.current = '';
      setLiveTranscript('');
    };

    rec.onresult = (event) => {
      const { transcript, allFinal } = collectSpeechTranscript(event.results);
      if (!transcript) return;
      latestTranscriptRef.current = transcript;
      setLiveTranscript(transcript);
      if (allFinal) {
        commitText(transcript);
      }
    };

    rec.onerror = (event) => {
      setIsListening(false);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        showQuickFeedback(`Voice error: ${event.error}`);
      }
    };

    rec.onend = () => {
      setIsListening(false);
      if (latestTranscriptRef.current && !handledRef.current) {
        commitText(latestTranscriptRef.current);
      }
    };

    recognition.current = rec;
    return () => {
      try { rec.stop(); } catch { /* ignore */ }
    };
  }, []);

  const toggleListening = () => {
    if (!recognition.current) return;
    if (isListening) {
      if (liveTranscript) commitText(liveTranscript);
      else try { recognition.current.stop(); } catch { /* ignore */ }
    } else {
      try { recognition.current.start(); } catch { /* ignore */ }
    }
  };

  useEffect(() => {
    const onOpenCapture = () => {
      if (recognition.current) {
        if (!isListening) {
          try { recognition.current.start(); } catch { /* ignore */ }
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
        className={`lw-icon-btn ${isListening ? 'is-listening' : ''}`}
        title={isListening ? 'Listening... Click to confirm' : 'Voice Capture'}
        aria-label={isListening ? 'Stop listening' : 'Start voice command'}
      >
        {isListening ? <Square size={13} className="fill-white" /> : <Mic size={14} />}
      </button>

      <AnimatePresence>
        {isListening && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="life-voice-overlay"
            onClick={() => {
              handledRef.current = true;
              try { recognition.current?.stop(); } catch { /* ignore */ }
              setIsListening(false);
            }}
          >
            <motion.div
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 12, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="life-voice-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Voice capture"
            >
              <div className="life-voice-head">
                <p>Listening</p>
                <button
                  type="button"
                  className="life-text-btn"
                  onClick={() => {
                    handledRef.current = true;
                    try { recognition.current?.stop(); } catch { /* ignore */ }
                    setIsListening(false);
                  }}
                >
                  Close
                </button>
              </div>

              <p className="life-voice-live">
                {liveTranscript || 'Speak a task, an expense, or a screen to open.'}
              </p>

              <div className="life-voice-wave" aria-hidden="true">
                {[0.3, 0.7, 0.5, 1, 0.6, 0.85, 0.4, 0.9, 0.55, 0.75, 0.45].map((h, i) => (
                  <motion.span
                    key={i}
                    animate={{ scaleY: [0.35, h, 0.35] }}
                    transition={{ duration: 0.75, repeat: Infinity, delay: i * 0.06 }}
                  />
                ))}
              </div>

              <div className="life-voice-actions">
                <button
                  type="button"
                  className="life-text-btn"
                  onClick={() => {
                    handledRef.current = true;
                    try { recognition.current?.stop(); } catch { /* ignore */ }
                    setIsListening(false);
                  }}
                >
                  Stop
                </button>
                <button
                  type="button"
                  className="lw-btn lw-btn-primary"
                  onClick={() => liveTranscript && commitText(liveTranscript)}
                >
                  Run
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
            className="life-voice-toast"
          >
            {feedbackMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GlobalVoiceButton;
