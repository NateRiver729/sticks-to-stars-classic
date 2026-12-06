// v0.86: coal rank. Peat buried deeper and longer turns to lignite, then sub-bituminous and bituminous coal,
// then anthracite: it loses water and volatiles and gains carbon and heat (Hilt's law: rank rises with depth).
// Which you find depends on the rock around the seam: young basins of soft sediment hold lignite, Carboniferous
// shales and sandstones bituminous coal, and folded, metamorphosed slate country anthracite (Pennsylvania, South
// Wales). Heating values and volatile matter: ASTM D388 rank classes; Speight, Handbook of Coal Analysis (2015).
// Only bituminous coals with 20–32% volatiles soften, swell and fuse into strong metallurgical coke; lignite
// crumbles and anthracite never softens. Gas works wanted high-volatile "gas coals".
export interface CoalRank { id: string; name: string; mj: number; volatiles: number; facts: string }
export const COAL_RANKS: CoalRank[] = [
  { id: "lignite", name: "Lignite (brown coal)", mj: 14, volatiles: 50, facts: "Soft, brown and wet, still showing the grain of the wood it came from. Half the heat of good coal and it crumbles in the oven: no coke." },
  { id: "subbituminous", name: "Sub-bituminous coal", mj: 21, volatiles: 42, facts: "Dull black, low in sulfur, too young to fuse into coke." },
  { id: "bituminous", name: "Bituminous coal", mj: 28, volatiles: 30, facts: "Banded, shiny and sooty: the coal of the Industrial Revolution. The right kind melts and swells in the oven and sets into hard coke." },
  { id: "anthracite", name: "Anthracite", mj: 31.5, volatiles: 6, facts: "Hard, glassy and almost pure carbon: burns hot with no smoke, but never softens, so it makes no coke and little gas." },
];
/** The rank of a seam from the rock around it, with a little spread seam to seam. */
export function seamMJ(rockId: string, x: number, y: number) {
  const h = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;
  const base = rockId === "alluvium" ? 14 : rockId === "slate" || rockId === "gneiss" || rockId === "marble" ? 31.5 : rockId === "granite" || rockId === "basalt" ? 21 : 27.5;
  return Math.round((base + (h - 0.5) * 3) * 10) / 10;
}
export function rankOf(mj: number): CoalRank {
  return mj < 17.5 ? COAL_RANKS[0] : mj < 24 ? COAL_RANKS[1] : mj < 30.5 ? COAL_RANKS[2] : COAL_RANKS[3];
}
/** 0..1: how much good coke this coal makes, against the best coking coal */
export function cokeQuality(mj: number) {
  if (mj < 20) return 0.05;
  if (mj < 24) return 0.05 + 0.95 * (mj - 20) / 4;
  if (mj <= 30) return 1;
  if (mj < 32) return 1 - 0.85 * (mj - 30) / 2;
  return 0.15;
}
/** gas and tar a coal gives against the reference gas coal (about 33% volatiles) */
export function gasYield(mj: number) { return Math.max(0.15, Math.min(1.3, rankVolatiles(mj) / 33)); }
function rankVolatiles(mj: number) {
  // straight lines between the rank classes
  const R = COAL_RANKS;
  if (mj <= R[0].mj) return R[0].volatiles;
  for (let i = 1; i < R.length; i++) if (mj <= R[i].mj) { const k = (mj - R[i - 1].mj) / (R[i].mj - R[i - 1].mj); return R[i - 1].volatiles + k * (R[i].volatiles - R[i - 1].volatiles); }
  return R[R.length - 1].volatiles;
}
/** the coal a recipe is balanced for, MJ/kg */
export const REF_COAL_MJ = 29;
