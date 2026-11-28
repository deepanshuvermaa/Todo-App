import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import VoiceButton from '@/shared/components/VoiceButton';
import NaturalLanguageParser from './NaturalLanguageParser';
import { Plus, ArrowRight, CornerDownLeft, Sparkles, Clock, MapPin, Tag } from 'lucide-react';

const TaskInput = ({ onAddTask }) => {
  const [taskText, setTaskText] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [parsedTask, setParsedTask] = useState(null);
  const inputRef = useRef(null);

  // Parse input as user types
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

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="relative">
        <div className="flex items-center gap-2 p-1.5 bg-white dark:bg-[#0E1017] border border-gray-200/80 dark:border-gray-800/80 rounded-2xl shadow-sm focus-within:border-indigo-500/60 focus-within:ring-2 focus-within:ring-indigo-500/10 transition-all duration-200">
          <div className="pl-3 text-gray-400 dark:text-gray-500 shrink-0">
            <Plus size={18} />
          </div>

          <input
            ref={inputRef}
            type="text"
            value={taskText}
            onChange={(e) => setTaskText(e.target.value)}
            placeholder="Add task... (try 'Call Sarah at 3pm !high #work')"
            className="flex-1 min-w-0 bg-transparent py-2.5 px-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none"
            disabled={isAdding}
          />

          <div className="flex items-center gap-1.5 pr-1.5 shrink-0">
            <VoiceButton
              onResult={handleVoiceResult}
              className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800/80 rounded-xl transition"
              title="Voice Input"
            />

            <button
              type="submit"
              disabled={!taskText.trim() || isAdding}
              className={`p-2 rounded-xl transition-all duration-150 flex items-center justify-center ${
                taskText.trim() && !isAdding
                  ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:scale-105 shadow-sm'
                  : 'text-gray-300 dark:text-gray-700 cursor-not-allowed'
              }`}
              title="Press Enter to Add"
              aria-label="Add task"
            >
              <CornerDownLeft size={14} />
            </button>
          </div>
        </div>

        {/* Smart Inline Tokens Preview */}
        <AnimatePresence>
          {parsedTask && taskText.trim() && (parsedTask.time || parsedTask.priority !== 'medium' || parsedTask.tags.length > 0 || parsedTask.location) && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="flex flex-wrap items-center gap-2 mt-2 px-3 text-[11px] text-gray-500 dark:text-gray-400"
            >
              <span className="font-semibold text-gray-400 uppercase tracking-wider text-[10px]">
                Auto-parsed:
              </span>

              {parsedTask.time && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-medium">
                  <Clock size={10} />
                  <span>{parsedTask.time}</span>
                </span>
              )}

              {parsedTask.priority !== 'medium' && (
                <span className={`inline-flex items-center px-2 py-0.5 rounded-md font-semibold uppercase text-[9px] ${
                  parsedTask.priority === 'high'
                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
                }`}>
                  {parsedTask.priority} priority
                </span>
              )}

              {parsedTask.location && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                  <MapPin size={10} />
                  <span>{parsedTask.location}</span>
                </span>
              )}

              {parsedTask.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                  <Tag size={9} />
                  <span>{tag}</span>
                </span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </div>
  );
};

export default TaskInput;
