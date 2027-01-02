import Storage from "expo-sqlite/kv-store";
import { holidaysOn } from "./holidays";

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export type ClassEntry = { id: string; subject: string; code: string; day: number; start: string; end: string; room: string; note: string };

/** "13:30" -> 810, or NaN if it isn't a valid time */
export const toMinutes = (t: string) => {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(t.trim());
  return m ? +m[1] * 60 + +m[2] : NaN;
};
/** "13:30" -> "1:30 PM"; anything that isn't a time is left as it is */
export const clock = (t: string) => {
  const m = toMinutes(t);
  if (isNaN(m)) return t;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
export const isValid = (e: ClassEntry) => !!(e.subject.trim() || e.code.trim()) && e.day >= 0 && e.day <= 6 && toMinutes(e.end) > toMinutes(e.start);
/** Monday first, earliest first; unclear days or times go to the top so they get checked */
export const sortClasses = (list: ClassEntry[]) =>
  [...list].sort((a, b) => a.day - b.day || (toMinutes(a.start) || 0) - (toMinutes(b.start) || 0));
/** set by the app, so reminders update after every change */
export const changed = { run: () => {} };
export const load = async (): Promise<ClassEntry[]> => JSON.parse((await Storage.getItem("classes")) ?? "[]");
export const save = (e: ClassEntry[]) => Storage.setItem("classes", JSON.stringify(e)).then(() => changed.run());

export type Routine = { id: string; title: string; days: number[]; start: string; end: string };
export type Session = { id: string; date: string; start: string; end: string; done?: boolean };
/** One record per task: its deadline (due is "" if none) and study blocks live on it */
export type Task = { id: string; title: string; code: string; due: string; dueTime?: string; done: boolean; sessions: Session[] };

/** something that happens on one date. start and end are "" when it lasts all day */
/** builtIn is set on holidays, which can't be edited or removed */
export type EventItem = { id: string; title: string; date: string; start: string; end: string; builtIn?: string };
/** a date's events: the ones with a time first, earliest first, then all day, then holidays */
export const eventsOn = (date: string, events: EventItem[]): EventItem[] => [
  ...events.filter((e) => e.date === date).sort((a, b) => (toMinutes(a.start) || (a.start ? 0 : 1440)) - (toMinutes(b.start) || (b.start ? 0 : 1440))),
  ...holidaysOn(date).map(([title, builtIn]) => ({ id: `holiday-${date}-${title}`, title, date, start: "", end: "", builtIn })),
];

export const loadList = async <T,>(k: string): Promise<T[]> => JSON.parse((await Storage.getItem(k)) ?? "[]");
export const saveList = <T,>(k: string, v: T[]) => Storage.setItem(k, JSON.stringify(v)).then(() => changed.run());

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(new Date(`${s}T12:00`)) === s;
/** The seven dates, Monday first, of the week `offset` weeks from now */
export const weekDates = (offset: number) => {
  const now = new Date();
  const monday = now.getDate() - ((now.getDay() + 6) % 7) + offset * 7;
  return Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), monday + i, 12));
};

/** Class and routine time per weekday, with overnight routines split at midnight */
export const busyTimes = (classes: ClassEntry[], routines: Routine[]) => {
  const out: { key: string; day: number; from: number; to: number; label: string; isClass: boolean }[] = [];
  const add = (key: string, day: number, start: string, end: string, label: string, isClass: boolean) => {
    const from = toMinutes(start), to = toMinutes(end);
    if (to > from) out.push({ key, day, from, to, label, isClass });
    else {
      out.push({ key, day, from, to: 1440, label, isClass });
      if (to > 0) out.push({ key: `${key}-next`, day: (day + 1) % 7, from: 0, to, label, isClass });
    }
  };
  routines.forEach((r) => r.days.forEach((d) => add(`${r.id}-${d}`, d, r.start, r.end, r.title, false)));
  classes.forEach((e) => add(e.id, e.day, e.start, e.end, e.code || e.subject, true));
  return out;
};

/** "2 days late" once an unfinished deadline's date and time have passed, otherwise undefined */
export const lateBy = (t: Task, now = new Date()) => {
  if (t.done || !t.due) return undefined;
  const at = toMinutes(t.dueTime ?? "23:59"), m = isNaN(at) ? 1439 : at;
  // still on time during the due minute itself
  if (now.getTime() < new Date(`${t.due}T00:00`).setHours(0, m + 1)) return undefined;
  const days = Math.round((new Date(`${iso(now)}T12:00`).getTime() - new Date(`${t.due}T12:00`).getTime()) / 86400000);
  return days === 0 ? "Late today" : days === 1 ? "1 day late" : `${days} days late`;
};

