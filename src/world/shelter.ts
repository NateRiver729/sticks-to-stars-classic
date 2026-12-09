// 2026-12-09 restart, plan item #7: shelter and the first hut.
//
// A lean-to is a ridge pole on two forked uprights with branches leaned against it and leaf litter piled on as
// thatch: an hour or three of work for one person, room for two to sleep out of the wind. The first huts were domes
// of bent poles tied at the top and thatched with brush, the base weighted with stones; the brush huts at Ohalo II
// on the Sea of Galilee are about 23,000 years old (Nadel et al., PNAS 2004). Out of the wind and off the bare
// ground a sleeper keeps several degrees warmer; a fire at the door adds much more. Rain or snow on someone sleeping
// in the open soaks them, and wet clothes lose most of their warmth.
export const SHELTER: Record<string, { cost: { sticks: number; stones?: number; leaves: number }; min: number; sleeps: number; warm: number; nearFire: number; people?: number }> = {
  /** 60 sticks and 40 leaves (about 24 kg of poles and 20 kg of litter), 3 hours, sleeps 2, 4 °C warmer */
  leanto: { cost: { sticks: 60, leaves: 40 }, min: 180, sleeps: 2, warm: 4, nearFire: 3 },
  /** 150 sticks, 20 stones and 120 leaves, 12 hours, sleeps 4, 8 °C warmer; from 3 people */
  hut: { cost: { sticks: 150, stones: 20, leaves: 120 }, min: 720, sleeps: 4, warm: 8, nearFire: 8, people: 3 },
};
/** most people working on one site at once */
export const BUILDERS_MAX = 3;
/** °C a burning fire close by adds for a sleeper */
export const FIRE_C = 15;
/** °C rain or snow takes off someone sleeping in the open (wet through) */
export const WET_C = 8;
/** share of a night's rest a soaked sleeper loses */
export const WET_REST = 0.5;
