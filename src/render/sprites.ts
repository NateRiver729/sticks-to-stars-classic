// Everything on the map is drawn with code, no image files. Coordinates are world pixels.
export const T = 32; // pixels per tile at zoom 1

type C = CanvasRenderingContext2D;

const shadow = (c: C, x: number, y: number, rx: number, ry = rx * 0.35) => {
  c.fillStyle = "rgba(10,14,8,.28)";
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
};
const circle = (c: C, x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };

// ---------- the scene: wind and season, set by the renderer each frame ----------
const scene = { wind: 1, season: 1, dark: 0 };
/** wind 0 calm … 3 storm; season 0 spring … 3 winter; dark 0 day … 1 night */
/** v0.68: the big game of this place, drawn on hunting grounds */
let grazer = "deer";
let flora: { form: string; fruit: string } = { form: "bush", fruit: "#d8394f" };
let hutStyle = "roundhouse";
export function setHutStyle(s: string) { hutStyle = s; }
let herdAnimal = "sheep";
/** v0.78: what grazes the pastures here ("" for none yet) */
export function setHerd(a: string) { herdAnimal = a; }
let script = "clay tablets";
/** v0.80: what the library's texts are written on */
export function setScript(m: string) { script = m; }
let sundial: { on: boolean; tod: number; sun: number } = { on: false, tod: 0.5, sun: 0 };
/** v0.119: a sundial by the fire once the colony knows them, its shadow following the Sun (sun = 0 none … 1 bright) */
export function setSundial(on: boolean, tod: number, sun: number) { sundial = { on, tod, sun }; }
/** v0.119: a flat dial stone with hour lines, the gnomon's shadow swinging from west at dawn to east at dusk */
function drawSundial(c: C, sx: number, sy: number) {
  c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(sx + 1, sy + 1.5, 8, 3.2, 0, 0, 7); c.fill();
  c.fillStyle = "#8d8a84"; c.fillRect(sx - 3, sy - 3, 6, 4);
  c.fillStyle = "#b9b4aa"; c.beginPath(); c.ellipse(sx, sy - 3, 8, 3.2, 0, 0, 7); c.fill();
  c.strokeStyle = "rgba(70,60,50,.55)"; c.lineWidth = 0.5;
  for (let k = -3; k <= 3; k++) { const a = Math.PI / 2 + k * 0.4; c.beginPath(); c.moveTo(sx + Math.cos(a) * 3, sy - 3 - Math.sin(a) * 1.2); c.lineTo(sx + Math.cos(a) * 7, sy - 3 - Math.sin(a) * 2.8); c.stroke(); }
  if (sundial.sun > 0.05) {
    const a = Math.PI / 2 - (sundial.tod - 0.5) * 2 * Math.PI * 0.75; // noon's shadow points north, toward the viewer's back
    c.strokeStyle = `rgba(40,30,20,${0.55 * sundial.sun})`; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(sx, sy - 3); c.lineTo(sx + Math.cos(a) * 7, sy - 3 - Math.sin(a) * 2.6); c.stroke();
  }
  c.fillStyle = "#5c5146"; c.beginPath(); c.moveTo(sx - 0.6, sy - 3); c.lineTo(sx + 0.6, sy - 3); c.lineTo(sx, sy - 8); c.fill();
}

let props: { spears: boolean; fish: boolean; baskets: boolean; torches: boolean; bow: boolean; quern?: "saddle" | "rotary" } = { spears: false, fish: false, baskets: false, torches: false, bow: false };
/** v0.138: the camp fills with the gear of what people know: spears leaned together, fish drying on a rack, baskets */
export function setCampProps(p: typeof props) { props = p; }
function drawCampProps(c: C, cx: number, by: number, t: number) {
  if (props.spears) { // three spears leaned together, points up
    const sx = cx - 37, sy = by - 4;
    c.fillStyle = "rgba(0,0,0,.15)"; c.beginPath(); c.ellipse(sx, sy + 1, 5, 1.6, 0, 0, 7); c.fill();
    c.strokeStyle = "#7a5634"; c.lineWidth = 1; c.lineCap = "round"; c.beginPath();
    c.moveTo(sx - 4, sy); c.lineTo(sx + 1, sy - 22); c.moveTo(sx + 4, sy); c.lineTo(sx - 1, sy - 22); c.moveTo(sx, sy + 0.5); c.lineTo(sx, sy - 23); c.stroke();
    c.fillStyle = "#6f6a62"; for (const [dx, dy] of [[1, -22], [-1, -22], [0, -23]]) { c.beginPath(); c.moveTo(sx + dx - 1, sy + dy); c.lineTo(sx + dx + 1, sy + dy); c.lineTo(sx + dx, sy + dy - 4); c.fill(); }
  }
  if (props.fish) { // a drying rack with fish hung by the tail, swaying a little
    const fx = cx - 4, fy = by + 6;
    c.strokeStyle = "#5e4128"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(fx - 9, fy); c.lineTo(fx - 9, fy - 11); c.moveTo(fx + 9, fy); c.lineTo(fx + 9, fy - 11); c.moveTo(fx - 10, fy - 10.5); c.lineTo(fx + 10, fy - 10.5); c.stroke();
    for (let i = 0; i < 4; i++) { const ix = fx - 6 + i * 4, sw = Math.sin(t * 1.3 + i) * 0.5; c.fillStyle = i % 2 ? "#b8a37a" : "#c9b38a"; c.beginPath(); c.ellipse(ix + sw, fy - 6.5, 1.2, 3.2, sw * 0.1, 0, 7); c.fill(); }
  }
  if (props.bow) { // a bow and a quiver of arrows leaned on the spear stack
    const qx = cx - 31, qy = by - 3;
    c.strokeStyle = "#6b4a2c"; c.lineWidth = 1.1; c.beginPath(); c.arc(qx - 9, qy - 10, 9, -1.2, 1.2); c.stroke();
    c.strokeStyle = "rgba(230,220,200,.7)"; c.lineWidth = 0.4; c.beginPath(); c.moveTo(qx - 9 + Math.cos(-1.2) * 9, qy - 10 + Math.sin(-1.2) * 9); c.lineTo(qx - 9 + Math.cos(1.2) * 9, qy - 10 + Math.sin(1.2) * 9); c.stroke();
    c.fillStyle = "#8a5a36"; c.fillRect(qx - 1.5, qy - 9, 3, 9);
    c.strokeStyle = "#d8c8a0"; c.lineWidth = 0.5; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(qx - 1 + i, qy - 9); c.lineTo(qx - 1.5 + i * 1.2, qy - 13); c.stroke(); }
  }
  if (props.torches) { // torches on posts at the edge of camp, lit after dark
    for (const tx of [cx - 30, cx + 30]) {
      const ty = by - 24;
      c.strokeStyle = "#5e4128"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(tx, ty + 18); c.lineTo(tx, ty); c.stroke();
      c.fillStyle = "#3a2a1c"; c.fillRect(tx - 1.6, ty - 2.5, 3.2, 3);
      if (scene.dark > 0.25) {
        const fl = 1 + Math.sin(t * 9 + tx) * 0.15 + Math.sin(t * 23 + tx * 2) * 0.08;
        const gl = c.createRadialGradient(tx, ty - 4, 0, tx, ty - 4, 26 * fl);
        gl.addColorStop(0, `rgba(255,190,90,${0.35 * scene.dark})`); gl.addColorStop(1, "rgba(255,150,60,0)");
        c.fillStyle = gl; c.beginPath(); c.arc(tx, ty - 4, 26 * fl, 0, 7); c.fill();
        c.fillStyle = "#ffb347"; c.beginPath(); c.ellipse(tx, ty - 5 * fl, 2.2, 4 * fl, 0, 0, 7); c.fill();
        c.fillStyle = "#fff0b0"; c.beginPath(); c.ellipse(tx, ty - 4, 1, 2, 0, 0, 7); c.fill();
      }
    }
  }
  if (props.baskets) { // two coiled baskets by the goods
    for (const [bx, s] of [[cx + 3, 1], [cx + 9, 0.8]] as const) {
      const yy = by - 5;
      c.fillStyle = "#a9864f"; c.beginPath(); c.moveTo(bx - 3.5 * s, yy - 5 * s); c.lineTo(bx + 3.5 * s, yy - 5 * s); c.lineTo(bx + 2.6 * s, yy); c.lineTo(bx - 2.6 * s, yy); c.closePath(); c.fill();
      c.strokeStyle = "rgba(90,65,35,.6)"; c.lineWidth = 0.4; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(bx - 3.4 * s + k * 0.2, yy - 5 * s + k * 1.25 * s); c.lineTo(bx + 3.4 * s - k * 0.2, yy - 5 * s + k * 1.25 * s); c.stroke(); }
      c.fillStyle = "#7d5f35"; c.beginPath(); c.ellipse(bx, yy - 5 * s, 3.5 * s, 1 * s, 0, 0, 7); c.fill();
    }
  }
  if (props.quern) { // v0.142: the quern by the goods, with a little spilled meal
    const qx = cx + 22, qy = by + 6;
    c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(qx, qy + 1, 8, 2.2, 0, 0, 7); c.fill();
    c.fillStyle = "rgba(235,222,190,.55)"; c.beginPath(); c.ellipse(qx + 5, qy + 0.5, 3, 1, 0, 0, 7); c.fill();
    if (props.quern === "saddle") { // a long hollowed slab and the rubbing stone on it
      c.fillStyle = "#77706a"; c.beginPath(); c.ellipse(qx, qy - 1.5, 7.5, 2.6, -0.08, 0, 7); c.fill();
      c.fillStyle = "#8d8780"; c.beginPath(); c.ellipse(qx, qy - 2.4, 6, 1.6, -0.08, 0, 7); c.fill();
      c.fillStyle = "#615a54"; c.beginPath(); c.ellipse(qx - 1 + Math.sin(t * 0.0012) * 0.6, qy - 3.4, 3, 1.3, 0, 0, 7); c.fill();
    } else { // two round stones, the upper with a hopper hole and a wooden handle
      c.fillStyle = "#6c6660"; c.fillRect(qx - 5, qy - 4, 10, 3); c.beginPath(); c.ellipse(qx, qy - 1, 5, 1.6, 0, 0, 7); c.fill();
      c.fillStyle = "#837d76"; c.fillRect(qx - 5, qy - 7, 10, 3); c.beginPath(); c.ellipse(qx, qy - 4, 5, 1.6, 0, 0, 7); c.fill();
      c.fillStyle = "#9a948c"; c.beginPath(); c.ellipse(qx, qy - 7, 5, 1.6, 0, 0, 7); c.fill();
      c.fillStyle = "#4a443f"; c.beginPath(); c.ellipse(qx, qy - 7, 1.2, 0.5, 0, 0, 7); c.fill();
      c.strokeStyle = "#6b4a2b"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(qx + 3.6, qy - 7.4); c.lineTo(qx + 3.6, qy - 11.5); c.stroke();
    }
  }
}

let hideFrame = false;
/** v0.128: a hide laced into a pole frame to dry, once hides are cured and there are some in store */
export function setHideFrame(on: boolean) { hideFrame = on; }
function drawHideFrame(c: C, sx: number, sy: number) {
  c.fillStyle = "rgba(0,0,0,.16)"; c.beginPath(); c.ellipse(sx + 1, sy + 1, 9, 2.6, 0, 0, 7); c.fill();
  // the hide, stretched and pale where the fat has been scraped off, darker at the edges
  c.fillStyle = "#c9a074"; c.beginPath(); c.moveTo(sx - 5, sy - 17); c.quadraticCurveTo(sx, sy - 19, sx + 5, sy - 17); c.lineTo(sx + 6, sy - 6); c.quadraticCurveTo(sx, sy - 4, sx - 6, sy - 6); c.closePath(); c.fill();
  c.fillStyle = "rgba(120,80,45,.45)"; c.beginPath(); c.ellipse(sx, sy - 11.5, 3, 4, 0, 0, 7); c.fill();
  // lacing from the hide's edge to the poles
  c.strokeStyle = "rgba(70,50,30,.75)"; c.lineWidth = 0.4; c.beginPath();
  for (let i = 0; i < 4; i++) { const yy = sy - 16 + i * 3.3; c.moveTo(sx - 5.5, yy); c.lineTo(sx - 8, yy); c.moveTo(sx + 5.5, yy); c.lineTo(sx + 8, yy); }
  c.stroke();
  // the frame: two uprights and two crossbars
  c.strokeStyle = "#5e4128"; c.lineWidth = 1.1; c.lineCap = "round"; c.beginPath();
  c.moveTo(sx - 8, sy); c.lineTo(sx - 8, sy - 21); c.moveTo(sx + 8, sy); c.lineTo(sx + 8, sy - 21);
  c.moveTo(sx - 9, sy - 19); c.lineTo(sx + 9, sy - 19); c.moveTo(sx - 9, sy - 4); c.lineTo(sx + 9, sy - 4); c.stroke();
}

let nutShell = "#a0703a";
/** v0.122: the colour of this place's nuts */
export function setNutShell(c: string) { nutShell = c; }
let fireSetting = false;
/** v0.82: fires burning against the rock at the bottom of working shafts */
export function setFireSetting(on: boolean) { fireSetting = on; }
let trees: [string, number][] = [["pine", 0.3], ["birch", 0.42], ["oak", 1]];
/** v0.93: trees that die when cut instead of springing again from the stump */
const NO_COPPICE = new Set(["pine", "larch", "cypress", "palm"]);
export function setGrazer(k: string, f?: { form: string; fruit: string }, tr?: [string, number][]) { grazer = k; if (f) flora = f; if (tr) trees = tr; }
export function setScene(wind: number, season: number, dark = 0) { scene.wind = wind; scene.season = season; scene.dark = dark; }
/** a window: dark glass by day, warm lamplight at night */
const pane = (c: C, x: number, y: number, w: number, h: number, lit = true) => {
  c.fillStyle = "#3a2a1e"; c.fillRect(x - 0.8, y - 0.8, w + 1.6, h + 1.6);
  const n = lit ? scene.dark : 0;
  c.fillStyle = n > 0.15 ? `rgb(${120 + 135 * n},${100 + 110 * n},${70 + 50 * n})` : "#5d7486";
  c.fillRect(x, y, w, h);
  if (n <= 0.15) { c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(x, y, w * 0.4, h * 0.4); }
  c.fillStyle = "#3a2a1e"; c.fillRect(x + w / 2 - 0.4, y, 0.8, h); c.fillRect(x, y + h / 2 - 0.4, w, 0.8);
};
const h01 = (x: number, y: number) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };

