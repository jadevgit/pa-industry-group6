import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import {
  Map as MapLibreMap,
  Marker,
  LngLatBounds,
  NavigationControl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import Avatar from "./Avatar";
import ContactActions from "./ContactActions";
import Icon from "./Icon";
import NearbyList from "./NearbyList";

const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

const humanise = (value) =>
  String(value || "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

// Deterministic small offset. Display only. Not stored. Not exact.
function jitter(userId, cell, lat, lon) {
  const s = `${userId}|${cell}`;
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const dx = ((h % 1000) / 1000 - 0.5) * 0.003;
  const dy = (((h >> 10) % 1000) / 1000 - 0.5) * 0.003;
  return [lat + dx, lon + dy];
}

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

function applyMinimalist3DStyle(map, isDark) {
  const style = map.getStyle();
  if (!style || !Array.isArray(style.layers)) return;

  // Hide noisy POI / transit icon clutter for a calm, minimalist map
  for (const layer of style.layers) {
    const id = layer.id || "";
    if (/^(poi|transit|aerodrome|cablecar|ferry)/i.test(id)) {
      map.setLayoutProperty(id, "visibility", "none");
    }
  }

  // Subtle palette adaptation in dark mode so the map blends with the quiet UI
  if (isDark) {
    for (const layer of style.layers) {
      const id = layer.id || "";
      if (layer.type === "background") {
        map.setPaintProperty(id, "background-color", "#1c1c1e");
      } else if (id === "water" && layer.type === "fill") {
        map.setPaintProperty(id, "fill-color", "#14181d");
      } else if (id === "park" && layer.type === "fill") {
        map.setPaintProperty(id, "fill-color", "#202421");
      } else if (/landcover|landuse/i.test(id) && layer.type === "fill") {
        map.setPaintProperty(id, "fill-color", "#222225");
      } else if (/highway|road|street|motorway|trunk|primary|secondary|tertiary/i.test(id) && layer.type === "line") {
        map.setPaintProperty(id, "line-color", "#2d2e33");
      } else if (layer.type === "symbol") {
        map.setPaintProperty(id, "text-color", "#9e9c96");
        map.setPaintProperty(id, "text-halo-color", "#1c1c1e");
      }
    }
  }

  // Replace flat 2D building fill with client-side 3D extruded buildings
  if (map.getLayer("building")) {
    map.setLayoutProperty("building", "visibility", "none");
  }

  if (!map.getLayer("building-3d") && style.sources?.openmaptiles) {
    const firstSymbol = style.layers.find((l) => l.type === "symbol")?.id;
    map.addLayer(
      {
        id: "building-3d",
        type: "fill-extrusion",
        source: "openmaptiles",
        "source-layer": "building",
        minzoom: 12,
        filter: ["!", ["has", "hide_3d"]],
        paint: {
          "fill-extrusion-color": isDark ? "#2c2d33" : "#e3e1dc",
          "fill-extrusion-height": ["coalesce", ["get", "render_height"], 8],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": 0.86,
        },
      },
      firstSymbol
    );
  }
}

const NearbyMap = ({
  users,
  currentUser,
  palIds,
  pendingIds,
  sendingIds,
  onConnect,
}) => {
  const navigate = useNavigate();
  const frameRef = useRef(null);
  const elRef = useRef(null);
  const mapRef = useRef(null);
  const markerEntriesRef = useRef([]);
  const hideTimerRef = useRef(null);
  const is3DRef = useRef(true);

  const [mapReady, setMapReady] = useState(false);
  const [mapFallback, setMapFallback] = useState(false);
  const [is3D, setIs3D] = useState(true);
  const [markerTargets, setMarkerTargets] = useState([]);
  const [hovered, setHovered] = useState(null); // { user, lngLat }
  const [hoverPoint, setHoverPoint] = useState(null); // { x, y }

  const mappable = useMemo(
    () =>
      (users || []).filter(
        (u) => !u.geo?.hidden && u.geo?.lat != null && u.geo?.lon != null
      ),
    [users]
  );

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleHide = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = setTimeout(() => {
      setHovered(null);
      setHoverPoint(null);
    }, 180);
  }, [clearHideTimer]);

  const syncHoverPosition = useCallback((target = hovered) => {
    const map = mapRef.current;
    if (!map || !target?.lngLat) {
      setHoverPoint(null);
      return;
    }
    const pt = map.project(target.lngLat);
    setHoverPoint({ x: pt.x, y: pt.y });
  }, [hovered]);

  const showHover = useCallback(
    (user, lngLat) => {
      clearHideTimer();
      const next = { user, lngLat };
      setHovered(next);
      const map = mapRef.current;
      if (map) {
        const pt = map.project(lngLat);
        setHoverPoint({ x: pt.x, y: pt.y });
      }
    },
    [clearHideTimer]
  );

  useEffect(() => {
    if (!elRef.current) return undefined;
    if (!supportsWebGL()) {
      setMapFallback(true);
      return undefined;
    }

    const isDark =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;

    let map;
    try {
      map = new MapLibreMap({
        container: elRef.current,
        style: STYLE_URL,
        center: [-0.1278, 51.5074],
        zoom: 12.5,
        pitch: 45,
        bearing: -12,
        antialias: true,
        attributionControl: { compact: true },
      });
    } catch {
      setMapFallback(true);
      return undefined;
    }

    mapRef.current = map;
    map.addControl(
      new NavigationControl({ visualizePitch: true }),
      "top-right"
    );

    map.on("style.load", () => {
      applyMinimalist3DStyle(map, isDark);
      setMapReady(true);
    });

    map.on("error", (event) => {
      if (event?.error && !map.loaded()) {
        // Keep markers usable even if a tile request fails
        setMapReady(true);
      }
    });

    return () => {
      clearHideTimer();
      for (const entry of markerEntriesRef.current) {
        entry.marker.remove();
      }
      markerEntriesRef.current = [];
      setMarkerTargets([]);
      map.remove();
      mapRef.current = null;
    };
  }, [clearHideTimer]);

  // Keep hover card anchored to projected 3D coordinates while panning/zooming
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hovered) return undefined;

    const update = () => syncHoverPosition(hovered);
    update();
    map.on("move", update);
    map.on("zoom", update);
    map.on("pitch", update);
    map.on("rotate", update);
    return () => {
      map.off("move", update);
      map.off("zoom", update);
      map.off("pitch", update);
      map.off("rotate", update);
    };
  }, [hovered, syncHoverPosition]);

  // Render SVG avatar markers on the MapLibre map
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clean up existing markers before recreating
    for (const entry of markerEntriesRef.current) {
      entry.marker.remove();
    }
    markerEntriesRef.current = [];

    const bounds = new LngLatBounds();
    const nextTargets = [];
    let count = 0;

    for (const u of mappable) {
      const [lat, lon] = jitter(u.id || u.username, u.geo.cell, u.geo.lat, u.geo.lon);
      const lngLat = [lon, lat];
      bounds.extend(lngLat);
      count += 1;

      const name = u.displayName || u.username || "Soul Space member";
      const area = u.area?.label || u.geo?.label || "Approximate area";

      const el = document.createElement("button");
      el.type = "button";
      el.className = "map-avatar-marker";
      el.setAttribute("aria-label", `View ${name}'s profile (${area})`);

      const inner = document.createElement("span");
      inner.className = "map-avatar-ring";
      el.appendChild(inner);

      el.addEventListener("mouseenter", () => showHover(u, lngLat));
      el.addEventListener("mouseleave", scheduleHide);
      el.addEventListener("focus", () => showHover(u, lngLat));
      el.addEventListener("blur", scheduleHide);
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        if (u.id) {
          navigate(`/users/${encodeURIComponent(u.id)}`);
        }
      });

      const marker = new Marker({ element: el, anchor: "center" })
        .setLngLat(lngLat)
        .addTo(map);

      markerEntriesRef.current.push({ marker });
      nextTargets.push({
        key: u.id || u.username || String(count),
        user: u,
        name,
        container: inner,
      });
    }
    setMarkerTargets(nextTargets);

    if (count === 1) {
      const only = bounds.getCenter();
      map.easeTo({
        center: [only.lng, only.lat],
        zoom: 14.5,
        pitch: is3DRef.current ? 45 : 0,
        bearing: is3DRef.current ? -12 : 0,
        duration: 450,
      });
    } else if (count > 1) {
      map.fitBounds(bounds, {
        padding: 56,
        maxZoom: 15,
        pitch: is3DRef.current ? 45 : 0,
        bearing: is3DRef.current ? -12 : 0,
        duration: 450,
      });
    } else {
      map.setCenter([-0.1278, 51.5074]);
      map.setZoom(12);
    }
  }, [mappable, mapReady, navigate, scheduleHide, showHover]);

  const toggle3D = () => {
    const next3D = !is3D;
    is3DRef.current = next3D;
    setIs3D(next3D);
    const map = mapRef.current;
    if (map) {
      map.easeTo({
        pitch: next3D ? 45 : 0,
        bearing: next3D ? -12 : 0,
        duration: 350,
      });
    }
  };

  const hoveredUser = hovered?.user;
  const hoveredName = hoveredUser?.displayName || hoveredUser?.username || "Soul Space member";
  const hoveredArea = hoveredUser?.area?.label || hoveredUser?.geo?.label || "Area not shared";
  const hoveredTags = [
    ...(hoveredUser?.needs || []).slice(0, 2).map((n) => humanise(n)),
    ...(hoveredUser?.interests || []).slice(0, 2),
  ].slice(0, 3);
  // Clamp hover card horizontally within frame bounds
  const frameWidth = frameRef.current?.clientWidth || 720;
  const clampedX = hoverPoint
    ? Math.max(132, Math.min(frameWidth - 132, hoverPoint.x))
    : 0;
  const placeBelow = hoverPoint ? hoverPoint.y < 185 : false;

  return (
    <section className="nearby-map-section" aria-label="Rough nearby map">
      <div className="map-frame" ref={frameRef}>
        {mapFallback ? (
          <div className="nearby-map nearby-map--fallback" role="region" aria-label="Approximate map unavailable">
            <p className="form-note">
              Interactive 3D map preview needs WebGL support. Use the list below to browse nearby people.
            </p>
          </div>
        ) : (
          <div
            className="nearby-map"
            ref={elRef}
            role="application"
            aria-label="Approximate 3D map of nearby members"
          />
        )}

        {!mapFallback && (
          <button
            type="button"
            className="map-tilt-toggle"
            onClick={toggle3D}
            aria-pressed={is3D}
            title={is3D ? "Switch to flat 2D view" : "Switch to 3D buildings view"}
          >
            <Icon name="layers" size={14} />
            <span>{is3D ? "3D" : "2D"}</span>
          </button>
        )}

        {hoveredUser && hoverPoint && (
          <div
            className={`map-hover-card${placeBelow ? " is-below" : ""}`}
            style={{ left: `${clampedX}px`, top: `${hoverPoint.y}px` }}
            role="dialog"
            aria-label={`${hoveredName} preview`}
            onMouseEnter={clearHideTimer}
            onMouseLeave={scheduleHide}
          >
            <div className="map-hover-head">
              <Avatar config={hoveredUser.avatar} size={36} label={`${hoveredName} avatar`} />
              <div className="map-hover-id">
                <strong>{hoveredName}</strong>
                {hoveredUser.username && <span>@{hoveredUser.username}</span>}
              </div>
            </div>

            <p className="map-hover-area">
              <Icon name="pin" size={13} />
              <span>{hoveredArea}</span>
            </p>

            {hoveredTags.length > 0 && (
              <div className="map-hover-tags">
                {hoveredTags.map((tag) => (
                  <span key={tag} className="chip">{tag}</span>
                ))}
              </div>
            )}

            <div className="map-hover-actions">
              <ContactActions
                user={hoveredUser}
                currentUser={currentUser}
                isPal={Boolean(palIds?.has(hoveredUser.id))}
                pending={Boolean(pendingIds?.has(hoveredUser.id))}
                sending={Boolean(sendingIds?.has(hoveredUser.id))}
                onConnect={onConnect}
                compact
              />
              <Link
                to={`/users/${encodeURIComponent(hoveredUser.id)}`}
                className="button button--secondary map-hover-btn"
              >
                <Icon name="expand" size={13} />
                <span>Expand</span>
              </Link>
            </div>
          </div>
        )}

        <p className="map-legend">
          <span className="map-legend-dot" aria-hidden="true" />
          Approximate area · Click an avatar for profile
        </p>
      </div>

      {markerTargets.map((target) =>
        createPortal(
          <Avatar config={target.user.avatar} size={40} label={`${target.name} avatar`} />,
          target.container,
          target.key
        )
      )}

      <p className="form-note">Map avatars show approximate areas only.</p>
      {/* Always provide a list fallback. */}
      <NearbyList
        users={users}
        currentUser={currentUser}
        palIds={palIds}
        pendingIds={pendingIds}
        sendingIds={sendingIds}
        onConnect={onConnect}
      />
    </section>
  );
};

export default NearbyMap;
