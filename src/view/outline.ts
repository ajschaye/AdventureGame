import type { Spot } from './layout.ts';

/**
 * The rounded outline of a set of cells, as an SVG path with 100 units to a cell. Roads, lawns and shallows are drawn
 * from this, which is why no cell edges show. A positive `inset` shrinks the shape and a negative one grows it.
 */
export function outline(cells: readonly Spot[], inset: number, radius: number): string {
  const has = new Set(cells.map(({ x, y }) => `${x},${y}`));
  type Edge = { x: number; y: number; dx: number; dy: number };
  const from = new Map<string, Edge[]>();
  const add = (x: number, y: number, dx: number, dy: number) => {
    const key = `${x},${y}`;
    from.set(key, [...(from.get(key) ?? []), { x, y, dx, dy }]);
  };
  // Edges run clockwise, so the inside is always on the right.
  for (const { x, y } of cells) {
    if (!has.has(`${x},${y - 1}`)) add(x, y, 1, 0);
    if (!has.has(`${x + 1},${y}`)) add(x + 1, y, 0, 1);
    if (!has.has(`${x},${y + 1}`)) add(x + 1, y + 1, -1, 0);
    if (!has.has(`${x - 1},${y}`)) add(x, y + 1, 0, -1);
  }
  let path = '';
  for (const starts of from.values()) {
    while (starts.length > 0) {
      const loop: Edge[] = [];
      let edge = starts.pop();
      while (edge) {
        loop.push(edge);
        const { x, y, dx, dy }: Edge = edge;
        const next: Edge[] = from.get(`${x + dx},${y + dy}`) ?? [];
        // Where two cells touch only at a corner, a right turn keeps them apart.
        const at = next.findIndex((e) => e.dx === -dy && e.dy === dx);
        edge = next.splice(at < 0 ? 0 : at, 1)[0];
      }
      path += rounded(loop, inset, radius);
    }
  }
  return path;
}

function rounded(loop: readonly { x: number; y: number; dx: number; dy: number }[], inset: number, radius: number): string {
  const corners = loop.flatMap((b, i) => {
    const a = loop.at(i - 1)!;
    if (a.dx === b.dx && a.dy === b.dy) return [];
    return [{ x: b.x * 100 + inset * (-a.dy - b.dy), y: b.y * 100 + inset * (a.dx + b.dx), a, b }];
  });
  return (
    corners
      .map(({ x, y, a, b }, i) => {
        const before = corners.at(i - 1)!;
        const after = corners[(i + 1) % corners.length]!;
        const near = (c: { x: number; y: number }) => (Math.abs(c.x - x) + Math.abs(c.y - y)) / 2;
        const r = Math.min(radius, near(before), near(after));
        return `${i ? 'L' : 'M'}${x - a.dx * r} ${y - a.dy * r}Q${x} ${y} ${x + b.dx * r} ${y + b.dy * r}`;
      })
      .join('') + 'Z'
  );
}
