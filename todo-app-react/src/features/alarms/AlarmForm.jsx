import React, { useState } from 'react';
import { motion } from 'framer-motion';

const AlarmForm = ({ onSave, onCancel, alarm = null }) => {
  const [formData, setFormData] = useState({
    time: alarm?.time || '',
    label: alarm?.label || '',
    message: alarm?.message || '',
    repeat: alarm?.repeat || 'once',
    customDays: alarm?.customDays || [],
    soundType: alarm?.soundType || 'classic',
    enabled: alarm?.enabled ?? true
  });

  const repeatOptions = [
    { value: 'once', label: 'Once' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekdays', label: 'Weekdays' },
    { value: 'weekends', label: 'Weekends' },
    { value: 'custom', label: 'Custom' }
  ];

  const days = [
    { value: 0, label: 'Sun' },
    { value: 1, label: 'Mon' },
    { value: 2, label: 'Tue' },
    { value: 3, label: 'Wed' },
    { value: 4, label: 'Thu' },
    { value: 5, label: 'Fri' },
    { value: 6, label: 'Sat' }
  ];

  const soundOptions = [
    { value: 'classic', label: 'Classic Beep' },
    { value: 'urgent', label: 'Urgent' },
    { value: 'gentle', label: 'Gentle' },
    { value: 'beep', label: 'Quick Beep' },
    { value: 'siren', label: 'Siren' },
    { value: 'bell', label: 'Bell' }
  ];

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.time) {
      alert('Please set a time for the alarm');
      return;
    }

    if (formData.repeat === 'custom' && formData.customDays.length === 0) {
      alert('Please select at least one day for custom repeat');
      return;
    }

    onSave(formData);
  };

  const toggleCustomDay = (day) => {
    setFormData(prev => ({
      ...prev,
      customDays: prev.customDays.includes(day)
        ? prev.customDays.filter(d => d !== day)
        : [...prev.customDays, day]
    }));
  };

  const generateQuickTimes = () => {
    const now = new Date();
    const times = [];

    // Add current time + 1 minute
    const oneMin = new Date(now.getTime() + 60000);
    times.push({
      label: '1 minute',
      time: oneMin.toTimeString().slice(0, 5)
    });

    // Add current time + 5 minutes
    const fiveMin = new Date(now.getTime() + 300000);
    times.push({
      label: '5 minutes',
      time: fiveMin.toTimeString().slice(0, 5)
    });

    // Add common times
    ['07:00', '08:00', '12:00', '18:00', '22:00'].forEach(time => {
      times.push({
        label: time,
        time: time
      });
    });

    return times;
  };

  return (
    <motion.form
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      onSubmit={handleSubmit}
      className="life-form"
    >
      <h2>{alarm ? 'Edit alarm' : 'New alarm'}</h2>

      <div className="life-form">
        <div>
          <label>Time</label>
          <input
            type="time"
            value={formData.time}
            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            className="input-field"
            required
          />

          <div className="life-chips">
            {generateQuickTimes().map((quickTime, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setFormData({ ...formData, time: quickTime.time })}
                className={`life-chip${formData.time === quickTime.time ? ' is-active' : ''}`}
              >
                {quickTime.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label>Label</label>
          <input
            type="text"
            value={formData.label}
            onChange={(e) => setFormData({ ...formData, label: e.target.value })}
            className="input-field"
            placeholder="e.g., Wake up, Meeting, Take medicine"
          />
        </div>

        {/* Message */}
        <div>
          <label>Message</label>
          <textarea
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            className="input-field resize-none"
            rows="2"
            placeholder="Custom message to display when alarm rings..."
          />
        </div>

        {/* Repeat Options */}
        <div>
          <label>Repeat</label>
          <div className="life-chips">
            {repeatOptions.map(option => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFormData({ ...formData, repeat: option.value })}
                className={`life-chip${formData.repeat === option.value ? ' is-active' : ''}`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Days Selection */}
        {formData.repeat === 'custom' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="overflow-hidden"
          >
            <label>Days</label>
            <div className="life-chips">
              {days.map(day => (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleCustomDay(day.value)}
                  className={`life-chip${formData.customDays.includes(day.value) ? ' is-active' : ''}`}
                >
                  {day.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* Sound Selection */}
        <div>
          <label>Alarm sound</label>
          <select
            value={formData.sound}
            onChange={(e) => setFormData({ ...formData, sound: e.target.value })}
            className="input-field"
          >
            {soundOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Preview */}
        <p className="life-quiet">
          {formData.time
            ? new Date(`2000-01-01T${formData.time}`).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
            : 'Set a time'}
          {formData.label ? ` · ${formData.label}` : ''}
          {` · ${repeatOptions.find(r => r.value === formData.repeat)?.label || 'Once'}`}
        </p>
      </div>

      <div className="life-form-actions">
        <button type="submit" className="lw-btn lw-btn-primary">
          {alarm ? 'Update alarm' : 'Create alarm'}
        </button>
        <button type="button" onClick={onCancel} className="lw-btn lw-btn-secondary">
          Cancel
        </button>
      </div>
    </motion.form>
  );
};

export default AlarmForm;