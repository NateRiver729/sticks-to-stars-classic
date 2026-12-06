// A* on the tile grid. `blocks` says which tiles can't be walked (water on Earth).

export function findPath(tiles: Uint8Array, MAP_W: number, MAP_H: number, blocks: (t: number) => boolean, sx: number, sy: number, tx: number, ty: number, roadCost?: (i: number) => number): [number, number][] | null {
  const clampX = (x: number) => Math.max(0, Math.min(MAP_W - 1, x));
  const clampY = (y: number) => Math.max(0, Math.min(MAP_H - 1, y));
  sx = clampX(Math.round(sx)); sy = clampY(Math.round(sy));
  tx = clampX(Math.round(tx)); ty = clampY(Math.round(ty));
  const start = sy * MAP_W + sx, goal = ty * MAP_W + tx;
  if (start === goal) return [[tx, ty]];
  const g = new Float32Array(MAP_W * MAP_H).fill(Infinity);
  const from = new Int32Array(MAP_W * MAP_H).fill(-1);
  const closed = new Uint8Array(MAP_W * MAP_H);
  const heap: [number, number][] = [];
  const push = (f: number, i: number) => {
    heap.push([f, i]);
    let c = heap.length - 1;
    while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let c = 0;
      for (;;) {
        const l = 2 * c + 1, r = l + 1;
        let m = c;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === c) break;
        [heap[m], heap[c]] = [heap[c], heap[m]]; c = m;
      }
    }
    return top[1];
  };
  const h = (i: number) => { const dx = Math.abs((i % MAP_W) - tx), dy = Math.abs(((i / MAP_W) | 0) - ty); return Math.max(dx, dy) + 0.41 * Math.min(dx, dy); };
  g[start] = 0;
  push(h(start), start);
  let found = false;
  while (heap.length) {
    const cur = pop();
    if (cur === goal) { found = true; break; }
    if (closed[cur]) continue;
    closed[cur] = 1;
    const cx = cur % MAP_W, cy = (cur / MAP_W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      const ni = ny * MAP_W + nx;
      if (closed[ni] || (blocks(tiles[ni]) && ni !== goal)) continue;
      // no cutting corners across water
      if (dx && dy && (blocks(tiles[cy * MAP_W + nx]) || blocks(tiles[ny * MAP_W + cx]))) continue;
      // forests and hills are slower going; roads are quicker (and cheaper to plan along)
      const cost = g[cur] + (dx && dy ? 1.414 : 1) * (tiles[ni] === 3 ? 1.3 : tiles[ni] === 4 ? 1.5 : 1) * (roadCost ? roadCost(ni) : 1);
      if (cost < g[ni]) { g[ni] = cost; from[ni] = cur; push(cost + h(ni), ni); }
    }
  }
  if (!found) return null;
  const path: [number, number][] = [];
  for (let i = goal; i !== start; i = from[i]) path.push([i % MAP_W, (i / MAP_W) | 0]);
  return path.reverse();
}
