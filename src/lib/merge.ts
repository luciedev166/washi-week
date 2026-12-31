/**
 * Three-way merge of lists by id. `base` is what this phone and Drive agreed on last sync,
 * which is how a deletion is told apart from something new on the other side.
 * If both sides changed the same item, this phone wins.
 */
export function merge<T extends { id: string }>(base: T[], local: T[], remote: T[]): T[] {
  const byId = (list: T[]) => new Map(list.map((x) => [x.id, x]));
  const b = byId(base), l = byId(local), r = byId(remote);
  const same = (x?: T, y?: T) => JSON.stringify(x) === JSON.stringify(y);
  return [...new Set([...l.keys(), ...r.keys()])].flatMap((id) => {
    const mine = l.get(id), theirs = r.get(id), old = b.get(id);
    if (mine && theirs) return [same(mine, old) ? theirs : mine];
    const only = (mine ?? theirs)!;
    // gone from one side and untouched on the other: it was deleted
    return same(only, old) ? [] : [only];
  });
}
