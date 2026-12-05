/**
 * Shared Fast Voice Command Router
 * Supports instant fuzzy navigation to every route + task/expense/note/journal/theme creation
 */

const ROUTE_RULES = [
  { keywords: ['overview', 'dashboard', 'home'], path: '/', label: 'Daily Overview' },
  { keywords: ['task', 'to do', 'todo', 'today'], path: '/tasks', label: 'Tasks' },
  { keywords: ['expense', 'spend', 'budget', 'money'], path: '/expenses', label: 'Expenses' },
  { keywords: ['note', 'notes'], path: '/notes', label: 'Notes' },
  { keywords: ['habit', 'streak'], path: '/habits', label: 'Habits' },
  { keywords: ['meal', 'food', 'calorie', 'nutrition'], path: '/meals', label: 'Meal Tracker' },
  { keywords: ['alarm', 'timer', 'focus', 'pomodoro', 'clock'], path: '/alarms', label: 'Focus & Alarms' },
  { keywords: ['movie', 'film', 'watch'], path: '/movies', label: 'Movies' },
  { keywords: ['journal', 'diary'], path: '/journal', label: 'Daily Journal' },
  { keywords: ['reminder', 'call'], path: '/reminders', label: 'Reminders' },
  { keywords: ['bucket', 'dream', 'goal'], path: '/bucket', label: 'Bucket List' },
  { keywords: ['sunday', 'ritual', 'weekly'], path: '/sunday-ritual', label: 'Sunday Ritual' },
  { keywords: ['link', 'bookmark', 'url'], path: '/links', label: 'Link Manager' },
  { keywords: ['ocr', 'extract', 'scan', 'text extract'], path: '/ocr', label: 'Text Extract' },
  { keywords: ['voice', 'command'], path: '/voice', label: 'Voice Commands' },
  { keywords: ['history', 'log'], path: '/history', label: 'History' },
  { keywords: ['setting', 'preference'], path: '/settings', label: 'Settings' },
  { keywords: ['admin'], path: '/admin', label: 'Admin Panel' }
];

export async function executeVoiceCommand(rawText, { navigate, store }) {
  const text = (rawText || '').trim();
  const lower = text.toLowerCase();
  if (!text) return { action: 'Empty', response: 'No speech detected' };

  // 1. Theme commands
  if (lower.includes('dark mode') || lower.includes('night mode')) {
    if (!store.darkMode && store.toggleDarkMode) await store.toggleDarkMode();
    return { action: 'Theme', response: 'Switched to dark mode' };
  }
  if (lower.includes('light mode') || lower.includes('day mode')) {
    if (store.darkMode && store.toggleDarkMode) await store.toggleDarkMode();
    return { action: 'Theme', response: 'Switched to light mode' };
  }

  // 2. Add Task
  if (/^(add|create|new|remind me to)\s+(?:a\s+)?task\b/i.test(lower) || /^add\s+to\s+do\b/i.test(lower)) {
    const taskText = text.replace(/^(add|create|new|remind me to)\s+(?:a\s+)?(?:task|to\s*do)\s*/i, '').trim();
    if (taskText) {
      await store.addTask(taskText);
      return { action: 'Task Added', response: `Added task: "${taskText}"` };
    }
    return { action: 'Prompt', response: 'Please say the task title after "add task"' };
  }

  // 3. Add Expense (e.g. "add expense 250 coffee")
  if (/^(add|log|record)\s+(?:an?\s+)?expense\b/i.test(lower)) {
    const rest = text.replace(/^(add|log|record)\s+(?:an?\s+)?expense\s*/i, '').trim();
    const numMatch = rest.match(/(\d+(?:\.\d{1,2})?)/);
    if (numMatch) {
      const amount = parseFloat(numMatch[1]);
      const desc = rest.replace(numMatch[0], '').replace(/\b(rupees|rs|inr|dollars|for|on)\b/gi, '').trim() || 'Voice Expense';
      await store.addExpense({
        amount,
        description: desc,
        category: 'Other',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'upi',
        isRecurring: false,
        tags: ['voice']
      });
      return { action: 'Expense Added', response: `Logged ₹${amount} for "${desc}"` };
    }
    navigate('/expenses');
    return { action: 'Navigation', response: 'Opening Expenses to log amount' };
  }

  // 4. Create Note
  if (/^(add|create|new|take)\s+(?:a\s+)?note\b/i.test(lower)) {
    const noteText = text.replace(/^(add|create|new|take)\s+(?:a\s+)?note\s*/i, '').trim();
    if (noteText) {
      await store.addNote({
        title: noteText.split(' ').slice(0, 6).join(' '),
        content: noteText,
        folder: 'Voice Notes',
        tags: ['voice'],
        updatedAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      });
      return { action: 'Note Added', response: `Saved note: "${noteText}"` };
    }
    return { action: 'Prompt', response: 'Please specify note content after "create note"' };
  }

  // 5. Journal Entry (only when adding content, not navigating "open journal")
  if (/^(add to|write|log)\s+(?:my\s+)?(journal|diary)\b/i.test(lower)) {
    const entryText = text.replace(/^(add to|write|log)\s+(?:my\s+)?(journal|diary)\s*/i, '').trim();
    if (entryText) {
      await store.addJournalEntry({
        date: new Date().toISOString().split('T')[0],
        content: entryText,
        mood: 'good',
        tags: ['voice']
      });
      return { action: 'Journal Added', response: 'Added entry to Daily Journal' };
    }
  }

  // 6. Fast Navigation (works with "go to X", "open X", "show X", or direct single phrase like "expenses", "tasks")
  const navClean = lower.replace(/^(go to|open|show|switch to|navigate to|view)\s+/i, '').trim();
  for (const rule of ROUTE_RULES) {
    if (rule.keywords.some((kw) => navClean.includes(kw))) {
      navigate(rule.path);
      return { action: 'Navigation', response: `Navigated to ${rule.label}` };
    }
  }

  return {
    action: 'Unknown',
    response: `Unrecognized: "${text}". Try "open expenses", "add task call Alex", or "go to notes".`
  };
}
