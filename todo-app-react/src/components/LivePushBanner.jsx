import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, ArrowUpRight, Bell } from 'lucide-react';
import { subscribeLiveNotifications } from '@/services/notificationService';

const BADGE_CLASSES = {
  emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  indigo: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
  amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
};

export function LivePushCard({ item, onDismiss, onAction }) {
  const badgeCls = BADGE_CLASSES[item.badgeTone] || BADGE_CLASSES.emerald;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -14, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      className="w-[360px] max-w-[calc(100vw-2rem)] bg-white/95 dark:bg-[#131316]/95 backdrop-blur-xl border border-gray-200/90 dark:border-white/[0.1] rounded-2xl shadow-2xl p-4 pointer-events-auto"
    >
      {/* Top Meta Header (Binance / Blinkit Inspired) */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-5 h-5 rounded-md bg-indigo-600 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
            L
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 truncate">
            {item.appLabel} · {item.category}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-mono text-gray-400">{item.timestamp}</span>
          {onDismiss && (
            <button
              onClick={() => onDismiss(item.id)}
              className="p-0.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-bold tracking-tight text-gray-900 dark:text-white leading-snug">
            {item.headline}
          </div>
          {item.subtitle && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
              {item.subtitle}
            </p>
          )}
        </div>

        {item.badgeText && (
          <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 inline-flex items-center gap-1 ${badgeCls}`}>
            <Check className="w-3 h-3" strokeWidth={2.5} />
            {item.badgeText}
          </span>
        )}
      </div>

      {/* Blinkit-style Crisp Progress Bar */}
      {typeof item.progress === 'number' && (
        <div className="mt-3">
          <div className="h-1.5 w-full bg-gray-100 dark:bg-white/[0.08] rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(0, item.progress))}%` }}
              transition={{ duration: 0.45 }}
              className="h-full bg-emerald-500 rounded-full"
            />
          </div>
        </div>
      )}

      {/* Gopuff-style Milestone Track */}
      {Array.isArray(item.steps) && item.steps.length > 0 && (
        <div className="mt-3 pt-1">
          <div className="flex items-center justify-between relative">
            <div className="absolute left-2 right-2 top-2.5 h-[2px] bg-gray-200 dark:bg-white/[0.1]" />
            {item.steps.map((step, idx) => {
              const reached = step.done || (typeof item.activeStep === 'number' && idx <= item.activeStep);
              const isCurrent = typeof item.activeStep === 'number' && idx === item.activeStep;
              return (
                <div key={idx} className="relative z-10 flex flex-col items-center gap-1">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition ${
                      reached
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-gray-100 dark:bg-[#1D2230] text-gray-400 border border-gray-200 dark:border-white/[0.1]'
                    } ${isCurrent ? 'ring-2 ring-indigo-400/50' : ''}`}
                  >
                    {step.done ? <Check className="w-3 h-3" strokeWidth={3} /> : idx + 1}
                  </div>
                  <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400">
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Footer */}
      {(item.actionLabel || item.url) && (
        <div className="mt-3 pt-2.5 border-t border-gray-100 dark:border-white/[0.06] flex items-center justify-between">
          <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
            <Bell className="w-3 h-3" />
            Live update
          </span>
          <button
            onClick={() => onAction && onAction(item)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <span>{item.actionLabel || 'Open'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </motion.div>
  );
}

const LivePushBanner = () => {
  const [items, setItems] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    return subscribeLiveNotifications((notif) => {
      setItems((prev) => [notif, ...prev].slice(0, 3));
      if (notif.durationMs > 0) {
        setTimeout(() => {
          setItems((prev) => prev.filter((x) => x.id !== notif.id));
        }, notif.durationMs);
      }
    });
  }, []);

  const handleDismiss = (id) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  const handleAction = (item) => {
    if (item.url) navigate(item.url);
    handleDismiss(item.id);
  };

  return (
    <div className="fixed top-16 right-4 z-[60] flex flex-col gap-2.5 pointer-events-none">
      <AnimatePresence>
        {items.map((item) => (
          <LivePushCard
            key={item.id}
            item={item}
            onDismiss={handleDismiss}
            onAction={handleAction}
          />
        ))}
      </AnimatePresence>
    </div>
  );
};

export default LivePushBanner;
