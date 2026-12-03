// One small "map engine" used by the Call screen.
//  - With a Google Maps API key (REACT_APP_GOOGLE_MAPS_API_KEY) it uses Google Maps,
//    styled to look like Snap Map.
//  - Without a key it falls back to the free OpenStreetMap map (Leaflet),
//    so the app still works for teammates who don't have a key.
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export const GOOGLE_KEY = (process.env.REACT_APP_GOOGLE_MAPS_API_KEY || "").trim();

// ---------- Snap Map-style colours for Google Maps ----------
const SNAP_LIGHT = [
  { elementType: "geometry", stylers: [{ color: "#eef1f8" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#7a8597" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#ffffff" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "poi.park", stylers: [{ visibility: "on" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#dcf2dc" }] },
  { featureType: "poi.park", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: "#fdfdfd" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#ffe9a8" }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#a9d5f7" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#4a90c9" }] },
];
const SNAP_DARK = [
  { elementType: "geometry", stylers: [{ color: "#1d2433" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8a94a8" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1d2433" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "poi.park", stylers: [{ visibility: "on" }] },
  { featureType: "poi.park", elementType: "geometry", stylers: [{ color: "#1f3a2e" }] },
  { featureType: "poi.park", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#2c3549" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#4a4030" }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0e2a47" }] },
];

// ---------- Load the Google Maps script once ----------
let googlePromise = null;
const loadGoogle = () => {
  if (window.google?.maps?.OverlayView) return Promise.resolve(window.google);
  if (googlePromise) return googlePromise;
  googlePromise = new Promise((resolve, reject) => {
    window.__adaGoogleReady = () => resolve(window.google);
    // Google calls this if the key is wrong or not allowed for this website
    window.gm_authFailure = () => reject(new Error("Google Maps key was rejected"));
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_KEY)}&v=weekly&loading=async&callback=__adaGoogleReady`;
    s.async = true;
    s.onerror = () => reject(new Error("Couldn't load Google Maps"));
    document.head.appendChild(s);
  });
  return googlePromise;
};

// ---------- Google Maps engine ----------
const createGoogleMap = async (el, { centre, zoom, dark, onMapClick, onFail }) => {
  const google = await loadGoogle();
  const map = new google.maps.Map(el, {
    center: { lat: centre.lat, lng: centre.lon },
    zoom,
    disableDefaultUI: true,
    clickableIcons: false,
    gestureHandling: "greedy",
    styles: dark ? SNAP_DARK : SNAP_LIGHT,
    backgroundColor: dark ? "#1d2433" : "#eef1f8",
  });
  map.addListener("click", () => onMapClick && onMapClick());
  // If the key fails after loading, tell the screen so it can switch to the free map
  window.gm_authFailure = () => onFail && onFail(new Error("Google Maps key was rejected"));

  // A web element placed on the map at a latitude/longitude
  class HtmlMarker extends google.maps.OverlayView {
    constructor(lat, lon, div, anchor, pane) {
      super();
      this.pos = new google.maps.LatLng(lat, lon);
      this.div = div;
      this.anchor = anchor;
      this.paneName = pane;
    }
    onAdd() {
      this.getPanes()[this.paneName].appendChild(this.div);
    }
    draw() {
      const p = this.getProjection().fromLatLngToDivPixel(this.pos);
      if (!p) return;
      this.div.style.left = `${p.x - this.anchor[0]}px`;
      this.div.style.top = `${p.y - this.anchor[1]}px`;
    }
    onRemove() {
      this.div.remove();
    }
  }

  return {
    kind: "google",
    addHtml(lat, lon, { html = "", className = "", size = [26, 26], anchor, onClick, zIndex = 0 }) {
      const div = document.createElement("div");
      div.className = `gmap-html ${className}`;
      div.innerHTML = html;
      div.style.width = `${size[0]}px`;
      div.style.height = `${size[1]}px`;
      div.style.zIndex = zIndex;
      const pane = onClick ? "overlayMouseTarget" : "overlayLayer";
      if (onClick) {
        div.addEventListener("click", (e) => {
          e.stopPropagation();
          onClick();
        });
        google.maps.OverlayView.preventMapHitsAndGesturesFrom(div);
      }
      const m = new HtmlMarker(lat, lon, div, anchor || [size[0] / 2, size[1] / 2], pane);
      m.setMap(map);
      return { el: div, remove: () => m.setMap(null) };
    },
    flyTo(lat, lon, z = 15) {
      map.panTo({ lat, lng: lon });
      map.setZoom(z);
    },
    panTo(lat, lon) {
      map.panTo({ lat, lng: lon });
    },
    refresh() {
      google.maps.event.trigger(map, "resize");
    },
    destroy() {
      window.gm_authFailure = undefined;
      el.innerHTML = "";
    },
  };
};

// ---------- Free fallback (Leaflet + OpenStreetMap) ----------
const createLeafletMap = (el, { centre, zoom, dark, onMapClick }) => {
  const map = L.map(el, { zoomControl: false, attributionControl: true }).setView([centre.lat, centre.lon], zoom);
  // OpenStreetMap (free, no key). Colours are softened with CSS to look more like Snap Map.
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  map.createPane("heat");
  map.getPane("heat").style.zIndex = 390;
  map.getPane("heat").style.pointerEvents = "none";
  map.on("click", () => onMapClick && onMapClick());

  // Once the map is removed (you left the Call page) every action becomes a
  // safe no-op, so a late resize/animation can't crash the app.
  let dead = false;
  const safe = (fn) => (...args) => {
    if (dead) return undefined;
    try {
      return fn(...args);
    } catch (e) {
      console.warn("[map]", e);
      return undefined;
    }
  };

  return {
    kind: "leaflet",
    addHtml: (lat, lon, opts) => {
      const { html = "", className = "", size = [26, 26], anchor, onClick, zIndex = 0 } = opts || {};
      if (dead) return { el: null, remove: () => {} };
      const marker = L.marker([lat, lon], {
        icon: L.divIcon({ className, html, iconSize: size, iconAnchor: anchor || [size[0] / 2, size[1] / 2] }),
        interactive: Boolean(onClick),
        pane: !onClick && className.includes("heat") ? "heat" : "markerPane",
        zIndexOffset: zIndex,
        keyboard: Boolean(onClick),
      }).addTo(map);
      if (onClick) marker.on("click", onClick);
      return { el: marker.getElement(), remove: () => { if (!dead) { try { marker.remove(); } catch {} } } };
    },
    flyTo: safe((lat, lon, z = 15) => {
      // Long jumps (e.g. London -> Liverpool) go straight there; short ones glide
      const far = map.distance(map.getCenter(), [lat, lon]) > 20000;
      if (far) map.setView([lat, lon], z, { animate: false });
      else map.flyTo([lat, lon], z, { duration: 0.8 });
    }),
    panTo: safe((lat, lon) => {
      map.panTo([lat, lon], { animate: true });
    }),
    refresh: safe(() => {
      map.invalidateSize();
    }),
    destroy: () => {
      if (dead) return;
      dead = true;
      try {
        map.stop(); // stop any fly/zoom animation first
        map.off();
        map.remove();
      } catch (e) {
        console.warn("[map]", e);
      }
    },
  };
};

// Use Google Maps if there's a key, otherwise the free map
export const createMap = async (el, options) => {
  if (GOOGLE_KEY) {
    try {
      return await createGoogleMap(el, options);
    } catch (err) {
      console.warn("Google Maps failed, using the free map instead:", err.message);
      el.innerHTML = "";
    }
  }
  return createLeafletMap(el, options);
};

export const createFreeMap = (el, options) => createLeafletMap(el, options);
