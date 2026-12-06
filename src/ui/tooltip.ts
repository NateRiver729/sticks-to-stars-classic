// One tooltip for the whole interface. Any element with data-tip="kind:arg" gets one.
// "text:..." shows the text; other kinds (res, bld, job, tech...) are filled by a resolver that knows
// the game. Hold Shift for the full detail. The tooltip follows the cursor and never leaves the screen.
import { settings } from "../core/settings";
import { esc } from "../core/format";

type Resolver = (kind: string, arg: string, detail: boolean) => string | null;

export class Tooltips {
  private el: HTMLElement;
  private target: HTMLElement | null = null;
  private timer = 0;
  private x = 0; private y = 0;
  private detail = false;
  private shown = false;
  resolvers: Record<string, Resolver> = {};

  constructor(root: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "tip";
    this.el.setAttribute("role", "tooltip");
    this.el.hidden = true;
    root.appendChild(this.el);
    document.addEventListener("pointerover", (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>("[data-tip]");
      if (t === this.target) return;
      this.hide();
      this.target = t;
      if (!t) return;
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.show(), settings.tooltipDelay);
    });
    document.addEventListener("pointermove", (e) => { this.x = e.clientX; this.y = e.clientY; if (this.shown) this.place(); }, { passive: true });
    document.addEventListener("pointerdown", () => this.hide());
    addEventListener("keydown", (e) => { if (e.key === "Shift" && !this.detail) { this.detail = true; if (this.shown) this.show(); } });
    addEventListener("keyup", (e) => { if (e.key === "Shift") { this.detail = false; if (this.shown) this.show(); } });
    addEventListener("blur", () => this.hide());
  }

  /** Re-render the open tooltip (numbers change as the game runs). */
  refresh() { if (this.shown && this.target?.isConnected) this.show(); else if (this.shown) this.hide(); }

  /** Show a tooltip for something drawn on a canvas (no element to hover). */
  showAt(spec: string | null, x: number, y: number) {
    if (!spec) { if (!this.target) this.hide(); return; }
    this.x = x; this.y = y;
    const html = this.render(spec);
    if (!html) return;
    this.el.innerHTML = html; this.el.hidden = false; this.shown = true; this.place();
  }

  private render(spec: string) {
    const i = spec.indexOf(":");
    const kind = i < 0 ? "text" : spec.slice(0, i), arg = i < 0 ? spec : spec.slice(i + 1);
    if (kind === "text") return `<div class="tip-text">${esc(arg)}</div>`;
    const r = this.resolvers[kind];
    const html = r?.(kind, arg, this.detail);
    if (!html) return null;
    return html + (this.detail ? "" : `<div class="tip-foot">Hold Shift for more · J opens the encyclopedia</div>`);
  }

  private show() {
    const t = this.target;
    if (!t?.isConnected) return this.hide();
    const html = this.render(t.dataset.tip!);
    if (!html) return;
    this.el.innerHTML = html;
    this.el.hidden = false;
    this.shown = true;
    this.el.classList.toggle("wide", this.detail);
    this.place();
  }

  private place() {
    const r = this.el.getBoundingClientRect();
    let x = this.x + 14, y = this.y + 18;
    if (x + r.width > innerWidth - 8) x = this.x - r.width - 12;
    if (y + r.height > innerHeight - 8) y = this.y - r.height - 12;
    // v0.181: placed by left/top, so the fade-in never slides it in from the corner
    this.el.style.left = `${Math.max(6, x)}px`; this.el.style.top = `${Math.max(6, y)}px`;
  }

  hide() {
    clearTimeout(this.timer);
    this.target = null;
    if (this.shown) { this.el.hidden = true; this.shown = false; }
  }
}
