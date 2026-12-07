import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import VoiceButton from '@/shared/components/VoiceButton';
import NaturalLanguageParser from './NaturalLanguageParser';
import { getLocalDateStr } from '@/utils/dateUtils';
import { Plus, CornerDownLeft, Clock, MapPin, Tag, Calendar, AlertCircle } from 'lucide-react';

const TaskInput = ({ onAddTask, placeholder = "Add task... try 'Prepare deck tomorrow at 3pm !high #work'", compact = false }) => {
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
        <div className={`flex items-center gap-2.5 bg-white dark:bg-[#121216] border border-zinc-200/90 dark:border-white/[0.1] rounded-2xl shadow-xs focus-within:border-zinc-400 dark:focus-within:border-white/30 transition-all duration-150 ${compact ? 'px-3 py-1.5' : 'px-3.5 py-2'}`}>
          <div className="text-zinc-400 dark:text-zinc-500 shrink-0 pl-1">
            <Plus size={18} strokeWidth={2.2} />
          </div>

          <input
            ref={inputRef}
            type="text"
            value={taskText}
            onChange={(e) => setTaskText(e.target.value)}
            placeholder={placeholder}
            className="flex-1 min-w-0 bg-transparent py-2 text-[14.5px] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none"
            disabled={isAdding}
          />

          <div className="flex items-center gap-1.5 shrink-0">
            <VoiceButton
              onResult={handleVoiceResult}
              className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] rounded-xl transition"
              title="Voice Input"
            />

            <button
              type="submit"
              disabled={!taskText.trim() || isAdding}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12.5px] font-semibold transition-all duration-150 ${
                taskText.trim() && !isAdding
                  ? 'bg-[#141413] hover:bg-black text-white dark:bg-[#FAFAFA] dark:hover:bg-white dark:text-[#09090B] shadow-xs'
                  : 'bg-zinc-100 dark:bg-white/[0.05] text-zinc-400 dark:text-zinc-600 cursor-not-allowed'
              }`}
              title="Press Enter to Add"
              aria-label="Add task"
            >
              <span className="hidden sm:inline">{isAdding ? 'Adding...' : 'Add'}</span>
              <CornerDownLeft size={14} />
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
              className="flex flex-wrap items-center gap-2 mt-2 px-2 text-xs text-gray-500 dark:text-gray-400"
            >
              <span className="font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider text-[11px]">
                Parsed:
              </span>

              {parsedTask.date && parsedTask.date !== todayStr && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-medium">
                  <Calendar size={12} />
                  <span>{parsedTask.date}</span>
                </span>
              )}

              {parsedTask.time && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-medium">
                  <Clock size={12} />
                  <span>{parsedTask.time}</span>
                </span>
              )}

              {parsedTask.priority !== 'medium' && (
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md font-semibold capitalize ${
                  parsedTask.priority === 'high'
                    ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                }`}>
                  <AlertCircle size={12} />
                  <span>{parsedTask.priority} priority</span>
                </span>
              )}

              {parsedTask.location && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-gray-100 dark:bg-white/[0.08] text-gray-700 dark:text-gray-300 font-medium">
                  <MapPin size={12} />
                  <span>{parsedTask.location}</span>
                </span>
              )}

              {parsedTask.tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-white/[0.08] text-gray-700 dark:text-gray-300 font-medium">
                  <Tag size={11} />
                  <span>#{tag}</span>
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
