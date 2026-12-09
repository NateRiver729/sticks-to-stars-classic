// v0.329: Sticks to Stars Classic, a separate game built from this same code: the same engine, art,
// interface and music, but only the content of the very first version (v0.01): 22 technologies from
// Fire to Life support, 17 resources, and the ending of a colony ship to Mars.
// The Classic app is built with `npm run build:classic` (VITE_CLASSIC=1); data files read this flag
// once at load. Tests can set globalThis.__STS_CLASSIC before importing.

declare global { var __STS_CLASSIC: boolean | undefined; }

// This repository IS Sticks to Stars Classic: the flag is always on.
function read(): boolean { return true; }

/** true in the Sticks to Stars Classic app */
export const CLASSIC = read();

// 2026-12-07 restart: Sticks to Stars, rebuilt from a plan. Every piece of content (techs, quests,
// buildings, jobs, resources, missions, parts) is switched off and comes back one plan item at a time.
// The engine, art, interface, sound and music stay.
export const EMPTY = true;
