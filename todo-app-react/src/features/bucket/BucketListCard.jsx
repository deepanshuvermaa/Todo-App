import React, { useState } from 'react';
import {
  Plane,
  Compass,
  Briefcase,
  GraduationCap,
  Dumbbell,
  Palette,
  DollarSign,
  Sparkles,
  Target,
  MapPin,
  Calendar,
  Pencil,
  Trash2
} from 'lucide-react';

const CATEGORY_TINTS = {
  travel: 'from-sky-500/20 to-indigo-500/5',
  adventure: 'from-orange-500/20 to-amber-500/5',
  career: 'from-indigo-500/20 to-violet-500/5',
  education: 'from-emerald-500/20 to-teal-500/5',
  fitness: 'from-rose-500/20 to-orange-500/5',
  creative: 'from-fuchsia-500/20 to-pink-500/5',
  financial: 'from-emerald-500/20 to-lime-500/5',
  personal: 'from-amber-500/20 to-yellow-500/5',
  other: 'from-zinc-500/15 to-zinc-500/5'
};

const BucketListCard = ({ item, onEdit, onDelete, onUpdateProgress }) => {
  const [showDetails, setShowDetails] = useState(false);

  const getCategoryIcon = (category) => {
    const cls = 'w-4 h-4 text-zinc-700 dark:text-zinc-200';
    const icons = {
      travel: <Plane className={cls} />,
      adventure: <Compass className={cls} />,
      career: <Briefcase className={cls} />,
      education: <GraduationCap className={cls} />,
      fitness: <Dumbbell className={cls} />,
      creative: <Palette className={cls} />,
      financial: <DollarSign className={cls} />,
      personal: <Sparkles className={cls} />,
      other: <Target className={cls} />
    };
    return icons[category] || <Target className={cls} />;
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return { text: 'Realized', class: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' };
      case 'in-progress':
        return { text: 'In Motion', class: 'bg-orange-500/15 text-[#EA580C]' };
      default:
        return { text: 'Horizon', class: 'bg-zinc-100 text-zinc-600 dark:bg-white/[0.07] dark:text-zinc-300' };
    }
  };

  const getDaysUntilDeadline = () => {
    if (!item.deadline) return null;
    const days = Math.ceil((new Date(item.deadline) - new Date()) / (1000 * 60 * 60 * 24));
    if (days < 0) return 'Past target';
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    return `${days}d left`;
  };

  const completedSteps = item.steps?.filter((step) => step.completed).length || 0;
  const totalSteps = item.steps?.length || 0;
  const statusBadge = getStatusBadge(item.status);
  const daysUntil = getDaysUntilDeadline();
  const gradientTint = CATEGORY_TINTS[item.category] || CATEGORY_TINTS.other;

  return (
    <div
      className={`life-panel overflow-hidden flex flex-col justify-between transition group ${
        item.status === 'completed' ? 'opacity-75' : 'hover:border-zinc-300 dark:hover:border-white/[0.18]'
      }`}
    >
      {/* Editorial Chapter Cover */}
      {item.imageUrl ? (
        <div className="h-40 overflow-hidden bg-zinc-100 dark:bg-[#18181D]">
          <img
            src={item.imageUrl}
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              e.currentTarget.parentElement.style.display = 'none';
            }}
          />
        </div>
      ) : (
        <div className={`h-2 w-full bg-gradient-to-r ${gradientTint}`} />
      )}

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#FAF9F5] dark:bg-[#18181D] border border-zinc-200/80 dark:border-white/[0.09] flex items-center justify-center shrink-0">
                {getCategoryIcon(item.category)}
              </div>
              <span className={`px-2 py-0.5 text-[11px] font-semibold rounded-md ${statusBadge.class}`}>
                {statusBadge.text}
              </span>
            </div>

            <span className="text-[10.5px] font-mono uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              {item.priority || 'medium'}
            </span>
          </div>

          <h3
            className={`mt-3 font-editorial text-2xl tracking-tight text-zinc-900 dark:text-white leading-snug ${
              item.status === 'completed' ? 'line-through' : ''
            }`}
          >
            {item.title}
          </h3>

          {item.description && (
            <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2 leading-relaxed">
              {item.description}
            </p>
          )}

          {(item.location || item.estimatedCost || daysUntil) && (
            <div className="mt-3 flex flex-wrap gap-3 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              {item.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {item.location}
                </span>
              )}
              {item.estimatedCost && (
                <span className="inline-flex items-center gap-1">
                  <DollarSign className="w-3 h-3" />
                  {item.estimatedCost}
                </span>
              )}
              {daysUntil && (
                <span className={`inline-flex items-center gap-1 ${daysUntil === 'Past target' ? 'text-rose-500' : ''}`}>
                  <Calendar className="w-3 h-3" />
                  {daysUntil}
                </span>
              )}
            </div>
          )}

          {totalSteps > 0 && (
            <div className="mt-3 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              Milestones: {completedSteps}/{totalSteps} done
            </div>
          )}

          {item.motivation && (
            <div className="mt-2.5">
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white underline"
              >
                {showDetails ? 'Hide note' : 'Read why this matters'}
              </button>
              {showDetails && (
                <p className="mt-1.5 p-2.5 rounded-xl bg-[#FAF9F5] dark:bg-[#18181D] text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {item.motivation}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Progress & Actions */}
        <div className="pt-3 border-t border-zinc-200/70 dark:border-white/[0.06] space-y-2.5">
          <div>
            <div className="flex justify-between items-center text-[11px] font-mono mb-1">
              <span className="text-zinc-400">Progress</span>
              <span className="font-semibold text-zinc-900 dark:text-white">{item.progress || 0}%</span>
            </div>
            <div className="h-1.5 bg-zinc-100 dark:bg-white/[0.07] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  item.progress >= 80 ? 'bg-emerald-500' : 'bg-[#EA580C]'
                }`}
                style={{ width: `${item.progress || 0}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            {item.status !== 'completed' ? (
              <input
                type="range"
                min="0"
                max="100"
                value={item.progress || 0}
                onChange={(e) => onUpdateProgress(parseInt(e.target.value, 10))}
                className="flex-1 accent-[#EA580C] cursor-pointer"
                aria-label="Update progress"
              />
            ) : (
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                Milestone Complete
              </span>
            )}

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={onEdit}
                className="p-1.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                title="Edit"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onDelete}
                className="p-1.5 text-zinc-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BucketListCard;
