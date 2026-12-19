/**
 * Shared Fast Voice Command Router
 * Supports instant navigation, theme toggle, AND multi-intent auto-sorting across LIFE OS
 */
import { planSmartIntents, executeSmartIntents } from '@/utils/smartIntentRouter';
import { canvasVoiceCommand } from '@/features/canvas';

const ROUTE_RULES = [
  { keywords: ['overview', 'dashboard', 'home'], path: '/', label: 'Daily Overview' },
  { keywords: ['tasks', 'task list', 'to do list', 'todo list'], path: '/tasks', label: 'Tasks' },
  { keywords: ['expenses', 'budget', 'expense tracker'], path: '/expenses', label: 'Expenses' },
  { keywords: ['notes vault', 'notes', 'documents'], path: '/notes', label: 'Notes' },
  canvasVoiceCommand,
  { keywords: ['habits', 'streaks', 'habit tracker'], path: '/habits', label: 'Habits' },
  { keywords: ['meals', 'meal plan', 'meal tracker', 'nutrition'], path: '/meals', label: 'Meal Tracker' },
  { keywords: ['alarms', 'timer', 'focus', 'pomodoro'], path: '/alarms', label: 'Focus & Alarms' },
  { keywords: ['movies', 'watchlist'], path: '/movies', label: 'Movies' },
  { keywords: ['journal', 'diary'], path: '/journal', label: 'Daily Journal' },
  { keywords: ['reminders', 'call reminders'], path: '/reminders', label: 'Reminders' },
  { keywords: ['bucket list', 'bucket', 'vision board'], path: '/bucket', label: 'Bucket List' },
  { keywords: ['sunday ritual', 'sunday', 'weekly ritual'], path: '/sunday-ritual', label: 'Sunday Ritual' },
  { keywords: ['link manager', 'links', 'bookmarks'], path: '/links', label: 'Link Manager' },
  { keywords: ['text extract', 'ocr'], path: '/ocr', label: 'Text Extract' },
  { keywords: ['voice commands'], path: '/voice', label: 'Voice Commands' },
  { keywords: ['history'], path: '/history', label: 'History' },
  { keywords: ['settings', 'preferences'], path: '/settings', label: 'Settings' },
  { keywords: ['admin panel', 'admin'], path: '/admin', label: 'Admin Panel' }
];

export async function executeVoiceCommand(rawText, { navigate, store }) {
  const text = (rawText || '').trim();
  const lower = text.toLowerCase();
  if (!text) return { action: 'Empty', response: 'No speech detected' };

  // 1. Theme switches
  if (lower.includes('dark mode') || lower.includes('night mode')) {
    if (!store.darkMode && store.toggleDarkMode) await store.toggleDarkMode();
    return { action: 'Theme', response: 'Switched to dark mode' };
  }
  if (lower.includes('light mode') || lower.includes('day mode')) {
    if (store.darkMode && store.toggleDarkMode) await store.toggleDarkMode();
    return { action: 'Theme', response: 'Switched to light mode' };
  }

  // 2. Explicit Navigation Commands ("open expenses", "go to notes", or pure route name)
  const hasExplicitNavPrefix = /^(go to|open|show|switch to|navigate to|view)\s+/i.test(lower);
  const navClean = lower.replace(/^(go to|open|show|switch to|navigate to|view)\s+/i, '').trim();
  for (const rule of ROUTE_RULES) {
    const exactMatch = rule.keywords.some((kw) => navClean === kw);
    const prefixedMatch = hasExplicitNavPrefix && rule.keywords.some((kw) => navClean.includes(kw));
    if (exactMatch || prefixedMatch) {
      navigate(rule.path);
      return { action: 'Navigation', response: `Navigated to ${rule.label}` };
    }
  }

  // 3. Smart Multi-Intent Router ("I need to do xyz by 4pm", "spent 340 on McDonald's", "had oats 350 kcal")
  const planned = planSmartIntents(text, store.habits || []);
  if (planned.length > 0) {
    const saved = await executeSmartIntents(planned, store);
    const summary = saved.map((s) => `${s.label} (${s.summary})`).join(' + ');
    return {
      action: saved.map((s) => s.type).join('+'),
      response: `Sorted: ${summary}`
    };
  }

  return {
    action: 'Unknown',
    response: `Could not route "${text}". Try "open expenses" or "finish report by 4pm today".`
  };
}
