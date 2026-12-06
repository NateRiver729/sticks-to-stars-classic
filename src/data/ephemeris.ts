// Real positions for the solar system at any date.
// Planets and Pluto: JPL "Approximate Positions of the Planets", Table 1 (Keplerian elements and rates,
//   valid 1800–2050 AD, E. M. Standish, JPL/Caltech). https://ssd.jpl.nasa.gov/planets/approx_pos.html
// Asteroids and Halley: osculating elements from the JPL Small-Body Database (rounded), propagated as
//   two-body orbits from their time of perihelion. https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html
// Moons: semi-major axes and periods from JPL planetary satellite mean elements
//   (https://ssd.jpl.nasa.gov/sats/elem/), drawn as circles in the ecliptic. The Moon's longitude uses the
//   standard low-precision lunar series (mean longitude, anomaly and elongation terms).
// Radii: NASA planetary fact sheets (https://nssdc.gsfc.nasa.gov/planetary/factsheet/).
// Everything here is in kilometres, days and degrees. No DOM.

export const AU_KM = 149_597_870.7;
export const LIGHT_KM_S = 299_792.458;
const RAD = Math.PI / 180;
export const J2000_MS = Date.UTC(2000, 0, 1, 12);
export const daysSinceJ2000 = (ms: number) => (ms - J2000_MS) / 86_400_000;

