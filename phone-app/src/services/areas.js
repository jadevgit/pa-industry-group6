// Works out where to centre the map, from the area in the user's profile.
// Rough area centres only - never anyone's exact location.
const AREAS = {
  victoria: [51.4952, -0.1439], pimlico: [51.4893, -0.1334], westminster: [51.4995, -0.1300],
  belgravia: [51.4975, -0.1540], vauxhall: [51.4861, -0.1230], chelsea: [51.4875, -0.1687],
  kensington: [51.4991, -0.1938], soho: [51.5137, -0.1349], "kings cross": [51.5308, -0.1238],
  camden: [51.5390, -0.1426], islington: [51.5362, -0.1031], shoreditch: [51.5265, -0.0786],
  brixton: [51.4613, -0.1156], clapham: [51.4618, -0.1384], greenwich: [51.4826, -0.0077],
  stratford: [51.5416, -0.0034], tottenham: [51.5880, -0.0720], "seven sisters": [51.5822, -0.0749],
  hackney: [51.5450, -0.0553], "canary wharf": [51.5054, -0.0235], london: [51.5072, -0.1276],
  croydon: [51.3762, -0.0982], lewisham: [51.4615, -0.0137], "north west london": [51.5560, -0.2190],
  // Rest of the UK (city centres)
  liverpool: [53.4084, -2.9916], manchester: [53.4808, -2.2426], birmingham: [52.4862, -1.8904],
  newcastle: [54.9783, -1.6178], guildford: [51.2362, -0.5704], leicester: [52.6369, -1.1398],
  brighton: [50.8225, -0.1372], leeds: [53.8008, -1.5491], sheffield: [53.3811, -1.4701],
  bristol: [51.4545, -2.5879], nottingham: [52.9548, -1.1581], oxford: [51.7520, -1.2577],
  cambridge: [52.2053, 0.1218], cardiff: [51.4816, -3.1791], glasgow: [55.8642, -4.2518],
  edinburgh: [55.9533, -3.1883], belfast: [54.5973, -5.9301], southampton: [50.9097, -1.4044],
  york: [53.9600, -1.0873], coventry: [52.4068, -1.5197],
};
// Nice names for the search suggestions
export const AREA_NAMES = Object.keys(AREAS).map((n) =>
  n.replace(/\b\w/g, (c) => c.toUpperCase()).replace("Kings", "King's")
);

// Finds an area from what someone typed, e.g. "pimlico" or "Kings Cross"
export const findArea = (text) => {
  const key = (text || "").toLowerCase().replace(/[^a-z ]/g, "").trim();
  if (key.length < 2) return null;
  const match =
    Object.keys(AREAS).find((name) => name === key) ||
    Object.keys(AREAS).find((name) => name.startsWith(key)) ||
    Object.keys(AREAS).find((name) => key.includes(name));
  if (!match) return null;
  const label = AREA_NAMES[Object.keys(AREAS).indexOf(match)];
  return { lat: AREAS[match][0], lon: AREAS[match][1], label };
};

export const DEFAULT_CENTRE = { lat: AREAS.victoria[0], lon: AREAS.victoria[1], label: "Victoria" };

// ---- Places looked up online (OpenStreetMap, free, no key) ----
// Results are remembered in this browser so each place is only looked up once.
const GEO_KEY = "ada-geocode-cache";
const readGeo = () => {
  try {
    return JSON.parse(localStorage.getItem(GEO_KEY) || "{}");
  } catch {
    return {};
  }
};
const cleanKey = (text) => (text || "").toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();

// Any town, city or area in the UK, e.g. "Stockport" or "Leamington Spa"
export const geocodeArea = async (text) => {
  const known = findArea(text);
  if (known) return known;
  const key = cleanKey(text);
  if (key.length < 3) return null;
  const cache = readGeo();
  if (cache[key] !== undefined) return cache[key];
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=gb&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    const data = await res.json();
    const hit = data?.[0];
    const label = text.trim().replace(/\b\w/g, (c) => c.toUpperCase());
    // Round to ~1km so we only ever keep a rough area, never an exact spot
    const place = hit ? { lat: +(+hit.lat).toFixed(2), lon: +(+hit.lon).toFixed(2), label } : null;
    cache[key] = place;
    localStorage.setItem(GEO_KEY, JSON.stringify(cache));
    return place;
  } catch {
    return null; // offline - fall back to the default area
  }
};

export const mapCentreFor = (user) => {
  // 1. Rough location saved by the website's sign-up
  const g = user?.geo;
  if (g && !g.hidden && g.lat && g.lon) {
    return { lat: g.lat, lon: g.lon, label: user.area?.label || g.label || "Your area" };
  }
  // 2. Area name typed in the profile, e.g. "Pimlico"
  const label = (user?.area?.label || user?.area?.city || "").trim();
  const key = label.toLowerCase().replace(/[^a-z ]/g, "");
  const match = Object.keys(AREAS).find((name) => key.includes(name));
  if (match) return { lat: AREAS[match][0], lon: AREAS[match][1], label };
  // 3. Somewhere we looked up online before
  const looked = key && readGeo()[cleanKey(label)];
  if (looked) return { ...looked, label };
  // 4. Default: Victoria (Call page then looks the area up online)
  return DEFAULT_CENTRE;
};

// Distance in km between two points
export const distanceKm = (a, b) => {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

export const formatDistance = (km) =>
  km < 1 ? `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m away` : `${km.toFixed(1)} km away`;
