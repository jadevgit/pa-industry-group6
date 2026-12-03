// Files in /public (photos, icons) need the app's base path in front of them
// when the app is hosted under a sub-path, e.g. https://site/phone/personas/julia.jpg
const BASE = (process.env.PUBLIC_URL || "").replace(/\/+$/, "");
export const asset = (p) =>
  typeof p === "string" && BASE && p.startsWith("/") && !p.startsWith("//") && !p.startsWith(`${BASE}/`) ? `${BASE}${p}` : p;
export default asset;