/** a day is "overloaded" with less than this many hours free; 0 is off. Stays on this phone */
export const LIMITS = [1, 2, 3, 4, 0];
export const getLimit = () => Number(Storage.getItemSync("overload-hours") ?? 2);
export const setLimit = (hours: number) => Storage.setItemSync("overload-hours", String(hours));

export const dayName = (date: string) => new Date(`${date}T12:00`).toDateString().slice(0, 10);
export const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** "3:00–4:00 PM", or both AM and PM when they differ */
export const span = (from: number, to: number) => {
  const a = clock(hhmm(from)), b = clock(hhmm(to));
  return `${(from < 720) === (to < 720) ? a.slice(0, -3) : a}–${b}`;
};
export const nowMinutes = () => new Date().getHours() * 60 + new Date().getMinutes();

/** everything occupying a date, earliest first. All-day events take no time. A ticked block only counts if its time has started (finishing early frees it); unticked ones on a finished task won't happen */
export const takenOn = (date: string, classes: ClassEntry[], routines: Routine[], tasks: Task[], events: EventItem[], skip?: string) => {
  const day = (new Date(`${date}T12:00`).getDay() + 6) % 7;
  return [
    ...busyTimes(classes, routines).filter((b) => b.day === day),
    ...tasks.flatMap((t) => t.sessions.filter((x) => x.date === date && x.id !== skip && (x.done ? date < iso(new Date()) || (date === iso(new Date()) && toMinutes(x.start) < nowMinutes()) : !t.done)).map((x) => ({ from: toMinutes(x.start), to: toMinutes(x.end), label: t.title }))),
    ...events.filter((e) => e.date === date && e.start).map((e) => ({ from: toMinutes(e.start), to: toMinutes(e.end), label: e.title })),
  ].sort((a, b) => a.from - b.from);
};

/** true if a block at this date and end time would finish after the deadline */
export const afterDue = (t: Task, date: string, end: string) =>
  !!t.due && (date > t.due || (date === t.due && toMinutes(end) > toMinutes(t.dueTime ?? "23:59")));

/** why a block can't go at this time, if it can't. Leave out task to allow late blocks */
export const blocker = (date: string, start: string, end: string, taken: { from: number; to: number }[], task?: Task) => {
  if (taken.some((b) => toMinutes(start) < b.to && toMinutes(end) > b.from)) return "is taken";
  const today = iso(new Date());
  if (date < today || (date === today && toMinutes(start) < nowMinutes())) return "has passed";
  if (task && afterDue(task, date, end)) return "is after the deadline";
};

/** minutes of a date with nothing in them; overlapping things are only counted once */
export const freeMinutes = (date: string, classes: ClassEntry[], routines: Routine[], tasks: Task[], events: EventItem[]) => {
  const taken = takenOn(date, classes, routines, tasks, events);
  let free = 1440, until = 0;
  for (const b of taken) {
    if (b.to > until) {
      free -= b.to - Math.max(b.from, until);
      until = b.to;
    }
  }
  return free;
};
export const isOverloaded = (free: number) => free < getLimit() * 60;

/** Name of the class, routine or event an upcoming, unfinished study block runs into, if any */
export const clashFor = (x: Session, classes: ClassEntry[], routines: Routine[], events: EventItem[]) => {
  if (x.done || x.date < iso(new Date())) return undefined;
  const day = (new Date(`${x.date}T12:00`).getDay() + 6) % 7;
  const hits = (from: number, to: number) => toMinutes(x.start) < to && toMinutes(x.end) > from;
  return busyTimes(classes, routines).find((b) => b.day === day && hits(b.from, b.to))?.label
    ?? events.find((e) => e.date === x.date && e.start && hits(toMinutes(e.start), toMinutes(e.end)))?.title;
};

/** other classes and routines a class runs into. Classes without a proper time are ignored */
export const classClashes = (e: ClassEntry, classes: ClassEntry[], routines: Routine[]) => {
  const from = toMinutes(e.start), to = toMinutes(e.end);
  if (!(to > from)) return [];
  const others = classes.filter((x) => x.id !== e.id && toMinutes(x.end) > toMinutes(x.start));
  return busyTimes(others, routines).filter((b) => b.day === e.day && from < b.to && to > b.from);
};

/** "2 hr 30 min free" */
export const freeText = (m: number) => `${[Math.floor(m / 60) && `${Math.floor(m / 60)} hr`, m % 60 && `${m % 60} min`].filter(Boolean).join(" ") || "No time"} free`;
