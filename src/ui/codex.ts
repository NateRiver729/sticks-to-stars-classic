import { EMPTY } from "../core/mode";
// The encyclopedia: every resource, building, job, tech, mission, part, place on the map and world,
// with links between them. It also answers "how do I make this?" and "what can I make with this?",
// and gives the smart tooltips their text.
import { altOf, solarDrag, solarPhase } from "../science/orbit";
import { GREEN_M, moistureWord, netMJ } from "../science/firewood";
import { WOODS, chopRate } from "../data/woods";
import { cokeQuality, gasYield, rankOf } from "../science/coal";
import { DISEASE, DISEASES, caseFatality, finalSize } from "../science/disease";
import { CHIP_HISTORY, DEFECTS, DIE_CM2, chipYield, doublingYears } from "../science/semiconductors";
import { METALS, specificStrength, HALL, KROLL, bauxiteGrade } from "../science/lightmetals";
import { LOCATIONS } from "../data/locations";
import { MEMORY, SWITCHES, computeKnowledge, downtime, effectiveAdds } from "../science/electronics";
import { VEHICLES } from "../data/vehicles";
import { CRR, fuelKg, topSpeed } from "../science/vehicles";
import { AMMONIA_GJ, CELL_KWH, HABER, chlorAlkali } from "../science/industrial";
import { BEARING, BUILD_MATERIALS, STRUCTURE, STRUCTURE_NAME } from "../data/construction";
import { ENGINES, FUEL_MJ, POWER_USE, WHEELS, WIND } from "../data/power";
import { DESIGNS } from "../data/machines";
import { AQUIFER } from "../data/water";
import { CROP, CROPS, EDIBLE, SOIL } from "../data/crops";
import { phFactor } from "../world/farming";
import { EAT_ORDER } from "../game/game";
import { BODIES, BODY } from "../data/bodies";
import { BUILDING, BUILDINGS } from "../data/buildings";
import { JOBS } from "../data/jobs";
import { MISSION, MISSIONS } from "../data/missions";
import { NODE_KIND, NODE_KINDS } from "../data/nodes";
import { PART, PARTS } from "../data/parts";
import { ERAS, RESOURCES, RESOURCE_NAME } from "../data/resources";
import { RESOURCE_COLOR } from "../render/sprites";
import { TECHS } from "../data/techs";
import type { Amounts, ResourceId } from "../data/types";
import { esc, num } from "../core/format";
import { fuzzy } from "../core/fuzzy";
import type { Game } from "../game/game";
import { JOB } from "../world/world";
import { ELEMENTS, ELEMENT, CATEGORY_NAME, ELEMENT_SOURCE } from "../science/elements";
import { MINERALS, MINERAL } from "../science/minerals";
import { MATERIAL } from "../science/materials";
import { PROCESSES, PROCESS } from "../science/processes";
import { dG, equilibriumFraction, K, onsetT, reactionData } from "../science/thermo";
import { carnot, satT, pipeFlow, evaporation } from "../science/heat";
import { GRIDS, lineLoss, MACHINE_EFF } from "../science/electric";
import { CRUDES, LOCATION_CRUDE, specificGravity, PETRO_MJ } from "../science/petroleum";
import { A1, EUTECTOID, EUTECTIC, EUTECTIC_T, C_MAX_AUSTENITE, FE_MELT, CARBON, a3, acm, liquidus, solidus, ironName, quenchHardness, temperedHardness, annealedHardness } from "../science/steel";
import { formulaHtml, massPercent } from "../science/chem";
import { massText, gradeText } from "../science/measure";
import { temp } from "../core/format";
import { ROCKS, ROCK, KIND_NAME, ORE_TYPE, ORE_NODE_OF, oreGradeText } from "../science/rocks";

export type EntryKind = "res" | "bld" | "job" | "tech" | "mission" | "part" | "node" | "body" | "min" | "el" | "proc" | "rock" | "crop";
export const KIND_LABEL: Record<EntryKind, string> = { res: "Resources", bld: "Buildings", job: "Jobs", tech: "Technologies", mission: "Missions", part: "Spacecraft parts", node: "On the map", body: "Solar system", min: "Minerals", el: "Elements", proc: "Chemistry", rock: "Rocks", crop: "Crops" };
/** Entries you have to discover before you can read them. */
export const LOCKABLE = new Set<EntryKind>(["min", "el"]);
const TECH = Object.fromEntries(TECHS.map((t) => [t.id, t]));

export interface Entry { kind: EntryKind; id: string; name: string; summary: string }

/** One list of everything, for search and the index. */
const ALL_ENTRIES: Entry[] = [
  ...RESOURCES.map((r) => ({ kind: "res" as const, id: r.id, name: r.name, summary: "Resource" })),
  ...BUILDINGS.filter((b) => b.max !== 0 || b.id === "camp").map((b) => ({ kind: "bld" as const, id: b.id, name: b.name, summary: b.description })),
  ...JOBS.map((j) => ({ kind: "job" as const, id: j.id, name: j.name, summary: j.verb })),
  ...TECHS.map((t) => ({ kind: "tech" as const, id: t.id, name: t.name, summary: t.description })),
  ...MISSIONS.map((m) => ({ kind: "mission" as const, id: m.id, name: m.name, summary: m.description })),
  ...PARTS.map((p) => ({ kind: "part" as const, id: p.id, name: p.name, summary: p.description })),
  ...NODE_KINDS.map((n) => ({ kind: "node" as const, id: n.id, name: n.name, summary: `Gives ${RESOURCE_NAME[n.gives].toLowerCase()}` })),
  ...BODIES.map((b) => ({ kind: "body" as const, id: b.id, name: b.name, summary: b.facts })),
  ...MINERALS.map((m) => ({ kind: "min" as const, id: m.id, name: m.name, summary: `${m.formula}. ${m.facts}` })),
  ...ELEMENTS.map((e) => ({ kind: "el" as const, id: e.symbol, name: e.name, summary: `${e.symbol}, element ${e.z}. ${CATEGORY_NAME[e.category]}.` })),
  ...PROCESSES.map((p) => ({ kind: "proc" as const, id: p.id, name: p.name, summary: `${p.equation}. ${p.facts}` })),
  ...ROCKS.map((r) => ({ kind: "rock" as const, id: r.id, name: r.name, summary: `${KIND_NAME[r.kind]} rock. ${r.facts}` })),
  ...CROPS.map((c) => ({ kind: "crop" as const, id: c.id, name: c.name, summary: c.facts })),
];
/** 2026-12-07 restart: with the content removed, the encyclopedia keeps only the real sky */
export const ENTRIES: Entry[] = EMPTY ? ALL_ENTRIES.filter((e) => e.kind === "body") : ALL_ENTRIES;
export const ENTRY = new Map(ENTRIES.map((e) => [`${e.kind}:${e.id}`, e]));

const has = (a: Amounts | undefined, r: string) => !!a && (a as Record<string, number>)[r] != null;
const link = (kind: EntryKind, id: string, label?: string) => {
  const e = ENTRY.get(`${kind}:${id}`);
  return `<a class="cx-link" data-cx="${kind}:${id}" data-tip="${kind}:${id}">${esc(label ?? e?.name ?? id)}</a>`;
};
const amounts = (a: Amounts, per = "") => Object.entries(a).map(([k, v]) => `${num(v!)} ${link("res", k)}${per}`).join(", ");
const techName = (id?: string) => (id ? link("tech", id) : "nothing");

/** Ways to get a resource. */
/** Does the reaction go by itself, and how far? ΔH, ΔS, ΔG and K at the working temperature. */
function thermoHTML(eq: string, tC: number, driven?: string) {
  const d = reactionData(eq);
  if (!d) return "";
  const T = tC + 273.15, g = dG(eq, T)!, k = K(eq, T)!, on = onsetT(eq);
  const goes = g < 0;
  const sci = (x: number) => (x > 1e4 || x < 1e-3 ? x.toExponential(1).replace("e+", " × 10^").replace("e-", " × 10^-") : x.toPrecision(3));
  return `<h4>Thermodynamics</h4><table class="cx-table"><tr><td>Heat of reaction ΔH</td><td>${d.dh.toFixed(1)} kJ (${d.dh < 0 ? "gives off heat" : "takes in heat"})</td></tr><tr><td>Entropy change ΔS</td><td>${d.ds.toFixed(1)} J/K</td></tr><tr><td>ΔG at ${tC.toLocaleString("en-US")} °C</td><td>${g.toFixed(1)} kJ: ${goes ? "goes by itself" : driven ? `uphill, driven by ${esc(driven)}` : "uphill"}</td></tr><tr><td>Equilibrium constant K</td><td>${sci(k)}</td></tr>${on && d.dh > 0 && d.ds > 0 ? `<tr><td>Goes by itself above</td><td>${Math.round(on - 273.15).toLocaleString("en-US")} °C</td></tr>` : on && d.dh < 0 && d.ds < 0 ? `<tr><td>Goes by itself below</td><td>${Math.round(on - 273.15).toLocaleString("en-US")} °C</td></tr>` : ""}</table><p class="hint">ΔG = ΔH − TΔS from standard data (NIST-JANAF, CRC), ignoring heat capacities.</p>`;
}

