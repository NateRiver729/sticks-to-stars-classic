// Draws a spacecraft from its parts, as a cutaway: you can see the fuel in the tanks and the crew inside.
import { PART, type Part } from "../data/parts";

type C = CanvasRenderingContext2D;

export interface CraftLook {
  /** 0..1 fuel left in the liquid tanks */
  fuel: number;
  crew: string[];
  /** boosters have dropped away */
  noBoosters?: boolean;
  /** engines firing */
  thrust?: number;
  t: number;
  /** highlight one part (builder hover) */
  highlight?: number;
}

interface Placed { p: Part; i: number; x: number; y: number; w: number; h: number }

/** Lay the parts out: a central stack, engines in a row underneath, boosters strapped on the sides. */
export function layout(design: string[]) {
  const stack: { p: Part; i: number }[] = [], engines: { p: Part; i: number }[] = [], boosters: { p: Part; i: number }[] = [], panels: { p: Part; i: number }[] = [];
  design.forEach((id, i) => {
    const p = PART[id];
    if (!p) return;
    if (p.kind === "engine") engines.push({ p, i });
    else if (p.kind === "booster") boosters.push({ p, i });
    else if (id === "solar_panels") panels.push({ p, i });
    else stack.push({ p, i });
  });
  const out: Placed[] = [];
  let y = 0;
  const maxW = Math.max(1, ...stack.map((s) => s.p.w));
  for (const s of stack) { out.push({ p: s.p, i: s.i, x: -s.p.w / 2, y, w: s.p.w, h: s.p.h }); y += s.p.h; }
  // panels fold out from the top part
  const top = out[0];
  panels.forEach((s, k) => { if (top) out.push({ p: s.p, i: s.i, x: k % 2 ? top.w / 2 : -top.w / 2 - s.p.w, y: top.y + top.h * 0.35 + Math.floor(k / 2) * 0.4, w: s.p.w, h: s.p.h }); });
  const ew = engines.reduce((a, e) => a + e.p.w * 0.85, 0);
  let ex = -ew / 2;
  const engY = y;
  for (const e of engines) { out.push({ p: e.p, i: e.i, x: ex, y: engY, w: e.p.w * 0.85, h: e.p.h }); ex += e.p.w * 0.85; }
  const total = y + (engines.length ? Math.max(...engines.map((e) => e.p.h)) : 0);
  boosters.forEach((b, k) => {
    const side = k % 2 ? 1 : -1, ring = Math.floor(k / 2);
    const bx = side * (maxW / 2 + ring * b.p.w) + (side < 0 ? -b.p.w : 0);
    out.push({ p: b.p, i: b.i, x: bx, y: total - b.p.h - 0.2, w: b.p.w, h: b.p.h });
  });
  const minX = Math.min(0, ...out.map((o) => o.x)), maxX = Math.max(0, ...out.map((o) => o.x + o.w));
  return { parts: out, height: total + 0.6, width: maxX - minX };
}

/** Draw the craft with its base at (cx, by), fitting inside maxH x maxW pixels. */
export function drawCraft(c: C, design: string[], cx: number, by: number, maxH: number, maxW: number, look: CraftLook) {
  const L = layout(design);
  if (!L.parts.length) return { unit: 0, rects: [] as { i: number; x: number; y: number; w: number; h: number }[] };
  const u = Math.min(maxH / L.height, maxW / Math.max(2, L.width), 60);
  const top = by - L.height * u;
  const rects: { i: number; x: number; y: number; w: number; h: number }[] = [];
  let seat = 0;
  for (const o of L.parts) {
    if (look.noBoosters && o.p.kind === "booster") continue;
    const x = cx + o.x * u, y = top + o.y * u, w = o.w * u, h = o.h * u;
    rects.push({ i: o.i, x, y, w, h });
    drawPart(c, o.p, x, y, w, h, look, () => look.crew.slice(seat, (seat += o.p.seats ?? 0)));
    if (look.highlight === o.i) { c.strokeStyle = "#e9a23b"; c.lineWidth = 2; c.strokeRect(x - 2, y - 2, w + 4, h + 4); }
  }
  return { unit: u, rects };
}

