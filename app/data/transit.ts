export const C = {
  primary: "#0A6847", primaryDark: "#053D2B", primaryLight: "#10A37F",
  gold: "#D4AF37", accent: "#C5F467", cream: "#F5F2EB",
  white: "#FFFFFF", dark: "#0C0F0A", gray: "#6B7280",
  grayLight: "#F3F4F6", grayMid: "#E5E7EB",
  red: "#EF4444", orange: "#F97316", blue: "#3B82F6",
} as const;

// Minimal palette — green · gray · white only
export const P = {
  g100: "#0A6847",
  g80: "#10A37F",
  g60: "#3DB88A",
  g20: "rgba(10,104,71,0.10)",
  g10: "rgba(10,104,71,0.06)",
  gBrd: "1px solid rgba(10,104,71,0.20)",
  gBrdL: "1px solid rgba(10,104,71,0.12)",

  k90: "#1C1C1E",
  k70: "#3A3A3C",
  k50: "#6B7280",
  k30: "#9CA3AF",
  k15: "rgba(0,0,0,0.08)",
  k08: "rgba(0,0,0,0.05)",
  k04: "rgba(0,0,0,0.03)",
  kBrd: "1px solid rgba(0,0,0,0.07)",
  kBrdL: "1px solid rgba(0,0,0,0.04)",

  w100: "#FFFFFF",
  w90: "rgba(255,255,255,0.95)",
  w80: "rgba(255,255,255,0.82)",
  w60: "rgba(255,255,255,0.65)",
  w40: "rgba(255,255,255,0.42)",
  wBrd: "1px solid rgba(255,255,255,0.92)",
  wBrdL: "1px solid rgba(255,255,255,0.60)",

  blur: "blur(28px) saturate(180%)",
  blurH: "blur(40px) saturate(200%)",
  blurS: "blur(14px) saturate(160%)",
} as const;

export type Station = { lat: number; lng: number; name: string; line: "tram" | "metro" | "bus" };

export const TRAM_STATIONS: Station[] = [
  { lat: 35.6522, lng: -0.6198, name: "Es-Sénia", line: "tram" },
  { lat: 35.6610, lng: -0.6224, name: "Sidi El Bachir", line: "tram" },
  { lat: 35.6720, lng: -0.6255, name: "Hai El Makkari", line: "tram" },
  { lat: 35.6834, lng: -0.6274, name: "El Hamri", line: "tram" },
  { lat: 35.6978, lng: -0.6297, name: "USTO", line: "tram" },
  { lat: 35.7060, lng: -0.6355, name: "El Mourouj", line: "tram" },
  { lat: 35.7140, lng: -0.6412, name: "Hai Sabah", line: "tram" },
  { lat: 35.7210, lng: -0.6445, name: "Hai Bouamama", line: "tram" },
  { lat: 35.7300, lng: -0.6480, name: "Ibn Rochd", line: "tram" },
  { lat: 35.7376, lng: -0.6510, name: "Bouhenni", line: "tram" },
];

export const METRO_STATIONS: Station[] = [
  { lat: 35.6820, lng: -0.6100, name: "Caroubier", line: "metro" },
  { lat: 35.6920, lng: -0.6180, name: "Sidi Mabrouk", line: "metro" },
  { lat: 35.7020, lng: -0.6300, name: "Hai El Badr", line: "metro" },
  { lat: 35.7120, lng: -0.6400, name: "Centre", line: "metro" },
];

export const BUS_STATIONS: Station[] = [
  { lat: 35.6239, lng: -0.6213, name: "Aéroport", line: "bus" },
  { lat: 35.6500, lng: -0.6280, name: "Hai El Djorf", line: "bus" },
  { lat: 35.6700, lng: -0.6400, name: "Hai Es-Salem", line: "bus" },
  { lat: 35.6900, lng: -0.6560, name: "Hai Yasmine", line: "bus" },
  { lat: 35.7100, lng: -0.6600, name: "Centre Ville", line: "bus" },
];

export const ALL_STATIONS: Station[] = [...TRAM_STATIONS, ...METRO_STATIONS, ...BUS_STATIONS];
