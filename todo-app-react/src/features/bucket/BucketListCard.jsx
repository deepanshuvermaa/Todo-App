import React, { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

const BucketListCard = ({ item, onEdit, onDelete, onUpdateProgress }) => {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="life-plain-row" style={{ alignItems: 'flex-start', padding: '10px 0' }}>
      <div className="min-w-0 flex-1">
        <strong className={item.status === 'completed' ? 'line-through' : ''}>{item.title}</strong>
        <p className="life-quiet">
          {[item.category, item.priority, item.status, `${item.progress || 0}%`]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {item.description && <p className="life-quiet">{item.description}</p>}
        {item.motivation && (
          <button type="button" className="life-text-btn" onClick={() => setShowDetails((value) => !value)}>
            {showDetails ? 'Hide note' : 'Why this matters'}
          </button>
        )}
        {showDetails && item.motivation && <p className="life-quiet">{item.motivation}</p>}
        {item.status !== 'completed' && (
          <input
            type="range"
            min="0"
            max="100"
            value={item.progress || 0}
            onChange={(e) => onUpdateProgress(parseInt(e.target.value, 10))}
            aria-label="Update progress"
          />
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button type="button" className="life-text-btn" onClick={onEdit} title="Edit">
          <Pencil className="w-3.5 h-3.5" />
        </button>
        <button type="button" className="life-text-btn" onClick={onDelete} title="Delete">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default BucketListCard;
