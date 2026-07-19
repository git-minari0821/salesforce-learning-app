const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function getJstDateKey(date: Date) {
  return new Date(date.getTime() + JST_OFFSET_MS).toISOString().slice(0, 10);
}

export function addDaysToDateKey(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function jstStartOfDay(date = new Date(), daysAgo = 0) {
  const targetKey = addDaysToDateKey(getJstDateKey(date), -daysAgo);
  return new Date(
    new Date(`${targetKey}T00:00:00.000Z`).getTime() - JST_OFFSET_MS,
  );
}

export function calculateCurrentStreak(answeredAt: Date[], now = new Date()) {
  const days = new Set(answeredAt.map(getJstDateKey));
  const today = getJstDateKey(now);
  let cursor = days.has(today) ? today : addDaysToDateKey(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }
  return streak;
}
