// Rebindable keyboard shortcuts. Each action has a default chord like "Ctrl+K" or "Shift+Digit1".
// The player's overrides live in settings.keys. Chords are built from KeyboardEvent.code so they
// work the same on every keyboard layout.
import { settings, setIn } from "./settings";

export interface Action { id: string; label: string; group: string; key: string }

export const ACTIONS: Action[] = [
  { id: "palette", label: "Command palette", group: "General", key: "Ctrl+KeyK" },
  { id: "menu", label: "Pause menu / back", group: "General", key: "Escape" },
  { id: "help", label: "Show shortcuts", group: "General", key: "Shift+Slash" },
  { id: "undo", label: "Undo", group: "General", key: "Ctrl+KeyZ" },
  { id: "redo", label: "Redo", group: "General", key: "Ctrl+KeyY" },
  { id: "redo2", label: "Redo (alternative)", group: "General", key: "Ctrl+Shift+KeyZ" },
  { id: "quicksave", label: "Quick save", group: "General", key: "F5" },
  { id: "quickload", label: "Quick load", group: "General", key: "F9" },
  { id: "settings", label: "Settings", group: "General", key: "Ctrl+Comma" },
  { id: "codex", label: "Encyclopedia", group: "General", key: "KeyJ" },
  { id: "notifications", label: "Notifications", group: "General", key: "KeyN" },
  { id: "stats", label: "Statistics", group: "General", key: "KeyI" },
  { id: "almanac", label: "Almanac: calendar and sky", group: "General", key: "KeyC" },
  { id: "ptable", label: "Periodic table", group: "General", key: "KeyY" },
  { id: "quests", label: "Quest book", group: "General", key: "KeyK" },
  { id: "planner", label: "Planner: plans, flows, bottlenecks, statistics, atlas", group: "General", key: "KeyX" },
  { id: "geology", label: "Map lenses: rock, air, ground water, foundations, woods", group: "Interface", key: "KeyV" },
  { id: "pause", label: "Pause / resume", group: "Time", key: "Space" },
  { id: "speed1", label: "Speed 1×", group: "Time", key: "Digit1" },
  { id: "speed2", label: "Speed 3×", group: "Time", key: "Digit2" },
  { id: "speed3", label: "Speed 10×", group: "Time", key: "Digit3" },
  { id: "speed4", label: "Speed 60×", group: "Time", key: "Digit4" },
  { id: "speed5", label: "Speed 300×", group: "Time", key: "Digit5" },
  { id: "slower", label: "Slower", group: "Time", key: "Minus" },
  { id: "faster", label: "Faster", group: "Time", key: "Equal" },
  { id: "panUp", label: "Pan up", group: "Camera", key: "KeyW" },
  { id: "panDown", label: "Pan down", group: "Camera", key: "KeyS" },
  { id: "panLeft", label: "Pan left", group: "Camera", key: "KeyA" },
  { id: "panRight", label: "Pan right", group: "Camera", key: "KeyD" },
  { id: "zoomIn", label: "Zoom in", group: "Camera", key: "KeyE" },
  { id: "zoomOut", label: "Zoom out", group: "Camera", key: "KeyQ" },
  { id: "home", label: "Center on camp", group: "Camera", key: "KeyH" },
  { id: "follow", label: "Follow the selected person", group: "Camera", key: "KeyF" },
  { id: "perf", label: "Performance overlay", group: "Interface", key: "F8" },
  { id: "bm1", label: "Go to bookmark 1", group: "Camera", key: "F1" },
  { id: "bm2", label: "Go to bookmark 2", group: "Camera", key: "F2" },
  { id: "bm3", label: "Go to bookmark 3", group: "Camera", key: "F3" },
  { id: "bm4", label: "Go to bookmark 4", group: "Camera", key: "F4" },
  { id: "setbm1", label: "Set bookmark 1", group: "Camera", key: "Ctrl+F1" },
  { id: "setbm2", label: "Set bookmark 2", group: "Camera", key: "Ctrl+F2" },
  { id: "setbm3", label: "Set bookmark 3", group: "Camera", key: "Ctrl+F3" },
  { id: "setbm4", label: "Set bookmark 4", group: "Camera", key: "Ctrl+F4" },
  { id: "nextIdle", label: "Next idle worker", group: "People", key: "Period" },
  { id: "selectIdle", label: "Select all idle workers", group: "People", key: "Ctrl+Period" },
  { id: "selectAll", label: "Select everyone here", group: "People", key: "Ctrl+KeyA" },
  { id: "copy", label: "Copy building staffing", group: "Building", key: "Ctrl+KeyC" },
  { id: "paste", label: "Paste building staffing", group: "Building", key: "Ctrl+KeyV" },
  { id: "nextStalled", label: "Next stopped building", group: "Building", key: "Comma" },
  { id: "demolish", label: "Demolish selected building", group: "Building", key: "Delete" },
  { id: "rotateTab", label: "Next panel tab", group: "Interface", key: "Tab" },
  { id: "viewEarth", label: "Earth view", group: "Views", key: "KeyG" },
  { id: "viewMoon", label: "Moon view", group: "Views", key: "KeyM" },
  { id: "viewSpace", label: "Solar system", group: "Views", key: "KeyO" },
  { id: "viewMissions", label: "Missions", group: "Views", key: "KeyL" },
  { id: "viewTech", label: "Tech tree", group: "Views", key: "KeyT" },
  { id: "panelPeople", label: "People panel", group: "Interface", key: "KeyP" },
  { id: "panelBuild", label: "Build panel", group: "Interface", key: "KeyB" },
  { id: "panelQueue", label: "Build queue", group: "Interface", key: "KeyU" },
  { id: "toggleUI", label: "Hide / show the interface", group: "Interface", key: "F10" },
  ...Array.from({ length: 8 }, (_, i) => ({ id: `hot${i + 1}`, label: `Hotbar slot ${i + 1}`, group: "Hotbar", key: `Shift+Digit${i + 1}` })),
];

export const ACTION = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

export function chordOf(e: KeyboardEvent) {
  const mods = [e.ctrlKey || e.metaKey ? "Ctrl" : "", e.altKey ? "Alt" : "", e.shiftKey ? "Shift" : ""].filter(Boolean);
  return [...mods, e.code].join("+");
}

export function keyFor(id: string) { return settings.keys[id] ?? ACTION[id]?.key ?? ""; }

/** Which action a key press triggers, if any. */
export function actionFor(chord: string): string | null {
  for (const a of ACTIONS) if (keyFor(a.id) === chord) return a.id;
  return null;
}

export function rebind(id: string, chord: string | null) {
  // a chord can only do one thing: unbind whatever had it before
  if (chord) for (const a of ACTIONS) if (a.id !== id && keyFor(a.id) === chord) setIn("keys", a.id, "");
  setIn("keys", id, chord === null ? undefined : chord);
}

/** "Ctrl+Shift+KeyZ" → "Ctrl Shift Z" for display. */
export function pretty(chord: string) {
  if (!chord) return "unbound";
  return chord.split("+").map((p) => p.replace(/^Key/, "").replace(/^Digit/, "").replace("Period", ".").replace("Comma", ",").replace("Slash", "?").replace("Minus", "-").replace("Equal", "=").replace("Escape", "Esc").replace("Space", "Space")).join(" ");
}
