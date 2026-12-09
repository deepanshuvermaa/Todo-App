import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Card } from '@astryxdesign/core/Card';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { TextInput } from '@astryxdesign/core/TextInput';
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
        <div className="space-y-1">
          <Heading level={1} weight="bold">Voice Commands</Heading>
          <Text type="supporting" color="secondary">
            Instant speech-to-action router for navigation, tasks, expenses, notes, and theme control
          </Text>
        </div>

        <Button
          label={speakResponses ? 'Voice Feedback On' : 'Voice Feedback Off'}
          icon={speakResponses ? <Volume2 size={16} /> : <VolumeX size={16} />}
          variant="secondary"
          size="md"
          onClick={() => setSpeakResponses(!speakResponses)}
        />
      </div>

      {!isSupported && (
        <Banner
          status="warning"
          container="card"
          title="Browser SpeechRecognition is unavailable here. You can still run any command using the text box below."
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-6">
          <Card elevation="low" padding={5}>
            <div className="text-center space-y-4">
              <div className="text-left">
                <Heading level={4} weight="semibold">Live Voice Capture</Heading>
              </div>

              <div className="py-4 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={toggleListening}
                  disabled={!isSupported}
                  className={`w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-md disabled:opacity-40 ${
                    isListening
                      ? 'bg-rose-600 text-white animate-pulse scale-105'
                      : 'bg-[#225BFF] hover:bg-[#1B4AE0] text-white'
                  }`}
                >
                  {isListening ? <Square size={26} className="fill-white" /> : <Mic size={28} />}
                </button>
                <Text type="supporting" color="secondary">
                  {isListening ? 'Listening (auto-executes cleanly)...' : 'Click microphone and speak'}
                </Text>
              </div>

              {transcript && (
                <div className="text-left">
                  <Banner status="info" container="card" title="Heard" description={transcript} />
                </div>
              )}

              {result && (
                <div className="text-left">
                  <Banner status="success" container="card" title="Executed" description={result} />
                </div>
              )}
            </div>
          </Card>

          <Card elevation="low" padding={5}>
            <div className="space-y-3">
              <Heading level={4} weight="semibold">Test or Type Command</Heading>
              <div className="flex gap-2 items-center">
                <div className="flex-1">
                  <TextInput
                    label="Voice command text"
                    isLabelHidden
                    value={command}
                    onChange={(val) => setCommand(val)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && command.trim()) {
                        runCommand(command);
                        setCommand('');
                      }
                    }}
                    placeholder="e.g. open expenses, add task call Sam..."
                  />
                </div>
                <Button
                  label="Run"
                  icon={<Send size={16} />}
                  variant="primary"
                  onClick={() => {
                    if (command.trim()) {
                      runCommand(command);
                      setCommand('');
                    }
                  }}
                />
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <Card elevation="low" padding={5}>
            <div className="space-y-3">
              <Heading level={4} weight="semibold">Supported Commands</Heading>
              <div className="space-y-2.5">
                {commands.map((cmd, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => runCommand(cmd.text)}
                    className="w-full text-left p-3 rounded-xl border border-black/[0.08] dark:border-white/[0.08] hover:border-[#225BFF] transition block"
                  >
                    <p className="font-mono text-xs font-semibold text-[#225BFF]">
                      &ldquo;{cmd.text}&rdquo;
                    </p>
                    <Text type="supporting" color="secondary">{cmd.description}</Text>
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Card elevation="low" padding={5}>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Heading level={4} weight="semibold">History</Heading>
                {history.length > 0 && (
                  <Button
                    label="Clear"
                    icon={<Trash2 size={16} />}
                    variant="destructive"
                    size="sm"
                    onClick={() => setHistory([])}
                  />
                )}
              </div>

              {history.length === 0 ? (
                <Text type="supporting" color="secondary">No commands executed yet</Text>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {history.map((item) => (
                    <Card key={item.id} elevation="none" padding={3}>
                      <div className="flex justify-between items-center text-xs mb-1">
                        <Text type="supporting" color="secondary">{item.timestamp}</Text>
                        <Badge label={item.action} variant="blue" />
                      </div>
                      <p className="text-sm font-medium">{item.command}</p>
                      <Text type="supporting" color="secondary">{item.response}</Text>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default VoiceCommands;
