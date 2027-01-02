import { ClassEntry, clock, EventItem, hhmm, isOverloaded, iso, Routine, Task, takenOn, toMinutes } from "./schedule";

export type Slot = { date: string; from: number; to: number; tight: boolean };
export type Plan = { classes: ClassEntry[]; routines: Routine[]; tasks: Task[]; events: EventItem[]; today: string; now: number; due?: string; dueTime?: string; late?: boolean };

/** "3:00–4:00 PM", or both AM and PM when they differ */
export const span = (from: number, to: number) => {
  const a = clock(hhmm(from)), b = clock(hhmm(to));
  return `${(from < 720) === (to < 720) ? a.slice(0, -3) : a}–${b}`;
};

const later = (date: string, days: number) => {
  const d = new Date(`${date}T12:00`);
  d.setDate(d.getDate() + days);
  return iso(d);
};

/** the days worth looking at: up to the deadline, or a week when there's none (or it's being planned late) */
const daysOf = (p: Plan) => {
  const first = p.late && p.due! > p.today ? p.due! : p.today;
  const last = p.due && !p.late ? p.due : later(first, 7);
  const out: string[] = [];
  for (let d = first; d <= last && out.length < 28; d = later(d, 1)) out.push(d);
  return out;
};

/** free stretches of a day, and how many minutes of it are free in total */
const look = (p: Plan, date: string, picked: Slot[]) => {
  const taken = [...takenOn(date, p.classes, p.routines, p.tasks, p.events), ...picked.filter((s) => s.date === date)].sort((a, b) => a.from - b.from);
  // without a sleep routine, don't offer the middle of the night
  const sleeps = p.routines.some((r) => /sleep/i.test(r.title));
  let open = sleeps ? 0 : 420, close = sleeps ? 1435 : 1320;
  if (date === p.today) open = Math.max(open, Math.ceil(p.now / 5) * 5);
  if (date === p.due) {
    const at = toMinutes(p.dueTime ?? "23:59");
    if (p.late) open = Math.max(open, at);
    else close = Math.min(close, at);
  }
  const gaps: { from: number; to: number }[] = [];
  let cursor = 0, free = 1440;
  for (const b of [...taken, { from: 1440, to: 1440 }]) {
    const from = Math.max(cursor, open), to = Math.min(b.from, close);
    if (to - from >= 30) gaps.push({ from, to });
    free -= Math.max(0, b.to - Math.max(b.from, cursor));
    cursor = Math.max(cursor, b.to);
  }
  return { gaps, free };
};

/** every place a block of this length fits, best first */
const fits = (p: Plan, length: number, picked: Slot[] = []) =>
  daysOf(p).flatMap((date) => {
    const { gaps, free } = look(p, date, picked);
    return gaps.filter((g) => g.to - g.from >= length).map((g) => {
      // start at 6 AM rather than before it when the gap is long enough
      const from = g.from < 360 && g.to >= 360 + length ? 360 : g.from;
      return { date, from, to: from + length, free, tight: isOverloaded(free - length) };
    });
  }).sort((a, b) => Number(a.tight) - Number(b.tight) || Number(a.from < 360) - Number(b.from < 360)
    || Number(picked.some((s) => s.date === a.date)) - Number(picked.some((s) => s.date === b.date))
    || b.free - a.free || a.date.localeCompare(b.date) || a.from - b.from);

const inOrder = (a: Slot, b: Slot) => a.date.localeCompare(b.date) || a.from - b.from;

/** up to 3 one-sitting choices, on different days where possible */
export const oneSitting = (p: Plan, length: number): Slot[] => {
  const all = fits(p, length);
  const best = all.filter((s, i) => all.findIndex((x) => x.date === s.date) === i);
  return [...best, ...all.filter((s) => !best.includes(s))].slice(0, 3);
};

/** blocks of up to 2 hours adding up to the total, or as much of it as fits */
export const splitUp = (p: Plan, total: number): Slot[] => {
  const picked: Slot[] = [];
  let left = total, piece = Math.ceil(total / Math.max(2, Math.ceil(total / 120)) / 5) * 5;
  while (left > 0 && picked.length < 12) {
    const size = Math.min(piece, left);
    const best = fits(p, size, picked)[0];
    if (best) {
      picked.push(best);
      left -= size;
    } else if (size > 30) piece = Math.max(30, size - 30);
    else break;
  }
  return picked.sort(inOrder);
};

export const longest = (p: Plan) => {
  const most = Math.max(0, ...daysOf(p).flatMap((d) => look(p, d, []).gaps.map((g) => g.to - g.from)));
  return most ? oneSitting(p, most)[0] : undefined;
};
