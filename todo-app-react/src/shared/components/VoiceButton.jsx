import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square } from 'lucide-react';
import { collectSpeechTranscript } from '@/utils/speechCapture';

const VoiceButton = ({ onResult, onVoiceResult, className = '', title, label }) => {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const recognition = useRef(null);
  const callbackRef = useRef(onResult || onVoiceResult);
  const handledRef = useRef(false);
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
      handledRef.current = false;
      lastTranscriptRef.current = '';
    };

    rec.onresult = (event) => {
      const { transcript, allFinal } = collectSpeechTranscript(event.results);
      if (!transcript) return;
      lastTranscriptRef.current = transcript;

      if (allFinal && !handledRef.current) {
        handledRef.current = true;
        callbackRef.current?.(transcript);
        lastTranscriptRef.current = '';
        try { rec.stop(); } catch { /* ignore */ }
      }
    };

    rec.onerror = () => {
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
      if (lastTranscriptRef.current && !handledRef.current) {
        handledRef.current = true;
        callbackRef.current?.(lastTranscriptRef.current);
        lastTranscriptRef.current = '';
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
      if (lastTranscriptRef.current) {
        callbackRef.current?.(lastTranscriptRef.current);
        lastTranscriptRef.current = '';
      }
      try { recognition.current.stop(); } catch { /* ignore */ }
    } else {
      try { recognition.current.start(); } catch { /* ignore */ }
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
      {label ? <span>{isListening ? 'Stop' : label}</span> : null}
    </button>
  );
};

export default VoiceButton;
