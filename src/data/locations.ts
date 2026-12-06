// Where on Earth a game can start. Monthly mean temperatures (°C) and days with at least 1 mm of
// rain or snow are rounded from each city's climate table on Wikipedia, which in turn cite the
// national weather services' 1991–2020 normals (1981–2010 where newer ones aren't published).
// The camp is in the countryside near the named city, so the numbers are a good stand-in.

export interface Location {
  id: string;
  name: string;
  /** the nearby city whose weather station the numbers come from */
  station: string;
  country: string;
  lat: number;
  lon: number;
  /** metres above sea level */
  elevation: number;
  /** Köppen climate code */
  koppen: string;
  blurb: string;
  /** monthly mean temperature, Jan..Dec, °C */
  tempC: number[];
  /** typical gap between afternoon high and dawn low, °C */
  dayRange: number;
  /** days with at least 1 mm of precipitation, Jan..Dec */
  wetDays: number[];
  /** mean wind speed 10 m up over the year, m/s (station records, rounded) */
  wind: number;
  /** how much of each thing grows here, 1 = normal */
  land: { trees: number; berries: number; grass: number; deadwood: number; rock: number; clay: number; ore: number };
  /** how hard it is to start here, for the picker */
  difficulty: "Gentle" | "Moderate" | "Hard" | "Brutal";
  source: string;
}

const W = (city: string) => `Wikipedia, "${city}" climate table (national weather service normals)`;

