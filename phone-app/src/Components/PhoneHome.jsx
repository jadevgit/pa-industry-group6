import { useEffect, useRef, useState } from "react";
import { asset } from "../services/asset";

// PLACEHOLDER icon - swap public/ada-app-icon.svg for your real one
export const ADA_ICON = asset("/ada-app-icon.svg");

// HOW TO USE YOUR OWN ICONS
//   1. Put a square picture in react-starter/public/icons/ (e.g. music.png)
//   2. Add  img: "/icons/music.png"  to that app below, e.g.
//      { name: "Music", img: "/icons/music.png", glyph: icon("music"), bg: "..." },
//   3. Change  name  to whatever label you want under the icon.
// Apps without an img keep the drawn icon.
// Picture off-centre? Add  imgPos: "left"  (or "right", "top", "bottom")
// to choose which part shows, and  imgZoom: 1.15  to zoom in more.
// Fine nudge:  imgShift: [x, y]  moves the picture by a % (e.g. [0, -5] = up a bit).

// Pretend apps, just for show (our own generic icons, not real brands).
// iOS style: white line glyph on a soft vertical gradient.
const W = { fill: "none", stroke: "#fff", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" };
const G = {
  music: <><path {...W} d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" fill="#fff" /><circle cx="16.5" cy="16" r="2.5" fill="#fff" /></>,
  mail: <><rect {...W} x="3" y="6" width="18" height="12" rx="2.5" /><path {...W} d="M3.8 7l8.2 6 8.2-6" /></>,
  films: <><rect {...W} x="3" y="9" width="18" height="11" rx="2" /><path {...W} d="M3 9l16-4.5.8 2.8M8 7.6l1.6 2.6M13 6.2l1.6 2.6" /><path fill="#fff" d="M10 12.5v5l4.5-2.5z" /></>,
  bank: <><path {...W} d="M3 9.5L12 4l9 5.5M4.5 20h15M6 11v7M10 11v7M14 11v7M18 11v7" /></>,
  transit: <><rect {...W} x="6" y="3.5" width="12" height="14" rx="3" /><path {...W} d="M6 11h12M8.5 20.5l1.5-3M15.5 20.5l-1.5-3" /><circle cx="9" cy="14.3" r="1" fill="#fff" /><circle cx="15" cy="14.3" r="1" fill="#fff" /></>,
  food: <><path {...W} d="M7 3v8a2 2 0 0 0 2 2h0v8M11 3v8M9 3v6M16 21V3c2.5 1.5 3 5 3 9h-3" /></>,
  chats: <><path fill="#fff" d="M12 4c5 0 9 3.2 9 7.2s-4 7.2-9 7.2c-1 0-2-.1-2.9-.4L5 20l1.2-3.4C4.2 15.3 3 13.4 3 11.2 3 7.2 7 4 12 4z" /></>,
  camera: <><path {...W} d="M4 8h3.5L9 5.5h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle {...W} cx="12" cy="13" r="3.6" /></>,
  photos: <><rect {...W} x="3" y="5" width="18" height="14" rx="2.5" /><path {...W} d="M3.5 16l5-5 4 4 2.5-2.5 5.5 5" /><circle cx="16" cy="9" r="1.6" fill="#fff" /></>,
  weather: <><circle cx="9" cy="9" r="3.4" fill="#ffd60a" /><path fill="#fff" d="M8 19a4 4 0 0 1 .6-8 5 5 0 0 1 9.6 1.5A3.3 3.3 0 0 1 17.7 19z" /></>,
  notes: <><rect x="0" y="0" width="24" height="7" fill="#ffcc00" /><path d="M4 11h16M4 15h16M4 19h16" stroke="#d6d3c4" strokeWidth="1" /></>,
  clock: <><circle cx="12" cy="12" r="9.5" fill="#fff" /><path d="M12 6v6l4 2" stroke="#000" strokeWidth="1.8" strokeLinecap="round" fill="none" /><path d="M12 12l-3 4" stroke="#ff9500" strokeWidth="1" /><circle cx="12" cy="12" r="1" fill="#ff9500" /></>,
  settings: <><circle cx="12" cy="12" r="7.5" fill="none" stroke="#e5e5ea" strokeWidth="3" strokeDasharray="2.4 1.6" /><circle cx="12" cy="12" r="4.2" fill="none" stroke="#e5e5ea" strokeWidth="1.6" /><circle cx="12" cy="12" r="1.6" fill="#e5e5ea" /></>,
  phone: <><path fill="#fff" d="M6.6 3.5l2.6-.6 1.8 4.3-2 1.6a11 11 0 0 0 6.2 6.2l1.6-2 4.3 1.8-.6 2.6a2 2 0 0 1-2 1.5A16.5 16.5 0 0 1 5.1 5.5a2 2 0 0 1 1.5-2z" /></>,
  browser: <><circle {...W} cx="12" cy="12" r="8.5" /><path fill="#ff453a" d="M15.5 8.5L13 13l-2-2z" /><path fill="#fff" d="M8.5 15.5L11 11l2 2z" /></>,
  messages: <><path fill="#fff" d="M12 4.5c4.7 0 8.5 3 8.5 6.8S16.7 18 12 18c-.9 0-1.8-.1-2.6-.3-1.3 1-3 1.6-4.6 1.7.8-.8 1.3-1.8 1.4-2.8-1.6-1.2-2.7-3-2.7-5.3 0-3.7 3.8-6.8 8.5-6.8z" /></>,
};
const FULL = new Set(["notes"]);
const icon = (key) => (
  <svg viewBox="0 0 24 24" width={FULL.has(key) ? "100%" : 34} height={FULL.has(key) ? "100%" : 34}
    preserveAspectRatio={FULL.has(key) ? "none" : undefined} aria-hidden="true">{G[key]}</svg>
);
const APPS = [
  { name: "Spotify", img: "/icons/Spotify.png", imgPos: "left", glyph: icon("music"), bg: "linear-gradient(180deg,#fc5c7d,#d1214a)" },
  { name: "Mail", img: "/icons/Gmail.png", imgPos: "31% center", imgShift: [0, -5], glyph: icon("mail"), bg: "linear-gradient(180deg,#3fb1ff,#0a6cf0)", badge: 24 },
  { name: "Camera", img: "/icons/Camera.png", glyph: icon("camera"), bg: "linear-gradient(180deg,#a2a6ad,#5c6168)" },
  { name: "Photos", img: "/icons/Photos.png", imgPos: "left", glyph: icon("photos"), bg: "linear-gradient(180deg,#b38bff,#7340e6)" },
  { name: "Weather", img: "/icons/Weather.png", glyph: icon("weather"), bg: "linear-gradient(180deg,#5ac8fa,#1d6fe0)" },
  { name: "Notes", img: "/icons/Notes.png", glyph: icon("notes"), bg: "linear-gradient(180deg,#fffef5,#f4f1e4)", dark: true },
  { name: "Clock", img: "/icons/Clock.png", glyph: icon("clock"), bg: "#000" },
];
const DOCK = [
  { name: "Phone", img: "/icons/Phone.png", imgPos: "left", glyph: icon("phone"), bg: "linear-gradient(180deg,#65e07c,#20b445)" },
  { name: "Safari", img: "/icons/Safari.png", imgPos: "left", glyph: icon("browser"), bg: "linear-gradient(180deg,#5fb4ff,#1667e0)" },
  { name: "Messages", img: "/icons/Messages.png", glyph: icon("messages"), bg: "linear-gradient(180deg,#65e07c,#20b445)" },
  { name: "Spotify", img: "/icons/Spotify.png", imgPos: "left", glyph: icon("music"), bg: "linear-gradient(180deg,#fc5c7d,#d1214a)" },
];

const AppIcon = ({ app, onTap }) => (
  <button type="button" className="hs-app" onClick={onTap} aria-label={`${app.name} (demo, doesn't open)`}>
    <span className="hs-icon" style={{ background: app.img ? "transparent" : app.bg }}>
      {app.img ? (
        <span className="hs-img-clip">
          <img className="hs-img" src={asset(app.img)} alt=""
            style={{
              objectPosition: app.imgPos || "center",
              transform: `scale(${app.imgZoom || 1.08}) translate(${(app.imgShift || [0, 0])[0]}%, ${(app.imgShift || [0, 0])[1]}%)`,
            }} />
        </span>
      ) : (
        <span className="hs-glyph" aria-hidden="true">{app.glyph}</span>
      )}
      {app.badge ? <span className="hs-badge" aria-label={`${app.badge} notifications`}>{app.badge}</span> : null}
    </span>
    <span className="hs-name">{app.name}</span>
  </button>
);

// A pretend iPhone home screen. Only Soul Space opens.
const PhoneHome = ({ onOpen }) => {
  const [toast, setToast] = useState("");
  const [shaking, setShaking] = useState("");
  const [launching, setLaunching] = useState(false);
  const timer = useRef(null);
  const adaRef = useRef(null);

  useEffect(() => {
    adaRef.current?.focus({ preventScroll: true });
    return () => clearTimeout(timer.current);
  }, []);

  const notReal = (name) => {
    setShaking(name);
    setToast(`${name} is just for show – try Soul Space`);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setToast("");
      setShaking("");
    }, 1800);
  };

  const open = () => {
    if (launching) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setLaunching(true);
    setTimeout(onOpen, reduce ? 0 : 420);
  };

  const Placeholder = () => (
    <button type="button" ref={adaRef} className="hs-app hs-ada" onClick={open} aria-label="Open Soul Space app, 1 new message">
      <span className="hs-icon hs-ada-icon">
        <img src={ADA_ICON} alt="" />
        <span className="hs-badge" aria-hidden="true">1</span>
      </span>
      <span className="hs-name">Soul Space</span>
    </button>
  );

  return (
    <div className={`home-screen ${launching ? "launching" : ""}`} role="application" aria-label="Phone home screen">
      <div className="hs-wallpaper" aria-hidden="true" />

      <div className="hs-grid">
        {APPS.slice(0, 8).map((a) => (
          <span key={a.name} className={shaking === a.name ? "hs-shake" : ""}>
            <AppIcon app={a} onTap={() => notReal(a.name)} />
          </span>
        ))}
        <span><Placeholder /></span>
        {APPS.slice(8).map((a) => (
          <span key={a.name} className={shaking === a.name ? "hs-shake" : ""}>
            <AppIcon app={a} onTap={() => notReal(a.name)} />
          </span>
        ))}
      </div>

      <div className="hs-search" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="13" height="13"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="#fff" strokeWidth="2.6" /><path d="M15 15l5 5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /></svg>
        Search
      </div>

      <div className="hs-dock">
        {DOCK.map((a) => (
          <span key={a.name} className={shaking === a.name ? "hs-shake" : ""}>
            <AppIcon app={a} onTap={() => notReal(a.name)} />
          </span>
        ))}
      </div>

      <div className={`hs-toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
};

export default PhoneHome;
