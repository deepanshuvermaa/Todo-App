import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Dumbbell,
  BookOpen,
  PenLine,
  Brain,
  Droplets,
  Utensils,
  Moon,
  Target,
  Pill,
  Ban,
  Smartphone
} from 'lucide-react';

const HabitForm = ({ habit, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'health',
    frequency: 'daily',
    targetDays: 7,
    reminder: '',
    icon: '',
    color: '#3B82F6'
  });

  const categories = [
    { value: 'health', label: 'Health & Fitness' },
    { value: 'productivity', label: 'Productivity' },
    { value: 'learning', label: 'Learning' },
    { value: 'mindfulness', label: 'Mindfulness' },
    { value: 'social', label: 'Social' },
    { value: 'creativity', label: 'Creativity' },
    { value: 'finance', label: 'Finance' },
    { value: 'other', label: 'Other' }
  ];

  const frequencies = [
    { value: 'daily', label: 'Every day' },
    { value: 'weekly', label: 'X days per week' },
    { value: 'custom', label: 'Custom' }
  ];

  const habitIcons = [
    { key: 'run', label: 'Cardio', Icon: Activity },
    { key: 'fitness', label: 'Strength', Icon: Dumbbell },
    { key: 'book', label: 'Read', Icon: BookOpen },
    { key: 'write', label: 'Write', Icon: PenLine },
    { key: 'mindfulness', label: 'Mindful', Icon: Brain },
    { key: 'water', label: 'Hydrate', Icon: Droplets },
    { key: 'meal', label: 'Nutrition', Icon: Utensils },
    { key: 'sleep', label: 'Sleep', Icon: Moon },
    { key: 'other', label: 'Goal', Icon: Target },
    { key: 'pill', label: 'Health', Icon: Pill },
    { key: 'no', label: 'Avoid', Icon: Ban },
    { key: 'phone', label: 'Focus', Icon: Smartphone }
  ];
  const habitColors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6', '#6B7280'];

  useEffect(() => {
    if (habit) {
      setFormData({
        name: habit.name || '',
        description: habit.description || '',
        category: habit.category || 'health',
        frequency: habit.frequency || 'daily',
        targetDays: habit.targetDays || 7,
        reminder: habit.reminder || '',
        icon: habit.icon || '',
        color: habit.color || '#3B82F6'
      });
    }
  }, [habit]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      alert('Please enter a habit name');
      return;
    }

    onSave({
      ...formData,
      targetDays: formData.frequency === 'daily' ? 7 : parseInt(formData.targetDays)
    });
  };

  return (
    <motion.form
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onSubmit={handleSubmit}
      className="life-form"
    >
      <h2>{habit ? 'Edit habit' : 'New habit'}</h2>

      <div className="life-form-grid">
        <div>
          <label>Habit name</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="input-field"
            placeholder="e.g., Morning Meditation"
            required
          />
        </div>

        {/* Category */}
        <div>
          <label>Category</label>
          <select
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            className="input-field"
          >
            {categories.map(cat => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div className="life-form-span">
          <label>Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="input-field"
            placeholder="Why is this habit important to you?"
            rows="2"
          />
        </div>

        {/* Frequency */}
        <div>
          <label>Frequency</label>
          <select
            value={formData.frequency}
            onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
            className="input-field"
          >
            {frequencies.map(freq => (
              <option key={freq.value} value={freq.value}>{freq.label}</option>
            ))}
          </select>
        </div>

        {/* Target Days */}
        {formData.frequency !== 'daily' && (
          <div>
            <label>Target days per week</label>
            <input
              type="number"
              min="1"
              max="7"
              value={formData.targetDays}
              onChange={(e) => setFormData({ ...formData, targetDays: parseInt(e.target.value) || 1 })}
              className="input-field"
            />
          </div>
        )}

        {/* Reminder Time */}
        <div>
          <label>Reminder time</label>
          <input
            type="time"
            value={formData.reminder}
            onChange={(e) => setFormData({ ...formData, reminder: e.target.value })}
            className="input-field"
          />
        </div>
      </div>

      {/* Icon Selection */}
      <div>
        <label>Icon</label>
        <div className="life-chips">
          {habitIcons.map(({ key, label, Icon: HabitIcon }) => (
            <button
              key={key}
              type="button"
              title={label}
              onClick={() => setFormData({ ...formData, icon: key })}
              className={`life-chip${formData.icon === key ? ' is-active' : ''}`}
            >
              <HabitIcon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label>Color</label>
        <div className="life-chips">
          {habitColors.map(color => (
            <button
              key={color}
              type="button"
              aria-label={color}
              onClick={() => setFormData({ ...formData, color })}
              className={`life-chip${formData.color === color ? ' is-active' : ''}`}
              style={{ backgroundColor: color, color: '#fff', minWidth: 32 }}
            />
          ))}
        </div>
      </div>

      <div className="life-form-actions">
        <button type="submit" className="lw-btn lw-btn-primary">
          {habit ? 'Update habit' : 'Create habit'}
        </button>
        <button type="button" onClick={onCancel} className="lw-btn lw-btn-secondary">
          Cancel
        </button>
      </div>
    </motion.form>
  );
};

export default HabitForm;