/** The iron–carbon phase diagram, drawn from science/steel, with each iron product marked. */
function ironCarbonHTML() {
  const W = 420, H = 230, cMax = 5, tLo = 500, tHi = 1600;
  const X = (c: number) => 34 + (c / cMax) * (W - 44), Y = (t: number) => H - 22 - ((t - tLo) / (tHi - tLo)) * (H - 34);
  const line = (f: (c: number) => number, a: number, b: number) => { const p: string[] = []; for (let i = 0; i <= 40; i++) { const c = a + ((b - a) * i) / 40; p.push(`${X(c).toFixed(1)},${Y(f(c)).toFixed(1)}`); } return `<polyline points="${p.join(" ")}" fill="none" stroke="currentColor" stroke-width="1.5"/>`; };
  const label = (c: number, t: number, s: string) => `<text x="${X(c).toFixed(1)}" y="${Y(t).toFixed(1)}" font-size="10" fill="currentColor" text-anchor="middle">${s}</text>`;
  const ticks = [0, 1, 2, 3, 4, 5].map((c) => `<text x="${X(c)}" y="${H - 8}" font-size="9" fill="currentColor" text-anchor="middle">${c}%</text>`).join("") + [600, 800, 1000, 1200, 1400].map((t) => `<text x="30" y="${Y(t) + 3}" font-size="9" fill="currentColor" text-anchor="end">${t}</text>`).join("");
  const marks = Object.entries(CARBON).map(([r, c]) => `<line x1="${X(c)}" x2="${X(c)}" y1="${Y(tLo)}" y2="${Y(tHi)}" stroke="#c97a4a" stroke-dasharray="3 3"/><text x="${X(c) + 3}" y="${Y(tHi) + 10}" font-size="9" fill="#c97a4a">${esc(RESOURCE_NAME[r as ResourceId] ?? r)}</text>`).join("");
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="cx-chart" style="width:100%;max-width:${W}px">${marks}
    ${line(liquidus, 0, cMax)}${line(solidus, 0, C_MAX_AUSTENITE)}${line(a3, 0, EUTECTOID)}${line(acm, EUTECTOID, C_MAX_AUSTENITE)}
    <line x1="${X(C_MAX_AUSTENITE)}" x2="${X(cMax)}" y1="${Y(EUTECTIC_T)}" y2="${Y(EUTECTIC_T)}" stroke="currentColor" stroke-width="1.5"/>
    <line x1="${X(0.02)}" x2="${X(cMax)}" y1="${Y(A1)}" y2="${Y(A1)}" stroke="currentColor" stroke-width="1.5"/>
    ${label(2.5, 1450, "liquid")}${label(1, 1050, "austenite")}${label(3.6, 950, "austenite + cementite")}${label(0.35, 620, "ferrite + pearlite")}${label(2.9, 620, "pearlite + cementite")}
    <line x1="34" x2="34" y1="${Y(tHi)}" y2="${Y(tLo)}" stroke="currentColor"/><line x1="34" x2="${W - 10}" y1="${Y(tLo)}" y2="${Y(tLo)}" stroke="currentColor"/>${ticks}</svg>`;
  const rows = [0.1, 0.2, 0.4, 0.6, 0.8, 1.2].map((c) => `<tr><td>${c}% C</td><td>${esc(ironName(c))}</td><td>${Math.round(annealedHardness(c))}</td><td>${Math.round(quenchHardness(c))}</td><td>${Math.round(temperedHardness(c, 400))}</td></tr>`).join("");
  return `<h4>Iron and carbon</h4>${svg}<p class="hint">°C against carbon, slowly cooled. Pure iron melts at ${FE_MELT.toLocaleString("en-US")} °C; at ${EUTECTIC}% carbon it melts at only ${EUTECTIC_T.toLocaleString("en-US")} °C, which is why a blast furnace's iron runs out liquid. Steel is iron with up to ${C_MAX_AUSTENITE}% carbon: hot it is all austenite, and below ${A1} °C it turns to ferrite and pearlite (ASM Handbook vol. 3, 1992).</p>
    <table class="cx-table"><tr><th>Carbon</th><th>Called</th><th>Annealed HRC</th><th>Quenched</th><th>Tempered 400 °C</th></tr>${rows}</table><p class="hint">Rockwell C hardness. Quenching from red heat makes martensite, far harder the more carbon there is; tempering trades some back for toughness (Krauss, 2005).</p>`;
}

function fluidsHTML(id: string) {
  if (id === "waterworks") {
    const rows = DESIGNS.waterworks[0].options.map((o) => { const p = o.pipe!; return `<tr><td>${esc(o.name)}</td><td>${p.d * 100} cm</td><td>${p.eps * 1000} mm</td><td>${Math.round(p.maxHead / 10.2)} bar</td><td>${Math.round(pipeFlow(15, 0.5, 20, 1000, p.d, p.eps, p.maxHead) * 86400).toLocaleString("en-US")} m³/day</td></tr>`; }).join("");
    return `<h4>Pipes: Darcy–Weisbach</h4><table class="cx-table"><tr><th></th><th>Bore</th><th>Roughness</th><th>Stands</th><th>15 kW, 1 km</th></tr>${rows}</table><p class="hint">Friction head hf = f·(L/D)·v²/2g, with f from the Swamee–Jain fit to Colebrook (Moody, 1944). Each person needs 20 litres a day.</p>`;
  }
  if (id === "powerstation" || id === "batteries") {
    const rows = GRIDS.map((k) => `<tr><td data-tip="text:${esc(k.note)}">${esc(k.name)}</td>${[100, 500, 2000].map((m) => `<td>${Math.round((1 - MACHINE_EFF * MACHINE_EFF * (1 - lineLoss(50, k.volts, m, k.area))) * 100)}%</td>`).join("")}</tr>`).join("");
    return `<h4>Sending 50 kW by wire</h4><table class="cx-table"><tr><th></th><th>100 m</th><th>500 m</th><th>2 km</th></tr>${rows}</table><p class="hint">Share lost on the way: the generator and motor keep about ${Math.round(MACHINE_EFF * 100)}% each, and the line loses P·R/V² with R = 2ρL/A for copper (ρ = 1.68 × 10⁻⁸ Ω·m). Ten times the voltage, a hundredth the loss.</p>`;
  }
  if (id === "coolingtower") return `<h4>Evaporation</h4><p>Carrying away 100 kW of waste heat evaporates about ${Math.round(evaporation(100))} kg of water an hour (2,257 kJ per kg).</p>`;
  return "";
}

/** Chips: how yield falls with dust, and how chips grew. */
function chipHTML(id: string) {
  if (id !== "chipfab") return "";
  const ds = [20, DEFECTS.room, 5, DEFECTS.clean, 0.5];
  const yrows = ds.map((d) => `<tr><td>${d}</td><td>${Math.round(chipYield(d) * 100)}%</td><td>${Math.round(chipYield(d, 1.04) * 100)}%</td></tr>`).join("");
  const hrows = CHIP_HISTORY.map((c) => `<tr><td>${esc(c.name)}</td><td>${c.year}</td><td>${c.transistors.toLocaleString("en-US")}</td><td>${c.um} µm</td><td>${c.mm2} mm²</td></tr>`).join("");
  return `<h4>Yield</h4><table class="cx-table"><tr><th>Defects/cm²</th><th>${DIE_CM2 * 100} mm² die</th><th>104 mm² die</th></tr>${yrows}</table><p class="hint">Poisson yield, e^(−D·A) (Murphy, 1964): bigger chips need cleaner rooms.</p>
    <h4>Chips through history</h4><table class="cx-table"><tr><th></th><th>Year</th><th>Transistors</th><th>Feature</th><th>Die</th></tr>${hrows}</table><p class="hint">Transistor counts doubled about every ${doublingYears().toFixed(1)} years (Moore, 1965 and 1975).</p>`;
}

/** Light metals: strength for weight, and what bauxite each start location has. */
function lightMetalHTML(id: string) {
  if (id === "aluminaworks" || id === "bauxitepit") {
    const rows = LOCATIONS.map((l) => `<tr><td>${esc(l.name)}</td><td>${l.koppen}</td><td>${Math.round(bauxiteGrade(l.koppen) * 100)}%</td></tr>`).join("");
    return `<h4>Bauxite by climate</h4><table class="cx-table"><tr><th></th><th>Climate</th><th>Alumina</th></tr>${rows}</table>`;
  }
  if (id !== "potline" && id !== "krollplant") return "";
  const rows = METALS.map((m) => `<tr><td data-tip="text:${esc(m.note)}">${esc(m.name)}</td><td>${m.density.toLocaleString("en-US")}</td><td>${m.yieldMPa}</td><td>${Math.round(specificStrength(m))}</td><td>${m.meltC.toLocaleString("en-US")} °C</td></tr>`).join("");
  return `<h4>Strength for weight</h4><table class="cx-table"><tr><th></th><th>kg/m³</th><th>Yield MPa</th><th>kN·m/kg</th><th>Melts</th></tr>${rows}</table>
    <p class="hint">${id === "potline" ? `Aluminium: ${HALL.kWh} kWh a kilogram, about twenty times the energy of steel; that is why smelters sit beside dams.` : `Titanium: about ${KROLL.kWh} kWh a kilogram, made a batch at a time in sealed retorts.`} Sources: Grjotheim & Kvande (1993); Habashi (1997); ASM Handbook vol. 2.</p>`;
}

/** Computers through history: what each kind of switch gives, and how the program is held. */
function computerHTML(id: string) {
  if (id !== "computer") return "";
  const rows = Object.values(SWITCHES).map((s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.machine)}</td><td>${s.count.toLocaleString("en-US")}</td><td>${num(s.adds)}</td><td>${s.kW} kW</td><td>${(downtime(s.failsPerDay, s.fixMin) * 100).toFixed(2)}%</td></tr>`).join("");
  const mem = Object.values(MEMORY).map((m) => `<tr><td>${esc(m.name)}</td><td>${Math.round(m.share * 100)}%</td><td>${m.feed < Infinity ? `${m.feed} a second` : "machine speed"}</td><td>${computeKnowledge(SWITCHES.relay.adds, m.share, m.feed).toFixed(2)}</td><td>${computeKnowledge(SWITCHES.tube.adds, m.share, m.feed).toFixed(2)}</td></tr>`).join("");
  return `<h4>Switching elements</h4><table class="cx-table"><tr><th></th><th>Like</th><th>Switches</th><th>Additions/s</th><th>Power</th><th>Down</th></tr>${rows}</table>
    <h4>Programs</h4><table class="cx-table"><tr><th></th><th>Useful time</th><th>Feeds</th><th>Relays</th><th>Tubes</th></tr>${mem}</table>
    <p class="hint">Knowledge a minute for each operator: 0.8 × log₁₀(1 + additions a second) × useful time, so every tenfold gain in speed adds the same step. A tube machine on paper tape only runs ${effectiveAdds(SWITCHES.tube.adds, MEMORY.tape.feed)} additions a second: the reader can't keep up. Sources: Aiken & Hopper (1946); Weik, BRL Report 971 (1955); IBM 7090 Reference Manual (1961).</p>`;
}

