// The soundtrack catalog. Every track is a recipe (key, mode, tempo, instruments, seed) that the
// music engine performs live, so each one plays out a little differently every time.
// There is music for each situation, for each era and for each season.

export type Situation = "menu" | "day" | "night" | "building" | "research" | "danger" | "launch" | "space" | "moon" | "dawn" | "rain" | "dusk" | "explore" | "snow" | "storm" | "lament" | "works" | "harvest";
export const SITUATIONS: Situation[] = ["menu", "day", "night", "building", "research", "danger", "launch", "space", "moon", "dawn", "rain", "dusk", "explore", "snow", "storm", "lament", "works", "harvest"];
export const SITUATION_NAME: Record<Situation, string> = {
  menu: "Main menu", day: "Daytime", night: "Night", building: "Building", research: "Research",
  danger: "Danger", launch: "Launch", space: "Space", moon: "The Moon", dawn: "Dawn", rain: "Rain", dusk: "Dusk", explore: "Into the unknown", snow: "Snowfall", storm: "Storm", lament: "Lament", works: "The works", harvest: "Harvest",
};
/** instruments some situations always use, whatever the era: soft and close for rain and first light */
export const SITUATION_BAND: Partial<Record<Situation, Partial<Band>>> = {
  rain: { lead: "piano", pad: "strings", sparkle: "harp", bass: "cello" },
  dawn: { lead: "flute", pad: "glass", sparkle: "harp" },
  night: { sparkle: "glass" },
  menu: { sparkle: "harp" },
  dusk: { lead: "cello", pad: "strings", sparkle: "glass" },
  explore: { sparkle: "kalimba" },
  snow: { lead: "glass", pad: "strings", sparkle: "harp", bass: "cello" },
  storm: { pad: "strings", bass: "cello" },
  lament: { lead: "cello", pad: "strings", sparkle: "glass", bass: "none" },
  works: { perc: "forge", bass: "cello" },
  harvest: { lead: "fiddle", perc: "harvest", sparkle: "pluck" },
};

/** The instruments for each era, from stone-age flutes to synths. */
export interface Band { pad: string; lead: string; bass: string; arp?: string; perc: string; sparkle?: string }
export const ERA_BANDS: Band[] = [
  { pad: "drone", lead: "flute", bass: "none", perc: "tribal", sparkle: "kalimba" },        // Survival
  { pad: "choir", lead: "pluck", bass: "bass", perc: "frame", sparkle: "kalimba" },         // Settlement
  { pad: "choir", lead: "bell", bass: "bass", perc: "frame", sparkle: "marimba" },          // Metal
  { pad: "strings", lead: "piano", bass: "bass", perc: "brushes", sparkle: "bell" },        // Industry
  { pad: "strings", lead: "brass", bass: "bass", perc: "orchestral", sparkle: "bell" },     // Petroleum
  { pad: "organ", lead: "epiano", bass: "sub", perc: "kit", sparkle: "bell" },              // Electric
  { pad: "pad", lead: "lead", bass: "sub", arp: "arp", perc: "machine", sparkle: "bell" },  // Information
  { pad: "pad", lead: "bell", bass: "sub", arp: "arp", perc: "minimal", sparkle: "bell" },  // Orbital
  { pad: "pad", lead: "strings", bass: "sub", arp: "arp", perc: "pulse", sparkle: "bell" }, // Interplanetary
];
/** v0.73: before the Industry era, each starting place plays its own instruments */
export const REGION_BAND: Record<string, Partial<Band>> = {
  andes: { lead: "panflute", sparkle: "harp" }, kyoto: { lead: "shakuhachi", sparkle: "koto" }, outback: { pad: "didgeridoo", sparkle: "pluck" },
  rift: { lead: "kalimba", sparkle: "marimba" }, nile: { lead: "ney", sparkle: "harp" }, amazon: { lead: "panflute", sparkle: "marimba" },
  taiga: { sparkle: "jawharp" }, aegean: { sparkle: "harp" }, plains: { lead: "flute" },
};
export const ERA_STYLE = ["Stone age", "Settlement", "Metal age", "Industry", "Petroleum", "Electric", "Information", "Orbital", "Interplanetary"];

