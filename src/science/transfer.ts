// v0.117: transfer windows. A probe to another planet coasts most of the way on a Hohmann ellipse that touches Earth's
// orbit at one end and the target's at the other, and the target must be there when it arrives. That only lines up
// when the planets stand at the right angle apart: Mars about 44° ahead of Earth, every 26 months (the synodic
// period); Venus about 54° behind, every 19 months; Jupiter 97° ahead, every 13 months. Leave at the wrong time and the
// path needs a much faster, hotter departure and arrival: the "porkchop plots" mission planners draw show the cost
// climbing steeply either side of each window (Mars 2020 left in its window on 30 July 2020). Here a mission's
// Δv rises with the square of the sine of half the error in that angle: a few weeks either side costs little, half a
// synodic period off costs about 6 km/s more.
import { helio } from "../data/ephemeris";

/** the planet whose orbit a target rides on */
const ORBIT_OF: Record<string, string> = { mars: "mars", venus: "venus", jupiter: "jupiter", titan: "saturn", ceres: "ceres", mercury: "mercury", saturn: "saturn" };
/** most extra Δv a launch at the worst moment needs, km/s */
export const WORST = 6;
const lon = (v: { x: number; y: number }) => Math.atan2(v.y, v.x);
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; };
/** the best phase angle (target minus Earth) to leave on a Hohmann transfer, radians */
export function idealPhase(r1: number, r2: number) { return Math.PI * (1 - Math.pow((r1 + r2) / (2 * r2), 1.5)); }
/** how far the planets are from the best angle now, radians, or null for a target with no window (the Moon, Earth orbit) */
export function phaseError(target: string, ms: number): number | null {
  const id = ORBIT_OF[target];
  if (!id) return null;
  const e = helio("earth", ms), p = helio(id, ms);
  if (!e || !p) return null;
  const r1 = Math.hypot(e.x, e.y), r2 = Math.hypot(p.x, p.y);
  return wrap(lon(p) - lon(e) - idealPhase(r1, r2));
}
/** extra Δv a launch now needs over one in the window, km/s */
export function windowPenalty(target: string, ms: number) {
  const d = phaseError(target, ms);
  return d === null ? 0 : WORST * Math.sin(d / 2) ** 2;
}
/** days until the window opens (the extra cost under 0.25 km/s), or 0 if it is open; looks ahead up to three years */
export function daysToWindow(target: string, ms: number) {
  if (windowPenalty(target, ms) < 0.25) return 0;
  for (let d = 2; d < 1100; d += 2) if (windowPenalty(target, ms + d * 86_400_000) < 0.25) return d;
  return 1100;
}