/** The diseases a colony meets and what medicine does to each. */
function clinicHTML(id: string) {
  if (id !== "clinic") return "";
  const pct = (x: number) => (x >= 0.1 ? Math.round(x * 100) : Math.round(x * 1000) / 10) + "%";
  const how: Record<string, string> = { water: "dirty water", air: "coughs, in crowded rooms", wound: "wounds", milk: "raw milk and coughs", smoke: "coal smoke and smog" };
  const rows = DISEASES.map((d) => `<tr><td data-tip="text:${esc(d.facts)}">${esc(d.name)}</td><td>${how[d.route]}</td><td>${d.r0 ? d.r0 : "–"}</td><td>${pct(d.cfr)}</td><td>${pct(caseFatality(d, { care: true, rehydration: true }))}</td><td>${d.bacterial ? pct(caseFatality(d, { care: true, rehydration: true, antibiotics: true })) : "no effect"}</td></tr>`).join("");
  return `<h4>Diseases</h4><table class="cx-table"><tr><th></th><th>Caught from</th><th>R₀</th><th>Untreated</th><th>Nursed</th><th>+ antibiotics</th></tr>${rows}</table><p class="hint">Share of cases that die. R₀ is how many people one case infects in a population with no immunity; crowding (more people than beds) raises it, and isolating the sick cuts it. An epidemic with R₀ = ${DISEASE.influenza.r0} reaches about ${Math.round(finalSize(DISEASE.influenza.r0) * 100)}% of a closed group (Kermack–McKendrick). Crowd diseases like measles need hundreds of thousands of people to keep going, so a lone colony never meets them.</p>`;
}

/** Vehicles: speed from power against rolling resistance, and fuel per tonne moved. */
function vehicleHTML(id: string) {
  if (id !== "garage" && id !== "engineshed") return "";
  const surfaces: [string, string][] = id === "garage" ? [["none", "open ground"], ["gravel", "gravel"], ["paved", "paving"]] : [["rail", "rail"]];
  const list = VEHICLES.filter((v) => (id === "garage" ? !v.rail : v.rail));
  const rows = list.map((v) => {
    const sp = (k: string) => v.animal ? v.animal.pace : Math.min(v.cap, topSpeed(v.kW, v.mass + v.payload, CRR[k]));
    const perTkm = v.fuel ? (fuelKg(v.mass + v.payload, CRR[surfaces[surfaces.length - 1][0]], 1000, v.eff!, FUEL_MJ[v.fuel] ?? 43.4) / (v.payload / 1000)) * 1000 : 0;
    return `<tr><td data-tip="text:${esc(v.note)}">${esc(v.name)}</td><td>${num(v.payload / 1000)} t</td>${surfaces.map(([k]) => `<td>${Math.round(sp(k) * 3.6)} km/h</td>`).join("")}<td>${v.fuel ? `${perTkm.toFixed(0)} g` : "hay"}</td></tr>`;
  }).join("");
  return `<h4>What it can haul</h4><table class="cx-table"><tr><th></th><th>Load</th>${surfaces.map(([, n]) => `<th>${n}</th>`).join("")}<th>Fuel per t·km</th></tr>${rows}</table><p class="hint">Top speed loaded, where engine power meets the road load Crr·m·g + ½ρCdA·v², capped by law or the track. Rolling resistance: steel on rail ${CRR.rail}, paving ${CRR.paved}, gravel ${CRR.gravel}, open ground ${CRR.none}, and up to three times that in mud (Gillespie, 1992). ${id === "garage" ? "These are the standard lorry; the garage's engine, body and tyres change them." : "Wagons drawn by a horse need only a wagonway."}</p>`;
}

/** Heavy-chemical plants: the ammonia equilibrium, and what a cell house's power buys. */
function chemPlantHTML(id: string) {
  if (id === "ammoniaplant") {
    const ps = [50, 100, 200, 300], ts = [350, 400, 450, 500, 550];
    const rows = ts.map((t) => `<tr${t === HABER.C ? ' class="on"' : ""}><td>${t} °C</td>${ps.map((p) => `<td>${Math.round((equilibriumFraction("N2 + 3 H2 -> 2 NH3", t + 273.15, p, "NH3") ?? 0) * 100)}%</td>`).join("")}</tr>`).join("");
    return `<h4>Ammonia at equilibrium</h4><table class="cx-table"><tr><th></th>${ps.map((p) => `<th>${p} bar</th>`).join("")}</tr>${rows}</table><p class="hint">Share of the gas that is ammonia once N₂ + 3 H₂ ⇌ 2 NH₃ settles, worked out from ΔG = ΔH − TΔS (ideal gases). Colder and higher pressure give more, but below about 400 °C even an iron catalyst is too slow. This plant runs at ${HABER.bar} bar and ${HABER.C} °C and sends the unreacted gas round again. Feed: about ${AMMONIA_GJ.gas} GJ of natural gas or ${AMMONIA_GJ.coal} GJ of coal for each tonne.</p>`;
  }
  if (id === "cellhouse") {
    const m = chlorAlkali(1000);
    return `<h4>Brine electrolysis</h4><p>A tonne of salt gives ${Math.round(m.chlorine)} kg of chlorine, ${Math.round(m.caustic)} kg of caustic soda and ${Math.round(m.hydrogen)} kg of hydrogen. Each tonne of chlorine takes about ${CELL_KWH.mercury.toLocaleString("en-US")} kWh in mercury cells and ${CELL_KWH.membrane.toLocaleString("en-US")} kWh in membrane cells. With less than the full 40 kW the cells work only as fast as the current allows.</p>`;
  }
  return "";
}

