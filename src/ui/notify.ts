// Notifications: short toasts on screen, plus a full history in the notification center with
// filters, per-category mute and click-to-jump to whatever caused it.
import { ui as uiSound } from "../audio/audio";
import { esc } from "../core/format";

export type Category = "discovery" | "construction" | "people" | "missions" | "disaster" | "warning" | "system";
export const CATEGORIES: { id: Category; label: string; icon: string }[] = [
  { id: "discovery", label: "Discoveries", icon: "✦" },
  { id: "construction", label: "Construction", icon: "▲" },
  { id: "people", label: "People", icon: "☺" },
  { id: "missions", label: "Missions", icon: "➚" },
  { id: "disaster", label: "Disasters", icon: "!" },
  { id: "warning", label: "Warnings", icon: "⚠" },
  { id: "system", label: "Game", icon: "•" },
];

export interface Jump { view?: string; surface?: "earth" | "moon"; x?: number; y?: number }
export interface Note { id: number; cat: Category; text: string; when: string; at: number; read: boolean; jump?: Jump; count?: number }

export class Notifier {
  list: Note[] = [];
  muted: Record<string, boolean> = {};
  filter: Record<string, boolean> = {};
  search = "";
  private next = 1;
  onJump: (j: Jump) => void = () => {};
  onNew: (n: Note) => void = () => {};
  onChange: () => void = () => {};

