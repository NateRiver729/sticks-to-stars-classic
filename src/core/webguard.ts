// v0.327: the Windows app is a web view underneath. These keys and clicks would act on the page
// (reload it and lose the game, zoom the whole UI, print, find, open the browser menu), not on the game.

/** browser shortcuts that do nothing useful in a game window; a game key bound to one still wins */
const BROWSER_CHORDS = new Set([
  "Ctrl+KeyR", "Ctrl+Shift+KeyR", "Ctrl+KeyP", "Ctrl+KeyF", "Ctrl+KeyG", "Ctrl+Shift+KeyG", "Ctrl+KeyU", "Ctrl+KeyJ", "Ctrl+KeyH",
  "Ctrl+KeyO", "Ctrl+KeyS", "Ctrl+KeyN", "Ctrl+Shift+KeyN", "Ctrl+KeyW", "Ctrl+KeyT",
  "Ctrl+Equal", "Ctrl+Shift+Equal", "Ctrl+Minus", "Ctrl+Digit0", "Ctrl+NumpadAdd", "Ctrl+NumpadSubtract", "Ctrl+Numpad0",
  "F3", "F7", "Shift+F3", "BrowserBack", "BrowserForward", "BrowserRefresh", "Alt+ArrowLeft", "Alt+ArrowRight",
]);
/** developer tools: kept in dev builds only */
const DEV_CHORDS = new Set(["F12", "Ctrl+Shift+KeyI", "Ctrl+Shift+KeyJ", "Ctrl+Shift+KeyC"]);

/** true when the page itself would act on this chord and the game should swallow it */
export function isBrowserChord(chord: string, prod: boolean, bound: boolean): boolean {
  if (bound) return false;
  return BROWSER_CHORDS.has(chord) || (prod && DEV_CHORDS.has(chord));
}

/** a right click outside text fields never opens the browser's own menu */
export function blocksContextMenu(target: EventTarget | null): boolean {
  return !(target instanceof Element && target.closest("input, textarea, [contenteditable]"));
}
