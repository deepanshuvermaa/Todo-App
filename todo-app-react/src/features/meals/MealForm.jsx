import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import VoiceButton from '@/shared/components/VoiceButton';
import nutritionService from '@/services/OptimizedNutritionService';

const MealForm = ({ meal, defaultDate, defaultType = 'lunch', onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: defaultType || 'lunch',
    date: defaultDate || new Date().toISOString().split('T')[0],
    time: '',
    quantity: '1',
    unit: 'serving',
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
    sugar: 0,
    sodium: 0,
    ingredients: [],
    notes: '',
    image: ''
  });

  const [ingredientInput, setIngredientInput] = useState('');
  const [quickAddMode, setQuickAddMode] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [autoCalculated, setAutoCalculated] = useState(false);
  const [showNutritionSuggestions, setShowNutritionSuggestions] = useState(false);
  const [nutritionSuggestions, setNutritionSuggestions] = useState([]);

  const mealTypes = [
    { value: 'breakfast', label: 'Breakfast' },
    { value: 'lunch', label: 'Lunch' },
    { value: 'dinner', label: 'Dinner' },
    { value: 'snack', label: 'Snack' }
  ];

  const servingUnits = [
    'serving', 'plate', 'bowl', 'cup', 'piece',
    'slice', 'small', 'medium', 'large'
  ];

  // Common foods with nutritional data (per 100g)
  const commonFoods = {
    'Chicken Breast': { calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    'Brown Rice': { calories: 112, protein: 2.6, carbs: 23.5, fat: 0.9 },
    'Broccoli': { calories: 34, protein: 2.8, carbs: 7, fat: 0.4, fiber: 2.6 },
    'Salmon': { calories: 208, protein: 20, carbs: 0, fat: 13 },
    'Banana': { calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3, fiber: 2.6 },
    'Greek Yogurt': { calories: 59, protein: 10, carbs: 3.6, fat: 0.4 },
    'Oatmeal': { calories: 68, protein: 2.4, carbs: 12, fat: 1.4, fiber: 1.7 },
    'Eggs': { calories: 155, protein: 13, carbs: 1.1, fat: 11 },
    'Almonds': { calories: 579, protein: 21, carbs: 22, fat: 50, fiber: 12.5 },
    'Avocado': { calories: 160, protein: 2, carbs: 9, fat: 15, fiber: 7 }
  };

  useEffect(() => {
    if (meal) {
      setFormData((prev) => ({
        ...prev,
        ...meal,
        name: meal.name || '',
        ingredients: meal.ingredients || [],
        date: meal.date || defaultDate || new Date().toISOString().split('T')[0]
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        type: defaultType || prev.type || 'lunch',
        date: defaultDate || prev.date || new Date().toISOString().split('T')[0]
      }));
    }
  }, [meal, defaultDate, defaultType]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      alert('Please enter a meal name');
      return;
    }

    // Convert string values to numbers
    const nutritionData = {
      ...formData,
      calories: parseFloat(formData.calories) || 0,
      protein: parseFloat(formData.protein) || 0,
      carbs: parseFloat(formData.carbs) || 0,
      fat: parseFloat(formData.fat) || 0,
      fiber: parseFloat(formData.fiber) || 0,
      sugar: parseFloat(formData.sugar) || 0,
      sodium: parseFloat(formData.sodium) || 0
    };

    onSave(nutritionData);
  };

  const handleAddIngredient = () => {
    if (ingredientInput.trim()) {
      setFormData({
        ...formData,
        ingredients: [...formData.ingredients, ingredientInput.trim()]
      });
      setIngredientInput('');
    }
  };

  const handleRemoveIngredient = (index) => {
    setFormData({
      ...formData,
      ingredients: formData.ingredients.filter((_, i) => i !== index)
    });
  };

  const handleQuickAdd = (foodName) => {
    const food = commonFoods[foodName];
    if (food) {
      setFormData({
        ...formData,
        name: foodName,
        calories: food.calories.toString(),
        protein: food.protein.toString(),
        carbs: food.carbs.toString(),
        fat: food.fat.toString(),
        fiber: food.fiber ? food.fiber.toString() : ''
      });
      setQuickAddMode(false);
    }
  };

  // Auto-analyze nutrition when meal name or quantity changes
  const analyzeNutrition = async () => {
    if (!formData.name.trim() || !formData.quantity) return;

    setIsAnalyzing(true);
    setAutoCalculated(true);

    try {
      // Check common foods first
      const commonFood = commonFoods[formData.name];
      if (commonFood) {
        const multiplier = parseFloat(formData.quantity) || 1;
        setFormData(prev => ({
          ...prev,
          calories: Math.round(commonFood.calories * multiplier),
          protein: Math.round(commonFood.protein * multiplier * 10) / 10,
          carbs: Math.round(commonFood.carbs * multiplier * 10) / 10,
          fat: Math.round(commonFood.fat * multiplier * 10) / 10,
          fiber: Math.round((commonFood.fiber || 0) * multiplier * 10) / 10
        }));
      } else {
        // Try to analyze with optimized NutritionService
        const result = await nutritionService.analyzeMealFromText(`${formData.quantity} ${formData.unit} ${formData.name}`);

        if (result.success && result.data) {
          const nutrition = result.data.nutrition;
          setFormData(prev => ({
            ...prev,
            calories: Math.round(nutrition.calories),
            protein: nutrition.protein.toString(),
            carbs: nutrition.carbs.toString(),
            fat: nutrition.fat.toString(),
            fiber: (nutrition.fiber || 0).toString(),
            sugar: (nutrition.sugar || 0).toString(),
            sodium: (nutrition.sodium || 0).toString()
          }));

          if (result.data.detectedFood) {
            setFormData(prev => ({
              ...prev,
              ingredients: [...new Set([...prev.ingredients, result.data.detectedFood])]
            }));
          }
        }
      }
    } catch (error) {
      console.error('Failed to analyze nutrition:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Get nutrition suggestions as user types
  const handleNameChange = (value) => {
    setFormData({ ...formData, name: value });

    if (value.length > 2) {
      // Get suggestions asynchronously
      nutritionService.getSuggestions(value).then(suggestions => {
        setNutritionSuggestions(suggestions);
        setShowNutritionSuggestions(suggestions.length > 0);
      });
    } else {
      setShowNutritionSuggestions(false);
    }
  };

  // Apply suggestion
  const applySuggestion = async (suggestionName) => {
    try {
      const result = await nutritionService.getNutrition(
        suggestionName,
        parseFloat(formData.quantity) || 1,
        formData.unit || 'serving'
      );

      if (result?.nutrition) {
        const nutrition = result.nutrition;
        setFormData(prev => ({
          ...prev,
          name: suggestionName,
          calories: String(nutrition.calories ?? ''),
          protein: String(nutrition.protein ?? ''),
          carbs: String(nutrition.carbs ?? ''),
          fat: String(nutrition.fat ?? ''),
          fiber: String(nutrition.fiber ?? ''),
          sugar: String(nutrition.sugar ?? ''),
          sodium: String(nutrition.sodium ?? '')
        }));
      }
    } catch (error) {
      console.error('Failed to apply suggestion:', error);
    }
    setShowNutritionSuggestions(false);
  };

  return (
    <motion.form
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onSubmit={handleSubmit}
      className="life-form"
    >
      <h2>{meal ? 'Edit meal' : 'Log meal'}</h2>

      {!meal && (
        <div>
          <button
            type="button"
            onClick={() => setQuickAddMode(!quickAddMode)}
            className="life-text-btn"
          >
            Quick add from common foods
          </button>
          
          {quickAddMode && (
            <div className="life-chips">
              {Object.keys(commonFoods).map(foodName => (
                <button
                  key={foodName}
                  type="button"
                  onClick={() => handleQuickAdd(foodName)}
                  className="life-chip"
                >
                  {foodName}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="life-form-grid">
        <div className="relative">
          <label>
            Meal name
          </label>
          <div className="relative">
            <input
              type="text"
              value={formData.name}
              onChange={(e) => {
                handleNameChange(e.target.value);
                setTimeout(() => analyzeNutrition(), 1000);
              }}
              className="input-field"
              placeholder="e.g., Grilled Chicken Salad"
              required
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
              {isAnalyzing && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
              )}
              <VoiceButton
                onResult={(transcript) => handleNameChange(transcript)}
                className="life-text-btn"
                title="Voice Input for Meal Name"
              />
            </div>
          </div>

          {showNutritionSuggestions && nutritionSuggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="life-suggest"
            >
              {nutritionSuggestions.map((suggestion, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => applySuggestion(suggestion.name)}
                >
                  <span>{suggestion.name}</span>
                  <span className="life-quiet">
                    {Math.round(suggestion.confidence * 100)}% match
                  </span>
                </button>
              ))}
            </motion.div>
          )}

          <button
            type="button"
            onClick={analyzeNutrition}
            disabled={!formData.name.trim() || isAnalyzing}
            className="life-text-btn"
          >
            {isAnalyzing ? 'Analyzing nutrition…' : 'Auto-analyze nutrition'}
          </button>
        </div>

        <div>
          <label>Meal type</label>
          <select
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
            className="input-field"
          >
            {mealTypes.map(type => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            className="input-field"
            max={new Date().toISOString().split('T')[0]}
          />
        </div>

        <div>
          <label>Time</label>
          <input
            type="time"
            value={formData.time}
            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            className="input-field"
          />
        </div>

        <div className="life-form-span">
          <label>Quantity</label>
          <div className="life-toolbar">
            <input
              type="number"
              value={formData.quantity}
              onChange={(e) => {
                setFormData({ ...formData, quantity: e.target.value });
                setTimeout(() => analyzeNutrition(), 500);
              }}
              className="input-field"
              min="0.1"
              step="0.1"
              required
            />
            <select
              value={formData.unit}
              onChange={(e) => {
                setFormData({ ...formData, unit: e.target.value });
                setTimeout(() => analyzeNutrition(), 500);
              }}
              className="input-field"
            >
              {servingUnits.map(unit => (
                <option key={unit} value={unit}>{unit}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {autoCalculated && (
        <section className="life-section">
          <h2>Nutrition</h2>
          {isAnalyzing ? <p className="life-quiet">Analyzing…</p> : null}
          <div className="life-stat-row">
            <p className="life-quiet">Calories · {formData.calories || 0}</p>
            <p className="life-quiet">Protein · {formData.protein || 0}g</p>
            <p className="life-quiet">Carbs · {formData.carbs || 0}g</p>
            <p className="life-quiet">Fat · {formData.fat || 0}g</p>
            <p className="life-quiet">Fiber · {formData.fiber || 0}g</p>
            <p className="life-quiet">Sugar · {formData.sugar || 0}g</p>
            <p className="life-quiet">Sodium · {formData.sodium || 0}mg</p>
          </div>
        </section>
      )}

      {!autoCalculated && formData.name && (
        <p className="life-quiet">Enter meal name and quantity to see nutrition values.</p>
      )}

      <div>
        <label>Ingredients</label>
        <div className="life-toolbar">
          <input
            type="text"
            value={ingredientInput}
            onChange={(e) => setIngredientInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddIngredient();
              }
            }}
            className="input-field"
            placeholder="Add an ingredient..."
          />
          <button
            type="button"
            onClick={handleAddIngredient}
            className="lw-btn lw-btn-secondary lw-btn-small"
          >
            Add
          </button>
        </div>
        
        {formData.ingredients.length > 0 && (
          <div className="life-chips">
            {formData.ingredients.map((ingredient, index) => (
              <button
                key={index}
                type="button"
                className="life-chip"
                onClick={() => handleRemoveIngredient(index)}
              >
                {ingredient}
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <label>Notes</label>
        <div className="relative">
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="input-field"
            rows="3"
            placeholder="Any additional notes about this meal..."
          />
          <div className="absolute right-2 top-2">
            <VoiceButton
              onResult={(transcript) => setFormData({ ...formData, notes: formData.notes + ' ' + transcript })}
              className="life-text-btn"
              title="Voice Input for Notes"
            />
          </div>
        </div>
      </div>

      <div className="life-form-actions">
        <button type="submit" className="lw-btn lw-btn-primary">
          {meal ? 'Update meal' : 'Log meal'}
        </button>
        <button type="button" onClick={onCancel} className="lw-btn lw-btn-secondary">
          Cancel
        </button>
      </div>
    </motion.form>
  );
};

export default MealForm;