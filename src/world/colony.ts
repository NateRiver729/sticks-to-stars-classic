import { EMPTY } from "../core/mode";
import { checkQuests, type QuestCtx, type QuestDef } from "../game/questbook";
import { checkIdeas, type Idea } from "./ideas";
// Everything you run: the economy, Earth, the Moon base and the space program.
import { STICK_M, heatFactor } from "../science/firewood";
import { MISSION, MISSIONS } from "../data/missions";
import { addCost, autoDesign, craftCost, flightTime, problems, stats } from "../game/craft";
import { COOK_FUEL_DAY, MOON_AIR, OVEN_FUEL, type Game } from "../game/game";
import { CAULDRON_FUEL } from "../science/knapping";
import { World, NEEDS, type WorldSave } from "./world";
import { locationOf, moment, type Moment } from "../core/calendar";
import { History } from "../game/planner";
import { CARGO_KG, CORE_STORE, MAX_MODULES, TOUR_DAYS, berths, boostLife, scienceDay, useKg } from "../science/station";
import { DAY, YEAR_DAYS } from "../core/calendar";
import { solarDrag } from "../science/orbit";
import { windowPenalty } from "../science/transfer";
import { BOOSTER_LIFE, REUSE_COST, landingChance } from "../science/reuse";
import { hash01 } from "../science/air";
import { CAREER_MSV, REHAB_DAYS_PER_PCT, SPE_MOON, SPE_MOON_SHELTERED, SPE_STATION, boneRate, dailyDose } from "../science/spacehealth";

export interface ColonySave { earth: WorldSave; moon?: WorldSave; peopleEver: number }

export class Colony {
  earth: World;
  moon?: World;
  onWin: () => void = () => {};
  /** a mission just changed state: the UI may want to react */
  onMission: (msg: string) => void = () => {};
  /** everyone is dead */
  onGameOver: () => void = () => {};
  /** the calendar right now */
  env: Moment;
  /** firewood burned per game minute right now, for the UI */
  fuelUse = 0;

  constructor(public game: Game, seed = Math.floor(Math.random() * 1e9), save?: ColonySave) {
    this.earth = new World(game, "earth", seed, save?.earth);
    if (save?.moon) this.moon = new World(game, "moon", seed + 1, save.moon);
    this.earth.peopleEver = save?.peopleEver ?? this.earth.workers.length;
    this.earth.elsewhere = () => (this.moon?.workers.length ?? 0) + this.inFlight + this.stationCrew;
    game.onLevel = () => this.earth.syncUnits();
    this.earth.syncUnits();
    this.env = moment({ t: game.s.t, seed: this.earth.seed, loc: game.s.loc });
    this.earth.env = this.env;
    this.wire(this.earth);
    if (this.moon) this.wire(this.moon);
  }

  /** Work out the date, time and weather again (after loading or jumping the clock). */
  refreshEnv() {
    this.env = moment({ t: this.game.s.t, seed: this.earth.seed, loc: this.game.s.loc });
    this.earth.env = this.env;
    if (this.moon) this.moon.env = this.env;
  }
  private wire(w: World) { w.onDeath = (_u, cause) => this.checkAlive(cause); }
  get alive() { return this.earth.workers.length + (this.moon?.workers.length ?? 0) + this.inFlight + this.stationCrew; }
  get stationCrew() { return this.game.s.station?.crew.length ?? 0; }
  private checkAlive(cause: string) {
    const g = this.game;
    if (g.s.over || this.alive > 0) return;
    g.s.over = { cause, t: g.s.t, year: Math.floor(g.s.year) };
    g.log(`The last of your people is gone. The colony ends in year ${Math.floor(g.s.year)}.`, "bad");
    this.onGameOver();
  }

