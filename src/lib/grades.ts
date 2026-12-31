export type Score = { id: string; name: string; got: number; total: number };
export type Cat = { id: string; name: string; weight: string; note?: string; children: Cat[]; scores: Score[] };
export type Grading = { pass: string; cats: Cat[] };
export type Book = Record<string, Grading>;

export const COMMON = ["Quizzes", "Seatwork", "Assignments", "Laboratory", "Exams", "Project", "Recitation", "Attendance"];
export const isAttendance = (c: Cat) => /attendance/i.test(c.name);
export const newCat = (name = ""): Cat => ({ id: `${Date.now()}-${Math.random()}`, name, weight: "", children: [], scores: [] });

/** Weighted average of whatever has scores. Missing is skipped, never counted as zero. */
export function combine(cats: Cat[]): { pct: number | null; covered: number } {
  let sum = 0, used = 0, all = 0, done = 0;
  for (const c of cats) {
    const w = Number(c.weight) || 0, p = percent(c);
    all += w;
    if (p !== null) { sum += p * w; used += w; }
    // a part only counts as covered as far as its own parts have scores
    if (p !== null) done += c.children.length ? (w * combine(c.children).covered) / 100 : w;
  }
  return { pct: used ? sum / used : null, covered: all ? (done / all) * 100 : 0 };
}
export function percent(c: Cat): number | null {
  if (isAttendance(c)) return null; // not tracked yet
  if (c.children.length) return combine(c.children).pct;
  const total = c.scores.reduce((n, s) => n + s.total, 0);
  return total ? (c.scores.reduce((n, s) => n + s.got, 0) / total) * 100 : null;
}
/** 1.0 to 5.0 scale, straight lines either side of the passing mark (3.0) */
export function toGrade(pct: number | null, pass: string) {
  const p = Number(pass);
  if (pct === null || !(p > 0 && p < 100)) return "N/A";
  // the tiny margin stops float error (59.99999999) failing an exact pass
  if (pct >= p - 1e-9) return Math.min(5, 3 + (2 * (pct - p)) / (100 - p)).toFixed(1);
  // never let a failing score round up to the passing 3.0
  return Math.min(2.9, 1 + (2 * pct) / p).toFixed(1);
}
export const find = (cats: Cat[], id: string): Cat | undefined => {
  for (const c of cats) {
    const hit = c.id === id ? c : find(c.children, id);
    if (hit) return hit;
  }
};
