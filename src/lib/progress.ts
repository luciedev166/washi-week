import { useSyncExternalStore } from "react";

let lines: string[] = [];
let cancelled = false;
let stop: AbortController | undefined;
const listeners = new Set<() => void>();
const set = (next: string[]) => { lines = next; listeners.forEach((f) => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => void listeners.delete(f); };

export const useProgress = () => useSyncExternalStore(subscribe, () => lines);
export const say = (line: string) => { if (lines.length) set([...lines, line]); };
export const isCancelled = () => cancelled;
/** a fresh stop switch for each request */
export const stopper = () => (stop = new AbortController());
export const cancel = () => { cancelled = true; stop?.abort(); set([]); };

/** shows the pop-up while a job runs */
export async function withProgress<T>(what: string, job: () => Promise<T>) {
  cancelled = false;
  set([`opening ${what}`]);
  try {
    const result = await job();
    if (cancelled) throw new Error("Cancelled");
    return result;
  } finally {
    set([]);
  }
}