  /** v0.332: stick-equivalents the hearth and the cooking fire burn a game minute at a given air temperature */
  fuelRate(airC: number) {
    const g = this.game, people = this.earth.workers.length;
    const thrift = (g.has("fire_keeping") ? 0.75 : 1) * (g.has("mudbrick") ? 0.9 : 1);
    const warm = airC < 12 ? NEEDS.fuelPerDegree * (12 - airC) * people * thrift : 0;
    const cook = g.has("cooking") ? (COOK_FUEL_DAY / DAY) * people * (g.has("earth_ovens") && g.ovenStones ? OVEN_FUEL : 1) * (g.has("sheet_metal") ? CAULDRON_FUEL : 1) : 0;
    return warm + cook;
  }
  /** v0.332: days the sticks and wood in store last at today's mean temperature (Infinity if nothing burns) */
  get firewoodDays() {
    const g = this.game, mean = this.earth.env?.meanC ?? this.earth.airC;
    // nights burn even when the day is mild: average over the place's real day-night swing
    const amp = locationOf(g.s.loc).dayRange / 2;
    let use = 0; for (let i = 0; i < 8; i++) use += this.fuelRate(mean + amp * Math.cos((i / 8) * 2 * Math.PI)) * DAY / 8;
    if (use <= 0) return Infinity;
    const stock = g.s.r.sticks + g.s.r.wood / (heatFactor(STICK_M) / Math.max(0.2, this.earth.woodHeat));
    return stock / use;
  }

  /** Keep the camp hearth burning when it's cold: sticks first, then wood. */
  private burnFuel(dt: number) {
    const g = this.game, air = this.earth.airC;
    // 2026-12-07 restart #4: no fire yet (plan item #6): the sticks gathered just lie in their heap
    if (EMPTY) { this.fuelUse = 0; this.game.fireLit = this.earth.fireLit; return; } // restart #6: the campfire keeps its own wood (world.ts)
    const people = this.earth.workers.length;
    // v0.51: a hearth banked with ash overnight, and houses that hold heat, burn less
    const thrift = (g.has("fire_keeping") ? 0.75 : 1) * (g.has("mudbrick") ? 0.9 : 1);
    const need = air < 12 ? NEEDS.fuelPerDegree * (12 - air) * people * thrift * dt : 0;
    let left = need;
    // v0.98: the need is in dry sticks; green wood gives less heat a kilo, so more of it goes on the fire
    for (const r of ["sticks", "wood"] as const) {
      const per = r === "wood" ? heatFactor(STICK_M) / Math.max(0.2, this.earth.woodHeat) : 1;
      const take = Math.min(left * per, g.s.r[r]);
      if (take > 0) { g.s.r[r] -= take; this.earth.track(r, -take); left -= take / per; }
    }
    // v0.158: cooking burns fuel all year round, warm or not
    const cook = g.has("cooking") ? (COOK_FUEL_DAY / DAY) * people * (g.has("earth_ovens") && g.ovenStones ? OVEN_FUEL : 1) * (g.has("sheet_metal") ? CAULDRON_FUEL : 1) * dt : 0;
    let cookLeft = cook;
    for (const r of ["sticks", "wood"] as const) {
      const per = r === "wood" ? heatFactor(STICK_M) / Math.max(0.2, this.earth.woodHeat) : 1;
      const take = Math.min(cookLeft * per, g.s.r[r]);
      if (take > 0) { g.s.r[r] -= take; this.earth.track(r, -take); cookLeft -= take / per; }
    }
    g.cooked = cook === 0 || cookLeft < cook * 0.05;
    this.fuelUse = (need + cook) / dt;
    this.earth.fireLit = need === 0 || left < need * 0.05;
    this.game.fireLit = this.earth.fireLit;
  }

