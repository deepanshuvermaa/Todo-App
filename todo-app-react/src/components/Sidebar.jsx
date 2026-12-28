import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import useAppStore from '@/store/useAppStore';
import { canvasNavItem } from '@/features/canvas';
import BrandMark from './BrandMark';
import NavIcon from './NavIcons';
import { getLocalDateStr } from '@/utils/dateUtils';

const FOCUS_TO_ITEM_ID = {
  tasks: 'tasks',
  habits: 'habits',
  expenses: 'expenses',
  sunday: 'sunday-ritual',
  meals: 'meals',
  notes: 'notes'
};

const SECONDARY_TOOL_PATHS = new Set(['/movies', '/voice', '/ocr', '/history', '/about']);

const Sidebar = ({ onClose, collapsible, mobileOpen = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isCollapsed = Boolean(collapsible?.isCollapsed);

  const {
    tasks,
    notes,
    habits,
    bucketList,
    callReminders,
    darkMode,
    toggleDarkMode,
    signOut,
    userEmail,
    userRole,
    isGuest,
    syncStatus
  } = useAppStore();
  const isAdmin = !isGuest && userRole === 'super_admin';

  const [focusAreas, setFocusAreas] = useState(() => {
    try {
      const raw = localStorage.getItem('life_user_ritual_prefs');
      return raw ? JSON.parse(raw)?.focusAreas || null : null;
    } catch {
      return null;
    }
  });

  const navScrollRef = useRef(null);
  const [moreExpanded, setMoreExpanded] = useState(() =>
    SECONDARY_TOOL_PATHS.has(location.pathname)
  );
  const moreToolsRef = useRef(null);

  useEffect(() => {
    const syncPrefs = () => {
      try {
        const raw = localStorage.getItem('life_user_ritual_prefs');
        setFocusAreas(raw ? JSON.parse(raw)?.focusAreas || null : null);
      } catch {
        setFocusAreas(null);
      }
    };
    window.addEventListener('life:prefs-updated', syncPrefs);
    return () => window.removeEventListener('life:prefs-updated', syncPrefs);
  }, []);

  useEffect(() => {
    setMoreExpanded(SECONDARY_TOOL_PATHS.has(location.pathname));
  }, [location.pathname]);

  useEffect(() => {
    const scroller = navScrollRef.current;
    if (!scroller) return undefined;
    const frame = requestAnimationFrame(() => {
      if (!moreExpanded) {
        scroller.scrollTop = 0;
        return;
      }
      scroller.scrollTop = scroller.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [moreExpanded, location.pathname]);

  const todayStr = getLocalDateStr();
  const pendingTasksCount = tasks.filter((task) => !task.completed && (!task.date || task.date <= todayStr)).length;

  const preferredIds = Array.isArray(focusAreas) && focusAreas.length > 0
    ? new Set(focusAreas.map((key) => FOCUS_TO_ITEM_ID[key]).filter(Boolean))
    : null;
  const prefer = (items) =>
    preferredIds
      ? [...items].sort((a, b) => Number(preferredIds.has(b.id)) - Number(preferredIds.has(a.id)))
      : items;

  const navigationSections = [
    {
      title: 'Daily',
      items: [
        { id: 'dashboard', label: 'Today', path: '/', count: null },
        ...prefer([
          { id: 'tasks', label: 'Tasks', path: '/tasks', count: pendingTasksCount },
          { id: 'notes', label: 'Notes', path: '/notes', count: notes.length },
          { id: 'journal', label: 'Journal', path: '/journal', count: null },
          { id: 'reminders', label: 'Reminders', path: '/reminders', count: callReminders.length },
          { id: 'habits', label: 'Habits', path: '/habits', count: habits.length }
        ])
      ]
    },
    {
      title: 'Life',
      items: prefer([
        { id: 'meals', label: 'Meals', path: '/meals', count: null },
        { id: 'expenses', label: 'Money', path: '/expenses', count: null },
        { id: 'sunday-ritual', label: 'Week in review', path: '/sunday-ritual', count: null }
      ])
    },
    {
      title: 'Keep',
      items: prefer([
        { id: canvasNavItem.id, label: canvasNavItem.label, path: canvasNavItem.path, count: null },
        { id: 'links', label: 'Links', path: '/links', count: null },
        { id: 'bucket', label: 'Bucket list', path: '/bucket', count: bucketList.filter((item) => item.status !== 'completed').length }
      ])
    },
    {
      title: 'You',
      items: [
        { id: 'alarms', label: 'Focus', path: '/alarms', count: null },
        { id: 'settings', label: 'Settings', path: '/settings', count: null },
        ...(isAdmin ? [{ id: 'admin', label: 'Admin', path: '/admin', count: null }] : [])
      ]
    }
  ];

  const moreItems = [
    { id: 'movies', label: 'Movies', path: '/movies', count: null },
    { id: 'voice', label: 'Voice', path: '/voice', count: null },
    { id: 'ocr', label: 'Scan text', path: '/ocr', count: null },
    { id: 'history', label: 'History', path: '/history', count: null },
    { id: 'about', label: 'About', path: '/about', count: null }
  ];

  const handleNavigation = (path) => {
    navigate(path);
    if (onClose && window.innerWidth < 768) onClose();
  };

  const displayName = userEmail ? userEmail.split('@')[0] : 'Guest';
  const syncLabel =
    syncStatus === 'syncing' ? 'Syncing' :
    syncStatus === 'failed' ? 'Not synced' :
    syncStatus === 'offline' ? 'Offline' : 'Synced';

  const isActivePath = (path) =>
    location.pathname === path || (path !== '/' && location.pathname.startsWith(`${path}/`));

  return (
    <aside className={`lw-nav${isCollapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-open' : ''}`} aria-label="Workspace">
      <button type="button" className="lw-nav-brand" onClick={() => handleNavigation('/')} aria-label="LIFE home">
        <BrandMark size={24} />
        {!isCollapsed && <span>LIFE</span>}
      </button>

      <div className="lw-nav-scroll" ref={navScrollRef}>
        {navigationSections.map((section) => (
          <div className="lw-nav-section" key={section.title}>
            {!isCollapsed && <div className="lw-nav-group">{section.title}</div>}
            {section.items.map((item) => {
              const active = isActivePath(item.path);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`lw-nav-item${active ? ' is-active' : ''}`}
                  onClick={() => handleNavigation(item.path)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={item.label}
                >
                  <NavIcon name={item.id} />
                  {!isCollapsed && <span className="lw-nav-label">{item.label}</span>}
                  {!isCollapsed && item.count > 0 && <span className="count">{item.count}</span>}
                </button>
              );
            })}
          </div>
        ))}

        <div className="lw-nav-section">
          {!isCollapsed && (
            <button
              type="button"
              className="lw-nav-item"
              onClick={() => setMoreExpanded((value) => !value)}
              aria-expanded={moreExpanded}
            >
              <NavIcon name="more" />
              <span className="lw-nav-label">{moreExpanded ? 'Fewer tools' : 'More tools'}</span>
            </button>
          )}
          {(moreExpanded || isCollapsed) && moreItems.map((item, index) => {
            const active = location.pathname === item.path;
            return (
              <button
                key={item.id}
                ref={index === moreItems.length - 1 ? moreToolsRef : undefined}
                type="button"
                className={`lw-nav-item${active ? ' is-active' : ''}`}
                onClick={() => handleNavigation(item.path)}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
              >
                <NavIcon name={item.id} />
                {!isCollapsed && <span className="lw-nav-label">{item.label}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="lw-nav-foot">
        {!isCollapsed && isGuest && (
          <div className="lw-guest">
            <button type="button" className="lw-btn lw-btn-primary lw-btn-small" onClick={() => window.dispatchEvent(new Event('life:open-auth'))}>
              Sign in to sync
            </button>
          </div>
        )}
        {!isCollapsed && !isGuest && (
          <p className="lw-empty">{displayName} · {syncLabel}</p>
        )}
        <button type="button" className="lw-nav-item" onClick={toggleDarkMode} aria-label={darkMode ? 'Light' : 'Dark'}>
          <NavIcon name={darkMode ? 'sun' : 'moon'} />
          {!isCollapsed && <span className="lw-nav-label">{darkMode ? 'Light' : 'Dark'}</span>}
        </button>
        {signOut && (
          <button
            type="button"
            className="lw-nav-item"
            onClick={async () => {
              await signOut();
              window.location.reload();
            }}
            aria-label="Sign out"
          >
            <NavIcon name="logout" />
            {!isCollapsed && <span className="lw-nav-label">Sign out</span>}
          </button>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
