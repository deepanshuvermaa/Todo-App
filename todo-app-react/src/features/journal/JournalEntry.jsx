import React, { useState, useEffect } from 'react';
import VoiceButton from '@/shared/components/VoiceButton';

const JournalEntry = ({ entry, date, onSave, onDelete }) => {
  const [formData, setFormData] = useState({
    content: '',
    mood: '',
    weather: '',
    gratitude: ['', '', ''],
    goals: ['', '', ''],
    tags: [],
    highlights: '',
    challenges: '',
    lessons: '',
    tomorrowFocus: ''
  });

  const [tagInput, setTagInput] = useState('');
  const [autoSaveStatus, setAutoSaveStatus] = useState('');

  const moods = [
    { value: 'amazing', label: 'Amazing' },
    { value: 'good', label: 'Good' },
    { value: 'okay', label: 'Okay' },
    { value: 'bad', label: 'Bad' },
    { value: 'terrible', label: 'Terrible' }
  ];

  const weatherOptions = [
    { value: 'sunny', label: 'Sunny' },
    { value: 'cloudy', label: 'Cloudy' },
    { value: 'rainy', label: 'Rainy' },
    { value: 'snowy', label: 'Snowy' },
    { value: 'stormy', label: 'Stormy' }
  ];

  const prompts = [
    "What made you smile today?",
    "What challenged you today?",
    "What did you learn today?",
    "How did you grow today?",
    "What are you grateful for?",
    "Describe your day in three words.",
    "What would you do differently?",
    "What moment do you want to remember?",
    "How did you take care of yourself today?",
    "What inspired you today?"
  ];

  useEffect(() => {
    if (entry) {
      setFormData({
        content: entry.content || '',
        mood: entry.mood || '',
        weather: entry.weather || '',
        gratitude: entry.gratitude || ['', '', ''],
        goals: entry.goals || ['', '', ''],
        tags: entry.tags || [],
        highlights: entry.highlights || '',
        challenges: entry.challenges || '',
        lessons: entry.lessons || '',
        tomorrowFocus: entry.tomorrowFocus || ''
      });
    }
  }, [entry]);

  // Auto-save after typing stops
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.content || formData.mood || formData.gratitude.some(g => g)) {
        handleSave(false);
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [formData]);

  const handleSave = async (showMessage = true) => {
    const dataToSave = {
      ...formData,
      date,
      updatedAt: new Date().toISOString()
    };

    await onSave(dataToSave);
    
    if (showMessage) {
      setAutoSaveStatus('Saved!');
      setTimeout(() => setAutoSaveStatus(''), 2000);
    }
  };

  const handleGratitudeChange = (index, value) => {
    const newGratitude = [...formData.gratitude];
    newGratitude[index] = value;
    setFormData({ ...formData, gratitude: newGratitude });
  };

  const handleGoalChange = (index, value) => {
    const newGoals = [...formData.goals];
    newGoals[index] = value;
    setFormData({ ...formData, goals: newGoals });
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData({
        ...formData,
        tags: [...formData.tags, tagInput.trim()]
      });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter(tag => tag !== tagToRemove)
    });
  };

  const getRandomPrompt = () => {
    const prompt = prompts[Math.floor(Math.random() * prompts.length)];
    setFormData({ ...formData, content: formData.content + (formData.content ? '\n\n' : '') + prompt + '\n' });
  };

  const getWordCount = () => {
    return formData.content ? formData.content.split(/\s+/).filter(word => word.length > 0).length : 0;
  };

  return (
    <div className="space-y-6">
      <section className="life-section">
        <h2>Mood</h2>
        <div className="life-chips">
          {moods.map((mood) => (
            <button
              key={mood.value}
              type="button"
              onClick={() => setFormData({ ...formData, mood: mood.value })}
              className={`life-chip${formData.mood === mood.value ? ' is-active' : ''}`}
            >
              {mood.label}
            </button>
          ))}
        </div>
        <div className="life-chips">
          {weatherOptions.map((weather) => (
            <button
              key={weather.value}
              type="button"
              onClick={() => setFormData({ ...formData, weather: weather.value })}
              className={`life-chip${formData.weather === weather.value ? ' is-active' : ''}`}
            >
              {weather.label}
            </button>
          ))}
        </div>
      </section>

      <section className="life-section">
        <div className="life-block-head">
          <h2>Today</h2>
          <span className="life-quiet">
            {getWordCount()} words
            {autoSaveStatus ? ` · ${autoSaveStatus}` : ''}
          </span>
        </div>
        <div className="life-toolbar">
          <button type="button" className="life-text-btn" onClick={getRandomPrompt}>
            Get a prompt
          </button>
          <VoiceButton
            onResult={(transcript) => setFormData({ ...formData, content: formData.content + ' ' + transcript })}
            className="life-text-btn"
            title="Voice Input"
          />
        </div>
        <textarea
          value={formData.content}
          onChange={(e) => setFormData({ ...formData, content: e.target.value })}
          className="life-write"
          rows="10"
          placeholder="Start writing about your day..."
        />
      </section>

      <section className="life-section">
        <h2>Grateful for</h2>
        {[0, 1, 2].map((index) => (
          <input
            key={index}
            type="text"
            value={formData.gratitude[index]}
            onChange={(e) => handleGratitudeChange(index, e.target.value)}
            className="life-field"
            placeholder={`${index + 1}. I'm grateful for...`}
          />
        ))}
      </section>

      <section className="life-section">
        <h2>Tomorrow</h2>
        {[0, 1, 2].map((index) => (
          <input
            key={index}
            type="text"
            value={formData.goals[index]}
            onChange={(e) => handleGoalChange(index, e.target.value)}
            className="life-field"
            placeholder={`${index + 1}. Tomorrow I will...`}
          />
        ))}
      </section>

      <section className="life-section">
        <h2>Reflection</h2>
        <textarea
          value={formData.highlights}
          onChange={(e) => setFormData({ ...formData, highlights: e.target.value })}
          className="life-write is-short"
          rows="2"
          placeholder="Highlights"
        />
        <textarea
          value={formData.challenges}
          onChange={(e) => setFormData({ ...formData, challenges: e.target.value })}
          className="life-write is-short"
          rows="2"
          placeholder="Challenges"
        />
        <textarea
          value={formData.lessons}
          onChange={(e) => setFormData({ ...formData, lessons: e.target.value })}
          className="life-write is-short"
          rows="2"
          placeholder="Lessons"
        />
      </section>

      <section className="life-section">
        <h2>Tags</h2>
        <div className="life-toolbar">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            className="life-field"
            placeholder="Add a tag"
          />
          <button type="button" className="life-text-btn" onClick={handleAddTag}>
            Add
          </button>
        </div>
        {formData.tags.length > 0 && (
          <div className="life-chips">
            {formData.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="life-chip"
                onClick={() => handleRemoveTag(tag)}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="life-toolbar">
        <button type="button" className="lw-btn lw-btn-primary" onClick={() => handleSave(true)}>
          Save entry
        </button>
        {onDelete && (
          <button type="button" className="life-text-btn" onClick={onDelete}>
            Delete entry
          </button>
        )}
      </div>
    </div>
  );
};

export default JournalEntry;