// v0.210: a web layout, like the great passive skill trees: the start in the middle, the main line winding out
// from it in a spiral so it heads in every direction, each node's leaves on rings around it (a wheel, with
// spokes) and each branch carrying on outward. A relaxation pass then pushes apart anything too close.
export type Pt = { x: number; y: number };

/**
 * @param line the main line, in order; line[0] goes in the middle
 * @param kids what hangs from each node (a tree: each node appears under one parent at most)
 * @param S spacing between nodes, px
 * @param beforeRelax place anything extra before the relaxation pass
 * @param skipOnSpiral main-line entries that take no slot of their own on the spiral (placed by beforeRelax)
 * @returns positions in px, the middle at 0,0
 */
export function webLayout(line: string[], kids: Record<string, string[]>, S: number, beforeRelax?: (P: Record<string, Pt>) => void, skipOnSpiral?: (id: string) => boolean, rScale = 1): Record<string, Pt> {
  const P: Record<string, Pt> = {};
  const core = line.filter((id) => !skipOnSpiral?.(id)), n = core.length;
  // the spiral: up to one and a half turns, the gap between turns wide enough for the wheels
  const turns = Math.min(1.6, 0.35 + n / 12), dTh = (turns * 2 * Math.PI) / Math.max(1, n - 1);
  const sizeMemo: Record<string, number> = {};
  const size = (id: string, d = 0): number => sizeMemo[id] ?? (sizeMemo[id] = d > 50 ? 1 : 1 + (kids[id] ?? []).reduce((a, k) => a + size(k, d + 1), 0));
  const total = line.reduce((a, id) => a + size(id), 0);
  const r0 = S * 1.6, rEnd = Math.max(S * 3.2, Math.sqrt(total) * S * 0.95 * rScale);
  core.forEach((id, i) => {
    if (i === 0) { P[id] = { x: 0, y: 0 }; return; }
    const th = -Math.PI / 2 + (i - 1) * dTh, r = r0 + ((rEnd - r0) * (i - 1)) / Math.max(1, n - 2);
    P[id] = { x: Math.cos(th) * r, y: Math.sin(th) * r };
  });
  const lineSet = new Set(line);
  // one node's own: leaves on rings around it facing away from where it is reached, branches beyond
  const grow = (id: string, dir: number, spread: number, depth = 0) => {
    if (depth > 40) return;
    const c = P[id], ks = (kids[id] ?? []).filter((k) => !P[k]);
    const leaves = ks.filter((k) => !(kids[k]?.length)), branches = ks.filter((k) => kids[k]?.length);
    let ring = S * 1.0, placed = 0;
    while (placed < leaves.length) {
      const cap = Math.max(1, Math.floor((ring * spread) / (S * 0.92)));
      const here = leaves.slice(placed, placed + cap);
      here.forEach((k, j) => {
        const a = dir + (here.length === 1 ? 0 : -spread / 2 + (spread * (j + 0.5)) / here.length);
        P[k] = { x: c.x + Math.cos(a) * ring, y: c.y + Math.sin(a) * ring };
      });
      placed += here.length; if (placed < leaves.length) ring += S * 0.9;
    }
    const out = leaves.length ? ring + S * 1.1 : S * 1.2;
    branches.forEach((k, j) => {
      const a = dir + (branches.length === 1 ? 0 : (-0.5 + j / (branches.length - 1)) * Math.min(1.6, 0.55 * branches.length));
      P[k] = { x: c.x + Math.cos(a) * out, y: c.y + Math.sin(a) * out };
      grow(k, a, Math.PI * 1.1, depth + 1);
    });
  };
  for (const id of core) {
    const c = P[id], first = core[0] === id;
    // the first node's wheel opens away from the spiral; the rest face outward, leaving the line its way through
    grow(id, first ? Math.PI / 2 : Math.atan2(c.y, c.x), first ? Math.PI * 1.65 : Math.PI * 1.15);
  }
  beforeRelax?.(P);
  // relax: push apart anything closer than one spacing, gently pulled back to where it was put; the main line holds
  const ids = Object.keys(P), home = Object.fromEntries(ids.map((k) => [k, { ...P[k] }]));
  const minD = S * 1.05;
  for (let it = 0; it < 140; it++) {
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
      const A = P[ids[a]], B = P[ids[b]];
      let dx = B.x - A.x, dy = (B.y - A.y) * 0.72; // labels hang below each node: rows need more room than columns
      let d = Math.hypot(dx, dy);
      if (d >= minD) continue;
      if (d < 0.01) { dx = 1; dy = 0; d = 1; }
      const push = (minD - d) / 2, ux = dx / d, uy = dy / d;
      const fa = lineSet.has(ids[a]) ? 0.25 : 1, fb = lineSet.has(ids[b]) ? 0.25 : 1;
      A.x -= ux * push * fa; A.y -= uy * push * fa; B.x += ux * push * fb; B.y += uy * push * fb;
    }
    for (const k of ids) { P[k].x += (home[k].x - P[k].x) * 0.008; P[k].y += (home[k].y - P[k].y) * 0.008; }
  }
  // v0.228: the relaxation may nudge a main-line step inward; keep the road always winding outward from its start
  const o = P[core[0]];
  if (o) {
    let prev = 0;
    for (const id of core.slice(1)) {
      const q = P[id], dx = q.x - o.x, dy = q.y - o.y, r = Math.hypot(dx, dy) || 1, want = prev + S * 0.35;
      if (r < want) { q.x = o.x + (dx / r) * want; q.y = o.y + (dy / r) * want; }
      prev = Math.max(r, want);
    }
  }
  return P;
}
