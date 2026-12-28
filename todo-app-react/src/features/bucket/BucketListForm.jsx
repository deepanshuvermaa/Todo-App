import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const BucketListForm = ({ item, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'personal',
    priority: 'medium',
    deadline: '',
    estimatedCost: '',
    location: '',
    steps: [],
    resources: [],
    motivation: '',
    imageUrl: '',
    status: 'not-started',
    progress: 0
  });

  const [stepInput, setStepInput] = useState('');
  const [resourceInput, setResourceInput] = useState('');

  const categories = [
    { value: 'travel', label: 'Travel' },
    { value: 'adventure', label: 'Adventure' },
    { value: 'career', label: 'Career' },
    { value: 'education', label: 'Education' },
    { value: 'fitness', label: 'Fitness' },
    { value: 'creative', label: 'Creative' },
    { value: 'financial', label: 'Financial' },
    { value: 'personal', label: 'Personal' },
    { value: 'other', label: 'Other' }
  ];

  const priorities = [
    { value: 'high', label: 'High Priority', color: 'text-red-600' },
    { value: 'medium', label: 'Medium Priority', color: 'text-yellow-600' },
    { value: 'low', label: 'Low Priority', color: 'text-green-600' }
  ];

  useEffect(() => {
    if (item) {
      setFormData({
        ...item,
        steps: item.steps || [],
        resources: item.resources || []
      });
    }
  }, [item]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      alert('Please enter a title for your bucket list item');
      return;
    }

    onSave(formData);
  };

  const handleAddStep = () => {
    if (stepInput.trim()) {
      setFormData({
        ...formData,
        steps: [...formData.steps, { id: Date.now(), text: stepInput.trim(), completed: false }]
      });
      setStepInput('');
    }
  };

  const handleToggleStep = (stepId) => {
    setFormData({
      ...formData,
      steps: formData.steps.map(step =>
        step.id === stepId ? { ...step, completed: !step.completed } : step
      )
    });
  };

  const handleRemoveStep = (stepId) => {
    setFormData({
      ...formData,
      steps: formData.steps.filter(step => step.id !== stepId)
    });
  };

  const handleAddResource = () => {
    if (resourceInput.trim()) {
      setFormData({
        ...formData,
        resources: [...formData.resources, resourceInput.trim()]
      });
      setResourceInput('');
    }
  };

  const handleRemoveResource = (index) => {
    setFormData({
      ...formData,
      resources: formData.resources.filter((_, i) => i !== index)
    });
  };

  return (
    <motion.form
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onSubmit={handleSubmit}
      className="life-form"
    >
      <h2>{item ? 'Edit dream' : 'New dream'}</h2>

      <div className="life-form-grid">
        {/* Title */}
        <div className="life-form-span">
          <label>Dream title</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="input-field"
            placeholder="e.g., Visit all 7 continents"
            required
          />
        </div>

        {/* Description */}
        <div className="life-form-span">
          <label>Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="input-field"
            rows="3"
            placeholder="Describe your dream in detail..."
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

        {/* Priority */}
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

        {/* Deadline */}
        <div>
          <label>Target date</label>
          <input
            type="date"
            value={formData.deadline}
            onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
            className="input-field"
            min={new Date().toISOString().split('T')[0]}
          />
        </div>

        {/* Estimated Cost */}
        <div>
          <label>Estimated cost</label>
          <input
            type="text"
            value={formData.estimatedCost}
            onChange={(e) => setFormData({ ...formData, estimatedCost: e.target.value })}
            className="input-field"
            placeholder="e.g., $5000"
          />
        </div>

        {/* Location */}
        <div className="life-form-span">
          <label>Location</label>
          <input
            type="text"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            className="input-field"
            placeholder="e.g., Paris, France"
          />
        </div>

        {/* Image URL */}
        <div className="life-form-span">
          <label>Inspiration image URL</label>
          <input
            type="url"
            value={formData.imageUrl}
            onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
            className="input-field"
            placeholder="https://example.com/image.jpg"
          />
        </div>

        {/* Motivation */}
        <div className="life-form-span">
          <label>Why this matters</label>
          <textarea
            value={formData.motivation}
            onChange={(e) => setFormData({ ...formData, motivation: e.target.value })}
            className="input-field"
            rows="2"
            placeholder="Why is this important to you?"
          />
        </div>
      </div>

      {/* Action Steps */}
      <div>
        <label>Action steps</label>
        <div className="life-toolbar">
          <input
            type="text"
            value={stepInput}
            onChange={(e) => setStepInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddStep();
              }
            }}
            className="input-field"
            placeholder="Add a step to achieve this dream..."
          />
          <button
            type="button"
            onClick={handleAddStep}
            className="lw-btn lw-btn-secondary lw-btn-small"
          >
            Add
          </button>
        </div>
        
        {formData.steps.length > 0 && (
          <div>
            {formData.steps.map(step => (
              <div key={step.id} className="life-plain-row">
                <input
                  type="checkbox"
                  checked={step.completed}
                  onChange={() => handleToggleStep(step.id)}
                />
                <span className={step.completed ? 'life-quiet' : undefined}>
                  {step.text}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveStep(step.id)}
                  className="life-text-btn"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <label>Resources and links</label>
        <div className="life-toolbar">
          <input
            type="text"
            value={resourceInput}
            onChange={(e) => setResourceInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddResource();
              }
            }}
            className="input-field"
            placeholder="Add a helpful resource or link..."
          />
          <button
            type="button"
            onClick={handleAddResource}
            className="lw-btn lw-btn-secondary lw-btn-small"
          >
            Add
          </button>
        </div>
        
        {formData.resources.length > 0 && (
          <div className="life-chips">
            {formData.resources.map((resource, index) => (
              <button
                key={index}
                type="button"
                className="life-chip"
                onClick={() => handleRemoveResource(index)}
              >
                {resource}
              </button>
            ))}
          </div>
        )}
      </div>

      {item && (
        <div>
          <label>Progress · {formData.progress}%</label>
          <input
            type="range"
            min="0"
            max="100"
            value={formData.progress}
            onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) })}
          />
        </div>
      )}

      <div className="life-form-actions">
        <button type="submit" className="lw-btn lw-btn-primary">
          {item ? 'Update dream' : 'Add dream'}
        </button>
        <button type="button" onClick={onCancel} className="lw-btn lw-btn-secondary">
          Cancel
        </button>
      </div>
    </motion.form>
  );
};

export default BucketListForm;