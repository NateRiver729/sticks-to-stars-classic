// Sticks to Stars Classic: today's game with only the content of v0.01, played start to finish.
import { describe, it, expect, beforeAll, afterAll } from "vitest";

let mod: typeof import("./bot");
let data: { techs: typeof import("../src/data/techs"); jobs: typeof import("../src/data/jobs"); buildings: typeof import("../src/data/buildings") };

beforeAll(async () => {
  globalThis.__STS_CLASSIC = true;
  mod = await import("./bot");
  data = { techs: await import("../src/data/techs"), jobs: await import("../src/data/jobs"), buildings: await import("../src/data/buildings") };
});

// the flag lives on globalThis, which other test files in this worker share: put it back
afterAll(() => { globalThis.__STS_CLASSIC = undefined; });

describe("v0.329 Classic mode", () => {
  it("has the 22 technologies of v0.01, from Fire to Life support", () => {
    expect(data.techs.TECHS.length).toBe(22);
    for (const t of data.techs.TECHS) for (const r of t.requires ?? []) expect(data.techs.TECHS.some((x) => x.id === r)).toBe(true);
  });
  it("only uses the original resources", async () => {
    const { CLASSIC_RES } = await import("../src/data/classic");
    for (const t of data.techs.TECHS) for (const k of Object.keys(t.cost)) expect(CLASSIC_RES.has(k), `${t.id} costs ${k}`).toBe(true);
    for (const j of data.jobs.JOBS) for (const k of [...Object.keys(j.inputs ?? {}), ...Object.keys(j.outputs)]) expect(CLASSIC_RES.has(k), `${j.id} uses ${k}`).toBe(true);
    for (const b of data.buildings.BUILDINGS) for (const k of Object.keys(b.cost)) expect(CLASSIC_RES.has(k), `${b.id} costs ${k}`).toBe(true);
  });
  it("only keeps quests Classic can finish", async () => {
    const { QUESTS, QUEST } = await import("../src/game/questbook");
    expect(QUESTS.length).toBeGreaterThan(150);
    for (const q of QUESTS) for (const r of q.req) expect(QUEST[r], `${q.id} needs ${r}`).toBeTruthy();
    expect(QUESTS.some((q) => q.id.startsWith("mineral:") || q.id.startsWith("element:"))).toBe(false);
  });
  it("can be played from one person to the Mars colony ship", () => {
    const { g, minutes } = mod.play(3, 36 * 3600, undefined, 1);
    console.log(`Classic: won=${!!g.s.won} at ${Math.round(minutes)} min, ${Object.keys(g.s.techs).length} techs, level ${g.s.level}`);
    expect(g.s.won).toBeTruthy();
  }, 600_000);
});
