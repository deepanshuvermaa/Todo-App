import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const ReminderForm = ({ reminder, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    date: new Date().toISOString().split('T')[0],
    time: '',
    priority: 'medium',
    recurring: 'none',
    notes: '',
    category: 'personal',
    email: '',
    company: '',
    reminderBefore: 15, // minutes before to remind
    tags: []
  });

  const [tagInput, setTagInput] = useState('');
  const [showMore, setShowMore] = useState(Boolean(reminder));

  const priorities = [
    { value: 'high', label: 'High', color: 'text-red-600' },
    { value: 'medium', label: 'Medium', color: 'text-yellow-600' },
    { value: 'low', label: 'Low', color: 'text-green-600' }
  ];

  const recurringOptions = [
    { value: 'none', label: 'No Repeat' },
    { value: 'daily', label: 'Daily' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'biweekly', label: 'Bi-weekly' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'quarterly', label: 'Quarterly' },
    { value: 'yearly', label: 'Yearly' }
  ];

  const categories = [
    { value: 'personal', label: 'Personal' },
    { value: 'work', label: 'Work' },
    { value: 'family', label: 'Family' },
    { value: 'medical', label: 'Medical' },
    { value: 'business', label: 'Business' },
    { value: 'other', label: 'Other' }
  ];

  const reminderBeforeOptions = [
    { value: 0, label: 'At time of call' },
    { value: 5, label: '5 minutes before' },
    { value: 15, label: '15 minutes before' },
    { value: 30, label: '30 minutes before' },
    { value: 60, label: '1 hour before' },
    { value: 1440, label: '1 day before' }
  ];

  useEffect(() => {
    if (reminder) {
      setFormData({
        ...reminder,
        tags: reminder.tags || []
      });
      setShowMore(true);
    }
  }, [reminder]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      alert('Please enter a name for the reminder');
      return;
    }

    // Calculate actual reminder time based on reminderBefore
    let actualReminderTime = formData.time;
    if (formData.time && formData.reminderBefore > 0) {
      const [hours, minutes] = formData.time.split(':').map(Number);
      const reminderDate = new Date();
      reminderDate.setHours(hours, minutes);
      reminderDate.setMinutes(reminderDate.getMinutes() - formData.reminderBefore);
      actualReminderTime = reminderDate.toTimeString().slice(0, 5);
    }

    onSave({
      ...formData,
      actualReminderTime
    });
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

  const formatPhoneNumber = (value) => {
    // Remove all non-digit characters
    const phoneNumber = value.replace(/\D/g, '');
    
    // Format as (XXX) XXX-XXXX for US numbers
    if (phoneNumber.length <= 10) {
      const match = phoneNumber.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/);
      if (match) {
        const formatted = !match[2] ? match[1] : 
          `(${match[1]}) ${match[3] ? match[2] + '-' + match[3] : match[2]}`;
        return formatted;
      }
    }
    
    return value;
  };

  return (
    <motion.form
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onSubmit={handleSubmit}
      className="life-form"
    >
      <h2>{reminder ? 'Edit reminder' : 'New reminder'}</h2>

      <div className="life-form-grid">
        {/* Name */}
        <div>
          <label>Name</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="input-field"
            placeholder="e.g., Call Mom, Client Meeting"
            required
          />
        </div>

        {/* Phone */}
        <div>
          <label>Phone number</label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ 
              ...formData, 
              phone: formatPhoneNumber(e.target.value) 
            })}
            className="input-field"
            placeholder="(555) 123-4567"
          />
        </div>

        {/* Date */}
        <div>
          <label>Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            className="input-field"
            min={new Date().toISOString().split('T')[0]}
            required
          />
        </div>

        {/* Time */}
        <div>
          <label>Time</label>
          <input
            type="time"
            value={formData.time}
            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            className="input-field"
          />
        </div>

        <div>
          <label>Remind me</label>
          <select
            value={formData.reminderBefore}
            onChange={(e) => setFormData({ ...formData, reminderBefore: parseInt(e.target.value) })}
            className="input-field"
          >
            {reminderBeforeOptions.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        className="life-text-btn"
        aria-expanded={showMore}
        onClick={() => setShowMore((open) => !open)}
      >
        {showMore ? 'Hide extra details' : 'More details'}
      </button>

      {showMore && (
        <>
          <div className="life-form-grid">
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

            <div>
              <label>Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="input-field"
              >
                {priorities.map(priority => (
                  <option key={priority.value} value={priority.value}>
                    {priority.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Repeat</label>
              <select
                value={formData.recurring}
                onChange={(e) => setFormData({ ...formData, recurring: e.target.value })}
                className="input-field"
              >
                {recurringOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field"
                placeholder="contact@example.com"
              />
            </div>

            <div>
              <label>Company</label>
              <input
                type="text"
                value={formData.company}
                onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                className="input-field"
                placeholder="Company name"
              />
            </div>
          </div>

          <div>
            <label>Tags</label>
            <div className="life-toolbar">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                className="input-field"
                placeholder="Add a tag"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="life-text-btn"
              >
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
                    {tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label>Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="input-field"
              rows="3"
              placeholder="Talking points"
            />
          </div>
        </>
      )}

      {formData.priority === 'high' && (
        <p className="life-quiet">High priority reminder.</p>
      )}

      <div className="life-form-actions">
        <button type="submit" className="lw-btn lw-btn-primary">
          {reminder ? 'Update reminder' : 'Create reminder'}
        </button>
        <button type="button" onClick={onCancel} className="lw-btn lw-btn-secondary">
          Cancel
        </button>
      </div>
    </motion.form>
  );
};

export default ReminderForm;