/** Crude oils of the world: gravity, sulfur and what distilling them gives. */
function crudeHTML(g: Game) {
  const here = LOCATION_CRUDE[g.s.loc];
  const pct = (x: number) => Math.round(x * 100) + "%";
  const rows = Object.values(CRUDES).map((c) => `<tr${c.id === here ? ' class="on"' : ""}><td data-tip="text:${esc(c.note)}">${esc(c.name)}${c.id === here ? " (yours)" : ""}</td><td>${c.api}° (${specificGravity(c.api).toFixed(3)})</td><td>${c.sulfur}%</td><td>${pct(c.cuts.gas)}</td><td>${pct(c.cuts.fuel)}</td><td>${pct(c.cuts.diesel)}</td><td>${pct(c.cuts.fueloil)}</td></tr>`).join("");
  return `<h4>Crude oils</h4><table class="cx-table"><tr><th></th><th>API gravity</th><th>Sulfur</th><th>Gas</th><th>Light fuels</th><th>Diesel</th><th>Residue</th></tr>${rows}</table><p class="hint">Straight-run yields by boiling range, rounded from published assays (Speight, 2014). Light crude gives more fuel; heavy crude needs cracking. Heating values: gas ${PETRO_MJ.gas}, light fuel ${PETRO_MJ.fuel}, diesel ${PETRO_MJ.diesel}, fuel oil ${PETRO_MJ.fueloil} MJ/kg.</p>`;
}

/** Power section of a building's article: what a prime mover gives, or what its machines need. */
function powerHTML(id: string) {
  if (id === "waterwheel") return `<h4>Power: P = ρ·g·Q·h·η</h4><table class="cx-table"><tr><th></th><th>Flow</th><th>Fall</th><th>Efficiency</th><th>Power</th></tr>${Object.values(WHEELS).map((k) => `<tr><td data-tip="text:${esc(k.note)}">${esc(k.name)}</td><td>${k.flow} m³/s</td><td>${k.head} m</td><td>${Math.round(k.eff * 100)}%</td><td>${((1000 * 9.81 * k.flow * k.head * k.eff) / 1000).toFixed(1)} kW</td></tr>`).join("")}</table><p class="hint">Less in the dry months, nothing when the river freezes (Reynolds, Stronger than a Hundred Men, 1983).</p>`;
  if (id === "windmill") return `<h4>Power: P = ½·ρ·A·v³·Cp</h4><p>Sails sweep ${WIND.area} m² and turn ${Math.round(WIND.cp * 100)}% of the wind's power into work (the Betz limit is 59%). They start at ${WIND.cutIn} m/s, reach ${WIND.rated} kW around 9 m/s and are furled above ${WIND.furl} m/s.</p><table class="cx-table"><tr><th>Wind</th>${[4, 6, 8, 10].map((v) => `<th>${v} m/s</th>`).join("")}</tr><tr><td>Power</td>${[4, 6, 8, 10].map((v) => `<td>${Math.min(WIND.rated, (0.5 * 1.225 * WIND.area * v ** 3 * WIND.cp) / 1000).toFixed(1)} kW</td>`).join("")}</tr></table>`;
  if (id === "steamengine") return `<h4>Engines</h4><table class="cx-table"><tr><th></th><th>Power</th><th>Efficiency</th><th>Coal a day</th><th>Steam</th><th>Carnot</th></tr>${ENGINES.map((e) => `<tr><td data-tip="text:${esc(e.note)}">${esc(e.name)}</td><td>${e.kW} kW</td><td>${(e.eff * 100).toFixed(1)}%</td><td>${Math.round((e.kW * 86400) / (e.eff * 29000)).toLocaleString("en-US")} kg</td><td>${e.bar} bar, ${Math.round(satT(e.bar))} °C</td><td>${Math.round(carnot(satT(e.bar) + 273.15, 313) * 100)}%</td></tr>`).join("")}</table><p class="hint">Carnot limit: 1 − Tcold/Thot, with steam at the boiler's boiling point (Antoine equation) and the condenser at 40 °C. Real engines got a tenth of it or less; the rest left as waste heat.</p><p class="hint">Coal gives about 29 MJ a kilogram, dry wood about 15 (von Tunzelmann, Steam Power and British Industrialization, 1978).</p>`;
  const u = POWER_USE[id];
  if (u?.needs) return `<h4>Power</h4><p>${esc(u.what)}: ${u.kW} kW while worked. It makes nothing without power, and with less than full power ${esc(JOB[u.job]?.name.toLowerCase() ?? u.job)}s work only as fast as the power allows. It needs an electric grid.</p>`;
  return u ? `<h4>Power</h4><p>${esc(u.what)}: ${u.kW} kW while worked. With full power, ${esc(JOB[u.job]?.name.toLowerCase() ?? u.job)}s here work ${Math.round(u.boost * 100)}% faster. Power comes from a water wheel, windmill or steam engine within 3 tiles, or any distance on an electric grid.</p>` : "";
}

export function makers(r: ResourceId) {
  return {
    nodes: NODE_KINDS.filter((n) => n.gives === r),
    jobs: JOBS.filter((j) => has(j.outputs, r) || (j.recipes ?? []).some((x) => has(x.outputs, r))),
    missions: MISSIONS.filter((m) => has(m.reward.resources, r) || (r === "knowledge" && m.reward.knowledge)),
  };
}
/** Things that use a resource. */
export function users(r: ResourceId) {
  return {
    jobs: JOBS.filter((j) => has(j.inputs, r) || (j.recipes ?? []).some((x) => has(x.inputs, r))),
    buildings: BUILDINGS.filter((b) => b.max !== 0 && has(b.cost, r)),
    techs: TECHS.filter((t) => has(t.cost, r)),
    missions: MISSIONS.filter((m) => has(m.cost, r)),
    parts: PARTS.filter((p) => has(p.cost, r)),
  };
}

/** v0.315: how it is made, as a chain of boxes like the concept codex: what goes in, the job and recipe, what comes out */
function chainHTML(r: ResourceId) {
  const rows: string[] = [];
  const box = (k: string, amt?: number) => `<a class="cx-cbox" data-cx="res:${k}" data-tip="res:${k}" style="--c:${RESOURCE_COLOR[k] ?? "#8a93a6"}">${esc(RESOURCE_NAME[k as ResourceId] ?? k)}${amt != null ? `<i>${amt < 0.01 ? `${+(amt * 1000).toPrecision(2)} g` : `${+amt.toPrecision(2)} kg`}</i>` : ""}</a>`;
  for (const j of JOBS) for (const x of [...(j.recipes ?? []), ...(j.outputs[r] && !j.recipes?.length ? [{ id: "", name: j.verb, inputs: j.inputs ?? {}, outputs: j.outputs, requires: j.requires }] : [])]) {
    if (!(x.outputs as Amounts)[r] || rows.length >= 4) continue;
    const ins = Object.entries(x.inputs as Amounts).map(([k, v]) => box(k, v)).join("");
    const outs = Object.entries(x.outputs as Amounts).map(([k, v]) => box(k, v)).join("");
    const tech = x.requires ?? j.requires, st = j.stations?.[0];
    rows.push(`<div class="cx-chain">${ins ? `${ins}<b>›</b>` : ""}<a class="cx-cstep" data-cx="job:${j.id}" data-tip="job:${j.id}"><small>${esc(j.name)}</small>${esc(x.name)}</a><b>›</b>${outs}</div><div class="cx-cnote">${[st ? `at ${esc(BUILDING[st]?.name.toLowerCase() ?? st)}` : "", tech ? `needs ${esc(TECHS.find((t) => t.id === tech)?.name ?? tech)}` : ""].filter(Boolean).join(" · ")}</div>`);
  }
  return rows.length ? `<h4>How it's made</h4>${rows.join("")}` : "";
}
const list = (title: string, items: string[]) => items.length ? `<h4>${title}</h4><div class="cx-chips">${items.join("")}</div>` : "";

