// Fields: soil, sowing, growth by degree-days, weeds, frost and harvest. Pure functions over a Field
// so the world, the UI and the tests share them.
import { DAY, normalTemp } from "../core/calendar";
import type { Location } from "../data/locations";
import { BASE_EC, CROP, CROPS, IRRIGATION_EC, cropKnown, saltFactor, FIELD_HA, REAP_WORK, SOIL, TILL_WORK, type Crop } from "../data/crops";
import { AQUIFER } from "../data/water";

export type FieldStage = "fallow" | "growing" | "ripe";
export interface Field {
  stage: FieldStage;
  /** the crop in the ground (or the one being sown) */
  crop?: string;
  /** the crop grown last, for rotation */
  last?: string;
  /** worker-minutes done on the current tillage or reaping */
  work: number;
  /** degree-days gathered since sowing */
  gdd: number;
  /** 0 clean .. 1 choked */
  weeds: number;
  /** 1 with saved seed, less with seed gathered from wild stands */
  seed: number;
  /** v0.101: yield potential of the variety sown, against the old landraces (semi-dwarf wheat and rice about 2) */
  variety?: number;
  /** days the ripe crop has stood unharvested */
  ripeDays: number;
  /** plant-available nutrients now, kg/ha */
  n: number; p: number; k: number;
  ph: number;
  /** what the soil drifts back to when rested */
  base: { n: number; p: number; k: number };
  /** last harvest, kg */
  lastYield?: number;
  /** soil water in the root zone, mm, and the most it holds */
  water?: number;
  awc?: number;
  /** v0.87: days the sheaves stand in stooks on the stubble after reaping, drying before they are carted */
  stooks?: number;
  /** soil salinity, dS/m: ditch water leaves its salt behind as it evaporates; rain and floods wash it down */
  ece?: number;
  /** sum of daily water-stress factors (1 = no stress) while growing, and days counted */
  stress?: number;
  stressDays?: number;
  /** v0.145: share of the grain birds have taken from the ear */
  birds?: number;
}

export function newField(rockId: string): Field {
  const s = SOIL[rockId] ?? SOIL.shale, awc = (AQUIFER[rockId] ?? AQUIFER.shale).awc;
  return { stage: "fallow", work: 0, gdd: 0, weeds: 0, seed: 1, ripeDays: 0, n: s.n, p: s.p, k: s.k, ph: s.ph, base: { n: s.n, p: s.p, k: s.k }, water: awc * 0.7, awc, stress: 0, stressDays: 0, ece: BASE_EC };
}
/** 0..1: how much of a full harvest the crop's water so far allows */
export function waterFactor(f: Field) { return f.stressDays ? Math.max(0.1, (f.stress ?? 0) / f.stressDays) : 1; }
/** today's water stress: none above half the soil's capacity, then falling to nothing as it dries out */
export function dryness(f: Field) { const awc = f.awc ?? 100; return Math.min(1, (f.water ?? awc) / (0.5 * awc)); }
/** Rain in, evaporation and the crop's use out (mm a day); ditches keep a watered field from drying below 70%. */
export function waterField(f: Field, dt: number, rainMmDay: number, meanC: number, irrigated: boolean, drains = false) {
  const awc = f.awc ?? 100, days = dt / DAY;
  const et = Math.max(0, 0.15 * (meanC + 5)) * (f.stage === "growing" ? 1 : 0.4);
  const before = (f.water ?? awc * 0.7) + (rainMmDay - et) * days;
  f.water = Math.max(0, Math.min(awc, before));
  // rain beyond what the soil holds drains through and carries salt down with it
  const surplus = Math.max(0, before - awc);
  let ece = f.ece ?? BASE_EC;
  if (surplus > 0) ece = BASE_EC + (ece - BASE_EC) * Math.exp(-surplus / (drains ? 150 : 300));
  if (irrigated && f.water < awc * 0.7) {
    // each 1,000 mm of ditch water evaporated leaves about IRRIGATION_EC dS/m of salt in the root zone; drains carry most away
    const mm = awc * 0.7 - f.water;
    ece += (mm / 1000) * IRRIGATION_EC * (drains ? 0.35 : 1);
    f.water = awc * 0.7;
  }
  f.ece = ece;
  if (f.stage === "growing") { f.stress = (f.stress ?? 0) + dryness(f) * days; f.stressDays = (f.stressDays ?? 0) + days; }
}

