// Right-click menus. One menu at a time; closes on Esc, a click elsewhere, or after choosing.
import { ui as uiSound } from "../audio/audio";
import { esc } from "../core/format";

export interface MenuItem { label?: string; hint?: string; keys?: string; run?: () => void; disabled?: boolean; danger?: boolean; sep?: boolean; head?: string; dot?: string }

export class ContextMenu {
  private el: HTMLElement;
  private items: MenuItem[] = [];
  constructor(root: HTMLElement) {
    this.el = document.createElement("div");
    this.el.className = "ctx ui";
    this.el.hidden = true;
    this.el.setAttribute("role", "menu");
    root.appendChild(this.el);
    this.el.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-i]");
      if (!b) return;
      const it = this.items[Number(b.dataset.i)];
      if (!it || it.disabled) return;
      this.close();
      uiSound("click");
      it.run?.();
    });
    addEventListener("pointerdown", (e) => { if (!this.el.hidden && !this.el.contains(e.target as Node)) this.close(); }, true);
    addEventListener("keydown", (e) => { if (!this.el.hidden && e.key === "Escape") { e.stopPropagation(); e.preventDefault(); this.close(); } }, true);
    addEventListener("blur", () => this.close());
  }
  get isOpen() { return !this.el.hidden; }
  open(x: number, y: number, items: MenuItem[]) {
    this.items = items;
    this.el.innerHTML = items.map((it, i) => it.sep ? `<div class="ctx-sep"></div>` : it.head ? `<div class="ctx-head">${esc(it.head)}</div>` :
      `<button type="button" role="menuitem" class="ctx-i ${it.danger ? "danger" : ""}" data-i="${i}" ${it.disabled ? "disabled" : ""}>${it.dot ? `<span class="dot" style="background:${it.dot}"></span>` : `<span></span>`}<span class="ctx-l">${esc(it.label ?? "")}${it.hint ? `<small>${esc(it.hint)}</small>` : ""}</span>${it.keys ? `<kbd>${esc(it.keys)}</kbd>` : ""}</button>`).join("");
    this.el.hidden = false;
    const s = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ui")) || 1;
    const r = this.el.getBoundingClientRect();
    const px = Math.min(x, innerWidth - r.width - 6), py = Math.min(y, innerHeight - r.height - 6);
    this.el.style.left = px / s + "px"; this.el.style.top = py / s + "px";
    this.el.classList.remove("in"); void this.el.offsetWidth; this.el.classList.add("in");
    uiSound("open");
  }
  close() { if (!this.el.hidden) { this.el.hidden = true; } }
}
