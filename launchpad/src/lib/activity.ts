export type Day = { date: string; count: number };

const DAY = 86400000;

/** Today in East Africa Time as YYYY-MM-DD. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Addis_Ababa" }).format(new Date());

/** The last `total` days ending on `end`, filled with the counts the API returned. Days without activity are 0. */
export function yearOf(end: string, counts: Day[], total = 365): Day[] {
  const byDate = new Map(counts.map((d) => [d.date, d.count]));
  const endMs = Date.parse(end + "T00:00:00Z");
  return Array.from({ length: total }, (_, i) => {
    const date = new Date(endMs - (total - 1 - i) * DAY).toISOString().slice(0, 10);
    return { date, count: byDate.get(date) ?? 0 };
  });
}
