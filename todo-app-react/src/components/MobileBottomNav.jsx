import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, Plus, FileText, Menu } from 'lucide-react';

export default function MobileBottomNav({ onOpenMenu }) {
  const navigate = useNavigate();
  const location = useLocation();

  const items = [
    { label: 'Home', path: '/', icon: LayoutDashboard },
    { label: 'Tasks', path: '/tasks', icon: CheckSquare },
    { label: 'Capture', action: 'capture', icon: Plus },
    { label: 'Notes', path: '/notes', icon: FileText },
    { label: 'More', action: 'menu', icon: Menu }
  ];

  const handlePress = (item) => {
    if (item.action === 'menu') {
      onOpenMenu?.();
      return;
    }
    if (item.action === 'capture') {
      window.dispatchEvent(new Event('life:open-voice-capture'));
      return;
    }
    navigate(item.path);
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-black/[0.08] dark:border-white/[0.1] backdrop-blur-md px-2 py-1.5"
      style={{ backgroundColor: 'var(--color-background-surface)' }}
    >
      <div className="grid grid-cols-5 items-center gap-1 max-w-md mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.path ? location.pathname === item.path : false;
          const isCapture = item.action === 'capture';

          if (isCapture) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handlePress(item)}
                className="flex flex-col items-center justify-center -mt-4"
                aria-label="Quick capture"
              >
                <span className="w-11 h-11 rounded-2xl bg-[#225BFF] text-white shadow-md flex items-center justify-center active:scale-95 transition">
                  <Icon size={18} strokeWidth={2.4} />
                </span>
                <span className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Capture
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.label}
              type="button"
              onClick={() => handlePress(item)}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition ${
                active
                  ? 'text-[#225BFF] dark:text-[#60A5FA] font-semibold'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2.2 : 1.75} />
              <span className="text-[10px] mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
