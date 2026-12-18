export type Day = { date: string; count: number };

const DAY = 86400000;
const key = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Sample year of learning activity: exactly `active` days with lessons completed,
 * a current streak of `streak` days ending on `end`, and the rest picked at random.
 */
export function sampleYear(end: string, active = 168, streak = 12, seed = 11): Day[] {
  const endMs = Date.parse(end + "T00:00:00Z");
  const r = rng(seed);
  const total = 365;
  const counts = new Array<number>(total).fill(0);
  const pick = () => 1 + Math.floor(-Math.log(1 - r()) * 2.2) + (r() < 0.03 ? 8 : 0);

  for (let i = total - streak; i < total; i++) counts[i] = pick();
  // The day before the streak stays empty so the streak is exactly `streak` days.
  const pool: number[] = [];
  for (let i = 0; i < total - streak - 1; i++) pool.push(i);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  for (const i of pool.slice(0, active - streak)) counts[i] = pick();

  return counts.map((count, i) => ({ date: key(endMs - (total - 1 - i) * DAY), count }));
}