const src = (s: string) => (s ? `<p class="cx-src">Source: ${esc(s)}</p>` : "");
/** What a resource really is, from the science database. */
function materialHTML(r: ResourceId, g: Game) {
  const m = MATERIAL[r];
  if (!m || !m.kgPerUnit) return "";
  return `<h4>What it really is</h4><p><b>${esc(m.material)}</b>. ${esc(m.facts)}</p>
    <div class="cx-facts"><span>1 unit ≈ ${massText(g, m.kgPerUnit)}</span><span>You have ${massText(g, (g.s.r[r] ?? 0) * m.kgPerUnit)}</span>${m.density ? `<span>Heap density ${m.density.toLocaleString("en-US")} kg/m³</span>` : ""}${m.halfLifeDays ? `<span>Half rots in ${m.halfLifeDays} days at 20 °C</span>` : ""}</div>
    ${m.makeup.length ? `<table class="cx-table">${m.makeup.map(([what, pct]) => `<tr><td>${formulaHtml(esc(what))}</td><td>${g.has("fire_assay") || g.has("balance_scale") ? pct + "%" : pct >= 40 ? "mostly" : pct >= 10 ? "some" : "a little"}</td></tr>`).join("")}</table>` : ""}
    ${m.minerals?.length ? list("Minerals in it", m.minerals.map((id) => link("min", id))) : ""}${src(m.source)}`;
}

