// v0.64: how far ahead the colony can tell the weather, and how often it is right.
// Weather lore reads the sky for tomorrow; a barometer sees a front coming; the telegraph brings
// reports from upwind faster than the weather travels; computers step the atmosphere forward; satellites watch it all.
import type { Game } from "./game";
import type { Weather } from "../core/calendar";

export interface ForecastSkill { days: number; acc: number; name: string; how: string }

export function forecastSkill(g: Game): ForecastSkill {
  if (g.has("weather_forecasting") && (g.s.builds.satellite ?? 0) > 0) return { days: 7, acc: 0.97, name: "Satellite forecasts", how: "Weather satellites and computer models" };
  if (g.has("weather_forecasting")) return { days: 5, acc: 0.92, name: "Numerical forecasts", how: "The atmosphere's equations stepped forward on a computer" };
  if (g.has("telegraph")) return { days: 3, acc: 0.85, name: "Weather maps", how: "Reports from upwind by telegraph, drawn into a map of fronts" };
  if (g.has("barometer")) return { days: 2, acc: 0.78, name: "Barometer", how: "A falling glass means a front is on its way" };
  if (g.has("sky_watching")) return { days: 1, acc: 0.65, name: "Weather lore", how: "Red sky at night, halos round the moon, swallows flying low" };
  return { days: 0, acc: 1, name: "Looking up", how: "Nobody can tell yet what tomorrow brings" };
}

function hash(a: number, b: number) { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const NEAR: Record<Weather, Weather[]> = { clear: ["cloudy"], cloudy: ["clear", "rain"], rain: ["cloudy", "storm"], storm: ["rain"], snow: ["cloudy"], fog: ["cloudy", "clear"] };

/** What the forecast says for a day `ahead` days out (0 = today, always right). Errors grow with distance. Stable for a given day. */
export function forecastWeather(seed: number, day: number, ahead: number, truth: Weather, acc: number): Weather {
  if (ahead <= 0) return truth;
  const right = Math.pow(acc, Math.sqrt(ahead));
  if (hash(seed + 4242, day * 16 + ahead) < right) return truth;
  const alt = NEAR[truth];
  return alt[Math.floor(hash(seed + 777, day * 16 + ahead) * alt.length)];
}