/** How well a crop likes this soil's pH: 1 inside its range, falling off 30% per pH unit outside. */
export function phFactor(c: Crop, ph: number) {
  const d = ph < c.ph[0] ? c.ph[0] - ph : ph > c.ph[1] ? ph - c.ph[1] : 0;
  return Math.max(0.2, 1 - 0.3 * d);
}
/** Liebig's law of the minimum: the scarcest nutrient sets the harvest. Returns 0..1 and which one is short. */
export function nutrientFactor(c: Crop, f: Pick<Field, "n" | "p" | "k">, v = 1): { f: number; short?: "N" | "P" | "K" } {
  // v0.101: a variety bred to yield more needs more of everything to do it
  const r: [number, "N" | "P" | "K"][] = [[c.need.n ? f.n / (c.need.n * v) : 1, "N"], [f.p / (c.need.p * v), "P"], [f.k / (c.need.k * v), "K"]];
  r.sort((a, b) => a[0] - b[0]);
  // even starved soil gives something; the curve flattens toward a full harvest (Mitscherlich)
  const x = Math.max(0, r[0][0]);
  return { f: Math.min(1, 0.25 + 0.75 * (1 - Math.exp(-2.2 * x)) / (1 - Math.exp(-2.2))), short: r[0][0] < 0.9 ? r[0][1] : undefined };
}
// v0.101: the Green Revolution. Tall old wheats and rices fall over (lodge) when fed much nitrogen, so they could never
// use more of it. Norin 10's dwarfing genes (Japan, 1935), bred into Mexican wheats by Borlaug's team in the 1950s,
// and IR8 rice (IRRI, 1966) put the extra growth into grain on short stiff straw: harvest index from about 0.3 to 0.5,
// and yields doubled and tripled where water and fertilizer came with them (Evenson and Gollin, Science, 2003).
// Hybrid maize did the same for the American corn belt from the 1930s.
/** yield potential of the modern varieties of each crop against its old landraces */
export const HYV: Record<string, number> = { emmer: 2.2, rice: 2.2, maize: 2, barley: 1.6, sorghum: 1.6, millet: 1.3, rye: 1.4 };
/** kg the field would give if reaped today in its present state (or if sown now, for a fallow field). */
export function expectedYield(f: Field, cropId = f.crop) {
  const c = cropId ? CROP[cropId] : undefined;
  if (!c) return 0;
  const weeds = f.stage === "fallow" ? 0 : f.weeds;
  const loss = f.stage === "ripe" ? Math.max(0, f.ripeDays - 14) * 0.015 : 0; // ripe grain sheds and birds take it
  const v = f.variety ?? 1;
  return FIELD_HA * c.yield * v * 1000 * nutrientFactor(c, f, v).f * phFactor(c, f.ph) * saltFactor(c, f.ece ?? BASE_EC) * (1 - 0.6 * weeds) * (f.stage === "fallow" ? 1 : f.seed * waterFactor(f) * (1 - (f.birds ?? 0))) * Math.max(0, 1 - loss);
}

/** Degree-days a crop sown today can count on before frost or the cold stops it, from the climate normals. */
export function seasonGDD(loc: Location, doy: number, c: Crop) {
  let sum = 0;
  for (let d = 0; d < 330; d++) {
    const t = normalTemp(loc, doy + d);
    // nights run about 7 °C under the daily mean: a killing frost is likely once the mean gets near killC + 7
    if (t < c.killC + 7) break;
    sum += Math.max(0, t - c.baseC);
    if (sum >= c.gdd * 1.1) break;
  }
  return sum;
}
/** Can this crop be sown now and ripen before the frost? */
export function canSow(loc: Location, doy: number, meanC: number, c: Crop) {
  return meanC >= c.sowC && seasonGDD(loc, doy, c) >= c.gdd * 1.05;
}
/** The best crop to sow now: most food from this soil, peas after a grain crop or when nitrogen runs short. */
export function pickCrop(f: Field, loc: Location, doy: number, meanC: number, has: (tech: string) => boolean, skip?: (c: Crop) => boolean): Crop | undefined {
  let best: Crop | undefined, score = 0;
  for (const c of CROPS) {
    if (!cropKnown(c, loc.id, has) || skip?.(c) || !canSow(loc, doy, meanC, c)) continue;
    let s = expectedYield(f, c.id) * c.kcalPerKg;
    if (c.fixes && (f.last && !CROP[f.last]?.fixes || f.n < 45)) s *= 1.6; // rotation: put nitrogen back
    if (c.id === f.last) s *= 0.85; // the same crop twice breeds its pests
    if (s > score) { score = s; best = c; }
  }
  return best;
}

