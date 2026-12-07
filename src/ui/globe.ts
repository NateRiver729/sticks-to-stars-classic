// 2026-12-07 restart, plan item #3 (choice A): pick where to begin anywhere on a spinning globe of the
// real Earth. Drag to turn it, wheel to zoom, click to look at a spot; the ten old places are marked
// as quick picks. The texture is painted once from the same data the game's world is built from.
import { earth } from "../world/earth";
import { LOCATIONS } from "../data/locations";
import { spotId, spotLocation } from "../data/spot";
import { esc } from "../core/format";

let TEX: { w: number; h: number; px: Uint8ClampedArray } | null = null;
/** an equirectangular picture of the Earth, 2048 x 1024, from the real height, land cover and climate */
function texture() {
  if (TEX) return TEX;
  const E = earth(), w = 2048, h = 1024, px = new Uint8ClampedArray(w * h * 4);
  for (let j = 0; j < h; j++) {
    const lat = 90 - (j + 0.5) * (180 / h);
    for (let i = 0; i < w; i++) {
      const lon = -180 + (i + 0.5) * (360 / w), o = (j * w + i) * 4;
      if (!E) { px[o] = 30; px[o + 1] = 70; px[o + 2] = 120; px[o + 3] = 255; continue; }
      const s = E.spot(lat, lon);
      let r: number, g: number, b: number;
      if (s.sea) { const d = Math.min(1, Math.max(0, -s.height) / 5000); r = 28 - d * 14; g = 78 - d * 30; b = 126 - d * 36; }
      else if (s.snow > 50) { r = 236; g = 240; b = 246; }
      else if (s.bare > 55) { r = 212; g = 184; b = 132; }
      else if (s.water > 60) { r = 46; g = 96; b = 140; }
      else {
        const t = s.tree / 100;
        r = 136 - t * 74; g = 160 - t * 56; b = 86 - t * 40;
        if (s.height > 3000) { const k = Math.min(1, (s.height - 3000) / 2000); r += (150 - r) * k; g += (142 - g) * k; b += (128 - b) * k; }
      }
      // light from the north-west on the real slopes
      const e = E.height(lat, lon + 0.18) - E.height(lat, lon - 0.18), n = E.height(lat + 0.18, lon) - E.height(lat - 0.18, lon);
      const lit = s.sea ? 1 : 1 + Math.max(-0.35, Math.min(0.35, (n - e) / 3000));
      px[o] = r * lit; px[o + 1] = g * lit; px[o + 2] = b * lit; px[o + 3] = 255;
    }
  }
  TEX = { w, h, px };
  return TEX;
}

export class GlobePicker {
  private raf = 0;
  /** the centre of the view, degrees, and the zoom (1 = whole globe) */
  private lat = 25; private lon = 15; private zoom = 1;
  private spin = 0.02;
  private drag: { x: number; y: number; lat: number; lon: number; moved: boolean } | null = null;
  private pick: { lat: number; lon: number } | null = null;
  private img: ImageData | null = null;

