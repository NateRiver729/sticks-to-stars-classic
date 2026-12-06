import { classicJobs } from "./classic";
import type { Job } from "./types";

// outputs are per worker per second of work. Field workers gather a load, then walk it home.
export const JOBS: Job[] = classicJobs([
  { id: "gatherer", name: "Gatherer", verb: "Gather sticks, stones and fiber", surface: "earth", color: "#8fae5a", nodes: ["deadwood", "rock", "grass", "flint", "obsidian", "saltlick", "meteorite"], outputs: { sticks: 1, stones: 1, fiber: 1 }, finds: { salt: 0.25, metal: 0.15 } },
  { id: "forager", name: "Forager", verb: "Forage berries", surface: "earth", color: "#c4566b", nodes: ["berry", "nut", "roots", "hive"], outputs: { food: 1.6, nuts: 0.006, honey: 0.03 } },
  { id: "hunter", name: "Hunter", verb: "Follow the game trails with a spear", surface: "earth", color: "#8a5a3a", requires: "spears", nodes: ["game"], outputs: { food: 2.2, hides: 0.33, bone: 0.44, sinew: 0.03, fat: 0.05 } },
  { id: "fisher", name: "Fisher", verb: "Fish from the bank", surface: "earth", color: "#4f8fb0", requires: "fishing", nodes: ["fish"], outputs: { food: 1.8 } },
  { id: "scout", name: "Scout", verb: "Walk into the unknown and see what's there", surface: "earth", color: "#d9c27a", explores: true, outputs: {} },
  { id: "hauler", name: "Hauler", verb: "Haul goods to storage", surface: "earth", color: "#b9a27a", hauls: true, outputs: {} },
  { id: "stargazer", name: "Stargazer", verb: "Watch the sky and keep the calendar", surface: "earth", color: "#9fb0e8", requires: "sky_watching", stations: ["stones", "henge"], outputs: { knowledge: 0.15 } },
  { id: "thinker", name: "Thinker", verb: "Think by the fire", surface: "earth", color: "#7f8fd1", requires: "language", stations: ["campfire", "camp"], outputs: { knowledge: 0.25 } },
  { id: "naturalist", name: "Naturalist", verb: "Study samples at the hut", surface: "earth", color: "#6fb58a", requires: "natural_history", stations: ["naturalist"], outputs: { knowledge: 0.12 } },
  // v0.146: the stone chain. Per worker per game minute: a nodule shaped into a core sheds about 40% as chips;
  // blades take more edge from a core than flakes (Muller and Clarkson, PLoS ONE 2016); retouch takes a quarter off
  // v0.156: cord, the first made material after stone tools. Fibre is stripped, twisted and plied (a quarter or more
  // is lost as pith and short ends); cord is twined into baskets and tied into snares and nets, which all wear out.
  { id: "cordmaker", name: "Cordmaker", verb: "Twist cord; twine baskets, snares and nets", surface: "earth", color: "#a88a5a", requires: "cordage", stations: ["fibreshelter"], outputs: { cord: 0.05, baskets: 0.04, snares: 0.035, nets: 0.04 },
    recipes: [
      { id: "cord", name: "Twist cord", inputs: { fiber: 0.07 }, outputs: { cord: 0.05 } },
      { id: "baskets", name: "Twine baskets", requires: "baskets", inputs: { fiber: 0.025, sticks: 0.015, cord: 0.004 }, outputs: { baskets: 0.04 } },
      // v0.191: bow drills: a hardwood spindle, a soft-wood hearth board and a cord bow; boards burn through
      { id: "firedrills", name: "Make bow drills", requires: "fire_drill", inputs: { sticks: 0.02, cord: 0.002 }, outputs: { firedrills: 0.02 } },
      // v0.193: things that wear out: rafts soak and sink, bedding is burned and relaid, capes fray
      { id: "rafts", name: "Lash rafts", requires: "rafts", inputs: { sticks: 0.08, cord: 0.004 }, outputs: { rafts: 0.08 } },
      { id: "bedding", name: "Lay bedding mats", requires: "bedding", inputs: { fiber: 0.05 }, outputs: { bedding: 0.05 } },
      // v0.271: a bent stick frame laced with strips of cured skin and tied on with cord
      // v0.286: straw combed straight and tied in bundles
      { id: "thatch", name: "Tie thatch bundles", requires: "thatching", inputs: { straw: 0.04, cord: 0.002 }, outputs: { thatch: 0.04 } },
      // v0.285: a wicker funnel into a closed basket
      // v0.297: a beam carved to sit on the oxen's necks, strapped with rawhide
      // v0.308: a trunk split, charred and scraped hollow with ground stone adzes, which wear down
      { id: "canoes", name: "Hollow out dugout canoes", requires: "dugouts", inputs: { sticks: 0.05, groundaxes: 0.001 }, outputs: { canoes: 0.04 } },
      { id: "yokes", name: "Carve ox yokes", requires: "ox_yokes", inputs: { sticks: 0.032, skins: 0.004 }, outputs: { yokes: 0.03 } },
      { id: "fishtraps", name: "Weave fish traps", requires: "fish_traps", inputs: { sticks: 0.03, fiber: 0.02, cord: 0.004 }, outputs: { fishtraps: 0.05 } },
      { id: "snowshoes", name: "Lace snowshoes", requires: "snowshoes", inputs: { sticks: 0.03, skins: 0.004, cord: 0.003 }, outputs: { snowshoes: 0.035 } },
      // v0.278: rods woven between uprights into panels for folding the flock at night
      { id: "hurdles", name: "Weave wattle hurdles", requires: "hurdles", inputs: { sticks: 0.08, cord: 0.002 }, outputs: { hurdles: 0.075 } },
      { id: "raincapes", name: "Twine rain capes", requires: "rain_capes", inputs: { fiber: 0.04, cord: 0.002 }, outputs: { raincapes: 0.04 } },
      { id: "snares", name: "Set up snares", requires: "snares", inputs: { cord: 0.025, sticks: 0.012 }, outputs: { snares: 0.035 } },
      { id: "nets", name: "Knot nets", requires: "nets", inputs: { cord: 0.045 }, outputs: { nets: 0.04 } },
    ] },
  // v0.157: hunting weapons are made and wear out. A spear is shaved from one shaft; darts and arrows are shafted,
  // tipped with points from the knapping floor and bound with glue or cord; a bow is tillered from a stave and strung.
  { id: "weaponmaker", name: "Weapon maker", verb: "Shave spears, tiller bows, shaft and tip darts and arrows", surface: "earth", color: "#8a6a44", requires: "spears", stations: ["huntbench"], outputs: { spears: 0.05, darts: 0.025, bows: 0.035, arrows: 0.016 },
    recipes: [
      // spear shafts and bow staves are cut from straight saplings, not split from logs
      { id: "spears", name: "Shave spears", inputs: { sticks: 0.06 }, outputs: { spears: 0.05 } },
      { id: "darts", name: "Shaft darts", requires: "spear_thrower", inputs: { sticks: 0.02, points: 0.006, hideglue: 0.002 }, outputs: { darts: 0.025 } },
      { id: "darts_cord", name: "Bind darts with cord", requires: "spear_thrower", inputs: { sticks: 0.02, points: 0.006, cord: 0.003 }, outputs: { darts: 0.025 } },
      { id: "bows", name: "Tiller bows", requires: "bow", inputs: { sticks: 0.04, cord: 0.004 }, outputs: { bows: 0.035 } },
      // v0.191: sinew from the hunters' kills: a bowstring and a binding that shrinks tight as it dries
      { id: "bows_sinew", name: "String bows with sinew", requires: "bow", inputs: { sticks: 0.04, sinew: 0.003 }, outputs: { bows: 0.035 } },
      { id: "darts_sinew", name: "Bind darts with sinew", requires: "spear_thrower", inputs: { sticks: 0.02, points: 0.006, sinew: 0.002 }, outputs: { darts: 0.025 } },
      // v0.193: poison is made, a little at a time, from plants the foragers bring in
      { id: "poison", name: "Brew arrow poison", requires: "arrow_poison", inputs: { food: 0.01 }, outputs: { poison: 0.002 } },
      { id: "arrows", name: "Fletch arrows", requires: "bow", inputs: { sticks: 0.012, points: 0.004, cord: 0.002 }, outputs: { arrows: 0.016 } },
    ] },
  { id: "knapper", name: "Knapper", verb: "Shape cores, strike blanks and retouch tools", surface: "earth", color: "#9a8f80", requires: "stone_tools", stations: ["knapfloor"], outputs: { cores: 0.07, blanks: 0.045, stonetools: 0.03, debitage: 0.05, axes: 0.045, points: 0.025, bonetools: 0.012, firekits: 0.01, sickles: 0.014 },
    recipes: [
      // v0.243: fresh floorstone from the seam is free of frost cracks: more of each nodule becomes a core
      { id: "cores_floor", name: "Shape cores from floorstone", requires: "flint_mines", inputs: { floorstone: 0.1 }, outputs: { cores: 0.08, debitage: 0.02 } },
      { id: "cores", name: "Shape cores", inputs: { stones: 0.12 }, outputs: { cores: 0.07, debitage: 0.05 } },
      // v0.243: down the shaft to the seam with antler picks, which snap and wear (Grimes Graves left hundreds); most of what comes up is chalk
      { id: "floorstone", name: "Dig floorstone", requires: "flint_mines", inputs: { stones: 0.06, bone: 0.003, sticks: 0.004 }, outputs: { floorstone: 0.05, debitage: 0.01 } },
      // v0.230: heat treatment: cores baked slowly under sand and a fire; a few crack, the rest knap like glass
      { id: "heattreat", name: "Heat-treat cores", requires: "heat_treated_stone", inputs: { cores: 0.06, wood: 0.012 }, outputs: { heatcores: 0.057, debitage: 0.003 } },
      { id: "blades_ht", name: "Strike blades from treated cores", requires: "blades", inputs: { heatcores: 0.06 }, outputs: { blanks: 0.054, debitage: 0.006 } },
      { id: "levallois_ht", name: "Strike Levallois flakes from treated cores", requires: "heat_treated_stone", inputs: { heatcores: 0.06 }, outputs: { blanks: 0.048, debitage: 0.012 } },
      { id: "blades", name: "Strike blades", requires: "blades", inputs: { cores: 0.06 }, outputs: { blanks: 0.045, debitage: 0.015 } },
      // v0.155: a Levallois core is shaped so each strike takes off a flake of planned size: more blanks, less shatter
      { id: "levallois", name: "Strike Levallois flakes", requires: "prepared_cores", inputs: { cores: 0.06 }, outputs: { blanks: 0.04, debitage: 0.02 } },
      { id: "flakes", name: "Strike flakes", inputs: { cores: 0.06 }, outputs: { blanks: 0.03, debitage: 0.03 } },
      // v0.296: a beam of antler cut to a billet and wrapped for the grip
      { id: "billets", name: "Cut antler billets", requires: "soft_hammers", inputs: { bone: 0.02, skins: 0.001 }, outputs: { billets: 0.018 } },
      // v0.159: groove-and-splinter: long bones grooved with a burin, snapped and ground into awls and needles
      // v0.307: a bone or antler point with barbs grooved along one side, lashed with sinew
      // v0.318: fine sandstone split and rubbed into flat bars; the coarse ones are thrown back
      { id: "whetstones", name: "Shape whetstones", requires: "whetstones", inputs: { stones: 0.02 }, outputs: { whetstones: 0.012, debitage: 0.008 } },
      // v0.325: a blade retouched steep at one end, for scraping hides
      { id: "scrapers", name: "Retouch endscrapers", requires: "endscrapers", inputs: { blanks: 0.01 }, outputs: { scrapers: 0.008 } },
      { id: "harpoons", name: "Cut barbed harpoons", requires: "harpoons", inputs: { bone: 0.008, sinew: 0.001, stonetools: 0.0003 }, outputs: { harpoons: 0.007 } },
      { id: "bonework", name: "Groove and grind bone", requires: "bone_tools", inputs: { bone: 0.02, stonetools: 0.0005 }, outputs: { bonetools: 0.012 } },
      // v0.160: a flint striker, a pyrite nodule and a pouch of tinder fungus
      { id: "firekit", name: "Make fire kits", requires: "strike_a_light", inputs: { blanks: 0.004, stones: 0.006, fiber: 0.002 }, outputs: { firekits: 0.01 } },
      // v0.164: flint blades set in a row along a grooved haft with glue
      { id: "sickles", name: "Set sickle blades", requires: "sickles", inputs: { blanks: 0.008, sticks: 0.006, hideglue: 0.001 }, outputs: { sickles: 0.014 } },
      { id: "retouch", name: "Retouch tools", inputs: { blanks: 0.04 }, outputs: { stonetools: 0.03, debitage: 0.01 } },
      // v0.147: tools for particular trades, made from the same blanks
      // v0.237: Neolithic axes: a roughout knapped from a big nodule, then ground for days on a slab; the slab and grit wear away too
      { id: "roughout", name: "Rough out axe blanks", requires: "ground_axes", inputs: { stones: 0.1 }, outputs: { roughouts: 0.045, debitage: 0.055 } },
      { id: "grind", name: "Grind and polish axes", requires: "ground_axes", inputs: { roughouts: 0.03, stones: 0.012, sticks: 0.012, fiber: 0.003 }, outputs: { groundaxes: 0.02, debitage: 0.022 } },
      { id: "axes", name: "Haft axes", requires: "hafting", inputs: { blanks: 0.025, sticks: 0.02, fiber: 0.006 }, outputs: { axes: 0.045, debitage: 0.006 } },
      { id: "axes_glue", name: "Haft axes with glue", requires: "hafting", inputs: { blanks: 0.025, sticks: 0.02, hideglue: 0.003 }, outputs: { axes: 0.045, debitage: 0.003 } },
      // v0.155: microliths: a few grams of bladelet each, set in a row with glue, so a blank tips three times the darts
      // v0.189: birch bark peeled from saplings, rolled and cooked without air under a fire of wood; about a tenth comes out as glue
      { id: "tar", name: "Cook birch tar", requires: "birch_tar", inputs: { sticks: 0.04, wood: 0.01 }, outputs: { birchtar: 0.004 } },
      // v0.190: ochre lumps picked from the stone pile, roasted yellow to red and ground; most of the rock is waste grit
      { id: "ochre", name: "Roast and grind ochre", requires: "ochre", inputs: { stones: 0.03, wood: 0.004 }, outputs: { ochre: 0.008, debitage: 0.02 } },
      { id: "axes_tar", name: "Haft axes with birch tar", requires: "birch_tar", inputs: { blanks: 0.025, sticks: 0.02, birchtar: 0.002 }, outputs: { axes: 0.045, debitage: 0.002 } },
      { id: "microliths_tar", name: "Set microliths in birch tar", requires: "microliths", inputs: { blanks: 0.008, sticks: 0.014, birchtar: 0.003 }, outputs: { points: 0.025 } },
      { id: "microliths", name: "Set microlith barbs", requires: "microliths", inputs: { blanks: 0.008, sticks: 0.014, hideglue: 0.003 }, outputs: { points: 0.025 } },
      { id: "points", name: "Make points", requires: "spear_thrower", inputs: { blanks: 0.02, sticks: 0.01 }, outputs: { points: 0.025, debitage: 0.005 } },
    ] },
  // v0.148: threshing and winnowing. A man with a flail threshed about 200 kg of grain in a ten-hour day; sheaves are
  // about half grain by weight, the rest straw and chaff. A threshing sledge set with flint blades (the tribulum,
  // dragged by oxen) does about three times as much and chops the straw for fodder, wearing out its blades.
  { id: "thresher", name: "Thresher", verb: "Thresh the sheaves and winnow the grain", surface: "earth", color: "#d8b85a", requires: "farming", stations: ["threshfloor"], outputs: { grain: 0.3, straw: 0.24, chaff: 0.06 },
    recipes: [
      { id: "sledge", name: "Sledge threshing", requires: "threshing_sledge", inputs: { sheaves: 1.8, blanks: 0.002 }, outputs: { grain: 0.9, straw: 0.72, chaff: 0.18 } },
      { id: "flail", name: "Flail and winnow", inputs: { sheaves: 0.6 }, outputs: { grain: 0.3, straw: 0.24, chaff: 0.06 } },
    ] },
  // v0.149: the hide chain. Fleshing, braining and smoking a deer hide is a day or two of work for 2 to 3 kg of
  // buckskin; the scrapings boil down to glue. A set of sewn clothes is about 3 kg and 20 hours of sewing.
  { id: "hideworker", name: "Hide worker", verb: "Flesh, brain-tan and smoke hides; sew clothing", surface: "earth", color: "#c9a27a", requires: "hide_curing", stations: ["hiderack"], outputs: { skins: 0.006, hideglue: 0.0015, clothing: 0.0025, waterskins: 0.003 },
    recipes: [
      { id: "cure", name: "Cure skins", inputs: { hides: 0.012, stonetools: 0.0002 }, outputs: { skins: 0.006, hideglue: 0.0015 } },
      // v0.159: an eyed bone needle draws the thread through in one movement; with only a flint awl every stitch is pierced first, then threaded: half the pace
      // v0.253: lye from ash made caustic with slaked lime, boiled with fat until it saponifies, then salted out
      { id: "soap", name: "Boil soap", requires: "soap_making", inputs: { fat: 0.02, potash: 0.003, lime: 0.002, wood: 0.1 }, outputs: { soap: 0.022 } },
      { id: "sew", name: "Sew clothing with bone needles", requires: "sewn_clothing", inputs: { skins: 0.0025, fiber: 0.0002, bonetools: 0.00004 }, outputs: { clothing: 0.0025 } },
      // v0.160: a whole skin, legs tied off and seams sealed with glue
      { id: "waterskin", name: "Sew water skins", requires: "water_skins", inputs: { skins: 0.003, hideglue: 0.0004 }, outputs: { waterskins: 0.003 } },
      { id: "sew_awl", name: "Sew clothing with a flint awl", requires: "sewn_clothing", inputs: { skins: 0.00125, fiber: 0.0001, stonetools: 0.0001 }, outputs: { clothing: 0.00125 } },
    ] },
  // v0.151: preserving. A smoker dries about 20 kg of fresh food a day (2 food units a minute; one unit is 10 g)
  // into a third of the weight, losing a tenth of the calories to the fire and the drip; salt makes it faster.
  { id: "smoker", name: "Smoker", verb: "Smoke and dry meat and fish", surface: "earth", color: "#8a3f2a", requires: "preserving", stations: ["smokerack"], outputs: { drymeat: 0.0069 },
    recipes: [
      { id: "salt", name: "Salt and dry", requires: "salt_making", inputs: { food: 3, salt: 0.002 }, outputs: { drymeat: 0.0108 } },
      { id: "shives", name: "Smoke over shives", requires: "flax", inputs: { food: 2, shives: 0.015 }, outputs: { drymeat: 0.0069 } },
      // v0.242: bone grease: about a sixth of a long bone's weight is grease, freed by smashing and simmering with hot stones;
      // pemmican: dried meat pounded to powder and bound with as much again of grease, keeps for years
      { id: "grease", name: "Render bone grease", requires: "bone_grease", inputs: { bone: 0.05, stones: 0.005, wood: 0.008 }, outputs: { fat: 0.007, food: 0.004 } },
      { id: "pemmican", name: "Pound pemmican", requires: "bone_grease", inputs: { drymeat: 0.005, fat: 0.004 }, outputs: { pemmican: 0.009 } },
      // v0.248: soot from a smoky lamp scraped off and ground into boiled oil varnish: Gutenberg's ink was more paint than ink
      { id: "ink", name: "Grind lampblack ink", requires: "printing_press", inputs: { fat: 0.004, wood: 0.002 }, outputs: { ink: 0.004 } },
      { id: "smoke", name: "Smoke over the fire", inputs: { food: 2, wood: 0.01 }, outputs: { drymeat: 0.0069 } },
    ] },
  // v0.153: cheese. A cheesemaker handles about 100 litres of milk a day; ten litres make a kilogram
  { id: "cheesemaker", name: "Cheesemaker", verb: "Curdle, drain, press and salt cheese", surface: "earth", color: "#e6c35c", requires: "cheese", stations: ["dairy"], outputs: { cheese: 0.01 },
    recipes: [
      { id: "salted", name: "Salted hard cheese", requires: "salt_making", inputs: { milk: 0.11, salt: 0.0005 }, outputs: { cheese: 0.011 } },
      { id: "soft", name: "Soft sour cheese", inputs: { milk: 0.1 }, outputs: { cheese: 0.009 } },
    ] },
  // v0.154: linen. Breaking and scutching by hand gives about a kilogram of line an hour from seven of straw;
  // a drop spindle spins only some tens of grams of thread an hour, so it took several spinners to keep a weaver busy
  { id: "flaxdresser", name: "Flax dresser", verb: "Ret, break and scutch the flax", surface: "earth", color: "#b8a46a", requires: "flax", stations: ["flaxyard"], inputs: { flaxstraw: 0.12 }, outputs: { line: 0.015, tow: 0.012, shives: 0.07 } },
  { id: "spinner", name: "Spinner", verb: "Spin thread on a drop spindle", surface: "earth", color: "#efe6cf", requires: "spindle_whorls", stations: ["flaxyard", "loomhouse"], outputs: { yarn: 0.011 },
    recipes: [
      { id: "linen", name: "Spin linen thread", inputs: { line: 0.0115 }, outputs: { yarn: 0.011 } },
      { id: "tow", name: "Spin tow", inputs: { tow: 0.013 }, outputs: { yarn: 0.011 } },
      { id: "wild", name: "Spin wild fibre and wool", inputs: { fiber: 0.016 }, outputs: { yarn: 0.011 } },
    ] },
  { id: "woodcutter", name: "Woodcutter", verb: "Chop trees", surface: "earth", color: "#a8743f", requires: "stone_tools", nodes: ["tree"], outputs: { wood: 1.5, leafhay: 0.3 } },
  { id: "digger", name: "Clay digger", verb: "Dig clay", surface: "earth", color: "#c98a5a", requires: "pottery", nodes: ["clay"], outputs: { clay: 1.4 } },
  { id: "farmer", name: "Farmer", verb: "Farm a field", surface: "earth", color: "#d8c45a", requires: "farming", stations: ["farm"], outputs: { sheaves: 0.8, pulses: 0.25, cane: 0.5, flaxstraw: 0.5 } },
  { id: "quarrier", name: "Quarrier", verb: "Cut limestone from outcrops", surface: "earth", color: "#d8d1b8", requires: "lime_burning", nodes: ["rock"], rocks: ["limestone", "marble"], takes: "limestone", outputs: { limestone: 1 } },
  { id: "limeburner", name: "Lime burner", verb: "Burn lime at the lime kiln", surface: "earth", color: "#e8e4d8", requires: "lime_burning", stations: ["limekiln"], outputs: { lime: 0.28, cement: 0.3 },
    // CaCO3 -> CaO + CO2 loses 44% of the mass; Portland clinker is about 3 parts limestone to 1 of clay
    recipes: [
      { id: "lime", name: "Quicklime", inputs: { limestone: 0.5, wood: 0.4 }, outputs: { lime: 0.28 }, fuel: "wood", minTemp: 800, process: ["lime_burning"] },
      // v0.234: quicklime dropped into water boils and swells to slaked lime (CaO + H2O -> Ca(OH)2, 1.32 kg per kg), then is kept
      // wet in a pit as putty for months; it sets again in the air by taking back CO2
      { id: "slake", name: "Slake lime to putty", requires: "plaster", inputs: { lime: 0.2 }, air: 0.065, outputs: { limeputty: 0.264 }, process: ["slaking"] },
      { id: "cement", name: "Portland cement", requires: "concrete", inputs: { limestone: 0.45, clay: 0.15, coal: 0.12 }, outputs: { cement: 0.3 }, fuel: "charcoal", minTemp: 1000, process: ["clinkering"] },
    ] },
  { id: "builder", name: "Builder", verb: "Mend worn buildings and bridges", surface: "earth", color: "#c9a56a", requires: "masonry", repairs: true, outputs: { knowledge: 0.01 } },
  { id: "herder", name: "Herder", verb: "Tend the herd on the pasture", surface: "earth", color: "#9c7b54", requires: "animal_husbandry", stations: ["pasture"], outputs: { milk: 0.05, hay: 0.15, manure: 1 } },
  { id: "tanner", name: "Tanner", verb: "Soak hides in oak-bark pits until they turn to leather", surface: "earth", color: "#8a5a34", requires: "bark_tanning", stations: ["tannery"], inputs: { hides: 0.3, wood: 0.15 }, outputs: { leather: 0.12 }, pollution: 0.002 },
  { id: "weaver", name: "Weaver", verb: "Weave cloth at the loom", surface: "earth", color: "#d8cba8", requires: "looms", stations: ["loomhouse", "textilemill"], inputs: { yarn: 0.13 }, outputs: { cloth: 0.12 } },
  // v0.150: the pottery chain. Clay is prepared (with temper once known), shaped and dried to greenware, and fired;
  // the firing breaks some, and the wasters are crushed back into grog. Each step takes the potter's time, so the
  // rates are three times the old single step's. A jar is 8 kg of fired clay.
  { id: "potter", name: "Potter", verb: "Prepare clay, shape and dry jars, and fire them", surface: "earth", color: "#c07a4a", requires: "pottery", stations: ["potteryard"], outputs: { claybody: 1.6, greenware: 1.5, pots: 0.18, wasters: 0.115 },
    recipes: [
      { id: "fire", name: "Fire the jars", inputs: { greenware: 1.5, wood: 0.36 }, outputs: { pots: 0.18, wasters: 0.115 } },
      // v0.279: thick, heavily tempered cups for the smelters, fired hard; a few crack in the kiln
      // v0.313: glazed porcelain bells with ribbed skirts, fired hard; some crack in the kiln
      { id: "insulators", name: "Fire porcelain insulators", requires: "transformers", inputs: { claybody: 0.02, wood: 0.01 }, outputs: { insulators: 0.015, wasters: 0.003 } },
      { id: "crucibles", name: "Make crucibles", requires: "crucibles", inputs: { claybody: 0.4, wood: 0.15 }, outputs: { crucibles: 0.3, wasters: 0.05 } },
      { id: "shape", name: "Shape and dry", inputs: { claybody: 1.6 }, outputs: { greenware: 1.5 } },
      { id: "grog", name: "Temper with grog", requires: "clay_temper", inputs: { clay: 1.4, wasters: 0.25 }, outputs: { claybody: 1.6 } },
      { id: "grit", name: "Temper with crushed flint", requires: "clay_temper", inputs: { clay: 1.4, debitage: 0.25 }, outputs: { claybody: 1.6 } },
      { id: "chaffclay", name: "Temper with chaff", requires: "clay_temper", inputs: { clay: 1.5, chaff: 0.15 }, outputs: { claybody: 1.6 } },
      { id: "plain", name: "Plain clay", inputs: { clay: 1.65 }, outputs: { claybody: 1.6 } },
    ] },
  { id: "brickmaker", name: "Brickmaker", verb: "Fire bricks at a kiln", surface: "earth", color: "#b5523c", requires: "kilns", stations: ["kiln"], inputs: { clay: 0.4, wood: 0.1 }, outputs: { bricks: 0.35 } },
  { id: "scholar", name: "Scholar", verb: "Study at the library", surface: "earth", color: "#5e7fd6", requires: "writing", stations: ["library"], outputs: { knowledge: 0.5 } },
  { id: "scribe", name: "Scribe", verb: "Copy what is known onto the local writing medium", surface: "earth", color: "#b8a070", requires: "writing", stations: ["library"], outputs: { texts: 0.05 } },
  { id: "miner", name: "Miner", verb: "Mine ore", surface: "earth", color: "#8a8f99", requires: "mining", nodes: ["ore", "coppervein", "galena", "tinlode", "pitchblende"], outputs: { ore: 1, copperore: 1, leadore: 1, tinore: 0.8, uraniumore: 0.9 } },
  { id: "shaftminer", name: "Shaft miner", verb: "Sink the shaft and work the deep ore", surface: "earth", color: "#6d7380", requires: "shaft_mining", stations: ["mineshaft"], inputs: { wood: 0.02 }, outputs: { ore: 0.9, copperore: 0.9, leadore: 0.9, tinore: 0.7, coal: 0.9, calamine: 0.27, barite: 0.22, fluorspar: 0.09 } },
  { id: "prospector", name: "Prospector", verb: "Search the land for buried ore", surface: "earth", color: "#c9a14a", requires: "prospecting", prospects: true, outputs: { knowledge: 0.03 } },
  { id: "panner", name: "Panner", verb: "Pan river gravel for tin", surface: "earth", color: "#7fb0c4", requires: "panning", nodes: ["placer"], outputs: { tinore: 0.35 } },
  { id: "collier", name: "Charcoal burner", verb: "Burn charcoal in a clamp", surface: "earth", color: "#3a3330", requires: "charcoal_burning", stations: ["clamp"], inputs: { wood: 0.8 }, outputs: { charcoal: 0.18 }, pollution: 0.004 },
  { id: "smelter", name: "Smelter", verb: "Smelt metal at a furnace", surface: "earth", color: "#e0743a", requires: "smelting", stations: ["furnace"], outputs: { lead: 0.14, copper: 0.077, tin: 0.144, bronze: 0.25, metal: 0.216, slag: 0.45 }, pollution: 0.01,
    // per worker per game minute, at the ore grade each recipe is balanced for (REF_GRADE): richer ore gives more metal
    recipes: [
      // v0.231: galena lead carries about 0.3% silver; cupelling burns the lead to litharge (PbO, 1.08 kg per kg) in a dish of lime-rich clay or bone ash
      { id: "cupel", name: "Cupel silver", requires: "cupellation", inputs: { lead: 0.2, charcoal: 0.04, clay: 0.003 }, air: 0.016, outputs: { silver: 0.0006, litharge: 0.215 }, fuel: "charcoal", minTemp: 950, process: ["cupellation"], pollution: 0.006 },
      { id: "litharge", name: "Smelt litharge back to lead", requires: "cupellation", inputs: { litharge: 0.22, charcoal: 0.03 }, outputs: { lead: 0.195 }, fuel: "charcoal", minTemp: 700, process: ["lead_reduction"] },
      { id: "lead", name: "Lead", inputs: { leadore: 0.5, wood: 0.15 }, outputs: { lead: 0.135, slag: 0.3 }, fuel: "wood", minTemp: 800, ore: "leadore", process: ["lead_roasting", "lead_reduction"] },
      { id: "copper", name: "Copper", inputs: { copperore: 0.6, charcoal: 0.1 }, outputs: { copper: 0.077, slag: 0.45 }, fuel: "charcoal", minTemp: 1100, ore: "copperore", process: ["copper_smelting"] },
      { id: "tin", name: "Tin", inputs: { tinore: 0.4, charcoal: 0.08 }, outputs: { tin: 0.144, slag: 0.22 }, fuel: "charcoal", minTemp: 1000, ore: "tinore", process: ["tin_smelting"] },
      { id: "bronze", name: "Bronze", requires: "bronze_working", inputs: { copper: 0.22, tin: 0.03, charcoal: 0.03 }, outputs: { bronze: 0.25 }, fuel: "charcoal", minTemp: 1050 },
      // v0.258: zinc cannot be smelted as a metal below 907 °C (it boils off), so it is soaked into copper from roasted calamine in a sealed crucible
      { id: "brass", name: "Cementation brass", requires: "brass_making", inputs: { copper: 0.2, calamine: 0.12, charcoal: 0.06 }, outputs: { brass: 0.26 }, fuel: "charcoal", minTemp: 1000 },
      { id: "iron", name: "Bloomery iron", requires: "iron_smelting", inputs: { ore: 0.8, charcoal: 0.2 }, outputs: { metal: 0.216, slag: 0.5 }, fuel: "charcoal", minTemp: 1200, ore: "ore", process: ["bloomery", "charcoal"] },
    ] },
  { id: "coalminer", name: "Coal miner", verb: "Mine coal", surface: "earth", color: "#4a4d55", requires: "coal", nodes: ["coal"], outputs: { coal: 1 }, pollution: 0.03 },
  { id: "engineman", name: "Engine man", verb: "Fire the boiler and mind the engine", surface: "earth", color: "#a0603a", requires: "steam_power", stations: ["steamengine", "powerstation"], outputs: { knowledge: 0.005 }, pollution: 0.03 },
  // v0.167: the smith makes and remakes everyone's tools (bronze, then iron) as well as spare parts for machines
  { id: "smith", name: "Smith", verb: "Forge tools and spare parts at the workshop", surface: "earth", color: "#7a6a5a", requires: "bronze_working", stations: ["workshop"], inputs: { metal: 0.03, wood: 0.04, charcoal: 0.02 }, outputs: { spares: 0.02, metaltools: 0.027 },
    recipes: [
      { id: "bronzetools", name: "Cast and hammer bronze tools", requires: "bronze_working", inputs: { bronze: 0.02, wood: 0.02, charcoal: 0.01 }, outputs: { metaltools: 0.018 } },
      { id: "irontools", name: "Forge iron tools", requires: "metal_tools", inputs: { metal: 0.03, wood: 0.02, charcoal: 0.02 }, outputs: { metaltools: 0.027 } },
      // v0.245: corrugated Corten panels welded to a frame with corner castings (ISO 668: 2.3 t of steel for a 20-foot box)
      { id: "containers", name: "Weld shipping containers", requires: "containerization", inputs: { steel: 0.1 }, outputs: { containers: 0.095 } },
      // v0.248: type metal: lead hardened with tin (and antimony, later) so the face stays sharp, cast in a hand mould from punched matrices
      { id: "type", name: "Cast type", requires: "printing_press", inputs: { lead: 0.08, tin: 0.015, charcoal: 0.01 }, outputs: { typemetal: 0.093 } },
      // v0.255: high-speed steel (tungsten and chromium in the steel, Taylor and White, 1900) forged, hardened and ground to a cutting edge
      // v0.280: a copper body, a glass and a fine iron gauze chimney
      { id: "davylamps", name: "Make safety lamps", requires: "safety_lamp", inputs: { copper: 0.005, metal: 0.003, glass: 0.001 }, outputs: { davylamps: 0.009 } },
      // v0.277: wheels of woven wire, hub motors and silver-zinc cells for the lunar rovers
      // v0.299: a copper barrel and piston with leather valves, pumping air out of a glass bell jar
      { id: "airpumps", name: "Make air pumps", requires: "experiment", inputs: { copper: 0.006, glass: 0.002 }, outputs: { airpumps: 0.007 } },
      // v0.314: aluminium-1% silicon drawn through diamond dies to 25 micrometres; breaks and scrap at each pass
      // v0.321: copper-graphite brushes for the dynamos: coke and copper powder bound with pitch and baked
      { id: "brushes", name: "Bake dynamo brushes", requires: "dynamo", inputs: { coke: 0.008, copper: 0.004, tar: 0.002 }, outputs: { brushes: 0.012 } },
      { id: "bondwire", name: "Draw bonding wire", requires: "integrated_circuits", inputs: { aluminium: 0.003 }, outputs: { bondwire: 0.0027 } },
      // v0.312: a detent escapement, bimetal balance and fusee in copper-alloy plates, gimballed in a box
      { id: "chronometers", name: "Build chronometers", requires: "marine_chronometer", inputs: { steel: 0.002, copper: 0.003 }, outputs: { chronometers: 0.004 } },
      // v0.310: an iron movement with a deadbeat escapement and a seconds pendulum
      { id: "regulators", name: "Build regulator clocks", requires: "pendulum_clocks", inputs: { metal: 0.005, copper: 0.002 }, outputs: { regulators: 0.006 } },
      // v0.309: hinged wooden leaves recessed and filled with blackened beeswax, and a cast bronze stylus
      { id: "tablets", name: "Make wax tablets", requires: "natural_philosophy", inputs: { sticks: 0.004, wax: 0.002, bronze: 0.0005 }, outputs: { tablets: 0.006 } },
      // v0.298: nested bronze rings graduated for the sky
      { id: "armillaries", name: "Cast armillary spheres", requires: "astronomy", inputs: { bronze: 0.007 }, outputs: { armillaries: 0.006 } },
      // v0.287: two parts copper to one of tin, cast and polished to a parabola
      // v0.289: forged cones on bearings, hard-faced teeth
      { id: "conebits", name: "Forge roller-cone bits", requires: "tricone_bit", inputs: { steel: 0.02, metal: 0.004 }, outputs: { conebits: 0.022 } },
      { id: "specula", name: "Cast speculum mirrors", requires: "reflecting_telescope", inputs: { copper: 0.006, tin: 0.003 }, outputs: { specula: 0.008 } },
      { id: "roverparts", name: "Make rover spares", requires: "lunar_rovers", inputs: { aluminium: 0.015, silver: 0.002, copper: 0.003 }, outputs: { roverparts: 0.02 } },
      // v0.274: a coil of copper wire, a galena crystal with a cat's whisker, and headphones
      { id: "radios", name: "Build crystal sets", requires: "radio", inputs: { copper: 0.008, leadore: 0.001, wood: 0.004 }, outputs: { radios: 0.008 } },
      // v0.273: tinplate: steel sheet hot-dipped in tin, cut and soldered into cans
      { id: "cans", name: "Make tin cans", requires: "canning", inputs: { metal: 0.02, tin: 0.0005 }, outputs: { cans: 0.02 } },
      { id: "electrodes", name: "Draw and coat welding rods", requires: "arc_welding", inputs: { steel: 0.02, lime: 0.004 }, outputs: { electrodes: 0.022 } },
      { id: "instruments", name: "Make survey instruments", requires: "mine_surveying", inputs: { brass: 0.02, glass: 0.001 }, outputs: { instruments: 0.012 } },
      { id: "toolbits", name: "Grind tool bits", requires: "numerical_control", inputs: { steel: 0.02, charcoal: 0.004 }, outputs: { toolbits: 0.017 } },
      { id: "spares", name: "Make spare parts", requires: "metal_tools", inputs: { metal: 0.03, wood: 0.04, charcoal: 0.02 }, outputs: { spares: 0.02 } },
    ] },
  { id: "uraniummiller", name: "Uranium miller", verb: "Crush and leach uranium ore", surface: "earth", color: "#e8c020", requires: "uranium_milling", stations: ["uraniummill"], inputs: { uraniumore: 0.4, acid: 0.01 }, outputs: { yellowcake: 0.002 } },
  { id: "enricher", name: "Enrichment operator", verb: "Run the cascades and make fuel rods", surface: "earth", color: "#9aa4ad", requires: "uranium_enrichment", stations: ["enrichmentplant"], inputs: { yellowcake: 0.0096 }, outputs: { fuelrods: 0.001 } },
  { id: "reactorop", name: "Reactor operator", verb: "Watch the core and the turbine", surface: "earth", color: "#6ac0e8", requires: "uranium_enrichment", stations: ["fissionplant"], outputs: { knowledge: 0.01, spentfuel: 0.00005 } },
  { id: "reprocessor", name: "Hot-cell operator", verb: "Dissolve spent fuel and separate uranium and plutonium", surface: "earth", color: "#7ab0d0", requires: "reprocessing", stations: ["reprocessingplant"], inputs: { spentfuel: 0.001, acid: 0.002 }, outputs: { yellowcake: 0.0011, fuelrods: 0.000125 } },
  { id: "aeronaut", name: "Aeronaut", verb: "Go up in the balloon and map the land", surface: "earth", color: "#d9a0c0", requires: "balloons", stations: ["balloonfield"], inputs: { wood: 0.05 }, outputs: { knowledge: 0.05 } },
  { id: "sugarboiler", name: "Sugar boiler", verb: "Crush the cane and boil the juice down to sugar", surface: "earth", color: "#e8dcc0", requires: "sugar_milling", stations: ["sugarmill"], inputs: { cane: 1, wood: 0.25 }, outputs: { sugar: 0.09 } },
  { id: "icecutter", name: "Ice cutter", verb: "Saw ice from the river and pack it in straw", surface: "earth", color: "#a8d8f0", requires: "ice_houses", stations: ["icehouse"], outputs: { knowledge: 0.0005 } },
  { id: "gardener", name: "Gardener", verb: "Tend the beds under glass", surface: "earth", color: "#6ab04c", requires: "glasshouses", stations: ["glasshouse"], outputs: { food: 0.6 } },
  { id: "beekeeper", name: "Beekeeper", verb: "Keep the bees and cut the comb", surface: "earth", color: "#e0a020", requires: "beekeeping", stations: ["apiary"], outputs: { honey: 0.004, wax: 0.0004 } },
  { id: "saltboiler", name: "Salt boiler", verb: "Boil salt from brine", surface: "earth", color: "#e8e8e0", requires: "salt_making", stations: ["saltern"], inputs: { wood: 0.35 }, outputs: { salt: 0.1 } },
  { id: "sanddigger", name: "Sand digger", verb: "Dig quartz sand", surface: "earth", color: "#e0cf9a", requires: "glassmaking", nodes: ["rock"], rocks: ["sandstone", "alluvium"], takes: "sand", outputs: { sand: 1.2 } },
  // a tonne of hardwood leaves about 10 kg of ash, and that about 1.5 kg of potash
  { id: "asher", name: "Ash burner", verb: "Make potash from wood ash", surface: "earth", color: "#9a948a", requires: "glassmaking", stations: ["ashery"], inputs: { wood: 2 }, outputs: { potash: 0.003 } },
  { id: "glassmaker", name: "Glassmaker", verb: "Melt glass at the glassworks", surface: "earth", color: "#8fd1d8", requires: "glassmaking", stations: ["glassworks"], outputs: { glass: 0.12 }, pollution: 0.005,
    recipes: [
      { id: "forest", name: "Forest glass", inputs: { sand: 0.1, potash: 0.025, lime: 0.01, wood: 0.3 }, outputs: { glass: 0.13 }, fuel: "wood", minTemp: 800, process: ["glass_potash"] },
      { id: "soda", name: "Soda glass", requires: "leblanc_process", inputs: { sand: 0.36, sodaash: 0.11, lime: 0.05, charcoal: 0.15 }, outputs: { glass: 0.48 }, fuel: "charcoal", minTemp: 1100, process: ["glass_soda"] },
      // v0.268: SiCl4 from silicon and chlorine, burned in oxygen inside a silica tube (MCVD) and drawn into fibre; the chlorine leaves as HCl and Cl2
      { id: "fibre", name: "Draw optical fibre", requires: "fiber_optics", inputs: { silicon: 0.005, chlorine: 0.013, oxygen: 0.006 }, outputs: { fibre: 0.0105 } },
      // v0.282: a glass envelope round a copper target and a filament, sealed under vacuum
      // v0.288: a bimetal coil turning a pointer behind glass
      { id: "thermometers", name: "Make dial thermometers", requires: "pasteurization", inputs: { glass: 0.002, steel: 0.002, brass: 0.001 }, outputs: { thermometers: 0.005 } },
      { id: "xraytubes", name: "Seal X-ray tubes", requires: "xray_crystallography", inputs: { glass: 0.005, copper: 0.003 }, outputs: { xraytubes: 0.007 } },
      // v0.300: a crown glass lens and a lead flint glass lens ground to matching curves and cemented; most of the glass is ground away
      { id: "objectives", name: "Grind achromatic objectives", requires: "great_refractors", inputs: { glass: 0.006, lead: 0.002 }, outputs: { objectives: 0.004 } },
      // v0.302: alumina with a trace of chromium dripped through an oxyhydrogen flame (Verneuil), the boule cut into rods; a glass flashlamp round each
      { id: "laserrods", name: "Grow ruby laser rods", requires: "lasers", inputs: { alumina: 0.004, glass: 0.002 }, outputs: { laserrods: 0.005 } },
      // v0.272: flasks, retorts and tubes blown and lamp-worked; some cracks in the annealing
      { id: "glassware", name: "Blow laboratory glassware", requires: "experiment", inputs: { glass: 0.012, wood: 0.02 }, outputs: { glassware: 0.01 } },
      // v0.238: a blank pressed from good glass, ground to a curve on an iron lap with wet sand, finer and finer, then polished
      // on pitch with tin oxide; two-thirds of the glass is ground away as sludge
      // v0.239: dry plates: silver nitrate and salt make silver halide in warm gelatin (boiled hide glue), poured on cut glass and dried in the dark
      { id: "plates", name: "Coat photographic plates", requires: "astrophotography", inputs: { glass: 0.02, silver: 0.0003, salt: 0.0004, hideglue: 0.0006 }, outputs: { plates: 0.02 } },
      // v0.254: a carbonised bamboo or cellulose filament sealed into a blown bulb on platinum-clad leads, the air pumped out
      { id: "bulbs", name: "Blow light bulbs", requires: "incandescent_lamp", inputs: { glass: 0.01, copper: 0.001 }, outputs: { bulbs: 0.01 } },
      { id: "lenses", name: "Grind and polish lenses", requires: "lenses", inputs: { glass: 0.03, sand: 0.006 }, outputs: { lenses: 0.01 } },
    ] },
  { id: "chemist", name: "Chemist", verb: "Run the chemical works", surface: "earth", color: "#b8d86a", requires: "lead_chamber", stations: ["chemworks"], outputs: { acid: 0.14, lead: 0.2, sodaash: 0.17, fertilizer: 0.25, nitrate: 0.15 }, pollution: 0.01,
    // galena about 86% PbS: 0.4 kg gives about 0.14 kg H2SO4 and 0.2 kg lead; 2 NaCl (117 g) -> Na2CO3 (106 g)
    recipes: [
      // v0.322: germanium from zinc ore: leached, distilled as GeCl4, reduced and zone-refined; about 100 ppm of the ore
      { id: "germanium", name: "Zone-refine germanium", requires: "transistors", inputs: { calamine: 0.05, acid: 0.01, chlorine: 0.005 }, outputs: { germanium: 0.0005 } },
      { id: "acid", name: "Sulfuric acid", inputs: { leadore: 0.4, wood: 0.08 }, outputs: { acid: 0.14, lead: 0.2 }, fuel: "wood", minTemp: 600, process: ["lead_roasting", "lead_chamber"], pollution: 0.01 },
      // v0.235: S + O2 -> SO2, over vanadium oxide to SO3, into water: 3.06 kg of acid for each kg of sulfur, no lead
      // v0.269: glass cloth wetted with resin in a mould and cured
      { id: "composite", name: "Lay up composite panels", requires: "composites", inputs: { glass: 0.024, plastic: 0.016 }, outputs: { composite: 0.04 } },
      // v0.267: benzene cut from coal tar, nitrated in mixed acid, reduced with iron to aniline and oxidized to colour
      { id: "dyes", name: "Aniline dyes from coal tar", requires: "synthetic_dyes", inputs: { tar: 0.05, acid: 0.01 }, outputs: { dyes: 0.008 } },
      // v0.320: bentonite leached in hot sulfuric acid, washed, dried and ground (the dissolved alumina goes to waste)
      { id: "catalyst", name: "Activate cracking catalyst", requires: "catalytic_cracking", inputs: { clay: 0.012, acid: 0.003 }, outputs: { catalyst: 0.01 } },
      // v0.317: fertilizer dissolved, cleaned with acid and blended with trace salts for growing in water
      { id: "nutrients", name: "Blend nutrient salts", requires: "bioregenerative", inputs: { fertilizer: 0.012, acid: 0.002 }, outputs: { nutrients: 0.012 } },
      // v0.305: notched steel bolts loaded with a small nitrate charge and a bridgewire; some are fired from each lot in test
      { id: "sepbolts", name: "Load separation bolts", requires: "staging", inputs: { steel: 0.004, nitrate: 0.002 }, outputs: { sepbolts: 0.005 } },
      // v0.303: polystyrene beads sulfonated with acid into ion-exchange resin, packed with activated charcoal in steel cans
      { id: "filterbeds", name: "Pack water filter beds", requires: "closed_loop_water", inputs: { plastic: 0.006, acid: 0.003, charcoal: 0.005, steel: 0.001 }, outputs: { filterbeds: 0.009 } },
      // v0.301: CaF2 + H2SO4 -> CaSO4 + 2 HF (the gypsum is dumped); 3 HF + Al(OH)3 -> AlF3 + 3 H2O
      { id: "alfluoride", name: "Make aluminium fluoride", requires: "hall_heroult", inputs: { fluorspar: 0.012, acid: 0.015, alumina: 0.005 }, outputs: { alfluoride: 0.008 } },
      // v0.266: clay and ground barite stirred into water: weighted mud for the rotary rigs (the water is not counted)
      { id: "mud", name: "Mix drilling mud", requires: "drilling_mud", inputs: { clay: 0.06, barite: 0.12 }, outputs: { mud: 0.18 } },
      // v0.265: nitre beds of dung, earth and lime turned for a year; the leached calcium nitrate run through wood ash (potash) to saltpetre
      { id: "saltpetre", name: "Work the nitre beds", requires: "blasting", inputs: { manure: 1.0, lime: 0.02, potash: 0.01 }, outputs: { saltpetre: 0.03 } },
      { id: "powder", name: "Corn black powder", requires: "blasting", inputs: { saltpetre: 0.075, charcoal: 0.015 }, outputs: { powder: 0.075 } },
      // v0.290: copper in bluestone at the bottom, zinc at the top
      { id: "cells", name: "Charge telegraph cells", requires: "telegraph", inputs: { copper: 0.003, acid: 0.004, metal: 0.002 }, outputs: { cells: 0.008 } },
      // v0.262: Raschig: ammonia oxidized by hypochlorite (chlorine in caustic) to hydrazine, about 70% of theory; salt and water left
      // v0.323: ammonia burned over platinum to NO2, cooled and compressed until it pairs into N2O4
      { id: "tetroxide", name: "Condense nitrogen tetroxide", requires: "hypergolic_propellants", inputs: { ammonia: 0.02 }, air: 0.06, outputs: { tetroxide: 0.05 }, process: ["ostwald"] },
      { id: "hydrazine", name: "Raschig hydrazine", requires: "station_keeping", inputs: { ammonia: 0.02, chlorine: 0.021, caustic: 0.024 }, outputs: { hydrazine: 0.013, salt: 0.017 } },
      // v0.261: wood cooked to pulp in acid bisulfite liquor, a little rag for strength, rolled to stiff card stock and cut to size
      { id: "cards", name: "Pulp and cut punched cards", requires: "punched_cards", inputs: { wood: 0.1, acid: 0.006, fiber: 0.02 }, outputs: { cards: 0.02 } },
      // v0.259: coal tar distilled: light oils, then the 200-400 °C creosote cut, leaving pitch in the still (counted with the tar lost)
      { id: "creosote", name: "Distil creosote from coal tar", requires: "creosoting", inputs: { tar: 0.06 }, outputs: { creosote: 0.02 }, fuel: "coke", minTemp: 400 },
      // v0.244: rubber milled with 3% sulfur, calendered onto cotton duck and cured in a heated press: belting, gaskets and hose
      { id: "vulcanize", name: "Vulcanize belting and gaskets", requires: "vulcanization", inputs: { rubber: 0.05, sulfur: 0.0015, cloth: 0.01 }, outputs: { belting: 0.06 } },
      { id: "sulfuracid", name: "Sulfuric acid from sulfur", requires: "contact_process", inputs: { sulfur: 0.05 }, air: 0.103, outputs: { acid: 0.153 }, process: ["sulfur_burning"] },
      // v0.236: Baekeland's Bakelite (1907): phenol distilled from coal tar, cooked with formaldehyde under pressure
      { id: "bakelite", name: "Phenolic resin from coal tar", requires: "plastics", inputs: { tar: 0.06, gas: 0.012 }, outputs: { phenolic: 0.05 }, process: ["phenol_formaldehyde"] },
      { id: "leblanc", name: "Leblanc soda", requires: "leblanc_process", inputs: { salt: 0.23, acid: 0.19, limestone: 0.2, coal: 0.06 }, outputs: { sodaash: 0.17 }, fuel: "charcoal", minTemp: 900, process: ["leblanc_saltcake", "leblanc_black_ash"], pollution: 0.06 },
      // 2 NH3 (34 g) + H2SO4 (98 g) -> (NH4)2SO4 (132 g); 2 NH3 -> NH4NO3 (80 g), one through nitric acid
      { id: "sulfate", name: "Ammonium sulfate", requires: "fertilizer", inputs: { ammonia: 0.068, acid: 0.196 }, outputs: { fertilizer: 0.25 }, process: ["ammonium_sulfate"] },
      { id: "nitrate", name: "Ammonium nitrate", requires: "ostwald_process", inputs: { ammonia: 0.068 }, air: 0.09, outputs: { nitrate: 0.15 }, process: ["ostwald", "ammonium_nitrate"], pollution: 0.01 },
      { id: "solvay", name: "Solvay soda", requires: "solvay_process", inputs: { salt: 0.25, limestone: 0.22, coal: 0.05 }, outputs: { sodaash: 0.2 }, fuel: "charcoal", minTemp: 900, process: ["solvay"], pollution: 0.005 },
    ] },
  // beehive ovens give about 60% of the coal as coke; by-product ovens about 70%, plus 3-4% tar
  { id: "waterman", name: "Waterman", verb: "Run the pumping station", surface: "earth", color: "#5a9de0", requires: "water_mains", stations: ["waterworks"], outputs: { knowledge: 0.002 } },
  { id: "gasman", name: "Gas stoker", verb: "Charge the retorts with coal and draw the coke", surface: "earth", color: "#6a7080", requires: "gas_lighting", stations: ["gasworks"], inputs: { coal: 0.4 }, outputs: { gas: 0.08, coke: 0.24, tar: 0.03 }, pollution: 0.012 },
  { id: "coker", name: "Coker", verb: "Bake coal into coke", surface: "earth", color: "#5a5a60", requires: "coke_making", stations: ["cokeoven"], outputs: { coke: 0.3, tar: 0.018 },
    recipes: [
      // v0.232: coal (density 1.3) is jigged in water away from shale and pyrite (2.5 and 5): a sixth goes to the spoil heap,
      // and the ash in the coke falls from about 15% to 7%. A jig is quick: one coker washes enough for several ovens
      { id: "wash", name: "Wash coal", requires: "coal_washing", inputs: { coal: 3 }, outputs: { washedcoal: 2.65 } },
      { id: "byproduct_washed", name: "By-product ovens, washed coal", requires: "byproduct_ovens", inputs: { washedcoal: 0.5 }, outputs: { coke: 0.37, tar: 0.02, ammonia: 0.0015 }, process: ["coking"], pollution: 0.004 },
      { id: "beehive_washed", name: "Beehive ovens, washed coal", requires: "coal_washing", inputs: { washedcoal: 0.5 }, outputs: { coke: 0.33 }, process: ["coking"], pollution: 0.034 },
      { id: "byproduct", name: "By-product ovens", requires: "byproduct_ovens", inputs: { coal: 0.5 }, outputs: { coke: 0.35, tar: 0.018, ammonia: 0.0014 }, process: ["coking"], pollution: 0.005 },
      { id: "beehive", name: "Beehive ovens", inputs: { coal: 0.5 }, outputs: { coke: 0.3 }, process: ["coking"], pollution: 0.04 },
    ] },
  // hematite ore at the reference grade is about 55% iron; pig iron is about 94% iron
  { id: "furnaceman", name: "Furnaceman", verb: "Charge and tap the blast furnace", surface: "earth", color: "#d0602a", requires: "blast_furnace", stations: ["blastfurnace"], outputs: { pigiron: 0.55, slag: 0.3 }, pollution: 0.02,
    recipes: [
      { id: "coke", name: "Coke pig iron", requires: "coke_smelting", inputs: { ore: 1.0, coke: 0.5, limestone: 0.15 }, outputs: { pigiron: 0.55, slag: 0.3 }, fuel: "coke", minTemp: 1450, ore: "ore", process: ["iron_carbon", "lime_burning"] },
      { id: "charcoal", name: "Charcoal pig iron", inputs: { ore: 1.0, charcoal: 0.8, limestone: 0.15 }, outputs: { pigiron: 0.55, slag: 0.3 }, fuel: "charcoal", minTemp: 1400, ore: "ore", process: ["iron_carbon", "lime_burning"] },
    ] },
  // the best method known goes first; crucible steel from wrought iron needs nothing but the mill
  { id: "steelworker", name: "Steelworker", verb: "Make steel at the mill", surface: "earth", color: "#9aa6b8", requires: "steel", stations: ["steelmill"], inputs: { metal: 0.24, coal: 0.3 }, outputs: { steel: 0.22 }, pollution: 0.05,
    recipes: [
      { id: "oxygen", name: "Basic oxygen", requires: "oxygen_steelmaking", inputs: { pigiron: 0.7, metal: 0.2, oxygen: 0.065 }, outputs: { steel: 0.82, slag: 0.06 }, process: ["charcoal", "bessemer"], pollution: 0.01 },
      { id: "openhearth", name: "Open hearth", requires: "open_hearth", inputs: { pigiron: 0.4, metal: 0.2, coal: 0.15 }, outputs: { steel: 0.56, slag: 0.04 }, process: ["iron_carbon", "charcoal"] },
      { id: "thomas", name: "Thomas steel", requires: "thomas_process", inputs: { pigiron: 0.6, limestone: 0.08 }, outputs: { steel: 0.54, thomasmeal: 0.11 }, process: ["bessemer", "charcoal"], pollution: 0.03 },
      { id: "bessemer", name: "Bessemer steel", requires: "bessemer", inputs: { pigiron: 0.6 }, outputs: { steel: 0.54, slag: 0.06 }, process: ["bessemer", "charcoal"], pollution: 0.03 },
      { id: "crucible", name: "Crucible steel", inputs: { metal: 0.24, coal: 0.3 }, outputs: { steel: 0.22 }, process: ["charcoal"] },
      { id: "puddling", name: "Puddled iron", requires: "puddling", inputs: { pigiron: 0.4, coal: 0.3 }, outputs: { metal: 0.36, slag: 0.04 }, process: ["puddling"] },
    ] },
  { id: "doctor", name: "Doctor", verb: "Nurse the sick and vaccinate", surface: "earth", color: "#e8eef2", requires: "herbal_medicine", stations: ["clinic"], outputs: { knowledge: 0.002 } },
  // a vaccine dose ~1 g, a penicillin course ~10 g; early penicillin was grown in corn-steep liquor and sugar
  { id: "pharmacist", name: "Pharmacist", verb: "Make vaccines and penicillin", surface: "earth", color: "#c8e0f0", requires: "vaccines", stations: ["pharmacy"], outputs: { medicine: 0.004 },
    recipes: [
      { id: "penicillin", name: "Penicillin", requires: "antibiotics", inputs: { food: 0.2, glass: 0.002 }, outputs: { medicine: 0.004 }, process: ["fermentation"] },
      { id: "vaccine", name: "Vaccines", inputs: { food: 0.05 }, outputs: { medicine: 0.004 }, process: ["fermentation"] },
    ] },
  // a receiving tube weighs about 30 g, most of it glass; two a minute from a small valve works
  { id: "tubemaker", name: "Tube maker", verb: "Make vacuum tubes", surface: "earth", color: "#e0b070", requires: "vacuum_tubes", stations: ["valveworks"], inputs: { glass: 0.045, copper: 0.015 }, outputs: { tubes: 0.06 } },
  { id: "operator", name: "Computer operator", verb: "Run problems on the computer", surface: "earth", color: "#b8d0ff", requires: "relays", stations: ["computer"], outputs: { knowledge: 0.01 } },
  // light metals (see science/lightmetals.ts): a Bayer works at 50% alumina bauxite, a 60 kW pot line at
  // 15 kWh/kg, a 40 kW Kroll plant at 45 kWh/kg on sand of 5% TiO2
  { id: "bauxiteminer", name: "Bauxite digger", verb: "Dig bauxite", surface: "earth", color: "#c06a40", requires: "bayer_process", stations: ["bauxitepit"], outputs: { bauxite: 0.8 } },
  { id: "bayerman", name: "Alumina worker", verb: "Digest bauxite into alumina", surface: "earth", color: "#f0ece0", requires: "bayer_process", stations: ["aluminaworks"], inputs: { bauxite: 0.5, caustic: 0.018, coal: 0.079 }, outputs: { alumina: 0.225 } },
  { id: "potman", name: "Pot tender", verb: "Tend the aluminium cells", surface: "earth", color: "#c9d1d9", requires: "hall_heroult", stations: ["potline"], inputs: { alumina: 0.1287, coke: 0.03 }, outputs: { aluminium: 0.0667 } },
  { id: "krollman", name: "Titanium maker", verb: "Make titanium sponge", surface: "earth", color: "#8f99a6", requires: "kroll_process", stations: ["krollplant"], inputs: { sand: 0.596, coke: 0.01, chlorine: 0.0037, argon: 0.0006 }, outputs: { titanium: 0.0148 } },
  // silicon: 36 kW arc furnace at 12 kWh/kg; 60 kW Siemens plant at 120 kWh/kg
  { id: "siliconsmelter", name: "Silicon furnaceman", verb: "Smelt quartz into silicon", surface: "earth", color: "#6a7380", requires: "silicon_smelting", stations: ["arcfurnace"], inputs: { sand: 0.145, coke: 0.065 }, outputs: { silicon: 0.05 } },
  { id: "polyman", name: "Polysilicon operator", verb: "Purify silicon", surface: "earth", color: "#9aa8c0", requires: "siemens_process", stations: ["siemensreactor"], inputs: { silicon: 0.00955, chlorine: 0.0021 }, outputs: { polysilicon: 0.0083 } },
  // v0.227: air is 23.1% oxygen, 75.5% nitrogen and 1.29% argon by mass; a Linde double column takes about
  // 1 kWh for each kg of liquid oxygen and recovers some 70% of the argon, 0.04 kg for each kg of oxygen
  { id: "airman", name: "Air separation operator", verb: "Run the air separation columns", surface: "earth", color: "#9fd8f0", requires: "oxygen_steelmaking", stations: ["airsep"], outputs: { oxygen: 0.25, argon: 0.01 } },
  // 117 g of salt gives 71 g of chlorine and 80 g of caustic soda; membrane cells do it on less power
  { id: "cellman", name: "Cell operator", verb: "Tend the electrolytic cells", surface: "earth", color: "#7ad0c0", requires: "chlor_alkali", stations: ["cellhouse"], outputs: { chlorine: 0.14, caustic: 0.155 },
    recipes: [
      // v0.225: a membrane fouls on a few parts per billion of calcium and magnesium, so its brine is treated first:
      // soda ash drops the calcium as chalk, caustic the magnesium as hydroxide, and the mud is filtered off
      { id: "purify", name: "Purify brine", requires: "membrane_cells", inputs: { salt: 0.33, sodaash: 0.004, caustic: 0.003 }, outputs: { brine: 0.32 }, process: ["brine_purification"] },
      // v0.240: titanium anodes coated with ruthenium oxide don't burn away: no carbon to bake, no gap to re-set, 15% more per cell
      { id: "membrane_dsa", name: "Membrane cells, titanium anodes", requires: "dsa_anodes", inputs: { brine: 0.368 }, air: 0.115, outputs: { chlorine: 0.2185, caustic: 0.2415, hydrogen: 0.0063 }, process: ["chlor_alkali"] },
      { id: "mercury_dsa", name: "Mercury cells, titanium anodes", requires: "dsa_anodes", inputs: { salt: 0.276 }, air: 0.085, outputs: { chlorine: 0.161, caustic: 0.178, hydrogen: 0.0047 }, process: ["chlor_alkali"], pollution: 0.01 },
      { id: "membrane", name: "Membrane cells", requires: "membrane_cells", inputs: { brine: 0.32, anodes: 0.0008 }, air: 0.1, outputs: { chlorine: 0.19, caustic: 0.21, hydrogen: 0.0055 }, process: ["chlor_alkali"] },
      // v0.240: graphite anodes: petroleum or pitch coke bound with tar, baked for weeks and graphitized; they burn away in the chlorine
      { id: "anodes", name: "Bake carbon anodes", inputs: { coke: 0.02, tar: 0.005 }, outputs: { anodes: 0.02 } },
      // v0.233: copper electrorefining: 0.2–0.4 V across tanks of acid copper sulfate; the anode's silver (about 0.06%) does not
      // dissolve and sinks as slime with the gold and selenium; a little copper is lost to the bleed
      { id: "electrorefine", name: "Electrorefine copper", requires: "electrochemistry", inputs: { copper: 0.5, acid: 0.002 }, outputs: { copper: 0.497, silver: 0.0003 }, process: ["copper_electrorefining"] },
      // mercury cells shrug off dirty brine, at the price of mercury in the river
      { id: "mercury", name: "Mercury cells", inputs: { salt: 0.24, anodes: 0.0006 }, air: 0.074, outputs: { chlorine: 0.14, caustic: 0.155, hydrogen: 0.0041 }, process: ["chlor_alkali"], pollution: 0.01 },
    ] },
  // 29 GJ of gas (0.58 kg) or 45 GJ of coal (1.55 kg) for each kg of ammonia
  { id: "synthesist", name: "Ammonia operator", verb: "Run the ammonia plant", surface: "earth", color: "#a8c8f0", requires: "haber_bosch", stations: ["ammoniaplant"], outputs: { ammonia: 0.13 },
    recipes: [
      // v0.225: the cell house's hydrogen, 0.18 kg for each kg of ammonia, with nitrogen from the air: no fuel burnt at all; used first, since it is free
      { id: "electrolytic", name: "From cell-house hydrogen", requires: "chlor_alkali", inputs: { hydrogen: 0.03 }, air: 0.14, outputs: { ammonia: 0.17 }, process: ["haber"] },
      { id: "reforming", name: "From natural gas", requires: "steam_reforming", inputs: { gas: 0.1 }, air: 0.14, outputs: { ammonia: 0.17 }, process: ["steam_reforming", "haber"], pollution: 0.005 },
      { id: "coal", name: "From coal", inputs: { coal: 0.2 }, outputs: { ammonia: 0.13 }, process: ["coal_gasification", "haber"], pollution: 0.02 },
    ] },
  { id: "driller", name: "Oil driller", verb: "Pump oil", surface: "earth", color: "#3d3a46", requires: "oil_drilling", nodes: ["oil"], outputs: { oil: 1.8 }, pollution: 0.04 },
  { id: "tapper", name: "Rubber tapper", verb: "Tap rubber trees at dawn and coagulate the latex into sheets", surface: "earth", color: "#6a8a3a", requires: "rubber_plantations", stations: ["rubbergrove"], outputs: { rubber: 0.08 } },
  { id: "polymerist", name: "Synthetic rubber operator", verb: "Crack petrol into butadiene and polymerise it with styrene", surface: "earth", color: "#4a5a6a", requires: "synthetic_rubber", stations: ["rubberplant"], inputs: { fuel: 0.12 }, outputs: { rubber: 0.07 }, pollution: 0.02 },
  { id: "refiner", name: "Refinery operator", verb: "Run the refinery", surface: "earth", color: "#d1a03a", requires: "refining", stations: ["refinery"], inputs: { oil: 0.5 }, outputs: { fuel: 0.2, diesel: 0.15, fueloil: 0.14, gas: 0.01, plastic: 0.25 }, pollution: 0.08,
    // per operator-minute; straight-run yields follow the local crude (science/petroleum)
    recipes: [
      { id: "catcrack", name: "Catalytic cracking", requires: "catalytic_cracking", inputs: { diesel: 0.3, catalyst: 0.0003 }, outputs: { fuel: 0.17, gas: 0.04, fueloil: 0.07 }, process: ["cracking"], pollution: 0.01 },
      { id: "crack", name: "Thermal cracking", requires: "thermal_cracking", inputs: { diesel: 0.3, fueloil: 0.02 }, outputs: { fuel: 0.1, gas: 0.03, fueloil: 0.17 }, process: ["cracking"], pollution: 0.03 },
      { id: "distill", name: "Distillation", inputs: { oil: 0.5 }, outputs: { fuel: 0.2, diesel: 0.15, fueloil: 0.1362, gas: 0.0125, sulfur: 0.0013 }, assay: true }, // v0.235: sulfur only with a Claus unit, scaled by the crude
      // vinyl chloride C2H3Cl is 57% chlorine by mass
      { id: "pvc", name: "PVC", requires: "pvc", inputs: { gas: 0.05, chlorine: 0.06 }, outputs: { plastic: 0.105 }, process: ["vinyl_chloride"], pollution: 0.01 },
      // v0.236: phenol from benzene and propylene (the cumene route), formaldehyde from methanol made of the refinery's gas
      { id: "phenolic", name: "Phenolic resin", requires: "plastics", inputs: { oil: 0.08, gas: 0.012 }, outputs: { phenolic: 0.05, fueloil: 0.03 }, process: ["phenol_formaldehyde"], pollution: 0.01 },
      { id: "petrochem", name: "Polyethylene", requires: "plastics", inputs: { oil: 0.5 }, outputs: { plastic: 0.25, fuel: 0.15, gas: 0.05 }, process: ["polymerisation"], pollution: 0.02 },
    ] },
  { id: "engineer", name: "Chip engineer", verb: "Make chips at the fab", surface: "earth", color: "#5ac4b5", requires: "electronics", stations: ["chipfab"], outputs: { chips: 0.15 },
    recipes: [
      // v0.276: gyros and accelerometers on a gimballed platform, with the electronics to integrate them
      // v0.284: indium tin oxide electrodes laid on glass, with a copper driver
      { id: "dustscreens", name: "Lay dust screens", requires: "dust_mitigation", inputs: { glass: 0.006, tin: 0.001, copper: 0.002 }, outputs: { dustscreens: 0.009 } },
      // v0.291: a copper block bored with resonant cavities round a hot cathode
      { id: "magnetrons", name: "Bore cavity magnetrons", requires: "radar", inputs: { copper: 0.006, metal: 0.002 }, outputs: { magnetrons: 0.007 } },
      // v0.295: carbide teeth on a heated steel barrel
      // v0.306: a small telescope on a gimbal, an erbium-doped fibre amplifier and its control chips
      // v0.316: a ruby crystal in a waveguide at 4 K, a magnet and a helium cooler
      { id: "masers", name: "Build maser amplifiers", requires: "tracking_network", inputs: { laserrods: 0.0005, copper: 0.002, chips: 0.001, steel: 0.001 }, outputs: { masers: 0.004 } },
      { id: "laserterms", name: "Build laser terminals", requires: "laser_comms", inputs: { fibre: 0.001, chips: 0.001, steel: 0.003 }, outputs: { laserterms: 0.004 } },
      { id: "icebits", name: "Make heated coring bits", requires: "cold_trap_mining", inputs: { steel: 0.008, metal: 0.002, copper: 0.001 }, outputs: { icebits: 0.01 } },
      // v0.292: shafts, bearings, seals and a titanium impeller for the pumps
      { id: "pumpparts", name: "Machine turbopump spares", requires: "turbopumps", inputs: { steel: 0.008, titanium: 0.002 }, outputs: { pumpparts: 0.009 } },
      // v0.283: copper liners milled with coolant channels and closed with a steel jacket
      { id: "liners", name: "Mill cooled chamber liners", requires: "regenerative_cooling", inputs: { copper: 0.008, steel: 0.004 }, outputs: { liners: 0.011 } },
      { id: "gyros", name: "Assemble guidance platforms", requires: "inertial_guidance", inputs: { steel: 0.01, chips: 0.004 }, outputs: { gyros: 0.012 } },
      // a 12 mm² die in a 2 g package, written for a clean room (84% of dies work); in an ordinary room
      // (30%) the same work gives far fewer good chips (see science/semiconductors.ts)
      // v0.226: the crystal is pulled and sawn first; 55% of it ends up as polished wafers, the rest is kerf dust and cropped ends
      { id: "wafers", name: "Pull and saw wafers", requires: "planar_process", inputs: { polysilicon: 0.02 }, outputs: { wafers: 0.011 } },
      // v0.250: novolac resist (a phenol-formaldehyde resin with a light-sensitive diazo compound) spun on, exposed through a mask, developed and etched
      // v0.251: phosphorus diffused into a boron-doped wafer for the junction, silver fingers printed on, laid under glass on an aluminium frame
      { id: "pvcells", name: "Make solar cells", requires: "solar_cells", inputs: { wafers: 0.004, copper: 0.002, glass: 0.006, aluminium: 0.001 }, outputs: { pvcells: 0.012 } },
      { id: "litho", name: "Integrated circuits by photolithography", requires: "photolithography", inputs: { wafers: 0.005, copper: 0.184, plastic: 0.483, acid: 0.023, phenolic: 0.002 }, outputs: { chips: 0.69 }, process: ["oxidation"] },
      { id: "planar", name: "Integrated circuits", requires: "planar_process", inputs: { wafers: 0.005, copper: 0.16, plastic: 0.42, acid: 0.02 }, outputs: { chips: 0.6 }, process: ["oxidation"] },
      { id: "discrete", name: "Discrete circuits", inputs: { copper: 0.1, plastic: 0.15 }, outputs: { chips: 0.15 } },
      // v0.241: 21 layers: nylon liner, neoprene-coated bladder, restraint, aluminised Mylar, Beta cloth, aluminium neck and wrist rings
      { id: "suits", name: "Lay up spacesuits", requires: "spacesuits", inputs: { cloth: 0.012, plastic: 0.01, aluminium: 0.004, rubber: 0.004 }, outputs: { suits: 0.025 } },
    ] },
  { id: "researcher", name: "Researcher", verb: "Research at the lab", surface: "earth", color: "#e8e8f0", requires: "computers", stations: ["lab"], outputs: { knowledge: 3.5 } },
  { id: "rocketeer", name: "Rocket builder", verb: "Build rocket parts at the pad", surface: "earth", color: "#e9a23b", requires: "rocketry", stations: ["launchpad"], inputs: { steel: 0.15, fuel: 0.3, chips: 0.08 }, outputs: { parts: 0.1 } },
  // Moon
  { id: "moonhauler", name: "Lunar hauler", verb: "Haul goods to the depot", surface: "moon", color: "#b9a27a", requires: "lunar_landing", hauls: true, outputs: {} },
  { id: "regolithminer", name: "Regolith miner", verb: "Scoop regolith", surface: "moon", color: "#c9c9cf", requires: "lunar_landing", nodes: ["regolith"], outputs: { regolith: 1.4 } },
  { id: "moonminer", name: "Lunar miner", verb: "Mine ilmenite", surface: "moon", color: "#8a8f99", requires: "lunar_landing", nodes: ["ilmenite"], outputs: { ore: 0.8 } },
  { id: "iceminer", name: "Ice miner", verb: "Cut shadowed ice", surface: "moon", color: "#9fd3e8", requires: "ice_mining", nodes: ["ice"], outputs: { ice: 1.6 } },
  // v0.229: moon dust is 43% oxygen by mass, all of it bound in silicates and oxides. Carbothermal reduction (methane over
  // molten regolith, the carbon recycled) frees about a third; molten regolith electrolysis frees nearly all of it and
  // leaves iron and silicon at the cathode. What's left is glassy slag.
  { id: "o2tech", name: "Oxygen technician", verb: "Bake oxygen from regolith", surface: "moon", color: "#7cc9d8", requires: "regolith_processing", stations: ["o2plant"], outputs: { oxygen: 0.4 },
    recipes: [
      // v0.270: FeTiO3 + H2 -> Fe + TiO2 + H2O at about 1,000 °C; the water is split and the hydrogen goes round again. Per kg of
      // ilmenite concentrate: 368 g iron, 526 g titania, 105 g oxygen
      { id: "ilmenite", name: "Hydrogen-reduce ilmenite", requires: "ilmenite_reduction", inputs: { ore: 1.0 }, outputs: { metal: 0.368, oxygen: 0.105, slag: 0.526 } },
      { id: "mre", name: "Molten regolith electrolysis", requires: "molten_regolith_electrolysis", inputs: { regolith: 1.0 }, outputs: { oxygen: 0.4, metal: 0.12, silicon: 0.08 } },
      { id: "carbothermal", name: "Carbothermal reduction", inputs: { regolith: 1.2 }, outputs: { oxygen: 0.4, slag: 0.8 } },
    ] },
  { id: "watertech", name: "Water technician", verb: "Melt ice into water", surface: "moon", color: "#5a9de0", requires: "ice_mining", stations: ["waterplant"], inputs: { ice: 0.3 }, outputs: { water: 0.4 } },
  { id: "he3miner", name: "Helium-3 harvester", verb: "Harvest helium-3", surface: "moon", color: "#d9b8ff", requires: "helium3", nodes: ["helium3"], outputs: { helium3: 0.6 } },
  { id: "lunarscientist", name: "Lunar scientist", verb: "Do science at the base", surface: "moon", color: "#e8e8f0", requires: "lunar_landing", stations: ["lander", "moonlab"], outputs: { knowledge: 3 } },
]);
