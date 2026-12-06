// v0.124: drinking water. A person needs about 3 litres of water a day in temperate weather, food included, and far
// more in heat: soldiers marching in desert heat need up to a litre an hour (US Army, TB MED 507, 2003; we add about
// 0.15 L a day for each degree of mean temperature above 20 °C). Before containers you drink at the water, a litre or
// so at a time, so everyone walks to the river several times a day. A sewn skin carries 4 litres; a fired jar
// 15 and more, so one trip fills the camp's water for hours; a well brings it to the door.

/** litres a person drinks a day at a mean temperature of c °C */
export const drinkL = (c: number) => 3 + 0.15 * Math.max(0, c - 20);
/** litres brought back each trip: drinking at the water, a skin, a jar */
export const CARRY = { none: 1, skin: 4, jar: 15 };
/** share of the day's water drunk in camp: people out gathering drink at streams on the way (the rest is free) */
export const CAMP_SHARE = 0.5;
/** hours a day people are awake and working */
export const AWAKE_H = 16;
/** share of the working day spent walking to water and back */
export function waterWalk(distTiles: number, walkTilesPerMin: number, litres: number, carry: number) {
  if (distTiles <= 2) return 0;
  const trips = litres * CAMP_SHARE / carry, minutes = trips * (2 * distTiles) / walkTilesPerMin;
  return Math.min(0.3, minutes / (AWAKE_H * 60));
}
