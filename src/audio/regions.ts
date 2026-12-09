// 2026-12-09 restart, plan item #12: which animals you hear, from where on Earth the game is. The ten old places keep
// their own voices; any other spot gets the soundscape of its climate (Köppen code, worked out from NASA POWER data)
// and continent, so the Congo doesn't get coyotes and Kansas doesn't get howler monkeys.
import { LOCATION } from "../data/locations";
import { locationOf } from "../core/calendar";

const memo = new Map<string, string>();
export function soundRegion(loc: string): string {
  if (LOCATION[loc]) return loc;
  const hit = memo.get(loc); if (hit) return hit;
  const l = locationOf(loc), k = l.koppen ?? "", lat = l.lat, lon = l.lon;
  const americas = lon < -30, australia = lon > 110 && lat < -10, africa = lon >= -20 && lon < 52 && lat < 35 && lat > -36;
  const eastAsia = lon > 100 && lat > 20 && lat < 55, middleEast = lon >= 25 && lon < 75 && lat >= 12 && lat < 42, centralAsia = lon >= 45 && lon < 120 && lat >= 35;
  let r = "thames";
  if (k.startsWith("E")) r = "tundra";
  else if (k === "Af" || k === "Am") r = americas ? "amazon" : australia ? "jungle" : "jungle";
  else if (k.startsWith("A")) r = australia ? "outback" : africa ? "rift" : "savanna";
  else if (k.startsWith("BW") || k.startsWith("BS")) r = k.endsWith("h") ? (australia ? "outback" : americas ? "plains" : "nile") : americas ? "plains" : "steppe";
  else if (k.startsWith("Cs")) r = "aegean";
  else if (k === "Cwb" || k === "Cwc") r = americas ? "andes" : africa ? "rift" : eastAsia ? "kyoto" : "thames";
  else if (k === "Cfa" || k === "Cwa") r = eastAsia ? "kyoto" : americas && lat > 0 ? "plains" : "thames";
  else if (k.startsWith("C")) r = americas && lat < -30 ? "andes" : "thames";
  else if (k.startsWith("D")) r = /^D[fws][cd]$/.test(k) ? "taiga" : eastAsia ? "kyoto" : americas ? "plains" : centralAsia || middleEast ? "steppe" : "thames";
  memo.set(loc, r);
  return r;
}