/** [a AU, e, I deg, L deg, long. perihelion deg, long. node deg] and the same per Julian century */
type Elems = [number, number, number, number, number, number];
export const PLANET_ELEMENTS: Record<string, [Elems, Elems]> = {
  mercury: [[0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  venus: [[0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255], [0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418]],
  earth: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]],
  mars: [[1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  jupiter: [[5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  saturn: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  uranus: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  neptune: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
  pluto: [[39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684], [-0.00031596, 0.0000517, 0.00004818, 145.20780515, -0.04062942, -0.01183482]],
};

/** a AU, e, i, node, arg. perihelion (deg), time of perihelion (UTC ms) */
export interface SmallBody { a: number; e: number; i: number; node: number; peri: number; tp: number }
export const SMALL_BODIES: Record<string, SmallBody> = {
  ceres: { a: 2.7675, e: 0.0785, i: 10.59, node: 80.27, peri: 73.6, tp: Date.UTC(2022, 11, 7) },
  vesta: { a: 2.3615, e: 0.0887, i: 7.14, node: 103.8, peri: 151.2, tp: Date.UTC(2021, 11, 26) },
  psyche: { a: 2.9240, e: 0.1340, i: 3.10, node: 150.0, peri: 229.3, tp: Date.UTC(2022, 4, 13) },
  halley: { a: 17.834, e: 0.96714, i: 162.26, node: 58.42, peri: 111.33, tp: Date.UTC(1986, 1, 9, 11) },
};

/** semi-major axis km, period days (negative = retrograde), phase at J2000 deg */
export const MOONS: Record<string, { a: number; p: number; ph: number }> = {
  moon: { a: 384_400, p: 27.321661, ph: 0 },
  phobos: { a: 9_376, p: 0.31891, ph: 35 },
  deimos: { a: 23_463, p: 1.26244, ph: 190 },
  io: { a: 421_700, p: 1.769138, ph: 106 },
  europa: { a: 671_034, p: 3.551181, ph: 176 },
  ganymede: { a: 1_070_412, p: 7.154553, ph: 121 },
  callisto: { a: 1_882_709, p: 16.689018, ph: 85 },
  enceladus: { a: 237_948, p: 1.370218, ph: 200 },
  titan: { a: 1_221_870, p: 15.945421, ph: 164 },
  titania: { a: 435_910, p: 8.706234, ph: 30 },
  triton: { a: 354_759, p: -5.876854, ph: 260 },
  charon: { a: 19_591, p: 6.38723, ph: 120 },
};

/** mean radius in km */
export const RADIUS_KM: Record<string, number> = {
  sun: 695_700, mercury: 2_439.7, venus: 6_051.8, earth: 6_371, moon: 1_737.4, mars: 3_389.5, phobos: 11.1, deimos: 6.2,
  ceres: 469.7, vesta: 262.7, psyche: 111, jupiter: 69_911, io: 1_821.6, europa: 1_560.8, ganymede: 2_634.1, callisto: 2_410.3,
  saturn: 58_232, enceladus: 252.1, titan: 2_574.7, uranus: 25_362, titania: 788.4, neptune: 24_622, triton: 1_353.4,
  pluto: 1_188.3, charon: 606, halley: 5.5,
};

export interface Vec { x: number; y: number; z: number }

function kepler(M: number, e: number) {
  let E = e < 0.8 ? M : Math.PI;
  for (let k = 0; k < 30; k++) {
    const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= d;
    if (Math.abs(d) < 1e-12) break;
  }
  return E;
}

/** Heliocentric ecliptic position (km) from elements. M in radians. */
function fromElements(a: number, e: number, i: number, node: number, peri: number, M: number): Vec {
  const E = kepler(M, e);
  const xv = a * (Math.cos(E) - e), yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(peri * RAD), sw = Math.sin(peri * RAD), cO = Math.cos(node * RAD), sO = Math.sin(node * RAD), ci = Math.cos(i * RAD), si = Math.sin(i * RAD);
  const x = (cw * cO - sw * sO * ci) * xv + (-sw * cO - cw * sO * ci) * yv;
  const y = (cw * sO + sw * cO * ci) * xv + (-sw * sO + cw * cO * ci) * yv;
  const z = sw * si * xv + cw * si * yv;
  return { x: x * AU_KM, y: y * AU_KM, z: z * AU_KM };
}

function planetElems(id: string, ms: number) {
  const [e0, r] = PLANET_ELEMENTS[id];
  const T = daysSinceJ2000(ms) / 36525;
  const v = e0.map((x, k) => x + r[k] * T);
  const [a, e, I, L, wbar, node] = v;
  const M = ((L - wbar) % 360) * RAD;
  return { a, e, I, node, peri: wbar - node, M };
}

/** Sun-centred position of a planet, dwarf planet, asteroid or comet, in km. */
export function helio(id: string, ms: number): Vec | null {
  if (PLANET_ELEMENTS[id]) { const p = planetElems(id, ms); return fromElements(p.a, p.e, p.I, p.node, p.peri, p.M); }
  const s = SMALL_BODIES[id];
  if (s) {
    const n = (2 * Math.PI) / (365.25 * Math.pow(s.a, 1.5)); // rad per day
    const M = n * ((ms - s.tp) / 86_400_000);
    return fromElements(s.a, s.e, s.i, s.node, s.peri, M);
  }
  return null;
}

/** Offset of a moon from its planet, km, in the ecliptic plane. */
export function moonOffset(id: string, ms: number): Vec | null {
  const m = MOONS[id];
  if (!m) return null;
  const d = daysSinceJ2000(ms);
  let lon: number;
  if (id === "moon") {
    // low-precision lunar longitude: good to about a degree
    const L = 218.316 + 13.176396 * d, Mm = (134.963 + 13.064993 * d) * RAD, D = (297.85 + 12.190749 * d) * RAD, Ms = (357.529 + 0.98560028 * d) * RAD;
    lon = (L + 6.289 * Math.sin(Mm) + 1.274 * Math.sin(2 * D - Mm) + 0.658 * Math.sin(2 * D) - 0.186 * Math.sin(Ms)) * RAD;
  } else lon = (m.ph + (360 * d) / m.p) * RAD;
  return { x: Math.cos(lon) * m.a, y: Math.sin(lon) * m.a, z: 0 };
}

/** Points along a body's orbit (km, heliocentric) for drawing. */
export function orbitPath(id: string, ms: number, n = 256): Vec[] {
  let a: number, e: number, i: number, node: number, peri: number;
  if (PLANET_ELEMENTS[id]) ({ a, e, I: i, node, peri } = planetElems(id, ms));
  else if (SMALL_BODIES[id]) ({ a, e, i, node, peri } = SMALL_BODIES[id]);
  else return [];
  const pts: Vec[] = [];
  for (let k = 0; k <= n; k++) {
    // sample by eccentric anomaly so long thin orbits stay smooth near perihelion
    const E = (k / n) * 2 * Math.PI, M = E - e * Math.sin(E);
    pts.push(fromElements(a, e, i, node, peri, M));
  }
  return pts;
}

export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
