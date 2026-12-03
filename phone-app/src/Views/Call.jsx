import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import professionals from "../data/professionals";
import { renderToStaticMarkup } from "react-dom/server";
import { mapCentreFor, distanceKm, formatDistance, findArea, geocodeArea, AREA_NAMES, DEFAULT_CENTRE } from "../services/areas";
import { useAuth } from "../context/AuthContext";
import { getTheme } from "../services/theme";
import ProfilePic from "../Components/ProfilePic";
import CallScreen from "../Components/CallScreen";
import { createMap, createFreeMap } from "../services/mapEngine";
import VerifiedBadge from "../Components/VerifiedBadge";

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Does a professional match the specialism someone typed? ("grief", "young people"...)
const matchesSpecialism = (pro, text) => {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [pro.title, pro.about, ...pro.specialties].join(" ").toLowerCase();
  return words.every((w) => haystack.includes(w));
};

const SPECIALISM_IDEAS = ["Loneliness", "Grief", "Young people", "Anxiety", "Older adults", "Befriending"];

// Full-screen Snap Map-style map of professionals near the user's area
const Call = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const mapEl = useRef(null);
  const mapRef = useRef(null); // the map engine (Google or free map)
  const markersRef = useRef({});
  const [mapReady, setMapReady] = useState(0);
  const [selected, setSelected] = useState(null);
  const [calling, setCalling] = useState(null);
  const [missed, setMissed] = useState(null);

  // Search
  const [searchOpen, setSearchOpen] = useState(false);
  const [specialism, setSpecialism] = useState("");
  const [areaText, setAreaText] = useState("");

  // Your area: from your profile. Towns we don't know yet are looked up online.
  const quickHome = useMemo(() => mapCentreFor(user), [user]);
  const [lookedUp, setLookedUp] = useState(null);
  const areaLabel = (user?.area?.label || "").trim();
  useEffect(() => {
    setLookedUp(null);
    if (!areaLabel || quickHome !== DEFAULT_CENTRE) return undefined;
    let live = true;
    geocodeArea(areaLabel).then((place) => live && place && setLookedUp(place));
    return () => { live = false; };
  }, [areaLabel, quickHome]);
  const home = lookedUp || quickHome;

  // Safeguarding: under-18s only see professionals who are DBS checked
  // Teens and anonymous users only see DBS-checked professionals
  const isTeen = user?.ageGroup === "under18" || !!user?.isAnonymous;
  const available = useMemo(
    () => (isTeen ? professionals.filter((p) => p.dbsChecked) : professionals),
    [isTeen]
  );
  // Area typed in the search: instant for known places, otherwise looked up online
  const knownArea = useMemo(() => findArea(areaText), [areaText]);
  const [foundArea, setFoundArea] = useState(null);
  useEffect(() => {
    setFoundArea(null);
    if (knownArea || areaText.trim().length < 3) return undefined;
    let live = true;
    const t = setTimeout(() => geocodeArea(areaText).then((p) => live && setFoundArea(p)), 600);
    return () => { live = false; clearTimeout(t); };
  }, [areaText, knownArea]);
  const searchedArea = knownArea || foundArea;
  const centre = searchedArea || home;

  const results = useMemo(
    () =>
      available
        .filter((p) => matchesSpecialism(p, specialism))
        .map((p) => ({ ...p, km: distanceKm(centre, p) }))
        .sort((a, b) => a.km - b.km),
    [specialism, centre, available]
  );
  const filtering = specialism.trim().length > 0;

  // Create the map once (Google Maps if there's a key, otherwise the free map)
  useEffect(() => {
    let cancelled = false;
    if (!mapEl.current) return undefined;
    // Each start gets its own fresh box, so a quick restart (React does this in
    // development) can never try to build two maps in the same place.
    const el = document.createElement("div");
    el.className = "map-inner";
    mapEl.current.appendChild(el);

    const drawPins = (engine) => {
      markersRef.current = {};
      // Blue dots for each professional
      professionals.forEach((pro) => {
        markersRef.current[pro.id] = engine.addHtml(pro.lat, pro.lon, {
          className: "pro-pin",
          html: `<span class="pro-dot" title="${escapeHtml(pro.name)}"></span>`,
          size: [26, 26],
          zIndex: 10,
          onClick: () => {
            setSearchOpen(false);
            setSelected(pro);
          },
        });
      });
    };

    const options = {
      centre: home,
      zoom: 15,
      dark: getTheme() === "dark",
      onMapClick: () => {
        setSelected(null);
        setSearchOpen(false);
      },
      // If Google rejects the key later, switch to the free map
      onFail: () => {
        if (cancelled || !mapRef.current) return;
        mapRef.current.destroy();
        const free = createFreeMap(el, options);
        free.__box = el;
        mapRef.current = free;
        drawPins(free);
        setMapReady((n) => n + 1);
      },
    };

    const ready = createMap(el, options).then((engine) => {
      if (cancelled) return engine;
      engine.__box = el;
      mapRef.current = engine;
      drawPins(engine);
      setMapReady((n) => n + 1);
      setTimeout(() => engine.refresh(), 150); // measure the box inside the phone frame
      return engine;
    });

    return () => {
      cancelled = true;
      ready.then((engine) => {
        // Tidy up whichever map this start made (and the free backup, if it switched)
        const current = mapRef.current && mapRef.current.__box === el ? mapRef.current : null;
        if (current) {
          mapRef.current = null;
          if (current !== engine) current.destroy();
        }
        engine.destroy();
        el.remove();
      });
      markersRef.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "You" marker at your area
  useEffect(() => {
    const engine = mapRef.current;
    if (!engine) return undefined;
    // Your profile picture (or your cartoon avatar if you haven't added one)
    const inner = user?.photo
      ? `<img src="${escapeHtml(user.photo)}" alt="" />`
      : renderToStaticMarkup(<ProfilePic avatar={user?.avatar} size={44} label="You" />);
    const me = engine.addHtml(home.lat, home.lon, {
      className: "me-pin",
      html: `<span class="me-badge">${inner}</span><span class="me-label">You</span>`,
      size: [58, 74],
      anchor: [29, 60],
      zIndex: 20,
    });
    return () => me.remove();
  }, [home, user, mapReady]);

  // Fly to the area typed in the search
  useEffect(() => {
    if (mapRef.current) mapRef.current.flyTo(centre.lat, centre.lon, 15);
  }, [centre.lat, centre.lon, mapReady]);

  // Fade out dots that don't match the specialism search; highlight the selected one;
  // completely hide professionals a teen isn't allowed to see
  useEffect(() => {
    const ids = new Set(results.map((r) => r.id));
    const allowed = new Set(available.map((p) => p.id));
    Object.entries(markersRef.current).forEach(([id, m]) => {
      const el = m.el;
      if (!el) return;
      el.classList.toggle("teen-hidden", !allowed.has(id));
      el.classList.toggle("dimmed", filtering && !ids.has(id));
      el.classList.toggle("selected", selected?.id === id);
    });
  }, [results, filtering, selected, mapReady, available]);

  // If a hidden professional was open, close their card
  useEffect(() => {
    if (selected && !available.some((p) => p.id === selected.id)) setSelected(null);
  }, [available, selected]);

  useEffect(() => {
    if (selected && mapRef.current) {
      mapRef.current.panTo(selected.lat - 0.0012, selected.lon);
    }
  }, [selected]);

  const choose = (pro) => {
    setSearchOpen(false);
    setSelected(pro);
  };

  const recentre = () => {
    setSelected(null);
    setAreaText("");
    mapRef.current?.flyTo(home.lat, home.lon, 15);
  };

  const clearSearch = () => {
    setSpecialism("");
    setAreaText("");
  };

  const nearbyCount = results.filter((p) => p.km < 2).length;
  const host = document.querySelector(".ios-app") || document.body;

  return (
    <div className="map-page">
      <div ref={mapEl} className="map snap-map" role="application" aria-label="Map of professionals" />

      {/* Search bar at the top (Snap Map style pill) */}
      {!searchOpen ? (
        <button type="button" className="map-pill" onClick={() => { setSelected(null); setSearchOpen(true); }}
          aria-label="Search professionals by specialism and area">
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
            <circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
            <path d="M15 15l5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <strong>{filtering ? specialism : centre.label}</strong>
          <span className="map-pill-sub">
            · {filtering ? `${results.length} found` : `${nearbyCount} nearby`}
          </span>
        </button>
      ) : (
        <div className="map-search" role="search">
          <div className="map-search-row">
            <label htmlFor="spec">Specialism:</label>
            <input id="spec" autoFocus value={specialism} placeholder="e.g. grief, young people"
              onChange={(e) => setSpecialism(e.target.value)} autoComplete="off" />
          </div>
          <div className="map-search-row">
            <label htmlFor="area">Area:</label>
            <input id="area" value={areaText} placeholder={`e.g. Pimlico (now: ${home.label})`}
              onChange={(e) => setAreaText(e.target.value)} list="area-names" autoComplete="off" />
            <datalist id="area-names">{AREA_NAMES.map((a) => <option key={a} value={a} />)}</datalist>
          </div>
          {areaText.trim() && !searchedArea && (
            <div className="map-search-hint">Area not found - showing near {home.label}</div>
          )}

          {!filtering && (
            <div className="map-search-chips">
              {SPECIALISM_IDEAS.map((s) => (
                <button key={s} type="button" className="quick-reply" onClick={() => setSpecialism(s)}>{s}</button>
              ))}
            </div>
          )}

          <div className="map-search-title">
            {results.length === 0 ? "No professionals found" : `Nearest to ${centre.label}`}
          </div>
          <ul className="map-results">
            {results.slice(0, 8).map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => choose(p)}>
                  <ProfilePic avatar={p.avatar} size={36} label={p.name} />
                  <span className="map-result-text">
                    <strong>{p.name} {p.dbsChecked && <VerifiedBadge kind="dbs" size={15} interactive={false} />}</strong>
                    <span>{p.title} · {formatDistance(p.km)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="map-search-actions">
            <button type="button" className="plain-btn" onClick={clearSearch}>Clear</button>
            <button type="button" onClick={() => setSearchOpen(false)}>Show on map</button>
          </div>
        </div>
      )}

      <div className="map-demo-tag">
        {isTeen ? "🛡️ Showing DBS-checked professionals only" : "Demo professionals"}
      </div>

      {/* Round floating button, like Snap Map */}
      <button type="button" className="map-recentre" onClick={recentre} aria-label="Back to my area">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path fill="currentColor" d="M21 3 3 10.5l7.2 2.3L12.5 20z" />
        </svg>
      </button>

      {/* Professional's card */}
      {selected && (
        <div className="pro-sheet" role="dialog" aria-label={selected.name}>
          <div className="sheet-handle" />
          <button type="button" className="sheet-close" onClick={() => setSelected(null)} aria-label="Close">✕</button>
          <div className="pro-head">
            <ProfilePic avatar={selected.avatar} size={64} label={selected.name} />
            <div>
              <div className="pro-name">
                {selected.name}
                {selected.dbsChecked && <VerifiedBadge kind="dbs" size={20} />}
              </div>
              <div className="pro-title">{selected.title}</div>
              <div className="pro-dist">{selected.area} · {formatDistance(distanceKm(home, selected))}</div>
            </div>
          </div>
          <div className="pro-tags">
            {selected.specialties.map((s) => <span key={s} className="pill pill-blue">{s}</span>)}
          </div>
          <p className="pro-about"><strong>About me: </strong>{selected.about}</p>
          <button type="button" className="call-now" onClick={() => { setCalling(selected); setSelected(null); }}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path fill="currentColor" d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
            </svg>
            Call {selected.name.split(" ").slice(-2).join(" ")}
          </button>
        </div>
      )}

      {calling && <CallScreen pro={calling} onEnded={() => { setMissed(calling); setCalling(null); }} />}

      {/* "Couldn't pick up" pop-up, iPhone alert style */}
      {missed && createPortal(
        <div className="ios-alert-backdrop" role="alertdialog" aria-labelledby="missed-title" aria-describedby="missed-text">
          <div className="ios-alert">
            <ProfilePic avatar={missed.avatar} size={56} label={missed.name} />
            <h3 id="missed-title">Oops!</h3>
            <p id="missed-text">
              Seems {missed.name} couldn't pick up the phone. Would you like to send them a chat request instead?
            </p>
            <div className="ios-alert-buttons">
              <button type="button" onClick={() => setMissed(null)}>No</button>
              <button type="button" className="bold" onClick={() => navigate(`/chat?with=${missed.id}`)}>Yes</button>
            </div>
          </div>
        </div>,
        host
      )}
    </div>
  );
};

export default Call;