  /** v0.115: under the career dose limit */
  canFly(name: string) { return (this.game.s.dose?.[name] ?? 0) < CAREER_MSV; }
  private addDose(name: string, msv: number) {
    const d = (this.game.s.dose ??= {}), before = d[name] ?? 0;
    d[name] = before + msv;
    if (before < CAREER_MSV && d[name] >= CAREER_MSV) this.game.log(`${name} has reached the ${CAREER_MSV} mSv career limit for radiation and will not fly again.`, "bad");
  }
  private stormsSeen = -1;
  /** v0.115: doses on the Moon, and the dose a solar particle event gives the Moon base and the station */
  private tickDoses(dt: number) {
    const g = this.game, days = dt / DAY, storms = g.s.storms ?? 0;
    if (this.stormsSeen < 0) this.stormsSeen = storms;
    const spe = storms > this.stormsSeen;
    this.stormsSeen = storms;
    if (this.moon) for (const u of this.moon.workers) this.addDose(u.name, dailyDose("moon", g.has, this.moon.bermShare) * days + (spe ? (g.has("radiation_storm_shelters") ? SPE_MOON_SHELTERED : SPE_MOON) : 0));
    if (spe && g.s.station) for (const c of g.s.station.crew) this.addDose(c.name, SPE_STATION);
  }
  /** v0.107: the station uses its supplies, earns science, sinks, and sends tours home */
  private tickStation(dt: number) {
    const g = this.game, st = g.s.station;
    if (!st) return;
    const days = dt / DAY;
    st.life -= solarDrag(g.s.year) * dt / (DAY * YEAR_DAYS);
    if (st.crew.length) {
      const bone = boneRate(g.has) * days / 30.4, dose = dailyDose("station", g.has) * days;
      for (const c of st.crew) { c.bone = (c.bone ?? 0) + bone; this.addDose(c.name, dose); }
      st.kg = Math.max(0, st.kg - st.crew.length * useKg(g.has) * days);
      if (g.s.t >= (st.shelterUntil ?? 0)) g.add("knowledge", scienceDay(st) * days);
      st.days = (st.days ?? 0) + st.crew.length * days;
    }
    // back on the ground, bone lost in weightlessness takes weeks of rehabilitation before full duty
    const home = (names: string[], why: string, kind: "good" | "bad") => {
      if (!names.length) return;
      const rehab: Record<string, number> = {};
      let worst = 0;
      for (const c of st.crew) if (names.includes(c.name)) { const d = (c.bone ?? 0) * REHAB_DAYS_PER_PCT; rehab[c.name] = d * DAY; worst = Math.max(worst, d); }
      this.earth.addCrew(names, rehab);
      g.log(`${names.join(", ")} ${why}${worst >= 3 ? ` Weak from weightlessness, they need about ${Math.round(worst)} days of rehabilitation before they can work.` : ""}`, kind);
    };
    if (st.life <= 0) {
      home(st.crew.map((c) => c.name), "left in the return capsule as the station sank into the air.", "bad");
      delete g.s.station;
      g.s.stationsLost = (g.s.stationsLost ?? 0) + 1;
      g.s.reentries = (g.s.reentries ?? 0) + 1;
      g.log("The space station has re-entered and broken up. Without a cargo ship's boost every few months the thin air brings it down.", "bad");
      return;
    }
    if (st.crew.length && st.kg <= 0) {
      home(st.crew.map((c) => c.name), "came home early: the station ran out of water, food and air. Send cargo ships to keep it stocked.", "bad");
      st.crew = [];
      return;
    }
    const done = st.crew.filter((c) => g.s.t - c.t >= TOUR_DAYS * DAY);
    if (done.length) { home(done.map((c) => c.name), "landed after six months aboard the station.", "good"); st.crew = st.crew.filter((c) => !done.includes(c)); }
  }

  serialize(): ColonySave {
    return { earth: this.earth.serialize(), moon: this.moon?.serialize(), peopleEver: this.earth.peopleEver };
  }

  get inFlight() { return this.game.s.missions.reduce((a, m) => a + m.crew.length, 0); }
  get moonPeople() { return this.moon?.workers.length ?? 0; }
  surface(id: "earth" | "moon") { return id === "moon" ? this.moon : this.earth; }