function drawPart(c: C, p: Part, x: number, y: number, w: number, h: number, look: CraftLook, crewHere: () => string[]) {
  const t = look.t;
  c.save();
  switch (p.kind) {
    case "core":
    case "module": {
      if (p.id === "capsule") {
        c.fillStyle = p.color;
        c.beginPath(); c.moveTo(x + w * 0.3, y); c.lineTo(x + w * 0.7, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.fill();
        c.fillStyle = "#7a4a2a"; c.fillRect(x - 1, y + h - h * 0.1, w + 2, h * 0.1);
      } else if (p.id === "lander") {
        c.fillStyle = p.color; c.fillRect(x + w * 0.15, y, w * 0.7, h * 0.6);
        c.strokeStyle = "#b8bcc6"; c.lineWidth = Math.max(1, w * 0.04);
        c.beginPath(); c.moveTo(x + w * 0.2, y + h * 0.55); c.lineTo(x, y + h); c.moveTo(x + w * 0.8, y + h * 0.55); c.lineTo(x + w, y + h); c.stroke();
      } else {
        c.fillStyle = p.color; c.beginPath(); c.roundRect(x, y, w, h, Math.min(w, h) * 0.2); c.fill();
      }
      const crew = crewHere();
      if (p.seats) {
        // cutaway window with the crew inside, floating a little in zero-g
        const wx = x + w * 0.2, wy = y + h * 0.3, ww = w * 0.6, wh = h * 0.45;
        c.fillStyle = "#101522"; c.beginPath(); c.roundRect(wx, wy, ww, wh, 3); c.fill();
        crew.forEach((name, k) => {
          const px = wx + ww * ((k + 0.5) / Math.max(crew.length, 1)), py = wy + wh * 0.62 + Math.sin(t * 1.5 + k * 2) * wh * 0.08;
          const r = Math.min(ww / Math.max(crew.length, 1) * 0.28, wh * 0.22);
          c.fillStyle = "#e9a23b"; c.fillRect(px - r * 0.8, py + r * 0.6, r * 1.6, r * 1.4);
          c.fillStyle = "#eef0f5"; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill();
          c.fillStyle = "#d9a83a"; c.beginPath(); c.ellipse(px + r * 0.2, py, r * 0.6, r * 0.45, 0, 0, 7); c.fill();
          if (r > 5) { c.fillStyle = "rgba(230,228,220,.85)"; c.font = `${Math.max(8, r * 0.9)}px 'IBM Plex Sans', sans-serif`; c.textAlign = "center"; c.fillText(name, px, wy - 3); }
        });
        if (!crew.length) { c.fillStyle = "rgba(255,216,138,.25)"; c.fillRect(wx + 2, wy + 2, ww - 4, wh - 4); }
      } else if (p.id === "probe_core") {
        c.fillStyle = "#2b2f38"; c.fillRect(x + w * 0.3, y + h * 0.3, w * 0.4, h * 0.3);
        c.fillStyle = Math.sin(t * 4) > 0 ? "#7cc98a" : "#2f4a35"; c.fillRect(x + w * 0.45, y + h * 0.4, w * 0.1, h * 0.1);
      } else if (p.id === "cargo_pod") {
        c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 1; for (let k = 1; k < 3; k++) { c.beginPath(); c.moveTo(x, y + (h * k) / 3); c.lineTo(x + w, y + (h * k) / 3); c.stroke(); }
      }
      break;
    }
    case "tank": {
      c.fillStyle = "#3a3f4a"; c.beginPath(); c.roundRect(x, y, w, h, w * 0.25); c.fill();
      const f = Math.max(0, Math.min(1, look.fuel));
      c.fillStyle = p.id === "cryo_tank" ? "#a8d8f0" : "#e98a3b";
      c.globalAlpha = 0.85; c.fillRect(x + 2, y + 2 + (h - 4) * (1 - f), w - 4, (h - 4) * f); c.globalAlpha = 1;
      c.strokeStyle = p.color; c.lineWidth = 2; c.beginPath(); c.roundRect(x, y, w, h, w * 0.25); c.stroke();
      break;
    }
    case "engine": {
      c.fillStyle = p.color;
      c.beginPath(); c.moveTo(x + w * 0.3, y); c.lineTo(x + w * 0.7, y); c.lineTo(x + w * 0.9, y + h); c.lineTo(x + w * 0.1, y + h); c.closePath(); c.fill();
      if (look.thrust && !p.ion) {
        const fl = h * (1.2 + look.thrust * 2 + Math.sin(t * 40 + x) * 0.2);
        const g = c.createLinearGradient(0, y + h, 0, y + h + fl);
        g.addColorStop(0, "#fff3c4"); g.addColorStop(0.4, "#ffb347"); g.addColorStop(1, "rgba(233,90,40,0)");
        c.fillStyle = g; c.beginPath(); c.moveTo(x + w * 0.15, y + h); c.quadraticCurveTo(x + w / 2, y + h + fl * 1.2, x + w * 0.85, y + h); c.fill();
      }
      if (p.ion) { c.fillStyle = `rgba(106,168,255,${0.4 + Math.sin(t * 6) * 0.2})`; c.beginPath(); c.moveTo(x + w * 0.2, y + h); c.lineTo(x + w / 2, y + h * 3); c.lineTo(x + w * 0.8, y + h); c.fill(); }
      break;
    }
    case "booster": {
      c.fillStyle = p.color; c.beginPath(); c.moveTo(x, y + w * 0.6); c.quadraticCurveTo(x + w / 2, y - w * 0.3, x + w, y + w * 0.6); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); c.fill();
      c.fillStyle = "#c0392b"; c.fillRect(x, y + h * 0.75, w, h * 0.06);
      if (look.thrust) { c.fillStyle = "#ffb347"; c.beginPath(); c.moveTo(x, y + h); c.quadraticCurveTo(x + w / 2, y + h + h * 0.7, x + w, y + h); c.fill(); }
      break;
    }
    case "extra": {
      if (p.id === "solar_panels") {
        c.fillStyle = p.color; c.fillRect(x, y, w, h);
        c.strokeStyle = "rgba(160,200,255,.5)"; c.lineWidth = 1; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x + (w * k) / 4, y); c.lineTo(x + (w * k) / 4, y + h); c.stroke(); }
      } else { c.fillStyle = p.color; c.beginPath(); c.roundRect(x, y, w, h, 2); c.fill(); }
      break;
    }
  }
  c.restore();
}