/** The full article for an entry. */
export function article(kind: EntryKind, id: string, g: Game): string {
  const e = ENTRY.get(`${kind}:${id}`);
  if (!e) return `<p class="hint">Nothing in the encyclopedia about that yet.</p>`;
  const head = `<div class="cx-kind">${KIND_LABEL[kind]}</div><h3>${esc(e.name)}</h3>`;
  if (LOCKABLE.has(kind) && !g.knows(`${kind}:${id}`)) {
    const how = kind === "min" ? `Your people haven't identified this mineral yet. Learn ${link("tech", "natural_history")}, build a ${link("bld", "naturalist")} and put someone to work gathering, digging or mining: now and then they bring back a sample to study.` : `Nobody has isolated this element yet. Elements become known as you identify minerals that contain them, and as your era reaches the year they were discovered${ELEMENT[id]?.discovered ? ` (${ELEMENT[id].discovered})` : ""}.`;
    return `<div class="cx-kind">${KIND_LABEL[kind]}</div><h3 class="cx-locked">${kind === "el" ? esc(ELEMENT[id].symbol) + " · " : ""}Not identified yet</h3><p>${how}</p>`;
  }
  switch (kind) {
    case "min": {
      const m = MINERAL[id];
      const pct = massPercent(m.formula);
      return `${head}<div class="cx-formula">${formulaHtml(m.formula)}</div><p>${esc(m.facts)}</p>
        <div class="cx-facts"><span>Hardness ${m.mohs[0] === m.mohs[1] ? m.mohs[0] : `${m.mohs[0]}–${m.mohs[1]}`} (Mohs)</span><span>Density ${m.density} g/cm³</span><span>${m.system[0].toUpperCase() + m.system.slice(1)} crystals</span><span>${esc(m.luster)} luster</span><span>${esc(m.color)}</span>${m.oreOf ? `<span>Ore of ${esc(m.oreOf.toLowerCase())}</span>` : ""}</div>
        <h4>What it's made of, by mass</h4><table class="cx-table">${Object.entries(pct).sort((a, b) => b[1] - a[1]).map(([el, p]) => `<tr><td>${link("el", el, `${ELEMENT[el].name} (${el})`)}</td><td>${gradeText(g, p)}</td></tr>`).join("")}</table>
        ${m.bonus ? `<p class="good">Knowing it: ${esc(m.bonus.text)}.</p>` : ""}
        ${list("Found in", m.found.map((n) => link("node", n)))}
        <p class="hint">Identified on day ${Math.floor(g.s.known[`min:${id}`] / 1440) + 1}. ${g.s.samples[id] ? `${g.s.samples[id]} more samples waiting.` : ""}</p>${src(m.source)}`;
    }
    case "el": {
      const el = ELEMENT[id];
      const inMinerals = MINERALS.filter((m) => m.formula.match(new RegExp(`${el.symbol}(?![a-z])`)));
      return `${head}<div class="cx-el"><b>${el.symbol}</b><span>${el.z}</span><small>${el.mass}</small></div>
        <div class="cx-facts"><span>${CATEGORY_NAME[el.category]}</span><span>${el.phase === "unknown" ? "State unknown" : `${el.phase[0].toUpperCase() + el.phase.slice(1)} at room temperature`}</span><span>Atomic weight ${el.mass} g/mol</span>${el.group ? `<span>Group ${el.group}</span>` : ""}<span>Period ${el.period}</span>
        ${el.density != null ? `<span>Density ${el.density < 0.01 ? `${(el.density * 1000).toPrecision(3)} g/L` : `${el.density} g/cm³`}</span>` : ""}${el.melt != null ? `<span>Melts at ${temp(el.melt)}</span>` : ""}${el.boil != null ? `<span>Boils at ${temp(el.boil)}</span>` : ""}
        ${el.crust != null ? `<span>${el.crust >= 1000 ? `${(el.crust / 10000).toFixed(2)}% of the crust` : `${el.crust} mg per kg of crust`}</span>` : ""}<span>${el.discovered ? `Discovered ${el.discovered}` : "Known since ancient times"}</span>${el.radioactive ? `<span class="bad">Radioactive</span>` : ""}</div>
        ${list("In minerals", inMinerals.map((m) => link("min", m.id)))}${src(ELEMENT_SOURCE)}`;
    }
    case "proc": {
      const p = PROCESS[id];
      const eq = p.equation.split(/\s*->\s*/).map((side) => side.split(" + ").map((t) => formulaHtml(esc(t))).join(" + ")).join(" → ");
      return `${head}<div class="cx-formula">${eq}</div><p>${esc(p.facts)}</p>
        <div class="cx-facts"><span>${p.tempC[0].toLocaleString("en-US")}–${p.tempC[1].toLocaleString("en-US")} °C</span></div>
        ${thermoHTML(p.equation, p.tempC[1], p.driven)}
        ${list("Done by", p.jobs.map((j) => link("job", j)))}${src(p.source)}`;
    }
    case "res": {
      const r = id as ResourceId, m = makers(r), u = users(r);
      return `${head}<p>You have <b>${num(g.s.r[r] ?? 0)}</b>.</p>
        <h4 class="cx-q">How do I make this?</h4>
        ${m.nodes.length + m.jobs.length + m.missions.length ? "" : `<p class="hint">Nothing makes it yet.</p>`}
        ${chainHTML(r)}
        ${list("Gathered from", m.nodes.map((n) => link("node", n.id)))}
        ${list("Made by", m.jobs.map((j) => link("job", j.id) + (j.inputs ? `<small> from ${Object.keys(j.inputs).map((k) => RESOURCE_NAME[k as ResourceId].toLowerCase()).join(" + ")}</small>` : "")))}
        ${list("Brought home by", m.missions.map((x) => link("mission", x.id)))}
        <h4 class="cx-q">What can I make with this?</h4>
        ${list("Turned into", u.jobs.map((j) => link("job", j.id) + `<small> → ${Object.keys(j.outputs).map((k) => RESOURCE_NAME[k as ResourceId].toLowerCase()).join(", ")}</small>`))}
        ${list("Builds", u.buildings.map((b) => link("bld", b.id)))}
        ${list("Researches", u.techs.map((t) => link("tech", t.id)))}
        ${list("Spacecraft parts", u.parts.map((p) => link("part", p.id)))}
        ${list("Missions", u.missions.map((x) => link("mission", x.id)))}
        ${materialHTML(r, g)}${r === "steel" || r === "pigiron" ? ironCarbonHTML() : ""}${r === "oil" ? crudeHTML(g) : ""}`;
    }
    case "bld": {
      const b = BUILDING[id], jobs = JOBS.filter((j) => j.stations?.includes(id));
      const facts = [b.size ? `${b.size}×${b.size} tiles` : "Launched from the pad", b.capacity && b.capacity < 99 ? `${b.capacity} workers` : "", b.housing ? `Sleeps ${b.housing}` : "", b.storage ? "Storage: workers drop loads here" : "", b.workBoost ? `Everyone works ${Math.round(b.workBoost * 100)}% faster` : "", b.knowledgeBoost ? `Knowledge +${Math.round(b.knowledgeBoost * 100)}%` : "", b.max ? `At most ${b.max}` : ""].filter(Boolean);
      return `${head}<p>${esc(b.description)}</p><div class="cx-facts">${facts.map((f) => `<span>${f}</span>`).join("")}</div>
        <h4>Cost</h4><p>${amounts(b.cost) || "Free"}</p>
        <h4>Unlocked by</h4><p>${techName(b.requires)}${b.needsBuilding ? `, and needs a ${link("bld", b.needsBuilding)}` : ""}</p>
        ${list("Jobs inside", jobs.map((j) => link("job", j.id)))}
        ${STRUCTURE[id] ? `<h4>Structure</h4><table class="cx-table"><tr><td>Built of</td><td>${STRUCTURE_NAME[STRUCTURE[id].kind]}</td></tr><tr><td>Presses on the ground</td><td>${STRUCTURE[id].load} kPa</td></tr><tr><td>Lasts without mending</td><td>about ${STRUCTURE[id].life} years${STRUCTURE[id].kind === "stone" || STRUCTURE[id].kind === "brick" ? " (three times that in lime mortar)" : ""}</td></tr></table>
        <h4>Ground it can stand on unaided</h4><p>${ROCKS.filter((r) => BEARING[r.id] >= STRUCTURE[id].load * (1.0001)).map((r) => link("rock", r.id)).join(", ")}${ROCKS.some((r) => BEARING[r.id] < STRUCTURE[id].load) ? `. On ${ROCKS.filter((r) => BEARING[r.id] < STRUCTURE[id].load).map((r) => link("rock", r.id)).join(", ")} it needs footings.` : ""} Waterlogged ground by rivers carries half.</p>
        <h4>Building materials</h4><table class="cx-table"><tr><th></th><th>Compression</th><th>Tension</th></tr>${BUILD_MATERIALS.map((m) => `<tr><td data-tip="text:${esc(m.facts)}">${esc(m.name)}</td><td>${m.compress} MPa</td><td>${m.tension} MPa</td></tr>`).join("")}</table>` : ""}
        ${powerHTML(id)}${fluidsHTML(id)}${chemPlantHTML(id)}${vehicleHTML(id)}${clinicHTML(id)}${computerHTML(id)}${lightMetalHTML(id)}${chipHTML(id)}
        ${DESIGNS[id] ? `<h4>Design: choose a part for each slot</h4><table class="cx-table"><tr><th>Slot</th><th>Part</th><th>Needs</th><th>Lasts</th></tr>${DESIGNS[id].map((sl) => sl.options.map((o, i) => `<tr><td>${i ? "" : esc(sl.name)}</td><td data-tip="text:${esc(o.note)}">${esc(o.name)}</td><td>${o.requires ? techName(o.requires) : "Built with it"}</td><td>${o.life >= 9999 ? "for good" : `${o.life} working days`}</td></tr>`).join("")).join("")}</table>` : ""}
        <p class="hint">You have ${g.s.builds[id] ?? 0}.</p>`;
    }
    case "job": {
      const j = JOB[id];
      const where = j.nodes ? j.nodes.map((n) => link("node", n)) : (j.stations ?? []).map((s) => link("bld", s));
      return `${head}<p>${esc(j.verb)}. ${j.surface === "moon" ? "On the Moon." : ""}</p>
        ${j.recipes ? `<h4>What they can make, each worker per game minute</h4><table class="cx-table">${j.recipes.map((r) => `<tr><td><b>${esc(r.name)}</b>${r.requires ? `<br><small>${techName(r.requires)}</small>` : ""}</td><td>${amounts(r.inputs)} → ${amounts(r.outputs)}${r.minTemp ? `<br><small>at ${r.minTemp.toLocaleString("en-US")} °C or hotter</small>` : ""}</td></tr>`).join("")}</table><p class="hint">Metal from ore is for ore of normal grade; richer ore gives more.</p>` : `<h4>Each worker, per game minute of work</h4><p>${j.inputs ? `Uses ${amounts(j.inputs)}<br>` : ""}Makes ${amounts(j.outputs)}</p>`}
        ${list(j.nodes ? "Works at" : "Works in", where)}
        <h4>Unlocked by</h4><p>${techName(j.requires)}</p>
        ${j.pollution ? `<p class="bad">Pollutes Earth while working.</p>` : ""}
        ${id === "woodcutter" ? `<h4>The woods</h4><table class="cx-table"><tr><th></th><th>kg/m³</th><th>Hardness, N</th><th>kg felled/h</th><th>Durability</th><th>MJ/kg dry</th></tr>${Object.values(WOODS).map((w) => `<tr><td data-tip="text:${esc(w.latin)}. ${esc(w.note)}">${esc(w.name)}</td><td>${w.density}</td><td>${w.janka.toLocaleString()}</td><td>${Math.round(chopRate(w) * 100)}%</td><td>class ${w.durability}</td><td>${w.mj}</td></tr>`).join("")}</table><p class="hint">Janka side hardness: the force to press a steel ball 11.3 mm across halfway into the wood. Durability: EN 350 classes for heartwood in the ground, 1 very durable to 5 not durable; timber buildings of rot-prone wood need rebuilding sooner. Which trees grow depends on where you start.</p>` : ""}
        ${list("The real chemistry", PROCESSES.filter((p) => p.jobs.includes(id)).map((p) => link("proc", p.id)))}`;
    }
    case "tech": {
      const t = TECH[id];
      const unlocks = [...BUILDINGS.filter((b) => b.requires === id).map((b) => link("bld", b.id)), ...JOBS.filter((j) => j.requires === id).map((j) => link("job", j.id)), ...TECHS.filter((x) => x.requires?.includes(id)).map((x) => link("tech", x.id)), ...MISSIONS.filter((m) => m.requires === id).map((m) => link("mission", m.id)), ...PARTS.filter((p) => p.requires === id).map((p) => link("part", p.id)), ...NODE_KINDS.filter((n) => n.requires === id || n.revealedBy === id).map((n) => link("node", n.id))];
      const known = id in g.s.techs;
      return `${head}<div class="cx-kind">${ERAS[t.era].name} era</div><p>${esc(t.description)}</p>
        <p class="${known ? "good" : ""}">${known ? `Discovered in year ${Math.floor(g.s.techs[id]).toLocaleString("en-US")}.` : "Not discovered yet."}</p>
        <h4>Cost</h4><p>${amounts(t.cost)}</p>
        ${list("Needs first", (t.requires ?? []).map((r) => link("tech", r)))}
        ${list("Unlocks", unlocks)}`;
    }
    case "mission": {
      const m = MISSION[id];
      const needs = [`${m.needs.dv} km/s of delta-v`, m.needs.lands ? "landing legs" : "", m.needs.shield ? "a heat shield" : "", m.needs.power ? "power" : "", m.needs.cargo ? "a cargo bay" : "", m.needs.habitat ? "a habitat" : ""].filter(Boolean);
      return `${head}<p>${esc(m.description)}</p>
        <h4>Goes to</h4><p>${link("body", m.target)}</p>
        <h4>The spacecraft needs</h4><p>${needs.join(", ")}${m.crew ? `, and seats for ${m.crew}` : ""}</p>
        <h4>Supplies</h4><p>${amounts(m.cost)}</p>
        <h4>Unlocked by</h4><p>${techName(m.requires)}${m.after?.length ? `, after ${m.after.map((a) => link("mission", a)).join(", ")}` : ""}</p>
        <p class="hint">Flown ${g.s.flown[id] ?? 0} times.</p>`;
    }
    case "part": {
      const p = PART[id];
      const facts = [`${p.mass} t`, p.fuel ? `${p.fuel} t of fuel` : "", p.thrust ? `${p.thrust} t of thrust` : "", p.seats ? `${p.seats} seats` : "", p.lands ? "Landing legs" : "", p.shield ? "Heat shield" : "", p.power ? "Power" : "", p.cargo ? "Cargo" : "", p.habitat ? "Habitat" : "", p.ion ? "Ion drive" : "", p.solid ? "Solid fuel" : ""].filter(Boolean);
      return `${head}<p>${esc(p.description)}</p><div class="cx-facts">${facts.map((f) => `<span>${f}</span>`).join("")}</div><h4>Cost</h4><p>${amounts(p.cost)}</p><h4>Unlocked by</h4><p>${techName(p.requires)}</p>`;
    }
    case "rock": {
      const r = ROCK[id];
      return `${head}<div class="cx-kind">${KIND_NAME[r.kind]}</div><p>${esc(r.facts)}</p>
        <div class="cx-facts"><span>Density ${r.density} g/cm³</span><span>Soil pH ${SOIL[r.id].ph}</span><span>Water table ~${AQUIFER[r.id].depth} m</span><span>Well yield ~${num(AQUIFER[r.id].yield)} L/day</span><span>Soil holds ${AQUIFER[r.id].awc} mm for crops</span></div>
        <p>${esc(AQUIFER[r.id].note)}</p>
        <h4>What it's made of, by volume</h4><div class="cx-rockbar">${r.minerals.map(([m, p]) => `<span style="width:${p}%;background:${MINERAL[m].swatch}" data-tip="min:${m}"></span>`).join("")}</div>
        <table class="cx-table">${r.minerals.map(([m, p]) => `<tr><td>${link("min", m)}</td><td>${p}%</td></tr>`).join("")}</table>
        ${list("Ore deposits that form in it", r.ores.map((o) => link("node", o)))}
        <p class="hint">Press V on the map to see where each rock lies.</p>${src(r.source)}`;
    }
    case "crop": {
      const c = CROP[id];
      const soils = ROCKS.map((r) => [r, phFactor(c, SOIL[r.id].ph)] as const);
      return `${head}<div class="cx-kind">Crop · gives ${link("res", c.res)}</div><p>${esc(c.facts)}</p>
        <div class="cx-facts"><span>${num(c.kcalPerKg)} kcal/kg</span><span>${c.proteinPct}% protein</span><span>Pre-modern harvest ${c.yield} t/ha</span><span>Seed ${c.seed} kg/ha</span></div>
        <h4>Growing</h4><table class="cx-table">
          <tr><td>Sown once the day's mean is above</td><td>${c.sowC} °C</td></tr>
          <tr><td>Grows above</td><td>${c.baseC} °C</td></tr>
          <tr><td>Warmth to ripen</td><td>${num(c.gdd)} degree-days</td></tr>
          <tr><td>Killed by frost below</td><td>${c.killC} °C</td></tr>
          <tr><td>Soil pH</td><td>${c.ph[0]}–${c.ph[1]}</td></tr>
          <tr><td>Needs for a full crop (N, P, K)</td><td>${c.need.n}, ${c.need.p}, ${c.need.k} kg/ha</td></tr>
          <tr><td>Takes away per tonne (N, P, K)</td><td>${c.removal.n}, ${c.removal.p}, ${c.removal.k} kg</td></tr>
          ${c.fixes ? `<tr><td>Leaves nitrogen behind</td><td>${c.fixes} kg/ha</td></tr>` : ""}
        </table>
        ${list("Grows well over", soils.filter(([, f]) => f >= 1).map(([r]) => link("rock", r.id)))}
        ${list("Struggles over", soils.filter(([, f]) => f < 1).map(([r]) => link("rock", r.id)))}
        ${src("FAO Ecocrop; Campbell, English Seigniorial Agriculture (2000); Butser Ancient Farm; USDA FoodData Central; IPNI nutrient removal tables")}`;
    }
    case "node": {
      const n = NODE_KIND[id as keyof typeof NODE_KIND];
      const ore = ORE_TYPE[id];
      const hosts = ROCKS.filter((r) => r.ores.includes(n.id));
      return `${head}<p>Gives ${link("res", n.gives)} on ${n.surface === "moon" ? "the Moon" : "Earth"}. Starts with ${n.amount}${n.regrow ? " and grows back slowly" : " and runs out"}.</p>
        ${ore ? `<p>Ore here is ${Math.round(ore.grade[0] * 100)}–${Math.round(ore.grade[1] * 100)}% ${link("el", ore.metal, ELEMENT[ore.metal].name.toLowerCase())} by mass after hand-sorting. Richer ore gives more metal from the same work and fuel. Buried deposits that a ${link("job", "prospector")} finds are richer still.</p>${list("The ore minerals", ore.minerals.map(([m]) => link("min", m)))}` : ""}
        ${list("Found in", hosts.map((r) => link("rock", r.id)))}
        ${list("Worked by", JOBS.filter((j) => j.nodes?.includes(n.id)).map((j) => link("job", j.id)))}
        ${n.requires ? `<h4>Needs</h4><p>${techName(n.requires)}</p>` : ""}${n.revealedBy ? `<h4>Found with</h4><p>${techName(n.revealedBy)}</p>` : ""}`;
    }
    case "body": {
      const b = BODY[id];
      return `${head}<p>${esc(b.facts)}</p><div class="cx-facts"><span>Gravity ${esc(b.gravity)}</span><span>Day ${esc(b.day)}</span>${b.parent && b.parent !== "sun" ? `<span>Orbits ${esc(BODY[b.parent].name)}</span>` : b.type !== "star" ? `<span>${b.orbit} AU from the Sun</span>` : ""}</div>
        ${list("Resources", b.resources.map((r) => `<span class="cx-chip">${esc(r)}</span>`))}
        ${list("Missions", MISSIONS.filter((m) => m.target === id).map((m) => link("mission", m.id)))}`;
    }
  }
}

