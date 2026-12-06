// Paints the big worlds' sharp surface maps off the main thread, so the menu never stalls.
import { paintMap } from "./planets";

self.onmessage = (e: MessageEvent<{ id: string; color: string; w: number }>) => {
  const { id, color, w } = e.data;
  const m = paintMap(id, color, w);
  const out = { id, w, surf: m.surf, cloud: m.cloud };
  (self as unknown as Worker).postMessage(out, m.cloud ? [m.surf.buffer, m.cloud.buffer] : [m.surf.buffer]);
};
