import NaturalLanguageParser from '@/features/tasks/NaturalLanguageParser';
import { getLocalDateStr, addLocalDaysStr } from '@/utils/dateUtils';

const EXPENSE_VERBS = /\b(spent|spend|paid|pay|bought|buy|ordered|order|cost|billed|expense|rs\.?|inr|usd|\$)\b/i;
const EXPENSE_CATEGORY_MAP = [
  { cat: 'Food', re: /(mcdonald|kfc|domino|pizza|burger|swiggy|zomato|starbucks|coffee|cafe|tea|lunch|dinner|breakfast|food|restaurant|grocery|groceries|blinkit|zepto|instamart|biryani|snack)/i },
  { cat: 'Transport', re: /(uber|ola|rapido|metro|cab|taxi|auto|flight|train|fuel|petrol|diesel|parking|toll|bus)/i },
  { cat: 'Shopping', re: /(amazon|flipkart|myntra|ajio|mall|shoes|shirt|clothes|electronics|phone|laptop|order)/i },
  { cat: 'Bills', re: /(rent|electricity|wifi|internet|broadband|recharge|bill|emi|insurance|water|gas|subscription|netflix|spotify|icloud)/i },
  { cat: 'Health', re: /(pharmacy|medicine|doctor|clinic|hospital|gym|protein|vitamin|checkup|dentist)/i },
  { cat: 'Entertainment', re: /(movie|cinema|pvr|inox|bookmyshow|concert|game|steam|playstation|ticket)/i }
];

const MEAL_RE = /\b(breakfast|lunch|dinner|snack|ate|had|eaten|calories|kcal|cal|protein|shake|smoothie|oatmeal|oats)\b/i;
const CALL_REMIND_RE = /\b(call|phone|ring|dial|remind|reminder|follow[\s-]?up|callback|appointment|meeting|meet)\b/i;
const HABIT_RE = /\b(habit|streak|meditated|meditate|workout|exercised|exercise|journaled|read \d+ pages|drank \d+l|completed habit)\b/i;
const MOVIE_RE = /\b(watch|watched|movie|film|series|show|episode)\b/i;
const URL_RE = /(https?:\/\/[^\s]+|www\.[^\s]+)/i;
const NOTE_PREFIX_RE = /^(note|idea|memo|jot|draft|summary)\s*[:-]\s*/i;

function splitCompoundSegments(raw) {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return [];
  // Keep URLs intact while splitting on explicit conjunction boundaries between separate clauses
  const parts = cleaned
    .split(/\s*(?:;|&&|\n|\band then\b|\balso\b)\s*|\s+\band\b\s+(?=(?:i\s+)?(?:spent|paid|bought|need|have|call|remind|had|ate|watched|save|note|do)\b)/i)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [cleaned];
}

function classifyExpenseCategory(text) {
  for (const rule of EXPENSE_CATEGORY_MAP) {
    if (rule.re.test(text)) return rule.cat;
  }
  return 'Other';
}

function extractRelativeDate(text) {
  if (/\byesterday\b/i.test(text)) return addLocalDaysStr(-1);
  if (/\btomorrow\b/i.test(text)) return addLocalDaysStr(1);
  return getLocalDateStr();
}