/** Short tooltip text. With detail, includes the two-way recipe lookup. */
export function tip(kind: string, id: string, detail: boolean, g: Game): string | null {
  const e = ENTRY.get(`${kind}:${id}`);
  if (!e) return null;
  if (LOCKABLE.has(kind as EntryKind) && !g.knows(`${kind}:${id}`)) return `<div class="tip-h"><b>${kind === "el" ? esc(ELEMENT[id].symbol) + " · " : ""}Not identified yet</b><span>${KIND_LABEL[kind as EntryKind].replace(/s$/, "")}</span></div>`;
  const head = `<div class="tip-h"><b>${esc(e.name)}</b><span>${KIND_LABEL[kind as EntryKind].replace(/s$/, "")}</span></div>`;
  if (kind === "min") { const m = MINERAL[id]; return `${head}<div class="tip-row"><span>Formula</span><b>${formulaHtml(m.formula)}</b></div><div class="tip-row"><span>Hardness</span><b>${m.mohs.join("–")}</b></div><div class="tip-row"><span>Density</span><b>${m.density} g/cm³</b></div>${detail ? `<div class="tip-text">${esc(m.facts)}</div>` : ""}`; }
  if (kind === "el") { const el = ELEMENT[id]; return `${head}<div class="tip-row"><span>Symbol</span><b>${el.symbol} · ${el.z}</b></div><div class="tip-row"><span>Weight</span><b>${el.mass} g/mol</b></div><div class="tip-row"><span>Type</span><b>${CATEGORY_NAME[el.category]}</b></div>`; }
  if (kind === "res") {
    const r = id as ResourceId, m = makers(r), u = users(r);
    const from = [...m.nodes.map((n) => n.name), ...m.jobs.map((j) => j.name)].slice(0, detail ? 12 : 3);
    const to = [...u.jobs.map((j) => j.name), ...u.buildings.map((b) => b.name), ...u.techs.map((t) => t.name)];
    return `${head}<div class="tip-row"><span>Have</span><b>${num(g.s.r[r] ?? 0)}${Number.isFinite(g.cap(r)) ? ` of ${num(g.cap(r))} storage` : ""}</b></div>
      <div class="tip-row"><span>From</span><b>${esc(from.join(", ") || "nothing yet")}</b></div>
      <div class="tip-row"><span>Used for</span><b>${esc(to.slice(0, detail ? 40 : 4).join(", ") || "nothing yet")}${!detail && to.length > 4 ? ` +${to.length - 4}` : ""}</b></div>
      ${r === "coal" && g.s.grade.coal != null && g.s.r.coal > 0.5 ? `<div class="tip-row"><span>Rank</span><b>${esc(rankOf(g.s.grade.coal).name)}, ${g.s.grade.coal.toFixed(1)} MJ/kg · coke ${Math.round(cokeQuality(g.s.grade.coal) * 100)}%, gas ${Math.round(gasYield(g.s.grade.coal) * 100)}%</b></div>` : ""}
      ${r === "wood" && (g.s.r.wood ?? 0) > 0.5 ? `<div class="tip-row"><span>Seasoning</span><b>${Math.round((g.s.grade.woodM ?? GREEN_M) * 100)}% water, ${moistureWord(g.s.grade.woodM ?? GREEN_M)} · ${netMJ(g.s.grade.wood ?? 19.3, g.s.grade.woodM ?? GREEN_M).toFixed(1)} MJ/kg</b></div>` : ""}
      ${g.s.grade[r] != null && ORE_NODE_OF[r] && (g.s.r[r] ?? 0) > 0.5 ? `<div class="tip-row"><span>Grade</span><b>${oreGradeText(g.has("fire_assay"), ORE_NODE_OF[r], g.s.grade[r])}</b></div>` : ""}
      ${EDIBLE[r] ? `<div class="tip-row"><span>Diet lately</span><b>${EAT_ORDER.filter((k) => (g.s.diet[k] ?? 0) > 0.01).map((k) => `${Math.round(g.s.diet[k] * 100)}% ${RESOURCE_NAME[k].toLowerCase()}`).join(", ") || "nothing"}</b></div><div class="tip-row"><span>Vitamin C</span><b>${g.scurvy ? "scurvy!" : `${Math.round(g.s.vitC)} days stored`}</b></div><div class="tip-row"><span>All food</span><b>${num(g.foodDays / Math.max(1, g.population))} days for everyone</b></div>` : ""}
      ${MATERIAL[r]?.kgPerUnit ? `<div class="tip-row"><span>Really</span><b>${esc(MATERIAL[r].material)}, ${massText(g, (g.s.r[r] ?? 0) * MATERIAL[r].kgPerUnit)}</b></div>${detail ? `<div class="tip-text">${esc(MATERIAL[r].facts)}</div>` : ""}` : ""}`;
  }
  if (kind === "bld") {
    const b = BUILDING[id];
    // v0.102: what's up there and how long it will last
    const orbit = id === "satellite" && g.s.sats?.length ? `<div class="tip-row"><span>In orbit</span><b>${g.s.sats.length} · ${g.s.sats.map((s) => `${altOf(s.life / s.keep)} km`).join(", ")}</b></div><div class="tip-row"><span>Sun</span><b>${solarPhase(g.s.year)}: drag ×${solarDrag(g.s.year).toFixed(1)}</b></div>` : "";
    return `${head}${orbit}<div class="tip-text">${esc(b.description)}</div><div class="tip-row"><span>Cost</span><b>${Object.entries(b.cost).map(([k, v]) => `${num(v!)} ${RESOURCE_NAME[k as ResourceId].toLowerCase()}`).join(", ")}</b></div>${detail ? `<div class="tip-row"><span>Size</span><b>${b.size}×${b.size}</b></div><div class="tip-row"><span>Unlocked by</span><b>${esc(b.requires ? TECH[b.requires]?.name ?? b.requires : "start")}</b></div>` : ""}`;
  }
  if (kind === "job") {
    const j = JOB[id];
    return `${head}<div class="tip-text">${esc(j.verb)}</div><div class="tip-row"><span>Makes</span><b>${Object.entries(j.outputs).map(([k, v]) => `${v}/min ${RESOURCE_NAME[k as ResourceId].toLowerCase()}`).join(", ")}</b></div>${j.inputs ? `<div class="tip-row"><span>Uses</span><b>${Object.entries(j.inputs).map(([k, v]) => `${v}/min ${RESOURCE_NAME[k as ResourceId].toLowerCase()}`).join(", ")}</b></div>` : ""}`;
  }
  return `${head}<div class="tip-text">${esc(detail ? e.summary : e.summary.slice(0, 140))}</div>`;
}

