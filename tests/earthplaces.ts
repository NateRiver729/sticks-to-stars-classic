// 2026-12-07 restart, item #3: twenty real places to check the world against. Annual mean temperature
// and rainfall are 1991-2020 normals from each city's weather station (Wikipedia climate tables); height
// is the station's. The game's data is a 10 km average, so the checks allow for that.
export interface Place { name: string; lat: number; lon: number; elev: number; tMean: number; rain: number; koppen: string[] }
export const PLACES: Place[] = [
  { name: "London", lat: 51.51, lon: -0.13, elev: 25, tMean: 11.3, rain: 640, koppen: ["Cfb"] },
  { name: "Athens", lat: 37.98, lon: 23.73, elev: 100, tMean: 18.5, rain: 400, koppen: ["Csa", "BSh"] },
  { name: "Cairo", lat: 30.04, lon: 31.24, elev: 23, tMean: 22.0, rain: 25, koppen: ["BWh"] },
  { name: "Moscow", lat: 55.76, lon: 37.62, elev: 150, tMean: 5.8, rain: 710, koppen: ["Dfb"] },
  { name: "Madrid", lat: 40.42, lon: -3.7, elev: 660, tMean: 15.0, rain: 420, koppen: ["Csa", "BSk"] },
  { name: "Denver", lat: 39.74, lon: -104.99, elev: 1609, tMean: 10.4, rain: 370, koppen: ["BSk", "Dfb"] },
  { name: "Mexico City", lat: 19.43, lon: -99.13, elev: 2240, tMean: 16.5, rain: 820, koppen: ["Cwb"] },
  { name: "Nairobi", lat: -1.29, lon: 36.82, elev: 1795, tMean: 18.0, rain: 870, koppen: ["Cwb", "Aw"] },
  { name: "Delhi", lat: 28.61, lon: 77.21, elev: 216, tMean: 25.0, rain: 770, koppen: ["Cwa", "BSh"] },
  { name: "Beijing", lat: 39.9, lon: 116.4, elev: 44, tMean: 12.9, rain: 530, koppen: ["Dwa", "BSk"] },
  { name: "Tokyo", lat: 35.68, lon: 139.69, elev: 40, tMean: 15.8, rain: 1600, koppen: ["Cfa"] },
  { name: "Sydney", lat: -33.87, lon: 151.21, elev: 40, tMean: 18.4, rain: 1150, koppen: ["Cfa"] },
  { name: "Manaus", lat: -3.12, lon: -60.02, elev: 92, tMean: 27.0, rain: 2300, koppen: ["Af", "Am"] },
  { name: "Yakutsk", lat: 62.03, lon: 129.73, elev: 100, tMean: -8.8, rain: 240, koppen: ["Dfd", "Dwd", "BSk"] },
  { name: "Reykjavik", lat: 64.15, lon: -21.94, elev: 50, tMean: 5.0, rain: 860, koppen: ["Cfc", "Dfc"] },
  { name: "Lhasa", lat: 29.65, lon: 91.17, elev: 3650, tMean: 8.0, rain: 430, koppen: ["Dwb", "BSk", "Cwb"] },
  { name: "Cape Town", lat: -33.92, lon: 18.42, elev: 40, tMean: 17.0, rain: 520, koppen: ["Csb"] },
  { name: "Ulaanbaatar", lat: 47.92, lon: 106.92, elev: 1350, tMean: -0.4, rain: 270, koppen: ["Dwb", "BSk"] },
  { name: "Winnipeg", lat: 49.9, lon: -97.14, elev: 239, tMean: 3.0, rain: 520, koppen: ["Dfb"] },
  { name: "Singapore", lat: 1.35, lon: 103.82, elev: 15, tMean: 27.6, rain: 2340, koppen: ["Af"] },
];