function extractMerchant(text) {
  const prepMatch = text.match(/\b(?:at|on|for|from|to)\s+([a-z0-9'&.\-\s]{2,40})/i);
  if (prepMatch) {
    return prepMatch[1]
      .replace(/\b(today|yesterday|tomorrow|using|via|by|upi|card|cash|rs|inr)\b.*$/i, '')
      .trim()
      .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  }
  return text
    .replace(EXPENSE_VERBS, '')
    .replace(/\b\d+(?:\.\d{1,2})?\b/g, '')
    .replace(/\b(on|at|for|in|by|today|yesterday|tomorrow)\b/gi, '')
    .trim()
    .slice(0, 40) || 'Quick Expense';
}

function parseExpenseSegment(segment) {
  const amountMatch =
    segment.match(/(?:₹|\$|rs\.?|inr)\s*(\d+(?:[.,]\d{1,2})?)/i) ||
    segment.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:₹|\$|rs\.?|rupees|bucks|inr)/i) ||
    (EXPENSE_VERBS.test(segment) ? segment.match(/\b(\d{2,6}(?:\.\d{1,2})?)\b/) : null);

  if (!amountMatch) return null;
  if (!EXPENSE_VERBS.test(segment) && !/(?:₹|\$|rs\.?|rupees|inr)/i.test(segment)) return null;

  const amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const description = extractMerchant(segment);
  const category = classifyExpenseCategory(segment);
  const date = extractRelativeDate(segment);
  const paymentMethod = /\b(card|credit|debit)\b/i.test(segment)
    ? 'Card'
    : /\bcash\b/i.test(segment)
    ? 'Cash'
    : 'UPI';

  return {
    type: 'expense',
    label: `Expense · ₹${amount} · ${category}`,
    summary: `${description} (₹${amount})`,
    targetPath: '/expenses',
    payload: {
      amount,
      description,
      category,
      date,
      paymentMethod,
      notes: segment
    }
  };
}

function parseMealSegment(segment) {
  if (!MEAL_RE.test(segment) || EXPENSE_VERBS.test(segment)) return null;
  const calMatch = segment.match(/(\d{2,4})\s*(?:kcal|cal|calories)/i);
  const calories = calMatch ? parseInt(calMatch[1], 10) : 350;

  let mealType = 'snack';
  if (/breakfast|morning/i.test(segment)) mealType = 'breakfast';
  else if (/lunch|afternoon/i.test(segment)) mealType = 'lunch';
  else if (/dinner|supper|night/i.test(segment)) mealType = 'dinner';

  const cleanName = segment
    .replace(/\b(i\s+)?(had|ate|for|breakfast|lunch|dinner|snack)\b/gi, '')
    .replace(/(\d{2,4})\s*(?:kcal|cal|calories)/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(and|with|,)\s*/i, '');

  const name = cleanName ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1) : `${mealType} meal`;

  return {
    type: 'meal',
    label: `Meal · ${mealType} · ${calories} kcal`,
    summary: name,
    targetPath: '/meals',
    payload: {
      name,
      type: mealType,
      date: extractRelativeDate(segment),
      calories,
      protein: Math.round((calories * 0.2) / 4),
      carbs: Math.round((calories * 0.5) / 4),
      fat: Math.round((calories * 0.3) / 9)
    }
  };
}

