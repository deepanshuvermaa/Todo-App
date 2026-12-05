import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  BarChart3,
  CheckSquare,
  DollarSign,
  FileText,
  Target,
  Utensils,
  BellRing,
  Film,
  BookOpen,
  Phone,
  Compass
} from 'lucide-react';

const Navigation = ({ currentView, onViewChange }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', Icon: BarChart3, path: '/' },
    { id: 'tasks', label: 'Tasks', Icon: CheckSquare, path: '/tasks' },
    { id: 'expenses', label: 'Expenses', Icon: DollarSign, path: '/expenses' },
    { id: 'notes', label: 'Notes', Icon: FileText, path: '/notes' },
    { id: 'habits', label: 'Habits', Icon: Target, path: '/habits' },
    { id: 'meals', label: 'Meals', Icon: Utensils, path: '/meals' },
    { id: 'alarms', label: 'Alarms', Icon: BellRing, path: '/alarms' },
    { id: 'movies', label: 'Movies', Icon: Film, path: '/movies' },
    { id: 'journal', label: 'Journal', Icon: BookOpen, path: '/journal' },
    { id: 'reminders', label: 'Reminders', Icon: Phone, path: '/reminders' },
    { id: 'bucket', label: 'Bucket List', Icon: Compass, path: '/bucket' }
  ];

  const handleTabClick = (tab) => {
    if (tab.path === '/') {
      onViewChange('dashboard');
    } else {
      onViewChange(tab.id);
    }
    navigate(tab.path);
  };

  const isActive = (tab) => {
    if (tab.path === '/') {
      return location.pathname === '/' && currentView === 'dashboard';
    }
    return location.pathname === tab.path;
  };

  return (
    <nav className="mt-4">
      <div className="flex space-x-2 overflow-x-auto pb-2 nav-tabs">
        {tabs.map(tab => {
          const Icon = tab.Icon;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabClick(tab)}
              className={`nav-tab inline-flex items-center gap-2 ${isActive(tab) ? 'active' : ''}`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default Navigation;