export function tillWork(oxPlough: boolean) { return TILL_WORK * FIELD_HA * (oxPlough ? 0.4 : 1); }
export const reapWork = () => REAP_WORK * FIELD_HA;

/** The field on its own over dt game minutes: soil rests, the crop grows, weeds spread, frost bites. Returns an event, if any. */
// v0.145: birds at the grain. From the milky stage to harvest, sparrows, finches, pigeons and rooks strip the ears;
// left unguarded a field near cover loses a tenth to a fifth of its grain, and the quelea of the African savanna far
// more (Bruggers and Elliott, Quelea quelea: Africa's Bird Pest, 1989; De Grazio, Annual Review of Entomology, 1978).
// Children set to scare them, rattles, scarecrows and later nets cut the loss to a third or less.
/** share of the ear birds take each day from an unguarded ripening cereal */
export const BIRD_DAY = 0.006;
/** how much of the bird loss still gets through: 1 unguarded */
export function birdGuard(has: (t: string) => boolean) {
  return (has("scarecrows") ? 0.35 : 1) * (has("dogs") ? 0.85 : 1);
}
export function growField(f: Field, dt: number, meanC: number, airC: number, growth: number, guard = 1): "ripe" | "frost" | undefined {
  const days = dt / DAY;
  { const c = f.crop ? CROP[f.crop] : undefined;
    if (c?.res === "grain" && (f.stage === "ripe" || (f.stage === "growing" && f.gdd >= 0.8 * c.gdd))) f.birds = Math.min(0.5, (f.birds ?? 0) + BIRD_DAY * guard * days);
  }
  // resting soil slowly gets its nutrients back (mineralised organic matter and weathering rock)
  f.n += (f.base.n - f.n) * 0.002 * days;
  f.p += (f.base.p - f.p) * 0.001 * days;
  f.k += (f.base.k - f.k) * 0.001 * days;
  if (f.stage === "growing") {
    const c = CROP[f.crop!];
    if (!c) { f.stage = "fallow"; return; }
    if (airC < c.killC) { f.stage = "fallow"; f.last = f.crop; f.crop = undefined; f.gdd = 0; f.work = 0; f.stress = 0; f.stressDays = 0; f.birds = 0; return "frost"; }
    f.gdd += Math.max(0, meanC - c.baseC) * days;
    f.weeds = Math.min(1, f.weeds + 0.012 * growth * days);
    if (f.gdd >= c.gdd) { f.stage = "ripe"; f.ripeDays = 0; f.work = 0; return "ripe"; }
  } else if (f.stage === "ripe") f.ripeDays += days;
  else if (f.stooks) f.stooks = f.work > 0 ? 0 : Math.max(0, f.stooks - days);
  return;
}

/** Bring in the harvest: returns kg and takes the crop's nutrients out of the soil. */
export function harvest(f: Field) {
  const c = CROP[f.crop!];
  const kg = expectedYield(f);
  const t = kg / 1000 / FIELD_HA;
  f.n = Math.max(0, f.n - c.removal.n * t + (c.fixes ?? 0));
  f.p = Math.max(0, f.p - c.removal.p * t);
  f.k = Math.max(0, f.k - c.removal.k * t);
  f.stage = "fallow"; f.last = f.crop; f.crop = undefined; f.gdd = 0; f.work = 0; f.weeds = 0; f.ripeDays = 0; f.lastYield = kg; f.stress = 0; f.stressDays = 0; f.birds = 0;
  f.stooks = c.store ? 0 : 10; // roots are dug and carried, grain stands in the field to dry
  return { res: c.res, kg: kg * (c.store ?? 1) };
}

/** A flood: the crop in the ground is lost, but the river leaves fresh silt (the Nile's gift). */
export function floodField(f: Field) {
  const lost = f.stage !== "fallow" ? f.crop : undefined;
  if (lost) { f.stage = "fallow"; f.last = f.crop; f.crop = undefined; f.gdd = 0; f.work = 0; f.weeds = 0; f.stress = 0; f.stressDays = 0; f.birds = 0; }
  f.n += 15; f.p += 4; f.k += 10;
  // the flood soaks the ground and drains away again, taking the salt with it: why Egypt's basins farmed for 5,000 years
  f.ece = BASE_EC + ((f.ece ?? BASE_EC) - BASE_EC) * 0.2;
  f.water = f.awc ?? 100;
  return lost;
}

/** Dung from grazing animals on nearby fields, kg/ha per day per pasture (about 10 cattle: 500 kg N a year). */
export const MANURE = { n: 1.4 / FIELD_HA, p: 0.25 / FIELD_HA, k: 1.2 / FIELD_HA };