function parseSingleSegment(segment, existingHabits = []) {
  const trimmed = segment.trim();
  if (!trimmed) return [];

  // 1. URLs -> Link Manager
  const urlMatch = trimmed.match(URL_RE);
  if (urlMatch) {
    const rawUrl = urlMatch[0].startsWith('http') ? urlMatch[0] : `https://${urlMatch[0]}`;
    const rest = trimmed.replace(urlMatch[0], '').replace(/\b(save|bookmark|link|for|to)\b/gi, '').trim();
    let domain = rawUrl;
    try {
      domain = new URL(rawUrl).hostname.replace(/^www\./, '');
    } catch { /* ignore */ }
    return [{
      type: 'link',
      label: `Link · ${domain}`,
      summary: rest || domain,
      targetPath: '/links',
      payload: {
        url: rawUrl,
        title: rest || domain,
        category: 'Saved',
        notes: trimmed
      }
    }];
  }

  // 2. Explicit Note prefix
  if (NOTE_PREFIX_RE.test(trimmed)) {
    const body = trimmed.replace(NOTE_PREFIX_RE, '').trim();
    const title = body.split(/[.!?\n]/)[0].slice(0, 48) || 'Quick Note';
    return [{
      type: 'note',
      label: 'Note Vault',
      summary: title,
      targetPath: '/notes',
      payload: {
        title,
        content: body,
        folder: 'Voice Notes',
        tags: ['quick-capture'],
        updatedAt: new Date().toISOString()
      }
    }];
  }

  // 3. Expense
  const expenseIntent = parseExpenseSegment(trimmed);
  if (expenseIntent) return [expenseIntent];

  // 4. Meal
  const mealIntent = parseMealSegment(trimmed);
  if (mealIntent) return [mealIntent];

  // 5. Habit match or create
  if (HABIT_RE.test(trimmed)) {
    const lower = trimmed.toLowerCase();
    const matchedHabit = existingHabits.find((h) => lower.includes((h.name || '').toLowerCase()));
    if (matchedHabit) {
      return [{
        type: 'habit_toggle',
        label: `Habit Done · ${matchedHabit.name}`,
        summary: `Mark "${matchedHabit.name}" completed today`,
        targetPath: '/habits',
        payload: { habitId: matchedHabit.id, date: getLocalDateStr(), name: matchedHabit.name }
      }];
    }
    const cleanHabitName = trimmed
      .replace(/\b(new habit|habit|every day|daily|streak|start|create)\b/gi, '')
      .trim() || 'Daily Habit';
    return [{
      type: 'habit_create',
      label: 'New Habit',
      summary: cleanHabitName,
      targetPath: '/habits',
      payload: {
        name: cleanHabitName.charAt(0).toUpperCase() + cleanHabitName.slice(1),
        frequency: 'daily',
        category: 'productivity'
      }
    }];
  }

  // 6. Movies watchlist / log
  if (MOVIE_RE.test(trimmed) && !/\bcall\b/i.test(trimmed)) {
    const cleanTitle = trimmed
      .replace(/\b(watched|watch|add movie|movie|film|series|to watchlist|rating|\d+\/10)\b/gi, '')
      .trim() || trimmed;
    const ratingMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*\/\s*10/);
    return [{
      type: 'movie',
      label: 'Movie / Watchlist',
      summary: cleanTitle,
      targetPath: '/movies',
      payload: {
        title: cleanTitle,
        watched: /\bwatched\b/i.test(trimmed),
        rating: ratingMatch ? parseFloat(ratingMatch[1]) : undefined,
        notes: trimmed
      }
    }];
  }

  // 7. Default Intelligent Action: Task (+ Auto-Paired Reminder when time-bound or call/remind)
  const parsed = NaturalLanguageParser.parse(trimmed);
  const cleanTaskText = (parsed.text || trimmed)
    .replace(/^(i\s+need\s+to\s+do|i\s+need\s+to|i\s+have\s+to|need\s+to|have\s+to|remind\s+me\s+to|remember\s+to|please)\s+/i, '')
    .trim();
  const finalTaskText = cleanTaskText
    ? cleanTaskText.charAt(0).toUpperCase() + cleanTaskText.slice(1)
    : trimmed;

  const actions = [{
    type: 'task',
    label: `Task · ${parsed.date === getLocalDateStr() ? 'Today' : parsed.date}${parsed.time ? ` · ${parsed.time}` : ''}`,
    summary: finalTaskText,
    targetPath: '/tasks',
    payload: {
      text: finalTaskText,
      date: parsed.date || getLocalDateStr(),
      time: parsed.time || '',
      priority: parsed.priority || 'medium',
      category: parsed.category || '',
      tags: parsed.tags || [],
      duration: parsed.duration || null,
      location: parsed.location || ''
    }
  }];

  // Whenever user includes an explicit time (e.g. "by 4pm today") OR mentions call/remind, also create a paired Reminder
  const phoneMatch = trimmed.match(/(\+?\d[\d\s-]{7,13}\d)/);
  if (parsed.time || CALL_REMIND_RE.test(trimmed)) {
    const reminderName = finalTaskText.slice(0, 64);
    actions.push({
      type: 'reminder',
      label: `Reminder · ${parsed.date === getLocalDateStr() ? 'Today' : parsed.date}${parsed.time ? ` @ ${parsed.time}` : ''}`,
      summary: reminderName,
      targetPath: '/reminders',
      payload: {
        name: reminderName,
        phone: phoneMatch ? phoneMatch[1].trim() : '',
        date: parsed.date || getLocalDateStr(),
        time: parsed.time || '09:00',
        priority: parsed.priority || 'medium',
        notes: trimmed
      }
    });
  }

  return actions;
}

export function planSmartIntents(rawInput, existingHabits = []) {
  const segments = splitCompoundSegments(rawInput);
  return segments.flatMap((seg) => parseSingleSegment(seg, existingHabits));
}

export async function executeSmartIntents(actions, store) {
  const created = [];
  for (const action of actions) {
    if (action.type === 'task' && store.addTask) {
      const res = await store.addTask(action.payload);
      created.push({ ...action, recordId: res?.id });
    } else if (action.type === 'reminder' && store.addCallReminder) {
      const res = await store.addCallReminder(action.payload);
      created.push({ ...action, recordId: res?.id });
    } else if (action.type === 'expense' && store.addExpense) {
      const res = await store.addExpense(action.payload);
      created.push({ ...action, recordId: res?.id });
    } else if (action.type === 'meal' && store.addMeal) {
      const res = await store.addMeal(action.payload);
      created.push({ ...action, recordId: res?.id });
    } else if (action.type === 'habit_toggle' && store.toggleHabitDay) {
      await store.toggleHabitDay(action.payload.habitId, action.payload.date);
      created.push({ ...action, recordId: action.payload.habitId });
    } else if (action.type === 'habit_create' && store.addHabit) {
      const res = await store.addHabit(action.payload);
      created.push({ ...action, recordId: res?.id });
    } else if (action.type === 'link' && store.addLink) {
      const res = await store.addLink(action.payload);
      created.push({ ...action, recordId: res?.id });
    } else if (action.type === 'movie' && store.addMovie) {
      const res = await store.addMovie(action.payload);
      created.push({ ...action, recordId: res?.id });
    } else if (action.type === 'note' && store.addNote) {
      const res = await store.addNote(action.payload);
      created.push({ ...action, recordId: res?.id });
    }
  }
  return created;
}