export const MODES: Record<string, number[]> = {
  ionian: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
  pentMajor: [0, 2, 4, 7, 9], pentMinor: [0, 3, 5, 7, 10],
};
const SEASON_MODES = [["lydian", "ionian", "pentMajor"], ["ionian", "mixolydian", "pentMajor"], ["dorian", "mixolydian", "aeolian"], ["aeolian", "dorian", "pentMinor"]];
const SITUATION_MODES: Partial<Record<Situation, string[]>> = {
  danger: ["phrygian", "aeolian"], night: ["pentMinor", "dorian", "pentMajor"], launch: ["lydian", "mixolydian"],
  space: ["lydian", "pentMajor", "dorian"], moon: ["pentMinor", "dorian"], menu: ["dorian", "lydian"],
  dawn: ["lydian", "pentMajor", "ionian"], rain: ["dorian", "aeolian", "pentMinor"],
  dusk: ["mixolydian", "dorian", "pentMinor"], explore: ["dorian", "lydian", "mixolydian"],
  snow: ["lydian", "pentMajor", "dorian"], storm: ["phrygian", "aeolian", "dorian"], lament: ["aeolian", "dorian"], works: ["dorian", "mixolydian", "aeolian"], harvest: ["ionian", "mixolydian", "pentMajor"],
};
const BASE_TEMPO: Record<Situation, number> = { menu: 80, day: 92, night: 64, building: 108, research: 82, danger: 132, launch: 116, space: 54, moon: 60, dawn: 70, rain: 66, dusk: 68, explore: 84, snow: 62, storm: 120, lament: 56, works: 112, harvest: 118 };
const SEASON_TEMPO = [2, 6, -2, -8];
export const PROGRESSIONS = [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 4], [5, 3, 0, 4], [0, 2, 5, 4], [0, 3, 0, 4], [0, 6, 5, 4], [0, 4, 2, 3], [3, 4, 0, 0], [0, 1, 3, 4]];

export interface Track {
  id: string;
  name: string;
  situation: Situation;
  era: number;
  /** 0 spring … 3 winter, or -1 for any season */
  season: number;
  seed: number;
  tempo: number;
  /** semitones above A2 */
  root: number;
  mode: string;
  prog: number[];
  /** 0..1 how busy the arrangement is */
  density: number;
}

const ERA_WORDS = [["Ember", "Flint", "Hearth", "Kindling"], ["Thatch", "Clay", "Millstone", "Furrow"], ["Bronze", "Anvil", "Forge", "Copper"], ["Steam", "Ironworks", "Boiler", "Piston"], ["Derrick", "Refinery", "Pipeline", "Crude"], ["Dynamo", "Filament", "Current", "Wire"], ["Circuit", "Signal", "Silicon", "Relay"], ["Orbit", "Apogee", "Satellite", "Capsule"], ["Voyager", "Perihelion", "Transfer", "Horizon"]];
const SEASON_WORDS = [["Thaw", "Bloom", "April", "Green"], ["Sunlit", "Haze", "Long Day", "Golden"], ["Amber", "Harvest", "Mist", "Falling Leaf"], ["Frost", "Snowfall", "Hearthlight", "Deep Cold"]];
const SIT_WORDS: Record<Situation, string[]> = {
  menu: ["Theme", "Overture", "Prelude"], day: ["Song", "Morning", "Fields", "Walk"], night: ["Nocturne", "Lullaby", "Starlight", "Embers"],
  building: ["Work Song", "Rhythm", "Raising", "Hammers"], research: ["Study", "Inquiry", "Lantern", "Notebook"],
  danger: ["Alarm", "Storm Front", "Peril", "Warning"], launch: ["Ignition", "Ascent", "Liftoff", "Countdown"],
  space: ["Drift", "Weightless", "Long Fall", "Silence"], moon: ["Regolith", "Sea of Tranquility", "Earthrise", "Low Gravity"],
  dawn: ["First Light", "Daybreak", "Cockcrow", "Waking"], rain: ["Rain", "Puddles", "Under the Eaves", "Grey Morning", "Drizzle"],
  dusk: ["Dusk", "Long Shadows", "Homeward", "Last Light"], explore: ["Far Country", "Over the Ridge", "Unmapped", "The Edge of Seeing", "Wayfarer"],
  snow: ["Snowfall", "White Silence", "Drifts", "Breath in the Air", "Footprints"], storm: ["Squall", "Thunderhead", "Gale", "Downpour", "Lightning"],
  lament: ["Lament", "Remembrance", "Cairn", "Empty Place", "Farewell"],
  works: ["Works", "Shift", "Furnace Light", "Foundry", "Hammer and Tongs", "Day Wage"], harvest: ["Harvest Home", "Sheaves", "Reaping", "Gleaning", "Last Load"],
};

function rng(seed: number) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }
const pick = <T>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];

