import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useAppStore from '@/store/useAppStore';
import { executeVoiceCommand } from '@/utils/voiceCommandRouter';
import { Mic, Square, Send, Trash2, Volume2, VolumeX } from 'lucide-react';

const VoiceCommands = () => {
  const navigate = useNavigate();
  const store = useAppStore();

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSupported, setIsSupported] = useState(false);
  const [speakResponses, setSpeakResponses] = useState(false);
  const [command, setCommand] = useState('');
  const [result, setResult] = useState('');
  const [history, setHistory] = useState([]);

  const recognition = useRef(null);
  const commitTimerRef = useRef(null);
  const handledRef = useRef(false);
  const contextRef = useRef({ navigate, store });
  contextRef.current = { navigate, store };

  const runCommand = async (rawText) => {
    const trimmed = (rawText || '').trim();
    if (!trimmed) return;
    handledRef.current = true;
    try { recognition.current?.stop(); } catch {}

    const { action, response } = await executeVoiceCommand(trimmed, contextRef.current);
    setResult(response);

    if (speakResponses && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(response);
      utterance.rate = 1.08;
      window.speechSynthesis.speak(utterance);
    }

    setHistory((prev) => [
      {
        id: Date.now(),
        timestamp: new Date().toLocaleTimeString(),
        command: trimmed,
        action,
        response
      },
      ...prev.slice(0, 9)
    ]);
  };

  const runCommandRef = useRef(runCommand);
  runCommandRef.current = runCommand;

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
      setTranscript(cleaned);

      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
      if (isFinal) {
        if (!handledRef.current) runCommandRef.current(cleaned);
      } else {
        commitTimerRef.current = setTimeout(() => {
          if (!handledRef.current) runCommandRef.current(cleaned);
        }, 600);
      }
    };

    rec.onerror = (event) => {
      if (commitTimerRef.current) clearTimeout(commitTimerRef.current);
      setIsListening(false);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setResult(`Speech error: ${event.error}`);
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
      if (transcript && !handledRef.current) runCommand(transcript);
      else try { recognition.current.stop(); } catch {}
    } else {
      setTranscript('');
      setResult('');
      try { recognition.current.start(); } catch {}
    }
  };

  const commands = [
    { text: 'Open expenses', description: 'Instantly navigates to Expenses & Budget' },
    { text: 'Go to notes', description: 'Opens Notes Vault' },
    { text: 'Show sunday ritual', description: 'Opens Sunday Weekly Ritual' },
    { text: 'Add task review Q4 roadmap', description: 'Creates a task immediately' },
    { text: 'Add expense 250 lunch', description: 'Logs ₹250 expense cleanly' },
    { text: 'Create note architecture ideas', description: 'Saves a new note in Voice Notes' },
    { text: 'Dark mode / Light mode', description: 'Toggles application theme' }
  ];

  return (
    <div className="voice-commands max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Voice Commands
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Instant speech-to-action router for navigation, tasks, expenses, notes, and theme control
          </p>
        </div>

        <button
          onClick={() => setSpeakResponses(!speakResponses)}
          className="btn-secondary inline-flex items-center gap-2 self-start sm:self-auto"
        >
          {speakResponses ? <Volume2 size={16} className="text-indigo-500" /> : <VolumeX size={16} />}
          <span>{speakResponses ? 'Voice Feedback On' : 'Voice Feedback Off'}</span>
        </button>
      </div>

      {!isSupported && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-sm text-rose-700 dark:text-rose-300">
          Browser SpeechRecognition is unavailable here. You can still run any command using the text box below.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-6">
          <div className="life-panel p-6 text-center space-y-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white text-left">Live Voice Capture</h2>

            <div className="py-4 flex flex-col items-center gap-3">
              <button
                onClick={toggleListening}
                disabled={!isSupported}
                className={`w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-md disabled:opacity-40 ${
                  isListening
                    ? 'bg-rose-600 text-white animate-pulse scale-105'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                {isListening ? <Square size={26} className="fill-white" /> : <Mic size={28} />}
              </button>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                {isListening ? 'Listening (auto-executes cleanly)...' : 'Click microphone and speak'}
              </p>
            </div>

            {transcript && (
              <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/20 text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Heard</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white mt-0.5">{transcript}</p>
              </div>
            )}

            {result && (
              <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Executed</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white mt-0.5">{result}</p>
              </div>
            )}
          </div>

          <div className="life-panel p-6 space-y-3">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Test or Type Command</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && command.trim()) {
                    runCommand(command);
                    setCommand('');
                  }
                }}
                placeholder="e.g. open expenses, add task call Sam..."
                className="input-field flex-1"
              />
              <button
                onClick={() => {
                  if (command.trim()) {
                    runCommand(command);
                    setCommand('');
                  }
                }}
                className="btn-primary inline-flex items-center gap-1.5"
              >
                <Send size={15} />
                <span>Run</span>
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="life-panel p-6 space-y-3">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Supported Commands</h3>
            <div className="space-y-2.5">
              {commands.map((cmd, idx) => (
                <button
                  key={idx}
                  onClick={() => runCommand(cmd.text)}
                  className="w-full text-left p-3 rounded-xl bg-gray-50 dark:bg-[#181C27] border border-gray-200/70 dark:border-white/[0.06] hover:border-indigo-400 transition block"
                >
                  <p className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    "{cmd.text}"
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{cmd.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="life-panel p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">History</h3>
              {history.length > 0 && (
                <button
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-500 hover:underline"
                >
                  <Trash2 size={13} />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">No commands executed yet</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {history.map((item) => (
                  <div key={item.id} className="p-3 rounded-xl bg-gray-50 dark:bg-[#181C27] border border-gray-200/60 dark:border-white/[0.06]">
                    <div className="flex justify-between items-center text-xs text-gray-500 mb-1">
                      <span>{item.timestamp}</span>
                      <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-semibold">
                        {item.action}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{item.command}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{item.response}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceCommands;
