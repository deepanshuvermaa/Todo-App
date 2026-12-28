import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Screen, { ScreenAction } from '@/components/Screen';
import useAppStore from '@/store/useAppStore';
import { executeVoiceCommand } from '@/utils/voiceCommandRouter';
import { collectSpeechTranscript } from '@/utils/speechCapture';
import { Mic, Square } from 'lucide-react';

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
  const handledRef = useRef(false);
  const contextRef = useRef({ navigate, store });
  contextRef.current = { navigate, store };

  const runCommand = async (rawText) => {
    const trimmed = (rawText || '').trim();
    if (!trimmed) return;
    handledRef.current = true;
    try { recognition.current?.stop(); } catch { /* ignore */ }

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

    const latestRef = { current: '' };

    rec.onstart = () => {
      setIsListening(true);
      handledRef.current = false;
      latestRef.current = '';
    };

    rec.onresult = (event) => {
      const { transcript, allFinal } = collectSpeechTranscript(event.results);
      if (!transcript) return;
      latestRef.current = transcript;
      setTranscript(transcript);

      if (allFinal && !handledRef.current) {
        runCommandRef.current(transcript);
      }
    };

    rec.onerror = (event) => {
      setIsListening(false);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setResult(`Speech error: ${event.error}`);
      }
    };

    rec.onend = () => {
      setIsListening(false);
      if (latestRef.current && !handledRef.current) {
        runCommandRef.current(latestRef.current);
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
      if (transcript && !handledRef.current) runCommand(transcript);
      else try { recognition.current.stop(); } catch { /* ignore */ }
    } else {
      setTranscript('');
      setResult('');
      try { recognition.current.start(); } catch { /* ignore */ }
    }
  };

  const commands = [
    { text: 'Open expenses', description: 'Opens Money' },
    { text: 'Go to notes', description: 'Opens Notes' },
    { text: 'Show sunday ritual', description: 'Opens Week in review' },
    { text: 'Add task review Q4 roadmap', description: 'Creates a task immediately' },
    { text: 'Add expense 250 lunch', description: 'Logs a ₹250 lunch expense' },
    { text: 'Create note architecture ideas', description: 'Saves a new note' },
    { text: 'Dark mode / Light mode', description: 'Toggles application theme' }
  ];

  return (
    <Screen
      title="Voice"
      meta="Speak or type a command to add tasks, expenses, notes, or change the theme."
      actions={
        <ScreenAction
          label={speakResponses ? 'Voice feedback on' : 'Voice feedback off'}
          onClick={() => setSpeakResponses(!speakResponses)}
        />
      }
    >
      {!isSupported && (
        <p className="life-quiet">Speech recognition is unavailable here. Type a command below.</p>
      )}

      <section className="life-section">
        <h2>Live capture</h2>
        <div className="life-plain-row">
          <button
            type="button"
            onClick={toggleListening}
            disabled={!isSupported}
            className={`lw-btn ${isListening ? 'lw-btn-secondary' : 'lw-btn-primary'} lw-btn-small`}
          >
            {isListening ? <Square size={16} /> : <Mic size={16} />}
            <span style={{ marginLeft: 8 }}>{isListening ? 'Stop' : 'Listen'}</span>
          </button>
          <p className="life-quiet">{isListening ? 'Listening…' : 'Speak a command'}</p>
        </div>
        {transcript && <p className="life-quiet">Heard: {transcript}</p>}
        {result && <p>{result}</p>}
      </section>

      <section className="life-section">
        <h2>Type a command</h2>
        <form
          className="life-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            if (command.trim()) {
              runCommand(command);
              setCommand('');
            }
          }}
        >
          <div className="life-add">
            <input
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              placeholder="Open expenses, add task call Sam"
              aria-label="Voice command text"
            />
          </div>
          <ScreenAction type="submit" label="Run" primary disabled={!command.trim()} />
        </form>
      </section>

      <section className="life-section">
        <h2>Supported commands</h2>
        {commands.map((cmd) => (
          <button
            key={cmd.text}
            type="button"
            onClick={() => runCommand(cmd.text)}
            className="life-plain-row"
          >
            <span>{cmd.text}</span>
            <em>{cmd.description}</em>
          </button>
        ))}
      </section>

      <section className="life-section">
        <div className="life-block-head">
          <h2>History</h2>
          {history.length > 0 && (
            <button type="button" className="life-text-btn" onClick={() => setHistory([])}>
              Clear
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="life-quiet">No commands yet. Speak one, or type it in the field above.</p>
        ) : (
          history.map((item) => (
            <div key={item.id} className="life-plain-row">
              <div>
                <strong>{item.command}</strong>
                <p className="life-quiet">{item.response}</p>
              </div>
              <em>{item.timestamp}</em>
            </div>
          ))
        )}
      </section>
    </Screen>
  );
};

export default VoiceCommands;
