import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square } from 'lucide-react';

const VoiceButton = ({ onResult, onVoiceResult, className = '', title }) => {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const recognition = useRef(null);
  const callbackRef = useRef(onResult || onVoiceResult);
  const commitTimerRef = useRef(null);
  const lastTranscriptRef = useRef('');

  callbackRef.current = onResult || onVoiceResult;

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
      lastTranscriptRef.current = '';
    };

    rec.onresult = (event) => {
      let fullText = '';
      let isFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        fullText += event.results[i][0].transcript;
        if (event.results[i].isFinal) isFinal = true;
      }
      const cleaned = fullText.trim();
      if (!cleaned) return;
      lastTranscriptRef.current = cleaned;

      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);

      if (isFinal) {
        callbackRef.current?.(cleaned);
        try { rec.stop(); } catch {}
      } else {
        // Fast auto-commit after 700ms pause
        commitTimerRef.current = setTimeout(() => {
          if (lastTranscriptRef.current) {
            callbackRef.current?.(lastTranscriptRef.current);
            lastTranscriptRef.current = '';
            try { rec.stop(); } catch {}
          }
        }, 700);
      }
    };

    rec.onerror = () => {
      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
      setIsListening(false);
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
      if (lastTranscriptRef.current) {
        callbackRef.current?.(lastTranscriptRef.current);
        lastTranscriptRef.current = '';
      }
      try { recognition.current.stop(); } catch {}
    } else {
      try { recognition.current.start(); } catch {}
    }
  };

  if (!isSupported) return null;

  return (
    <button
      type="button"
      onClick={toggleListening}
      className={`voice-button ${isListening ? 'listening' : ''} ${className}`}
      title={title || (isListening ? 'Listening... click to finish' : 'Voice dictation')}
    >
      {isListening ? <Square size={15} className="fill-rose-500 text-rose-500" /> : <Mic size={16} />}
    </button>
  );
};

export default VoiceButton;
