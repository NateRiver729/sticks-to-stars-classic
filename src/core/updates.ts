import { CLASSIC } from "./mode";
// Auto-update. The desktop app checks the public releases feed, downloads a signed update in the
// background and offers to restart into it. Browser previews and tests skip all of this.

const inTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export interface UpdateInfo { version: string; notes: string; install: (onProgress?: (p: number) => void) => Promise<void> }

/** Look for a newer version. Null when up to date, offline, or not in the desktop app. */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  if (!inTauri() || CLASSIC) return null; // v0.329: Classic has no update feed yet; never update it into the full game
  try {
    const { check } = await import("@tauri-apps/plugin-updater");
    const u = await check();
    if (!u) return null;
    return {
      version: u.version,
      notes: u.body ?? "",
      install: async (onProgress) => {
        let total = 0, got = 0;
        await u.downloadAndInstall((e) => {
          if (e.event === "Started") total = e.data.contentLength ?? 0;
          else if (e.event === "Progress") { got += e.data.chunkLength; if (total) onProgress?.(got / total); }
        });
        const { relaunch } = await import("@tauri-apps/plugin-process");
        await relaunch();
      },
    };
  } catch (e) { console.warn("update check failed", e); return null; }
}

export const canAutoUpdate = inTauri;
