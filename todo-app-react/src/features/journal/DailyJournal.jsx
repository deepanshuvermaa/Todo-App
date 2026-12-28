import React, { useState, useMemo } from 'react';
import Screen, { ScreenChips, ScreenSearch } from '@/components/Screen';
import useAppStore from '@/store/useAppStore';
import JournalEntry from './JournalEntry';
import JournalCalendar from './JournalCalendar';
import JournalStats from './JournalStats';
import ConfirmDialog from '@/components/ConfirmDialog';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const DailyJournal = () => {
  const { journalEntries, addJournalEntry, updateJournalEntry, deleteJournalEntry } = useAppStore();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [viewMode, setViewMode] = useState('write'); // write, calendar, insights
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMood, setFilterMood] = useState('all');
  const [confirmState, setConfirmState] = useState(null);

  // Get entry for selected date
  const currentEntry = useMemo(() => {
    return journalEntries.find(entry => entry.date === selectedDate) || null;
  }, [journalEntries, selectedDate]);

  // Filter entries for search and mood
  const filteredEntries = useMemo(() => {
    let entries = [...journalEntries];

    if (searchTerm) {
      entries = entries.filter(entry => 
        entry.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        entry.gratitude?.some(item => item.toLowerCase().includes(searchTerm.toLowerCase())) ||
        entry.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (filterMood !== 'all') {
      entries = entries.filter(entry => entry.mood === filterMood);
    }

    return entries.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [journalEntries, searchTerm, filterMood]);

  // Calculate streak function (moved before stats)
  const calculateStreak = (entries) => {
    if (entries.length === 0) return 0;

    const sortedEntries = entries
      .map(e => e.date)
      .sort((a, b) => new Date(b) - new Date(a));

    let streak = 1;
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Check if there's an entry for today or yesterday
    const latestEntry = new Date(sortedEntries[0]);
    const daysDiff = Math.floor((today - latestEntry) / (1000 * 60 * 60 * 24));

    if (daysDiff > 1) return 0; // Streak broken

    // Count consecutive days
    for (let i = 1; i < sortedEntries.length; i++) {
      const currentDate = new Date(sortedEntries[i - 1]);
      const prevDate = new Date(sortedEntries[i]);
      const diff = Math.floor((currentDate - prevDate) / (1000 * 60 * 60 * 24));

      if (diff === 1) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  };

  // Calculate stats
  const stats = useMemo(() => {
    const totalEntries = journalEntries.length;
    const currentStreak = calculateStreak(journalEntries);
    const moodCounts = {};
    let totalWords = 0;
    let gratitudeItems = 0;

    journalEntries.forEach(entry => {
      if (entry.mood) {
        moodCounts[entry.mood] = (moodCounts[entry.mood] || 0) + 1;
      }
      if (entry.content) {
        totalWords += entry.content.split(' ').length;
      }
      if (entry.gratitude) {
        gratitudeItems += entry.gratitude.length;
      }
    });

    const avgWords = totalEntries > 0 ? Math.round(totalWords / totalEntries) : 0;

    // Find most common mood
    let dominantMood = 'neutral';
    let maxCount = 0;
    Object.entries(moodCounts).forEach(([mood, count]) => {
      if (count > maxCount) {
        maxCount = count;
        dominantMood = mood;
      }
    });

    return {
      totalEntries,
      currentStreak,
      avgWords,
      dominantMood,
      moodCounts,
      gratitudeItems
    };
  }, [journalEntries]);

  const handleSaveEntry = async (entryData) => {
    if (currentEntry) {
      await updateJournalEntry(currentEntry.id, entryData);
    } else {
      await addJournalEntry({
        ...entryData,
        date: selectedDate
      });
    }
  };

  const handleDeleteEntry = () => {
    if (!currentEntry) return;
    setConfirmState({
      message: 'Delete this journal entry?',
      detail: 'This journal entry will be permanently deleted and cannot be recovered.',
      confirmLabel: 'Delete Entry',
      danger: true,
      onConfirm: () => deleteJournalEntry(currentEntry.id),
    });
  };

  const handleDateChange = (days) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);
    setSelectedDate(newDate.toISOString().split('T')[0]);
  };

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (dateStr === today) return 'Today';
    if (dateStr === yesterdayStr) return 'Yesterday';
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  return (
    <Screen title="Journal" meta={`${stats.currentStreak} ${stats.currentStreak === 1 ? 'day' : 'days'} streak · ${stats.totalEntries} ${stats.totalEntries === 1 ? 'entry' : 'entries'}`}>
      <ConfirmDialog state={confirmState} onClose={() => setConfirmState(null)} />
      <ScreenChips
        items={[
          { id: 'write', label: 'Write' },
          { id: 'calendar', label: 'Calendar' },
          { id: 'insights', label: 'Insights' }
        ]}
        value={viewMode}
        onChange={setViewMode}
        label="Journal views"
      />

      <div className="space-y-4">
        {viewMode !== 'write' && (
          <div className="life-toolbar">
            <ScreenSearch
              label="Search entries"
              placeholder="Search entries"
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>
        )}

        {viewMode === 'write' && (
            <div className="life-plain-row">
              <button type="button" className="life-text-btn" aria-label="Previous day" onClick={() => handleDateChange(-1)}>
                <ChevronLeft size={16} />
              </button>
              <strong>{formatDate(selectedDate)}</strong>
              <button
                type="button"
                className="life-text-btn"
                aria-label="Next day"
                disabled={selectedDate >= new Date().toISOString().split('T')[0]}
                onClick={() => handleDateChange(1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
        )}
      </div>

      {/* Main Content */}
      {viewMode === 'write' && (
        <JournalEntry
          entry={currentEntry}
          date={selectedDate}
          onSave={handleSaveEntry}
          onDelete={currentEntry ? handleDeleteEntry : null}
        />
      )}

      {viewMode === 'calendar' && (
        <JournalCalendar
          entries={filteredEntries}
          onDateSelect={(date) => {
            setSelectedDate(date);
            setViewMode('write');
          }}
        />
      )}

      {viewMode === 'insights' && (
        <div className="space-y-4">
          <JournalStats stats={stats} />
          <div className="life-chips">
            <button
              type="button"
              onClick={() => setFilterMood('all')}
              className={`life-chip${filterMood === 'all' ? ' is-active' : ''}`}
            >
              All moods
            </button>
            {['amazing', 'good', 'okay', 'bad', 'terrible'].map(mood => (
              <button
                key={mood}
                type="button"
                onClick={() => setFilterMood(mood)}
                className={`life-chip${filterMood === mood ? ' is-active' : ''}`}
              >
                {mood.charAt(0).toUpperCase() + mood.slice(1)}
              </button>
            ))}
          </div>

          {/* Entries List */}
          <AnimatePresence>
            {filteredEntries.length > 0 ? (
              filteredEntries.map((entry, index) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: index * 0.05 }}
                  className="life-plain-block"
                >
                  <div className="life-plain-row">
                    <div>
                      <strong>{formatDate(entry.date)}</strong>
                      <p className="life-quiet">
                        {[entry.mood, entry.weather].filter(Boolean).join(' · ') || 'No mood logged'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(entry.date);
                        setViewMode('write');
                      }}
                      className="life-text-btn"
                    >
                      Edit
                    </button>
                  </div>

                  {entry.content && (
                    <p className="life-quiet">{entry.content}</p>
                  )}

                  {entry.gratitude && entry.gratitude.filter(Boolean).length > 0 && (
                    <p className="life-quiet">
                      Grateful for: {entry.gratitude.filter(Boolean).join(' · ')}
                    </p>
                  )}

                  {entry.tags && entry.tags.length > 0 && (
                    <p className="life-quiet">{entry.tags.map((tag) => `#${tag}`).join(' ')}</p>
                  )}
                </motion.div>
              ))
            ) : (
              <p className="life-quiet">
                {searchTerm || filterMood !== 'all'
                  ? 'No journal entries match this search. Clear the search, or write today’s page.'
                  : 'No journal entries yet. Write today’s page and it will show up here.'}
              </p>
            )}
          </AnimatePresence>
        </div>
      )}
    </Screen>
  );
};

export default DailyJournal;