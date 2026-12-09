import { CLASSIC } from "./mode";
// Save slots: manual saves, rotating autosaves and one quicksave, each with a small thumbnail.
// Stored in the app's local storage: an index of metadata plus one entry per save.

export type SaveKind = "manual" | "auto" | "quick";

export interface SaveInfo {
  playtime: number;
  year: number;
  era: string;
  people: number;
  techs: number;
  level: number;
  /** v0.329: a Classic-mode game */
  classic?: boolean;
  thumb?: string;
  /** 2026-12-09 restart #11: where the game is and which day it has reached */
  place?: string;
  day?: number;
  /** one of the three save slots (1..3) */
  slot?: number;
}

export interface SaveMeta extends SaveInfo {
  id: string;
  name: string;
  kind: SaveKind;
  created: number;
  updated: number;
  version: string;
  bytes: number;
}

export interface StorageLike { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

const INDEX = "sts-saves-index";
const DATA = (id: string) => `sts-save-${id}`;
export const LEGACY_KEY = "sticks-to-stars-v004";
export const SAVE_VERSION = "classic-0.1";

export class SaveStore {
  constructor(private st: StorageLike = localStorage, private now: () => number = Date.now) {}

  list(): SaveMeta[] {
    try { return (JSON.parse(this.st.getItem(INDEX) ?? "[]") as SaveMeta[]).sort((a, b) => b.updated - a.updated); }
    catch { return []; }
  }
  private setIndex(list: SaveMeta[]) { this.st.setItem(INDEX, JSON.stringify(list)); }

  get(id: string) { return this.list().find((m) => m.id === id) ?? null; }
  /** v0.329: the newest save of the mode this page is running */
  latest() { return this.list().find((m) => !!m.classic === CLASSIC) ?? null; }

  read<T = unknown>(id: string): T | null {
    try { const raw = this.st.getItem(DATA(id)); return raw ? JSON.parse(raw) as T : null; } catch { return null; }
  }

  /** Write a save. Pass an id to overwrite that slot. Throws if storage is full. */
  write(id: string | null, name: string, kind: SaveKind, payload: unknown, info: SaveInfo): SaveMeta {
    const list = this.list();
    const t = this.now();
    const body = JSON.stringify(payload);
    const old = id ? list.find((m) => m.id === id) : undefined;
    const meta: SaveMeta = { ...info, id: old?.id ?? newId(t), name, kind, created: old?.created ?? t, updated: t, version: SAVE_VERSION, bytes: body.length + (info.thumb?.length ?? 0) };
    this.st.setItem(DATA(meta.id), body);
    this.setIndex([meta, ...list.filter((m) => m.id !== meta.id)]);
    return meta;
  }

  rename(id: string, name: string) {
    const list = this.list(), m = list.find((x) => x.id === id);
    if (!m || !name.trim()) return false;
    m.name = name.trim().slice(0, 60);
    this.setIndex(list);
    return true;
  }

  duplicate(id: string) {
    const m = this.get(id), data = this.read(id);
    if (!m || data == null) return null;
    return this.write(null, `${m.name} (copy)`, "manual", data, m);
  }

  remove(id: string) {
    this.st.removeItem(DATA(id));
    this.setIndex(this.list().filter((m) => m.id !== id));
  }

  /** Rotating autosaves: overwrite the oldest once there are `slots` of them. */
  autosave(payload: unknown, info: SaveInfo, slots: number) {
    const autos = this.list().filter((m) => m.kind === "auto" && !!m.classic === !!info.classic).sort((a, b) => a.updated - b.updated);
    while (autos.length > Math.max(1, slots)) this.remove(autos.shift()!.id);
    const reuse = autos.length >= slots ? autos[0] : null;
    const n = reuse ? Number(reuse.name.match(/\d+$/)?.[0] ?? 1) : nextAutoNumber(autos);
    return this.write(reuse?.id ?? null, `Autosave ${n}`, "auto", payload, info);
  }

  quicksave(payload: unknown, info: SaveInfo) {
    const q = this.list().find((m) => m.kind === "quick");
    return this.write(q?.id ?? null, "Quicksave", "quick", payload, info);
  }
  /** restart #11: the save in slot n, if any */
  slot(n: number) { return this.list().find((m) => m.kind === "manual" && m.slot === n && !!m.classic === CLASSIC) ?? null; }
  /** restart #11: save into slot n, replacing what was there */
  saveSlot(n: number, payload: unknown, info: SaveInfo) { const old = this.slot(n); return this.write(old?.id ?? null, `Slot ${n}`, "manual", payload, { ...info, slot: n }); }
  quick() { return this.list().find((m) => m.kind === "quick" && !!m.classic === CLASSIC) ?? null; }

  exportText(id: string) {
    const meta = this.get(id), data = this.read(id);
    if (!meta || data == null) return null;
    return JSON.stringify({ format: "sticks-to-stars-save", version: SAVE_VERSION, meta, data });
  }

  importText(text: string): SaveMeta | null {
    try {
      const f = JSON.parse(text);
      if (f?.format !== "sticks-to-stars-save" || !f.data) return null;
      const m = f.meta ?? {};
      return this.write(null, String(m.name ?? "Imported save").slice(0, 60), "manual", f.data, {
        playtime: +m.playtime || 0, year: +m.year || 0, era: String(m.era ?? ""), people: +m.people || 0, techs: +m.techs || 0, level: +m.level || 1, thumb: typeof m.thumb === "string" && m.thumb.startsWith("data:image/") ? m.thumb : undefined,
      });
    } catch { return null; }
  }

  /** Bring a v0.04 save into the new slots, once. */
  importLegacy(info: (data: unknown) => SaveInfo | null) {
    const raw = this.st.getItem(LEGACY_KEY);
    if (!raw || this.st.getItem("sts-legacy-imported")) return null;
    try {
      const data = JSON.parse(raw);
      const i = info(data);
      if (!i) return null;
      const meta = this.write(null, "My v0.04 colony", "manual", data, i);
      this.st.setItem("sts-legacy-imported", "1");
      return meta;
    } catch { return null; }
  }
}

function newId(t: number) { return t.toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
function nextAutoNumber(autos: SaveMeta[]) {
  const used = new Set(autos.map((a) => Number(a.name.match(/\d+$/)?.[0] ?? 0)));
  let n = 1; while (used.has(n)) n++; return n;
}

export class MemoryStorage implements StorageLike {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}
