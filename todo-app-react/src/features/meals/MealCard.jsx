import React from 'react';

const MealCard = ({ meal, onEdit, onDelete, onDuplicate }) => {
  const meta = [
    meal.type,
    meal.time,
    meal.servingSize ? `${meal.servingSize} ${meal.servingUnit || ''}`.trim() : null,
    `${meal.calories || 0} kcal`,
    meal.protein ? `${meal.protein}g protein` : null,
    meal.carbs ? `${meal.carbs}g carbs` : null,
    meal.fat ? `${meal.fat}g fat` : null
  ].filter(Boolean);

  return (
    <div className="life-plain-row" style={{ alignItems: 'flex-start', padding: '10px 0' }}>
      <div className="min-w-0 flex-1">
        <strong>{meal.name}</strong>
        <p className="life-quiet">{meta.join(' · ')}</p>
        {meal.ingredients?.length > 0 && <p className="life-quiet">{meal.ingredients.join(' · ')}</p>}
        {meal.notes && <p className="life-quiet">{meal.notes}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button type="button" className="life-text-btn" onClick={onDuplicate}>Copy</button>
        <button type="button" className="life-text-btn" onClick={onEdit}>Edit</button>
        <button type="button" className="life-text-btn" onClick={onDelete}>Delete</button>
      </div>
    </div>
  );
};

export default MealCard;
