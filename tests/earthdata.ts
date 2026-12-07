// Loads the real world data from public/world for tests (the app fetches the same files).
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { Earth, earth, setEarth, WATER_PARTS } from "../src/world/earth";

const file = (f: string) => readFileSync(new URL(`../public/world/${f}`, import.meta.url));
const buf = (f: string) => { const b = gunzipSync(f === "watermask.bin.gz" ? Buffer.concat(WATER_PARTS.map(file)) : file(f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
export function testEarth(): Earth {
  if (!earth()) setEarth(new Earth(buf("earth.bin.gz"), undefined, buf("watermask.bin.gz")));
  return earth()!;
}