// ---------- resource nodes (x, y = bottom centre of the tile) ----------
/** mix two #rrggbb colors */
const mix = (a: string, b: string, f: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(",")})`;
};

export function drawNode(c: C, type: string, x: number, y: number, scale: number, frac: number, t: number, busy: boolean, tint?: string) {
  const s = scale;
  switch (type) {
    case "tree": {
      const k = s * (0.65 + 0.35 * frac), r = h01(x, y), kind = tint ?? (trees.find(([, p]) => r < p) ?? trees[trees.length - 1])[0]; // v0.89: the world says which tree
      // the wind bends the crown more than the trunk; a tree being felled shudders
      const gust = 0.6 + 0.4 * Math.sin(t * 0.35 + x * 0.013);
      let sway = Math.sin(t * (1.1 + r * 0.6) + x * 0.05) * (0.6 + scene.wind * 1.4) * gust;
      if (busy) sway += Math.sin(t * 40) * 1.4;
      // v0.93: a felled tree. Broadleaves spring again from the stump in a ring of straight rods (a coppice stool);
      // pines, larch, cypress and palms die back to a stump and come again only from a seedling
      if (frac < 0.4) {
        const g2 = frac / 0.4, bare = scene.season === 3, autumn = scene.season === 2;
        shadow(c, x + 2, y - 1, 8 * s, 3 * s);
        c.fillStyle = "#6b4a2b"; c.beginPath(); c.ellipse(x, y - 1.5 * s, 5.5 * s, 2.6 * s, 0, 0, 7); c.fill();
        c.fillStyle = "#c8a878"; c.beginPath(); c.ellipse(x, y - 2.4 * s, 4.2 * s, 1.7 * s, 0, 0, 7); c.fill();
        c.strokeStyle = "rgba(110,80,50,.6)"; c.lineWidth = 0.5 * s; c.beginPath(); c.ellipse(x, y - 2.4 * s, 2.2 * s, 0.9 * s, 0, 0, 7); c.stroke();
        if (NO_COPPICE.has(kind)) {
          if (g2 > 0.15) { // a seedling beside the stump
            const hgt = 4 + g2 * 14, sx = x + 6 * s;
            c.fillStyle = "#5a3c22"; c.fillRect(sx - 0.5 * s, y - hgt * 0.4 * s, 1 * s, hgt * 0.4 * s);
            c.fillStyle = kind === "palm" ? "#4a8a3e" : "#2c6340";
            c.beginPath(); c.moveTo(sx - 3 * s * g2 - 1.5 * s, y - hgt * 0.3 * s); c.lineTo(sx + sway * 0.2, y - hgt * s); c.lineTo(sx + 3 * s * g2 + 1.5 * s, y - hgt * 0.3 * s); c.fill();
          }
          return;
        }
        const n = 7, hgt = 6 + g2 * 30, pale = kind === "birch" || kind === "eucalyptus";
        c.strokeStyle = pale ? "#ddd6c8" : "#7a5a38"; c.lineWidth = 1.1 * s; c.lineCap = "round";
        const tips: [number, number][] = [];
        for (let i = 0; i < n; i++) {
          const a = (i / (n - 1) - 0.5) * 0.9, hh = hgt * (0.75 + 0.25 * Math.sin(i * 2.3 + x)), bx = x + (i - n / 2) * 1.2 * s;
          const tx = bx + Math.sin(a) * hh * 0.35 * s + sway * 0.4 * (hh / 36), ty = y - 2.5 * s - Math.cos(a) * hh * s;
          c.beginPath(); c.moveTo(bx, y - 2.5 * s); c.lineTo(tx, ty); c.stroke();
          tips.push([tx, ty]);
        }
        // leaves in pairs up each rod, thinning toward the base, so the rods still show
        if (!bare) tips.forEach(([tx, ty], i) => { for (let j = 0; j < 2; j++) circle(c, tx + (j ? 1.6 : -1.2) * s, ty + j * 4 * s + 1 * s, (1.1 + g2 * 1.5) * s, autumn ? (j ? "#c89a3a" : "#b06a2a") : (i + j) % 2 ? "#5a9a4a" : "#3e7a3a"); });
        return;
      }
      shadow(c, x + 3, y - 2, 13 * k, 4.5 * k);
      // v0.71: the trees of each place
      if (kind === "palm") {
        c.strokeStyle = "#8a7050"; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(x, y - 1); c.quadraticCurveTo(x + 4 * k, y - 16 * k, x + 2 * k + sway * 0.3, y - 30 * k); c.stroke();
        c.strokeStyle = "rgba(60,40,20,.35)"; c.lineWidth = 0.8 * k; for (let i = 1; i < 6; i++) { const yy = y - i * 5 * k; c.beginPath(); c.moveTo(x - 1.5 * k + i * 0.5 * k, yy); c.lineTo(x + 1.5 * k + i * 0.5 * k, yy - 1 * k); c.stroke(); }
        const tx = x + 2 * k + sway * 0.3, ty = y - 30 * k;
        c.strokeStyle = "#3e7a3a"; c.lineWidth = 2.2 * k;
        for (let i = 0; i < 8; i++) { const a = -Math.PI + (i / 7) * Math.PI + sway * 0.03; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * 8 * k, ty + Math.sin(a) * 8 * k - 3 * k, tx + Math.cos(a) * 14 * k, ty + Math.sin(a) * 5 * k + 5 * k); c.stroke(); }
        return;
      }
      if (kind === "acacia") { // a flat-topped umbrella thorn
        c.strokeStyle = "#5a4430"; c.lineWidth = 2.4 * k; c.beginPath(); c.moveTo(x, y - 1); c.lineTo(x, y - 12 * k); c.lineTo(x - 7 * k, y - 20 * k); c.moveTo(x, y - 12 * k); c.lineTo(x + 8 * k, y - 21 * k); c.stroke();
        const dry = scene.season === 1 || scene.season === 2;
        c.fillStyle = dry ? "#7a7a3a" : "#4a7a34"; c.beginPath(); c.ellipse(x + sway * 0.6, y - 22 * k, 15 * k, 4 * k, 0, 0, 7); c.fill();
        c.fillStyle = dry ? "#8e8e48" : "#5a8e40"; c.beginPath(); c.ellipse(x - 2 * k + sway * 0.6, y - 23.5 * k, 11 * k, 2.6 * k, 0, 0, 7); c.fill();
        return;
      }
      if (kind === "eucalyptus") { // a tall pale gum with a thin, drooping grey-green crown
        c.fillStyle = "#e4dccc"; c.fillRect(x - 2 * k, y - 26 * k, 4 * k, 26 * k);
        c.fillStyle = "#b8a890"; c.fillRect(x - 2 * k, y - 10 * k, 4 * k, 2 * k); c.fillRect(x + 0.5 * k, y - 18 * k, 1.5 * k, 3 * k);
        for (const [dx, dy, rr] of [[-6, -27, 5], [5, -29, 5.5], [0, -33, 5], [-2, -24, 3.5], [7, -24, 3]]) circle(c, x + dx * k + sway * 0.7, y + dy * k, rr * k, "rgba(110,140,110,.9)");
        return;
      }
      if (kind === "jungle") { // a rainforest giant: buttress roots, tall trunk, layered dark crown and a liana
        c.fillStyle = "#6a5840"; c.beginPath(); c.moveTo(x - 7 * k, y - 1); c.lineTo(x - 2 * k, y - 8 * k); c.lineTo(x + 2 * k, y - 8 * k); c.lineTo(x + 7 * k, y - 1); c.closePath(); c.fill();
        c.fillRect(x - 2 * k, y - 26 * k, 4 * k, 20 * k);
        for (const [dx, dy, rr, col] of [[-8, -26, 8, "#1e4a24"], [8, -27, 8, "#1e4a24"], [0, -31, 9, "#25592a"], [-4, -34, 6, "#2e6a32"], [5, -35, 5, "#3a7a3a"]] as const) circle(c, x + dx * k + sway * 0.5, y + dy * k, rr * k, col);
        c.strokeStyle = "#3a5a2a"; c.lineWidth = 0.8 * k; c.beginPath(); c.moveTo(x + 6 * k + sway * 0.5, y - 22 * k); c.quadraticCurveTo(x + 9 * k, y - 12 * k, x + 5 * k, y - 4 * k); c.stroke();
        return;
      }
      if (kind === "olive") { // a gnarled olive, silver-green
        c.strokeStyle = "#6a5a48"; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(x - 2 * k, y - 1); c.quadraticCurveTo(x + 3 * k, y - 7 * k, x - 1 * k, y - 13 * k); c.stroke();
        for (const [dx, dy, rr, col] of [[-6, -14, 6, "#6a7a5a"], [6, -15, 6, "#6a7a5a"], [0, -18, 6.5, "#7e8e6a"], [-3, -20, 3.5, "#9aa684"]] as const) circle(c, x + dx * k + sway * 0.6, y + dy * k, rr * k, col);
        return;
      }
      if (kind === "cypress") { // a tall dark flame of a cypress (or hinoki)
        c.fillStyle = "#5a3c22"; c.fillRect(x - 1.5 * k, y - 6 * k, 3 * k, 6 * k);
        c.fillStyle = "#1e3e26"; c.beginPath(); c.moveTo(x, y - 4 * k); c.quadraticCurveTo(x - 7 * k, y - 16 * k, x + sway * 0.6, y - 36 * k); c.quadraticCurveTo(x + 7 * k, y - 16 * k, x, y - 4 * k); c.fill();
        c.fillStyle = "#2a5232"; c.beginPath(); c.moveTo(x - 1 * k, y - 6 * k); c.quadraticCurveTo(x - 5 * k, y - 16 * k, x + sway * 0.6, y - 34 * k); c.quadraticCurveTo(x - 1 * k, y - 16 * k, x - 1 * k, y - 6 * k); c.fill();
        if (scene.season === 3) { c.fillStyle = "rgba(245,248,255,.7)"; c.beginPath(); c.ellipse(x - 2 * k + sway * 0.3, y - 22 * k, 2 * k, 5 * k, 0.2, 0, 7); c.fill(); }
        return;
      }
      if (kind === "larch") { // the Siberian larch: a conifer that goes gold in autumn and drops its needles for winter
        c.fillStyle = "#5a3c22"; c.fillRect(x - 1.6 * k, y - 30 * k, 3.2 * k, 30 * k);
        const se = scene.season;
        if (se === 3) { c.strokeStyle = "#4e3a26"; c.lineWidth = 0.9 * k; for (let i = 0; i < 6; i++) { const yy = y - (8 + i * 4) * k, l = (10 - i * 1.3) * k; c.beginPath(); c.moveTo(x - l, yy + 2 * k); c.lineTo(x, yy); c.lineTo(x + l, yy + 2 * k); c.stroke(); } c.fillStyle = "rgba(245,248,255,.8)"; c.fillRect(x - 6 * k, y - 13 * k, 12 * k, 1.2 * k); return; }
        const col = se === 2 ? ["#c89a2a", "#e0b840"] : se === 0 ? ["#5a9a4a", "#7ab85a"] : ["#3e7a3a", "#5a9a4a"];
        for (let i = 0; i < 4; i++) { const b = y - (6 + i * 6) * k, half = (10 - i * 2) * k, sw = sway * (0.3 + i / 8); c.fillStyle = col[0]; c.beginPath(); c.moveTo(x - half + sw * 0.5, b); c.lineTo(x + sw, b - 10 * k); c.lineTo(x + half + sw * 0.5, b); c.closePath(); c.fill(); c.fillStyle = col[1]; c.beginPath(); c.moveTo(x - half + sw * 0.5, b); c.lineTo(x + sw, b - 10 * k); c.lineTo(x - half * 0.2 + sw * 0.6, b); c.closePath(); c.fill(); }
        return;
      }
      if (kind === "pine") {
        c.fillStyle = "#5a3c22"; c.fillRect(x - 2 * k, y - 10 * k, 4 * k, 10 * k);
        const tiers = [[0, 13, 11], [9, 10.5, 10], [17, 8, 9], [24, 5, 8]];
        for (const [up, half, ht] of tiers) {
          const b = y - 7 * k - up * k, sw = sway * (0.3 + up / 30);
          c.fillStyle = "#1f4a2e"; c.beginPath(); c.moveTo(x - half * k + sw * 0.5, b); c.lineTo(x + sw, b - ht * k - 6 * k); c.lineTo(x + half * k + sw * 0.5, b); c.closePath(); c.fill();
          c.fillStyle = "#2c6340"; c.beginPath(); c.moveTo(x - half * k + sw * 0.5, b); c.lineTo(x + sw, b - ht * k - 6 * k); c.lineTo(x - half * 0.15 * k + sw * 0.6, b); c.closePath(); c.fill();
          if (scene.season === 3) { c.fillStyle = "rgba(245,248,255,.85)"; c.beginPath(); c.moveTo(x - half * 0.7 * k + sw * 0.6, b - 2 * k); c.lineTo(x + sw, b - ht * k - 6 * k); c.lineTo(x - half * 0.1 * k + sw * 0.7, b - 3 * k); c.closePath(); c.fill(); }
        }
        return;
      }
      const autumn = scene.season === 2, bare = scene.season === 3;
      if (kind === "birch") {
        c.fillStyle = "#e8e4da"; c.fillRect(x - 1.8 * k, y - 22 * k, 3.6 * k, 22 * k);
        c.fillStyle = "#3a3632"; for (let i = 0; i < 4; i++) c.fillRect(x - 1.8 * k + (i % 2) * 1.6 * k, y - (5 + i * 5) * k, 2 * k, 0.9 * k);
      } else {
        c.fillStyle = "#6b4a2b"; c.fillRect(x - 2.6 * k, y - 15 * k, 5.2 * k, 15 * k);
        c.fillStyle = "#523820"; c.fillRect(x + 0.6 * k, y - 15 * k, 2 * k, 15 * k);
      }
      if (bare) {
        // winter: bare branches with a little snow
        c.strokeStyle = kind === "birch" ? "#d8d4ca" : "#5d4128"; c.lineWidth = 1.3 * k; c.lineCap = "round";
        const top = kind === "birch" ? 22 : 15;
        for (const [dx, dy] of [[-8, -12], [7, -13], [-4, -20], [5, -21], [0, -24]]) { c.beginPath(); c.moveTo(x, y - top * k + 4 * k); c.lineTo(x + dx * k + sway * 0.6, y - top * k + dy * k * 0.6 - 4 * k); c.stroke(); }
        return;
      }
      const pal = kind === "birch" ? (autumn ? ["#c9a227", "#dcb83a", "#ecd060"] : ["#4f8a3a", "#62a046", "#86c05a"])
        : autumn ? (r > 0.75 ? ["#9a2f1c", "#c2452a", "#e06a3a"] : ["#b5631c", "#d58628", "#efb04a"]) : ["#2a5a2a", "#356d32", "#4c8a40"];
      const cy = y - (kind === "birch" ? 26 : 22) * k, R = (kind === "birch" ? 7 : 9.5) * k;
      // dark underside, then the body, then sunlit tufts on the upper left
      for (const [dx, dy, rr, ci] of [[-6, 4, 0.8, 0], [6, 4, 0.8, 0], [0, 1, 1, 0], [-5, -1, 0.75, 1], [5, -2, 0.75, 1], [0, -5, 0.8, 1], [-3, -7, 0.45, 2], [2, -8, 0.35, 2], [-6, -3, 0.35, 2]] as const) {
        const sw = sway * (0.6 + (-dy + 6) / 20);
        circle(c, x + dx * k * (R / (9.5 * k)) + sw, cy + dy * k * (R / (9.5 * k)), R * rr, pal[ci]);
      }
      if (autumn && Math.sin(t * 0.7 + r * 50) > 0.985) circle(c, x + 4 * k + sway, cy + 10 * k + (t * 20 % 10), 1.2 * k, pal[1]); // a falling leaf
      return;
    }
    case "litter": { // restart #7: a drift of dry leaves on the ground, browner in winter, a few bright ones in autumn
      const k = s * (0.55 + 0.45 * frac), pal = scene.season === 2 ? ["#b8732a", "#c9902f", "#9a5a22", "#d4a43c"] : scene.season === 3 ? ["#7a5a3a", "#6a4c30", "#8a6a48", "#5c4228"] : ["#8a6a3c", "#9c7a44", "#6f5a34", "#a8884c"];
      c.fillStyle = "rgba(60,40,20,.25)"; c.beginPath(); c.ellipse(x, y - 4, 12 * k, 4.5 * k, 0, 0, 7); c.fill();
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = (i % 5) * 2.2 * k; c.fillStyle = pal[i % 4]; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 1.4, y - 5 - Math.sin(a) * r * 0.5 - (i % 3) * k, 2.6 * k, 1.4 * k, a, 0, 7); c.fill(); }
      return;
    }
    case "deadwood": {
      shadow(c, x, y - 4, 11 * s);
      c.lineCap = "round";
      const n = Math.max(1, Math.ceil(frac * 4));
      const sticks = [[-10, -6, 8, -10], [-7, -12, 10, -5], [-9, -3, 6, -13], [-3, -4, 11, -11]];
      for (let i = 0; i < n; i++) {
        const [a, b, d, e] = sticks[i];
        c.strokeStyle = i % 2 ? "#7a5634" : "#8f6840"; c.lineWidth = 2.6 * s;
        c.beginPath(); c.moveTo(x + a * s, y + b * s); c.lineTo(x + d * s, y + e * s); c.stroke();
      }
      return;
    }
    case "rock": {
      const k = s * (0.6 + 0.4 * frac);
      shadow(c, x, y - 3, 12 * k);
      c.fillStyle = tint ? mix("#7d7f84", tint, 0.55) : "#7d7f84";
      c.beginPath(); c.moveTo(x - 12 * k, y - 3); c.lineTo(x - 9 * k, y - 12 * k); c.lineTo(x - 1 * k, y - 15 * k); c.lineTo(x + 8 * k, y - 11 * k); c.lineTo(x + 12 * k, y - 3); c.closePath(); c.fill();
      c.fillStyle = tint ? mix("#9a9ca1", tint, 0.45) : "#9a9ca1";
      c.beginPath(); c.moveTo(x - 8 * k, y - 11 * k); c.lineTo(x - 1 * k, y - 14 * k); c.lineTo(x + 4 * k, y - 11 * k); c.lineTo(x - 3 * k, y - 8 * k); c.closePath(); c.fill();
      circle(c, x + 9 * k, y - 4, 3.5 * k, "#6c6e73");
      return;
    }
    case "grass": {
      c.lineCap = "round"; c.lineWidth = 1.6 * s;
      const n = Math.max(3, Math.round(9 * frac));
      for (let i = 0; i < n; i++) {
        const bx = x + (i - n / 2) * 2.4 * s, sway = Math.sin(t * 2 + i + x * 0.1) * 2.5;
        c.strokeStyle = i % 2 ? "#b9c46a" : "#9fb456";
        c.beginPath(); c.moveTo(bx, y - 2); c.quadraticCurveTo(bx + sway * 0.5, y - 10 * s, bx + sway, y - (14 + (i % 3) * 3) * s); c.stroke();
      }
      return;
    }
    case "game": { // a game trail: hoofprints in the grass, and a deer grazing while the herd lasts
      c.fillStyle = "rgba(70,50,30,.45)";
      for (let i = 0; i < 6; i++) { const px = x - 10 * s + i * 4 * s, py = y - 3 - (i % 2) * 3 * s; c.beginPath(); c.ellipse(px, py, 1.1 * s, 1.6 * s, 0.3, 0, 7); c.fill(); c.beginPath(); c.ellipse(px + 1.6 * s, py, 1.1 * s, 1.6 * s, -0.3, 0, 7); c.fill(); }
      // v0.56: in the autumn rut a second animal stands by. v0.68: the big game of this place
      for (let n = 0; n < (scene.season === 2 && frac > 0.5 ? 2 : 1); n++)
      if (frac > 0.15) {
        const k = s * (0.75 + 0.25 * frac) * (n ? 0.85 : 1), dx = x + 2 * s - n * 14 * s;
        c.save(); c.translate(dx, y - 2 + n * 4 * s); c.scale(k, k); drawCritter(c, grazer, 0, 0, n ? -1 : 1, false, t + x + n * 2, 0.3); c.restore();
      }
      return;
    }
    case "fish": { // a fishing spot: rings spreading on the water by the bank, and now and then a fish
      const k = s;
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.5 + i / 3 + h01(x, y)) % 1;
        c.strokeStyle = `rgba(210,235,255,${0.55 * (1 - ph) * (0.4 + 0.6 * frac)})`; c.lineWidth = 1.2;
        c.beginPath(); c.ellipse(x, y - 6 * k, (3 + ph * 11) * k, (1.2 + ph * 4) * k, 0, 0, 7); c.stroke();
      }
      // v0.56: in the spring and autumn runs fish leap often, two and three at a time; in winter hardly ever
      const run = scene.season === 0 || scene.season === 2, period = run ? 2.2 : scene.season === 3 ? 11 : 6;
      for (let n = 0; n < (run ? 3 : 1); n++) {
      const j = (t * 0.7 + h01(y + n * 7, x) * 9 + n * 0.8) % period;
      if (j < 0.7 && frac > 0.2) {
        const a = j / 0.7, fx = x - 6 * k + a * 12 * k + (n - 1) * 5 * k, fy = y - 6 * k - Math.sin(a * Math.PI) * 9 * k;
        c.save(); c.translate(fx, fy); c.rotate(-0.9 + a * 1.8);
        c.fillStyle = "#b8c4cc"; c.beginPath(); c.ellipse(0, 0, 4 * k, 1.6 * k, 0, 0, 7); c.fill();
        c.beginPath(); c.moveTo(-3.5 * k, 0); c.lineTo(-6 * k, -2 * k); c.lineTo(-6 * k, 2 * k); c.closePath(); c.fill();
        c.restore();
      }
      }
      c.fillStyle = "#6b4a2c"; c.fillRect(x + 7 * k, y - 12 * k, 1.6 * k, 9 * k); // a marker stake on the bank
      return;
    }
    case "obsidian": { // v0.57: a black glassy flow, conchoidal fractures catching the light
      shadow(c, x, y - 2, 11 * s);
      c.fillStyle = "#16141a"; c.beginPath(); c.moveTo(x - 11 * s, y - 2); c.lineTo(x - 6 * s, y - 11 * s); c.lineTo(x + 2 * s, y - 13 * s); c.lineTo(x + 10 * s, y - 6 * s); c.lineTo(x + 9 * s, y - 1); c.closePath(); c.fill();
      c.fillStyle = "#2c2836"; c.beginPath(); c.moveTo(x - 6 * s, y - 11 * s); c.lineTo(x + 2 * s, y - 13 * s); c.lineTo(x - 1 * s, y - 6 * s); c.closePath(); c.fill();
      c.strokeStyle = "rgba(180,190,230,.55)"; c.lineWidth = 0.8;
      for (const [ax, ay, r] of [[-3, -7, 3], [4, -6, 2.5], [0, -10, 1.8]]) { c.beginPath(); c.arc(x + ax * s, y + ay * s, r * s, -2.4, -0.6); c.stroke(); }
      c.fillStyle = `rgba(220,230,255,${0.35 + 0.3 * Math.sin(t * 1.3 + x)})`; c.fillRect(x - 1 * s, y - 11 * s, 1.5 * s, 1.5 * s); // a glint
      for (let i = 0; i < Math.round(frac * 4); i++) { c.fillStyle = "#1e1b24"; c.beginPath(); c.ellipse(x - 9 * s + i * 5 * s, y - 0.5, 1.6 * s, 0.9 * s, 0.4, 0, 7); c.fill(); }
      return;
    }
    case "saltlick": { // v0.57: a white crust on bare trampled ground, hoofprints all round it
      c.fillStyle = "rgba(120,100,70,.45)"; c.beginPath(); c.ellipse(x, y - 4, 13 * s, 6 * s, 0, 0, 7); c.fill();
      c.fillStyle = `rgba(245,242,232,${0.5 + 0.45 * frac})`; c.beginPath(); c.ellipse(x - 1 * s, y - 5, 8 * s * (0.5 + 0.5 * frac), 3.5 * s, 0.1, 0, 7); c.fill();
      c.fillStyle = "rgba(255,255,255,.8)"; for (let i = 0; i < 5; i++) c.fillRect(x - 6 * s + i * 3 * s, y - 6 - (i % 2) * 1.5, 1.2, 1.2);
      c.fillStyle = "rgba(70,50,30,.5)"; for (let i = 0; i < 6; i++) { const a = i * 1.05; c.beginPath(); c.ellipse(x + Math.cos(a) * 11 * s, y - 4 + Math.sin(a) * 5 * s, 0.9 * s, 1.3 * s, 0, 0, 7); c.fill(); }
      return;
    }
    case "meteorite": { // v0.57: a fallen star: a pitted, rust-streaked iron lump in a shallow crater
      c.fillStyle = "rgba(90,70,50,.45)"; c.beginPath(); c.ellipse(x, y - 3, 14 * s, 6 * s, 0, 0, 7); c.fill();
      c.strokeStyle = "rgba(60,45,30,.6)"; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y - 3, 14 * s, 6 * s, 0, 3.4, 6.0); c.stroke();
      const k = s * (0.6 + 0.4 * frac);
      c.fillStyle = "#3e3a38"; c.beginPath(); c.moveTo(x - 7 * k, y - 3); c.quadraticCurveTo(x - 8 * k, y - 11 * k, x - 1 * k, y - 12 * k); c.quadraticCurveTo(x + 8 * k, y - 11 * k, x + 7 * k, y - 4); c.closePath(); c.fill();
      c.fillStyle = "#7a4a2a"; c.beginPath(); c.ellipse(x + 3 * k, y - 6 * k, 3 * k, 2 * k, 0.4, 0, 7); c.fill(); // rust
      c.fillStyle = "#252220"; for (const [ax, ay] of [[-3, -8], [1, -10], [-1, -5], [4, -9]]) { c.beginPath(); c.arc(x + ax * k, y + ay * k, 1.1 * k, 0, 7); c.fill(); } // regmaglypts, thumbprints from the fall
      c.fillStyle = "rgba(200,210,220,.6)"; c.fillRect(x - 4 * k, y - 10 * k, 1.5 * k, 1 * k);
      return;
    }
    case "flint": { // flint nodules weathering out of chalky ground: black glassy knobs in white cortex
      const k = s * (0.6 + 0.4 * frac);
      shadow(c, x, y - 2, 11 * k, 3.5 * k);
      const knobs = [[-6, -4, 5], [2, -5, 6], [7, -3, 4], [-1, -9, 4.5]];
      for (const [dx, dy, r] of knobs) {
        c.fillStyle = "#e8e4d6"; c.beginPath(); c.ellipse(x + dx * k, y + dy * k, r * k, r * 0.8 * k, 0.3, 0, 7); c.fill();
        c.fillStyle = "#23252b"; c.beginPath(); c.ellipse(x + dx * k + 0.6 * k, y + dy * k + 0.3 * k, r * 0.6 * k, r * 0.5 * k, 0.3, 0, 7); c.fill();
        c.fillStyle = "rgba(255,255,255,.45)"; c.beginPath(); c.ellipse(x + dx * k - r * 0.15 * k, y + dy * k - r * 0.15 * k, r * 0.2 * k, r * 0.12 * k, 0.3, 0, 7); c.fill();
      }
      return;
    }
    case "berry": {
      shadow(c, x, y - 3, 11 * s);
      const se0 = scene.season, ripe = se0 === 1 || se0 === 2;
      if (flora.form === "palm") { // v0.70: a date or açaí palm, fruit hanging under the crown
        c.strokeStyle = "#7a6248"; c.lineWidth = 2.6 * s; c.beginPath(); c.moveTo(x, y - 3); c.quadraticCurveTo(x + 3 * s, y - 14 * s, x + 1 * s, y - 26 * s); c.stroke();
        const tx = x + 1 * s, ty = y - 26 * s, sway = Math.sin(t * 0.8 * scene.wind + x) * 0.08;
        c.strokeStyle = "#3e7a3a"; c.lineWidth = 2 * s;
        for (let k = 0; k < 7; k++) { const a = -Math.PI + (k / 6) * Math.PI + sway; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * 7 * s, ty + Math.sin(a) * 7 * s - 3 * s, tx + Math.cos(a) * 12 * s, ty + Math.sin(a) * 5 * s + 4 * s); c.stroke(); }
        const n = Math.round(frac * 6 * (ripe ? 1 : 0.4));
        for (let i = 0; i < n; i++) circle(c, tx - 3 * s + (i % 3) * 3 * s, ty + 3 * s + Math.floor(i / 3) * 2.4 * s, 1.5 * s, flora.fruit);
        return;
      }
      if (flora.form === "tuber") { // v0.70: a low leafy plant with pale flowers, the tubers showing at the soil
        c.fillStyle = "rgba(90,66,40,.5)"; c.beginPath(); c.ellipse(x, y - 3, 10 * s, 3 * s, 0, 0, 7); c.fill();
        const n = Math.round(frac * 4);
        for (let i = 0; i < n; i++) { c.fillStyle = flora.fruit; c.beginPath(); c.ellipse(x - 6 * s + i * 4 * s, y - 3, 2 * s, 1.4 * s, 0.3, 0, 7); c.fill(); }
        if (se0 !== 3) { for (const [dx, dy, r] of [[-4, -8, 4.5], [4, -8, 4], [0, -11, 4.5]]) circle(c, x + dx * s, y + dy * s, r * s, se0 === 2 ? "#6a7a3a" : "#3e7a3a"); if (se0 <= 1) for (const [dx, dy] of [[-3, -12], [3, -13], [0, -15]]) circle(c, x + dx * s, y + dy * s, 1.2 * s, "#d8c8f0"); }
        return;
      }
      if (flora.form === "low") { // v0.70: a low mat of shrub, small bright fruit
        const lv = se0 === 3 ? "#4a5a3a" : se0 === 2 ? "#6a6a2e" : "#3a6a34";
        for (const [dx, dy, r] of [[-6, -4, 5], [0, -6, 6], [6, -4, 5], [-2, -3, 4], [3, -3, 4]]) circle(c, x + dx * s, y + dy * s, r * s, lv);
        const dots = [[-7, -5], [-2, -8], [4, -7], [7, -4], [0, -4], [-4, -3]], n = Math.round(frac * dots.length * (ripe || se0 === 3 ? 1 : 0.3));
        for (let i = 0; i < n; i++) circle(c, x + dots[i][0] * s, y + dots[i][1] * s, 1.4 * s, flora.fruit);
        return;
      }
      // v0.41: the bush follows the year: white flowers in spring, red fruit in summer and autumn, bare twigs in winter
      const se = scene.season, leaf = se === 2 ? ["#7a6a2e", "#8a5a26", "#6e7a32"] : se === 3 ? ["#5a5040", "#4e4636", "#5e5444"] : ["#2f6a35", "#2b6131", "#367a3c"];
      if (se === 3) { c.strokeStyle = "#5a4630"; c.lineWidth = 1; for (const [dx, dy] of [[-7, -14], [6, -15], [0, -19], [-3, -10], [8, -9]]) { c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x + dx * s, y + dy * s); c.stroke(); } }
      const sz = se === 3 ? 0.55 : 1;
      circle(c, x - 4 * s, y - 9 * s, 7 * s * sz, leaf[0]);
      circle(c, x + 5 * s, y - 8 * s, 6.5 * s * sz, leaf[1]);
      circle(c, x, y - 13 * s, 7 * s * sz, leaf[2]);
      const dots = [[-6, -11], [3, -14], [6, -7], [-2, -6], [-1, -16], [8, -11], [-7, -6]];
      const n = Math.round(frac * dots.length * (se === 0 ? 0.7 : se === 3 ? 0.3 : 1));
      for (let i = 0; i < n; i++) circle(c, x + dots[i][0] * s, y + dots[i][1] * s, (se === 0 ? 1.4 : 1.8) * s, se === 0 ? "#f4efe6" : se === 3 ? "#7a2a34" : flora.fruit);
      return;
    }
    case "hive": { // v0.135: an old hollow tree with wild bees coming and going from a split in the trunk
      shadow(c, x, y - 3, 13 * s);
      c.fillStyle = "#5a4634"; c.beginPath(); c.moveTo(x - 4.5 * s, y - 2); c.lineTo(x - 3.5 * s, y - 20 * s); c.lineTo(x + 3.5 * s, y - 20 * s); c.lineTo(x + 4.5 * s, y - 2); c.closePath(); c.fill();
      c.strokeStyle = "#5a4634"; c.lineWidth = 2 * s; c.lineCap = "round"; c.beginPath(); c.moveTo(x - 2 * s, y - 19 * s); c.lineTo(x - 8 * s, y - 25 * s); c.moveTo(x + 2 * s, y - 19 * s); c.lineTo(x + 7 * s, y - 27 * s); c.stroke();
      const se = scene.season;
      if (se !== 3) { const leaf = se === 2 ? ["#a8742c", "#bf8c34"] : ["#3f7436", "#4b843e"]; circle(c, x - 8 * s, y - 27 * s, 6 * s, leaf[0]); circle(c, x + 7 * s, y - 29 * s, 6.5 * s, leaf[1]); circle(c, x, y - 31 * s, 5.5 * s, leaf[0]); }
      c.fillStyle = "#1f160f"; c.beginPath(); c.ellipse(x + 0.5 * s, y - 11 * s, 1.4 * s, 3.2 * s, 0, 0, 7); c.fill();
      if (frac > 0.2) { c.fillStyle = "#d9a531"; c.beginPath(); c.ellipse(x + 0.5 * s, y - 10 * s, 0.9 * s, 1.8 * s, 0, 0, 7); c.fill(); }
      if (se === 1 || se === 2) { c.fillStyle = "#2a2014"; for (let i = 0; i < 5; i++) { const a = t * (1.8 + i * 0.37) + i * 1.9, r = (3 + (i % 3) * 2) * s; c.fillRect(x + 0.5 * s + Math.cos(a) * r, y - 11 * s + Math.sin(a * 1.3) * r * 0.6, 0.9 * s, 0.9 * s); } }
      return;
    }
    case "roots": { // v0.196: a clump of tall leaves over a dug patch; fresh earth and pale tubers where it's been worked
      shadow(c, x, y - 2, 9 * s);
      const se = scene.season, sway = Math.sin(t * 0.9 * scene.wind + x * 0.4) * 0.8 * s;
      c.fillStyle = "#5e4630"; c.beginPath(); c.ellipse(x, y - 2, 9 * s, 3 * s, 0, 0, 7); c.fill();
      const leaf = se === 3 ? "#7a6a44" : se === 2 ? "#8a8a3a" : "#4f8a3c";
      c.strokeStyle = leaf; c.lineWidth = 1.6 * s; c.lineCap = "round";
      for (const [dx, h2] of [[-4, 12], [-1, 16], [2, 14], [5, 10], [0, 11]]) { c.beginPath(); c.moveTo(x + dx * s, y - 3); c.quadraticCurveTo(x + dx * s + sway, y - (h2 * 0.6) * s, x + dx * s + sway * 1.6 + dx * 0.3, y - h2 * s); c.stroke(); }
      if (se === 1) { c.fillStyle = "#e9e2c2"; for (const [dx, dy] of [[-1, -16], [2, -14]]) circle(c, x + dx * s + sway * 1.6, y + dy * s, 1.5 * s, "#e9e2c2"); }
      if (frac < 0.9) { for (let i = 0; i < Math.round((1 - frac) * 4) + 1; i++) circle(c, x - 6 * s + i * 3 * s, y - 1, 1.3 * s, "#d8c79a"); }
      return;
    }
    case "nut": { // v0.122: a spreading nut tree; catkins in spring, nuts on the ground in autumn, bare in winter
      shadow(c, x, y - 3, 15 * s);
      const se = scene.season, sway = Math.sin(t * 0.7 * scene.wind + x * 0.3) * 0.6 * s;
      c.strokeStyle = "#5a4230"; c.lineWidth = 2.4 * s; c.lineCap = "round";
      c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x, y - 12 * s); c.moveTo(x, y - 9 * s); c.lineTo(x - 6 * s, y - 16 * s); c.moveTo(x, y - 10 * s); c.lineTo(x + 6 * s, y - 17 * s); c.stroke();
      if (se !== 3) {
        const leaf = se === 2 ? ["#b08a34", "#9a6a2a", "#c09a3a"] : ["#3c7a3a", "#356e34", "#48863f"];
        circle(c, x - 6 * s + sway, y - 17 * s, 6.5 * s, leaf[0]); circle(c, x + 6 * s + sway, y - 18 * s, 6.5 * s, leaf[1]); circle(c, x + sway, y - 22 * s, 7.5 * s, leaf[2]);
        if (se === 0) { c.strokeStyle = "#d8c870"; c.lineWidth = 1 * s; for (const [dx, dy] of [[-8, -15], [5, -14], [0, -18], [8, -19]]) { c.beginPath(); c.moveTo(x + dx * s + sway, y + dy * s); c.lineTo(x + dx * s + sway, y + (dy + 3) * s); c.stroke(); } }
      } else { c.strokeStyle = "#5a4230"; c.lineWidth = 1 * s; for (const [dx, dy] of [[-9, -19], [9, -21], [0, -24], [-3, -21]]) { c.beginPath(); c.moveTo(x, y - 12 * s); c.lineTo(x + dx * s, y + dy * s); c.stroke(); } }
      if (se === 2) { const n = Math.round(frac * 8); for (let i = 0; i < n; i++) { const a = i * 2.4, r = 5 + (i % 3) * 3; circle(c, x + Math.cos(a) * r * s, y - 2 + Math.sin(a) * r * 0.35 * s, 1.5 * s, nutShell); } }
      return;
    }
    case "clay": {
      c.fillStyle = "#b9764a";
      c.beginPath(); c.ellipse(x, y - 7, 13 * s * (0.6 + 0.4 * frac), 6 * s, 0, 0, 7); c.fill();
      c.strokeStyle = "rgba(90,50,25,.6)"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x - 7 * s, y - 8); c.lineTo(x + 2 * s, y - 6); c.moveTo(x - 1 * s, y - 10); c.lineTo(x + 7 * s, y - 8); c.stroke();
      return;
    }
    case "ore": {
      const k = s * (0.65 + 0.35 * frac);
      shadow(c, x, y - 3, 13 * k);
      c.fillStyle = "#55555c";
      c.beginPath(); c.moveTo(x - 13 * k, y - 3); c.lineTo(x - 8 * k, y - 16 * k); c.lineTo(x + 3 * k, y - 19 * k); c.lineTo(x + 12 * k, y - 10 * k); c.lineTo(x + 13 * k, y - 3); c.closePath(); c.fill();
      for (const [a, b] of [[-5, -10], [2, -14], [6, -7], [-8, -6], [0, -6]]) circle(c, x + a * k, y + b * k, 1.9 * k, "#d27a3a");
      if (busy) circle(c, x + 2 * k, y - 14 * k, 2.5 * k + Math.sin(t * 20) * 0.6, "rgba(255,210,140,.7)");
      return;
    }
    case "coppervein": {
      const k = s * (0.65 + 0.35 * frac);
      shadow(c, x, y - 3, 13 * k);
      c.fillStyle = "#6a5a4c";
      c.beginPath(); c.moveTo(x - 13 * k, y - 3); c.lineTo(x - 9 * k, y - 15 * k); c.lineTo(x + 2 * k, y - 18 * k); c.lineTo(x + 12 * k, y - 11 * k); c.lineTo(x + 13 * k, y - 3); c.closePath(); c.fill();
      c.fillStyle = "#3f9e7a"; // malachite green
      c.beginPath(); c.moveTo(x - 7 * k, y - 12 * k); c.lineTo(x + 1 * k, y - 15 * k); c.lineTo(x + 5 * k, y - 9 * k); c.lineTo(x - 3 * k, y - 7 * k); c.closePath(); c.fill();
      for (const [a, b] of [[7, -6], [-9, -6], [3, -5]]) circle(c, x + a * k, y + b * k, 1.8 * k, "#2f6fb5"); // azurite blue
      circle(c, x + 8 * k, y - 11 * k, 1.5 * k, "#c8743a");
      if (busy) circle(c, x + 1 * k, y - 14 * k, 2.5 * k + Math.sin(t * 20) * 0.6, "rgba(255,210,140,.7)");
      return;
    }
    case "galena": {
      const k = s * (0.65 + 0.35 * frac);
      shadow(c, x, y - 3, 12 * k);
      c.fillStyle = "#cfcabb"; // limestone host
      c.beginPath(); c.moveTo(x - 12 * k, y - 3); c.lineTo(x - 10 * k, y - 13 * k); c.lineTo(x + 3 * k, y - 16 * k); c.lineTo(x + 12 * k, y - 9 * k); c.lineTo(x + 12 * k, y - 3); c.closePath(); c.fill();
      c.fillStyle = "#6c7480";
      for (const [a, b, r] of [[-4, -10, 3.2], [3, -12, 2.6], [5, -6, 2.4], [-7, -6, 2]]) c.fillRect(x + (a - r / 2) * k, y + (b - r / 2) * k, r * k, r * k);
      c.fillStyle = "#c6ccd6";
      for (const [a, b] of [[-5, -11], [2.5, -13], [4.5, -7]]) c.fillRect(x + a * k, y + b * k, 1.1 * k, 1.1 * k);
      if (busy) circle(c, x, y - 12 * k, 2.4 * k + Math.sin(t * 20) * 0.6, "rgba(255,210,140,.7)");
      return;
    }
    case "pitchblende": {
      // v0.105: black, pitch-lustred uraninite in a granite vein, with the yellow and green bloom of its weathering
      const k = s * (0.65 + 0.35 * frac);
      shadow(c, x, y - 3, 12 * k);
      c.fillStyle = "#a8988f"; c.beginPath(); c.moveTo(x - 12 * k, y - 3); c.lineTo(x - 7 * k, y - 15 * k); c.lineTo(x + 5 * k, y - 16 * k); c.lineTo(x + 12 * k, y - 7 * k); c.lineTo(x + 11 * k, y - 3); c.closePath(); c.fill();
      c.fillStyle = "#1c1c18"; c.beginPath(); c.moveTo(x - 8 * k, y - 6 * k); c.lineTo(x + 7 * k, y - 13 * k); c.lineTo(x + 8 * k, y - 10 * k); c.lineTo(x - 6 * k, y - 4 * k); c.closePath(); c.fill();
      c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(x - 2 * k, y - 9.5 * k, 3 * k, 0.8 * k);
      for (const [a, b, col] of [[-6, -9, "#e8d030"], [4, -14, "#c8e040"], [8, -6, "#e8c020"]] as [number, number, string][]) circle(c, x + a * k, y + b * k, 1.3 * k, col);
      if (busy) circle(c, x, y - 10 * k, 2.4 * k + Math.sin(t * 20) * 0.6, "rgba(255,210,140,.7)");
      return;
    }
    case "tinlode": {
      const k = s * (0.65 + 0.35 * frac);
      shadow(c, x, y - 3, 12 * k);
      c.fillStyle = "#b9a3a0"; // granite host
      c.beginPath(); c.moveTo(x - 12 * k, y - 3); c.lineTo(x - 8 * k, y - 14 * k); c.lineTo(x + 4 * k, y - 17 * k); c.lineTo(x + 12 * k, y - 8 * k); c.lineTo(x + 12 * k, y - 3); c.closePath(); c.fill();
      c.strokeStyle = "#e9e4d8"; c.lineWidth = 2 * k; // a quartz vein with cassiterite
      c.beginPath(); c.moveTo(x - 9 * k, y - 5 * k); c.lineTo(x + 8 * k, y - 13 * k); c.stroke();
      for (const [a, b] of [[-5, -7], [0, -9], [5, -11.5]]) circle(c, x + a * k, y + b * k, 1.7 * k, "#2a2220");
      if (busy) circle(c, x, y - 10 * k, 2.4 * k + Math.sin(t * 20) * 0.6, "rgba(255,210,140,.7)");
      return;
    }
    case "placer": {
      const k = s * (0.7 + 0.3 * frac);
      c.fillStyle = "rgba(170,150,110,.85)";
      c.beginPath(); c.ellipse(x, y - 5, 13 * k, 5 * k, 0, 0, 7); c.fill();
      for (const [a, b, r, col] of [[-7, -5, 2.2, "#8d8a80"], [-2, -7, 1.8, "#a59e8c"], [4, -4, 2.4, "#7c7a74"], [8, -6, 1.5, "#9b968a"], [1, -3, 1.4, "#2b2624"], [-4, -3, 1.1, "#2b2624"]] as [number, number, number, string][]) circle(c, x + a * k, y + b * k, r * k, col);
      const glint = 0.5 + 0.5 * Math.sin(t * 3 + x);
      circle(c, x + 5 * k, y - 7 * k, 0.9 * k, `rgba(255,224,130,${0.4 + glint * 0.5})`);
      if (busy) { c.strokeStyle = "rgba(200,230,255,.7)"; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y - 5, 6 * k + Math.sin(t * 6) * 2, 2.5 * k, 0, 0, 7); c.stroke(); }
      return;
    }
    case "coal": {
      const k = s * (0.65 + 0.35 * frac);
      shadow(c, x, y - 3, 12 * k);
      // v0.87: brown and dull for lignite, black for bituminous, glassy for anthracite
      const col = tint ?? "#24252a", glassy = col === "#16181e", brown = col === "#4a3a2a";
      for (const [a, b, r] of [[-6, -6, 6], [4, -7, 7], [-1, -12, 6], [8, -3, 4]]) circle(c, x + a * k, y + b * k, r * k, col);
      circle(c, x - 2 * k, y - 14 * k, 2 * k, brown ? "#6a5a44" : glassy ? "#9aa4b8" : "#5a5d68");
      if (glassy) { circle(c, x + 5 * k, y - 10 * k, 1.4 * k, "#c8d0e0"); circle(c, x - 6 * k, y - 8 * k, 1.1 * k, "#8a94a8"); }
      if (brown) { c.strokeStyle = "rgba(120,90,60,.6)"; c.lineWidth = 0.8 * k; c.beginPath(); c.moveTo(x - 9 * k, y - 6 * k); c.lineTo(x - 2 * k, y - 8 * k); c.moveTo(x + 1 * k, y - 9 * k); c.lineTo(x + 9 * k, y - 7 * k); c.stroke(); }
      return;
    }
    case "oil": {
      c.fillStyle = "#121216";
      c.beginPath(); c.ellipse(x, y - 7, 12 * s, 5.5 * s, 0, 0, 7); c.fill();
      c.strokeStyle = `hsla(${(t * 40 + x) % 360},60%,60%,.35)`; c.lineWidth = 1.2;
      c.beginPath(); c.ellipse(x - 2, y - 8, 6 * s, 2.2 * s, 0, 0, 7); c.stroke();
      // v0.95: a flowing well under a timber derrick; then a beam pump nodding over the hole; then a waterflood's
      // injection wellhead beside it
      if (tint === "pump" || tint === "flood") {
        const a = busy ? Math.sin(t * 2.4) * 0.3 : 0.1;
        c.fillStyle = "#3b3f49"; c.fillRect(x - 10, y - 7, 22, 3); // skid
        c.beginPath(); c.moveTo(x - 4, y - 6); c.lineTo(x, y - 22); c.lineTo(x + 4, y - 6); c.fill(); // samson post
        c.save(); c.translate(x, y - 22); c.rotate(a);
        c.fillStyle = "#d1a03a"; c.fillRect(-13, -2, 24, 4);
        c.fillStyle = "#3b3f49"; c.beginPath(); c.moveTo(-13, -5); c.quadraticCurveTo(-19, 0, -13, 5); c.fill(); // horse head
        c.restore();
        const hx = x - 13 * Math.cos(a) - 3, hy = y - 22 - 13 * Math.sin(a);
        c.strokeStyle = "#2a2c30"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(hx, hy + 4); c.lineTo(hx, y - 6); c.stroke(); // polished rod
        c.fillStyle = "#5a5e66"; c.beginPath(); c.arc(x + 8, y - 11, 3.4, 0, 7); c.fill(); // crank and counterweight
        c.fillStyle = "#3b3f49"; c.save(); c.translate(x + 8, y - 11); c.rotate(busy ? t * 2.4 : 0); c.fillRect(-1, -5, 2, 5); c.restore();
        if (tint === "flood") { c.fillStyle = "#5a6a7a"; c.fillRect(x + 13, y - 12, 2.5, 7); c.fillStyle = "#3a8ad0"; c.fillRect(x + 11.5, y - 13, 5.5, 2); }
      } else if (busy) {
        c.strokeStyle = "#7a5a38"; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(x - 7, y - 6); c.lineTo(x - 1.5, y - 34); c.lineTo(x + 1.5, y - 34); c.lineTo(x + 7, y - 6); c.stroke();
        for (const k of [0.3, 0.55, 0.78]) { const yy = y - 6 - 28 * k, half = 7 - 5.5 * k; c.beginPath(); c.moveTo(x - half, yy); c.lineTo(x + half, yy); c.stroke(); }
        c.fillStyle = "#2a2c30"; c.fillRect(x - 0.6, y - 30, 1.2, 24);
      }
      return;
    }
    // ----- the Moon -----
    case "regolith": {
      const k = s * (0.6 + 0.4 * frac);
      c.fillStyle = "#8e8e95"; c.beginPath(); c.ellipse(x, y - 5, 13 * k, 6 * k, 0, 0, 7); c.fill();
      c.fillStyle = "#b4b4bb"; c.beginPath(); c.ellipse(x - 2, y - 7, 8 * k, 3.5 * k, 0, 0, 7); c.fill();
      for (const [a, b] of [[-8, -4], [6, -6], [2, -3]]) circle(c, x + a * k, y + b * k, 1.2 * k, "#6f6f76");
      if (busy) for (let i = 0; i < 3; i++) circle(c, x + Math.sin(t * 9 + i * 2) * 8, y - 10 - ((t * 2 + i / 3) % 1) * 10, 1.4, "rgba(200,200,210,.6)");
      return;
    }
    case "ilmenite": {
      const k = s * (0.65 + 0.35 * frac);
      shadow(c, x, y - 3, 12 * k);
      c.fillStyle = "#3d3f47";
      c.beginPath(); c.moveTo(x - 12 * k, y - 3); c.lineTo(x - 7 * k, y - 15 * k); c.lineTo(x + 4 * k, y - 17 * k); c.lineTo(x + 12 * k, y - 8 * k); c.lineTo(x + 11 * k, y - 3); c.closePath(); c.fill();
      for (const [a, b] of [[-4, -9], [3, -13], [7, -6], [-7, -5]]) circle(c, x + a * k, y + b * k, 1.6 * k, "#b9c2d6");
      if (busy) circle(c, x + 2 * k, y - 13 * k, 2.4 * k + Math.sin(t * 20) * 0.6, "rgba(220,230,255,.7)");
      return;
    }
    case "ice": {
      const k = s * (0.6 + 0.4 * frac);
      c.fillStyle = "rgba(160,215,240,.85)";
      c.beginPath(); c.moveTo(x - 10 * k, y - 3); c.lineTo(x - 6 * k, y - 13 * k); c.lineTo(x, y - 9 * k); c.lineTo(x + 5 * k, y - 16 * k); c.lineTo(x + 10 * k, y - 3); c.closePath(); c.fill();
      c.fillStyle = "rgba(235,250,255,.9)"; c.beginPath(); c.moveTo(x + 5 * k, y - 16 * k); c.lineTo(x + 7 * k, y - 8 * k); c.lineTo(x + 3 * k, y - 8 * k); c.closePath(); c.fill();
      if (Math.sin(t * 2 + x) > 0.9) circle(c, x - 5 * k, y - 11 * k, 1.5, "#fff");
      return;
    }
    case "helium3": {
      c.fillStyle = "#2c2c33"; c.beginPath(); c.ellipse(x, y - 5, 13 * s, 5.5 * s, 0, 0, 7); c.fill();
      const glow = 0.25 + 0.2 * Math.sin(t * 2 + x * 0.1);
      c.fillStyle = `rgba(200,160,255,${glow * frac + 0.1})`; c.beginPath(); c.ellipse(x, y - 6, 9 * s, 3.5 * s, 0, 0, 7); c.fill();
      if (busy) { c.fillStyle = "#c0c4cf"; c.fillRect(x - 2, y - 18, 4, 12); c.fillStyle = "#d9b8ff"; c.fillRect(x - 4, y - 20, 8, 3); }
      return;
    }
  }
}

// ---------- buildings (x, y = top-left in world px, size in tiles) ----------
/** v0.80: the texts stacked outside the library, drawn as whatever the place writes on */
function drawTexts(c: C, x: number, y: number, n: number) {
  if (n <= 0) return;
  c.fillStyle = "#6a5034"; c.fillRect(x - 1, y - 2, 16, 2); // a low bench
  for (let i = 0; i < n; i++) {
    const col = i % 4, row = Math.floor(i / 4), px = x + col * 3.8, py = y - 4 - row * 3.2;
    switch (script) {
      case "clay tablets": c.fillStyle = i % 2 ? "#b06a3a" : "#c07a48"; c.fillRect(px, py, 3.2, 2.8); c.fillStyle = "rgba(60,30,10,.5)"; c.fillRect(px + 0.6, py + 0.8, 2, 0.4); c.fillRect(px + 0.6, py + 1.7, 1.6, 0.4); break;
      case "khipu": { // a main cord with knotted pendants hanging from the bench rail
        const cols = ["#c83a2a", "#e0b040", "#3a6ab0", "#f0eadc", "#3a8a4a"];
        c.strokeStyle = cols[i % cols.length]; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x + i * 1.3, y - 14); c.lineTo(x + i * 1.3, y - 6 - (i % 3)); c.stroke();
        c.fillStyle = "#2a2018"; c.fillRect(x + i * 1.3 - 0.5, y - 10 - (i % 2) * 2, 1, 1);
        if (i === 0) { c.strokeStyle = "#8a6a40"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 1, y - 14); c.lineTo(x + 16, y - 14); c.stroke(); }
        break;
      }
      case "message sticks": c.fillStyle = "#a8743a"; c.fillRect(px, py - 2, 1.4, 5); c.fillStyle = "#4a2a14"; c.fillRect(px, py - 1, 1.4, 0.5); c.fillRect(px, py + 1, 1.4, 0.5); break;
      case "bamboo slips": c.fillStyle = "#c8b060"; for (let k = 0; k < 3; k++) c.fillRect(px + k * 1.1, py - 1, 0.9, 4); c.fillStyle = "#6a4a20"; c.fillRect(px, py + 0.5, 3.2, 0.5); break;
      case "painted hides": case "bark cloth": c.fillStyle = script === "painted hides" ? "#c8a070" : "#b89a70"; c.fillRect(px, py, 3.4, 2.6); c.fillStyle = "#7a2a1a"; c.fillRect(px + 1, py + 0.8, 1.2, 1); break;
      case "birch bark": c.fillStyle = "#ece6d6"; c.fillRect(px, py, 3.4, 2.4); c.fillStyle = "#3a3430"; c.fillRect(px + 0.4, py + 0.6, 1, 0.4); c.fillRect(px + 1.8, py + 1.5, 1.2, 0.4); break;
      case "wax tablets": c.fillStyle = "#7a5a34"; c.fillRect(px, py, 3.4, 2.8); c.fillStyle = "#3a2a1a"; c.fillRect(px + 0.5, py + 0.5, 2.4, 1.8); break;
      default: // scrolls and books: papyrus, parchment, paper
        c.fillStyle = script === "paper" ? "#f2ecdc" : script === "parchment" ? "#e2cfa4" : "#d8c48a";
        c.beginPath(); c.ellipse(px + 1.6, py + 1.3, 1.8, 1.3, 0, 0, 7); c.fill(); c.fillStyle = "rgba(90,60,30,.6)"; c.beginPath(); c.arc(px + 1.6, py + 1.3, 0.5, 0, 7); c.fill();
    }
  }
}

function drawHerdBeast(c: C, kind: string, px: number, py: number, dir: number, i: number) {
  const legs = (col: string, x0: number, x1: number, y0: number, h: number) => { c.fillStyle = col; c.fillRect(px + x0, py + y0, 1.6, h); c.fillRect(px + x1, py + y0, 1.6, h); };
  if (kind === "sheep") {
    if (i % 3 === 2) { // a goat: brown, slimmer, swept-back horns
      c.fillStyle = "#7a5838"; c.fillRect(px - 4, py - 2, 8, 4);
      c.fillRect(px + dir * 4 - 1, py - 5, 3, 3);
      c.strokeStyle = "#3a2a1a"; c.lineWidth = 1; c.beginPath(); c.moveTo(px + dir * 4.5, py - 5); c.lineTo(px + dir * 2.5, py - 8); c.stroke();
      legs("#3a2a1a", -3, 2, 2, 3);
    } else { // a sheep: a puff of wool with a dark face
      c.fillStyle = "#ece6d6"; c.beginPath(); c.ellipse(px, py, 5, 3.5, 0, 0, 7); c.fill();
      c.fillStyle = "#2a2420"; c.fillRect(px + dir * 4.5 - 1.5, py - 3, 3, 3);
      legs("#2a2420", -3, 2, 2.5, 2.5);
    }
    return;
  }
  if (kind === "llama") {
    const col = i % 2 ? "#e6d8bc" : "#8a6040";
    c.fillStyle = col; c.fillRect(px - 5, py - 2, 10, 5);
    c.fillRect(px + dir * 4 - 1, py - 10, 2.5, 9); // the long neck
    c.fillRect(px + dir * 4 - (dir > 0 ? 0 : 2), py - 11, 4, 2.5);
    c.fillRect(px + dir * 4, py - 13, 1, 2); // ears
    legs("#5a4030", -4, 3, 3, 4);
    return;
  }
  if (kind === "horse") {
    const col = i % 2 ? "#a08868" : "#6a4a30";
    c.fillStyle = col; c.fillRect(px - 6, py - 3, 12, 5);
    c.beginPath(); c.moveTo(px + dir * 5, py - 2); c.lineTo(px + dir * 8, py - 8); c.lineTo(px + dir * 10, py - 6); c.lineTo(px + dir * 7, py); c.fill();
    c.fillStyle = "#2a2018"; c.fillRect(px + dir * 5 - 1, py - 7, 2, 5); c.fillRect(px - dir * 7, py - 2, 2, 5); // mane and tail
    legs("#2a2018", -5, 4, 2, 5);
    return;
  }
  // cattle and zebu
  const zebu = kind === "zebu";
  c.fillStyle = zebu ? (i % 2 ? "#b8b0a4" : "#8a7a6a") : i % 2 ? "#5a3d28" : "#e8e0d0";
  c.fillRect(px - 6, py - 3, 12, 6);
  c.fillRect(px + (dir > 0 ? 5 : -8), py - 5, 4, 4);
  if (zebu) { c.beginPath(); c.arc(px + dir * 3, py - 3, 2.6, Math.PI, 0); c.fill(); c.fillRect(px + dir * 6 - 1, py + 1, 2, 3); } // hump and dewlap
  c.fillStyle = "#2a2018"; c.fillRect(px - 5, py + 3, 2, 3); c.fillRect(px + 3, py + 3, 2, 3);
}

/** Ripe colours of each crop in the field. */
const CROP_RIPE: Record<string, [number, number, number]> = {
  emmer: [215, 180, 70], barley: [220, 200, 110], rye: [190, 170, 100], pea: [150, 140, 70], rice: [210, 190, 120], millet: [215, 175, 95], fingermillet: [150, 95, 60],
  sorghum: [170, 70, 45], maize: [200, 175, 95], bean: [130, 120, 60], potato: [95, 120, 55], quinoa: [150, 60, 110], manioc: [80, 130, 60], sugarcane: [170, 180, 90], sugarbeet: [85, 140, 60],
};
export function drawBuilding(c: C, kind: string, x: number, y: number, size: number, t: number, busy: boolean, extra: { /** restart #6: the campfire's state and kg of wood on it */ fire?: { stage: string; kg: number }; stock?: number; /** v0.98: the woodpile: kilos, water share, under a shed */ wood?: { kg: number; m: number; shed: boolean }; /** v0.100: the colour of fired pots here */ pot?: string; /** v0.108: a heated glasshouse glows */ glow?: boolean; /** v0.109: the yakhchāl's cone */ cone?: boolean; rocketReady?: boolean; spin?: number; /** a computer's switching parts */ sw?: string; field?: { stage: string; grown: number; weeds: number; crop?: string; salt?: number; stooks?: number; last?: string; scare?: boolean; birds?: boolean } }) {
  const w = size * T, cx = x + w / 2, by = y + w; // bottom
  switch (kind) {
    case "camp": {
      c.fillStyle = "#8a7350"; c.beginPath(); c.ellipse(cx, by - w * 0.4, w * 0.48, w * 0.36, 0, 0, 7); c.fill();
      // goods pile grows with the stockpile
      const piles = Math.min(6, 1 + Math.floor(Math.log10(1 + (extra.stock ?? 0)) * 1.6));
      const cols = ["#8f6840", "#7d7f84", "#b9c46a", "#d8394f", "#a8743f", "#b9764a"];
      c.fillStyle = "rgba(60,40,20,.25)"; c.beginPath(); c.ellipse(cx, by - w * 0.4, w * 0.4, w * 0.28, 0, 0, 7); c.fill(); // trodden earth
      for (let i = 0; i < piles; i++) {
        const px = x + 8 + (i % 3) * 9, py = by - 18 - Math.floor(i / 3) * 7;
        c.fillStyle = cols[i]; c.fillRect(px, py, 8, 7);
        c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(px, py, 8, 1.5);
        c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(px + 6, py, 2, 7);
        c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 0.6; c.strokeRect(px, py, 8, 7);
      }
      // v0.98: the woodpile, split logs stacked end-on: fresh pale wood when green, grey and split with drying cracks when seasoned
      if (extra.wood && extra.wood.kg > 1) {
        const n = Math.min(15, Math.ceil(Math.log2(1 + extra.wood.kg) * 1.6)), dry = Math.max(0, Math.min(1, (0.45 - extra.wood.m) / 0.27));
        const lx = x + 10, ly = by - 5;
        if (extra.wood.shed) { c.fillStyle = "#5b4128"; c.fillRect(lx - 2, ly - 17, 1.5, 17); c.fillRect(lx + 26, ly - 17, 1.5, 17); c.fillStyle = "#8a6a3e"; c.beginPath(); c.moveTo(lx - 4, ly - 16); c.lineTo(lx + 30, ly - 19); c.lineTo(lx + 30, ly - 16); c.lineTo(lx - 4, ly - 13); c.closePath(); c.fill(); }
        const end = `rgb(${Math.round(226 - dry * 70)},${Math.round(206 - dry * 58)},${Math.round(160 - dry * 30)})`, bark = dry > 0.5 ? "#5a4636" : "#5f6a3a";
        for (let i = 0; i < n; i++) {
          const row = i < 6 ? 0 : i < 11 ? 1 : i < 14 ? 2 : 3, k = row === 0 ? i : row === 1 ? i - 6 : row === 2 ? i - 11 : 0;
          const ex = lx + 2 + k * 4.4 + row * 2.2, ey = ly - 2 - row * 3.8;
          c.fillStyle = bark; c.beginPath(); c.arc(ex, ey, 2.3, 0, 7); c.fill();
          c.fillStyle = end; c.beginPath(); c.arc(ex, ey, 1.7, 0, 7); c.fill();
          if (dry > 0.6) { c.strokeStyle = "rgba(60,45,30,.6)"; c.lineWidth = 0.35; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + 1.5, ey - 0.6); c.moveTo(ex, ey); c.lineTo(ex - 0.6, ey + 1.5); c.stroke(); }
        }
      }
      // a tent of hides on poles, its guy ropes pegged out
      c.strokeStyle = "rgba(60,40,25,.7)"; c.lineWidth = 0.7; c.beginPath(); c.moveTo(cx + 18, by - 38); c.lineTo(cx + 36, by - 8); c.moveTo(cx + 18, by - 38); c.lineTo(cx, by - 8); c.stroke();
      c.fillStyle = "#a35a3c"; c.beginPath(); c.moveTo(cx + 4, by - 10); c.lineTo(cx + 18, by - 38); c.lineTo(cx + 30, by - 10); c.closePath(); c.fill();
      c.fillStyle = "#7d4129"; c.beginPath(); c.moveTo(cx + 18, by - 38); c.lineTo(cx + 30, by - 10); c.lineTo(cx + 22, by - 10); c.closePath(); c.fill();
      c.strokeStyle = "rgba(255,220,180,.25)"; c.lineWidth = 0.6; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(cx + 18 - i * 3.3, by - 38 + i * 7); c.lineTo(cx + 18 + i * 3, by - 38 + i * 7); c.stroke(); }
      c.fillStyle = "#3a2216"; c.beginPath(); c.moveTo(cx + 14, by - 10); c.lineTo(cx + 18, by - 22); c.lineTo(cx + 21, by - 10); c.closePath(); c.fill();
      c.strokeStyle = "#5b4128"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx + 16, by - 41); c.lineTo(cx + 18, by - 37); c.lineTo(cx + 20, by - 41); c.stroke();
      // the colony's flag, rippling in the wind
      c.strokeStyle = "#5b4128"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 6, by - 8); c.lineTo(x + 6, by - 46); c.stroke();
      const fl = 14 + scene.wind * 2;
      c.fillStyle = "#e9a23b"; c.beginPath(); c.moveTo(x + 6, by - 46);
      for (let i = 1; i <= 6; i++) c.lineTo(x + 6 + (fl * i) / 6, by - 46 + i * 0.6 + Math.sin(t * (3 + scene.wind) - i * 0.9) * (0.6 + i * 0.35));
      for (let i = 6; i >= 0; i--) c.lineTo(x + 6 + (fl * i) / 6, by - 38 - i * 0.2 + Math.sin(t * (3 + scene.wind) - i * 0.9) * (0.6 + i * 0.35));
      c.closePath(); c.fill();
      c.fillStyle = "#e9d8b8"; circle(c, x + 6, by - 47, 1.4, "#e9d8b8");
      if (sundial.on) drawSundial(c, cx - 6, by - w * 0.64);
      if (hideFrame) drawHideFrame(c, cx + 46, by - 6);
      drawCampProps(c, cx, by, t);
      return;
    }
    case "leanto":
      shadow(c, cx + 2, by - 4, 15, 5);
      // a ridge pole on two forked posts, branches leaned against it and thatched with leaves
      c.strokeStyle = "#5e4128"; c.lineWidth = 2; c.lineCap = "round";
      c.beginPath(); c.moveTo(x + 6, by - 4); c.lineTo(x + 7, by - 25); c.moveTo(x + w - 6, by - 4); c.lineTo(x + w - 7, by - 25); c.stroke();
      c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + 4, by - 25); c.lineTo(x + w - 4, by - 25); c.stroke();
      for (let i = 0; i < 7; i++) { c.strokeStyle = i % 2 ? "#7a5634" : "#8a6440"; c.beginPath(); c.moveTo(x + 5 + i * 3.6, by - 26); c.lineTo(x + 1 + i * 4.4, by - 3); c.stroke(); }
      for (let i = 0; i < 14; i++) { const lx = x + 3 + ((i * 7) % 24), ly = by - 6 - ((i * 11) % 18); c.fillStyle = scene.season === 2 ? ["#b8732a", "#c9902f", "#9a5a22"][i % 3] : ["#6f8f3a", "#86a548", "#5d7a30"][i % 3]; c.beginPath(); c.ellipse(lx, ly, 3, 1.6, -0.5, 0, 7); c.fill(); }
      c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(cx, by - 4, 8, 2, 0, 0, 7); c.fill(); // the sleeping hollow
      return;
    case "campfire": {
      const fs = extra.fire;
      if (fs && fs.stage !== "lit") {
        // restart #6: a ring of stones round kindling (laid or cold), charcoal, or a bed of embers
        shadow(c, cx, by - 7, 13, 4);
        if (fs.stage === "embers") { const g = c.createRadialGradient(cx, by - 9, 0, cx, by - 9, 16); g.addColorStop(0, `rgba(255,110,40,${0.35 + Math.sin(t * 2) * 0.08})`); g.addColorStop(1, "rgba(255,110,40,0)"); c.fillStyle = g; c.fillRect(cx - 16, by - 25, 32, 32); }
        c.fillStyle = fs.stage === "lay" ? "#6b5a44" : "#2e2824"; c.beginPath(); c.ellipse(cx, by - 8.5, 7.5, 3.4, 0, 0, 7); c.fill(); // bare earth, or ash
        for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; circle(c, cx + Math.cos(a) * 10, by - 9 + Math.sin(a) * 5, 3, "#77777c"); circle(c, cx + Math.cos(a) * 10 - 0.8, by - 10 + Math.sin(a) * 5, 1.4, "#9a9aa0"); }
        if (fs.kg > 0.1 || fs.stage === "lay") { // a little tepee of kindling
          c.strokeStyle = "#7a5634"; c.lineWidth = 1.6; c.lineCap = "round";
          for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; c.beginPath(); c.moveTo(cx + Math.cos(a) * 5, by - 8 + Math.sin(a) * 2); c.lineTo(cx + Math.cos(a) * 0.8, by - 17); c.stroke(); }
        }
        if (fs.stage === "embers") for (let i = 0; i < 5; i++) circle(c, cx - 4 + i * 2, by - 8.5 + ((i * 7) % 3) * 0.6, 1.2, `rgba(255,${120 + ((i * 40) % 80)},40,${0.6 + Math.sin(t * 3 + i) * 0.3})`);
        else if (fs.stage === "cold") for (let i = 0; i < 4; i++) circle(c, cx - 3 + i * 2, by - 8.2, 1.1, "#1a1614"); // charcoal
        return;
      }
      const big = fs ? Math.max(0.6, Math.min(1.3, 0.6 + fs.kg / 8)) : 1; // a well-fed fire stands taller
      const g = c.createRadialGradient(cx, by - 10, 0, cx, by - 10, 46);
      g.addColorStop(0, "rgba(255,170,60,.35)"); g.addColorStop(1, "rgba(255,170,60,0)");
      c.fillStyle = g; c.fillRect(cx - 46, by - 56, 92, 92);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; circle(c, cx + Math.cos(a) * 10, by - 9 + Math.sin(a) * 5, 3, "#77777c"); circle(c, cx + Math.cos(a) * 10 - 0.8, by - 10 + Math.sin(a) * 5, 1.4, "#9a9aa0"); }
      // crossed logs, glowing where they burn
      c.lineCap = "round"; c.lineWidth = 3;
      c.strokeStyle = "#4a3220"; c.beginPath(); c.moveTo(cx - 8, by - 6); c.lineTo(cx + 7, by - 11); c.moveTo(cx - 7, by - 11); c.lineTo(cx + 8, by - 6); c.stroke();
      c.fillStyle = `rgba(255,${120 + Math.sin(t * 6) * 40},40,.9)`; c.beginPath(); c.ellipse(cx, by - 8.5, 5, 2.2, 0, 0, 7); c.fill();
      for (let i = 0; i < 3; i++) {
        const h = (12 + Math.sin(t * 9 + i * 2) * 4) * big;
        c.fillStyle = i === 1 ? "#ffd27a" : "#e9733b";
        c.beginPath(); c.moveTo(cx - 6 + i * 4, by - 8); c.quadraticCurveTo(cx - 4 + i * 4, by - 8 - h, cx - 2 + i * 4 + Math.sin(t * 7 + i), by - 10 - h); c.quadraticCurveTo(cx + i * 4, by - 8 - h / 2, cx + 2 + i * 4, by - 8); c.fill();
      }
      return;
    }
    case "mudhouse": { // v0.42: a flat-roofed mudbrick house, ladder up to the roof hatch, brick courses showing through the plaster
      shadow(c, cx + 3, by - 4, 17, 5);
      c.fillStyle = "#b89468"; c.fillRect(x + 4, by - 22, w - 8, 19);
      c.fillStyle = "#9c7a52"; c.fillRect(cx + 4, by - 22, w / 2 - 8, 19);
      c.strokeStyle = "rgba(90,60,30,.35)"; c.lineWidth = 0.6;
      for (let r = 0; r < 4; r++) { const yy = by - 19 + r * 4.4; c.beginPath(); c.moveTo(x + 4, yy); c.lineTo(x + w - 4, yy); c.stroke(); for (let k = 0; k < 5; k++) { const xx = x + 6 + k * 5 + (r % 2) * 2.5; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + 4.4); c.stroke(); } }
      c.fillStyle = "#cdb48a"; c.fillRect(x + 2, by - 25, w - 4, 3.5); // the roof edge, mud over reeds
      c.fillStyle = "#8a6a44"; c.fillRect(x + 2, by - 22, w - 4, 1);
      c.fillStyle = "#3a2a1a"; c.fillRect(cx - 4, by - 25.5, 5, 1.5); // roof hatch
      c.strokeStyle = "#6a4a2a"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 5, by - 25); c.lineTo(cx - 9, by - 3); c.moveTo(cx - 1, by - 25); c.lineTo(cx - 5, by - 3); c.stroke();
      for (let k = 1; k < 6; k++) { const yy = by - 25 + k * 3.7, dx = (k * 3.7) / 22 * 4; c.beginPath(); c.moveTo(cx - 5 - dx, yy); c.lineTo(cx - 1 - dx, yy); c.stroke(); }
      c.fillStyle = "#7a3a24"; c.fillRect(x + w - 11, by - 15, 4, 3); // a painted panel by the window
      if (scene.dark > 0.3) { c.fillStyle = `rgba(255,190,100,${scene.dark * 0.6})`; c.fillRect(cx - 4, by - 27, 5, 2); }
      return;
    }
    case "gasworks": { // v0.69: a retort house with its chimney, and a gasholder that rises and falls in its guide frame
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#8a4a34"; c.fillRect(x + 4, by - 26, 24, 23);
      c.fillStyle = "#5a5050"; c.beginPath(); c.moveTo(x + 2, by - 26); c.lineTo(x + 16, by - 34); c.lineTo(x + 30, by - 26); c.closePath(); c.fill();
      for (let k = 0; k < 3; k++) { c.fillStyle = busy ? `rgba(255,${140 + Math.sin(t * 6 + k) * 30},60,.9)` : "#2a2020"; c.fillRect(x + 7 + k * 7, by - 12, 4, 4); }
      c.fillStyle = "#6a3424"; c.fillRect(x + 24, by - 50, 4, 24);
      if (busy) for (let i = 0; i < 3; i++) { const a = (t * 0.3 + i / 3) % 1; c.fillStyle = `rgba(80,78,80,${0.35 * (1 - a)})`; c.beginPath(); c.arc(x + 26 + a * 8, by - 52 - a * 16, 2.5 + a * 5, 0, 7); c.fill(); }
      // the gasholder: its bell rides higher the more gas is stored
      const gx = x + w - 18, fill = 0.4 + 0.5 * Math.min(1, (extra.stock ?? 0) / 400), top = by - 10 - fill * 30;
      c.strokeStyle = "#5a606c"; c.lineWidth = 1.2; for (const px of [gx - 13, gx - 4, gx + 4, gx + 13]) { c.beginPath(); c.moveTo(px, by - 4); c.lineTo(px, by - 46); c.stroke(); }
      c.beginPath(); c.moveTo(gx - 13, by - 46); c.lineTo(gx + 13, by - 46); c.moveTo(gx - 13, by - 28); c.lineTo(gx + 13, by - 28); c.stroke();
      c.fillStyle = "#7a8a7a"; c.fillRect(gx - 11, top, 22, by - 4 - top);
      c.fillStyle = "#8e9e8e"; c.beginPath(); c.ellipse(gx, top, 11, 3, 0, 0, 7); c.fill();
      return;
    }
    case "textilemill": { // v0.63: a four-storey brick mill, rows of tall windows, a chimney and a stair tower
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#9a4a34"; c.fillRect(x + 6, by - 54, w - 18, 51);
      c.fillStyle = "#7a3a28"; c.fillRect(x + 6, by - 56, w - 18, 3);
      c.fillStyle = "#8a4230"; c.fillRect(x + w - 14, by - 62, 8, 59); // stair tower
      c.fillStyle = "#5a5050"; c.beginPath(); c.moveTo(x + w - 15, by - 62); c.lineTo(x + w - 10, by - 67); c.lineTo(x + w - 5, by - 62); c.closePath(); c.fill();
      for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) {
        const lit = busy && (scene.dark > 0.3 || Math.sin(r * 3 + k * 1.7) > 0.2);
        c.fillStyle = lit ? (scene.dark > 0.3 ? "#ffd88a" : "#e8d8b0") : "#3a3438"; c.fillRect(x + 10 + k * ((w - 26) / 5), by - 50 + r * 12, 4, 7);
      }
      c.fillStyle = "#6a3424"; c.fillRect(x + 1, by - 70, 5, 67); // chimney
      if (busy) for (let i = 0; i < 4; i++) { const a = (t * 0.25 + i / 4) % 1; c.fillStyle = `rgba(90,85,85,${0.4 * (1 - a)})`; c.beginPath(); c.arc(x + 3.5 + a * 10, by - 72 - a * 20, 3 + a * 6, 0, 7); c.fill(); }
      return;
    }
    case "potteryard": { // v0.62: a thatched shelter, jars drying in rows, and a little updraft kiln smoking
      shadow(c, cx + 2, by - 4, 17, 5);
      c.fillStyle = "#6a4c30"; c.fillRect(x + 4, by - 22, 2, 18); c.fillRect(x + 18, by - 22, 2, 18);
      c.fillStyle = "#c8a46a"; c.beginPath(); c.moveTo(x + 1, by - 20); c.lineTo(x + 12, by - 28); c.lineTo(x + 23, by - 20); c.closePath(); c.fill();
      c.fillStyle = "#a9853e"; c.beginPath(); c.moveTo(x + 12, by - 28); c.lineTo(x + 23, by - 20); c.lineTo(x + 12, by - 20); c.closePath(); c.fill();
      // a pot on the wheel, turning
      c.fillStyle = "#5a3a20"; c.fillRect(x + 9, by - 9, 6, 2);
      c.fillStyle = "#b8784a"; c.beginPath(); c.ellipse(x + 12, by - 12, 2.5 + Math.sin(t * 6) * 0.2, 3, 0, 0, 7); c.fill();
      // jars drying: pale when raw, terracotta once fired
      for (let k = 0; k < 4; k++) { const px = x + 5 + k * 5, raw = k < 2; c.fillStyle = raw ? "#cdb08a" : extra.pot ?? "#b0603a"; c.beginPath(); c.ellipse(px, by - 4, 2, 2.6, 0, 0, 7); c.fill(); c.fillRect(px - 1, by - 7.5, 2, 1.5); if (!raw && extra.pot === "#f6f8fa") { c.fillStyle = "#3a5aa8"; c.fillRect(px - 2, by - 4.6, 4, 0.9); } }
      // the kiln
      c.fillStyle = "#9a5a3e"; c.beginPath(); c.arc(x + w - 7, by - 8, 6, Math.PI, 0); c.lineTo(x + w - 1, by - 3); c.lineTo(x + w - 13, by - 3); c.fill();
      c.fillStyle = busy ? `rgba(255,${150 + Math.sin(t * 9) * 30},60,1)` : "#2a1a14"; c.beginPath(); c.arc(x + w - 7, by - 4, 2.2, Math.PI, 0); c.fill();
      if (busy) for (let i = 0; i < 3; i++) { const a = (t * 0.5 + i / 3) % 1; c.fillStyle = `rgba(200,200,200,${0.3 * (1 - a)})`; c.beginPath(); c.arc(x + w - 7 + Math.sin(i + t) * 2, by - 15 - a * 14, 2 + a * 3, 0, 7); c.fill(); }
      return;
    }
    case "teststand": { // v0.60: a concrete block over a flame trench, a steel tower holding an engine nozzle-down
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#a8a8a2"; c.fillRect(x + 6, by - 20, w - 12, 17);
      c.fillStyle = "#2a2a2c"; c.fillRect(cx - 6, by - 8, 12, 5); // the trench mouth
      c.fillStyle = "#6a6e78"; c.fillRect(cx - 10, by - 52, 3, 32); c.fillRect(cx + 7, by - 52, 3, 32);
      c.strokeStyle = "#6a6e78"; c.lineWidth = 1; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(cx - 8, by - 50 + k * 8); c.lineTo(cx + 8, by - 44 + k * 8); c.stroke(); }
      c.fillStyle = "#c9ccd2"; c.fillRect(cx - 4, by - 40, 8, 10); c.fillStyle = "#5a5e68"; c.beginPath(); c.moveTo(cx - 3, by - 30); c.lineTo(cx + 3, by - 30); c.lineTo(cx + 5, by - 22); c.lineTo(cx - 5, by - 22); c.closePath(); c.fill();
      if (Math.sin(t * 0.3) > 0.85) { // now and then, a static fire
        c.fillStyle = "rgba(255,190,90,.85)"; c.beginPath(); c.moveTo(cx - 4, by - 22); c.lineTo(cx + 4, by - 22); c.lineTo(cx + Math.sin(t * 30) * 2, by - 9); c.closePath(); c.fill();
        c.fillStyle = "rgba(230,230,235,.5)"; c.beginPath(); c.arc(x + w - 8, by - 10, 7 + Math.sin(t * 5) * 2, 0, 7); c.fill();
      }
      return;
    }
    case "rubbergrove": { // v0.59: rows of slim Hevea trunks, each with a spiral cut and a latex cup
      c.fillStyle = "#5e7a3a"; c.fillRect(x + 2, y + 6, w - 4, w - 8);
      for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) {
        const tx = x + 9 + k * (w - 18) / 3 + (r % 2) * 4, ty = y + 18 + r * (w - 22) / 2;
        c.fillStyle = "#8a7a64"; c.fillRect(tx - 1.2, ty - 14, 2.4, 14);
        c.strokeStyle = "#e8e2d0"; c.lineWidth = 0.7; c.beginPath(); c.moveTo(tx - 1.2, ty - 6); c.lineTo(tx + 1.2, ty - 8); c.stroke();
        c.fillStyle = "#f2efe6"; c.fillRect(tx + 1, ty - 5, 2, 2); // the cup
        c.fillStyle = r % 2 ? "#3e6a2a" : "#467a30"; c.beginPath(); c.ellipse(tx, ty - 18, 6, 5, 0, 0, 7); c.fill();
        c.fillStyle = "rgba(255,255,255,.08)"; c.beginPath(); c.ellipse(tx - 2, ty - 20, 3, 2, 0, 0, 7); c.fill();
      }
      c.fillStyle = "#3a3a36"; c.fillRect(x + w - 12, by - 8, 8, 2); c.fillRect(x + w - 12, by - 11, 8, 2); // smoked sheets drying
      return;
    }
    case "rubberplant": { // v0.59: a butadiene column, two stirred reactors and a coagulation shed
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#a9adb6"; c.fillRect(x + 6, by - 24, 26, 21);
      c.fillStyle = "#7a808c"; c.fillRect(x + 6, by - 26, 26, 3);
      for (const a of [x + w - 22, x + w - 10]) { c.fillStyle = "#d3d6dc"; c.fillRect(a - 5, by - 22, 10, 19); c.fillStyle = "#eef0f3"; c.beginPath(); c.ellipse(a, by - 22, 5, 2.4, 0, 0, 7); c.fill(); c.strokeStyle = "#5a606c"; c.lineWidth = 1; c.beginPath(); c.moveTo(a, by - 25); c.lineTo(a, by - 22); c.stroke(); }
      c.fillStyle = "#8a909a"; c.fillRect(x + 36, by - 56, 5, 53);
      for (let k = 0; k < 5; k++) { c.fillStyle = "#5a606c"; c.fillRect(x + 35, by - 52 + k * 10, 7, 1.5); }
      if (busy) { c.fillStyle = "rgba(220,220,230,.35)"; c.beginPath(); c.arc(x + 38.5 + Math.sin(t) * 2, by - 60 - (t * 6 % 10), 3, 0, 7); c.fill(); }
      return;
    }
    case "tannery": { // v0.58: tan pits of bark liquor, hides stretched on a frame, a lean-to over the beam
      shadow(c, cx + 2, by - 4, 18, 5);
      // the pits: dark brown liquor, a lighter lime pit, stone rims
      c.fillStyle = "#8a8070"; c.beginPath(); c.ellipse(x + 9, by - 6, 6, 3, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 21, by - 5, 6, 3, 0, 0, 7); c.fill();
      c.fillStyle = "#e4e0d2"; c.beginPath(); c.ellipse(x + 9, by - 6, 4.5, 2, 0, 0, 7); c.fill();
      c.fillStyle = "#4a2c16"; c.beginPath(); c.ellipse(x + 21, by - 5, 4.5, 2, 0, 0, 7); c.fill();
      c.fillStyle = "rgba(160,110,60,.6)"; c.beginPath(); c.ellipse(x + 20 + Math.sin(t) * 0.8, by - 5.4, 1.6, 0.6, 0, 0, 7); c.fill(); // a hide turning in the liquor
      // lean-to shelter with the fleshing beam
      c.fillStyle = "#6a4c30"; c.fillRect(x + w - 12, by - 24, 2, 20); c.fillRect(x + w - 3, by - 20, 2, 16);
      c.fillStyle = "#9a7a4a"; c.beginPath(); c.moveTo(x + w - 14, by - 25); c.lineTo(x + w, by - 20); c.lineTo(x + w, by - 18); c.lineTo(x + w - 14, by - 23); c.closePath(); c.fill();
      c.strokeStyle = "#5a3a20"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w - 12, by - 6); c.lineTo(x + w - 3, by - 11); c.stroke();
      // a hide stretched on a frame to dry
      c.strokeStyle = "#5e4128"; c.lineWidth = 1.2; c.strokeRect(x + 4, by - 26, 12, 12);
      c.fillStyle = "#b07a4e"; c.beginPath(); c.moveTo(x + 6, by - 24); c.quadraticCurveTo(x + 10, by - 26, x + 14, by - 24); c.lineTo(x + 13, by - 16); c.quadraticCurveTo(x + 10, by - 15, x + 7, by - 16); c.closePath(); c.fill();
      c.strokeStyle = "rgba(70,40,20,.6)"; c.lineWidth = 0.4; for (const [ax, ay] of [[x + 5, by - 25], [x + 15, by - 25], [x + 5, by - 15], [x + 15, by - 15]]) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + (ax < cx ? 2 : -2), ay + (ay < by - 20 ? 2 : -2)); c.stroke(); }
      // a stack of bark
      c.fillStyle = "#6e5236"; c.fillRect(x + 27, by - 12, 5, 2); c.fillRect(x + 26, by - 14, 6, 2);
      return;
    }
    case "loomhouse": { // v0.42: an open-fronted shed with a warp-weighted loom, clay weights swinging under the warp
      shadow(c, cx + 2, by - 4, 17, 5);
      c.fillStyle = "#8a6a44"; c.fillRect(x + 3, by - 26, w - 6, 23);
      c.fillStyle = "#c8a46a"; c.beginPath(); c.moveTo(x, by - 24); c.lineTo(cx, by - 34); c.lineTo(x + w, by - 24); c.closePath(); c.fill();
      c.fillStyle = "#a9853e"; c.beginPath(); c.moveTo(cx, by - 34); c.lineTo(x + w, by - 24); c.lineTo(cx, by - 24); c.closePath(); c.fill();
      c.fillStyle = "#3e2c1c"; c.fillRect(x + 6, by - 23, w - 12, 20);
      // the loom: two uprights leaning back, a beam, the warp threads and the weights
      c.strokeStyle = "#a07a4a"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + 9, by - 3); c.lineTo(x + 10, by - 22); c.moveTo(x + w - 9, by - 3); c.lineTo(x + w - 10, by - 22); c.moveTo(x + 9, by - 21); c.lineTo(x + w - 9, by - 21); c.stroke();
      c.fillStyle = "#e6dcc3"; c.fillRect(x + 11, by - 20.5, w - 22, 6); // woven cloth growing down from the beam
      c.strokeStyle = "rgba(230,220,195,.7)"; c.lineWidth = 0.4;
      for (let k = 0; k < 8; k++) { const xx = x + 11.5 + k * (w - 23) / 7; c.beginPath(); c.moveTo(xx, by - 14.5); c.lineTo(xx, by - 8); c.stroke(); }
      for (let k = 0; k < 4; k++) { const xx = x + 12 + k * (w - 24) / 3 + Math.sin(t * 2 + k) * 0.4; circle(c, xx, by - 7, 1.3, "#9a6a48"); }
      c.fillStyle = "#c9b48a"; c.beginPath(); c.ellipse(x + w - 5, by - 4, 3, 1.6, 0, 0, 7); c.fill(); // basket of flax
      return;
    }
    case "tent": { // v0.40: a conical hide tent on poles, its seams sewn, a smoke flap at the top
      shadow(c, cx + 2, by - 4, 15, 5);
      c.strokeStyle = "#5e4128"; c.lineWidth = 1.4; c.lineCap = "round";
      for (const dx of [-5, -1, 3, 6]) { c.beginPath(); c.moveTo(cx + dx * 0.4, by - 34); c.lineTo(cx + dx * 0.9 + (dx > 0 ? 2 : -2), by - 40); c.stroke(); }
      c.fillStyle = "#b07a4e"; c.beginPath(); c.moveTo(x + 3, by - 4); c.lineTo(cx, by - 34); c.lineTo(x + w - 3, by - 4); c.quadraticCurveTo(cx, by - 1, x + 3, by - 4); c.fill();
      c.fillStyle = "#8c5c38"; c.beginPath(); c.moveTo(cx, by - 34); c.lineTo(x + w - 3, by - 4); c.quadraticCurveTo(cx + 8, by - 2, cx + 3, by - 2.5); c.closePath(); c.fill();
      c.strokeStyle = "rgba(60,35,20,.45)"; c.lineWidth = 0.6; c.setLineDash([1.2, 1.2]);
      for (const k of [0.33, 0.66]) { c.beginPath(); c.moveTo(cx - (w / 2 - 3) * k, by - 34 + 30 * k); c.lineTo(cx + (w / 2 - 3) * k, by - 34 + 30 * k); c.stroke(); }
      c.setLineDash([]);
      c.fillStyle = "#c9a070"; c.beginPath(); c.arc(cx - 4, by - 18, 1.6, 0, 7); c.fill(); c.fillStyle = "#7a3a24"; c.beginPath(); c.arc(cx + 5, by - 13, 1.3, 0, 7); c.fill(); // painted marks
      c.fillStyle = "#3a2216"; c.beginPath(); c.moveTo(cx - 3, by - 3); c.lineTo(cx, by - 14); c.lineTo(cx + 3, by - 3); c.closePath(); c.fill();
      if (scene.dark > 0.3) { c.fillStyle = `rgba(255,180,90,${scene.dark * 0.6})`; c.beginPath(); c.moveTo(cx - 2, by - 3.5); c.lineTo(cx, by - 11); c.lineTo(cx + 2, by - 3.5); c.closePath(); c.fill(); }
      // v0.44: a hide stretched to dry on a pole frame beside it
      c.strokeStyle = "#6a4a2a"; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x + w - 2, by - 2); c.lineTo(x + w - 2, by - 14); c.moveTo(x + w + 7, by - 2); c.lineTo(x + w + 7, by - 14); c.moveTo(x + w - 3, by - 13); c.lineTo(x + w + 8, by - 13); c.stroke();
      c.fillStyle = "#c49a6a"; c.beginPath(); c.moveTo(x + w - 1, by - 12); c.quadraticCurveTo(x + w + 2.5, by - 13.5, x + w + 6, by - 12); c.lineTo(x + w + 5.5, by - 5); c.quadraticCurveTo(x + w + 2.5, by - 3.5, x + w - 0.5, by - 5); c.closePath(); c.fill();
      c.strokeStyle = "rgba(90,60,30,.6)"; c.lineWidth = 0.4; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + w - 2, by - 12 + k * 2.2); c.lineTo(x + w - 0.8, by - 11.6 + k * 2.2); c.stroke(); }
      return;
    }
    case "hut":
      shadow(c, cx + 2, by - 4, 16, 5);
      if (hutStyle !== "roundhouse" && drawRegionalHut(c, hutStyle, x, w, cx, by)) return;
      // wattle and daub walls under a thatched cone
      c.fillStyle = "#9a7a52"; c.beginPath(); c.roundRect(x + 4, by - 17, w - 8, 14, 2); c.fill();
      c.fillStyle = "#7d6040"; c.fillRect(cx + 2, by - 17, w / 2 - 6, 14);
      c.strokeStyle = "rgba(60,40,20,.35)"; c.lineWidth = 0.8; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x + 6 + i * 4, by - 16); c.lineTo(x + 5 + i * 4, by - 4); c.stroke(); }
      c.fillStyle = "#cfa95a"; c.beginPath(); c.moveTo(x, by - 14); c.lineTo(cx, by - 36); c.lineTo(x + w, by - 14); c.quadraticCurveTo(cx, by - 11, x, by - 14); c.fill();
      c.fillStyle = "#a9853e"; c.beginPath(); c.moveTo(cx, by - 36); c.lineTo(x + w, by - 14); c.quadraticCurveTo(cx + 8, by - 12, cx + 2, by - 12.5); c.closePath(); c.fill();
      c.strokeStyle = "rgba(120,90,40,.55)"; c.lineWidth = 0.8;
      for (let i = 1; i < 4; i++) { const yy = by - 14 - i * 5.5, hw = (w / 2) * (1 - i / 4); c.beginPath(); c.moveTo(cx - hw, yy); c.quadraticCurveTo(cx, yy + 2, cx + hw, yy); c.stroke(); }
      c.fillStyle = "#3a2a1a"; c.beginPath(); c.roundRect(cx - 3.5, by - 12, 7, 9, [3, 3, 0, 0]); c.fill();
      if (scene.dark > 0.3) { c.fillStyle = `rgba(255,190,100,${scene.dark * 0.7})`; c.beginPath(); c.roundRect(cx - 2.5, by - 11, 5, 8, [2.5, 2.5, 0, 0]); c.fill(); }
      return;
    case "farm": {
      const f = extra.field;
      c.fillStyle = "#6b5232"; c.fillRect(x + 2, y + 6, w - 4, w - 8);
      if (!f || f.stage === "fallow") {
        // bare or tilled earth with a little stubble
        c.strokeStyle = "#5a4328"; c.lineWidth = 2;
        for (let r = 0; r < 6; r++) { c.beginPath(); c.moveTo(x + 6, y + 12 + r * 8.5); c.lineTo(x + w - 6, y + 12 + r * 8.5); c.stroke(); }
        if (f && (f.stooks ?? 0) > 0) {
          // v0.87: pale stubble, and sheaves stood up in stooks to dry, a dozen to a stook
          const [sr, sg, sb] = CROP_RIPE[f.last ?? ""] ?? [215, 180, 70];
          c.strokeStyle = `rgba(${sr},${sg},${sb},.55)`; c.lineWidth = 1;
          for (let r = 0; r < 6; r++) for (let i = 0; i < 14; i++) { const sx = x + 7 + i * ((w - 14) / 13), sy = y + 12 + r * 8.5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 0.6, sy - 2.2); c.stroke(); }
          for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
            const sx = x + 12 + i * ((w - 24) / 3) + (r % 2) * 5, sy = y + 18 + r * 16;
            c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(sx + 2, sy + 1, 5, 2, 0, 0, 7); c.fill();
            c.fillStyle = `rgb(${sr},${sg},${sb})`; c.beginPath(); c.moveTo(sx - 4.5, sy); c.lineTo(sx, sy - 9); c.lineTo(sx + 4.5, sy); c.closePath(); c.fill();
            c.strokeStyle = `rgba(${sr * 0.6},${sg * 0.6},${sb * 0.6},.8)`; c.lineWidth = 0.7; c.beginPath(); c.moveTo(sx - 2, sy); c.lineTo(sx, sy - 9); c.lineTo(sx + 2, sy); c.stroke();
            c.fillStyle = `rgb(${Math.min(255, sr + 20)},${Math.min(255, sg + 20)},${sb})`; c.fillRect(sx - 1.5, sy - 11, 3, 3); // the ears bunched at the top
          }
        }
      } else {
        // green while growing, turning to each crop's ripe colour: gold wheat, buff rice, red sorghum, purple quinoa
        const g = Math.min(1, f.grown), cr = f.crop ?? "";
        const ripe = f.stage === "ripe" ? 1 : Math.max(0, (g - 0.65) / 0.35);
        const [r1, g1, b1] = CROP_RIPE[cr] ?? [220, 190, 50], [r0, g0, b0] = cr === "rice" ? [90, 170, 70] : [110, 160, 60];
        const col = `rgb(${r0 + ripe * (r1 - r0)},${g0 + ripe * (g1 - g0)},${b0 + ripe * (b1 - b0)})`;
        if (cr === "rice" && f.stage === "growing") { c.fillStyle = "rgba(90,130,150,0.55)"; c.fillRect(x + 3, y + 7, w - 6, w - 10); }
        const hills = cr === "potato" || cr === "manioc" || cr === "maize" || cr === "bean" || cr === "sugarcane" || cr === "sugarbeet";
        for (let r = 0; r < 6; r++) {
          const ry = y + 12 + r * 8.5;
          if (hills) {
            // planted in hills, not drilled rows: a clump every few steps, tall stalks for maize and manioc
            const tall = cr === "maize" || cr === "manioc" || cr === "sugarcane";
            for (let k = 0; k < 7; k++) {
              const hx = x + 9 + k * ((w - 18) / 6) + (r % 2) * 3;
              c.fillStyle = "#5a4328"; c.fillRect(hx - 2.5, ry - 1, 5, 3);
              c.strokeStyle = col; c.lineWidth = 1.2 + g;
              const hgt = (cr === "sugarcane" ? 14 : tall ? 9 : 4) * (0.3 + g);
              c.beginPath(); c.moveTo(hx, ry); c.lineTo(hx, ry - hgt); c.stroke();
              if (cr === "sugarcane") { c.lineWidth = 0.9; c.beginPath(); c.moveTo(hx, ry - hgt); c.lineTo(hx - 4, ry - hgt + 4); c.moveTo(hx, ry - hgt); c.lineTo(hx + 4, ry - hgt + 3); c.moveTo(hx, ry - hgt * 0.6); c.lineTo(hx + 3.5, ry - hgt * 0.6 + 3); c.stroke(); }
              else if (cr === "maize" && g > 0.6) { c.fillStyle = `rgb(${200 + ripe * 30},${170 + ripe * 20},60)`; c.fillRect(hx + 0.5, ry - hgt * 0.6, 2, 3); }
              else if (!tall) { c.fillStyle = col; c.beginPath(); c.arc(hx, ry - hgt, 1.6 + g * 1.6, 0, Math.PI * 2); c.fill(); }
              else { c.fillStyle = col; c.beginPath(); c.moveTo(hx, ry - hgt); c.lineTo(hx - 3, ry - hgt + 3); c.lineTo(hx + 3, ry - hgt + 3); c.fill(); }
            }
          } else {
            c.strokeStyle = col; c.lineWidth = 1.5 + 3 * g;
            c.beginPath(); c.moveTo(x + 6, ry); c.lineTo(x + w - 6, ry); c.stroke();
            // seed heads along the row once it heads out
            if (g > 0.7 && (cr === "sorghum" || cr === "quinoa" || cr === "millet" || cr === "fingermillet")) { c.fillStyle = col; for (let k = 0; k < 9; k++) c.fillRect(x + 8 + k * ((w - 16) / 8), ry - 3, 2.5, 3); }
          }
        }
        if (f.birds) { // v0.145: birds working the ripening ears, hopping and lifting off
          for (let i = 0; i < (f.scare ? 2 : 6); i++) {
            const bx = x + 10 + ((i * 41) % (w - 20)), by2 = y + 14 + ((i * 29) % (w - 24)), hop = Math.max(0, Math.sin(t * 0.004 + i * 1.7)) * 3;
            c.fillStyle = "#2b2622"; c.beginPath(); c.ellipse(bx, by2 - hop, 2.2, 1.4, 0, 0, 7); c.fill();
            c.beginPath(); c.arc(bx + 2, by2 - hop - 1, 1, 0, 7); c.fill();
          }
        }
        if (f.weeds > 0.2) { c.fillStyle = "#4f7f2f"; for (let i = 0; i < f.weeds * 14; i++) c.fillRect(x + 6 + ((i * 37) % (w - 12)), y + 10 + ((i * 53) % (w - 16)), 3, 3); }
      }
      if (f?.scare && f.stage !== "fallow") { // v0.145: a scarecrow in old hide on a cross of sticks
        const sx = x + w - 12, sy = y + 16, sway = Math.sin(t * 0.0015) * 0.8;
        c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(sx, sy + 12, 4, 1.4, 0, 0, 7); c.fill();
        c.strokeStyle = "#5b4128"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(sx, sy + 12); c.lineTo(sx, sy - 6); c.moveTo(sx - 6, sy - 1 + sway); c.lineTo(sx + 6, sy - 1 - sway); c.stroke();
        c.fillStyle = "#8a6a45"; c.beginPath(); c.moveTo(sx - 4, sy - 1); c.lineTo(sx + 4, sy - 1); c.lineTo(sx + 3, sy + 6); c.lineTo(sx - 3, sy + 6); c.closePath(); c.fill();
        c.fillStyle = "#c9a76b"; c.beginPath(); c.arc(sx, sy - 6, 2.6, 0, 7); c.fill();
        c.fillStyle = "#6b4a2b"; c.fillRect(sx - 3.5, sy - 9, 7, 1.4);
      }
      if (f && (f.salt ?? 0) > 3) {
        // salt crusting white between the rows, patchy at first
        const a = Math.min(0.75, ((f.salt ?? 0) - 3) / 8);
        c.fillStyle = `rgba(236,232,220,${a})`;
        for (let i = 0; i < 26; i++) {
          // scattered by a hash so the crust lies in patches, not lines
          const hx = Math.sin(i * 12.9898 + x * 0.013) * 43758.5453, hy = Math.sin(i * 78.233 + y * 0.017) * 24634.6345;
          const sx = x + 5 + (hx - Math.floor(hx)) * (w - 14), sy = y + 9 + (hy - Math.floor(hy)) * (w - 18);
          c.beginPath(); c.ellipse(sx, sy, 2 + (i % 4), 1.2 + (i % 3) * 0.6, 0, 0, 7); c.fill();
        }
      }
      c.strokeStyle = "#8f6840"; c.lineWidth = 1.5; c.strokeRect(x + 1, y + 5, w - 2, w - 6);
      return;
    }
    case "pasture": {
      c.fillStyle = "#6f9a46"; c.fillRect(x + 2, y + 4, w - 4, w - 6);
      c.strokeStyle = "#8f6840"; c.lineWidth = 2; c.strokeRect(x + 2, y + 4, w - 4, w - 6);
      for (let i = 0; i < 6; i++) { c.fillStyle = "#7a5a3a"; c.fillRect(x + 2 + i * ((w - 6) / 5), y + 2, 2, 6); }
      // the local herd wandering slowly: sheep and goats, cattle, humped zebu, shaggy horses or long-necked llamas
      const n = herdAnimal === "sheep" ? 6 : herdAnimal ? 4 : 0;
      for (let i = 0; i < n; i++) {
        const sx = Math.sin(t * 0.05 + i * 1.7), px = cx + sx * w * 0.3, py = y + w * 0.26 + i * w * (0.6 / n) + Math.cos(t * 0.04 + i) * 3;
        const dir = sx > 0 ? 1 : -1;
        drawHerdBeast(c, herdAnimal, px, py, dir, i);
      }
      return;
    }
    case "mineshaft":
      shadow(c, cx, by - 4, 12);
      c.fillStyle = "#3a3330"; c.fillRect(cx - 8, by - 10, 16, 7);
      c.strokeStyle = "#7a5a3a"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(cx - 10, by - 4); c.lineTo(cx - 2, by - 34); c.lineTo(cx + 10, by - 4); c.stroke();
      c.beginPath(); c.moveTo(cx - 6, by - 18); c.lineTo(cx + 6, by - 18); c.stroke();
      c.fillStyle = "#5a4a3a"; c.beginPath(); c.arc(cx - 2, by - 33, 5, 0, 7); c.fill();
      c.strokeStyle = "#2a2018"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - 2 + Math.cos(t * 2) * 4, by - 33 + Math.sin(t * 2) * 4); c.lineTo(cx - 2, by - 33); c.stroke();
      c.strokeStyle = "#c9b48a"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + 3, by - 33); c.lineTo(cx + 3, by - 10); c.stroke();
      if (busy && fireSetting) {
        // smoke from the fire against the face rolls up out of the shaft mouth
        for (let i = 0; i < 4; i++) {
          const k = ((t * 0.35 + i / 4) % 1), sx = cx + Math.sin(t * 0.8 + i * 2) * 3 + k * 6, sy = by - 8 - k * 30;
          c.fillStyle = `rgba(90,86,80,${0.45 * (1 - k)})`; c.beginPath(); c.arc(sx, sy, 3 + k * 6, 0, 7); c.fill();
        }
        c.fillStyle = `rgba(255,${140 + Math.sin(t * 9) * 40},40,0.7)`; c.fillRect(cx - 3, by - 8, 6, 2);
      }
      return;
    case "workshop":
      shadow(c, cx, by - 4, 12);
      c.fillStyle = "#7a5e40"; c.fillRect(cx - 12, by - 20, 24, 16);
      c.fillStyle = "#5a4430"; c.beginPath(); c.moveTo(cx - 14, by - 20); c.lineTo(cx, by - 30); c.lineTo(cx + 14, by - 20); c.closePath(); c.fill();
      c.fillStyle = "#3a2a1a"; c.fillRect(cx - 9, by - 14, 8, 10);
      c.fillStyle = busy ? `rgba(255,${150 + Math.sin(t * 12) * 40},60,1)` : "#2a1a14"; c.fillRect(cx + 3, by - 13, 6, 5); // the forge
      c.fillStyle = "#4a4a4a"; c.fillRect(cx + 6, by - 34, 4, 12);
      return;
    case "uraniummill": {
      // v0.105: a crusher house, two round leach tanks and a yellow drum or two waiting
      shadow(c, cx, by - 4, w * 0.45, 6);
      c.fillStyle = "#8a8e94"; c.fillRect(x + 4, by - 30, 22, 26); c.fillStyle = "#6a6e74"; c.beginPath(); c.moveTo(x + 2, by - 30); c.lineTo(x + 15, by - 38); c.lineTo(x + 28, by - 30); c.closePath(); c.fill();
      c.fillStyle = "#2a2a2a"; c.fillRect(x + 12, by - 14, 6, 10);
      for (const [ox, r] of [[38, 9], [55, 7]]) { c.fillStyle = "#9aa0a6"; c.fillRect(x + ox - r, by - 16, r * 2, 12); c.fillStyle = "#c8b850"; c.beginPath(); c.ellipse(x + ox, by - 16, r, 3, 0, 0, 7); c.fill(); }
      for (let i = 0; i < 2; i++) { c.fillStyle = "#e8c020"; c.fillRect(x + 30 + i * 6, by - 8, 5, 6); c.fillStyle = "#2a2a2a"; c.fillRect(x + 30 + i * 6, by - 6, 5, 1); }
      if (busy) for (let i = 0; i < 2; i++) { const a = (t * 0.4 + i / 2) % 1; c.fillStyle = `rgba(230,230,210,${0.3 * (1 - a)})`; c.beginPath(); c.arc(x + 38, by - 20 - a * 14, 2 + a * 3, 0, 7); c.fill(); }
      break;
    }
    case "enrichmentplant": {
      // v0.105: a long low cascade hall, its roof lined with vents, power lines running in
      shadow(c, cx, by - 4, w * 0.48, 6);
      c.fillStyle = "#b8bcc2"; c.fillRect(x + 2, by - 22, w - 4, 18); c.fillStyle = "#8e9298"; c.fillRect(x + 2, by - 24, w - 4, 3);
      for (let i = 0; i < 7; i++) { c.fillStyle = "#6e7278"; c.fillRect(x + 6 + i * 8, by - 28, 4, 4); }
      c.fillStyle = busy ? "#ffd27a" : "#3a3e44"; for (let i = 0; i < 5; i++) c.fillRect(x + 8 + i * 11, by - 15, 5, 3);
      c.fillStyle = "#3a3e44"; c.fillRect(x + w / 2 - 4, by - 10, 8, 6);
      c.strokeStyle = "rgba(40,40,40,.6)"; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x + w - 4, by - 24); c.lineTo(x + w + 6, by - 40); c.stroke();
      break;
    }
    case "fissionplant": {
      // v0.105: a domed containment, the turbine hall beside it and a cooling tower breathing steam
      shadow(c, cx, by - 4, w * 0.48, 6);
      c.fillStyle = "#a9adb3"; c.fillRect(x + 30, by - 20, 30, 16); c.fillStyle = "#8a8e94"; c.fillRect(x + 30, by - 22, 30, 3);
      c.fillStyle = "#d8dade"; c.beginPath(); c.moveTo(x + 6, by - 4); c.lineTo(x + 6, by - 26); c.arc(x + 18, by - 26, 12, Math.PI, 0); c.lineTo(x + 30, by - 4); c.closePath(); c.fill();
      c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.moveTo(x + 22, by - 4); c.lineTo(x + 22, by - 30); c.arc(x + 18, by - 26, 12, -0.35, 0); c.lineTo(x + 30, by - 4); c.closePath(); c.fill();
      c.fillStyle = "#9aa0a6"; c.beginPath(); c.moveTo(x + 44, by - 22); c.quadraticCurveTo(x + 48, by - 34, x + 45, by - 44); c.lineTo(x + 59, by - 44); c.quadraticCurveTo(x + 56, by - 34, x + 60, by - 22); c.closePath(); c.fill();
      if (busy) for (let i = 0; i < 4; i++) { const a = (t * 0.25 + i / 4) % 1; c.fillStyle = `rgba(245,245,250,${0.55 * (1 - a)})`; c.beginPath(); c.arc(x + 52 + Math.sin(t + i) * 3, by - 46 - a * 22, 4 + a * 8, 0, 7); c.fill(); }
      c.fillStyle = "#2a3a5a"; c.fillRect(x + 14, by - 10, 6, 6);
      break;
    }
    case "reprocessingplant": {
      // v0.106: a windowless concrete block, a tall stack for the off-gas, and a lead-glass viewing slit glowing blue
      shadow(c, cx, by - 4, w * 0.46, 6);
      c.fillStyle = "#b0b0aa"; c.fillRect(x + 4, by - 26, w - 18, 22); c.fillStyle = "#94948e"; c.fillRect(x + 4, by - 28, w - 18, 3);
      c.fillStyle = busy ? "#6ac0e8" : "#2a3a44"; c.fillRect(x + 12, by - 18, 20, 3);
      c.fillStyle = "#3a3a3a"; c.fillRect(x + 36, by - 12, 7, 8);
      c.fillStyle = "#c8c8c2"; c.fillRect(x + w - 12, by - 52, 5, 48); c.fillStyle = "#c04030"; c.fillRect(x + w - 12, by - 52, 5, 3);
      break;
    }
    case "balloonfield": {
      // v0.104: a levelled field, a fire pit in a ring of stones, a tall mast and a winch for the tether; the
      // envelope lies folded on the grass when nobody is up
      c.fillStyle = "rgba(120,100,60,.25)"; c.beginPath(); c.ellipse(cx, by - w * 0.35, w * 0.45, w * 0.28, 0, 0, 7); c.fill();
      c.fillStyle = "#7d7f84"; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.beginPath(); c.arc(cx + Math.cos(a) * 6, by - 18 + Math.sin(a) * 3, 1.4, 0, 7); c.fill(); }
      c.fillStyle = busy ? `rgba(255,${140 + Math.sin(t * 11) * 40},50,.95)` : "#2a1a14"; c.beginPath(); c.ellipse(cx, by - 18, 4, 1.8, 0, 0, 7); c.fill();
      c.fillStyle = "#5b4128"; c.fillRect(x + 8, by - 52, 2, 46); c.fillRect(x + 4, by - 10, 10, 4);
      c.strokeStyle = "rgba(60,40,25,.6)"; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x + 9, by - 52); c.lineTo(x + 2, by - 6); c.moveTo(x + 9, by - 52); c.lineTo(x + 18, by - 6); c.stroke();
      c.fillStyle = "#6e5232"; c.beginPath(); c.arc(x + 9, by - 9, 3, 0, 7); c.fill();
      if (!busy) { c.fillStyle = "#c9a64a"; c.beginPath(); c.ellipse(cx + 12, by - 10, 13, 4, 0.1, 0, 7); c.fill(); c.fillStyle = "#3a5a9a"; c.fillRect(cx + 2, by - 11, 20, 1.6); }
      break;
    }
    case "sugarmill": {
      // v0.110: a round thatched mill house where oxen walk the sweep that turns the rollers, and the long boiling
      // house beside it with its row of copper kettles over the fire and a chimney trailing sweet steam
      shadow(c, cx, by - 4, w * 0.46, 6);
      const mx = x + 18, my = by - 14;
      c.fillStyle = "rgba(120,95,60,.35)"; c.beginPath(); c.ellipse(mx, my + 6, 15, 6, 0, 0, 7); c.fill(); // the ox walk
      c.fillStyle = "#6e5232"; c.fillRect(mx - 1.5, my - 16, 3, 20);
      const a = busy ? t * 0.9 : 0.6;
      c.strokeStyle = "#5b4128"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(mx, my - 4); c.lineTo(mx + Math.cos(a) * 14, my + 6 + Math.sin(a) * 5); c.stroke();
      const ox = mx + Math.cos(a) * 14, oy = my + 6 + Math.sin(a) * 5;
      c.fillStyle = "#8a6a4a"; c.fillRect(ox - 4, oy - 4, 8, 4); c.fillRect(ox + (Math.sin(a) > 0 ? -6 : 3), oy - 6, 3, 3); c.fillStyle = "#2a2018"; c.fillRect(ox - 3, oy, 1.5, 2.5); c.fillRect(ox + 2, oy, 1.5, 2.5);
      c.fillStyle = "#b8955a"; c.beginPath(); c.moveTo(mx - 12, my - 8); c.lineTo(mx, my - 22); c.lineTo(mx + 12, my - 8); c.closePath(); c.fill(); // conical thatch over the rollers
      c.fillStyle = "#4a4a4e"; c.fillRect(mx - 3, my - 8, 6, 6); // the rollers
      const hx = x + 34, hw = w - 38;
      c.fillStyle = "#c8b89a"; c.fillRect(hx, by - 22, hw, 18); c.fillStyle = "#8a5a3a"; c.beginPath(); c.moveTo(hx - 2, by - 22); c.lineTo(hx + hw / 2, by - 30); c.lineTo(hx + hw + 2, by - 22); c.closePath(); c.fill();
      for (let i = 0; i < 4; i++) { c.fillStyle = "#b06a30"; c.beginPath(); c.ellipse(hx + 4 + i * (hw - 8) / 3, by - 9, 2.8, 1.4, 0, 0, 7); c.fill(); }
      if (busy) { c.fillStyle = `rgba(255,${140 + Math.sin(t * 10) * 40},50,.9)`; c.fillRect(hx + 2, by - 6, hw - 4, 1.5); }
      c.fillStyle = "#9a4a34"; c.fillRect(hx + hw - 6, by - 40, 4, 14);
      if (busy) for (let i = 0; i < 3; i++) { const k = (t * 0.35 + i / 3) % 1; c.fillStyle = `rgba(240,236,228,${0.55 * (1 - k)})`; c.beginPath(); c.arc(hx + hw - 4 + Math.sin(t + i) * 2, by - 42 - k * 16, 2 + k * 4, 0, 7); c.fill(); }
      break;
    }
    case "icehouse": {
      // v0.109: a grassed earth mound over the brick ice well, a brick portal with a heavy door; or in the
      // desert, the yakhchāl: a tall mud-brick dome-cone, its shade wall and the shallow freezing pool in front.
      // A frosty breath at the door when there is ice inside
      if (extra.cone) {
        shadow(c, cx, by - 3, 15);
        c.fillStyle = "#b8936a"; c.fillRect(x + 1, by - 30, w - 2, 7); c.fillStyle = "#a8835a"; c.fillRect(x + 1, by - 30, w - 2, 1.5); // shade wall behind
        c.fillStyle = "#7fb0c8"; c.fillRect(x + 2, by - 4, w - 4, 3); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(x + 4, by - 4, w - 10, 0.8); // the night pool
        c.fillStyle = "#c9a476"; c.beginPath(); c.moveTo(cx - 14, by - 6); c.bezierCurveTo(cx - 12, by - 22, cx - 5, by - 36, cx, by - 37); c.bezierCurveTo(cx + 5, by - 36, cx + 12, by - 22, cx + 14, by - 6); c.closePath(); c.fill();
        c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.moveTo(cx + 2, by - 37); c.bezierCurveTo(cx + 7, by - 34, cx + 12, by - 22, cx + 14, by - 6); c.lineTo(cx + 5, by - 6); c.closePath(); c.fill();
        c.strokeStyle = "rgba(120,90,55,.45)"; c.lineWidth = 0.6;
        for (let r = 1; r < 6; r++) { const yy = by - 6 - r * 5.2, k = r / 6.1, hw = 14 * Math.sqrt(1 - k * k) * (1 - 0.35 * k); c.beginPath(); c.moveTo(cx - hw, yy); c.lineTo(cx + hw, yy); c.stroke(); }
        c.fillStyle = "#3a2a1a"; c.beginPath(); c.moveTo(cx - 2.5, by - 6); c.lineTo(cx - 2.5, by - 11); c.arc(cx, by - 11, 2.5, Math.PI, 0); c.lineTo(cx + 2.5, by - 6); c.closePath(); c.fill();
      } else {
        shadow(c, cx, by - 3, 15);
        c.fillStyle = "#56803c"; c.beginPath(); c.ellipse(cx, by - 4, 15, 15, 0, Math.PI, 0); c.fill();
        c.fillStyle = "#6f9a52"; c.beginPath(); c.ellipse(cx - 4, by - 9, 9, 8, -0.3, Math.PI, 0); c.fill();
        c.fillStyle = "rgba(255,255,255,.08)"; c.beginPath(); c.ellipse(cx - 6, by - 14, 5, 3, -0.4, 0, 7); c.fill();
        c.fillStyle = "#9a4a34"; c.fillRect(cx - 5, by - 12, 10, 9); c.fillStyle = "#b05a40"; c.beginPath(); c.arc(cx, by - 12, 5, Math.PI, 0); c.fill();
        c.fillStyle = "#4a3020"; c.fillRect(cx - 3, by - 11, 6, 8); c.fillStyle = "#c8c0a8"; c.fillRect(cx + 1.5, by - 7, 1, 1);
      }
      if (extra.stock) for (let i = 0; i < 2; i++) { const k = (t * 0.3 + i / 2) % 1; c.fillStyle = `rgba(225,240,250,${0.35 * (1 - k)})`; c.beginPath(); c.arc(cx + 4 + k * 5, by - 5 - k * 3, 1.5 + k * 3, 0, 7); c.fill(); }
      break;
    }
    case "glasshouse": {
      // v0.108: a lean of small panes on a low brick wall, ridge and glazing bars in white, green beds inside;
      // the glass catches the sky, and at night a warm glow when the pipes are hot
      shadow(c, cx, by - 4, w * 0.46, 5);
      const gx = x + 6, gw = w - 12, top = by - 34;
      c.fillStyle = "#9a4a34"; c.fillRect(gx, by - 9, gw, 6); // dwarf wall
      c.fillStyle = "rgba(60,110,50,.9)"; c.fillRect(gx + 2, by - 14, gw - 4, 5);
      for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? "#4f9a3a" : "#7cbf4a"; c.beginPath(); c.arc(gx + 6 + i * (gw - 12) / 6, by - 15, 2.6, 0, 7); c.fill(); }
      const glass = c.createLinearGradient(0, top, 0, by - 9); glass.addColorStop(0, "rgba(200,230,240,.55)"); glass.addColorStop(1, "rgba(150,200,215,.3)");
      c.fillStyle = glass; c.beginPath(); c.moveTo(gx, by - 9); c.lineTo(gx, top + 10); c.lineTo(gx + gw / 2, top); c.lineTo(gx + gw, top + 10); c.lineTo(gx + gw, by - 9); c.closePath(); c.fill();
      if (extra.glow) { c.fillStyle = `rgba(255,190,110,${0.18 + 0.05 * Math.sin(t * 2)})`; c.fill(); }
      c.strokeStyle = "#f2f2ee"; c.lineWidth = 1; c.stroke();
      c.lineWidth = 0.6; c.beginPath();
      for (let i = 1; i < 8; i++) { const xx = gx + (i * gw) / 8, yy = top + Math.abs(xx - (gx + gw / 2)) / (gw / 2) * 10; c.moveTo(xx, by - 9); c.lineTo(xx, yy); }
      c.moveTo(gx, by - 20); c.lineTo(gx + gw, by - 20); c.stroke();
      c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.moveTo(gx + 4, top + 12); c.lineTo(gx + 10, top + 8); c.lineTo(gx + 10, by - 22); c.lineTo(gx + 4, by - 22); c.closePath(); c.fill();
      if (extra.glow) { c.fillStyle = "#7a3a2a"; c.fillRect(gx + gw - 6, top - 6, 3, 12); for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i / 2) % 1; c.fillStyle = `rgba(215,215,220,${0.6 * (1 - k)})`; c.beginPath(); c.arc(gx + gw - 4.5, top - 8 - k * 12, 2 + k * 3, 0, 7); c.fill(); } }
      break;
    }
    case "apiary": {
      // v0.97: straw skeps on a plank bench under a little thatched shelter; bees about them when the flow is on
      shadow(c, cx, by - 3, 13);
      c.fillStyle = "#6e5232"; c.fillRect(cx - 13, by - 9, 26, 3); c.fillRect(cx - 12, by - 6, 2, 5); c.fillRect(cx + 10, by - 6, 2, 5);
      for (let i = -1; i <= 1; i++) {
        const sx = cx + i * 8;
        c.fillStyle = "#c9a14a"; c.beginPath(); c.moveTo(sx - 4, by - 9); c.quadraticCurveTo(sx - 4.5, by - 18, sx, by - 18.5); c.quadraticCurveTo(sx + 4.5, by - 18, sx + 4, by - 9); c.closePath(); c.fill();
        c.strokeStyle = "rgba(110,80,30,.55)"; c.lineWidth = 0.6;
        for (let r = 0; r < 4; r++) { const yy = by - 10.5 - r * 2; const hw = 4 - r * 0.6; c.beginPath(); c.moveTo(sx - hw, yy); c.lineTo(sx + hw, yy); c.stroke(); }
        c.fillStyle = "#2a1a10"; c.fillRect(sx - 1, by - 11, 2, 1.5);
      }
      c.fillStyle = "#a8894a"; c.beginPath(); c.moveTo(cx - 15, by - 19); c.lineTo(cx, by - 25); c.lineTo(cx + 15, by - 19); c.closePath(); c.fill();
      c.fillStyle = "#6e5232"; c.fillRect(cx - 14, by - 19, 1.5, 10); c.fillRect(cx + 12.5, by - 19, 1.5, 10);
      if (busy) for (let i = 0; i < 7; i++) { const a = t * (1.6 + i * 0.3) + i * 2.1, r = 6 + (i % 3) * 3; c.fillStyle = "#2a2010"; c.fillRect(cx + Math.cos(a) * r * 1.6, by - 12 + Math.sin(a * 1.3) * r * 0.6, 1, 1); }
      break;
    }
    case "saltern":
      shadow(c, cx, by - 4, 12);
      c.fillStyle = "#6a6a70"; c.fillRect(cx - 12, by - 10, 24, 6); // the pan
      c.fillStyle = "#e8e8e0"; c.fillRect(cx - 10, by - 12, 20, 3);
      c.fillStyle = busy ? `rgba(255,${150 + Math.sin(t * 9) * 40},60,1)` : "#2a1a14"; c.fillRect(cx - 6, by - 5, 12, 2);
      c.fillStyle = "#6e5232"; c.fillRect(cx - 13, by - 26, 3, 16); c.fillRect(cx + 10, by - 26, 3, 16); c.fillRect(cx - 13, by - 27, 26, 3);
      if (busy) for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; c.fillStyle = `rgba(240,240,240,${0.5 * (1 - k)})`; c.beginPath(); c.arc(cx - 4 + i * 4, by - 14 - k * 14, 2 + k * 3, 0, 7); c.fill(); }
      return;
    case "ashery":
      shadow(c, cx, by - 4, 11);
      c.fillStyle = "#5a4a3a"; c.fillRect(cx - 10, by - 16, 9, 12); c.fillStyle = "#3a3a3a"; c.beginPath(); c.ellipse(cx + 5, by - 7, 7, 4, 0, 0, 7); c.fill(); // leach tub and kettle
      c.fillStyle = "#9a948a"; c.beginPath(); c.ellipse(cx - 5.5, by - 16, 5, 2, 0, 0, 7); c.fill();
      if (busy) { c.fillStyle = `rgba(255,${140 + Math.sin(t * 10) * 30},60,0.9)`; c.fillRect(cx + 1, by - 4, 8, 2); }
      return;
    case "glassworks":
      shadow(c, cx, by - 4, 13);
      c.fillStyle = "#9a5e48"; c.beginPath(); c.moveTo(cx - 12, by - 4); c.lineTo(cx - 6, by - 32); c.lineTo(cx + 6, by - 32); c.lineTo(cx + 12, by - 4); c.closePath(); c.fill(); // the cone
      c.fillStyle = busy ? `rgba(255,${170 + Math.sin(t * 8) * 40},80,1)` : "#2a1a14"; c.beginPath(); c.arc(cx, by - 8, 4, Math.PI, 0); c.fill();
      c.fillStyle = "rgba(143,209,216,0.9)"; c.fillRect(cx + 7, by - 9, 3, 5);
      return;
    case "powerstation":
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#8a5a44"; c.fillRect(x + 6, by - 30, w * 0.62, 26); // turbine hall
      c.fillStyle = "#6a4434"; c.beginPath(); c.moveTo(x + 4, by - 30); c.lineTo(x + 6 + w * 0.31, by - 40); c.lineTo(x + 8 + w * 0.62, by - 30); c.closePath(); c.fill();
      c.fillStyle = "rgba(255,220,140,.8)"; for (let i = 0; i < 4; i++) c.fillRect(x + 12 + i * 9, by - 22, 4, 7);
      c.fillStyle = "#5a5a58"; c.fillRect(x + w - 20, by - 60, 8, 56); c.fillRect(x + w - 32, by - 52, 7, 48); // chimneys
      if (busy) for (let i = 0; i < 4; i++) { const k = (t * 0.35 + i / 4) % 1; c.fillStyle = `rgba(150,145,140,${0.5 * (1 - k)})`; c.beginPath(); c.arc(x + w - 16 + k * 8, by - 62 - k * 20, 3 + k * 7, 0, 7); c.fill(); }
      return;
    case "batteries":
      shadow(c, cx, by - 4, 12);
      c.fillStyle = "#7a5a48"; c.fillRect(cx - 12, by - 20, 24, 16); c.fillStyle = "#5a4034"; c.fillRect(cx - 13, by - 22, 26, 3);
      c.fillStyle = "#3a3a40"; for (let i = 0; i < 4; i++) c.fillRect(cx - 9 + i * 5, by - 14, 3, 8);
      c.fillStyle = busy ? "#f2d36b" : "#6a6a5a"; c.fillRect(cx - 2, by - 29, 4, 7); c.beginPath(); c.moveTo(cx + 3, by - 29); c.lineTo(cx - 1, by - 24); c.lineTo(cx + 1, by - 24); c.lineTo(cx - 2, by - 20); c.fill();
      return;
    case "waterworks":
      shadow(c, cx, by - 4, 12);
      c.fillStyle = "#9a6a50"; c.fillRect(cx - 11, by - 22, 16, 18); c.fillStyle = "#7a4a38"; c.beginPath(); c.moveTo(cx - 13, by - 22); c.lineTo(cx - 3, by - 30); c.lineTo(cx + 7, by - 22); c.closePath(); c.fill();
      c.fillStyle = "#5a5a60"; c.fillRect(cx + 7, by - 36, 4, 32); // standpipe
      c.fillStyle = "#4a6a8a"; c.fillRect(cx - 14, by - 6, 28, 2); // the main
      if (busy) { c.fillStyle = "rgba(160,200,240,0.8)"; c.fillRect(cx - 14 + ((t * 20) % 28), by - 6, 3, 2); }
      return;
    case "tank":
      shadow(c, cx, by - 4, 11);
      c.fillStyle = "#8a4a34"; c.fillRect(cx - 11, by - 8, 22, 4);
      c.fillStyle = "#6a7078"; c.fillRect(cx - 10, by - 26, 20, 18); c.fillStyle = "#7d848c"; c.beginPath(); c.ellipse(cx, by - 26, 10, 3, 0, 0, 7); c.fill();
      c.strokeStyle = "#4a5058"; c.lineWidth = 1; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(cx - 10, by - 26 + i * 6); c.lineTo(cx + 10, by - 26 + i * 6); c.stroke(); }
      return;
    case "coolingtower":
      shadow(c, cx, by - 4, 11);
      c.fillStyle = "#8a7a60"; c.beginPath(); c.moveTo(cx - 11, by - 4); c.lineTo(cx - 7, by - 32); c.lineTo(cx + 7, by - 32); c.lineTo(cx + 11, by - 4); c.closePath(); c.fill();
      c.strokeStyle = "#6a5a44"; c.lineWidth = 1; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(cx - 11 + i * 0.8, by - 4 - i * 6); c.lineTo(cx + 11 - i * 0.8, by - 4 - i * 6); c.stroke(); }
      for (let i = 0; i < 3; i++) { const k = (t * 0.35 + i / 3) % 1; c.fillStyle = `rgba(240,240,245,${0.5 * (1 - k)})`; c.beginPath(); c.arc(cx + Math.sin(i + t) * 2, by - 34 - k * 18, 3 + k * 6, 0, 7); c.fill(); }
      return;
    case "cokeoven":
      shadow(c, cx, by - 4, 13);
      c.fillStyle = "#8a4a34"; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(cx - 9 + i * 9, by - 4, 5, Math.PI, 0); c.fill(); } // a row of beehives
      c.fillStyle = "#6a3a2a"; c.fillRect(cx - 14, by - 5, 28, 2);
      c.fillStyle = busy ? `rgba(255,${120 + Math.sin(t * 7) * 40},40,1)` : "#2a1a14"; for (let i = 0; i < 3; i++) c.fillRect(cx - 10 + i * 9, by - 6, 2, 2);
      if (busy) for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1; c.fillStyle = `rgba(70,66,64,${0.5 * (1 - k)})`; c.beginPath(); c.arc(cx - 9 + i * 9, by - 10 - k * 16, 2 + k * 4, 0, 7); c.fill(); }
      return;
    case "blastfurnace":
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#8a7a68"; c.beginPath(); c.moveTo(cx - 16, by - 4); c.lineTo(cx - 9, by - 52); c.lineTo(cx + 9, by - 52); c.lineTo(cx + 16, by - 4); c.closePath(); c.fill(); // the stack
      c.fillStyle = "#6a5a4a"; c.fillRect(cx - 11, by - 56, 22, 5);
      c.strokeStyle = "#5a4430"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + 9, by - 50); c.lineTo(x + w - 6, by - 50); c.lineTo(x + w - 6, by - 4); c.stroke(); // charging bridge
      c.fillStyle = busy ? `rgba(255,${150 + Math.sin(t * 10) * 50},40,1)` : "#2a1a14"; c.beginPath(); c.arc(cx, by - 8, 5, Math.PI, 0); c.fill(); // tap hole
      if (busy) { c.fillStyle = "rgba(255,170,60,0.9)"; c.fillRect(x + 6, by - 4, cx - x - 6, 2); } // iron running to the pig beds
      if (busy) for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; c.fillStyle = `rgba(160,150,140,${0.45 * (1 - k)})`; c.beginPath(); c.arc(cx + k * 6, by - 58 - k * 18, 3 + k * 6, 0, 7); c.fill(); }
      return;
    case "henge": {
      c.fillStyle = "rgba(220,215,190,.35)"; c.beginPath(); c.ellipse(cx, by - 14, w / 2 - 2, 13, 0, 0, 7); c.fill(); // chalk bank
      c.fillStyle = "rgba(60,50,30,.22)"; c.beginPath(); c.ellipse(cx, by - 14, w / 2 - 7, 10, 0, 0, 7); c.fill(); // ditch
      const n = 10, R = w / 2 - 12;
      const ring = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2).map((a) => ({ a, x: cx + Math.cos(a) * R, y: by - 14 + Math.sin(a) * 7 })).sort((p, q) => p.y - q.y);
      for (const p of ring) { c.fillStyle = "#8d8f88"; c.fillRect(p.x - 2.5, p.y - 13, 5, 13); c.fillStyle = "#a8aaa2"; c.fillRect(p.x - 2.5, p.y - 13, 2, 13); c.fillStyle = "#73756f"; c.fillRect(p.x - 4, p.y - 15, 8, 2.5); } // sarsens with lintels
      c.fillStyle = "#7c7e78"; c.fillRect(cx - 8, by - 32, 16, 3.5); c.fillRect(cx - 7, by - 29, 3.5, 13); c.fillRect(cx + 3.5, by - 29, 3.5, 13); // the great trilithon
      c.fillStyle = "#9a9c94"; c.fillRect(x + w - 12, by - 24, 3, 10); // the heel stone on the sunrise axis
      if (busy) { c.fillStyle = `rgba(255,236,170,${0.45 + 0.3 * Math.sin(t * 2)})`; c.beginPath(); c.arc(cx, by - 22, 2, 0, 7); c.fill(); }
      return;
    }
    case "stones": {
      c.fillStyle = "rgba(60,50,30,.18)"; c.beginPath(); c.ellipse(cx, by - 12, 14, 8, 0, 0, 7); c.fill(); // trodden ring
      const ring = [0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4];
      const st = ring.map((a) => ({ a, x: cx + Math.cos(a) * 12, y: by - 12 + Math.sin(a) * 6.5 })).sort((p, q) => p.y - q.y);
      for (const p of st) { const h = 9 + ((p.a * 7) % 4); c.fillStyle = "#8d8f88"; c.fillRect(p.x - 2, p.y - h, 4, h); c.fillStyle = "#a8aaa2"; c.fillRect(p.x - 2, p.y - h, 1.5, h); c.fillStyle = "#6c6e68"; c.fillRect(p.x - 2, p.y - h, 4, 1.5); }
      c.fillStyle = "#7c7e78"; c.fillRect(cx - 7, by - 26, 14, 3); c.fillRect(cx - 6, by - 23, 3, 9); c.fillRect(cx + 3, by - 23, 3, 9); // a trilithon
      if (busy) { c.fillStyle = `rgba(255,240,180,${0.5 + 0.3 * Math.sin(t * 2)})`; c.beginPath(); c.arc(cx, by - 18, 1.5, 0, 7); c.fill(); }
      return;
    }
    case "arcfurnace": {
      shadow(c, cx, by - 4, 13);
      c.fillStyle = "#6a5a50"; c.fillRect(cx - 12, by - 18, 24, 14); // furnace house
      c.fillStyle = "#4a3e38"; c.fillRect(cx - 13, by - 20, 26, 3);
      c.fillStyle = "#2e2e32"; for (const dx of [-6, 0, 6]) c.fillRect(cx + dx - 1, by - 34, 2.5, 16); // three electrodes
      c.fillStyle = "#c08040"; c.fillRect(cx - 8, by - 30, 16, 2); // copper bus to the electrodes
      if (busy) { const fl = 0.6 + 0.4 * Math.sin(t * 23) * Math.sin(t * 7); c.fillStyle = `rgba(255,${200 + 40 * fl},${150 + 80 * fl},${0.7 + 0.3 * fl})`; c.fillRect(cx - 9, by - 11, 18, 3); } // the arc glow at the tap
      else { c.fillStyle = "#3a2a24"; c.fillRect(cx - 9, by - 11, 18, 3); }
      if (busy) for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3) % 1; c.fillStyle = `rgba(235,235,240,${0.5 * (1 - k)})`; c.beginPath(); c.arc(cx - 4 + i * 4 + k * 2, by - 36 - k * 14, 2 + k * 4, 0, 7); c.fill(); } // silica fume
      return;
    }
    case "siemensreactor": {
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#8a8e94"; c.fillRect(x + 4, by - 20, w * 0.55, 16); // reactor hall
      c.fillStyle = "#6a6e74"; c.fillRect(x + 2, by - 23, w * 0.55 + 4, 3);
      for (let i = 0; i < 3; i++) { const bx = x + 10 + i * 9; c.fillStyle = "#cfd6dc"; c.beginPath(); c.moveTo(bx - 3, by - 6); c.lineTo(bx - 3, by - 14); c.arc(bx, by - 14, 3, Math.PI, 0); c.lineTo(bx + 3, by - 6); c.fill(); c.fillStyle = busy ? `rgba(255,${150 + Math.sin(t * 3 + i) * 30},70,.95)` : "#5a5a60"; c.fillRect(bx - 1.5, by - 15, 1, 8); c.fillRect(bx + 0.5, by - 15, 1, 8); } // bell jars with hot rods
      c.fillStyle = "#a8b0b8"; c.fillRect(x + w * 0.66, by - 46, 5, 42); c.fillRect(x + w * 0.78, by - 38, 5, 34); // distillation columns
      c.fillStyle = "#7a8088"; for (let k = 0; k < 6; k++) c.fillRect(x + w * 0.66, by - 42 + k * 6, 5, 1);
      c.fillStyle = "#c4d050"; c.fillRect(x + w - 12, by - 12, 6, 8); // chlorine
      return;
    }
    case "bauxitepit": {
      c.fillStyle = "#9a4a2a"; c.beginPath(); c.ellipse(cx, by - 12, 13, 8, 0, 0, 7); c.fill(); // the red pit
      c.fillStyle = "#7a3820"; c.beginPath(); c.ellipse(cx, by - 11, 9, 5, 0, 0, 7); c.fill();
      c.fillStyle = "#c06a40"; c.beginPath(); c.moveTo(cx + 6, by - 4); c.lineTo(cx + 11, by - 12); c.lineTo(cx + 15, by - 4); c.fill(); // spoil heap
      c.strokeStyle = "#5a4030"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - 12, by - 6); c.lineTo(cx - 6, by - 20); c.stroke(); // a ladder pole
      if (busy) { const k = (t * 1.5) % 1; c.fillStyle = "rgba(180,90,50,.7)"; c.beginPath(); c.arc(cx - 2 + k * 4, by - 13 - Math.sin(k * Math.PI) * 6, 1.5, 0, 7); c.fill(); }
      return;
    }
    case "aluminaworks": {
      shadow(c, cx, by - 4, 13);
      c.fillStyle = "#a07058"; c.fillRect(cx - 13, by - 16, 15, 12);
      c.fillStyle = "#8a9098"; for (let i = 0; i < 2; i++) { c.fillRect(cx + 3 + i * 5, by - 24, 4, 20); c.beginPath(); c.ellipse(cx + 5 + i * 5, by - 24, 2, 1, 0, 0, 7); c.fill(); } // digesters
      c.fillStyle = "#5a5a60"; c.save(); c.translate(cx - 6, by - 20); c.rotate(-0.12); c.fillRect(-9, -2, 18, 4); c.restore(); // rotary kiln
      c.fillStyle = "#a83a2a"; c.beginPath(); c.ellipse(cx - 9, by - 3, 5, 1.6, 0, 0, 7); c.fill(); // red mud pond
      c.fillStyle = "#f2f0ea"; c.fillRect(cx - 4, by - 8, 4, 4);
      if (busy) for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i / 2) % 1; c.fillStyle = `rgba(240,240,240,${0.45 * (1 - k)})`; c.beginPath(); c.arc(cx + 7 + k * 3, by - 27 - k * 14, 2 + k * 4, 0, 7); c.fill(); }
      return;
    }
    case "potline": {
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#8a6a58"; c.fillRect(x + 4, by - 24, w - 8, 20); // the long potroom
      c.fillStyle = "#6a4c3e"; c.fillRect(x + 2, by - 27, w - 4, 4);
      c.fillStyle = "#4e5258"; c.fillRect(x + 6, by - 30, w - 12, 3); // roof vent ridge
      for (let i = 0; i < 5; i++) { const px = x + 9 + i * ((w - 18) / 5); c.fillStyle = "#3a3a40"; c.fillRect(px, by - 14, (w - 18) / 5 - 3, 6); c.fillStyle = busy ? `rgba(255,${150 + Math.sin(t * 5 + i) * 40},60,.9)` : "#5a4a44"; c.fillRect(px + 1, by - 14, (w - 18) / 5 - 5, 2); } // pots, glowing bath
      c.strokeStyle = "#c08040"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 6, by - 19); c.lineTo(x + w - 6, by - 19); c.stroke(); // copper busbar
      if (busy) for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1; c.fillStyle = `rgba(200,200,205,${0.35 * (1 - k)})`; c.beginPath(); c.arc(x + 14 + i * 16, by - 32 - k * 14, 2 + k * 5, 0, 7); c.fill(); }
      return;
    }
    case "krollplant": {
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#7a6c60"; c.fillRect(x + 4, by - 22, w * 0.5, 18);
      c.fillStyle = "#5a4e44"; c.fillRect(x + 2, by - 25, w * 0.5 + 4, 3);
      c.fillStyle = "#9aa2ac"; c.fillRect(x + w * 0.58, by - 44, 7, 40); c.fillRect(x + w * 0.72, by - 36, 6, 32); // chlorinator and still
      c.fillStyle = "#c8ccc0"; c.beginPath(); c.ellipse(x + w * 0.58 + 3.5, by - 44, 3.5, 1.5, 0, 0, 7); c.fill();
      for (let i = 0; i < 3; i++) { c.fillStyle = "#5a6068"; c.fillRect(x + 8 + i * 9, by - 16, 6, 12); c.fillStyle = busy ? `rgba(255,${120 + Math.sin(t * 4 + i * 2) * 50},50,.85)` : "#3a3a3a"; c.fillRect(x + 9 + i * 9, by - 8, 4, 2); } // retorts in their furnaces
      c.fillStyle = "#c4d050"; c.fillRect(x + w - 12, by - 14, 6, 10); // a chlorine tank
      if (busy) { c.fillStyle = "rgba(230,230,230,.5)"; const k = (t * 0.5) % 1; c.beginPath(); c.arc(x + w * 0.58 + 3, by - 46 - k * 12, 2 + k * 4, 0, 7); c.fill(); }
      return;
    }
    case "valveworks": {
      shadow(c, cx, by - 4, 13);
      c.fillStyle = "#9a6450"; c.fillRect(cx - 12, by - 22, 24, 18);
      c.fillStyle = "#6e4636"; c.beginPath(); c.moveTo(cx - 14, by - 22); c.lineTo(cx - 6, by - 28); c.lineTo(cx + 2, by - 22); c.lineTo(cx + 6, by - 28); c.lineTo(cx + 14, by - 22); c.closePath(); c.fill(); // sawtooth roof
      c.fillStyle = "#bfe0ea"; c.fillRect(cx - 9, by - 18, 18, 6); // the bench window
      for (let i = 0; i < 4; i++) { const on = busy && Math.sin(t * 3 + i * 1.7) > -0.3; c.fillStyle = on ? "rgba(255,170,70,.95)" : "#8a8a80"; c.beginPath(); c.ellipse(cx - 6 + i * 4, by - 15, 1.2, 2, 0, 0, 7); c.fill(); } // tubes on the pumps
      if (busy && Math.sin(t * 9) > 0.85) { c.fillStyle = "rgba(200,230,255,.95)"; c.beginPath(); c.arc(cx + 8, by - 9, 1.5, 0, 7); c.fill(); } // a spot-weld spark
      c.fillStyle = "#4a4a50"; c.fillRect(cx - 2, by - 10, 5, 6);
      return;
    }
    case "computer": {
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#a07058"; c.fillRect(x + 4, by - 30, w - 8, 26); // brick hall
      c.fillStyle = "#70483a"; c.fillRect(x + 2, by - 33, w - 4, 4);
      c.fillStyle = "#cfd8dc"; c.fillRect(x + 8, by - 25, w - 16, 15); // big window onto the machine room
      const sw = extra.sw ?? "relay", n = sw === "ic" ? 2 : sw === "transistor" ? 4 : 6;
      for (let i = 0; i < n; i++) {
        const rx = x + 10 + i * ((w - 22) / n), rw = (w - 22) / n - 2;
        c.fillStyle = sw === "tube" ? "#3a3a3e" : sw === "relay" ? "#6a6e72" : sw === "transistor" ? "#4a5a70" : "#d8d4c8";
        c.fillRect(rx, by - 24, rw, 13); // racks and cabinets
        for (let k = 0; k < 6; k++) {
          const lx = rx + 1 + (k % 2) * (rw / 2), ly = by - 22 + Math.floor(k / 2) * 4;
          const blink = busy && Math.sin(t * (sw === "relay" ? 6 : 14) + i * 2.3 + k * 1.9) > (sw === "tube" ? -0.6 : 0.2);
          c.fillStyle = sw === "tube" ? (busy ? `rgba(255,${140 + (blink ? 50 : 0)},60,.9)` : "#5a4a40") : blink ? (sw === "ic" ? "#ff5050" : "#f2e070") : "#4a4a4a";
          c.fillRect(lx, ly, 1.5, 1.5);
        }
      }
      if (sw === "transistor" || sw === "ic") { c.fillStyle = "#3a3a40"; c.fillRect(x + w - 16, by - 24, 6, 13); c.fillStyle = "#e0e0e0"; const a = busy ? t * 4 : 0; for (const dy of [-20, -15]) { c.beginPath(); c.arc(x + w - 13, by + dy, 2, a, a + 5); c.lineTo(x + w - 13, by + dy); c.fill(); } } // tape drives
      c.fillStyle = "#4a3a30"; c.fillRect(cx - 3, by - 10, 6, 6);
      c.fillStyle = "#5a5a58"; c.fillRect(x + w - 14, by - 42, 6, 10); // a cooling vent
      if (busy && sw === "tube") for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i / 2) % 1; c.fillStyle = `rgba(230,220,210,${0.35 * (1 - k)})`; c.beginPath(); c.arc(x + w - 11, by - 44 - k * 12, 2 + k * 4, 0, 7); c.fill(); } // heat shimmer from 150 kW
      return;
    }
    case "clinic":
      shadow(c, cx, by - 4, 13);
      c.fillStyle = "#e8e2d4"; c.fillRect(cx - 12, by - 20, 24, 16);
      c.fillStyle = "#8a6a4a"; c.beginPath(); c.moveTo(cx - 14, by - 20); c.lineTo(cx, by - 30); c.lineTo(cx + 14, by - 20); c.closePath(); c.fill();
      c.fillStyle = "#c83a3a"; c.fillRect(cx - 2, by - 28, 4, 10); c.fillRect(cx - 5, by - 25, 10, 4); // the cross
      c.fillStyle = "#5a4636"; c.fillRect(cx - 3, by - 11, 6, 7);
      c.fillStyle = busy ? "rgba(255,230,160,.85)" : "#7a7a80"; c.fillRect(cx - 10, by - 15, 4, 4); c.fillRect(cx + 6, by - 15, 4, 4);
      return;
    case "pharmacy":
      shadow(c, cx, by - 4, 13);
      c.fillStyle = "#9a6a54"; c.fillRect(cx - 12, by - 22, 24, 18);
      c.fillStyle = "#6a4a3a"; c.fillRect(cx - 13, by - 24, 26, 3);
      c.fillStyle = "#bfe0ea"; c.fillRect(cx - 9, by - 18, 18, 7); // the lab window
      c.fillStyle = busy ? "#e0c050" : "#a0a8a0"; c.beginPath(); c.moveTo(cx - 5, by - 12); c.lineTo(cx - 3, by - 16); c.lineTo(cx - 1, by - 12); c.fill(); // flasks
      c.fillStyle = busy ? "#70c080" : "#a0a8a0"; c.beginPath(); c.moveTo(cx + 2, by - 12); c.lineTo(cx + 4, by - 16); c.lineTo(cx + 6, by - 12); c.fill();
      c.fillStyle = "#5a5a58"; c.fillRect(cx + 7, by - 32, 4, 9);
      return;
    case "garage":
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#8a6c58"; c.fillRect(x + 6, by - 28, w - 12, 24);
      c.fillStyle = "#6a5040"; c.fillRect(x + 4, by - 31, w - 8, 4);
      c.fillStyle = "#3a3a40"; for (let i = 0; i < 3; i++) c.fillRect(x + 10 + i * ((w - 26) / 2), by - 22, (w - 34) / 3, 18); // three doors
      c.fillStyle = "#c84030"; c.fillRect(cx - 3, by - 40, 6, 9); c.fillStyle = "#e8e0d0"; c.fillRect(cx - 2, by - 38, 4, 2); // fuel pump
      return;
    case "engineshed":
      shadow(c, cx, by - 3, w / 2 - 2);
      c.fillStyle = "#7a4e3a"; c.fillRect(x + 4, by - 30, w - 8, 26);
      c.fillStyle = "#5a382a"; c.beginPath(); c.moveTo(x + 2, by - 30); c.lineTo(cx, by - 40); c.lineTo(x + w - 2, by - 30); c.closePath(); c.fill();
      c.fillStyle = "#2a2420"; for (const dx of [-12, 4]) { c.beginPath(); c.moveTo(cx + dx, by - 4); c.lineTo(cx + dx, by - 18); c.arc(cx + dx + 4, by - 18, 4, Math.PI, 0); c.lineTo(cx + dx + 8, by - 4); c.fill(); } // arched doors
      c.fillStyle = "#4a6a8a"; c.fillRect(x + w - 14, by - 46, 10, 8); c.fillStyle = "#3a3a3a"; c.fillRect(x + w - 13, by - 38, 2, 8); c.fillRect(x + w - 7, by - 38, 2, 8); // water tank
      if (busy) for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i / 2) % 1; c.fillStyle = `rgba(200,200,205,${0.4 * (1 - k)})`; c.beginPath(); c.arc(cx - 6 + k * 4, by - 42 - k * 14, 3 + k * 5, 0, 7); c.fill(); }
      return;
    case "trackingdish": {
      shadow(c, cx, by - 3, w / 2 - 6);
      c.fillStyle = "#8a8e94"; c.fillRect(cx - 4, by - 18, 8, 16); // pedestal
      c.fillStyle = "#6a6e74"; c.fillRect(cx - 7, by - 6, 14, 4);
      const tilt = 0.35 + 0.15 * Math.sin(t * 0.05);
      c.save(); c.translate(cx, by - 20); c.rotate(-tilt);
      c.fillStyle = "#e4e6ea"; c.beginPath(); c.ellipse(0, 0, 18, 7, 0, Math.PI, 0); c.fill(); // the dish
      c.strokeStyle = "#b8bcc2"; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 0, 18, 7, 0, Math.PI, 0); c.stroke();
      c.strokeStyle = "#9a9ea4"; c.beginPath(); c.moveTo(-10, -3); c.lineTo(0, -16); c.lineTo(10, -3); c.stroke(); // feed legs
      c.fillStyle = "#c8a040"; c.fillRect(-1.5, -18, 3, 3); // the feed horn
      c.restore();
      if (busy) { c.fillStyle = `rgba(160,220,255,${0.4 + 0.3 * Math.sin(t * 3)})`; c.beginPath(); c.arc(cx + 6, by - 40, 1.5, 0, 7); c.fill(); }
      return;
    }
    case "airsep": {
      // v0.227: the compressor house, the tall frosted cold box with its column, and the liquid oxygen tank
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#7c828c"; c.fillRect(x + 4, by - 18, w * 0.42, 14); c.fillStyle = "#5e646e"; c.fillRect(x + 4, by - 20, w * 0.42, 3); // compressor house
      c.fillStyle = "#c8ccd4"; c.fillRect(x + w * 0.5, by - 56, 12, 52); c.fillStyle = "#e4e8ee"; c.fillRect(x + w * 0.5 + 2, by - 56, 3, 52); // cold box
      c.fillStyle = "#9aa2ae"; c.fillRect(x + w * 0.5 - 1, by - 58, 14, 3);
      c.fillStyle = "#dfe6f0"; c.beginPath(); c.ellipse(x + w - 9, by - 12, 7, 9, 0, 0, 7); c.fill(); c.fillStyle = "#b8c4d4"; c.fillRect(x + w - 16, by - 12, 14, 2); // LOX tank
      c.strokeStyle = "#6a707a"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 4 + w * 0.42, by - 12); c.lineTo(x + w * 0.5, by - 12); c.moveTo(x + w * 0.5 + 12, by - 22); c.lineTo(x + w - 9, by - 22); c.lineTo(x + w - 9, by - 20); c.stroke();
      if (busy) for (let i = 0; i < 3; i++) { const k = (t * 0.25 + i / 3) % 1; c.fillStyle = `rgba(235,245,255,${0.45 * (1 - k)})`; c.beginPath(); c.arc(x + w - 9 + Math.sin(k * 6 + i) * 3, by - 4 + k * 2, 3 + k * 6, 0, 7); c.fill(); } // cold vapour rolling off the tank
      return;
    }
    case "cellhouse":
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#8a6a58"; c.fillRect(x + 4, by - 26, w - 8, 22); // the long hall
      c.fillStyle = "#6a4c40"; c.beginPath(); c.moveTo(x + 2, by - 26); c.lineTo(cx, by - 36); c.lineTo(x + w - 2, by - 26); c.closePath(); c.fill();
      c.fillStyle = busy ? "rgba(190,240,120,.85)" : "#4a4a44"; for (let i = 0; i < 5; i++) c.fillRect(x + 9 + i * ((w - 22) / 4), by - 18, 4, 8); // cell windows
      c.strokeStyle = "#c08a40"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 6, by - 30); c.lineTo(x + 6, by - 44); c.lineTo(x - 2, by - 44); c.stroke(); // busbar in
      if (busy) for (let i = 0; i < 2; i++) { const k = (t * 0.3 + i / 2) % 1; c.fillStyle = `rgba(200,230,140,${0.35 * (1 - k)})`; c.beginPath(); c.arc(x + w - 10 + k * 5, by - 38 - k * 14, 2 + k * 5, 0, 7); c.fill(); }
      return;
    case "ammoniaplant":
      shadow(c, cx, by - 3, w / 2 - 2);
      c.fillStyle = "#7a7e88"; c.fillRect(x + 6, by - 20, w * 0.4, 16); // compressor house
      c.fillStyle = "#b8bcc6"; c.fillRect(x + w * 0.55, by - 50, 10, 46); c.fillStyle = "#d0d4dc"; c.beginPath(); c.ellipse(x + w * 0.55 + 5, by - 50, 5, 2.5, 0, 0, 7); c.fill(); // converter
      c.fillStyle = "#9aa0aa"; c.beginPath(); c.arc(x + w - 12, by - 12, 8, 0, 7); c.fill(); // ammonia sphere
      c.strokeStyle = "#5a5e66"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 6 + w * 0.4, by - 14); c.lineTo(x + w * 0.55, by - 14); c.moveTo(x + w * 0.55 + 10, by - 30); c.lineTo(x + w - 12, by - 30); c.lineTo(x + w - 12, by - 20); c.stroke();
      c.fillStyle = "#5a5a58"; c.fillRect(x + 10, by - 44, 6, 24); // stack
      if (busy) for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; c.fillStyle = `rgba(230,230,235,${0.5 * (1 - k)})`; c.beginPath(); c.arc(x + 13 + k * 6, by - 46 - k * 16, 3 + k * 5, 0, 7); c.fill(); }
      return;
    case "chemworks":
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#7a7064"; c.fillRect(x + 6, by - 24, w * 0.55, 20); // lead chambers
      c.fillStyle = "#8a8f99"; c.fillRect(x + 8, by - 26, w * 0.55 - 4, 3);
      c.fillStyle = "#6a3a2a"; c.fillRect(x + w - 18, by - 48, 7, 44); // the stack
      c.fillStyle = "#5a5a58"; c.beginPath(); c.arc(x + w * 0.72, by - 10, 7, 0, 7); c.fill(); // vat
      if (busy) for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; c.fillStyle = `rgba(200,210,150,${0.45 * (1 - k)})`; c.beginPath(); c.arc(x + w - 14.5 + k * 8, by - 50 - k * 18, 3 + k * 6, 0, 7); c.fill(); }
      return;
    case "waterwheel": {
      shadow(c, cx, by - 4, 12);
      c.fillStyle = "#6e5232"; c.fillRect(cx - 12, by - 22, 7, 18); // the mill house
      c.fillStyle = "#8a6a44"; c.fillRect(cx - 13, by - 24, 9, 3);
      const a = t * 0.8 * Math.min(1, (extra.spin ?? 0) / 2), r = 11, wx = cx + 4, wy = by - 14;
      c.strokeStyle = "#5a4430"; c.lineWidth = 2; c.beginPath(); c.arc(wx, wy, r, 0, 7); c.stroke();
      c.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) { const q = a + (i * Math.PI) / 4; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + Math.cos(q) * (r + 2), wy + Math.sin(q) * (r + 2)); c.stroke(); }
      c.fillStyle = "#3a2a1a"; c.beginPath(); c.arc(wx, wy, 2.5, 0, 7); c.fill();
      if ((extra.spin ?? 0) > 0) { c.fillStyle = "rgba(200,230,255,0.6)"; c.fillRect(wx - r - 1, by - 5 + Math.sin(t * 4), 2 * r + 2, 2); }
      return;
    }
    case "geothermal": {
      // v0.113: a turbine hall, a cylindrical separator, wellheads with their valve trees, silver pipes looping over
      // the ground on stilts, and white steam pouring from the silencer and the cooling tower when it runs
      shadow(c, cx, by - 4, w * 0.47, 6);
      c.fillStyle = "#b8bcbf"; c.fillRect(x + 6, by - 22, 26, 18); c.fillStyle = "#4a6a7a"; c.fillRect(x + 6, by - 24, 26, 3); // hall
      c.fillStyle = "#3a4a54"; for (let i = 0; i < 3; i++) c.fillRect(x + 10 + i * 7, by - 16, 4, 4);
      c.fillStyle = "#d0d4d8"; c.beginPath(); c.roundRect(x + 36, by - 30, 8, 24, 3); c.fill(); // separator
      c.strokeStyle = "#c8ccd2"; c.lineWidth = 2; c.beginPath(); // pipes, with an expansion loop
      c.moveTo(x + 44, by - 12); c.lineTo(x + 52, by - 12); c.lineTo(x + 52, by - 18); c.lineTo(x + 56, by - 18); c.lineTo(x + 56, by - 12); c.lineTo(x + w - 6, by - 12);
      c.moveTo(x + 36, by - 10); c.lineTo(x + 32, by - 10); c.stroke();
      c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 0.6; for (let k = 0; k < 5; k++) { const px = x + 46 + k * 4; c.beginPath(); c.moveTo(px, by - 11); c.lineTo(px, by - 6); c.stroke(); }
      c.fillStyle = "#c0392b"; c.fillRect(x + w - 8, by - 16, 3, 6); c.fillStyle = "#8a8e94"; c.fillRect(x + w - 9, by - 10, 5, 4); // wellhead
      c.fillStyle = "#9aa0a6"; c.beginPath(); c.moveTo(x + 14, by - 24); c.quadraticCurveTo(x + 16, by - 34, x + 13, by - 40); c.lineTo(x + 25, by - 40); c.quadraticCurveTo(x + 22, by - 34, x + 24, by - 24); c.closePath(); c.fill();
      if ((extra.spin ?? 0) > 0) for (let i = 0; i < 6; i++) { const k = (t * 0.3 + i / 6) % 1, sx = i < 4 ? x + 19 : x + 40; c.fillStyle = `rgba(250,250,252,${0.6 * (1 - k)})`; c.beginPath(); c.arc(sx + Math.sin(t * 0.8 + i) * 3, (i < 4 ? by - 42 : by - 32) - k * 20, 3 + k * 7, 0, 7); c.fill(); }
      break;
    }
    case "windturbine": {
      // v0.112: a slim white tapering tower, a nacelle and three long blades turning slowly with the power; a red
      // light on the nacelle for aircraft
      shadow(c, cx, by - 3, 6);
      const hy = by - 70;
      c.fillStyle = "#e8eaee"; c.beginPath(); c.moveTo(cx - 3, by - 3); c.lineTo(cx - 1.4, hy); c.lineTo(cx + 1.4, hy); c.lineTo(cx + 3, by - 3); c.closePath(); c.fill();
      c.fillStyle = "rgba(0,0,0,.1)"; c.beginPath(); c.moveTo(cx + 0.6, by - 3); c.lineTo(cx + 0.3, hy); c.lineTo(cx + 1.4, hy); c.lineTo(cx + 3, by - 3); c.closePath(); c.fill();
      c.fillStyle = "#dfe2e8"; c.beginPath(); c.roundRect(cx - 3, hy - 3, 9, 4.5, 1.5); c.fill();
      const a = t * 1.1 * Math.min(1, (extra.spin ?? 0) / 300) + 0.4;
      c.fillStyle = "#f4f5f8";
      for (let i = 0; i < 3; i++) {
        const q = a + (i * 2 * Math.PI) / 3, ex = Math.cos(q), ey = Math.sin(q), nx = -ey, ny = ex;
        c.beginPath(); c.moveTo(cx - 3 + nx * 1.6, hy - 1 + ny * 1.6); c.lineTo(cx - 3 + ex * 30, hy - 1 + ey * 30); c.lineTo(cx - 3 - nx * 0.8, hy - 1 - ny * 0.8); c.closePath(); c.fill();
      }
      c.fillStyle = "#c8ccd4"; c.beginPath(); c.arc(cx - 3, hy - 1, 1.8, 0, 7); c.fill();
      if (Math.sin(t * 2.2) > 0.6) { c.fillStyle = "rgba(255,40,30,.95)"; c.beginPath(); c.arc(cx + 4, hy - 3.5, 1, 0, 7); c.fill(); }
      break;
    }
    case "solarpark": {
      // v0.112: rows of dark blue panels on low racks, tilted to the sky, a glint off the glass when the Sun is up
      c.fillStyle = "rgba(90,80,60,.25)"; c.fillRect(x + 3, y + 6, w - 6, w - 9);
      for (let r = 0; r < 5; r++) {
        const ry = y + 12 + r * 11;
        c.fillStyle = "#5a5e66"; c.fillRect(x + 7, ry + 5, 1.2, 3); c.fillRect(x + w - 9, ry + 5, 1.2, 3);
        c.fillStyle = "#1f3264"; c.beginPath(); c.moveTo(x + 5, ry + 6); c.lineTo(x + 8, ry); c.lineTo(x + w - 6, ry); c.lineTo(x + w - 9, ry + 6); c.closePath(); c.fill();
        c.strokeStyle = "rgba(160,190,230,.35)"; c.lineWidth = 0.5; c.beginPath();
        for (let k = 1; k < 8; k++) { const xx = x + 8 + k * (w - 14) / 8; c.moveTo(xx, ry); c.lineTo(xx - 3, ry + 6); }
        c.moveTo(x + 6.5, ry + 3); c.lineTo(x + w - 7.5, ry + 3); c.stroke();
        if ((extra.spin ?? 0) > 50) { const gx = x + 10 + ((t * 9 + r * 13) % (w - 20)); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(gx, ry + 1, 3, 1.2); }
      }
      break;
    }
    case "windmill": {
      shadow(c, cx, by - 4, 10);
      c.fillStyle = "#b8a68a"; c.beginPath(); c.moveTo(cx - 9, by - 4); c.lineTo(cx - 5, by - 34); c.lineTo(cx + 5, by - 34); c.lineTo(cx + 9, by - 4); c.closePath(); c.fill();
      c.fillStyle = "#6e5232"; c.beginPath(); c.moveTo(cx - 7, by - 34); c.lineTo(cx, by - 41); c.lineTo(cx + 7, by - 34); c.closePath(); c.fill();
      c.fillStyle = "#3a2a1a"; c.fillRect(cx - 2.5, by - 13, 5, 9);
      const a = t * 0.6 * Math.min(1.5, (extra.spin ?? 0) / 5), hx = cx, hy = by - 33;
      for (let i = 0; i < 4; i++) {
        const q = a + (i * Math.PI) / 2, ex = Math.cos(q), ey = Math.sin(q), nx = -ey, ny = ex;
        c.strokeStyle = "#5a4430"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + ex * 20, hy + ey * 20); c.stroke();
        c.fillStyle = "rgba(235,228,210,0.9)"; c.beginPath(); c.moveTo(hx + ex * 6, hy + ey * 6); c.lineTo(hx + ex * 20, hy + ey * 20); c.lineTo(hx + ex * 20 + nx * 4, hy + ey * 20 + ny * 4); c.lineTo(hx + ex * 6 + nx * 4, hy + ey * 6 + ny * 4); c.closePath(); c.fill();
      }
      c.fillStyle = "#2a2018"; c.beginPath(); c.arc(hx, hy, 2, 0, 7); c.fill();
      return;
    }
    case "steamengine": {
      shadow(c, cx, by - 4, 13);
      c.fillStyle = "#9a4e38"; c.fillRect(cx - 12, by - 26, 16, 22); // engine house
      c.fillStyle = "#6a2e22"; c.beginPath(); c.moveTo(cx - 14, by - 26); c.lineTo(cx - 4, by - 34); c.lineTo(cx + 6, by - 26); c.closePath(); c.fill();
      c.fillStyle = "#5a2a1e"; c.fillRect(cx + 6, by - 40, 5, 36); // chimney
      const rock = Math.sin(t * 2.2) * (busy ? 0.25 : 0);
      c.save(); c.translate(cx - 4, by - 28); c.rotate(rock); c.fillStyle = "#3a3330"; c.fillRect(-12, -2, 24, 4); c.restore(); // the beam
      if (busy) for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; c.fillStyle = `rgba(90,90,90,${0.5 * (1 - k)})`; c.beginPath(); c.arc(cx + 8.5 + k * 6, by - 42 - k * 16, 2 + k * 5, 0, 7); c.fill(); }
      c.fillStyle = "#2a1a14"; c.fillRect(cx - 8, by - 12, 6, 8);
      return;
    }
    case "aqueduct": // the castellum: a small domed fountain house where the channel ends, water spilling into a basin
      shadow(c, cx, by - 4, 13);
      c.fillStyle = "#8e8a80"; c.beginPath(); c.ellipse(cx, by - 6, 13, 6, 0, 0, 7); c.fill();
      c.fillStyle = "#3f78a8"; c.beginPath(); c.ellipse(cx, by - 7, 10, 4, 0, 0, 7); c.fill();
      c.fillStyle = "rgba(220,240,255,.5)"; for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; c.beginPath(); c.ellipse(cx, by - 7, 2 + k * 8, 1 + k * 3, 0, 0, 7); c.fill(); }
      c.fillStyle = "#cfc6b2"; c.fillRect(cx - 7, by - 26, 14, 16);
      c.fillStyle = "#b8ae98"; c.beginPath(); c.arc(cx, by - 26, 7, Math.PI, 0); c.fill();
      c.fillStyle = "#2a2620"; c.beginPath(); c.arc(cx, by - 14, 3, Math.PI, 0); c.fill(); c.fillRect(cx - 3, by - 14, 6, 3);
      c.strokeStyle = "rgba(120,180,230,.85)"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, by - 13); c.quadraticCurveTo(cx + 1, by - 9, cx, by - 7); c.stroke();
      return;
    case "well":
      shadow(c, cx, by - 4, 11);
      c.fillStyle = "#8e8a80"; c.beginPath(); c.ellipse(cx, by - 8, 11, 6, 0, 0, 7); c.fill();
      c.fillStyle = "#2a4a66"; c.beginPath(); c.ellipse(cx, by - 9, 7, 3.5, 0, 0, 7); c.fill();
      c.fillStyle = "#6e5232"; c.fillRect(cx - 10, by - 28, 3, 20); c.fillRect(cx + 7, by - 28, 3, 20); c.fillRect(cx - 10, by - 29, 20, 3);
      c.strokeStyle = "#c9b48a"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, by - 26); c.lineTo(cx, by - 14 + Math.sin(t) * 2); c.stroke();
      c.fillStyle = "#7a5a3a"; c.fillRect(cx - 2.5, by - 15 + Math.sin(t) * 2, 5, 4);
      return;
    case "granary":
      shadow(c, cx, by - 3, w / 2 - 4);
      c.fillStyle = "#6e5232"; for (let i = 0; i < 4; i++) c.fillRect(x + 8 + i * ((w - 18) / 3), by - 10, 3, 8);
      c.fillStyle = "#a88456"; c.fillRect(x + 6, by - 32, w - 12, 22);
      c.fillStyle = "#c9a356"; c.beginPath(); c.moveTo(x + 2, by - 30); c.lineTo(cx, by - 46); c.lineTo(x + w - 2, by - 30); c.closePath(); c.fill();
      c.fillStyle = "#3a2a1a"; c.fillRect(cx - 4, by - 24, 8, 12);
      return;
    case "kiln":
      shadow(c, cx + 2, by - 4, 15, 5);
      // a beehive kiln of brick, with its flue on top
      c.fillStyle = "#a8583e"; c.beginPath(); c.arc(cx, by - 10, 13, Math.PI, 0); c.lineTo(cx + 13, by - 4); c.lineTo(cx - 13, by - 4); c.fill();
      c.fillStyle = "#8a4430"; c.beginPath(); c.arc(cx, by - 10, 13, -Math.PI / 2, 0); c.lineTo(cx + 13, by - 4); c.lineTo(cx, by - 4); c.fill();
      c.strokeStyle = "rgba(60,25,15,.35)"; c.lineWidth = 0.7;
      for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(cx, by - 10, 13, Math.PI + i * 0.12, -i * 0.12); c.stroke(); c.beginPath(); c.moveTo(cx - 13, by - 10 + i * 2); c.lineTo(cx + 13, by - 10 + i * 2); c.stroke(); }
      c.fillStyle = "#7a3a28"; c.fillRect(cx - 3, by - 26, 6, 4);
      c.fillStyle = busy ? `rgba(255,${140 + Math.sin(t * 10) * 30},60,1)` : "#2a1a14"; c.beginPath(); c.arc(cx, by - 6, 5, Math.PI, 0); c.fill();
      if (busy) { const g = c.createRadialGradient(cx, by - 6, 0, cx, by - 6, 14); g.addColorStop(0, "rgba(255,150,60,.35)"); g.addColorStop(1, "rgba(255,150,60,0)"); c.fillStyle = g; c.fillRect(cx - 14, by - 20, 28, 20); }
      return;
    case "house": {
      shadow(c, cx + 2, by - 3, 16, 5);
      // brick walls with mortar courses, a tiled roof and a chimney
      c.fillStyle = "#b5523c"; c.fillRect(x + 4, by - 20, w - 8, 17);
      c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(x + w - 10, by - 20, 6, 17);
      c.strokeStyle = "rgba(230,200,170,.35)"; c.lineWidth = 0.5;
      for (let r = 0; r < 5; r++) { const yy = by - 18 + r * 3.4; c.beginPath(); c.moveTo(x + 4, yy); c.lineTo(x + w - 4, yy); c.stroke(); for (let k = 0; k < 6; k++) { const xx = x + 6 + k * 4.4 + (r % 2) * 2.2; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + 3.4); c.stroke(); } }
      c.fillStyle = "#7a3a2c"; c.fillRect(x + w * 0.7 - 2, by - 36, 5, 12); c.fillStyle = "#5a2a20"; c.fillRect(x + w * 0.7 - 3, by - 37, 7, 2);
      c.fillStyle = "#6e2f25"; c.beginPath(); c.moveTo(x + 1, by - 19); c.lineTo(cx, by - 34); c.lineTo(x + w - 1, by - 19); c.closePath(); c.fill();
      c.fillStyle = "#58251d"; c.beginPath(); c.moveTo(cx, by - 34); c.lineTo(x + w - 1, by - 19); c.lineTo(cx, by - 19); c.closePath(); c.fill();
      c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 0.6; for (let i = 1; i < 4; i++) { const yy = by - 19 - i * 3.7, hw = (w / 2 - 1) * (1 - i / 4); c.beginPath(); c.moveTo(cx - hw, yy); c.lineTo(cx + hw, yy); c.stroke(); }
      pane(c, x + 7.5, by - 16, 5, 5); pane(c, x + w - 12.5, by - 16, 5, 5);
      c.fillStyle = "#3a2318"; c.fillRect(cx - 3, by - 11, 6, 8); c.fillStyle = "#c9a060"; c.fillRect(cx + 1.2, by - 7, 1, 1);
      c.fillStyle = "#8a8580"; c.fillRect(cx - 4, by - 3, 8, 1.5);
      return;
    }
    case "library":
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#c8c3b4"; c.fillRect(x + 6, by - 34, w - 12, 31);
      c.fillStyle = "#e4dfd0"; c.beginPath(); c.moveTo(x + 2, by - 34); c.lineTo(cx, by - 50); c.lineTo(x + w - 2, by - 34); c.closePath(); c.fill();
      c.fillStyle = "#a9a393"; for (let i = 0; i < 5; i++) c.fillRect(x + 10 + i * ((w - 24) / 4), by - 32, 4, 27);
      c.fillStyle = "rgba(255,255,255,.35)"; for (let i = 0; i < 5; i++) c.fillRect(x + 10 + i * ((w - 24) / 4), by - 32, 1.2, 27); // light on the columns
      for (let i = 0; i < 4; i++) pane(c, x + 13.5 + i * ((w - 24) / 4), by - 26, 4, 10, true);
      c.fillStyle = "#cfc9b8"; c.beginPath(); c.moveTo(cx, by - 50); c.lineTo(x + w - 2, by - 34); c.lineTo(cx, by - 34); c.closePath(); c.fill();
      c.fillStyle = "#e4dfd0"; c.fillRect(x + 4, by - 6, w - 8, 4); c.fillStyle = "#d4cfc0"; c.fillRect(x + 2, by - 3, w - 4, 2);
      drawTexts(c, x + w - 16, by - 2, Math.min(12, Math.ceil((extra.stock ?? 0) / 10)));
      return;
    case "drivelane": {
      // v0.194: two lines of cairns and brush converging on a pound of stakes
      shadow(c, cx, by - 6, w / 2 - 4, 6);
      for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
        const k = i / 4, px = x + 6 + k * (w * 0.62), py = by - 8 + side * (14 - k * 11);
        c.fillStyle = "#8d8778"; c.beginPath(); c.ellipse(px, py, 3.4 - k, 2.2 - k * 0.5, 0, 0, 7); c.fill();
        c.fillStyle = "#a9a393"; c.beginPath(); c.ellipse(px - 0.6, py - 2, 2.2 - k * 0.6, 1.6 - k * 0.4, 0, 0, 7); c.fill();
        if (i % 2) { c.strokeStyle = "#6e6a3a"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(px + 3, py); c.lineTo(px + 6, py - 4); c.moveTo(px + 4, py); c.lineTo(px + 4.5, py - 5); c.stroke(); }
      }
      c.strokeStyle = "#5e4128"; c.lineWidth = 1.2;
      for (let a = 0; a < 9; a++) { const ang = (a / 9) * Math.PI * 2, px = x + w - 12 + Math.cos(ang) * 7, py = by - 8 + Math.sin(ang) * 4; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - 7); c.stroke(); }
      return;
    }
    case "huntbench": {
      // v0.157: a log bench by a low fire, spear shafts leaning on a rack to season over it, a strung bow on a peg
      shadow(c, cx, by - 6, 14, 5);
      c.fillStyle = "#6b4a2b"; c.beginPath(); c.ellipse(cx - 4, by - 7, 8, 2.4, 0, 0, 7); c.fill(); // the log bench
      c.fillStyle = "#4a3a2c"; c.beginPath(); c.ellipse(cx + 8, by - 6, 3.5, 1.4, 0, 0, 7); c.fill();
      const fl = 0.7 + 0.3 * Math.sin(t * 9); c.fillStyle = `rgba(232,140,50,${fl})`; c.beginPath(); c.moveTo(cx + 6, by - 6.5); c.lineTo(cx + 8, by - 11 - fl * 2); c.lineTo(cx + 10, by - 6.5); c.closePath(); c.fill();
      c.strokeStyle = "#5e4128"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx + 3, by - 5); c.lineTo(cx + 13, by - 18); c.moveTo(cx + 13, by - 5); c.lineTo(cx + 3, by - 18); c.stroke(); // rack
      c.strokeStyle = "#a9814f"; c.lineWidth = 0.9; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(cx - 2 + i * 2, by - 4); c.lineTo(cx + 14 + i * 1.5, by - 24 + i); c.stroke(); } // spears leaning
      c.fillStyle = "#9aa0ad"; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(cx + 14 + i * 1.5, by - 24 + i); c.lineTo(cx + 15.5 + i * 1.5, by - 27 + i); c.lineTo(cx + 13 + i * 1.5, by - 25 + i); c.fill(); }
      c.strokeStyle = "#7a5230"; c.lineWidth = 1.2; c.beginPath(); c.arc(cx - 10, by - 15, 6, -1.2, 1.2); c.stroke(); // a strung bow
      c.strokeStyle = "rgba(230,220,190,.8)"; c.lineWidth = 0.4; c.beginPath(); c.moveTo(cx - 10 + 6 * Math.cos(-1.2), by - 15 + 6 * Math.sin(-1.2)); c.lineTo(cx - 10 + 6 * Math.cos(1.2), by - 15 + 6 * Math.sin(1.2)); c.stroke();
      for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1; c.fillStyle = `rgba(200,200,200,${0.3 * (1 - k)})`; c.beginPath(); c.arc(cx + 8 + Math.sin(t + i) * 2, by - 14 - k * 12, 1.4 + k * 3, 0, 7); c.fill(); }
      return;
    }
    case "fibreshelter": {
      // v0.156: a bark shade on two poles over a mat; a coil of cord, a half-twined basket and a net drying on a rail
      shadow(c, cx, by - 6, 14, 5);
      c.fillStyle = "#b39a6a"; c.beginPath(); c.ellipse(cx - 3, by - 7, 10, 3.5, 0, 0, 7); c.fill(); // the mat
      c.strokeStyle = "#5e4128"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(cx - 11, by - 7); c.lineTo(cx - 11, by - 19); c.moveTo(cx + 3, by - 7); c.lineTo(cx + 3, by - 19); c.stroke();
      c.fillStyle = "#6e5236"; c.beginPath(); c.moveTo(cx - 14, by - 18); c.lineTo(cx + 6, by - 21); c.lineTo(cx + 6, by - 18); c.lineTo(cx - 14, by - 15.5); c.closePath(); c.fill(); // bark roof
      c.strokeStyle = "#a88a5a"; c.lineWidth = 0.9; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(cx - 6, by - 8, 3 - i * 0.8, 1.3 - i * 0.3, 0, 0, 7); c.stroke(); } // a coil of cord
      c.fillStyle = "#c49a5a"; c.beginPath(); c.moveTo(cx - 1, by - 12); c.lineTo(cx + 5, by - 12); c.lineTo(cx + 4, by - 7); c.lineTo(cx, by - 7); c.closePath(); c.fill();
      c.strokeStyle = "rgba(90,60,30,.6)"; c.lineWidth = 0.5; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(cx - 0.6 + i * 0.2, by - 11 + i * 1.4); c.lineTo(cx + 4.6 - i * 0.2, by - 11 + i * 1.4); c.stroke(); }
      c.strokeStyle = "#5e4128"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + 7, by - 5); c.lineTo(cx + 7, by - 16); c.moveTo(cx + 14, by - 5); c.lineTo(cx + 14, by - 16); c.moveTo(cx + 6, by - 15); c.lineTo(cx + 15, by - 15); c.stroke();
      c.strokeStyle = "rgba(156,138,106,.9)"; c.lineWidth = 0.5; const sway = Math.sin(t * 1.1) * 0.4;
      for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(cx + 7.5 + i * 1.6, by - 15); c.lineTo(cx + 7.5 + i * 1.6 + sway, by - 8); c.stroke(); }
      for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo(cx + 7.5, by - 13.5 + j * 1.6); c.lineTo(cx + 13.9 + sway, by - 13.5 + j * 1.6); c.stroke(); }
      return;
    }
    case "flaxyard": {
      // v0.154: a retting pond with bundles soaking, a wooden break, and hanks of pale line on a pole
      shadow(c, cx, by - 6, 14, 5);
      c.fillStyle = "#4f7f98"; c.beginPath(); c.ellipse(cx - 6, by - 7, 7, 3.2, 0, 0, 7); c.fill();
      c.fillStyle = "#8c7c4a"; for (let i = 0; i < 3; i++) { c.save(); c.translate(cx - 9 + i * 3, by - 7.5); c.rotate(-0.3 + i * 0.2); c.fillRect(-2.5, -0.8, 5, 1.6); c.restore(); }
      c.fillStyle = "#6b4a2b"; c.fillRect(cx + 2, by - 9, 9, 2); c.fillRect(cx + 3, by - 7, 1.2, 4); c.fillRect(cx + 9, by - 7, 1.2, 4); // the break
      c.strokeStyle = "#6b4a2b"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + 6, by - 9); c.lineTo(cx + 11, by - 13); c.stroke();
      c.strokeStyle = "#6b4a2b"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx + 4, by - 12); c.lineTo(cx + 4, by - 22); c.moveTo(cx + 4, by - 21); c.lineTo(cx + 12, by - 21); c.stroke();
      c.fillStyle = "#e2d8b8"; for (let i = 0; i < 3; i++) { const sway = Math.sin(t * 1.2 + i) * 0.5; c.fillRect(cx + 5.5 + i * 2.4 + sway, by - 21, 1.4, 6); }
      return;
    }
    case "dairy": {
      // v0.153: a low shaded hut, a row of pale cheeses on a shelf outside, a milk pot and a cheese press
      shadow(c, cx, by - 6, 14, 5);
      c.fillStyle = "#8a6a48"; c.fillRect(cx - 11, by - 16, 16, 11);
      c.fillStyle = "#6b4a2b"; c.beginPath(); c.moveTo(cx - 13, by - 16); c.lineTo(cx - 3, by - 23); c.lineTo(cx + 7, by - 16); c.closePath(); c.fill();
      c.fillStyle = "#3a2a1c"; c.fillRect(cx - 5, by - 12, 4, 7);
      c.fillStyle = "#5b4128"; c.fillRect(cx + 6, by - 9, 8, 1.2);
      for (let i = 0; i < 3; i++) { c.fillStyle = "#e6c35c"; c.beginPath(); c.ellipse(cx + 7.5 + i * 2.7, by - 10, 1.3, 0.9, 0, 0, 7); c.fill(); c.fillRect(cx + 6.2 + i * 2.7, by - 11.5, 2.6, 1.5); }
      c.fillStyle = "#b0603a"; c.beginPath(); c.ellipse(cx + 10, by - 4, 2.5, 3, 0, 0, 7); c.fill();
      c.fillStyle = "#f2efe6"; c.beginPath(); c.ellipse(cx + 10, by - 6.6, 1.8, 0.6, 0, 0, 7); c.fill();
      return;
    }
    case "smokerack": {
      // v0.151: a pole frame over a smouldering fire, hung with dark strips of meat and split fish
      shadow(c, cx, by - 6, 13, 4);
      c.fillStyle = "#3a2d24"; c.beginPath(); c.ellipse(cx, by - 6, 6, 2.2, 0, 0, 7); c.fill();
      c.fillStyle = `rgba(230,120,40,${0.5 + 0.3 * Math.sin(t * 5)})`; c.beginPath(); c.ellipse(cx, by - 6.5, 2.5, 1, 0, 0, 7); c.fill();
      c.strokeStyle = "#6b4a2b"; c.lineWidth = 1.3; c.beginPath();
      c.moveTo(cx - 11, by - 3); c.lineTo(cx - 9, by - 21); c.moveTo(cx + 11, by - 3); c.lineTo(cx + 9, by - 21); c.moveTo(cx - 10, by - 19); c.lineTo(cx + 10, by - 19); c.moveTo(cx - 10, by - 14); c.lineTo(cx + 10, by - 14); c.stroke();
      for (const [row, n] of [[-19, 6], [-14, 5]] as const) for (let i = 0; i < n; i++) {
        const sx = cx - 8 + i * (16 / (n - 1)), sway = Math.sin(t * 1.3 + i) * 0.4;
        c.fillStyle = i % 2 ? "#8a3f2a" : "#a8743f"; c.fillRect(sx - 0.8 + sway, by + row, 1.6, 4 + (i % 3));
      }
      for (let i = 0; i < 4; i++) { const k = (t * 0.2 + i / 4) % 1; c.fillStyle = `rgba(190,190,190,${0.35 * (1 - k)})`; c.beginPath(); c.arc(cx + Math.sin(t + i * 2) * 3, by - 10 - k * 18, 2 + k * 4, 0, 7); c.fill(); }
      return;
    }
    case "hiderack": {
      // v0.149: a hide stretched on its frame, a smoke pit with a skin tented over it, a fleshing beam
      drawHideFrame(c, cx - 6, by - 6);
      c.fillStyle = "#4a3a2c"; c.beginPath(); c.ellipse(cx + 9, by - 12, 4, 1.6, 0, 0, 7); c.fill();
      c.fillStyle = "#b08560"; c.beginPath(); c.moveTo(cx + 4.5, by - 12); c.lineTo(cx + 9, by - 23); c.lineTo(cx + 13.5, by - 12); c.closePath(); c.fill();
      c.strokeStyle = "rgba(80,55,35,.6)"; c.lineWidth = 0.6; c.beginPath(); c.moveTo(cx + 9, by - 23); c.lineTo(cx + 9, by - 12); c.stroke();
      c.strokeStyle = "#6b4a2b"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx - 14, by - 1); c.lineTo(cx - 4, by - 4); c.stroke(); // the fleshing beam
      for (let i = 0; i < 3; i++) { const k = (t * 0.25 + i / 3) % 1; c.fillStyle = `rgba(200,200,200,${0.3 * (1 - k)})`; c.beginPath(); c.arc(cx + 9 + Math.sin(t + i) * 2, by - 24 - k * 12, 1.5 + k * 3, 0, 7); c.fill(); }
      return;
    }
    case "threshfloor": {
      // v0.148: a round of beaten clay, loose straw, a heap of clean grain and a flail; chaff drifting downwind when busy
      shadow(c, cx, by - 8, 15, 5);
      c.fillStyle = "#b39169"; c.beginPath(); c.ellipse(cx, by - 9, 14, 7, 0, 0, 7); c.fill();
      c.strokeStyle = "rgba(90,65,40,.35)"; c.lineWidth = 0.8; c.beginPath(); c.ellipse(cx, by - 9, 10, 5, 0, 0, 7); c.stroke();
      c.strokeStyle = "#e3cf8a"; c.lineWidth = 0.8;
      for (let i = 0; i < 16; i++) { const a = i * 2.1, r = 4 + (i * 5 % 8); const sx = cx + Math.cos(a) * r, sy = by - 9 + Math.sin(a) * r * 0.5; c.beginPath(); c.moveTo(sx - 2, sy); c.lineTo(sx + 2, sy - 0.6); c.stroke(); }
      c.fillStyle = "#c9a04a"; c.beginPath(); c.ellipse(cx + 5, by - 10, 4, 2.4, 0, Math.PI, 0); c.lineTo(cx + 9, by - 10); c.fill();
      c.fillStyle = "#d8b85a"; c.beginPath(); c.ellipse(cx - 9, by - 12, 4.5, 3, 0, 0, 7); c.fill(); // sheaves waiting
      c.strokeStyle = "#7a5634"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(cx - 3, by - 6); c.lineTo(cx + 3, by - 12); c.stroke();
      c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx + 3, by - 12); c.lineTo(cx + 6, by - 13.5); c.stroke(); // the swingle on its thong
      if (busy) for (let i = 0; i < 5; i++) { const k = (t * 0.5 + i / 5) % 1; c.fillStyle = `rgba(220,205,160,${0.7 * (1 - k)})`; c.fillRect(cx + 4 + k * 16, by - 14 - k * 6 + Math.sin(k * 9 + i) * 1.5, 1.4, 1); }
      return;
    }
    case "knapfloor": {
      // v0.146: a sitting stone, an anvil stone in a drift of grey chips, cores and a row of blades on a hide
      shadow(c, cx, by - 8, 14, 5);
      c.fillStyle = "#8a877f"; for (let i = 0; i < 26; i++) { const a = i * 2.39, r = 3 + (i * 7 % 11); c.fillRect(cx + Math.cos(a) * r - 1, by - 13 + Math.sin(a) * r * 0.45, 1.6, 1.1); }
      c.fillStyle = "#a8744a"; c.beginPath(); c.ellipse(cx - 9, by - 8, 6, 2.6, -0.1, 0, 7); c.fill();
      c.fillStyle = "#c9ccd4"; for (let i = 0; i < 4; i++) c.fillRect(cx - 12 + i * 2.3, by - 9.5, 1.1, 3);
      c.fillStyle = "#77706a"; c.beginPath(); c.ellipse(cx + 3, by - 15, 5, 3, 0, 0, 7); c.fill();
      c.fillStyle = "#8d8780"; c.beginPath(); c.ellipse(cx + 3, by - 16, 4, 2, 0, 0, 7); c.fill();
      c.fillStyle = "#6b6a73"; c.beginPath(); c.ellipse(cx + 3, by - 17.5, 2.2, 1.6, 0, 0, 7); c.fill();
      c.fillStyle = "#5c5146"; c.beginPath(); c.ellipse(cx + 12, by - 18, 3, 2, 0, 0, 7); c.fill();
      if (busy) for (let i = 0; i < 4; i++) { // chips flying off the blow
        const k = (t * 1.6 + i / 4) % 1;
        c.fillStyle = `rgba(200,200,205,${1 - k})`; c.fillRect(cx + 3 + (i - 1.5) * k * 8, by - 18 - Math.sin(k * Math.PI) * 6, 1.2, 1.2);
      }
      return;
    }
    case "clamp": {
      // a turf-covered mound of stacked wood, smouldering
      shadow(c, cx, by - 3, 15);
      c.fillStyle = "#5b4a33"; c.beginPath(); c.ellipse(cx, by - 5, 14, 11, 0, Math.PI, 0); c.lineTo(cx + 14, by - 3); c.lineTo(cx - 14, by - 3); c.fill();
      c.fillStyle = "#6f8a3e"; for (const [a, b] of [[-8, -10], [-2, -14], [5, -11], [9, -7], [-11, -6]]) { c.beginPath(); c.ellipse(cx + a, by + b, 3.2, 1.8, 0, 0, 7); c.fill(); }
      c.fillStyle = "#2a2220"; c.fillRect(cx - 2, by - 16, 4, 3);
      if (busy) for (let i = 0; i < 3; i++) {
        const k = (t * 0.6 + i / 3) % 1;
        c.fillStyle = `rgba(190,190,190,${0.35 * (1 - k)})`;
        c.beginPath(); c.arc(cx + Math.sin(t * 2 + i) * 3 + k * 4, by - 18 - k * 18, 2.5 + k * 4, 0, 7); c.fill();
      }
      return;
    }
    case "furnace":
      shadow(c, cx + 2, by - 3, 14, 5);
      // a stone bloomery: rough blocks, a tall stack and a glowing mouth
      c.fillStyle = "#6d6a66"; c.fillRect(x + 6, by - 20, w - 12, 17);
      c.fillStyle = "rgba(0,0,0,.16)"; c.fillRect(x + w - 12, by - 20, 6, 17);
      c.strokeStyle = "rgba(30,28,26,.35)"; c.lineWidth = 0.6;
      for (let r = 0; r < 4; r++) { const yy = by - 20 + r * 4.3; c.beginPath(); c.moveTo(x + 6, yy); c.lineTo(x + w - 6, yy); c.stroke(); for (let k = 0; k < 3; k++) { const xx = x + 9 + k * 6 + (r % 2) * 3; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + 4.3); c.stroke(); } }
      c.fillStyle = "#57534f"; c.fillRect(cx + 2, by - 40, 8, 22); c.fillStyle = "#47433f"; c.fillRect(cx + 7, by - 40, 3, 22); c.fillStyle = "#3a3734"; c.fillRect(cx + 1, by - 42, 10, 3);
      if (busy) { c.fillStyle = `rgba(255,${120 + Math.sin(t * 14) * 50},40,.8)`; c.fillRect(cx + 3, by - 43, 6, 1.5); }
      c.fillStyle = busy ? `rgb(255,${130 + Math.sin(t * 12) * 40},50)` : "#2a2420"; c.beginPath(); c.roundRect(x + 10, by - 13, 8, 7, [3, 3, 0, 0]); c.fill();
      if (busy) { const g = c.createRadialGradient(x + 14, by - 9, 0, x + 14, by - 9, 14); g.addColorStop(0, "rgba(255,140,50,.4)"); g.addColorStop(1, "rgba(255,140,50,0)"); c.fillStyle = g; c.fillRect(x, by - 23, 28, 23); }
      return;
    case "warehouse":
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#8a5a35"; c.fillRect(x + 4, by - 30, w - 8, 27);
      c.fillStyle = "#5e3a22"; c.beginPath(); c.moveTo(x, by - 28); c.lineTo(cx, by - 46); c.lineTo(x + w, by - 28); c.closePath(); c.fill();
      c.fillStyle = "rgba(0,0,0,.16)"; c.fillRect(x + w - 14, by - 30, 10, 27);
      c.strokeStyle = "rgba(40,24,12,.35)"; c.lineWidth = 0.7; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(x + 4 + i * ((w - 8) / 8), by - 30); c.lineTo(x + 4 + i * ((w - 8) / 8), by - 3); c.stroke(); } // planks
      c.fillStyle = "#4a2c18"; c.beginPath(); c.moveTo(cx, by - 46); c.lineTo(x + w, by - 28); c.lineTo(cx, by - 28); c.closePath(); c.fill();
      c.fillStyle = "#3a2618"; c.fillRect(cx - 9, by - 20, 18, 17);
      c.strokeStyle = "#e6e4dc"; c.lineWidth = 2; c.strokeRect(cx - 9, by - 20, 18, 17);
      c.beginPath(); c.moveTo(cx - 9, by - 20); c.lineTo(cx + 9, by - 3); c.moveTo(cx + 9, by - 20); c.lineTo(cx - 9, by - 3); c.stroke();
      // sacks and barrels by the door
      c.fillStyle = "#c8b08a"; c.beginPath(); c.ellipse(x + 10, by - 5, 3.5, 4, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 15, by - 4.5, 3, 3.5, 0, 0, 7); c.fill();
      c.fillStyle = "#7a5030"; c.beginPath(); c.roundRect(x + w - 14, by - 11, 6, 9, 2); c.fill(); c.fillStyle = "#4a4a50"; c.fillRect(x + w - 14, by - 9, 6, 0.8); c.fillRect(x + w - 14, by - 5, 6, 0.8);
      return;
    case "steelmill":
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#5b6270"; c.fillRect(x + 3, by - 30, w - 6, 27);
      c.fillStyle = "#475060"; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + 3 + i * 14.5, by - 30); c.lineTo(x + 3 + i * 14.5, by - 40); c.lineTo(x + 17 + i * 14.5, by - 30); c.fill(); }
      c.fillStyle = "#3a404c"; c.fillRect(x + w - 16, by - 58, 8, 30); c.fillRect(x + w - 28, by - 52, 7, 24);
      if (busy) { c.fillStyle = `rgba(255,140,50,${0.6 + Math.sin(t * 8) * 0.3})`; c.fillRect(x + 10, by - 16, 20, 8); }
      return;
    case "apartment":
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#7c8394"; c.fillRect(x + 8, by - 76, w - 16, 73);
      for (let r = 0; r < 8; r++) for (let k = 0; k < 4; k++) {
        const lit = Math.sin(r * 7.3 + k * 3.1 + Math.floor(t / 4)) > 0;
        c.fillStyle = lit ? "#ffd88a" : "#4a5060"; c.fillRect(x + 13 + k * 11, by - 71 + r * 8.5, 6, 5);
      }
      return;
    case "refinery":
      shadow(c, cx, by - 3, w / 2);
      for (const [a, r] of [[16, 11], [38, 9]]) { c.fillStyle = "#c8ccd4"; c.fillRect(x + a - r, by - 20, r * 2, 17); c.fillStyle = "#e0e3e8"; c.beginPath(); c.ellipse(x + a, by - 20, r, 4, 0, 0, 7); c.fill(); }
      c.fillStyle = "#6b7280"; c.fillRect(x + w - 12, by - 62, 5, 59);
      if (busy) { c.fillStyle = "#ffb347"; c.beginPath(); c.moveTo(x + w - 13, by - 62); c.quadraticCurveTo(x + w - 10 + Math.sin(t * 12) * 3, by - 78, x + w - 6, by - 62); c.fill(); }
      return;
    case "chipfab":
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#e6e8ee"; c.fillRect(x + 4, by - 28, w - 8, 25);
      c.fillStyle = "#5ac4b5"; c.fillRect(x + 4, by - 16, w - 8, 4);
      c.fillStyle = "#c2c7d2"; c.fillRect(x + 10, by - 36, 14, 8); c.fillRect(x + 32, by - 34, 10, 6);
      return;
    case "lab":
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#d9dce4"; c.fillRect(x + 6, by - 22, w - 12, 19);
      c.fillStyle = "#eef0f5"; c.beginPath(); c.arc(cx, by - 22, 16, Math.PI, 0); c.fill();
      c.strokeStyle = "#8a93a6"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, by - 38); c.lineTo(cx + 10, by - 52); c.stroke();
      circle(c, cx + 10, by - 52, 2.5 + Math.sin(t * 5) * 0.8, "#e9a23b");
      return;
    case "launchpad": {
      c.fillStyle = "#8d9099"; c.fillRect(x + 4, y + 10, w - 8, w - 12);
      c.strokeStyle = "#e9a23b"; c.lineWidth = 2; c.beginPath(); c.arc(cx, y + w / 2 + 4, w / 3, 0, 7); c.stroke();
      c.fillStyle = "#59606e"; c.fillRect(x + w - 20, y - 30, 7, w + 22);
      for (let i = 0; i < 6; i++) { c.strokeStyle = "#59606e"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + w - 20, y - 26 + i * 16); c.lineTo(x + w - 13, y - 18 + i * 16); c.stroke(); }
      if (extra.rocketReady) drawRocket(c, cx, y + w / 2 + 6, 1, 0, t);
      return;
    }
    // ----- the Moon -----
    case "lander": {
      shadow(c, cx, by - 4, w / 2);
      c.strokeStyle = "#b8bcc6"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(cx - 10, by - 20); c.lineTo(x + 6, by - 4); c.moveTo(cx + 10, by - 20); c.lineTo(x + w - 6, by - 4); c.stroke();
      c.fillStyle = "#d9b44a"; c.fillRect(cx - 14, by - 30, 28, 14);
      c.fillStyle = "#c8ccd4"; c.beginPath(); c.moveTo(cx - 10, by - 30); c.lineTo(cx - 7, by - 44); c.lineTo(cx + 7, by - 44); c.lineTo(cx + 10, by - 30); c.fill();
      c.fillStyle = "#2b2f38"; c.fillRect(cx - 4, by - 41, 8, 5);
      c.strokeStyle = "#e6e4dc"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + 8, by - 44); c.lineTo(cx + 8, by - 56); c.stroke();
      c.fillStyle = "#c0392b"; c.fillRect(cx + 8, by - 56, 9, 5); c.fillStyle = "#eef0f5"; c.fillRect(cx + 8, by - 53, 9, 2);
      return;
    }
    case "habitat": {
      shadow(c, cx, by - 3, w / 2);
      const g = c.createLinearGradient(x, by - 40, x + w, by);
      g.addColorStop(0, "#f2f3f6"); g.addColorStop(1, "#a7abb5");
      c.fillStyle = g; c.beginPath(); c.arc(cx, by - 6, w / 2 - 4, Math.PI, 0); c.fill();
      c.fillStyle = "#5c6270"; c.fillRect(x + 4, by - 7, w - 8, 4);
      c.fillStyle = "#ffd88a"; for (let i = 0; i < 3; i++) c.fillRect(cx - 14 + i * 12, by - 18, 5, 4);
      c.fillStyle = "#3b4150"; c.fillRect(cx - 4, by - 12, 8, 9);
      return;
    }
    case "o2plant": {
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#c8ccd4"; c.fillRect(x + 6, by - 24, w - 26, 21);
      for (const a of [w - 16, w - 8]) { c.fillStyle = "#7cc9d8"; c.beginPath(); c.roundRect(x + a - 5, by - 34, 10, 31, 5); c.fill(); }
      c.fillStyle = busy ? `rgb(255,${120 + Math.sin(t * 10) * 40},60)` : "#3a3f4a"; c.fillRect(x + 12, by - 16, 12, 6);
      if (busy) for (let i = 0; i < 3; i++) circle(c, x + w - 12, by - 38 - ((t + i / 3) % 1) * 14, 2, "rgba(124,201,216,.5)");
      return;
    }
    case "waterplant": {
      shadow(c, cx, by - 3, 13);
      c.fillStyle = "#c8ccd4"; c.fillRect(x + 6, by - 18, w - 12, 15);
      c.fillStyle = "#5a9de0"; c.beginPath(); c.arc(cx, by - 18, 9, Math.PI, 0); c.fill();
      if (busy) { c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.arc(cx - 3, by - 21 - Math.sin(t * 4) * 2, 2, 0, 7); c.fill(); }
      return;
    }
    case "moonlab": {
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#d9dce4"; c.fillRect(x + 6, by - 20, w - 12, 17);
      c.save(); c.translate(cx, by - 26); c.rotate(-0.6 + Math.sin(t * 0.2) * 0.3);
      c.fillStyle = "#eef0f5"; c.beginPath(); c.ellipse(0, 0, 18, 7, 0, Math.PI, 0); c.fill();
      c.strokeStyle = "#8a93a6"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -12); c.stroke();
      c.restore();
      return;
    }
    case "stockpile": {
      // a marked patch with stakes, a log stack and a few sacks
      c.fillStyle = "rgba(120,96,60,.45)"; c.fillRect(x + 2, y + 6, w - 4, w - 8);
      c.strokeStyle = "#6b4c2c"; c.lineWidth = 1.5; for (const [px, py] of [[x + 3, y + 7], [x + w - 3, y + 7], [x + 3, by - 3], [x + w - 3, by - 3]]) { c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - 6); c.stroke(); }
      c.fillStyle = "#8f6840"; for (let i = 0; i < 3; i++) circle(c, x + 9 + i * 5, by - 9, 2.6, "#8f6840");
      circle(c, x + 11.5, by - 13, 2.6, "#a8743f"); circle(c, x + 16.5, by - 13, 2.6, "#a8743f");
      c.fillStyle = "#c9b48a"; c.beginPath(); c.ellipse(x + w - 9, by - 9, 4, 5, 0, 0, 7); c.fill();
      return;
    }
    case "moonwarehouse": {
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#9a9aa2"; c.beginPath(); c.ellipse(cx, by - 8, w / 2 - 4, 14, 0, Math.PI, 0); c.fill();
      c.fillStyle = "#7d7d86"; c.fillRect(x + 4, by - 9, w - 8, 6);
      c.fillStyle = "#3d4250"; c.fillRect(cx - 6, by - 16, 12, 10);
      c.fillStyle = "#e9a23b"; c.fillRect(cx - 6, by - 17, 12, 2);
      return;
    }
    case "naturalist": {
      shadow(c, cx, by - 4, 14);
      c.fillStyle = "#7d6a4a"; c.fillRect(x + 6, by - 15, w - 12, 12);
      c.fillStyle = "#5f8f5a"; c.beginPath(); c.moveTo(x + 2, by - 13); c.lineTo(cx, by - 30); c.lineTo(x + w - 2, by - 13); c.closePath(); c.fill();
      c.fillStyle = "#4b7547"; c.beginPath(); c.moveTo(cx, by - 30); c.lineTo(x + w - 2, by - 13); c.lineTo(cx + 3, by - 13); c.closePath(); c.fill();
      // a table of samples out front
      c.fillStyle = "#6b4c2c"; c.fillRect(x + w - 13, by - 6, 10, 2);
      for (let i = 0; i < 3; i++) circle(c, x + w - 11 + i * 3.5, by - 7.5, 1.4, ["#7a3b33", "#e8e6df", "#2f8f5b"][i]);
      c.fillStyle = busy ? "#ffd88a" : "#3a2a1a"; c.fillRect(x + 9, by - 11, 5, 5);
      return;
    }
    case "rootcellar": {
      shadow(c, cx, by - 3, 14);
      c.fillStyle = "#6f8a4a"; c.beginPath(); c.ellipse(cx, by - 8, 14, 9, 0, Math.PI, 0); c.fill();
      c.fillStyle = "#8a8a84"; c.beginPath(); c.arc(cx, by - 4, 7, Math.PI, 0); c.fill();
      c.fillStyle = "#3a2a1a"; c.beginPath(); c.arc(cx, by - 4, 4.5, Math.PI, 0); c.fill();
      return;
    }
    case "moonreactor": { // v0.66: a reactor buried under a regolith berm, a mast of radiator fins glowing faintly
      shadow(c, cx, by - 3, w / 2);
      c.fillStyle = "#8a8a90"; c.beginPath(); c.ellipse(cx, by - 6, w * 0.42, 7, 0, Math.PI, 0); c.fill();
      c.fillStyle = "#6e6e74"; c.beginPath(); c.ellipse(cx + 3, by - 6, w * 0.3, 5, 0, Math.PI, 0); c.fill();
      c.fillStyle = "#c9ccd2"; c.fillRect(cx - 1.5, by - 30, 3, 22);
      for (let k = 0; k < 4; k++) { const yy = by - 28 + k * 5; c.fillStyle = "#dfe2e8"; c.fillRect(cx - 9, yy, 7, 3); c.fillRect(cx + 2, yy, 7, 3); c.fillStyle = `rgba(255,140,80,${0.15 + 0.1 * Math.sin(t * 0.8 + k)})`; c.fillRect(cx - 9, yy + 2, 18, 1); }
      c.fillStyle = "#e9a23b"; c.fillRect(cx - 4, by - 9, 8, 2); // the trefoil-yellow hatch
      return;
    }
    case "solarfarm": {
      for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) {
        const px = x + 5 + k * 19, py = y + 10 + r * 26;
        c.strokeStyle = "#8a8f99"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px + 7, py + 12); c.lineTo(px + 7, py + 18); c.stroke();
        c.fillStyle = "#24407a"; c.beginPath(); c.moveTo(px, py + 12); c.lineTo(px + 3, py); c.lineTo(px + 17, py); c.lineTo(px + 14, py + 12); c.closePath(); c.fill();
        c.strokeStyle = "rgba(160,200,255,.5)"; c.lineWidth = 0.7; c.beginPath(); c.moveTo(px + 8.5, py); c.lineTo(px + 7, py + 12); c.moveTo(px + 1.5, py + 6); c.lineTo(px + 15.5, py + 6); c.stroke();
      }
      return;
    }
  }
}

export function drawRocket(c: C, x: number, y: number, scale: number, thrust: number, t: number) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  if (thrust > 0) {
    const h = 18 + thrust * 30 + Math.sin(t * 40) * 4;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#fff3c4"); g.addColorStop(0.4, "#ffb347"); g.addColorStop(1, "rgba(233,90,40,0)");
    c.fillStyle = g; c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(0, h * 1.2, 6, 0); c.fill();
  }
  c.fillStyle = "#eef0f5"; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-6, -40); c.quadraticCurveTo(0, -60, 6, -40); c.lineTo(6, 0); c.closePath(); c.fill();
  c.fillStyle = "#c0392b"; c.beginPath(); c.moveTo(-6, -2); c.lineTo(-12, 4); c.lineTo(-6, -14); c.fill(); c.beginPath(); c.moveTo(6, -2); c.lineTo(12, 4); c.lineTo(6, -14); c.fill();
  circle(c, 0, -32, 2.5, "#5ab4dd");
  c.restore();
}

// ---------- people ----------
/** v0.111: what a worker carries for their job */
export type Tool = "axe" | "pick" | "spear" | "rod" | "hoe" | "spade" | "hammer" | "poker" | "blowpipe" | "book" | "crook" | "saw" | "spanner" | "basket" | "none";
export interface GuyLook { shirt: string; skin: string; hair: string; walking: boolean; working: boolean; anim: number; facing: number; carry?: string; tool?: Tool; /** v0.111: what the tool heads are made of: stone, bronze, iron or steel */ metal?: string; isPlayer?: boolean; selected?: boolean; sitting?: boolean; suit?: boolean;
  /** v0.52: what they wear: a hide wrap, a linen tunic, or shirt and trousers; furs over it in winter */
  garb?: "hide" | "linen" | "modern"; furs?: boolean }

export function drawGuy(c: C, x: number, y: number, g: GuyLook) {
  if (g.selected) { c.strokeStyle = "#e9a23b"; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, 9, 3.6, 0, 0, 7); c.stroke(); }
  shadow(c, x, y, 6, 2.2);
  const step = g.walking ? Math.sin(g.anim * 13) : 0;
  // a chop is a slow lift and a fast strike; walking bobs with each step; standing still, people breathe
  const ph = (g.anim * 1.5) % 1, chop = ph < 0.72 ? -ph / 0.72 : -1 + ((ph - 0.72) / 0.28) * 2;
  const bob = g.walking ? Math.abs(step) * 1.3 : g.working ? (ph > 0.72 ? (ph - 0.72) * 3 : 0) : Math.sin(g.anim * 2.2) * 0.35 + 0.35;
  const top = y - bob;
  // legs, trousers and shoes
  c.lineCap = "round";
  if (g.sitting) { c.strokeStyle = "#3b3530"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - 2, top - 5); c.lineTo(x + 3 * g.facing, top - 3); c.moveTo(x + 1, top - 5); c.lineTo(x + 5 * g.facing, top - 3); c.stroke(); }
  else {
    const l = x - 1.5 + step * 2.5, r = x + 1.5 - step * 2.5;
    const old = g.garb === "hide" || g.garb === "linen";
    c.strokeStyle = old ? g.skin : "#3b3530"; c.lineWidth = old ? 1.9 : 2.3; c.beginPath(); c.moveTo(x - 1.5, top - 7); c.lineTo(l, top - 1.2); c.moveTo(x + 1.5, top - 7); c.lineTo(r, top - 1.2); c.stroke();
    c.fillStyle = old ? "#6e5236" : "#231d18"; c.fillRect(l - 1.2 + g.facing * 0.4, top - 1.6, 2.6, 1.4); c.fillRect(r - 1.2 + g.facing * 0.4, top - 1.6, 2.6, 1.4); // shoes, or hide wraps
  }
  const body = g.sitting ? top - 3 : top;
  // shirt, lit from the upper left, with a belt
  const lean = g.walking ? g.facing * 0.6 : 0;
  if (g.garb === "hide") { // a hide wrap over one shoulder, ragged at the hem; the job shows as a cord at the waist
    c.fillStyle = "#9a7048"; c.beginPath(); c.moveTo(x - 4 + lean, body - 14); c.lineTo(x + 3 + lean, body - 15.5); c.lineTo(x + 4 + lean, body - 5);
    for (let k = 0; k < 4; k++) c.lineTo(x + 4 - (k + 1) * 2 + lean, body - (k % 2 ? 4 : 5.5));
    c.closePath(); c.fill();
    c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(x + 1.5 + lean, body - 14, 2, 8);
    c.fillStyle = "rgba(255,240,210,.2)"; c.fillRect(x - 3 + lean, body - 13, 1, 1); c.fillRect(x - 1 + lean, body - 10, 1, 1); // the hair side of the skin
    c.fillStyle = g.shirt; c.fillRect(x - 4 + lean, body - 8, 8, 1.2);
  } else if (g.garb === "linen") { // an undyed linen tunic to the knee, belted in the job's colour
    c.fillStyle = "#e4d9bf"; c.beginPath(); c.roundRect(x - 4 + lean, body - 15, 8, 11, 2.5); c.fill();
    c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(x + 1.5 + lean, body - 14, 2, 9.5);
    c.fillStyle = g.shirt; c.fillRect(x - 4 + lean, body - 8.6, 8, 1.6);
  } else {
    c.fillStyle = g.shirt; c.beginPath(); c.roundRect(x - 4 + lean, body - 15, 8, 9, 2.5); c.fill();
    c.fillStyle = "rgba(255,255,255,.18)"; c.beginPath(); c.roundRect(x - 3.4 + lean, body - 14.4, 3, 6, 1.5); c.fill();
    c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(x + 1.5 + lean, body - 14, 2, 7.5);
    c.fillStyle = "#4a3a2a"; c.fillRect(x - 4 + lean, body - 7.6, 8, 1.3);
  }
  if (g.furs && !g.suit) { // a fur cloak over the shoulders in winter
    c.fillStyle = "#7a5a3a"; c.beginPath(); c.moveTo(x - 5 + lean, body - 15); c.quadraticCurveTo(x + lean, body - 17.5, x + 5 + lean, body - 15); c.lineTo(x + 5.5 + lean, body - 8); c.lineTo(x - 5.5 + lean, body - 8); c.closePath(); c.fill();
    c.fillStyle = "#c8b49a"; c.beginPath(); c.ellipse(x + lean, body - 15.5, 4.6, 1.6, 0, 0, 7); c.fill(); // pale fur at the collar
  }
  // arms + tool
  const swing = g.working ? (g.tool === "axe" || g.tool === "pick" || g.tool === "hammer" || g.tool === "hoe" || g.tool === "spade" ? chop : g.tool === "book" || g.tool === "crook" || g.tool === "poker" || g.tool === "blowpipe" ? Math.sin(g.anim * 2) * 0.15 : Math.sin(g.anim * 9)) : g.walking ? -step * 0.5 : 0;
  c.save(); c.translate(x + 2.5 * g.facing, body - 13); c.rotate(g.facing * (0.4 + swing * 0.9));
  c.strokeStyle = g.skin; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 6); c.stroke();
  if (g.tool === "spear") { // a long spear with a flint point
    c.strokeStyle = "#6b4a2b"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -13); c.stroke();
    c.fillStyle = "#3a3a40"; c.beginPath(); c.moveTo(-1.2, -13); c.lineTo(0, -17); c.lineTo(1.2, -13); c.closePath(); c.fill();
  } else if (g.tool === "rod") { // a rod with a line hanging from its tip
    c.strokeStyle = "#7a5a34"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 6); c.lineTo(6 * g.facing, -10); c.stroke();
    c.strokeStyle = "rgba(230,230,230,.6)"; c.lineWidth = 0.5; c.beginPath(); c.moveTo(6 * g.facing, -10); c.lineTo(8 * g.facing, 2); c.stroke();
  }
  const head = g.metal ?? "#b8bcc6", haft = "#6b4a2b";
  if (g.tool === "axe" || g.tool === "pick") {
    c.strokeStyle = haft; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -4); c.stroke();
    c.strokeStyle = head; c.lineWidth = 2; c.beginPath();
    if (g.tool === "axe") { c.moveTo(0, -4); c.lineTo(3 * g.facing, -2); } else { c.moveTo(-3, -4); c.quadraticCurveTo(0, -6, 3, -4); }
    c.stroke();
  } else if (g.tool === "hoe" || g.tool === "spade") { // a long handle; a blade across it, or a spade's flat blade at the foot
    c.strokeStyle = haft; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, -6); c.lineTo(0, 10); c.stroke();
    c.fillStyle = head;
    if (g.tool === "hoe") c.fillRect(-0.5 + (g.facing > 0 ? 0 : -3), 9, 3.5, 2); else c.fillRect(-1.6, 9, 3.2, 4);
  } else if (g.tool === "hammer") {
    c.strokeStyle = haft; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -1); c.stroke();
    c.fillStyle = head; c.fillRect(-2.2, -3, 4.4, 2.4);
  } else if (g.tool === "poker" || g.tool === "blowpipe") { // a long iron bar into the fire, or a glass-blower's pipe with a glowing gather
    c.strokeStyle = g.tool === "poker" ? "#4a4a50" : "#7a7a80"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 6); c.lineTo(9 * g.facing, 10); c.stroke();
    c.fillStyle = g.tool === "poker" ? "rgba(255,140,50,.9)" : "rgba(255,190,90,.95)"; c.beginPath(); c.arc(9.5 * g.facing, 10.2, g.tool === "poker" ? 0.9 : 1.6, 0, 7); c.fill();
  } else if (g.tool === "spanner") {
    c.strokeStyle = "#9aa0a8"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, 1); c.stroke();
    c.strokeStyle = "#9aa0a8"; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 1.4, Math.PI * 0.2, Math.PI * 1.8); c.stroke();
  } else if (g.tool === "saw") { // a long two-handed ice saw, teeth down
    c.strokeStyle = haft; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1.5, 6); c.lineTo(1.5, 6); c.stroke();
    c.fillStyle = "#c8ccd6"; c.fillRect(-1, 6, 2.4, 10); c.fillStyle = "#5a5e66"; for (let k = 0; k < 5; k++) c.fillRect(1.1, 7 + k * 2, 0.8, 0.8); // the blade and its teeth
  } else if (g.tool === "crook") { // a herder's staff with a hook
    c.strokeStyle = "#7a5a34"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, 9); c.lineTo(0, -12); c.arc(1.6 * g.facing, -12, 1.6, Math.PI, g.facing > 0 ? Math.PI * 2.1 : -0.1, g.facing < 0); c.stroke();
  }
  if (g.tool === "basket" && !g.carry) { c.fillStyle = "#b08a4a"; c.beginPath(); c.roundRect(-2.5, 5, 5, 3.5, 1); c.fill(); c.strokeStyle = "#8a6a34"; c.lineWidth = 0.6; c.beginPath(); c.arc(0, 5, 2, Math.PI, 0); c.stroke(); }
  c.restore();
  if (g.tool === "book") { // a book or scroll held open in front, a page turning now and then
    const bx = x + 3 * g.facing, byy = body - 9;
    c.fillStyle = "#6a3a2a"; c.fillRect(bx - 3, byy - 1, 6, 4); c.fillStyle = "#efe6cf"; c.fillRect(bx - 2.6, byy - 1.6, 2.4, 3.6); c.fillRect(bx + 0.2, byy - 1.6, 2.4, 3.6);
    if (g.working && Math.sin(g.anim * 0.7) > 0.97) { c.fillStyle = "#fff8e6"; c.fillRect(bx - 0.4, byy - 2.6, 1.6, 3.6); }
  }
  c.strokeStyle = g.skin; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 2.5 * g.facing, body - 13); c.lineTo(x - 3 * g.facing - swing * 1.5, body - 8); c.stroke();
  // head
  if (g.suit) { // helmet with a gold visor; the shirt colour shows as a stripe
    circle(c, x, body - 19, 4.6, "#eef0f5");
    c.fillStyle = "#d9a83a"; c.beginPath(); c.ellipse(x + 1.2 * g.facing, body - 19, 2.8, 2.2, 0, 0, 7); c.fill();
    c.fillStyle = "#cfd3dc"; c.fillRect(x - 4 - 3 * g.facing, body - 16, 3, 7);
  } else {
    circle(c, x + lean, body - 19, 3.6, g.skin);
    c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.arc(x + lean, body - 19, 3.6, -0.6, 1.6); c.fill();
    c.fillStyle = g.furs ? "#7a5a3a" : g.hair; c.beginPath(); c.arc(x + lean, body - 20, g.furs ? 4.3 : 3.7, Math.PI * (g.furs ? 0.9 : 1.05), Math.PI * (g.furs ? 2.1 : 1.95)); c.fill();
    if (g.furs) { c.strokeStyle = "#c8b49a"; c.lineWidth = 1; c.beginPath(); c.arc(x + lean, body - 19.5, 4, Math.PI * 1.0, Math.PI * 2.0); c.stroke(); }
    c.fillRect(x + lean - 3.5 * g.facing - (g.facing > 0 ? 0 : 1.2), body - 21, 1.2, 3); // hair at the back of the head
    c.fillStyle = "#1a1612"; c.fillRect(x + lean + 1.6 * g.facing - 0.5, body - 19.6, 1, 1); // an eye
  }
  // wood chips fly at the strike
  if (g.working && g.tool === "axe" && ph > 0.9) { c.fillStyle = "#c9a26a"; for (let i = 0; i < 3; i++) c.fillRect(x + (8 + i * 2 + (ph - 0.9) * 40) * g.facing, body - 8 - i * 2 - (ph - 0.9) * 30 + i, 1.4, 1.4); }
  if (g.working && g.tool === "hammer" && ph > 0.92) { c.fillStyle = "#ffd070"; for (let i = 0; i < 4; i++) c.fillRect(x + (7 + i * 1.5) * g.facing, body - 3 - i * 1.6, 1, 1); } // sparks
  if (g.working && (g.tool === "hoe" || g.tool === "spade") && ph > 0.9) { c.fillStyle = "#6a4a2a"; for (let i = 0; i < 3; i++) c.fillRect(x + (7 + i * 2) * g.facing, body - 1 - i * 1.5, 1.4, 1.4); } // clods
  if (g.working && g.tool === "pick" && ph > 0.9) { c.fillStyle = "#d8d4c8"; for (let i = 0; i < 3; i++) c.fillRect(x + (8 + i * 2 + (ph - 0.9) * 30) * g.facing, body - 4 - i * 2 - (ph - 0.9) * 25, 1.2, 1.2); }
  if (g.carry) { c.fillStyle = g.carry; c.beginPath(); c.roundRect(x - 4 - 3 * g.facing, body - 17, 6, 7, 1.5); c.fill(); c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 1; c.stroke(); }
  if (g.isPlayer) { // a little banner so you can always spot yourself
    c.fillStyle = "#e9a23b"; c.beginPath(); c.moveTo(x - 3.5, body - 28); c.lineTo(x + 3.5, body - 28); c.lineTo(x, body - 24); c.closePath(); c.fill();
  }
}

/** A handcart or an ox cart with its load, drawn ahead of the person pushing or leading it. */
export function drawCart(c: C, x: number, y: number, facing: number, kind: string, load: string | undefined, anim: number, moving: boolean) {
  const f = facing, roll = moving ? anim * 8 : 0;
  const wheel = (wx: number, wy: number, r: number) => {
    c.strokeStyle = "#4a3624"; c.lineWidth = 1.4; c.beginPath(); c.arc(wx, wy, r, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(wx + Math.cos(roll) * r, wy + Math.sin(roll) * r); c.lineTo(wx - Math.cos(roll) * r, wy - Math.sin(roll) * r); c.stroke();
  };
  const disc = (wx: number, wy: number, r: number) => { c.fillStyle = "#26262a"; c.beginPath(); c.arc(wx, wy, r, 0, 7); c.fill(); c.fillStyle = "#8a8a90"; c.beginPath(); c.arc(wx, wy, r * 0.4, 0, 7); c.fill(); };
  if (kind === "lorry") {
    // cab in front, bed behind, the driver inside
    const cx = x + 4 * f;
    shadow(c, cx, y, 16, 3);
    c.fillStyle = "#3d5a7a"; c.fillRect(cx + (f > 0 ? 6 : -16), y - 17, 10, 11); // cab
    c.fillStyle = "#bcd8ec"; c.fillRect(cx + (f > 0 ? 11 : -15), y - 15, 4, 4); // windscreen
    c.fillStyle = "#6a5440"; c.fillRect(cx - (f > 0 ? 16 : -6), y - 12, 22, 6); // bed
    if (load) { c.fillStyle = load; c.beginPath(); c.roundRect(cx - (f > 0 ? 15 : -7), y - 17, 20, 6, 2); c.fill(); }
    disc(cx - 9 * f, y - 4, 3.5); disc(cx + 10 * f, y - 4, 3.5);
    return;
  }
  if (kind === "narrowboat") {
    // a long black-and-red boat with its cargo under sheets, the horse on the towpath ahead
    const bx = x - 4 * f, hx = x + 22 * f, step = moving ? Math.sin(anim * 6) : 0;
    c.fillStyle = "rgba(20,40,60,.35)"; c.beginPath(); c.ellipse(bx, y + 1, 18, 3, 0, 0, 7); c.fill();
    c.fillStyle = "#1e1e22"; c.beginPath(); c.moveTo(bx - 17, y - 6); c.lineTo(bx + 15, y - 6); c.lineTo(bx + 18 * Math.sign(f || 1), y - 3); c.lineTo(bx + 15, y); c.lineTo(bx - 17, y); c.closePath(); c.fill();
    c.fillStyle = "#a8302a"; c.fillRect(bx - 17, y - 6, 32, 1.5);
    c.fillStyle = load ?? "#6a6050"; c.beginPath(); c.roundRect(bx - 13, y - 10, 22, 5, 2); c.fill();
    c.fillStyle = "#2e4a3a"; c.fillRect(bx - (f > 0 ? 17 : -11), y - 12, 6, 6); // the cabin at the stern
    c.strokeStyle = "#c9b48a"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(bx + 6 * f, y - 9); c.lineTo(hx - 6 * f, y - 16); c.stroke(); // tow line
    c.strokeStyle = "#5a4232"; c.lineWidth = 2;
    for (const lx of [-5, -2, 3, 6]) { c.beginPath(); c.moveTo(hx + lx, y - 14); c.lineTo(hx + lx + (lx < 0 ? step : -step) * 1.5, y - 7); c.stroke(); }
    c.fillStyle = "#6e4a30"; c.beginPath(); c.ellipse(hx, y - 17, 8, 4.5, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(hx + 8 * f, y - 20, 3, 2.4, 0, 0, 7); c.fill();
    return;
  }
  if (kind === "steam_loco" || kind === "diesel_loco" || kind === "wagonway") {
    // the engine (or horse) ahead, a wagon behind
    const wx = x - 6 * f, ex = x + 14 * f;
    shadow(c, x + 4 * f, y, 22, 3);
    c.fillStyle = "#5a4a3a"; c.fillRect(wx - 9, y - 12, 18, 7); // wagon
    if (load) { c.fillStyle = load; c.beginPath(); c.roundRect(wx - 8, y - 16, 16, 5, 2); c.fill(); }
    wheel(wx - 5, y - 4, 3); wheel(wx + 5, y - 4, 3);
    if (kind === "wagonway") {
      const step = moving ? Math.sin(anim * 7) : 0;
      c.strokeStyle = "#5a4232"; c.lineWidth = 2;
      for (const lx of [-5, -2, 3, 6]) { c.beginPath(); c.moveTo(ex + lx, y - 8); c.lineTo(ex + lx + (lx < 0 ? step : -step) * 1.5, y - 1); c.stroke(); }
      c.fillStyle = "#6e4a30"; c.beginPath(); c.ellipse(ex, y - 11, 8, 4.5, 0, 0, 7); c.fill();
      c.beginPath(); c.ellipse(ex + 8 * f, y - 14, 3, 2.4, 0, 0, 7); c.fill();
      return;
    }
    if (kind === "steam_loco") {
      c.fillStyle = "#2a2c30"; c.fillRect(ex - 10, y - 15, 16, 9); // boiler
      c.fillStyle = "#3a3d44"; c.fillRect(ex - (f > 0 ? 12 : -6), y - 20, 6, 14); // cab
      c.fillStyle = "#1e1e22"; c.fillRect(ex + 3 * f - 1.5, y - 21, 3, 6); // chimney
      if (moving) for (let i = 0; i < 3; i++) { const k = (anim * 0.9 + i / 3) % 1; c.fillStyle = `rgba(220,220,225,${0.5 * (1 - k)})`; c.beginPath(); c.arc(ex + 3 * f - k * 8 * f, y - 23 - k * 8, 2 + k * 3, 0, 7); c.fill(); }
      c.fillStyle = "#b8402a"; c.fillRect(ex - 10, y - 7, 16, 2);
    } else {
      c.fillStyle = "#c8a032"; c.fillRect(ex - 11, y - 17, 20, 11); // hood
      c.fillStyle = "#2a2c30"; c.fillRect(ex - 11, y - 9, 20, 2);
      c.fillStyle = "#bcd8ec"; c.fillRect(ex + (f > 0 ? 3 : -8), y - 15, 4, 3);
    }
    disc(ex - 6, y - 4, 3); disc(ex + 4, y - 4, 3);
    return;
  }
  load = load ?? "#ccc";
  if (kind === "handcart") {
    const cx = x + 10 * f;
    shadow(c, cx, y, 7, 2.2);
    c.strokeStyle = "#6b4a2b"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + 3 * f, y - 9); c.lineTo(cx - 4 * f, y - 7); c.stroke();
    c.fillStyle = "#8a6440"; c.fillRect(cx - 6, y - 10, 12, 5);
    c.fillStyle = load; c.beginPath(); c.roundRect(cx - 5, y - 14, 10, 5, 2); c.fill();
    wheel(cx, y - 3, 3);
    return;
  }
  // ox cart: the ox walks ahead, the cart between it and the driver
  const cx = x + 11 * f, ox = x + 25 * f, step = moving ? Math.sin(anim * 7) : 0;
  shadow(c, cx, y, 9, 2.6); shadow(c, ox, y, 9, 2.6);
  c.fillStyle = "#8a6440"; c.fillRect(cx - 8, y - 12, 16, 6);
  c.fillStyle = load; c.beginPath(); c.roundRect(cx - 7, y - 17, 14, 6, 2); c.fill();
  wheel(cx - 4, y - 4, 4); wheel(cx + 4, y - 4, 4);
  c.strokeStyle = "#6b4a2b"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx + 8 * f, y - 9); c.lineTo(ox - 6 * f, y - 10); c.stroke();
  c.strokeStyle = "#5a4232"; c.lineWidth = 2;
  for (const lx of [-5, -2, 3, 6]) { c.beginPath(); c.moveTo(ox + lx, y - 8); c.lineTo(ox + lx + (lx < 0 ? step : -step) * 1.5, y - 1); c.stroke(); }
  c.fillStyle = "#8b6a4f"; c.beginPath(); c.ellipse(ox, y - 11, 8, 4.5, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(ox + 8 * f, y - 13, 3.2, 2.6, 0, 0, 7); c.fill();
  c.strokeStyle = "#e9e1cf"; c.lineWidth = 1; c.beginPath(); c.moveTo(ox + 7 * f, y - 15); c.lineTo(ox + 5 * f, y - 18); c.moveTo(ox + 9 * f, y - 15); c.lineTo(ox + 11 * f, y - 18); c.stroke();
}

export const RESOURCE_COLOR: Record<string, string> = {
  scrapers: "#b8a890", tetroxide: "#c86a3a", germanium: "#9aa0a8", brushes: "#4a4a50", catalyst: "#d8c8a0", whetstones: "#8a8478", nutrients: "#a8d88a", masers: "#7ab8e0", bondwire: "#d0d4d8", insulators: "#e8e4dc", chronometers: "#c8b070", regulators: "#a07848", tablets: "#c8a050", canoes: "#7a5a38", harpoons: "#e0d4b8", laserterms: "#5ac8a0", sepbolts: "#8a8f98", filterbeds: "#3a4a5a", laserrods: "#c83a50", fluorspar: "#9a7ac8", alfluoride: "#e8e8f0", objectives: "#a8c8d0", airpumps: "#b88a50", armillaries: "#c08a3a", yokes: "#9a7448", billets: "#c8b48a", icebits: "#a8c8d8", pumpparts: "#9098a0", magnetrons: "#b87333", cells: "#4a7ab0", conebits: "#5a5e66", thermometers: "#c0b8a0", specula: "#d8d4c8", thatch: "#c8a858", fishtraps: "#9a8050", dustscreens: "#b0c8d8", liners: "#c87a4a", xraytubes: "#a8d0e0", davylamps: "#d4b45a", crucibles: "#b8784a", hurdles: "#8a7448", roverparts: "#c8c0a8", gyros: "#c0c8d0", radios: "#8a6a4a", cans: "#b8bcc0", glassware: "#cfeff0", snowshoes: "#a8885a", composite: "#d8e0c8", fibre: "#bfefff", dyes: "#8a3aa8", barite: "#e4e0d8", mud: "#7a6a58", saltpetre: "#f0f0e8", powder: "#2a2a2a", leafhay: "#7a8a3a", hydrazine: "#d8e8f0", cards: "#e8dcb0", electrodes: "#6c7480", creosote: "#3a2414", calamine: "#c9b9a0", brass: "#c9a440", instruments: "#d4b45a", washedcoal: "#2e3036", limeputty: "#f2efe4", sulfur: "#e8d23a", phenolic: "#8a4a24", roughouts: "#8d8678", lenses: "#bfe6f0", plates: "#3a3f48", anodes: "#25272b", suits: "#f2f2ee", pemmican: "#7a4a32", floorstone: "#2c2f36", belting: "#3d3530", containers: "#b5532f", typemetal: "#8a8e96", pvcells: "#27346a", soap: "#e8dcb8", bulbs: "#f4eeb0", toolbits: "#5d6670", ink: "#15151a", groundaxes: "#5e6b5a", silver: "#dfe3ea", litharge: "#d89a3a", argon: "#b4a0e6", brine: "#cfe4ea", hydrogen: "#e6f0ff", wafers: "#9aa6c8",
  honey: "#e0a020", nuts: "#9a6a3a", wax: "#efd27a", cane: "#9ab84a", sugar: "#f4f0e6", uraniumore: "#3a3a32", yellowcake: "#e8c020", fuelrods: "#9aa4ad", spentfuel: "#6ac0e8",
  sticks: "#8f6840", stones: "#8a8c91", fiber: "#b9c46a", food: "#d8394f", wood: "#a8743f", clay: "#b9764a",
  ore: "#d27a3a", coal: "#24252a", oil: "#121216", knowledge: "#9db3ff", bricks: "#b5523c", metal: "#b8bcc6",
  tubes: "#e8c070", bauxite: "#b5603a", alumina: "#f2f0ea", aluminium: "#c9d1d9", titanium: "#8f99a6", silicon: "#6a7380", polysilicon: "#9aa8c0", hides: "#a8744a", leather: "#7a4a26", rubber: "#3a3a36", pots: "#c07a4a", thomasmeal: "#4a4a52", texts: "#e8dcb0", cloth: "#e6dcc3", steel: "#7d8796", fuel: "#e9733b", plastic: "#e6e8ee", chips: "#5ac4b5", parts: "#eef0f5",
  regolith: "#a4a4ab", ice: "#a0d7f0", oxygen: "#7cc9d8", water: "#5a9de0", helium3: "#d9b8ff",
  copperore: "#3f9e7a", tinore: "#3a302c", leadore: "#6c7480",
  rafts: "#7a5a36", bedding: "#9aa86a", raincapes: "#b7a46a", poison: "#5a7a3a", firedrills: "#8a6a44", sinew: "#d8c9a4", fat: "#efe2c0", birchtar: "#1d1712", ochre: "#a8452c", charcoal: "#2a2726", copper: "#c8743a", tin: "#c9ccd1", bronze: "#b08d57", lead: "#5d6470", slag: "#3d3f3a", cores: "#6b6a73", blanks: "#9aa0ad", stonetools: "#c4b59a", debitage: "#8a877f", axes: "#9a7650", points: "#b8b2a6", sheaves: "#d8b85a", straw: "#e3cf8a", chaff: "#c9b98e", skins: "#c9a27a", hideglue: "#b48a3a", clothing: "#8e6a48", claybody: "#9a6a4a", greenware: "#b98f6e", wasters: "#a5603e", drymeat: "#8a3f2a", cheese: "#e6c35c", hay: "#b9b05a", flaxstraw: "#b8a46a", line: "#e2d8b8", tow: "#c8bb94", shives: "#a99a78", yarn: "#efe6cf", cord: "#a88a5a", baskets: "#c49a5a", snares: "#8a6a44", nets: "#9c8a6a", spears: "#9a7444", darts: "#b08a58", bows: "#7a5230", arrows: "#c2a06a", bone: "#e8e0cc", bonetools: "#f1ead8", waterskins: "#9a6e44", firekits: "#c4a04a", sickles: "#b9a27a", manure: "#5a4630", metaltools: "#8a8f96",
};

/** Wildlife: a red deer, a brown hare, a butterfly. x, y = where it stands. */
export function drawCritter(c: C, kind: string, x: number, y: number, f: number, moving: boolean, t: number, seed = 0) {
  if (kind === "butterfly") {
    const fy = y - 10 - Math.sin(t * 3) * 3, flap = Math.abs(Math.sin(t * 18));
    c.fillStyle = "rgba(0,0,0,.12)"; c.beginPath(); c.ellipse(x, y, 2, 0.8, 0, 0, 7); c.fill();
    const col = ["#f2c14e", "#e8eef5", "#e07a3a", "#7ab0e0"][Math.floor(seed * 4) % 4];
    c.fillStyle = col;
    c.beginPath(); c.ellipse(x - 1.6 * flap, fy, 1.8 * flap + 0.3, 1.5, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(x + 1.6 * flap, fy, 1.8 * flap + 0.3, 1.5, 0, 0, 7); c.fill();
    c.fillStyle = "#2a2420"; c.fillRect(x - 0.4, fy - 1.5, 0.8, 3);
    return;
  }
  if (kind === "duck") { // a mallard paddling, leaving a little wake, now and then upending to feed
    const dip = Math.sin(t * 0.5 + seed * 9) > 0.93;
    c.save(); c.translate(x, y + Math.sin(t * 1.7) * 0.5); c.scale(f, 1);
    c.strokeStyle = "rgba(220,235,245,.35)"; c.lineWidth = 0.7; c.beginPath(); c.ellipse(-1, 0.5, 6 + (moving ? 2 : 0), 1.6, 0, 0, 7); c.stroke();
    if (dip) { c.fillStyle = "#6b5a46"; c.beginPath(); c.moveTo(-1, 0); c.lineTo(-4, -4); c.lineTo(1, -1); c.fill(); c.restore(); return; }
    const male = seed < 0.5;
    c.fillStyle = male ? "#8b7d6e" : "#9a7b58"; c.beginPath(); c.ellipse(0, -1.6, 4.2, 2, 0, 0, 7); c.fill();
    c.fillStyle = male ? "#2e6b45" : "#86684a"; c.beginPath(); c.arc(3.4, -4, 1.6, 0, 7); c.fill();
    if (male) { c.fillStyle = "#eee"; c.fillRect(2.4, -2.7, 2, 0.5); }
    c.fillStyle = "#e0a22c"; c.fillRect(4.6, -4.2, 1.8, 0.8);
    c.fillStyle = "#3a3330"; c.beginPath(); c.moveTo(-4, -2); c.lineTo(-5.4, -3); c.lineTo(-3.5, -1); c.fill();
    c.restore(); return;
  }
  if (kind === "heron") { // a grey heron standing at the water's edge, neck drawn in, now and then striking
    const strike = Math.max(0, Math.sin(t * 0.35 + seed * 5) - 0.96) * 25;
    c.save(); c.translate(x, y); c.scale(f, 1);
    c.fillStyle = "rgba(10,14,8,.22)"; c.beginPath(); c.ellipse(0, 0, 4, 1.3, 0, 0, 7); c.fill();
    c.strokeStyle = "#6e6a5e"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-0.8, 0); c.lineTo(-0.5, -8); c.moveTo(0.8, 0); c.lineTo(0.5, -8); c.stroke();
    c.fillStyle = "#9aa3a8"; c.beginPath(); c.ellipse(0, -11, 3.4, 4.2, 0.35, 0, 7); c.fill();
    c.fillStyle = "#56606a"; c.beginPath(); c.ellipse(-1, -11, 2.4, 3.4, 0.4, 0, 7); c.fill();
    c.strokeStyle = "#d8dcdc"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(1.5, -14); c.quadraticCurveTo(3 + strike * 0.3, -17 + strike * 0.4, 2 + strike * 0.5, -19 + strike); c.stroke();
    c.fillStyle = "#e6e9ea"; c.beginPath(); c.arc(2.4 + strike * 0.5, -19.5 + strike, 1.3, 0, 7); c.fill();
    c.fillStyle = "#1e1e1e"; c.fillRect(2 + strike * 0.5, -20.6 + strike, 2.2, 0.5);
    c.fillStyle = "#d9a83a"; c.beginPath(); c.moveTo(3.4 + strike * 0.5, -19.8 + strike); c.lineTo(7 + strike * 0.5, -19.2 + strike); c.lineTo(3.4 + strike * 0.5, -19 + strike); c.fill();
    c.restore(); return;
  }
  const SMALL = new Set(["hare", "snowhare", "agouti", "prairiedog", "viscacha"]);
  const small = SMALL.has(kind);
  const step = moving ? Math.sin(t * (small ? 16 : 11)) : 0;
  c.save(); c.translate(x, y); c.scale(f, 1);
  const big = kind === "bison" ? 1.3 : kind === "capybara" ? 0.7 : 1;
  c.fillStyle = "rgba(10,14,8,.25)"; c.beginPath(); c.ellipse(0, 0, small ? 4 : 8 * big, small ? 1.5 : 2.5 * big, 0, 0, 7); c.fill();
  if (small) {
    const hop = moving ? Math.abs(step) * 3 : 0;
    if (kind === "prairiedog" || kind === "viscacha") { // v0.67: sits up on its haunches to watch, dives into its burrow
      const up = moving ? 0 : 1, col = kind === "prairiedog" ? "#b8915e" : "#9a9488";
      c.fillStyle = "rgba(90,70,40,.35)"; c.beginPath(); c.ellipse(-3, -0.5, 3, 1.2, 0, 0, 7); c.fill(); // the burrow mound
      c.fillStyle = col; c.beginPath(); c.ellipse(0, -3 - up * 2 - hop, 2.4, 2.6 + up * 1.4, 0, 0, 7); c.fill();
      c.beginPath(); c.arc(0.8, -6.5 - up * 3 - hop, 1.6, 0, 7); c.fill();
      if (kind === "viscacha") { c.fillStyle = "#7a7468"; c.fillRect(0.2, -10.5 - up * 3, 1, 2.6); c.fillStyle = "#2a2622"; c.fillRect(-3.5, -2.5, 2.5, 0.8); }
      c.restore(); return;
    }
    const col = kind === "snowhare" ? "#eef0f2" : kind === "agouti" ? "#a0602e" : "#8a6a48", dark = kind === "snowhare" ? "#c9ccd0" : kind === "agouti" ? "#7a4520" : "#6e523a";
    c.fillStyle = col; c.beginPath(); c.ellipse(0, -3 - hop, 3.6, 2.6, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(3, -5 - hop, 1.8, 0, 7); c.fill();
    c.fillStyle = dark; c.save(); c.translate(3, -6.5 - hop); c.rotate(-0.5 + (moving ? 0 : Math.sin(t * 0.7) * 0.15)); c.fillRect(-0.6, kind === "agouti" ? -1.5 : -4, 1.3, kind === "agouti" ? 1.5 : 4); c.restore();
    if (kind !== "agouti") { c.fillStyle = "#efe8dc"; c.beginPath(); c.arc(-3.6, -3.5 - hop, 1, 0, 7); c.fill(); }
    if (kind === "snowhare") { c.fillStyle = "#2a2622"; c.fillRect(3.2, -11 - hop, 1, 1); } // black ear tips
    c.restore(); return;
  }
  if (kind === "kangaroo") { // v0.67: a red kangaroo, upright on its tail, bounding when it moves
    const hop = moving ? Math.abs(Math.sin(t * 7)) * 6 : 0, lean = moving ? 0.5 : 0.15;
    c.save(); c.translate(0, -hop); c.rotate(lean);
    c.fillStyle = "#b0603a"; c.beginPath(); c.ellipse(0, -8, 3.4, 6, 0, 0, 7); c.fill();
    c.strokeStyle = "#a0552f"; c.lineWidth = 2; c.beginPath(); c.moveTo(-1, -3); c.quadraticCurveTo(-8, -1, -11, 0); c.stroke(); // tail
    c.fillStyle = "#a0552f"; c.beginPath(); c.ellipse(1.5, -1.2, 3.6, 1.3, 0, 0, 7); c.fill(); // big feet
    c.fillStyle = "#b8683f"; c.beginPath(); c.ellipse(1.2, -15.5, 1.8, 2.2, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(3, -15, 1.6, 1, 0, 0, 7); c.fill();
    c.fillStyle = "#8a4a2a"; c.fillRect(0.2, -19.5, 1, 2.6); c.fillRect(1.6, -19.5, 1, 2.6);
    c.fillStyle = "#e8d8c0"; c.beginPath(); c.ellipse(1, -7, 1.6, 3.5, 0, 0, 7); c.fill();
    c.restore(); c.restore(); return;
  }
  if (kind === "capybara") { // v0.67: a barrel of a rodent, short legs, blunt square head
    c.strokeStyle = "#5a3e28"; c.lineWidth = 1.3; c.lineCap = "round";
    for (const [lx, ph] of [[-3, 0], [3, Math.PI]]) { c.beginPath(); c.moveTo(lx, -3); c.lineTo(lx + Math.sin(t * 9 + ph) * (moving ? 1.2 : 0), -0.4); c.stroke(); }
    c.fillStyle = "#8a6440"; c.beginPath(); c.ellipse(0, -5, 6, 3.4, 0, 0, 7); c.fill();
    c.fillStyle = "#7a5636"; c.beginPath(); c.roundRect(4, -8.2, 4.2, 3.6, 1.2); c.fill();
    c.fillStyle = "#2a2018"; c.fillRect(6.2, -7.6, 0.8, 0.8);
    c.restore(); return;
  }
  // grazers: legs, body, neck and head, which dips to graze when it stands still
  const SP: Record<string, { body: string; back: string; leg: string; neck: number; horns: "antler" | "big" | "short" | "goat" | "lyre" | "none"; rump?: string; hump?: boolean; stripes?: boolean; spots?: boolean; bib?: string }> = {
    deer: { body: "#9a6a42", back: "#b08058", leg: "#5a3e28", neck: 1, horns: "antler", rump: "#e8dcc8" },
    sika: { body: "#8a5a3a", back: "#9e6a46", leg: "#4a3220", neck: 1, horns: "antler", rump: "#f0eadc", spots: true },
    reindeer: { body: "#7e7466", back: "#93897a", leg: "#4a4238", neck: 0.9, horns: "big", rump: "#e8e4dc", bib: "#e8e4dc" },
    goat: { body: "#6a5444", back: "#7e6654", leg: "#3e3028", neck: 0.6, horns: "goat" },
    gazelle: { body: "#c8a06a", back: "#d8b47e", leg: "#8a6a40", neck: 1.1, horns: "lyre", rump: "#f4ecdc" },
    zebra: { body: "#ecebe6", back: "#f4f3ee", leg: "#2a2622", neck: 1, horns: "none", stripes: true },
    bison: { body: "#4a3424", back: "#5e4430", leg: "#2e2018", neck: 0.4, horns: "short", hump: true },
    vicuna: { body: "#c8925a", back: "#d6a46c", leg: "#a07040", neck: 1.7, horns: "none", bib: "#f2ead8" },
  };
  const sp = SP[kind] ?? SP.deer;
  const graze = moving ? 0 : Math.max(0, Math.sin(t * 0.4)) * 5;
  c.scale(big, big);
  c.strokeStyle = sp.leg; c.lineWidth = 1.3; c.lineCap = "round";
  for (const [lx, ph] of [[-5, 0], [-3, Math.PI], [4, Math.PI], [6, 0]]) { c.beginPath(); c.moveTo(lx, -7); c.lineTo(lx + Math.sin(t * 11 + ph) * (moving ? 2 : 0), -0.5); c.stroke(); }
  c.fillStyle = sp.body; c.beginPath(); c.ellipse(0, -8.5, 7.5, 3.4, 0, 0, 7); c.fill();
  if (sp.hump) { c.fillStyle = "#3a281a"; c.beginPath(); c.ellipse(3.5, -10.5, 4.5, 3.6, -0.3, 0, 7); c.fill(); }
  c.fillStyle = sp.back; c.beginPath(); c.ellipse(-1, -9.5, 5, 1.6, 0, 0, 7); c.fill();
  if (sp.stripes) { c.strokeStyle = "#1e1c1a"; c.lineWidth = 0.9; for (let k = -5; k <= 5; k += 2) { c.beginPath(); c.moveTo(k, -11.5); c.lineTo(k + 0.6, -5.5); c.stroke(); } }
  if (sp.spots) { c.fillStyle = "#f0e6d0"; for (const [sx, sy] of [[-4, -9.5], [-1.5, -10.2], [1, -9.6], [3.5, -10.1], [-2.5, -8.4], [2, -8.5]]) { c.beginPath(); c.arc(sx, sy, 0.55, 0, 7); c.fill(); } }
  if (sp.rump) { c.fillStyle = sp.rump; c.beginPath(); c.arc(-7.2, -9, 1.4, 0, 7); c.fill(); }
  const nx = 5.5 + 2.5 * sp.neck, ny = -10 - 5 * sp.neck + graze * 1.6;
  c.strokeStyle = sp.stripes ? "#d8d6d0" : sp.body; c.lineWidth = sp.hump ? 4 : 2.6; c.beginPath(); c.moveTo(5.5, -10); c.lineTo(nx, ny); c.stroke();
  if (sp.bib) { c.strokeStyle = sp.bib; c.lineWidth = 1; c.beginPath(); c.moveTo(6.6, -9.4); c.lineTo(6.6 + (nx - 5.5) * 0.45, -9.4 + (ny + 10) * 0.45); c.stroke(); }
  if (sp.stripes) { c.strokeStyle = "#1e1c1a"; c.lineWidth = 0.6; c.beginPath(); c.moveTo(6.2, -11.5); c.lineTo(5.6, -12); c.moveTo(6.8, -13); c.lineTo(6.2, -13.5); c.stroke(); c.fillStyle = "#1e1c1a"; c.fillRect(nx - 1.5, ny - 2.5, 3, 1); } // mane
  c.fillStyle = sp.stripes ? "#d8d6d0" : sp.body; c.beginPath(); c.ellipse(nx + 1.3, ny - 0.5, 2.6, 1.6, 0.3, 0, 7); c.fill();
  const hx = nx + 0.5, hy = ny - 1.8;
  c.strokeStyle = sp.horns === "short" || sp.horns === "goat" ? "#2a2420" : "#6a4a30"; c.lineWidth = 0.9;
  c.beginPath();
  if (sp.horns === "antler") { c.moveTo(hx, hy); c.lineTo(hx - 1, hy - 4); c.lineTo(hx - 2.5, hy - 5.5); c.moveTo(hx - 0.7, hy - 3); c.lineTo(hx + 1, hy - 5); }
  else if (sp.horns === "big") { c.moveTo(hx, hy); c.quadraticCurveTo(hx - 4, hy - 4, hx - 3, hy - 8); c.moveTo(hx - 2, hy - 3.5); c.lineTo(hx - 4.5, hy - 4.5); c.moveTo(hx - 3.2, hy - 6.5); c.lineTo(hx - 1, hy - 8.5); c.moveTo(hx + 0.3, hy); c.quadraticCurveTo(hx + 2, hy - 4, hx + 0.5, hy - 7); c.moveTo(hx + 0.8, hy - 1); c.lineTo(hx + 2.6, hy + 0.4); }
  else if (sp.horns === "short") { c.moveTo(hx, hy + 0.5); c.quadraticCurveTo(hx + 1.5, hy - 1, hx + 0.6, hy - 2); }
  else if (sp.horns === "goat") { c.moveTo(hx, hy); c.quadraticCurveTo(hx - 3, hy - 3, hx - 3.5, hy + 0.5); }
  else if (sp.horns === "lyre") { c.moveTo(hx, hy); c.quadraticCurveTo(hx - 1.5, hy - 3, hx - 0.4, hy - 5.5); }
  c.stroke();
  if (kind === "goat") { c.fillStyle = sp.leg; c.fillRect(nx + 2.2, ny + 0.6, 0.8, 1.6); } // beard
  c.restore();
}

/** v0.76: the first houses of each place */
function drawRegionalHut(c: C, style: string, x: number, w: number, cx: number, by: number) {
  const door = (dx = 0, top = 12) => { c.fillStyle = "#2e2016"; c.beginPath(); c.roundRect(cx - 3 + dx, by - top, 6, top - 3, [3, 3, 0, 0]); c.fill(); if (scene.dark > 0.3) { c.fillStyle = `rgba(255,190,100,${scene.dark * 0.7})`; c.beginPath(); c.roundRect(cx - 2 + dx, by - top + 1, 4, top - 4, [2, 2, 0, 0]); c.fill(); } };
  switch (style) {
    case "stone": { // dry-stone walls, a low thatched roof
      c.fillStyle = "#9a948a"; c.fillRect(x + 4, by - 18, w - 8, 15);
      c.fillStyle = "rgba(60,56,50,.35)"; for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) c.fillRect(x + 5 + k * 4 + (r % 2) * 2, by - 17 + r * 3.6, 3, 0.7);
      c.fillStyle = "#c8a85a"; c.beginPath(); c.moveTo(x + 1, by - 17); c.lineTo(cx, by - 30); c.lineTo(x + w - 1, by - 17); c.closePath(); c.fill();
      c.fillStyle = "#a8883e"; c.beginPath(); c.moveTo(cx, by - 30); c.lineTo(x + w - 1, by - 17); c.lineTo(cx, by - 17); c.closePath(); c.fill();
      door(); return true;
    }
    case "mudflat": { // sun-dried mud walls, a flat roof of palm ribs, a stair to the roof
      c.fillStyle = "#c9a476"; c.fillRect(x + 4, by - 20, w - 8, 17);
      c.fillStyle = "#b08a5e"; c.fillRect(cx + 2, by - 20, w / 2 - 6, 17);
      c.fillStyle = "#8a6a3e"; c.fillRect(x + 3, by - 22, w - 6, 2.5);
      c.strokeStyle = "#6a4a2a"; c.lineWidth = 0.6; for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(x + 4 + k * 4, by - 22); c.lineTo(x + 5 + k * 4, by - 24); c.stroke(); }
      c.fillStyle = "#3a2a1a"; c.fillRect(x + 8, by - 16, 3, 3); door(4); return true;
    }
    case "dome": case "gunyah": { // a dome of thatch (or sheets of bark over a frame)
      const bark = style === "gunyah";
      c.fillStyle = bark ? "#8a6a4a" : "#c8a85a"; c.beginPath(); c.ellipse(cx, by - 4, w / 2 - 3, 20, 0, Math.PI, 0); c.fill();
      c.fillStyle = bark ? "#6e5236" : "#a8883e"; c.beginPath(); c.ellipse(cx + 3, by - 4, w / 2 - 8, 17, 0, -Math.PI / 2, 0); c.lineTo(cx + 3, by - 4); c.fill();
      c.strokeStyle = bark ? "rgba(40,28,18,.5)" : "rgba(120,90,40,.55)"; c.lineWidth = 0.8;
      if (bark) for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(cx + k * 5, by - 4); c.lineTo(cx + k * 3, by - 20); c.stroke(); }
      else for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(cx, by - 4, (w / 2 - 3) * (1 - i * 0.18), 20 - i * 4.5, 0, Math.PI, 0); c.stroke(); }
      door(0, 11); return true;
    }
    case "stilt": { // a palm-thatch house raised on posts above the wet ground
      c.fillStyle = "#6a4a2a"; for (const px of [x + 6, cx - 1, x + w - 8]) c.fillRect(px, by - 10, 2, 9);
      c.fillStyle = "#9a7a4a"; c.fillRect(x + 4, by - 12, w - 8, 2);
      c.fillStyle = "#a8875a"; c.fillRect(x + 6, by - 20, w - 12, 8);
      c.fillStyle = "#7a9a4a"; c.beginPath(); c.moveTo(x, by - 18); c.lineTo(cx, by - 38); c.lineTo(x + w, by - 18); c.closePath(); c.fill();
      c.fillStyle = "#5e7e38"; c.beginPath(); c.moveTo(cx, by - 38); c.lineTo(x + w, by - 18); c.lineTo(cx, by - 18); c.closePath(); c.fill();
      c.strokeStyle = "#6a4a2a"; c.lineWidth = 1; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + w - 5 - k * 1.5, by - 1 - k * 2.6); c.lineTo(x + w - 2 - k * 1.5, by - 1 - k * 2.6); c.stroke(); } // a ladder
      c.fillStyle = "#2e2016"; c.fillRect(cx - 2.5, by - 19, 5, 7); return true;
    }
    case "tipi": case "chum": { // a cone of hides (or birch bark and reindeer hide) on poles, smoke flap open
      const chum = style === "chum";
      c.strokeStyle = "#5e4128"; c.lineWidth = 1.3; for (const dx of [-4, -1, 2, 5]) { c.beginPath(); c.moveTo(cx + dx * 0.3, by - 32); c.lineTo(cx + dx, by - 39); c.stroke(); }
      c.fillStyle = chum ? "#9a8a72" : "#d8c0a0"; c.beginPath(); c.moveTo(x + 3, by - 3); c.lineTo(cx, by - 33); c.lineTo(x + w - 3, by - 3); c.closePath(); c.fill();
      c.fillStyle = chum ? "#7e7058" : "#bea482"; c.beginPath(); c.moveTo(cx, by - 33); c.lineTo(x + w - 3, by - 3); c.lineTo(cx + 2, by - 3); c.closePath(); c.fill();
      if (!chum) { c.fillStyle = "#a83a24"; c.fillRect(cx - 7, by - 12, 14, 1.5); c.fillStyle = "#2a4a7a"; c.beginPath(); c.arc(cx - 4, by - 20, 1.5, 0, 7); c.fill(); }
      else { c.fillStyle = "#e8e4dc"; c.fillRect(cx - 5, by - 22, 10, 1.2); }
      c.fillStyle = "#2e2016"; c.beginPath(); c.moveTo(cx - 3, by - 3); c.lineTo(cx, by - 12); c.lineTo(cx + 3, by - 3); c.closePath(); c.fill();
      return true;
    }
    case "pit": { // a Jōmon pit dwelling: a thatched roof sweeping down to the ground over a sunken floor
      c.fillStyle = "#b8985a"; c.beginPath(); c.moveTo(x + 1, by - 3); c.quadraticCurveTo(cx - 6, by - 20, cx, by - 30); c.quadraticCurveTo(cx + 6, by - 20, x + w - 1, by - 3); c.closePath(); c.fill();
      c.fillStyle = "#98783e"; c.beginPath(); c.moveTo(cx, by - 30); c.quadraticCurveTo(cx + 6, by - 20, x + w - 1, by - 3); c.lineTo(cx + 2, by - 3); c.closePath(); c.fill();
      c.strokeStyle = "rgba(90,66,30,.55)"; c.lineWidth = 0.8; for (let i = 1; i < 4; i++) { const yy = by - 3 - i * 6.5, hw = (w / 2 - 1) * (1 - i / 4.2); c.beginPath(); c.moveTo(cx - hw, yy); c.quadraticCurveTo(cx, yy + 2, cx + hw, yy); c.stroke(); }
      c.fillStyle = "#6a5030"; c.beginPath(); c.moveTo(cx - 3, by - 30); c.lineTo(cx, by - 34); c.lineTo(cx + 3, by - 30); c.closePath(); c.fill(); // smoke gable
      door(0, 9); return true;
    }
  }
  return false;
}

/** v0.94: a street lamp at the side of a road: gas lantern, electric bracket, sodium cobra-head or slim LED head */
export function drawLampPost(c: C, kind: string, x: number, y: number, lit: boolean, t: number) {
  shadow(c, x + 2, y, 3, 1.2);
  const tall = kind === "sodium" || kind === "led" ? 30 : kind === "tungsten" ? 25 : 20;
  c.fillStyle = kind === "gas" ? "#2a2c30" : kind === "led" ? "#8a9098" : "#4a4e56";
  c.fillRect(x - 1, y - tall, 2, tall);
  c.fillRect(x - 2, y - 2, 4, 2);
  if (kind === "gas") {
    c.fillRect(x - 3, y - tall + 4, 6, 1); // the ladder bar the lamplighter leant on
    const flick = lit ? 0.85 + 0.15 * Math.sin(t * 9 + x) : 0;
    c.fillStyle = lit ? `rgba(255,${200 + 30 * flick},${110 * flick},.95)` : "rgba(200,215,225,.55)";
    c.fillRect(x - 2.5, y - tall - 5, 5, 6);
    c.fillStyle = "#2a2c30"; c.beginPath(); c.moveTo(x - 3.5, y - tall - 5); c.lineTo(x, y - tall - 8); c.lineTo(x + 3.5, y - tall - 5); c.fill();
    return;
  }
  // a bracket arm out over the road with the head at its end
  c.strokeStyle = c.fillStyle as string; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y - tall + 1); c.quadraticCurveTo(x + 2, y - tall - 3, x + 7, y - tall - 2); c.stroke();
  const col = kind === "tungsten" ? "rgba(255,226,170,.95)" : kind === "sodium" ? "rgba(255,164,60,.95)" : "rgba(235,242,255,.98)";
  if (kind === "tungsten") { c.fillStyle = "#3a3e46"; c.beginPath(); c.moveTo(x + 4, y - tall - 1); c.lineTo(x + 10, y - tall - 1); c.lineTo(x + 7, y - tall - 4); c.fill(); }
  else { c.fillStyle = "#5a5e66"; c.beginPath(); c.ellipse(x + 8, y - tall - 2, 4.5, 1.8, 0, 0, 7); c.fill(); }
  c.fillStyle = lit ? col : "rgba(190,200,210,.6)"; c.beginPath(); c.ellipse(x + 8, y - tall - 0.6, kind === "tungsten" ? 1.6 : 3.4, 0.9, 0, 0, 7); c.fill();
}

/** v0.96: a lightning rod on a roof: a pointed iron spike with a copper strap down the wall; it glows for a
 *  moment when it takes a strike */
export function drawRod(c: C, x: number, y: number, hit: boolean) {
  c.fillStyle = "#3b3b40"; c.fillRect(x - 0.5, y - 9, 1, 9);
  c.beginPath(); c.moveTo(x - 1.2, y - 9); c.lineTo(x, y - 12); c.lineTo(x + 1.2, y - 9); c.closePath(); c.fill();
  c.fillStyle = "#b87333"; c.fillRect(x - 1.5, y - 1, 3, 1);
  if (hit) { const g = c.createRadialGradient(x, y - 11, 0, x, y - 11, 7); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(1, "rgba(170,190,255,0)"); c.fillStyle = g; c.fillRect(x - 7, y - 18, 14, 14); }
}

/** v0.99: a hunting dog, tan or grey, trotting with its tail up or sitting with its ears pricked */
export function drawDog(c: C, x: number, y: number, facing: number, moving: boolean, t: number, coat: string) {
  c.save(); c.translate(x, y); if (facing < 0) c.scale(-1, 1);
  c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.ellipse(0, 0, 6, 1.6, 0, 0, 7); c.fill();
  const step = moving ? Math.sin(t * 14) * 1.6 : 0, dark = "rgba(0,0,0,.28)";
  if (moving) {
    c.fillStyle = coat;
    c.fillRect(-4.5 + step * 0.5, -3.5, 1.3, 3.5); c.fillRect(3 - step * 0.5, -3.5, 1.3, 3.5);
    c.fillStyle = dark; c.fillRect(-3.3 - step * 0.5, -3.5, 1.2, 3.5); c.fillRect(4.1 + step * 0.5, -3.5, 1.2, 3.5);
    c.fillStyle = coat; c.beginPath(); c.ellipse(0, -5, 5.2, 2.3, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(5.4, -7.2, 2.1, 1.8, 0, 0, 7); c.fill(); c.fillRect(6.4, -7.4, 2.4, 1.5);
    c.beginPath(); c.moveTo(4.6, -8.4); c.lineTo(5.3, -10.6); c.lineTo(6.1, -8.6); c.closePath(); c.fill();
    c.strokeStyle = coat; c.lineWidth = 1.1; c.lineCap = "round"; c.beginPath(); c.moveTo(-5, -5.6); c.quadraticCurveTo(-7.5, -7.5 + Math.sin(t * 10) * 0.8, -6.5, -9.5); c.stroke();
  } else {
    c.fillStyle = coat; c.beginPath(); c.ellipse(-1, -3.6, 3.6, 3.2, -0.3, 0, 7); c.fill();
    c.fillRect(1.2, -6, 1.4, 6); c.beginPath(); c.ellipse(2.6, -8.4, 2.1, 1.9, 0, 0, 7); c.fill(); c.fillRect(3.6, -8.6, 2.2, 1.4);
    c.beginPath(); c.moveTo(1.8, -9.8); c.lineTo(2.4, -12); c.lineTo(3.2, -9.9); c.closePath(); c.fill();
    c.strokeStyle = coat; c.lineWidth = 1.1; c.lineCap = "round"; c.beginPath(); c.moveTo(-4.2, -1.2); c.quadraticCurveTo(-6.5, -0.5, -6.5 + Math.sin(t * 3) * 0.6, -2.5); c.stroke();
  }
  c.fillStyle = "#1a1410"; c.fillRect(moving ? 6 : 3, moving ? -7.8 : -9, 0.8, 0.8); c.fillRect(moving ? 8.5 : 5.6, moving ? -7.2 : -8.4, 0.9, 0.9);
  c.restore();
}

/** v0.99: a tabby cat on its rounds of the grain store, or sitting washing */
export function drawCat(c: C, x: number, y: number, facing: number, moving: boolean, t: number, coat: string) {
  c.save(); c.translate(x, y); if (facing < 0) c.scale(-1, 1);
  c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(0, 0, 4.2, 1.2, 0, 0, 7); c.fill();
  c.fillStyle = coat;
  if (moving) {
    const step = Math.sin(t * 9) * 1;
    c.fillRect(-3 + step * 0.4, -2.4, 1, 2.4); c.fillRect(2 - step * 0.4, -2.4, 1, 2.4);
    c.beginPath(); c.ellipse(0, -3.4, 3.6, 1.5, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(3.8, -4.8, 1.5, 0, 7); c.fill();
    c.beginPath(); c.moveTo(3, -5.8); c.lineTo(3.3, -7.2); c.lineTo(3.9, -6); c.moveTo(4.1, -6); c.lineTo(4.7, -7.2); c.lineTo(4.9, -5.6); c.fill();
    c.strokeStyle = coat; c.lineWidth = 0.8; c.lineCap = "round"; c.beginPath(); c.moveTo(-3.4, -3.8); c.quadraticCurveTo(-6, -4 + Math.sin(t * 4), -5.4, -7); c.stroke();
  } else {
    c.beginPath(); c.ellipse(0, -2.6, 2.6, 2.6, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(0.6, -6, 1.6, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-0.4, -7); c.lineTo(-0.2, -8.6); c.lineTo(0.5, -7.3); c.moveTo(0.8, -7.3); c.lineTo(1.5, -8.6); c.lineTo(1.7, -6.9); c.fill();
    c.strokeStyle = coat; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-2.4, -0.6); c.quadraticCurveTo(-4.4, 0.2, -4, -1.6); c.stroke();
  }
  c.strokeStyle = "rgba(40,30,20,.45)"; c.lineWidth = 0.4; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 1.1 - (moving ? 0 : 0.2), moving ? -4.6 : -4.4); c.lineTo(i * 1.1 + 0.3, moving ? -2.4 : -1.4); c.stroke(); }
  c.restore();
}

/** v0.104: a hot-air or hydrogen balloon on its tether: a striped envelope, a wicker basket, the rope down to the mast */
export function drawBalloon(c: C, x: number, y: number, up: number, groundX: number, groundY: number, kind: "hot" | "hydrogen", t: number) {
  const sway = Math.sin(t * 0.7) * 3 * up, bx = x + sway, top = y - up * 120;
  c.strokeStyle = "rgba(60,40,25,.7)"; c.lineWidth = 0.7; c.beginPath(); c.moveTo(groundX, groundY); c.quadraticCurveTo((groundX + bx) / 2 + 6, (groundY + top) / 2 + 10, bx, top + 4); c.stroke();
  // basket and rigging
  c.fillStyle = "#8a6a3e"; c.fillRect(bx - 3, top, 6, 4);
  c.strokeStyle = "rgba(60,40,25,.6)"; c.lineWidth = 0.4; c.beginPath(); c.moveTo(bx - 3, top); c.lineTo(bx - 9, top - 12); c.moveTo(bx + 3, top); c.lineTo(bx + 9, top - 12); c.stroke();
  const r = kind === "hot" ? 15 : 10, cyy = top - 12 - r;
  const g = c.createRadialGradient(bx - r * 0.4, cyy - r * 0.4, 1, bx, cyy, r * 1.3);
  if (kind === "hot") { g.addColorStop(0, "#f2d070"); g.addColorStop(1, "#b88a2a"); } else { g.addColorStop(0, "#e8d8b8"); g.addColorStop(1, "#9a7a50"); }
  c.fillStyle = g; c.beginPath(); c.moveTo(bx - 9, top - 12); c.quadraticCurveTo(bx - r * 1.25, cyy + r * 0.2, bx - r, cyy); c.arc(bx, cyy, r, Math.PI, 0); c.quadraticCurveTo(bx + r * 1.25, cyy + r * 0.2, bx + 9, top - 12); c.closePath(); c.fill();
  if (kind === "hot") { c.fillStyle = "rgba(40,70,150,.75)"; c.fillRect(bx - r * 0.98, cyy - 1.5, r * 1.96, 3); c.fillRect(bx - r * 0.7, cyy - r * 0.62, r * 1.4, 2); }
  else { c.strokeStyle = "rgba(80,60,40,.5)"; c.lineWidth = 0.4; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(bx + i * 3, cyy - r); c.quadraticCurveTo(bx + i * 4.5, cyy, bx + i * 2, top - 12); c.stroke(); } }
}
/** v0.104: a survey biplane circling with its camera */
export function drawBiplane(c: C, x: number, y: number, heading: number) {
  c.save(); c.translate(x, y); c.rotate(heading);
  c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(4, 30, 9, 3, 0, 0, 7); c.fill();
  c.fillStyle = "#c8b48a"; c.fillRect(-9, -1.5, 18, 3);
  c.fillStyle = "#a89468"; c.fillRect(-2, -11, 4.5, 22); c.fillRect(-0.5, -10, 1, 20);
  c.fillStyle = "#8a7a5a"; c.fillRect(-9, -4, 3, 8);
  c.fillStyle = "#3a3a3a"; c.fillRect(9, -2.5, 1.5, 5);
  c.restore();
}
