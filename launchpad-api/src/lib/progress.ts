/** Days are counted in East Africa Time (UTC+3) so a late-night lesson counts for the learner's own day. */
const OFFSET_MS = 3 * 60 * 60 * 1000;

export const dayKey = (d: Date) => new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10);

export const addDays = (key: string, n: number) => {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const weekdayOf = (key: string) => WEEKDAYS[new Date(`${key}T00:00:00Z`).getUTCDay()];

/** Consecutive active days ending today. A streak stays alive until the end of the next day. */
export function streakOf(activeDays: Set<string>, today: string) {
  let cursor = activeDays.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (activeDays.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export const percent = (done: number, total: number) => (total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0);

/** The longest run of consecutive active days. */
export function bestStreakOf(activeDays: Set<string>) {
  let best = 0;
  for (const d of activeDays) {
    if (activeDays.has(addDays(d, -1))) continue;
    let n = 0;
    let cursor = d;
    while (activeDays.has(cursor)) {
      n++;
      cursor = addDays(cursor, 1);
    }
    if (n > best) best = n;
  }
  return best;
}
