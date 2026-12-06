// The Mars check the playthrough files share.
import { expect } from "vitest";
import { TECHS } from "../src/data/techs";
import { play, SIDE } from "./bot";

/** The ending can be reached. One-minute steps play the same game as the real 0.1 s step about ten
 *  times faster (checked: every seed still wins with a similar tech count and time). */
export function reachesMars(seed: number, dt = 1) {
  const { g, minutes } = play(seed, 36 * 3600, undefined, dt);
  expect(g.s.won).toBe(true);
  // the bot reaches Mars before the last few expensive techs (fusion, ion drive, nuclear power, side chemistry, early computers; light metals and some early science are left alone)
  expect(Object.keys(g.s.techs).length).toBeGreaterThan(TECHS.length - SIDE.size - 40); // v0.36: leaner deep ore leaves a few more late side techs unbought
  expect(minutes).toBeGreaterThan(150); // the game should take a while
  expect(minutes).toBeLessThan(2160); // v0.167: the Stone Age and Bronze Age are production chains now (tools, gear and food that wear out), deliberately slower; v0.125: the deeper Stone Age (water, knapping, weather) and a chaotic late game: room for a seed that hits a bad launch run; v0.10: metals from charcoal made the game longer; v0.22: the bot researches every cheap tech on the way
}
