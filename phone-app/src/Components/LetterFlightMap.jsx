import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// A 2D "flight tracker" map for a letter, in the style of an in-flight map:
// the bit already travelled is orange, the rest is a pale line, and a little
// plane sits on the route. Letters always go sender -> Soul Space mailbox -> pen pal.
export const ADA_MAILBOX = { lat: 51.5072, lon: -0.1276, label: "Soul Space mailbox" };

// A gently curved path between two points (like a flight arc on a flat map)
const arc = (a, b, steps = 48) => {
  const dx = b.lon - a.lon, dy = b.lat - a.lat;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(0.18 * len, 1.2);
  const mid = { lat: (a.lat + b.lat) / 2 + (dx / len) * bend, lon: (a.lon + b.lon) / 2 - (dy / len) * bend };
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps, u = 1 - t;
    pts.push([u * u * a.lat + 2 * u * t * mid.lat + t * t * b.lat, u * u * a.lon + 2 * u * t * mid.lon + t * t * b.lon]);
  }
  return pts;
};

// Where the plane is: 0..1 along the whole route
export const routeProgress = (l, at = Date.now()) => {
  const t = (k) => new Date(l[k]).getTime();
  const f = (a, b) => Math.min(1, Math.max(0, (at - t(a)) / Math.max(1, t(b) - t(a))));
  if (at >= t("deliveredAt")) return 1;
  if (at >= t("transitAt")) return 0.5 + 0.5 * f("transitAt", "deliveredAt");
  if (at >= t("mailboxAt")) return 0.5; // waiting at the mailbox for the safety check
  return 0.5 * f("postedAt", "mailboxAt");
};

const PLANE = `<svg viewBox="0 0 64 64" width="38" height="38"><path fill="#fff" stroke="#3a4a5c" stroke-width="1.5"
 d="M32 3c2.4 0 3.6 3.2 3.6 7v14.5l21.4 12.3v5.4l-21.4-6.4v13.6l6.6 4.8v4.4L32 55.8 21.8 58.6v-4.4l6.6-4.8V35.8L7 42.2v-5.4l21.4-12.3V10c0-3.8 1.2-7 3.6-7z"/></svg>`;
const SHADOW = PLANE.replace('fill="#fff" stroke="#3a4a5c"', 'fill="rgba(0,0,0,.35)" stroke="none"');

const label = (map, p, text, cls = "") =>
  L.marker([p.lat, p.lon], {
    interactive: false, keyboard: false,
    icon: L.divIcon({ className: `fm-label ${cls}`, html: `<span class="fm-dot"></span><span class="fm-name">${text}</span>`, iconSize: [0, 0] }),
  }).addTo(map);

const LetterFlightMap = ({ from, to, letter, now }) => {
  const elRef = useRef(null);
  const st = useRef(null); // the live map bits

  // Build the map once for this letter's route
  useEffect(() => {
    if (!elRef.current || !from || !to) return undefined;
    const map = L.map(elRef.current, {
      zoomControl: false, attributionControl: true, scrollWheelZoom: false, tap: false,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 12, minZoom: 5,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const legA = arc(from, ADA_MAILBOX);
    const legB = arc(ADA_MAILBOX, to);
    const route = [...legA, ...legB.slice(1)];
    L.polyline(route, { color: "#ffffff", weight: 7, opacity: 0.55, lineCap: "round", interactive: false }).addTo(map);
    const flown = L.polyline([], { color: "#ffb000", weight: 7, opacity: 1, lineCap: "round", interactive: false }).addTo(map);
    label(map, from, from.label);
    label(map, ADA_MAILBOX, "🛡️ Soul Space mailbox", "fm-mailbox");
    label(map, to, to.label);
    const shadow = L.marker(route[0], { interactive: false, keyboard: false, icon: L.divIcon({ className: "fm-plane fm-shadow", html: SHADOW, iconSize: [38, 38] }) }).addTo(map);
    const plane = L.marker(route[0], { interactive: false, keyboard: false, icon: L.divIcon({ className: "fm-plane", html: PLANE, iconSize: [38, 38] }), zIndexOffset: 1000 }).addTo(map);
    map.fitBounds(L.latLngBounds(route), { animate: false, paddingTopLeft: [40, 40], paddingBottomRight: [120, 40] });

    st.current = { map, route, legA, flown, plane, shadow, dead: false };
    const onResize = () => { try { if (!st.current?.dead) map.invalidateSize(); } catch {} };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (st.current) st.current.dead = true;
      try { map.stop(); map.off(); map.remove(); } catch {}
      st.current = null;
    };
  }, [from?.lat, from?.lon, to?.lat, to?.lon, from?.label, to?.label]); // eslint-disable-line react-hooks/exhaustive-deps

  // Move the plane and the orange line as time passes
  useEffect(() => {
    const s = st.current;
    if (!s || s.dead || !letter) return;
    try {
      const p = routeProgress(letter, now);
      const n = s.route.length - 1;
      const i = Math.min(n - 1, Math.floor(p * n));
      const frac = p * n - i;
      const a = s.route[i], b = s.route[Math.min(n, i + 1)];
      const pos = [a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac];
      s.flown.setLatLngs([...s.route.slice(0, i + 1), pos]);
      s.plane.setLatLng(pos);
      s.shadow.setLatLng([pos[0] - 0.12, pos[1] + 0.1]);
      // Point the plane along the route (screen angle)
      const pa = s.map.latLngToLayerPoint(a), pb = s.map.latLngToLayerPoint(b);
      const deg = (Math.atan2(pb.y - pa.y, pb.x - pa.x) * 180) / Math.PI + 90;
      const landed = p >= 1 || letter.stage === "mailbox";
      [s.plane, s.shadow].forEach((m) => {
        const svg = m.getElement()?.querySelector("svg");
        if (svg) svg.style.transform = `rotate(${deg}deg) scale(${landed ? 0.8 : 1})`;
      });
      s.shadow.getElement()?.classList.toggle("fm-hidden", landed);
    } catch {}
  }, [letter, now]);

  return <div ref={elRef} className="letter-flight-map" role="img"
    aria-label={`Map: letter travelling from ${from?.label} to the Soul Space mailbox, then to ${to?.label}`} />;
};

export default LetterFlightMap;