/** The encyclopedia window's contents: search + index on the left, article on the right. */
export class Codex {
  current: string | null = null;
  private history: string[] = [];
  private q = "";
  /** open the periodic table window */
  onTable: () => void = () => {};
  /** re-draw the index (after discoveries) */
  reindex() { this.renderIndex(); }
  constructor(private box: HTMLElement, private g: () => Game) {
    box.innerHTML = `<div class="cx"><div class="cx-side"><input type="search" class="cx-search" placeholder="Search the encyclopedia" aria-label="Search the encyclopedia"><div class="cx-index"></div></div><div class="cx-main"><div class="cx-nav"><button type="button" class="icon" data-back="1" data-tip="text:Back">‹</button></div><article class="cx-article"></article></div></div>`;
    const input = box.querySelector<HTMLInputElement>(".cx-search")!;
    input.addEventListener("input", () => { this.q = input.value; this.renderIndex(); });
    box.addEventListener("click", (e) => {
      const t = e.target as HTMLElement;
      if (t.closest("[data-ptable]")) { this.onTable(); return; }
      const l = t.closest<HTMLElement>("[data-cx]");
      if (l) { e.preventDefault(); this.show(l.dataset.cx!); return; }
      if (t.closest("[data-back]") && this.history.length) { this.current = null; this.show(this.history.pop()!, false); }
    });
    this.renderIndex();
    // v0.222: never an empty page: open on the first thing anyone gathers
    this.show("res:sticks", false);
  }
  show(key: string, push = true) {
    if (push && this.current && this.current !== key) this.history.push(this.current);
    this.current = key;
    const [kind, id] = key.split(":");
    this.box.querySelector(".cx-article")!.innerHTML = article(kind as EntryKind, id, this.g());
    const nav = this.box.querySelector(".cx-nav")!;
    nav.querySelector("[data-pinkey]")?.remove();
    if (kind === "res" || kind === "bld" || kind === "tech") nav.insertAdjacentHTML("beforeend", `<button type="button" data-pinkey="${key}" data-tip="text:Pin to the tracker">◇ Pin</button>`);
    this.box.querySelectorAll<HTMLElement>(".cx-index [data-cx]").forEach((x) => x.classList.toggle("on", x.dataset.cx === key));
    this.box.querySelector(".cx-main")!.scrollTop = 0;
    (nav.querySelector("[data-back]") as HTMLElement).style.visibility = this.history.length ? "visible" : "hidden";
  }
  refresh() { if (this.current) { const [k, id] = this.current.split(":"); this.box.querySelector(".cx-article")!.innerHTML = article(k as EntryKind, id, this.g()); } }
  private renderIndex() {
    const q = this.q.trim();
    let html = "";
    if (q) {
      const hits = ENTRIES.map((e) => ({ e, s: Math.max(fuzzy(q, e.name), fuzzy(q, e.summary) - 40) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 80);
      const g = this.g();
      html = hits.filter(({ e }) => !LOCKABLE.has(e.kind) || g.knows(`${e.kind}:${e.id}`)).map(({ e }) => `<a class="cx-row" data-cx="${e.kind}:${e.id}"><span>${esc(e.name)}</span><small>${KIND_LABEL[e.kind].replace(/s$/, "")}</small></a>`).join("") || `<p class="hint">Nothing matches.</p>`;
    } else {
      const g = this.g();
      for (const k of Object.keys(KIND_LABEL) as EntryKind[]) {
        const rows = ENTRIES.filter((e) => e.kind === k);
        const lock = LOCKABLE.has(k);
        const known = lock ? rows.filter((e) => g.knows(`${k}:${e.id}`)).length : rows.length;
        html += `<details ${k === "res" ? "open" : ""}><summary>${KIND_LABEL[k]} <small>${lock ? `${known} of ${rows.length}` : rows.length}</small></summary>${k === "el" ? `<a class="cx-row" data-ptable="1"><span>▦ Open the periodic table</span></a>` : ""}${rows.map((e) => { const open = !lock || g.knows(`${k}:${e.id}`); return `<a class="cx-row ${open ? "" : "locked"}" data-cx="${e.kind}:${e.id}"><span>${open ? esc(e.name) : k === "el" ? `${esc(ELEMENT[e.id].symbol)} · ?` : "? Unknown mineral"}</span></a>`; }).join("")}</details>`;
      }
    }
    this.box.querySelector(".cx-index")!.innerHTML = html;
  }
}
