// v0.113: geothermal power. Where magma sits close under the crust, rainwater soaks down, boils in hot fractured rock
// and can be tapped by wells 1–3 km deep. Larderello in Tuscany lit five bulbs with natural steam in 1904 and ran a
// 250 kW plant from 1913; Wairakei (New Zealand, 1958) first flashed hot water to steam; Olkaria in Kenya's Rift
// Valley (1981) now gives most of Kenya's power. Reservoirs above about 180 °C can be flashed straight to a turbine;
// binary-cycle plants (Kalina, organic Rankine; Chena Hot Springs, Alaska, at 74 °C in 2006) boil a second fluid with
// cooler water. Reservoir temperatures from the IGA and national surveys; elsewhere the normal gradient of about
// 25–30 °C per km gives nothing worth drilling for. Without putting the spent water back, pressure falls: The Geysers
// (California) lost about a third of its steam in the 1990s until wastewater was piped in and reinjected.

export interface Reservoir { tC: number; depthKm: number; note: string }
export const RESERVOIR: Record<string, Reservoir> = {
  rift: { tC: 290, depthKm: 2, note: "the Rift Valley's volcanoes: Olkaria's wells reach 300 °C at 2–3 km" },
  kyoto: { tC: 230, depthKm: 1.5, note: "Japan's volcanic arc: Matsukawa (1966) and Otake tap 200–250 °C steam" },
  andes: { tC: 240, depthKm: 2, note: "the Andean volcanoes: Peru's southern fields run 200–250 °C" },
  aegean: { tC: 300, depthKm: 1.2, note: "the Aegean arc: Milos and Nisyros have 300 °C water close under the surface" },
  outback: { tC: 200, depthKm: 4, note: "hot granite under the Cooper Basin (Habanero, 2013), but deep, dry and tight" },
  thames: { tC: 75, depthKm: 1.8, note: "warm water in the Wessex Basin sandstones (Southampton, 1987): heat, not power" },
  plains: { tC: 90, depthKm: 3, note: "warm sedimentary basins, ordinary heat flow" },
  nile: { tC: 70, depthKm: 2, note: "old cold crust: nothing worth drilling for" },
  amazon: { tC: 70, depthKm: 2, note: "old cold shield under the forest" },
  taiga: { tC: 50, depthKm: 2, note: "the Siberian craton under permafrost: the coldest crust there is" },
};
export const reservoirOf = (loc?: string) => RESERVOIR[loc ?? ""] ?? { tC: 70, depthKm: 2, note: "ordinary crust" };
/** coolest water each kind of plant can make power from, °C */
export const FLASH_MIN = 180, BINARY_MIN = 100;
/** kW one plant gives from its wells at full reservoir pressure: 1 MW at 250 °C, by the share of the heat Carnot allows */
export function geoKW(tC: number, binary: boolean) {
  if (tC < (binary ? BINARY_MIN : FLASH_MIN)) return 0;
  const carnot = (t: number) => 1 - 288 / (t + 273);
  return Math.round(1000 * carnot(tC) / carnot(250) * (tC < FLASH_MIN ? 0.8 : 1));
}
/** share of reservoir pressure lost a year for each plant drawing on it, and with the spent brine reinjected */
export const DRAW = 0.04, DRAW_REINJECTED = 0.006;
/** share of the lost pressure that recharges a year from rain soaking back down */
export const RECHARGE = 0.03;
