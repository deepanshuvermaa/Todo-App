import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import NavIcon from './NavIcons';

export default function MobileBottomNav({ onOpenMenu }) {
  const navigate = useNavigate();
  const location = useLocation();

  const items = [
    { label: 'Today', path: '/', icon: 'dashboard' },
    { label: 'Tasks', path: '/tasks', icon: 'tasks' },
    { label: 'Capture', action: 'capture', icon: 'plus' },
    { label: 'Notes', path: '/notes', icon: 'notes' },
    { label: 'More', action: 'menu', icon: 'menu' }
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
    <nav aria-label="Mobile navigation" className="lw-bottom">
      {items.map((item) => {
        const active = item.path ? location.pathname === item.path : false;
        if (item.action === 'capture') {
          return (
            <button key={item.label} type="button" onClick={() => handlePress(item)} aria-label="Quick capture">
              <span className="lw-capture">
                <NavIcon name="plus" size={18} />
              </span>
            </button>
          );
        }
        return (
          <button
            key={item.label}
            type="button"
            onClick={() => handlePress(item)}
            className={active ? 'is-active' : undefined}
            aria-current={active ? 'page' : undefined}
          >
            <NavIcon name={item.icon} />
            <div>{item.label}</div>
          </button>
        );
      })}
    </nav>
  );
}
