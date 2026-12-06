// Saves as real files. Every save written to the in-app store is also written to
// %APPDATA%\com.sticks-to-stars...\saves on Windows, with the previous copy kept as a .bak.
// If the app's local storage is ever wiped, the saves come back from these files on the next start.
// Outside the desktop app (browser previews, tests) all of this quietly does nothing.

import type { SaveStore, StorageLike } from "./saves";

const inTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
type Fs = typeof import("@tauri-apps/plugin-fs");
let fsP: Promise<Fs | null> | null = null;
function fs() { return (fsP ??= inTauri() ? import("@tauri-apps/plugin-fs").catch(() => null) : Promise.resolve(null)); }
const DIR = "saves";

export async function savesFolder(): Promise<string | null> {
  if (!inTauri()) return null;
  try { const { appDataDir, join } = await import("@tauri-apps/api/path"); return await join(await appDataDir(), DIR); } catch { return null; }
}

/** Mirror one key of the save store to disk. */
export async function mirror(key: string, value: string | null) {
  const f = await fs(); if (!f) return;
  const base = { baseDir: f.BaseDirectory.AppData };
  try {
    if (!(await f.exists(DIR, base))) await f.mkdir(DIR, { ...base, recursive: true });
    const file = `${DIR}/${key}.json`;
    if (value == null) { if (await f.exists(file, base)) await f.remove(file, base); return; }
    if (key.startsWith("sts-save-") && (await f.exists(file, base))) await f.copyFile(file, `${file}.bak`, { fromPathBaseDir: f.BaseDirectory.AppData, toPathBaseDir: f.BaseDirectory.AppData });
    await f.writeTextFile(file, value, base);
  } catch (e) { console.warn("save mirror failed", e); }
}

/** A storage wrapper that writes through to files. */
export class MirroredStorage implements StorageLike {
  constructor(private inner: StorageLike, private match = (k: string) => k.startsWith("sts-save")) {}
  getItem(k: string) { return this.inner.getItem(k); }
  setItem(k: string, v: string) { this.inner.setItem(k, v); if (this.match(k)) void mirror(k, v); }
  removeItem(k: string) { this.inner.removeItem(k); if (this.match(k)) void mirror(k, null); }
}

/** If the in-app store lost its saves, bring them back from the files. Returns how many came back. */
export async function restoreFromFiles(store: SaveStore, st: StorageLike): Promise<number> {
  if (store.list().length) return 0;
  const f = await fs(); if (!f) return 0;
  const base = { baseDir: f.BaseDirectory.AppData };
  try {
    if (!(await f.exists(`${DIR}/sts-saves-index.json`, base))) return 0;
    const index = await f.readTextFile(`${DIR}/sts-saves-index.json`, base);
    const list = JSON.parse(index) as { id: string }[];
    let n = 0;
    for (const m of list) {
      const file = `${DIR}/sts-save-${m.id}.json`;
      if (await f.exists(file, base)) { st.setItem(`sts-save-${m.id}`, await f.readTextFile(file, base)); n++; }
    }
    st.setItem("sts-saves-index", index);
    return n;
  } catch { return 0; }
}