function make(situation: Situation, era: number, season: number, variant: number): Track {
  const seed = (SITUATIONS.indexOf(situation) * 1000 + era * 50 + (season + 1) * 7 + variant * 3 + 11) * 2654435761 >>> 0;
  const r = rng(seed);
  const mode = pick(r, SITUATION_MODES[situation] ?? SEASON_MODES[Math.max(0, season)]);
  const tempo = Math.round(BASE_TEMPO[situation] + era * 2 + (season >= 0 ? SEASON_TEMPO[season] : 0) + (r() - 0.5) * 10);
  const root = Math.floor(r() * 12) - 2;
  const prog = pick(r, PROGRESSIONS);
  const density = Math.min(1, Math.max(0.15, { night: 0.3, space: 0.2, moon: 0.25, research: 0.5, day: 0.6, menu: 0.55, building: 0.8, danger: 0.9, launch: 0.85, dawn: 0.35, rain: 0.35, dusk: 0.35, explore: 0.5, snow: 0.3, storm: 0.9, lament: 0.25, works: 0.8, harvest: 0.75 }[situation] + (season === 1 ? 0.1 : season === 3 ? -0.1 : 0) + (r() - 0.5) * 0.15));
  const words = [season >= 0 ? pick(r, SEASON_WORDS[season]) : "", situation === "space" || situation === "moon" || situation === "menu" ? "" : pick(r, ERA_WORDS[era]), pick(r, SIT_WORDS[situation])].filter(Boolean);
  const name = situation === "menu" && variant === 0 ? "Sticks to Stars (Main Theme)" : words.join(" ");
  return { id: `${situation}-${era}-${season}-${variant}`, name, situation, era, season, seed, tempo, root, mode, prog, density };
}

export function buildCatalog(): Track[] {
  const out: Track[] = [];
  for (const sit of ["day", "night", "building", "research"] as Situation[])
    for (let era = 0; era < ERA_BANDS.length; era++) for (let season = 0; season < 4; season++) for (let v = 0; v < (sit === "day" || sit === "night" ? 3 : 2); v++) out.push(make(sit, era, season, v));
  // first light and rainy days: one for each season, two styles per era
  for (const sit of ["dawn", "rain", "dusk"] as Situation[])
    for (let era = 0; era < ERA_BANDS.length; era++) for (let season = 0; season < 4; season++) out.push(make(sit, era, season, 0));
  // v0.42+: wandering music for when the screen is mostly land nobody has seen, early eras most of all
  for (let era = 0; era < ERA_BANDS.length; era++) for (let season = 0; season < 4; season++) for (let v = 0; v < (era < 3 ? 2 : 1); v++) out.push(make("explore", era, season, v));
  // v0.61: snow days in winter, storms and laments for the lost, in every era
  for (let era = 0; era < ERA_BANDS.length; era++) { for (let v = 0; v < 2; v++) out.push(make("snow", era, 3, v)); out.push(make("storm", era, -1, 0)); out.push(make("lament", era, -1, 0)); }
  // v0.84: music of the works once there is industry to hear, and a harvest dance in summer and autumn
  for (let era = 2; era < ERA_BANDS.length; era++) for (let v = 0; v < 2; v++) out.push(make("works", era, -1, v));
  for (let era = 0; era < ERA_BANDS.length; era++) for (const season of [1, 2]) out.push(make("harvest", era, season, 0));
  for (const sit of ["danger", "launch"] as Situation[])
    for (let era = 0; era < ERA_BANDS.length; era++) for (let v = 0; v < 2; v++) out.push(make(sit, era, -1, v));
  for (let v = 0; v < 12; v++) out.push(make("space", 7 + (v % 2), -1, v));
  for (let v = 0; v < 8; v++) out.push(make("moon", 7, -1, v));
  for (let v = 0; v < 6; v++) out.push(make("menu", [3, 3, 6, 0, 1, 7][v], -1, v));
  // keep names unique so the music player list is readable
  const seen = new Map<string, number>();
  for (const t of out) { const n = (seen.get(t.name) ?? 0) + 1; seen.set(t.name, n); if (n > 1) t.name += ` ${["", "", "II", "III", "IV", "V", "VI"][n] ?? n}`; }
  return out;
}

export const TRACKS = buildCatalog();
export const TRACK = Object.fromEntries(TRACKS.map((t) => [t.id, t]));

/** Tracks that fit the moment, best fits first. Era and season fall back to the nearest match. */
export function candidates(situation: Situation, era: number, season: number): Track[] {
  const pool = TRACKS.filter((t) => t.situation === situation);
  const exact = pool.filter((t) => (t.season === -1 || t.season === season) && (t.situation === "space" || t.situation === "moon" || t.situation === "menu" || t.era === era));
  if (exact.length) return exact.concat(pool.filter((t) => !exact.includes(t) && Math.abs(t.era - era) <= 1 && (t.season === -1 || t.season === season)));
  return pool.sort((a, b) => Math.abs(a.era - era) - Math.abs(b.era - era));
}
