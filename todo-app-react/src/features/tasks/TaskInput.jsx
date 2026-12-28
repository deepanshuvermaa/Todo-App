import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import VoiceButton from '@/shared/components/VoiceButton';
import NaturalLanguageParser from './NaturalLanguageParser';
import { getLocalDateStr } from '@/utils/dateUtils';
import { Plus } from 'lucide-react';

const TaskInput = ({ onAddTask, placeholder = 'Add a task' }) => {
  const [taskText, setTaskText] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [parsedTask, setParsedTask] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (taskText.trim()) {
      const parsed = NaturalLanguageParser.parse(taskText);
      setParsedTask(parsed);
    } else {
      setParsedTask(null);
    }
  }, [taskText]);

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!taskText.trim() || isAdding) return;

    setIsAdding(true);

    const taskData = parsedTask ? {
      text: parsedTask.text,
      time: parsedTask.time,
      date: parsedTask.date,
      priority: parsedTask.priority,
      duration: parsedTask.duration,
      location: parsedTask.location,
      tags: parsedTask.tags,
      category: parsedTask.category
    } : taskText.trim();

    await onAddTask(taskData);
    setTaskText('');
    setParsedTask(null);
    setIsAdding(false);
  };

  const handleVoiceResult = (transcript) => {
    setTaskText(transcript);
    inputRef.current?.focus();
  };

  const todayStr = getLocalDateStr();
  const hasParsedMeta = parsedTask && taskText.trim() && (
    parsedTask.time ||
    parsedTask.priority !== 'medium' ||
    parsedTask.tags.length > 0 ||
    parsedTask.location ||
    (parsedTask.date && parsedTask.date !== todayStr)
  );

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="relative">
        <div className="life-add">
            <Plus size={16} className="opacity-50 shrink-0" />

            <input
              ref={inputRef}
              type="text"
              value={taskText}
              onChange={(e) => setTaskText(e.target.value)}
              placeholder={placeholder}
              disabled={isAdding}
            />

            <div className="flex items-center gap-1.5 shrink-0">
              <VoiceButton
                onResult={handleVoiceResult}
                className="p-2 text-zinc-400 hover:text-current rounded-xl transition"
                title="Voice Input"
              />

              <button
                type="submit"
                className="lw-btn lw-btn-primary lw-btn-small"
                disabled={!taskText.trim() || isAdding}
              >
                {isAdding ? 'Adding…' : 'Add'}
              </button>
            </div>
        </div>

        {/* Live NLP Token Feedback */}
        <AnimatePresence>
          {hasParsedMeta && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              className="life-chips"
            >
              {parsedTask.date && parsedTask.date !== todayStr && (
                <span className="life-chip">{parsedTask.date}</span>
              )}

              {parsedTask.time && (
                <span className="life-chip">{parsedTask.time}</span>
              )}

              {parsedTask.priority !== 'medium' && (
                <span className="life-chip">{parsedTask.priority}</span>
              )}

              {parsedTask.location && (
                <span className="life-chip">{parsedTask.location}</span>
              )}

              {parsedTask.tags.map((tag) => (
                <span key={tag} className="life-chip">#{tag}</span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </div>
  );
};

export default TaskInput;
