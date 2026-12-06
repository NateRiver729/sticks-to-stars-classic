// Crash safety: every uncaught error is caught, remembered (the last 30) and reported once in a while
// instead of silently breaking the game. The log goes into "Copy debug info".

export interface Logged { at: string; msg: string; stack?: string }
export const errorLog: Logged[] = [];

export function record(msg: string, stack?: string) {
  errorLog.push({ at: new Date().toISOString(), msg: msg.slice(0, 500), stack: stack?.split("\n").slice(0, 6).join("\n") });
  if (errorLog.length > 30) errorLog.shift();
}

/** Catch everything. `onError` is called at most once every `quietMs`. */
export function installErrorHandlers(onError: (msg: string) => void, quietMs = 30_000) {
  let last = -Infinity;
  const report = (msg: string, stack?: string) => {
    record(msg, stack);
    const now = Date.now();
    if (now - last > quietMs) { last = now; try { onError(msg); } catch { /* never throw from here */ } }
  };
  // the browser's harmless "ResizeObserver loop" notice is not a crash
  addEventListener("error", (e) => { if (/ResizeObserver loop/.test(e.message ?? "")) return; report(e.message || String(e.error), e.error?.stack); });
  addEventListener("unhandledrejection", (e) => { const r = e.reason; report(r?.message ?? String(r), r?.stack); });
  return report;
}
