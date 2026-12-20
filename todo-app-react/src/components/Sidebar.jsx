import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import useAppStore from '@/store/useAppStore';
import {
  LayoutDashboard, CheckSquare, DollarSign, FileText,
  Repeat, Utensils, Bell, Sun, BookOpen, Sparkles,
  Mic, ScanText, Bookmark, Clock, Settings as SettingsIcon,
  Shield, Moon, LogOut, Plus, Film, History as HistoryIcon,
  ChevronDown, ChevronRight, Info
} from 'lucide-react';
import { canvasNavItem } from '@/features/canvas';
import { SideNav, SideNavSection, SideNavItem } from '@astryxdesign/core/SideNav';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Text } from '@astryxdesign/core/Text';
import SyncStatus from './SyncStatus';
import BrandMark from './BrandMark';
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

const Sidebar = ({ onClose, collapsible }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isCollapsed = Boolean(collapsible?.isCollapsed);

  const {
    tasks,
    expenses,
    notes,
    habits,
    meals,
    callReminders,
    bucketList,
    journalEntries,
    darkMode,
    toggleDarkMode,
    signOut,
    userEmail,
    userRole,
    isGuest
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

  const [moreExpanded, setMoreExpanded] = useState(() =>
    SECONDARY_TOOL_PATHS.has(location.pathname)
  );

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
    if (SECONDARY_TOOL_PATHS.has(location.pathname)) {
      setMoreExpanded(true);
    }
  }, [location.pathname]);

  const todayStr = getLocalDateStr();
  const pendingTasksCount = tasks.filter(t => !t.completed && (!t.date || t.date <= todayStr)).length;

  const { navigationSections, moreItems } = useMemo(() => {
    const allLifeItems = [
      { id: 'habits', label: 'Habits', icon: Repeat, path: '/habits', count: habits.length },
      { id: 'sunday-ritual', label: 'Sunday Ritual', icon: Sun, path: '/sunday-ritual', count: null },
      { id: 'journal', label: 'Daily Journal', icon: BookOpen, path: '/journal', count: journalEntries.length },
      { id: 'meals', label: 'Meal Tracker', icon: Utensils, path: '/meals', count: meals.filter(m => m.date === todayStr).length }
    ];
    const allVaultItems = [
      { id: 'expenses', label: 'Expenses', icon: DollarSign, path: '/expenses', count: expenses.length },
      { id: 'notes', label: 'Notes', icon: FileText, path: '/notes', count: notes.length },
      canvasNavItem,
      { id: 'links', label: 'Link Manager', icon: Bookmark, path: '/links', count: null },
      { id: 'bucket', label: 'Bucket List', icon: Sparkles, path: '/bucket', count: bucketList.filter(b => b.status !== 'completed').length }
    ];
    const secondaryTools = [
      { id: 'movies', label: 'Movies', icon: Film, path: '/movies', count: null },
      { id: 'voice', label: 'Voice Commands', icon: Mic, path: '/voice', count: null },
      { id: 'ocr', label: 'Text Extract', icon: ScanText, path: '/ocr', count: null },
      { id: 'history', label: 'History', icon: HistoryIcon, path: '/history', count: null },
      { id: 'about', label: 'About LIFE', icon: Info, path: '/about', count: null }
    ];

    const preferredIds = Array.isArray(focusAreas) && focusAreas.length > 0
      ? new Set(focusAreas.map((k) => FOCUS_TO_ITEM_ID[k]).filter(Boolean))
      : null;

    const prioritized = preferredIds
      ? [...allLifeItems, ...allVaultItems].filter((item) => preferredIds.has(item.id) && item.id !== 'tasks')
      : [];

    const sections = [
      {
        title: 'Workspace',
        items: [
          { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, path: '/', count: null },
          { id: 'tasks', label: 'Tasks', icon: CheckSquare, path: '/tasks', count: pendingTasksCount },
          { id: 'reminders', label: 'Reminders', icon: Bell, path: '/reminders', count: callReminders.length }
        ]
      }
    ];

    if (prioritized.length > 0) {
      sections.push({ title: 'Your Focus', items: prioritized });
      const remainingPrimary = [...allLifeItems, ...allVaultItems].filter(
        (item) => !preferredIds.has(item.id)
      );
      return {
        navigationSections: [
          ...sections,
          {
            title: 'System',
            items: [
              { id: 'alarms', label: 'Focus & Alarms', icon: Clock, path: '/alarms', count: null },
              { id: 'settings', label: 'Settings', icon: SettingsIcon, path: '/settings', count: null },
              ...(isAdmin ? [{
                id: 'admin',
                label: 'Admin Panel',
                icon: Shield,
                path: '/admin',
                count: null
              }] : [])
            ]
          }
        ],
        moreItems: [...remainingPrimary, ...secondaryTools]
      };
    }

    return {
      navigationSections: [
        ...sections,
        { title: 'Life Systems', items: allLifeItems },
        { title: 'Vault & Finance', items: allVaultItems },
        {
          title: 'System',
          items: [
            { id: 'alarms', label: 'Focus & Alarms', icon: Clock, path: '/alarms', count: null },
            { id: 'settings', label: 'Settings', icon: SettingsIcon, path: '/settings', count: null },
            ...(isAdmin ? [{
              id: 'admin',
              label: 'Admin Panel',
              icon: Shield,
              path: '/admin',
              count: null
            }] : [])
          ]
        }
      ],
      moreItems: secondaryTools
    };
  }, [
    focusAreas,
    habits.length,
    journalEntries.length,
    meals,
    todayStr,
    expenses.length,
    notes.length,
    bucketList,
    pendingTasksCount,
    callReminders.length,
    isAdmin
  ]);

  const handleNavigation = (path) => {
    navigate(path);
    if (onClose && window.innerWidth < 768) {
      onClose();
    }
  };

  const isActive = (path) => location.pathname === path;
  const displayName = userEmail ? userEmail.split('@')[0] : 'Workspace';

  return (
    <SideNav
      collapsible={collapsible}
      topContent={
        isCollapsed ? (
          <div className="flex items-center justify-center py-0.5">
            <button
              type="button"
              onClick={() => handleNavigation('/')}
              aria-label="Go to Overview"
              className="flex items-center justify-center"
            >
              <BrandMark size={22} />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 px-1 py-0.5">
            <button
              type="button"
              onClick={() => handleNavigation('/')}
              className="flex items-center gap-2 text-left"
            >
              <BrandMark size={22} />
              <span className="font-bold text-[14px] tracking-tight">LIFE</span>
            </button>
            <IconButton
              label="New Task"
              icon={<Plus size={16} />}
              variant="ghost"
              size="sm"
              onClick={() => handleNavigation('/tasks')}
            />
          </div>
        )
      }
      footer={
        isCollapsed ? undefined : (
          <div className="space-y-2.5 w-full">
            {isGuest ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    Guest Workspace
                  </span>
                  <span className="text-[10px] font-mono text-amber-700/80 dark:text-amber-400/80">
                    Local
                  </span>
                </div>
                <Button
                  label="Save & Sign In"
                  variant="primary"
                  size="sm"
                  width="100%"
                  onClick={() => window.dispatchEvent(new Event('life:open-auth'))}
                />
              </div>
            ) : (
              <SyncStatus />
            )}

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <Avatar name={displayName} size="sm" />
                <div className="min-w-0 truncate">
                  <Text type="supporting" weight="medium">
                    {displayName}
                  </Text>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <IconButton
                  label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                  icon={darkMode ? <Sun size={16} /> : <Moon size={16} />}
                  variant="ghost"
                  size="sm"
                  onClick={toggleDarkMode}
                />
                {signOut && (
                  <IconButton
                    label="Logout"
                    icon={<LogOut size={16} />}
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await signOut();
                      window.location.reload();
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        )
      }
      footerIcons={
        isCollapsed ? (
          <>
            <IconButton
              label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              icon={darkMode ? <Sun size={16} /> : <Moon size={16} />}
              variant="ghost"
              size="sm"
              onClick={toggleDarkMode}
            />
            {signOut && (
              <IconButton
                label="Logout"
                icon={<LogOut size={16} />}
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await signOut();
                  window.location.reload();
                }}
              />
            )}
          </>
        ) : undefined
      }
    >
      {navigationSections.map((section) => (
        <SideNavSection key={section.title} title={section.title}>
          {section.items.map((item) => (
            <SideNavItem
              key={item.id}
              label={item.label}
              icon={<item.icon size={16} />}
              isSelected={isActive(item.path)}
              onClick={() => handleNavigation(item.path)}
              endContent={
                item.count !== null && item.count > 0 ? (
                  <Text type="supporting" color="secondary" hasTabularNumbers>
                    {item.count}
                  </Text>
                ) : null
              }
            />
          ))}
        </SideNavSection>
      ))}

      {moreItems.length > 0 && (
        <SideNavSection
          title={isCollapsed ? undefined : 'More Tools'}
          endContent={
            isCollapsed ? undefined : (
              <IconButton
                label={moreExpanded ? 'Collapse tools' : 'Expand tools'}
                icon={moreExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                variant="ghost"
                size="sm"
                onClick={() => setMoreExpanded((prev) => !prev)}
              />
            )
          }
        >
          {(moreExpanded || isCollapsed) &&
            moreItems.map((item) => (
              <SideNavItem
                key={item.id}
                label={item.label}
                icon={<item.icon size={16} />}
                isSelected={isActive(item.path)}
                onClick={() => handleNavigation(item.path)}
              />
            ))}
        </SideNavSection>
      )}
    </SideNav>
  );
};

export default Sidebar;
