import type { Block } from "../components/WeekGrid";

export type Placed = Block & { depth: number; lines: number; chips: Block[] };

const hits = (a: Block, b: Block) => a.day === b.day && a.from < b.to && a.to > b.from;
const rank = (b: Block) => (b.event ? 2 : b.kind === "study" ? 1 : 0);

/** events sharing a time become one "3 events" block */
export function groupEvents(blocks: Block[]) {
  const out = blocks.filter((b) => !b.event);
  let run: Block[] = [], end = 0;
  const flush = () => {
    if (run.length === 1) out.push(run[0]);
    else if (run.length) out.push({ ...run[0], key: `group-${run[0].key}`, to: end, label: `${run.length} events`, members: run });
    run = [];
  };
  blocks.filter((b) => b.event).sort((a, b) => a.day - b.day || a.from - b.from).forEach((b) => {
    if (run.length && (b.day !== run[0].day || b.from >= end)) flush();
    end = run.length ? Math.max(end, b.to) : b.to;
    run.push(b);
  });
  flush();
  return out;
}

/**
 * Later starts sit on top, stepped in from the left. lines is how much text fits before
 * something covers a block. If its title won't fit, it draws nothing and the block
 * above names it in a bubble, so no stray letters show at the edge.
 */
export function layer(blocks: Block[], flag: (b: Block) => boolean): Placed[] {
  // deadlines are lines drawn over the grid, so they never cover, indent or clash with anything
  const place = (b: Block): Placed => ({ ...b, depth: 0, lines: Infinity, chips: [] });
  const list: Placed[] = blocks.filter((b) => b.kind !== "due")
    .sort((a, b) => a.day - b.day || a.from - b.from || b.to - a.to || rank(a) - rank(b))
    .map(place);
  list.forEach((b, i) => {
    const under = list.slice(0, i).filter((u) => hits(u, b));
    if (under.length) b.depth = Math.min(3, Math.max(...under.map((u) => u.depth)) + 1);
    // an event over a class or routine is normal; anything else stacked needs fixing
    b.clash = flag(b) && under.some((u) => (!u.event && !b.event) || u.kind === "study" || b.kind === "study");
    const above = list.slice(i + 1).filter((a) => hits(a, b));
    if (!above.length) return;
    // 48px an hour, 10px a line, 2px for border and padding
    b.lines = Math.floor(((above[0].from - b.from) * 0.8 - 2) / 10);
    if (b.lines < b.chips.length + 1) {
      const top = above.filter((a) => a.from - b.from < 15).pop() ?? above[0];
      top.chips.push(...b.chips, b);
      b.chips = [];
      b.lines = 0;
    }
  });
  return [...list, ...blocks.filter((b) => b.kind === "due").map(place)];
}