export const LOCATIONS: Location[] = [
  {
    id: "aegean", name: "Aegean coast", station: "Athens", country: "Greece", lat: 37.98, lon: 23.73, elevation: 100, koppen: "Csa",
    blurb: "Hot dry summers, mild wet winters. Olive country. Plants grow most of the year.",
    tempC: [9.9, 10.5, 12.6, 16.3, 21.2, 26.0, 28.9, 28.7, 24.4, 19.6, 15.2, 11.6], dayRange: 9,
    wetDays: [7, 6, 6, 4, 3, 1, 1, 1, 2, 5, 6, 7],
    wind: 3.4,
    land: { trees: 0.8, berries: 1.2, grass: 1, deadwood: 1, rock: 1.3, clay: 1, ore: 1 }, difficulty: "Gentle", source: W("Athens"),
  },
  {
    id: "nile", name: "Nile valley", station: "Luxor", country: "Egypt", lat: 25.7, lon: 32.64, elevation: 89, koppen: "BWh",
    blurb: "Desert on both sides, a green river strip in the middle. It almost never rains, and summer afternoons pass 40 °C.",
    tempC: [14.2, 16.0, 20.0, 25.0, 29.3, 31.7, 31.6, 31.6, 29.6, 25.8, 19.6, 15.4], dayRange: 15,
    wetDays: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    wind: 3.6,
    land: { trees: 0.35, berries: 0.8, grass: 1.3, deadwood: 0.5, rock: 1.5, clay: 1.8, ore: 1 }, difficulty: "Moderate", source: W("Luxor"),
  },
  {
    id: "thames", name: "Thames valley", station: "London", country: "United Kingdom", lat: 51.51, lon: -0.13, elevation: 25, koppen: "Cfb",
    blurb: "Mild and damp all year. Rain about one day in three. Winters are cold enough to stop most growth.",
    tempC: [5.8, 6.2, 8.2, 10.6, 14.0, 17.0, 19.3, 19.0, 16.1, 12.6, 8.9, 6.3], dayRange: 7,
    wetDays: [11, 9, 9, 9, 8, 8, 8, 8, 8, 11, 11, 11],
    wind: 4.0,
    land: { trees: 1.3, berries: 1, grass: 1.2, deadwood: 1.2, rock: 0.8, clay: 1.4, ore: 0.8 }, difficulty: "Moderate", source: W("London"),
  },
  {
    id: "rift", name: "East African highlands", station: "Nairobi", country: "Kenya", lat: -1.29, lon: 36.82, elevation: 1795, koppen: "Cwb",
    blurb: "Close to where our species began. Spring-like all year at this height, with two rainy seasons.",
    tempC: [18.5, 19.4, 19.7, 19.2, 18.0, 16.6, 15.6, 16.2, 17.6, 18.9, 18.4, 18.0], dayRange: 12,
    wetDays: [5, 5, 9, 15, 11, 4, 4, 4, 4, 7, 15, 9],
    wind: 3.5,
    land: { trees: 0.9, berries: 1.3, grass: 1.5, deadwood: 1, rock: 1, clay: 1, ore: 1 }, difficulty: "Gentle", source: W("Nairobi"),
  },
  {
    id: "amazon", name: "Amazon rainforest", station: "Manaus", country: "Brazil", lat: -3.1, lon: -60.02, elevation: 92, koppen: "Af",
    blurb: "Hot, wet and green. Trees everywhere, but stone is hard to find and food rots fast in the heat.",
    tempC: [26.7, 26.6, 26.7, 26.8, 27.0, 27.0, 27.0, 27.8, 28.2, 28.2, 27.8, 27.2], dayRange: 8,
    wetDays: [20, 19, 21, 20, 17, 12, 9, 7, 8, 11, 14, 17],
    wind: 1.6,
    land: { trees: 1.8, berries: 1.5, grass: 0.6, deadwood: 1.6, rock: 0.45, clay: 1.3, ore: 0.7 }, difficulty: "Moderate", source: W("Manaus"),
  },
  {
    id: "plains", name: "Great Plains", station: "Kansas City", country: "United States", lat: 39.1, lon: -94.58, elevation: 270, koppen: "Dfa",
    blurb: "Hot summers, snowy winters, big thunderstorms in spring. Great soil, few trees.",
    tempC: [-1.2, 1.3, 7.1, 13.2, 18.6, 23.9, 26.3, 25.4, 20.7, 14.1, 7.3, 1.2], dayRange: 11,
    wetDays: [6, 6, 8, 10, 12, 10, 9, 9, 8, 8, 7, 6],
    wind: 4.6,
    land: { trees: 0.6, berries: 1, grass: 1.6, deadwood: 0.7, rock: 0.9, clay: 1.2, ore: 1 }, difficulty: "Hard", source: W("Kansas City"),
  },
  {
    id: "kyoto", name: "Kamo river valley", station: "Kyoto", country: "Japan", lat: 35.01, lon: 135.77, elevation: 45, koppen: "Cfa",
    blurb: "Four sharp seasons: humid summers, cold dry winters, a rainy season in June.",
    tempC: [4.8, 5.4, 8.9, 14.4, 19.5, 23.3, 27.3, 28.5, 24.4, 18.4, 12.5, 7.2], dayRange: 9,
    wetDays: [9, 9, 11, 10, 10, 13, 12, 9, 11, 8, 7, 8],
    wind: 1.8,
    land: { trees: 1.4, berries: 1.1, grass: 1, deadwood: 1.2, rock: 1, clay: 1, ore: 0.9 }, difficulty: "Moderate", source: W("Kyoto"),
  },
  {
    id: "andes", name: "Sacred Valley", station: "Cusco", country: "Peru", lat: -13.53, lon: -71.97, elevation: 3399, koppen: "Cwb",
    blurb: "High in the Andes. Thin air, frosty nights, a wet summer and a dry winter.",
    tempC: [13.0, 13.1, 12.9, 12.5, 11.0, 9.6, 9.4, 10.6, 12.0, 13.2, 13.7, 13.4], dayRange: 15,
    wetDays: [18, 15, 13, 8, 3, 1, 2, 2, 5, 8, 11, 15],
    wind: 2.6,
    land: { trees: 0.5, berries: 0.8, grass: 1.3, deadwood: 0.6, rock: 1.6, clay: 1, ore: 1.4 }, difficulty: "Hard", source: W("Cusco"),
  },
  {
    id: "outback", name: "Central Australia", station: "Alice Springs", country: "Australia", lat: -23.7, lon: 133.88, elevation: 545, koppen: "BWh",
    blurb: "Red desert. Scorching summers, cold clear winter nights, rain only now and then.",
    tempC: [28.9, 27.8, 25.0, 20.3, 15.4, 12.2, 11.6, 14.2, 18.6, 22.7, 25.7, 27.7], dayRange: 15,
    wetDays: [4, 4, 3, 2, 2, 2, 2, 1, 2, 3, 4, 5],
    wind: 3.2,
    land: { trees: 0.4, berries: 0.6, grass: 0.9, deadwood: 0.8, rock: 1.6, clay: 0.8, ore: 1.5 }, difficulty: "Hard", source: W("Alice Springs"),
  },
  {
    id: "taiga", name: "Siberian taiga", station: "Yakutsk", country: "Russia", lat: 62.03, lon: 129.73, elevation: 100, koppen: "Dfd",
    blurb: "The coldest city on Earth. Winter nights fall below -40 °C. Summer is short and warm. Firewood is life.",
    tempC: [-38.6, -33.8, -20.1, -4.8, 7.5, 16.4, 19.5, 15.2, 6.1, -7.8, -27.0, -37.6], dayRange: 10,
    wetDays: [8, 6, 4, 5, 7, 9, 9, 10, 9, 10, 10, 9],
    wind: 2.0,
    land: { trees: 1.5, berries: 0.7, grass: 0.7, deadwood: 1.4, rock: 0.9, clay: 0.8, ore: 1.1 }, difficulty: "Brutal", source: W("Yakutsk"),
  },
];

export const LOCATION = Object.fromEntries(LOCATIONS.map((l) => [l.id, l])) as Record<string, Location>;
export const DEFAULT_LOCATION = "aegean";
