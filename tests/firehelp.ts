// Helpers for the restart #6 campfire tests.
import type { Colony } from "../src/world/colony";
import { PLACE_TILES } from "../src/world/fire";
import { SHELTER } from "../src/world/shelter";

/** a free spot for the campfire next to the pile */
export function fireSpot(c: Colony) {
  const w = c.earth, cx = w.camp.x + 1, cy = w.camp.y + 1;
  for (let r = 2; r <= PLACE_TILES; r++) for (let a = 0; a < 16; a++) {
    const x = Math.round(cx + Math.cos((a / 16) * 6.283) * r), y = Math.round(cy + Math.sin((a / 16) * 6.283) * r);
    if (w.canPlace("campfire", x, y)) return { x, y };
  }
  return undefined;
}

/** a free spot for a shelter near the fire */
export function shelterSpot(c: Colony, kind: string) {
  const w = c.earth, f = w.fireSpot!;
  for (let r = 1; r <= SHELTER[kind].nearFire; r++) for (let a = 0; a < 16; a++) {
    const x = Math.round(f.x + Math.cos((a / 16) * 6.283) * r), y = Math.round(f.y + Math.sin((a / 16) * 6.283) * r);
    if (w.canPlace(kind, x, y)) return { x, y };
  }
  return undefined;
}