  constructor(private toasts: HTMLElement) {
    try { this.muted = JSON.parse(localStorage.getItem("sts-muted") ?? "{}"); } catch { /* ignore */ }
    toasts.addEventListener("click", (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-note]");
      if (!el) return;
      const n = this.list.find((x) => x.id === Number(el.dataset.note));
      if ((e.target as HTMLElement).closest(".x")) { el.remove(); return; }
      if (n?.jump) this.onJump(n.jump);
      el.remove();
    });
  }

  push(cat: Category, text: string, when: string, jump?: Jump, toast = true) {
    // the same thing again within a few seconds: count it instead of stacking another toast
    const top = this.list[0];
    if (top && top.text === text && top.cat === cat && Date.now() - top.at < 15000) {
      top.count = (top.count ?? 1) + 1; top.at = Date.now(); top.read = false;
      const el = this.toasts.querySelector<HTMLElement>(`[data-note="${top.id}"] .tt`);
      if (el) el.textContent = `${text} ×${top.count}`;
      this.onChange();
      return top;
    }
    const n: Note = { id: this.next++, cat, text, when, at: Date.now(), read: false, jump };
    this.list.unshift(n);
    if (this.list.length > 400) this.list.length = 400;
    if (toast && !this.muted[cat]) this.toast(n);
    this.onNew(n);
    this.onChange();
    return n;
  }

  toast(n: Note) {
    const icon = CATEGORIES.find((c) => c.id === n.cat)!.icon;
    const el = document.createElement("div");
    el.className = `toast c-${n.cat}`;
    el.dataset.note = String(n.id);
    el.setAttribute("role", "status");
    el.innerHTML = `<span class="ti">${icon}</span><span class="tt">${hiNums(esc(n.text))}</span>${n.jump ? `<span class="tj">Go ›</span>` : ""}<button type="button" class="x icon" aria-label="Dismiss">✕</button>`;
    this.toasts.prepend(el);
    while (this.toasts.children.length > 4) this.toasts.lastElementChild!.remove();
    uiSound(n.cat === "disaster" || n.cat === "warning" ? "error" : "notify");
    const life = n.cat === "disaster" ? 9000 : 5500;
    el.style.setProperty("--life", `${life}ms`);
    requestAnimationFrame(() => el.classList.add("in"));
    setTimeout(() => { el.classList.remove("in"); el.classList.add("out"); setTimeout(() => el.remove(), 400); }, n.cat === "disaster" ? 9000 : 5500);
  }

  get unread() { return this.list.filter((n) => !n.read).length; }
  markRead() { for (const n of this.list) n.read = true; this.onChange(); }

  setMuted(cat: string, on: boolean) { this.muted[cat] = on; try { localStorage.setItem("sts-muted", JSON.stringify(this.muted)); } catch { /* ignore */ } this.onChange(); }

  visible() {
    const any = Object.values(this.filter).some(Boolean);
    const q = this.search.toLowerCase();
    return this.list.filter((n) => (!any || this.filter[n.cat]) && (!q || n.text.toLowerCase().includes(q)));
  }

  /** The notification center's contents. */
  render(box: HTMLElement) {
    const rows = this.visible().slice(0, 200);
    const key = rows.map((r) => r.id + (r.read ? "r" : "") + (r.count ?? "")).join(",") + JSON.stringify(this.filter) + JSON.stringify(this.muted);
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    const chips = CATEGORIES.map((c) => `<button type="button" class="chip ${this.filter[c.id] ? "on" : ""}" data-filter="${c.id}" data-tip="text:Show only ${c.label.toLowerCase()} (click several to combine)"><span class="ci c-${c.id}">${c.icon}</span>${c.label}</button>`).join("");
    const mutes = CATEGORIES.map((c) => `<label class="mute"><input type="checkbox" data-mute="${c.id}" ${this.muted[c.id] ? "" : "checked"}> ${c.label}</label>`).join("");
    const keepSearch = box.querySelector<HTMLInputElement>(".n-search");
    const hadFocus = document.activeElement === keepSearch;
    box.innerHTML = `<div class="n-tools"><input type="search" class="n-search" placeholder="Search notifications" value="${esc(this.search)}"><button type="button" data-readall="1">Mark all read</button></div>
      <div class="chips">${chips}</div>
      <details class="n-mutes"><summary>Pop-ups on screen for…</summary><div class="mutes">${mutes}</div></details>
      <div class="n-list">${rows.map((n) => `<button type="button" class="n-row c-${n.cat} ${n.read ? "" : "unread"}" data-jumpnote="${n.id}" ${n.jump ? "" : "data-nojump"}><span class="ci">${CATEGORIES.find((c) => c.id === n.cat)!.icon}</span><span class="nt">${esc(n.text)}${n.count ? ` <b class="cnt">×${n.count}</b>` : ""}</span><span class="nw">${esc(n.when)}</span></button>`).join("") || `<p class="hint">Nothing here yet.</p>`}</div>`;
    if (hadFocus) { const s = box.querySelector<HTMLInputElement>(".n-search")!; s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  }

  /** Wire the center's buttons once. */
  bind(box: HTMLElement) {
    box.addEventListener("click", (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("button");
      if (!el) return;
      if (el.dataset.filter) { this.filter[el.dataset.filter] = !this.filter[el.dataset.filter]; uiSound("toggle"); }
      if (el.dataset.readall) this.markRead();
      if (el.dataset.jumpnote) { const n = this.list.find((x) => x.id === Number(el.dataset.jumpnote)); if (n) { n.read = true; if (n.jump) this.onJump(n.jump); } }
      this.render(box);
    });
    box.addEventListener("change", (e) => {
      const el = e.target as HTMLInputElement;
      if (el.dataset.mute) this.setMuted(el.dataset.mute, !el.checked);
    });
    box.addEventListener("input", (e) => {
      const el = e.target as HTMLInputElement;
      if (el.classList.contains("n-search")) { this.search = el.value; this.render(box); }
    });
  }
}

/** v0.203: numbers and amounts in a toast stand out in the accent colour, as in the concept screens */
export function hiNums(html: string) {
  return html.replace(/(^|[\s(·:])(\d[\d,]*(?:\.\d+)?(?:\s?(?:%|°C|kg|t|L|km|m|days?|hours?|×))?)(?=[\s).,;:·!]|$)/g, '$1<span class="tn">$2</span>');
}