  constructor(private cv: HTMLCanvasElement, private info: HTMLElement) {
    cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); this.drag = { x: e.clientX, y: e.clientY, lat: this.lat, lon: this.lon, moved: false }; this.spin = 0; });
    cv.addEventListener("pointermove", (e) => {
      if (!this.drag) return;
      const r = this.radius() / Math.min(2, devicePixelRatio), dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) this.drag.moved = true;
      this.lon = this.drag.lon - (dx / r) * (180 / Math.PI);
      this.lat = Math.max(-85, Math.min(85, this.drag.lat + (dy / r) * (180 / Math.PI)));
    });
    cv.addEventListener("pointerup", (e) => {
      const d = this.drag; this.drag = null;
      if (d && !d.moved) { const b = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio); const p = this.unproject((e.clientX - b.left) * k, (e.clientY - b.top) * k); if (p) this.choose(p.lat, p.lon); }
    });
    cv.addEventListener("wheel", (e) => { e.preventDefault(); this.zoom = Math.max(1, Math.min(14, this.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); }, { passive: false });
    this.renderInfo();
  }
  start() { const loop = () => { this.draw(); this.raf = requestAnimationFrame(loop); }; cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(loop); }
  private radius() { return Math.min(this.cv.width, this.cv.height) * 0.46 * this.zoom; }

  /** screen pixel -> lat/lon, or null off the globe (orthographic projection) */
  private unproject(sx: number, sy: number) {
    const R = this.radius(), x = (sx - this.cv.width / 2) / R, y = -(sy - this.cv.height / 2) / R, rr = x * x + y * y;
    if (rr > 1) return null;
    const z = Math.sqrt(1 - rr), la0 = (this.lat * Math.PI) / 180;
    const lat = Math.asin(y * Math.cos(la0) + z * Math.sin(la0));
    const lon = (this.lon * Math.PI) / 180 + Math.atan2(x, z * Math.cos(la0) - y * Math.sin(la0));
    return { lat: (lat * 180) / Math.PI, lon: ((((lon * 180) / Math.PI + 180) % 360) + 360) % 360 - 180 };
  }
  private project(lat: number, lon: number) {
    const la = (lat * Math.PI) / 180, la0 = (this.lat * Math.PI) / 180, dl = ((lon - this.lon) * Math.PI) / 180;
    const cosc = Math.sin(la0) * Math.sin(la) + Math.cos(la0) * Math.cos(la) * Math.cos(dl);
    if (cosc < 0) return null;
    const R = this.radius();
    return { x: this.cv.width / 2 + R * Math.cos(la) * Math.sin(dl), y: this.cv.height / 2 - R * (Math.cos(la0) * Math.sin(la) - Math.sin(la0) * Math.cos(la) * Math.cos(dl)) };
  }

  private choose(lat: number, lon: number) {
    this.pick = { lat, lon };
    this.renderInfo();
  }

  private draw() {
    const cv = this.cv;
    if (!cv.isConnected) { cancelAnimationFrame(this.raf); return; }
    const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio);
    const W = Math.max(64, Math.round(r.width * d)), H = Math.max(64, Math.round(r.height * d));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; this.img = null; }
    if (!this.drag && !this.pick) this.lon += this.spin;
    const c = cv.getContext("2d")!, tex = texture();
    // render at half resolution, then scale up: fast enough to spin every frame
    const S = 2, w = Math.ceil(W / S), h = Math.ceil(H / S);
    if (!this.img || this.img.width !== w) this.img = new ImageData(w, h);
    const D = this.img.data, R = this.radius() / S, cx = w / 2, cy = h / 2;
    const la0 = (this.lat * Math.PI) / 180, sl = Math.sin(la0), cl = Math.cos(la0), lon0 = (this.lon * Math.PI) / 180;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const o = (j * w + i) * 4, x = (i - cx) / R, y = -(j - cy) / R, rr = x * x + y * y;
      if (rr > 1) { D[o + 3] = 0; continue; }
      const z = Math.sqrt(1 - rr);
      const lat = Math.asin(y * cl + z * sl), lon = lon0 + Math.atan2(x, z * cl - y * sl);
      let u = (lon / (2 * Math.PI) + 0.5) % 1; if (u < 0) u += 1;
      const v = 0.5 - lat / Math.PI;
      const ti = (Math.min(tex.h - 1, Math.floor(v * tex.h)) * tex.w + Math.min(tex.w - 1, Math.floor(u * tex.w))) * 4;
      // a soft terminator-free light: brighter in the middle, a blue rim of air at the edge
      const shade = 0.55 + 0.45 * z, rim = Math.pow(1 - z, 3) * 0.6;
      D[o] = tex.px[ti] * shade + 90 * rim; D[o + 1] = tex.px[ti + 1] * shade + 150 * rim; D[o + 2] = tex.px[ti + 2] * shade + 255 * rim; D[o + 3] = 255;
    }
    const tmp = (this as unknown as { tmp?: HTMLCanvasElement }).tmp ?? ((this as unknown as { tmp?: HTMLCanvasElement }).tmp = document.createElement("canvas"));
    tmp.width = w; tmp.height = h; tmp.getContext("2d")!.putImageData(this.img, 0, 0);
    c.clearRect(0, 0, W, H);
    // the air's glow round the edge
    const R0 = this.radius();
    const glow = c.createRadialGradient(W / 2, H / 2, R0 * 0.98, W / 2, H / 2, R0 * 1.08);
    glow.addColorStop(0, "rgba(120,180,255,.35)"); glow.addColorStop(1, "rgba(120,180,255,0)");
    c.fillStyle = glow; c.beginPath(); c.arc(W / 2, H / 2, R0 * 1.08, 0, 7); c.fill();
    c.imageSmoothingEnabled = true; c.drawImage(tmp, 0, 0, W, H);
    // the ten quick picks, and the chosen spot
    c.font = `600 ${Math.round(11 * d)}px 'IBM Plex Sans', sans-serif`; c.textBaseline = "middle";
    for (const l of LOCATIONS) {
      const p = this.project(l.lat, l.lon); if (!p) continue;
      c.fillStyle = "#e8a33c"; c.beginPath(); c.arc(p.x, p.y, 3.5 * d, 0, 7); c.fill();
      c.strokeStyle = "rgba(0,0,0,.7)"; c.lineWidth = 1.2 * d; c.stroke();
      if (this.zoom > 1.6) { c.fillStyle = "rgba(255,244,220,.9)"; c.fillText(l.name, p.x + 7 * d, p.y); }
    }
    if (this.pick) {
      const p = this.project(this.pick.lat, this.pick.lon);
      if (p) { const t = performance.now() / 1000; c.strokeStyle = "#fff4dc"; c.lineWidth = 2 * d; c.beginPath(); c.arc(p.x, p.y, (7 + Math.sin(t * 4) * 1.5) * d, 0, 7); c.stroke(); c.fillStyle = "#fff4dc"; c.beginPath(); c.arc(p.x, p.y, 2.5 * d, 0, 7); c.fill(); }
    }
  }

  private renderInfo() {
    const E = earth();
    if (!this.pick) { this.info.innerHTML = `<p class="hint">Drag to turn the globe, scroll to zoom in, and click anywhere on land to look at it. The orange dots are the ten old places.</p>`; return; }
    const { lat, lon } = this.pick, s = E?.spot(lat, lon), wet = E ? E.isWater(lat, lon) : false;
    if (!s || wet || s.sea) { this.info.innerHTML = `<p class="hint">That's open water. Pick a spot on land.</p>`; return; }
    const id = spotId(lat, lon), L = spotLocation(id);
    if (!L) return;
    const lo = Math.min(...L.tempC), hi = Math.max(...L.tempC), wetD = L.wetDays.reduce((a, b) => a + b, 0);
    const cell = (c: number) => { const k = Math.max(0, Math.min(1, (c + 30) / 60)); return `hsl(${Math.round(230 - k * 230)} 70% ${Math.round(38 + 12 * Math.sin(k * Math.PI))}%)`; };
    const COVER: Record<string, string> = { tree: "woodland", shrub: "scrub", grass: "grassland", crop: "open land", built: "open land", bare: "bare ground", snow: "snow and ice", water: "water", wetland: "wetland", mangrove: "mangrove", moss: "moss and lichen" };
    this.info.innerHTML = `<div class="loc-card globe-card">
      <div class="loc-top"><b>${esc(L.name)}</b></div>
      <div class="loc-where">${L.elevation.toLocaleString("en-US")} m above the sea · ${COVER[s.cover] ?? s.cover} · ${Math.round(s.tree)}% under trees</div>
      <div class="loc-strip" aria-hidden="true">${L.tempC.map((c, i) => `<i style="background:${cell(c)}" title="${"JFMAMJJASOND"[i]} ${c.toFixed(0)} °C"></i>`).join("")}</div>
      <div class="loc-facts"><span>Coldest month ${lo.toFixed(0)} °C</span><span>Warmest ${hi.toFixed(0)} °C</span><span>about ${wetD} wet days a year</span><span>Köppen ${L.koppen}</span></div>
      <p>${esc(L.blurb)}</p>
      <button type="button" class="primary" data-act="startat" data-loc="${id}">Begin here</button></div>`;
  }
}
