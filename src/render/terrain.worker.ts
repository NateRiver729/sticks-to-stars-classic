// Paints detailed ground chunks off the main thread (see terrain.ts).
import { paintChunk, type GroundSrc } from "./terrain";
let src: GroundSrc | null = null, gen = 0;
self.onmessage = (e: MessageEvent) => {
  const m = e.data;
  if (m.src) { src = m.src; gen = m.gen; return; }
  if (!src || m.gen !== gen) return;
  const bmp = paintChunk(src, m.cx, m.cy).transferToImageBitmap();
  (self as unknown as Worker).postMessage({ gen, k: m.k, bmp }, [bmp]);
};
