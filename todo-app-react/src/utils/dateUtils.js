// Local calendar date helpers (never shift day at midnight in non-UTC timezones)

export function getLocalDateStr(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addLocalDaysStr(days = 0, base = new Date()) {
  const d = base instanceof Date ? new Date(base.getTime()) : new Date(base);
  d.setDate(d.getDate() + days);
  return getLocalDateStr(d);
}