  /** stocks and people, one sample a game hour, for the statistics charts (not saved) */
  history = new History();
  private questAt = -Infinity;
  /** what the quest book measures: the game, who works at what, and power on hand */
  questCtx(): QuestCtx {
    const jobs: Record<string, number> = {};
    for (const w of [this.earth, this.moon]) if (w) for (const u of w.units) if (u.job) jobs[u.job] = (jobs[u.job] ?? 0) + 1;
    const parts = new Set<string>();
    for (const w of [this.earth, this.moon]) if (w) for (const b of w.buildings) if (b.machine) for (const [sl, o] of Object.entries(b.machine.parts)) parts.add(`${b.kind}:${sl}:${o}`);
    return { g: this.game, jobs, kW: this.earth.powerTotals().avail, parts, explored: this.earth.explored, roofs: EMPTY ? this.earth.roofs : undefined };
  }
  /** restart #10: a new idea came from what people did */
  onIdea: (i: Idea) => void = () => {};
  /** restart #9: a quest of the first chapter was finished */
  onQuest: (q: QuestDef) => void = () => {};
  checkQuests() {
    if (EMPTY) for (const i of checkIdeas(this.game)) { this.game.log(`A new idea: ${i.name}. ${i.does}`, "good"); this.onIdea(i); }
    const done = checkQuests(this.questCtx());
    if (!done.length) return done;
    if (EMPTY) { for (const q of done) this.onQuest(q); return done; }
    // one short line, not a flood: the book itself has the details
    const total = Object.keys(this.game.s.quests ?? {}).length;
    this.game.log(`Quest book: ${done.length === 1 ? `"${done[0].title}" done` : `${done.length} more done`} (${total.toLocaleString("en-US")} so far, K to open).`, "good");
    return done;
  }
  tick(dt: number) {
    if (this.game.s.over) return;
    this.refreshEnv();
    this.burnFuel(dt);
    this.earth.tick(dt);
    this.moon?.tick(dt);
    this.game.tick(dt, this.earth.pollution, this.moonPeople, this.env);
    this.tickStation(dt);
    this.tickDoses(dt);
    this.history.sample(this.game, this.earth);
    for (const [k, v] of Object.entries(this.game.lastAte)) this.earth.track(k as "food", -v!);
    if (this.moonPeople) { this.moon!.track("oxygen", -this.moonPeople * MOON_AIR * dt); this.moon!.track("water", -this.moonPeople * MOON_AIR * dt); }
    if (this.game.s.t - this.questAt >= 10) { this.questAt = this.game.s.t; this.checkQuests(); }
    for (const m of [...this.game.s.missions]) {
      m.t += dt;
      if (m.t >= (m.duration ?? MISSION[m.id].duration)) this.complete(m.uid);
    }
  }

  private designs = new Map<string, { key: string; d: string[] }>();
  /** v0.117: the mission as it must be flown today: the Δv to leave outside the transfer window is higher */
  flown(id: string) {
    const def = MISSION[id], extra = Math.round(windowPenalty(def.target, this.env.skyMs) * 10) / 10;
    return extra > 0 ? { ...def, needs: { ...def.needs, dv: Math.round((def.needs.dv + extra) * 10) / 10 } } : def;
  }
  /** The cheapest craft that can fly this mission with what you know now. */
  design(id: string) {
    const m = this.flown(id), key = `${this.game.techVersion}|${m.needs.dv}`;
    let e = this.designs.get(id);
    if (!e || e.key !== key) { e = { key, d: autoDesign(m, this.game.has) }; this.designs.set(id, e); }
    return e.d;
  }
  /** Supplies plus the craft. */
  totalCost(id: string, design = this.design(id)) {
    const hw = craftCost(design);
    // v0.116: a recovered booster makes the hardware about half price; propellant is bought new every time
    if (this.reuseReady) for (const k of Object.keys(hw) as (keyof typeof hw)[]) if (k !== "fuel") hw[k] = Math.ceil(hw[k]! * REUSE_COST);
    return addCost(MISSION[id].cost, hw);
  }
  /** v0.116: a recovered booster is standing by */
  get reuseReady() { return this.game.has("reusable_boosters") && (this.game.s.boosters?.length ?? 0) > 0; }

