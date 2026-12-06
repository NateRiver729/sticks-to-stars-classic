// Detailed, procedurally painted worlds: an equirectangular surface map per body, wrapped onto a lit,
// turning sphere. Each look follows the real body (Earth's continents and clouds, Jupiter's belts and
// Great Red Spot, Mars's dark plains and polar caps, Io's volcanoes, Pluto's heart and so on).
// Maps are made once and cached; spheres are re-rendered only when their size, spin or lighting changes.

type RGB = [number, number, number];
const TAU = Math.PI * 2;

// ---------- noise ----------
function hash3(x: number, y: number, z: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const fade = (t: number) => t * t * (3 - 2 * t);
function vnoise(x: number, y: number, z: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz, s);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), xf), l(c(0, 1, 0), c(1, 1, 0), xf), yf), l(l(c(0, 0, 1), c(1, 0, 1), xf), l(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
}
function fbm(x: number, y: number, z: number, s: number, oct = 5) {
  let a = 0, amp = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { a += vnoise(x * f, y * f, z * f, s + i * 17) * amp; n += amp; amp *= 0.5; f *= 2.03; }
  return a / n;
}
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const ss = (a: number, b: number, t: number) => { const k = clamp01((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const hex = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** A painter gets a point on the unit sphere (x, y, z; y is north) plus latitude/longitude, and returns a colour. */
type Painter = (x: number, y: number, z: number, lat: number, lon: number) => RGB;
interface Look { paint: Painter; atmo?: [number, number, number, number]; clouds?: Painter | null; spinDays: number; tilt?: number; glow?: boolean }

function craters(x: number, y: number, z: number, s: number, scale: number, depth: number) {
  // cellular craters: dark floors, bright rims
  const px = x * scale, py = y * scale, pz = z * scale;
  const xi = Math.floor(px), yi = Math.floor(py), zi = Math.floor(pz);
  let v = 0;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
    const cx = xi + dx, cy = yi + dy, cz = zi + dz;
    if (hash3(cx, cy, cz, s + 5) > 0.45) continue;
    const ox = cx + hash3(cx, cy, cz, s), oy = cy + hash3(cx, cy, cz, s + 1), oz = cz + hash3(cx, cy, cz, s + 2);
    const r = 0.18 + hash3(cx, cy, cz, s + 3) * 0.32;
    const d = Math.hypot(px - ox, py - oy, pz - oz) / r;
    if (d < 1) v -= (1 - d * d) * depth * 0.8; else if (d < 1.25) v += (1 - (d - 1) / 0.25) * depth * 0.5;
  }
  return v;
}

const rocky = (base: RGB, dark: RGB, seed: number, crat = 1, scale = 5): Painter => (x, y, z) => {
  const n = fbm(x * 2.5 + 9, y * 2.5, z * 2.5, seed, 5);
  let c = mix(dark, base, ss(0.3, 0.7, n));
  const k = craters(x, y, z, seed, scale, crat) + craters(x, y, z, seed + 50, scale * 2.6, crat * 0.6);
  c = mix(c, k < 0 ? dark : [255, 255, 255], Math.min(0.55, Math.abs(k)));
  return c;
};

const LOOKS: Record<string, () => Look> = {
  sun: () => ({ spinDays: 25.4, glow: true, paint: (x, y, z) => {
    const g = fbm(x * 18, y * 18, z * 18, 3, 3), sp = fbm(x * 3 + 5, y * 3, z * 3, 9, 3);
    let c = mix([255, 170, 60], [255, 236, 170], g);
    if (sp > 0.72) c = mix(c, [120, 50, 10], ss(0.72, 0.8, sp) * 0.8);
    return c;
  } }),
  mercury: () => ({ spinDays: 58.6, paint: rocky([168, 160, 152], [78, 72, 68], 11, 1.1, 6) }),
  venus: () => ({ spinDays: -243, atmo: [255, 220, 150, 0.5], paint: (x, y, z, lat) => {
    const sw = fbm(x * 2 + Math.sin(lat * 6) * 0.6, y * 6, z * 2, 21, 5);
    return mix([196, 150, 82], [246, 222, 160], ss(0.25, 0.8, sw));
  } }),
  earth: () => ({ spinDays: 0.9973, tilt: 0.41, atmo: [110, 170, 255, 0.55], paint: (x, y, z, lat) => {
    const h = fbm(x * 2.1 + 3, y * 2.1, z * 2.1, 7, 7) + fbm(x * 7, y * 7, z * 7, 8, 3) * 0.1;
    const al = Math.abs(lat);
    if (al > 1.25 + (fbm(x * 4, y * 4, z * 4, 4, 3) - 0.5) * 0.3) return [236, 242, 248];
    if (h < 0.53) { const d = ss(0.35, 0.53, h); return mix([10, 36, 92], [36, 104, 170], d); }
    const dry = fbm(x * 3 + 7, y * 3, z * 3, 15, 4) + (1 - Math.abs(al - 0.45) * 2.4) * 0.25;
    let c: RGB = mix([58, 112, 52], [92, 128, 62], ss(0.53, 0.7, h));
    c = mix(c, [196, 168, 112], ss(0.62, 0.78, dry) * (al < 0.7 ? 1 : 0.3));
    if (h > 0.7) c = mix(c, [120, 110, 100], ss(0.7, 0.8, h));
    if (al > 1.0) c = mix(c, [220, 228, 236], ss(1.0, 1.25, al));
    return c;
  }, clouds: (x, y, z, lat) => {
    const c = fbm(x * 3 + Math.sin(lat * 3), y * 5, z * 3, 31, 5);
    const a = ss(0.52, 0.72, c);
    return [255, 255, a * 230];
  } }),
  moon: () => ({ spinDays: 27.32, paint: (x, y, z) => {
    const mare = fbm(x * 1.3 + 2, y * 1.3, z * 1.3, 41, 4);
    let c = mix([190, 188, 182], [96, 96, 100], ss(0.5, 0.62, mare));
    const k = craters(x, y, z, 42, 5, 1) + craters(x, y, z, 43, 13, 0.6);
    c = mix(c, k < 0 ? [70, 70, 74] : [240, 240, 236], Math.min(0.5, Math.abs(k)));
    return c;
  } }),
  mars: () => ({ spinDays: 1.026, tilt: 0.44, atmo: [230, 150, 110, 0.25], paint: (x, y, z, lat) => {
    const n = fbm(x * 2 + 1, y * 2, z * 2, 51, 6);
    let c = mix([110, 52, 32], [204, 110, 64], ss(0.35, 0.65, n));
    const dark = fbm(x * 1.2 + 5, y * 1.2, z * 1.2, 52, 4);
    c = mix(c, [86, 50, 40], ss(0.58, 0.7, dark) * 0.7);
    // a long canyon system just south of the equator, with ragged edges
    const cy = lat + 0.12 + (fbm(x * 6, y * 6, z * 6, 55, 3) - 0.5) * 0.08, along = Math.cos(Math.atan2(x, z) + 1.2);
    c = mix(c, [74, 36, 26], (1 - ss(0.015, 0.05, Math.abs(cy))) * ss(0.2, 0.6, along) * 0.75);
    const k = craters(x, y, z, 53, 6, 0.6);
    c = mix(c, k < 0 ? [90, 44, 30] : [230, 150, 110], Math.min(0.4, Math.abs(k)));
    if (Math.abs(lat) > 1.3 + (fbm(x * 5, y * 5, z * 5, 54, 3) - 0.5) * 0.25) c = [242, 238, 232];
    return c;
  } }),
  phobos: () => ({ spinDays: 0.319, paint: rocky([120, 106, 96], [60, 52, 48], 61, 1.2, 4) }),
  deimos: () => ({ spinDays: 1.26, paint: rocky([150, 134, 118], [80, 70, 62], 62, 0.8, 4) }),
  ceres: () => ({ spinDays: 0.378, paint: (x, y, z) => { let c = rocky([128, 124, 120], [70, 68, 66], 71, 1, 6)(x, y, z, 0, 0); if (Math.hypot(x - 0.6, y - 0.3, z - 0.74) < 0.08) c = [250, 250, 250]; return c; } }),
  vesta: () => ({ spinDays: 0.223, paint: rocky([160, 150, 136], [86, 78, 70], 72, 1, 5) }),
  psyche: () => ({ spinDays: 0.175, paint: rocky([156, 158, 166], [84, 86, 94], 73, 0.8, 5) }),
  jupiter: () => ({ spinDays: 0.414, atmo: [230, 200, 160, 0.3], paint: (x, y, z, lat, lon) => {
    // belts and zones that shear into eddies, with festoons along their edges
    const t = fbm(x * 3, y * 3, z * 3, 81, 5), t2 = fbm(x * 8 + t * 2, y * 8, z * 8, 83, 4);
    const band = Math.sin(lat * 14 + (t - 0.5) * 3.2 + (t2 - 0.5) * 1.4);
    const zone = Math.sin(lat * 5.5 + 0.6);
    let c = mix([142, 92, 60], [238, 224, 198], ss(-0.6, 0.5, band));
    c = mix(c, [214, 176, 134], ss(0.3, 1, zone) * 0.3);
    c = mix(c, [120, 80, 56], ss(0.55, 0.8, t2) * 0.35 * (1 - ss(0, 0.5, band)));
    c = mix(c, [250, 244, 230], ss(0.68, 0.8, fbm(x * 14, y * 30, z * 14, 82, 3)) * 0.4);
    if (Math.abs(lat) > 1.1) c = mix(c, [130, 120, 120], ss(1.1, 1.4, Math.abs(lat)) * 0.6);
    // the Great Red Spot, 22 degrees south
    const dl = lat + 0.39, dn = Math.atan2(Math.sin(lon - 1.0), Math.cos(lon - 1.0));
    const e = Math.hypot(dn / 0.2, dl / 0.11) + (fbm(x * 20, y * 20, z * 20, 84, 2) - 0.5) * 0.2;
    if (e < 1.35) c = mix(c, e < 0.95 ? mix([200, 96, 62], [170, 74, 50], 1 - e) : [244, 222, 198], (1 - ss(0.75, 1.35, e)) * 0.92);
    return c;
  } }),
  io: () => ({ spinDays: 1.769, paint: (x, y, z) => {
    const n = fbm(x * 3, y * 3, z * 3, 91, 5);
    let c = mix([214, 190, 70], [240, 228, 150], n);
    c = mix(c, [200, 120, 40], ss(0.6, 0.75, fbm(x * 2 + 3, y * 2, z * 2, 92, 4)) * 0.6);
    const v = craters(x, y, z, 93, 7, 1);
    if (v < -0.2) c = mix(c, [40, 26, 18], 0.8); else if (v > 0.15) c = mix(c, [180, 70, 30], 0.5);
    return c;
  } }),
  europa: () => ({ spinDays: 3.55, paint: (x, y, z) => {
    let c: RGB = mix([206, 196, 176], [244, 240, 232], fbm(x * 3, y * 3, z * 3, 101, 4));
    const l1 = Math.abs(fbm(x * 4, y * 4, z * 4, 102, 4) - 0.5), l2 = Math.abs(fbm(x * 7 + 3, y * 7, z * 7, 103, 3) - 0.5);
    if (l1 < 0.015 || l2 < 0.01) c = mix(c, [150, 92, 60], 0.75);
    return c;
  } }),
  ganymede: () => ({ spinDays: 7.15, paint: (x, y, z) => { const base = rocky([170, 160, 148], [92, 84, 76], 111, 0.8, 6)(x, y, z, 0, 0); return mix(base, [70, 64, 58], ss(0.55, 0.65, fbm(x * 1.5, y * 1.5, z * 1.5, 112, 4)) * 0.6); } }),
  callisto: () => ({ spinDays: 16.7, paint: rocky([120, 108, 92], [52, 46, 40], 121, 1.3, 9) }),
  saturn: () => ({ spinDays: 0.444, tilt: 0.47, atmo: [240, 220, 170, 0.25], paint: (x, y, z, lat) => {
    const t = fbm(x * 2, y * 2, z * 2, 131, 3);
    const band = Math.sin(lat * 13 + (t - 0.5) * 1.2);
    let c = mix([196, 164, 110], [240, 222, 176], ss(-0.6, 0.7, band));
    if (lat > 1.3) c = mix(c, [150, 160, 150], ss(1.3, 1.45, lat) * 0.6); // the north polar hexagon region
    return c;
  } }),
  enceladus: () => ({ spinDays: 1.37, paint: (x, y, z, lat) => { let c = rocky([240, 242, 246], [190, 196, 204], 141, 0.4, 6)(x, y, z, 0, 0); if (lat < -1.1 && Math.abs(Math.sin(Math.atan2(x, z) * 4)) < 0.15) c = mix(c, [120, 170, 210], 0.6); return c; } }),
  titan: () => ({ spinDays: 15.95, atmo: [230, 160, 70, 0.7], paint: (x, y, z, lat) => mix([180, 120, 50], [222, 166, 80], ss(0.3, 0.8, fbm(x * 2, y * 5 + lat, z * 2, 151, 4))) }),
  uranus: () => ({ spinDays: -0.718, tilt: 1.7, atmo: [170, 230, 240, 0.35], paint: (x, y, z, lat) => mix([120, 196, 206], [176, 226, 232], ss(-1, 1, Math.sin(lat * 8) * 0.3 + (fbm(x * 2, y * 4, z * 2, 161, 3) - 0.5))) }),
  titania: () => ({ spinDays: 8.7, paint: rocky([170, 160, 154], [90, 84, 80], 171, 1, 6) }),
  neptune: () => ({ spinDays: 0.671, atmo: [90, 140, 255, 0.4], paint: (x, y, z, lat, lon) => {
    let c = mix([34, 70, 170], [76, 124, 222], ss(-0.6, 0.8, Math.sin(lat * 10 + (fbm(x * 3, y * 3, z * 3, 181, 3) - 0.5) * 2)));
    const e = Math.hypot(Math.atan2(Math.sin(lon - 2), Math.cos(lon - 2)) / 0.22, (lat + 0.35) / 0.1);
    if (e < 1) c = mix(c, [16, 30, 90], 1 - e);
    c = mix(c, [236, 244, 255], (1 - ss(0.005, 0.04, Math.abs(lat + 0.55 + (fbm(x * 9, y * 9, z * 9, 183, 2) - 0.5) * 0.05))) * ss(0.5, 0.65, fbm(x * 3, y * 3, z * 3, 182, 3)) * 0.8); // bright methane streaks
    return c;
  } }),
  triton: () => ({ spinDays: 5.88, paint: (x, y, z, lat) => { const base = rocky([214, 190, 180], [150, 130, 124], 191, 0.4, 6)(x, y, z, 0, 0); return lat < -0.3 ? mix(base, [236, 214, 206], 0.6) : base; } }),
  pluto: () => ({ spinDays: 6.39, paint: (x, y, z, lat, lon) => {
    let c = mix([150, 110, 80], [220, 196, 170], ss(0.3, 0.7, fbm(x * 2.5, y * 2.5, z * 2.5, 201, 5)));
    // the dark reddish equatorial band, ragged at its edges
    const band = (1 - ss(0.2, 0.42, Math.abs(lat + 0.1 + (fbm(x * 4, y * 4, z * 4, 202, 3) - 0.5) * 0.25))) * ss(0.1, 0.5, Math.cos(lon + 1.4));
    c = mix(c, [92, 48, 36], band * 0.7);
    const h = Math.hypot(Math.atan2(Math.sin(lon - 0.3), Math.cos(lon - 0.3)) / 0.45, (lat - 0.25) / 0.4); // the bright "heart"
    if (h < 1) c = mix(c, [246, 236, 226], (1 - ss(0.7, 1, h)) * 0.9);
    return c;
  } }),
  charon: () => ({ spinDays: 6.39, paint: (x, y, z, lat) => { const b = rocky([156, 152, 150], [90, 88, 88], 211, 0.6, 5)(x, y, z, 0, 0); return lat > 1.1 ? mix(b, [120, 60, 46], 0.6) : b; } }),
  halley: () => ({ spinDays: 2.2, paint: rocky([70, 64, 58], [32, 28, 26], 221, 0.8, 3) }),
};

const fallback = (color: string): Look => { const c = hex(color); return { spinDays: 1, paint: rocky(c, mix(c, [0, 0, 0], 0.55), 7, 0.8, 5) }; };

interface Map2 { w: number; h: number; surf: Uint8ClampedArray; cloud?: Uint8ClampedArray; look: Look; /** bumped when a sharper map arrives */ v?: number }
const maps = new Map<string, Map2>();

/** the big worlds get a sharp map painted in the background once a quick one is showing */
const SHARP: Record<string, number> = { earth: 2048, jupiter: 1024, saturn: 1024, sun: 1024, mars: 1024 };
let painter: Worker | null | undefined;
function sharpen(id: string, color: string) {
  if (painter === undefined) {
    painter = null;
    try {
      if (typeof Worker !== "undefined") {
        painter = new Worker(new URL("./planetWorker.ts", import.meta.url), { type: "module" });
        painter.onmessage = (e: MessageEvent<{ id: string; w: number; surf: Uint8ClampedArray; cloud?: Uint8ClampedArray }>) => {
          const m = maps.get(e.data.id);
          if (!m) return;
          m.w = e.data.w; m.h = e.data.w / 2; m.surf = e.data.surf; m.cloud = e.data.cloud; m.v = (m.v ?? 0) + 1;
          for (const k of [...spheres.keys()]) if (k.startsWith(e.data.id)) spheres.delete(k);
        };
        painter.onerror = () => { painter = null; };
      }
    } catch { painter = null; }
  }
  painter?.postMessage({ id, color, w: SHARP[id] });
}

function mapFor(id: string, color: string): Map2 {
  let m = maps.get(id);
  if (m) return m;
  const big = id in SHARP;
  m = paintMap(id, color, id === "earth" ? 768 : big ? 512 : 256);
  maps.set(id, m);
  if (big) sharpen(id, color);
  return m;
}
/** paint a world's surface (and clouds) into an equirectangular map w pixels wide */
export function paintMap(id: string, color: string, w: number): Map2 {
  const look = (LOOKS[id] ?? (() => fallback(color)))();
  const h = w / 2;
  const surf = new Uint8ClampedArray(w * h * 3), cloud = look.clouds ? new Uint8ClampedArray(w * h) : undefined;
  for (let j = 0; j < h; j++) {
    const lat = Math.PI / 2 - ((j + 0.5) / h) * Math.PI, cl = Math.cos(lat), y = Math.sin(lat);
    for (let i = 0; i < w; i++) {
      const lon = ((i + 0.5) / w) * TAU - Math.PI, x = cl * Math.sin(lon), z = cl * Math.cos(lon);
      const c = look.paint(x, y, z, lat, lon), k = (j * w + i) * 3;
      surf[k] = c[0]; surf[k + 1] = c[1]; surf[k + 2] = c[2];
      if (cloud) cloud[j * w + i] = look.clouds!(x, y, z, lat, lon)[2];
    }
  }
  return { w, h, surf, cloud, look };
}

interface Cached { cv: HTMLCanvasElement; key: string; at: number }
const spheres = new Map<string, Cached>();

/**
 * Draw a detailed world centred on (x, y) with radius r (device pixels). `light` is the screen-space angle
 * towards the Sun; `ms` is the date, so each world turns at its real rate (seen from above the ecliptic,
 * the spin is shown as the map sliding across the disc).
 */
// ---------- the GPU path ----------
// Spheres drawn by a fragment shader every frame, so a globe turns smoothly at the screen's own refresh rate.
// Falls back to the CPU renderer below where WebGL2 isn't available.
const VS = `#version 300 es
in vec2 p; out vec2 n; void main() { n = p; gl_Position = vec4(p, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float;
in vec2 n; out vec4 o;
uniform sampler2D tex; uniform float spin, night, emissive, hasCloud, cloudShift, spec; uniform vec3 L; uniform vec2 tilt; uniform vec3 rim;
void main() {
  vec2 q2 = vec2(n.x, -n.y); float q = dot(q2, q2);
  if (q > 1.0) { o = vec4(0.0); return; }
  float nz = sqrt(1.0 - q);
  float ty = -q2.y * tilt.x + nz * tilt.y, tz = nz * tilt.x + q2.y * tilt.y;
  float lat = asin(clamp(ty, -1.0, 1.0));
  float u = fract(atan(q2.x, tz) / 6.2831853 + 0.5 + spin), v = 0.5 - lat / 3.14159265;
  vec3 col = texture(tex, vec2(u, v)).rgb;
  if (hasCloud > 0.5) { float a = texture(tex, vec2(fract(u + cloudShift), v)).a; col = mix(col, vec3(0.98, 0.99, 1.0), a); }
  float lit;
  if (emissive > 0.5) lit = 0.55 + 0.45 * sqrt(nz);
  else {
    float dd = dot(vec3(q2, nz), L);
    lit = night + (1.0 - night) * smoothstep(-0.08, 0.35, dd);
    lit *= 0.82 + 0.18 * nz;
    // sunlight glinting off open water
    if (spec > 0.0) { float water = smoothstep(0.05, 0.25, col.b - max(col.r, col.g)); vec3 h = normalize(L + vec3(0.0, 0.0, 1.0)); col += spec * water * pow(max(0.0, dot(vec3(q2, nz), h)), 60.0) * vec3(1.0, 0.95, 0.85); }
  }
  float a = q > 0.97 ? clamp((1.0 - q) / 0.03, 0.0, 1.0) : 1.0;
  col *= lit;
  // air scatters sunlight at the limb: a thin bright rim on the day side
  if (emissive < 0.5) col += rim * pow(1.0 - nz, 2.5) * smoothstep(-0.2, 0.6, dot(vec3(q2, nz), L));
  o = vec4(col * a, a);
}`;
let gl: WebGL2RenderingContext | null | undefined, glCanvas: HTMLCanvasElement, glProg: WebGLProgram, glU: Record<string, WebGLUniformLocation | null> = {};
const glTex = new WeakMap<Map2, { t: WebGLTexture; v: number }>();
function glInit() {
  if (gl !== undefined) return gl;
  gl = null;
  try {
    if (typeof document === "undefined") return null;
    glCanvas = document.createElement("canvas");
    const g = glCanvas.getContext("webgl2", { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    if (!g) return null;
    const sh = (type: number, src: string) => { const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) ?? "shader"); return s; };
    const pr = g.createProgram()!;
    g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error("link");
    g.useProgram(pr);
    const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    for (const k of ["tex", "spin", "night", "emissive", "hasCloud", "cloudShift", "spec", "L", "tilt", "rim"]) glU[k] = g.getUniformLocation(pr, k);
    glProg = pr; gl = g;
  } catch { gl = null; }
  return gl;
}
function textureFor(g: WebGL2RenderingContext, m: Map2) {
  const had = glTex.get(m);
  if (had && had.v === (m.v ?? 0)) return had.t;
  if (had) g.deleteTexture(had.t);
  let t: WebGLTexture;
  const px = new Uint8Array(m.w * m.h * 4);
  for (let i = 0; i < m.w * m.h; i++) { px[i * 4] = m.surf[i * 3]; px[i * 4 + 1] = m.surf[i * 3 + 1]; px[i * 4 + 2] = m.surf[i * 3 + 2]; px[i * 4 + 3] = m.cloud ? m.cloud[i] : 0; }
  t = g.createTexture()!;
  g.bindTexture(g.TEXTURE_2D, t);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, m.w, m.h, 0, g.RGBA, g.UNSIGNED_BYTE, px);
  g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  glTex.set(m, { t, v: m.v ?? 0 });
  return t;
}
/** draw a globe with the GPU; false if it can't */
function drawGL(c: CanvasRenderingContext2D, m: Map2, id: string, x: number, y: number, r: number, light: number, spin: number, night: number) {
  const g = glInit();
  if (!g) return false;
  const scale = Math.abs(c.getTransform().a) || 1;
  const size = Math.min(2048, Math.max(8, Math.ceil(r * 2 * scale)));
  if (glCanvas.width !== size) { glCanvas.width = size; glCanvas.height = size; }
  g.viewport(0, 0, size, size);
  g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
  g.useProgram(glProg);
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, textureFor(g, m)); g.uniform1i(glU.tex, 0);
  const tilt = m.look.tilt ?? 0;
  const lx = Math.cos(light) * 0.92, ly = Math.sin(light) * 0.92, lz = 0.38, ll = Math.hypot(lx, ly, lz);
  g.uniform1f(glU.spin, spin); g.uniform1f(glU.night, night); g.uniform1f(glU.emissive, id === "sun" ? 1 : 0);
  g.uniform1f(glU.hasCloud, m.cloud ? 1 : 0); g.uniform1f(glU.cloudShift, spin * 0.15);
  g.uniform1f(glU.spec, id === "earth" ? 0.35 : 0);
  const at = m.look.atmo; g.uniform3f(glU.rim, at ? (at[0] / 255) * at[3] * 0.9 : 0, at ? (at[1] / 255) * at[3] * 0.9 : 0, at ? (at[2] / 255) * at[3] * 0.9 : 0);
  g.uniform3f(glU.L, lx / ll, ly / ll, lz / ll); g.uniform2f(glU.tilt, Math.cos(tilt * 0.35), Math.sin(tilt * 0.35));
  g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
  c.drawImage(glCanvas, x - r, y - r, r * 2, r * 2);
  return true;
}

export function drawWorld(c: CanvasRenderingContext2D, id: string, color: string, x: number, y: number, r: number, light: number, ms: number, opts: { night?: number; minRefreshMs?: number; slot?: string } = {}) {
  const m = mapFor(id, color);
  const size = Math.min(640, Math.max(8, Math.ceil(r * 2)));
  const spin = m.look.spinDays ? ((ms / 86_400_000) / m.look.spinDays) % 1 : 0;
  const key = `${size}|${Math.round(((spin + 1) % 1) * 720)}|${Math.round(light * 40)}`;
  const atmo0 = m.look.atmo;
  if (r > 2 && glInit()) {
    if (atmo0 && r > 3) {
      const g = c.createRadialGradient(x, y, r * 0.92, x, y, r * 1.18);
      g.addColorStop(0, `rgba(${atmo0[0]},${atmo0[1]},${atmo0[2]},${atmo0[3]})`); g.addColorStop(1, `rgba(${atmo0[0]},${atmo0[1]},${atmo0[2]},0)`);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.18, 0, TAU); c.fill();
    }
    drawGL(c, m, id, x, y, r, light, (spin + 1) % 1, opts.night ?? 0.05);
    return;
  }
  const sk = id + (opts.slot ?? "");
  let ch = spheres.get(sk);
  const now = performance.now();
  if (!ch || (ch.key !== key && now - ch.at > (opts.minRefreshMs ?? 60))) {
    const cv = ch?.cv ?? document.createElement("canvas");
    renderSphere(cv, m, size, (spin + 1) % 1, light, id === "sun", opts.night ?? 0.05);
    ch = { cv, key, at: now };
    spheres.set(sk, ch);
  }
  const atmo = m.look.atmo;
  if (atmo && r > 3) {
    const g = c.createRadialGradient(x, y, r * 0.92, x, y, r * 1.18);
    g.addColorStop(0, `rgba(${atmo[0]},${atmo[1]},${atmo[2]},${atmo[3]})`); g.addColorStop(1, `rgba(${atmo[0]},${atmo[1]},${atmo[2]},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 1.18, 0, TAU); c.fill();
  }
  c.drawImage(ch.cv, x - r, y - r, r * 2, r * 2);
}

function renderSphere(cv: HTMLCanvasElement, m: Map2, size: number, spin: number, light: number, emissive: boolean, night: number) {
  if (cv.width !== size) { cv.width = size; cv.height = size; }
  const c = cv.getContext("2d")!;
  const img = c.createImageData(size, size), d = img.data;
  const R = size / 2, tilt = m.look.tilt ?? 0, ct = Math.cos(tilt * 0.35), st = Math.sin(tilt * 0.35);
  // light mostly from the side, a little from the viewer so the lit crescent reads well
  const lx = Math.cos(light) * 0.92, ly = Math.sin(light) * 0.92, lz = 0.38;
  const ll = Math.hypot(lx, ly, lz), Lx = lx / ll, Ly = ly / ll, Lz = lz / ll;
  const { w, h, surf, cloud } = m;
  const cloudShift = spin * 0.15; // clouds drift a little against the ground
  for (let j = 0; j < size; j++) {
    const ny = (j + 0.5 - R) / R;
    for (let i = 0; i < size; i++) {
      const nx = (i + 0.5 - R) / R, q = nx * nx + ny * ny;
      const o = (j * size + i) * 4;
      if (q > 1) { d[o + 3] = 0; continue; }
      const nz = Math.sqrt(1 - q);
      // view as if from slightly above the ecliptic: tilt the globe a touch so poles show
      const ty = -ny * ct + nz * st, tz = nz * ct + ny * st;
      const lat = Math.asin(Math.max(-1, Math.min(1, ty)));
      let u = (Math.atan2(nx, tz) / TAU + 0.5 + spin) % 1; if (u < 0) u += 1;
      const v = 0.5 - lat / Math.PI;
      // bilinear sampling so big globes stay smooth
      const fu = u * w - 0.5, fv = Math.max(0, Math.min(h - 1.001, v * h - 0.5));
      const i0 = Math.floor(fu), j0 = Math.floor(fv), tu = fu - i0, tv = fv - j0;
      const ia = ((i0 % w) + w) % w, ib = (ia + 1) % w, jb = Math.min(h - 1, j0 + 1);
      const k00 = (j0 * w + ia) * 3, k10 = (j0 * w + ib) * 3, k01 = (jb * w + ia) * 3, k11 = (jb * w + ib) * 3;
      const w00 = (1 - tu) * (1 - tv), w10 = tu * (1 - tv), w01 = (1 - tu) * tv, w11 = tu * tv;
      let r = surf[k00] * w00 + surf[k10] * w10 + surf[k01] * w01 + surf[k11] * w11;
      let g = surf[k00 + 1] * w00 + surf[k10 + 1] * w10 + surf[k01 + 1] * w01 + surf[k11 + 1] * w11;
      let b = surf[k00 + 2] * w00 + surf[k10 + 2] * w10 + surf[k01 + 2] * w01 + surf[k11 + 2] * w11;
      const jj = j0;
      if (cloud) {
        const fc = ((u + cloudShift) % 1) * w, c0 = Math.floor(fc) % w, c1 = (c0 + 1) % w, tc = fc - Math.floor(fc);
        const a = ((cloud[jj * w + c0] * (1 - tc) + cloud[jj * w + c1] * tc) * (1 - tv) + (cloud[jb * w + c0] * (1 - tc) + cloud[jb * w + c1] * tc) * tv) / 255;
        r += (250 - r) * a; g += (252 - g) * a; b += (255 - b) * a;
      }
      let lit: number;
      if (emissive) lit = 0.55 + 0.45 * Math.pow(nz, 0.5); // limb darkening
      else {
        const dd = nx * Lx + ny * Ly + nz * Lz; // screen y points down, as does the light angle
        lit = night + (1 - night) * ss(-0.08, 0.35, dd);
        lit *= 0.82 + 0.18 * nz; // a little limb darkening
      }
      d[o] = r * lit; d[o + 1] = g * lit; d[o + 2] = b * lit;
      // soft anti-aliased edge
      d[o + 3] = q > 0.97 ? 255 * clamp01((1 - q) / 0.03) : 255;
    }
  }
  c.putImageData(img, 0, 0);
}

/** Saturn-style rings: call with `front` false before the planet and true after it. */
export function drawRings(c: CanvasRenderingContext2D, x: number, y: number, r: number, tilt = -0.35, front = false, open = 0.34) {
  const bands: [number, number, string][] = [
    [1.24, 1.52, "rgba(150,130,100,.25)"], // C ring
    [1.53, 1.95, "rgba(226,206,160,.85)"], // B ring
    [1.95, 2.03, "rgba(30,26,22,.15)"],    // Cassini division
    [2.03, 2.27, "rgba(210,190,150,.7)"],  // A ring
    [2.31, 2.33, "rgba(220,210,190,.5)"],  // F ring
  ];
  c.save();
  c.translate(x, y); c.rotate(tilt); c.scale(1, open);
  c.beginPath();
  if (front) c.rect(-r * 3, 0, r * 6, r * 3); else c.rect(-r * 3, -r * 3, r * 6, r * 3);
  c.clip();
  for (const [a, b, col] of bands) {
    c.strokeStyle = col; c.lineWidth = (b - a) * r; c.beginPath(); c.arc(0, 0, ((a + b) / 2) * r, 0, TAU); c.stroke();
  }
  c.restore();
}

/** Thin faint rings for Jupiter, Uranus and Neptune. */
export function drawFaintRing(c: CanvasRenderingContext2D, x: number, y: number, r: number, k: number, tilt: number, open: number, col: string) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(1, open);
  c.strokeStyle = col; c.lineWidth = Math.max(0.5, r * 0.04); c.beginPath(); c.arc(0, 0, r * k, 0, TAU); c.stroke();
  c.restore();
}

/** Pre-build the surface maps for a list of bodies in idle time so the first zoom-in doesn't stutter. */
export function warmMaps(list: { id: string; color: string }[]) {
  const todo = [...list];
  const step = () => { const b = todo.shift(); if (!b) return; mapFor(b.id, b.color); setTimeout(step, 30); };
  setTimeout(step, 500);
}
