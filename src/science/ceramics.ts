// v0.100: clays and firing. What a pot is made of decides how hot it can be fired and how hard it comes out.
// Iron-rich red clays (illite and smectite with 5–8% iron oxide) fire to porous terracotta at 800–1,000 °C and
// slump if pushed much past 1,150. Limy marl clays fire buff and soft below 1,000 °C. Kaolin, the white clay of
// weathered granite and tropical soils, is pure enough to stand 1,300 °C and vitrify into porcelain.
// Firing reaches: an open bonfire about 750 °C; a closed updraft kiln 950; a long climbing kiln with a strong draught
// 1,250 (stoneware: Shang China about 1500 BC, the Rhineland in the 1300s); porcelain needs 1,300 and kaolin
// (Jingdezhen; Böttger's Meissen porcelain, 1708). The harder and less porous the body, the longer a jar lasts.
// Figures from Rice, Pottery Analysis (2nd ed., 2015), ch. 4 and 5; water absorption of fired bodies from
// ASTM C373 classes (earthenware over 6%, stoneware 0.5–3%, porcelain under 0.5%).

export interface Clay { id: string; name: string; mineral: string; fe: number; maxC: number; fired: string; note: string }
export const CLAYS: Record<string, Clay> = {
  red: { id: "red", name: "Red earthenware clay", mineral: "illite and smectite", fe: 6.5, maxC: 1150, fired: "#b0603a", note: "Iron makes it fire red and melt early: fine terracotta, but it slumps before it can turn to stoneware." },
  marl: { id: "marl", name: "Calcareous marl clay", mineral: "illite with 15–25% lime", fe: 4, maxC: 1080, fired: "#d8b07a", note: "The lime fires it buff and pale; easy to work, but soft and porous below a good kiln's heat." },
  silt: { id: "silt", name: "River silt clay", mineral: "smectite and fine quartz silt", fe: 7, maxC: 1100, fired: "#7a4a32", note: "Dark river mud tempered with chopped straw: the everyday ware of the floodplain." },
  fire: { id: "fire", name: "Fireclay and stoneware clay", mineral: "kaolinite and illite, little iron", fe: 2, maxC: 1300, fired: "#9a9488", note: "Under coal seams and in old lake beds: low in iron, so it stands the heat for grey stoneware and firebrick." },
  kaolin: { id: "kaolin", name: "Kaolin (china clay)", mineral: "kaolinite", fe: 0.8, maxC: 1400, fired: "#e6dccb", note: "White weathered feldspar: short and hard to throw alone, but it stands the heat to vitrify into porcelain." },
};
/** the clay most at hand at each starting place */
export const LOCAL_CLAY: Record<string, string> = {
  aegean: "marl", nile: "silt", thames: "red", rift: "kaolin", amazon: "kaolin", plains: "fire", kyoto: "fire", andes: "red", outback: "kaolin", taiga: "red",
};
export const clayOf = (loc?: string) => CLAYS[LOCAL_CLAY[loc ?? ""] ?? "red"];
/** the hottest the colony's kilns get, °C */
export function kilnC(has: (t: string) => boolean) {
  return has("porcelain") ? 1300 : has("stoneware") ? 1250 : has("kilns") ? 950 : 750;
}
/** what a pot fired here comes out as */
export function ware(clay: Clay, kiln: number) {
  const t = Math.min(kiln, clay.maxC - 20);
  return t >= 1280 && clay.id === "kaolin" ? "porcelain" : t >= 1200 ? "stoneware" : t >= 880 ? "earthenware" : "low-fired ware";
}
/** water a fired body soaks up, % of its weight (falls as the clay sinters and vitrifies) */
export function absorption(clay: Clay, kiln: number) {
  const t = Math.min(kiln, clay.maxC - 20);
  const base = clay.id === "marl" ? 18 : clay.id === "silt" ? 14 : 12;
  // sintering closes the pores slowly; above about 1,150 °C glass forms and fills them fast
  return Math.max(0.3, base * Math.exp(-Math.max(0, t - 750) / 300) * Math.exp(-Math.max(0, t - 1150) / 100));
}
/** how long a jar lasts against kiln-fired earthenware at 6% absorption */
export function potLife(clay: Clay, kiln: number) { return Math.max(0.5, Math.min(3, Math.sqrt(6 / absorption(clay, kiln)))); }

// v0.143: firing losses. Pots crack and spall in the fire, most of all in an open bonfire where the heat comes up
// fast and unevenly and a gust or a shower chills one side. Ethnographic open firings lose roughly 10 to 30% of
// the load; a closed kiln that heats slowly and evenly loses about 5 to 10% (Rice, Pottery Analysis, 2015, ch. 6;
// Gosselain, Journal of Field Archaeology 19, 1992). Grit, shell or chopped straw worked into the clay opens its
// texture so steam escapes and cracks stop at the grains: tempered pots survive the shock far better.
/** the closed-kiln loss the potter's output was tuned at, so a plain kiln makes what it always did */
export const REF_FIRING_LOSS = 0.08;
/** share of fired pots that crack and are thrown away */
export function firingLoss(has: (t: string) => boolean, wet = false, temper = has("clay_temper") ? 1 : 0) {
  const open = !has("kilns");
  let loss = open ? 0.25 : has("stoneware") ? 0.05 : 0.08;
  if (open && wet) loss *= 1.5; // fired in the open in the rain
  // v0.150: by the share of the clay body that was actually tempered
  loss *= 1 - Math.max(0, Math.min(1, temper)) * (open ? 0.45 : 0.25);
  return loss;
}
/** v0.150: how fast greenware dries: slowly in the cold and wet, and frost cracks it */
export function dryRate(airC: number, weather: string) {
  if (airC < 0) return 0.2;
  const wet = weather === "rain" || weather === "storm" || weather === "snow" ? 0.6 : 1;
  return Math.min(1, 0.5 + airC / 40) * wet;
}