  /** Why a mission can't launch right now, or null if it can. */
  blocker(id: string, design?: string[]): string | null {
    const def = MISSION[id], g = this.game;
    if (!g.has(def.requires)) return `Needs ${def.requires.replace(/_/g, " ")}`;
    for (const a of def.after ?? []) if (!g.s.flown[a]) return `Fly "${MISSION[a].name}" first`;
    if (!g.s.builds.launchpad) return "Needs a launch pad";
    if (def.once && (g.s.flown[id] || g.s.missions.some((m) => m.id === id))) return g.s.flown[id] ? "Done" : "In flight";
    if (def.effect === "moonCrew" && !this.moon) return "Needs a Moon base";
    const st = g.s.station, going = (e: string) => g.s.missions.some((m) => MISSION[m.id].effect === e);
    if ((def.effect === "stationCrew" || def.effect === "stationCargo" || def.effect === "stationModule") && !st) return "Needs a space station in orbit";
    if (def.effect === "stationCore" && st) return "A station is already up";
    if (st && def.effect === "stationCrew" && (st.crew.length + 3 > berths(st.modules) || going("stationCrew"))) return "No free berths aboard";
    if (st && def.effect === "stationModule" && (st.modules >= MAX_MODULES || going("stationModule"))) return st.modules >= MAX_MODULES ? "The station is complete" : "A module is on its way";
    const d = design ?? this.design(id);
    const bad = problems(d, this.flown(id));
    if (bad.length) return bad[0];
    if (!g.canAfford(this.totalCost(id, d))) return "Not enough materials";
    if (def.crew && this.earth.idleWorkers < def.crew) return `Needs ${def.crew} idle workers on Earth`;
    if (def.crew && this.earth.workers.filter((u) => !u.job && this.canFly(u.name)).length < def.crew) return `Needs ${def.crew} idle workers under the ${CAREER_MSV} mSv career limit`;
    return null;
  }

  available() { return MISSIONS.filter((m) => this.game.has(m.requires)); }

  /** v0.60: the chance the next launch fails. Early rockets failed about a third of the time (Vanguard, Juno, early Atlas);
   *  every flight flown or lost teaches something, and test stands, telemetry, guidance, tracking and quality control each cut it. */
  launchRisk() {
    const g = this.game, n = Object.values(g.s.flown).reduce((a, b) => a + b, 0) + (g.s.failed ?? 0);
    let p = 0.03 + 0.25 * Math.pow(0.8, n);
    for (const [t, m] of [["telemetry", 0.8], ["inertial_guidance", 0.85], ["tracking_network", 0.85], ["turbopumps", 0.9], ["statistical_quality", 0.8]] as const) if (g.has(t)) p *= m;
    if (this.earth.buildings.some((b) => b.kind === "teststand")) p *= 0.6;
    return p;
  }

  launch(id: string, design?: string[]) {
    if (this.blocker(id, design)) return false;
    const def = MISSION[id], g = this.game, d = design ?? this.design(id);
    const crew = def.crew ? this.earth.takeCrew(def.crew, (n) => this.canFly(n)) : [];
    if (!crew) return false;
    g.pay(this.totalCost(id, d));
    // v0.116: fly the most-flown booster first, or a new one
    const s = g.s, reuse = g.has("reusable_boosters"), used = this.reuseReady ? s.boosters!.sort((a, b) => b - a).shift()! : 0;
    // v0.60: rockets fail. The risk falls with every flight you learn from, with tests on the stand and with good instruments
    if (g.random() < this.launchRisk()) {
      g.s.failed = (g.s.failed ?? 0) + 1;
      this.earth.rocketFx(id, true);
      if (used) g.log("The reused booster was lost with it.", "bad");
      const escape = crew.length && g.has("launch_escape");
      if (escape) this.earth.addCrew(crew);
      else for (const name of crew) { g.s.dead++; g.s.deaths.unshift({ name, cause: "a launch failure", t: g.s.t }); }
      g.log(`${def.name} failed on the way up. Everything aboard is lost${crew.length ? escape ? `, but the escape tower pulled ${crew.join(" and ")} clear` : `, and ${crew.join(" and ")} with it` : ""}. Every failure teaches: the next launch is safer.`, "bad");
      this.onMission(`${def.name} failed`);
      g.onStructureChange();
      return true;
    }
    g.s.missions.push({ uid: g.s.nextMission++, id, t: 0, crew, seed: g.random(), craft: [...d], duration: flightTime(d, this.flown(id)) });
    let land: boolean | "crash" | undefined;
    if (reuse) {
      const tries = s.landingTries ?? 0, ok = hash01(this.earth.seed + 97, tries) < landingChance(s.landings ?? 0, tries);
      s.landingTries = tries + 1;
      const flights = used + 1;
      if (ok) {
        s.landings = (s.landings ?? 0) + 1;
        if (flights < BOOSTER_LIFE) { (s.boosters ??= []).push(flights); g.log(`The booster flew back and landed on its legs beside the pad${flights > 1 ? ` (its ${flights}${flights === 2 ? "nd" : flights === 3 ? "rd" : "th"} flight)` : ""}: inspected and refuelled, it can fly again.`, "good"); }
        else g.log(`The booster landed after its ${flights}th flight and is retired: it was rated for ${BOOSTER_LIFE}.`, "good");
      } else g.log("The booster's landing burn came too late and it crashed beside the pad. Every attempt teaches: landings get surer.", "bad");
      land = ok ? true : "crash";
    }
    this.earth.rocketFx(id, false, land);
    g.log(`Launch! ${def.name}${crew.length ? ` with ${crew.join(", ")}` : ""}.`, "hi");
    this.onMission(`${def.name} launched`);
    g.onStructureChange();
    return true;
  }

