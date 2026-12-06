// Builds the auto-update feed (latest.json) for the Windows installer that `tauri build` just made.
import { readFileSync, readdirSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const dir = "src-tauri/target/release/bundle/nsis";
const exe = readdirSync(dir).find((f) => f.endsWith(".exe"));
if (!exe) throw new Error("No installer found in " + dir);
const sig = readFileSync(`${dir}/${exe}.sig`, "utf8").trim();
const url = `https://github.com/NateRiver729/sticks-to-stars-releases/releases/download/v${pkg.version}/${encodeURIComponent(exe).replace(/%20/g, ".")}`;
console.log(JSON.stringify({
  version: pkg.version,
  notes: pkg.releaseNotes ?? `Sticks to Stars v${pkg.version}`,
  pub_date: new Date().toISOString(),
  platforms: { "windows-x86_64": { signature: sig, url } },
}, null, 2));