  private complete(uid: number) {
    const g = this.game;
    const m = g.s.missions.find((x) => x.uid === uid)!;
    const def = MISSION[m.id];
    g.s.missions = g.s.missions.filter((x) => x.uid !== uid);
    g.s.flown[m.id] = (g.s.flown[m.id] ?? 0) + 1;
    if (def.reward.knowledge) g.add("knowledge", def.reward.knowledge * (1 + 0.3 * stats(m.craft ?? []).science));
    if (def.reward.resources) for (const [k, v] of Object.entries(def.reward.resources)) g.s.r[k as "food"] += v!;
    switch (def.effect) {
      case "moonSurvey": g.s.seen.moonSurveyed = 1; break;
      case "moonLanding":
        this.moon = new World(g, "moon", this.earth.seed + 1);
        this.moon.env = this.env;
        this.wire(this.moon);
        this.moon.addCrew(m.crew);
        g.s.builds.lander = 1;
        g.log("The Eagle has landed. You have a base on the Moon.", "hi");
        break;
      case "moonCrew": this.moon?.addCrew(m.crew); break;
      case "stationCore":
        g.s.station = { modules: 1, crew: [], kg: CORE_STORE, life: boostLife(), since: g.s.t };
        g.log("The station core is in orbit at 400 km, solar wings out. It needs a crew, and a cargo ship every few months.", "hi");
        break;
      case "stationCrew":
        if (g.s.station) { g.s.station.crew.push(...m.crew.map((name) => ({ name, t: g.s.t }))); g.log(`${m.crew.join(", ")} docked and floated aboard the station.`, "good"); }
        else this.earth.addCrew(m.crew);
        break;
      case "stationCargo":
        if (g.s.station) { g.s.station.kg += CARGO_KG; g.s.station.life = Math.max(g.s.station.life, boostLife()); g.log("The cargo ship docked: 2.4 tonnes of water, food and air, and a burn that boosted the station back to 400 km.", "good"); }
        break;
      case "stationModule":
        if (g.s.station) { g.s.station.modules++; g.log(`A new module is docked: the station has ${g.s.station.modules} now, with berths for ${berths(g.s.station.modules)}.`, "good"); }
        break;
      case "win":
        g.s.won = true;
        g.log(`The colony ship lands on Mars in year ${Math.floor(g.s.year).toLocaleString("en-US")}.`, "hi");
        this.onWin();
        break;
    }
    if (def.returns) this.earth.addCrew(m.crew);
    // v0.121 fix: the crew must be somewhere (the Moon, the station, home) before the reward can level the colony up,
    // or the newcomer check counts them as missing and three extra people walk into camp
    if (def.reward.xp) g.gainXP(def.reward.xp);
    if (def.effect !== "moonLanding" && def.effect !== "win") g.log(`${def.name} complete.${def.reward.knowledge ? ` +${def.reward.knowledge} knowledge.` : ""}`, "good");
    this.onMission(`${def.name} complete`);
    g.onStructureChange();
  }
}
