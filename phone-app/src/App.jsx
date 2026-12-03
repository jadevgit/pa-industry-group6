import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation, useNavigate } from "react-router-dom";
import "./App.css";
// import pages so the page will appear
import Home from "./Views/Home";
import Workshop from "./Views/Workshop";
import BlankPage from "./Views/BlankPage";
import NotFound from "./Views/NotFound";
import { getTheme, applyTheme } from "./services/theme";
import Call from "./Views/Call";
import Chat from "./Views/Chat";
import Settings from "./Views/Settings";
import Forums from "./Views/Forums";
import ForumDetail from "./Views/ForumDetail";
import Pals from "./Views/Pals";
import PalChat from "./Views/PalChat";
import LetterTracker from "./Views/LetterTracker";
import Advice from "./Views/Advice";
import AdviceArticle, { RecipePage } from "./Views/AdviceArticle";
import CookSwipe from "./Views/CookSwipe";
import WebChat from "./Views/WebChat";
import Profile from "./Views/Profile";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AdminReports, AdminReportDetail } from "./Views/AdminReports";
import WarningNotice from "./Components/WarningNotice";
import PhoneHome from "./Components/PhoneHome";
import AuthGate from "./Components/AuthGate";
import GroupChat from "./Views/GroupChat";
import ProfanityNotice from "./Components/ProfanityNotice";
import ErrorBoundary from "./Components/ErrorBoundary";
import { useIosGestures } from "./services/gestures";

/* Simple iOS-style tab icons (SVG) */
const HomeIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <path
      d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"
      fill="currentColor"
    />
  </svg>
);
// Settings cog: white with a black centre
const CogIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <path className="cog-teeth" d="M10.65 3.51 L11.00 0.84 L13.00 0.84 L13.35 3.51 L15.08 3.97 L16.72 1.84 L18.44 2.84 L17.41 5.32 L18.68 6.59 L21.16 5.56 L22.16 7.28 L20.03 8.92 L20.49 10.65 L23.16 11.00 L23.16 13.00 L20.49 13.35 L20.03 15.08 L22.16 16.72 L21.16 18.44 L18.68 17.41 L17.41 18.68 L18.44 21.16 L16.72 22.16 L15.08 20.03 L13.35 20.49 L13.00 23.16 L11.00 23.16 L10.65 20.49 L8.92 20.03 L7.28 22.16 L5.56 21.16 L6.59 18.68 L5.32 17.41 L2.84 18.44 L1.84 16.72 L3.97 15.08 L3.51 13.35 L0.84 13.00 L0.84 11.00 L3.51 10.65 L3.97 8.92 L1.84 7.28 L2.84 5.56 L5.32 6.59 L6.59 5.32 L5.56 2.84 L7.28 1.84 L8.92 3.97 Z" />
    <circle className="cog-hole" cx="12" cy="12" r="4" />
  </svg>
);


// Two speech bubbles (Forums)
const ForumsIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <path fill="currentColor" d="M3 4h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8l-4 3.5V15H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    <path fill="currentColor" opacity="0.55" d="M19 8h2a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-1v3l-3.5-3H11a2 2 0 0 1-2-2v-.5h6a4 4 0 0 0 4-4z" />
  </svg>
);
// Two people (Pals)
const PalsIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <circle cx="9" cy="8" r="3.6" fill="currentColor" />
    <path fill="currentColor" d="M2 20c.5-3.9 3.3-6.3 7-6.3s6.5 2.4 7 6.3z" />
    <circle cx="17" cy="9" r="2.8" fill="currentColor" opacity="0.55" />
    <path fill="currentColor" opacity="0.55" d="M17 13.6c2.9 0 4.8 2 5.2 5.4h-4.6c-.3-2-1.1-3.7-2.4-5 .6-.3 1.2-.4 1.8-.4z" />
  </svg>
);

// Lightbulb (Advice)
const AdviceIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <path fill="currentColor" d="M12 2a7 7 0 0 0-4.2 12.6c.7.5 1.2 1.3 1.2 2.2V18h6v-1.2c0-.9.5-1.7 1.2-2.2A7 7 0 0 0 12 2z" />
    <rect x="9" y="19.2" width="6" height="1.6" rx=".8" fill="currentColor" />
    <rect x="10" y="21.6" width="4" height="1.4" rx=".7" fill="currentColor" />
  </svg>
);

const FlagIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <path fill="currentColor" d="M5 2.5a1 1 0 0 1 1 1V4h11.2a1 1 0 0 1 .8 1.6L16 8.5l2 2.9a1 1 0 0 1-.8 1.6H6v8.5a1 1 0 1 1-2 0V3.5a1 1 0 0 1 1-1z" />
  </svg>
);

/* Tabs shown in the bottom tab bar.
   Add another page here, and a matching <Route> below. */
const tabs = [
  { to: "/", label: "Home", Icon: HomeIcon },
  { to: "/forums", label: "Forums", Icon: ForumsIcon },
  { to: "/pals", label: "Pals", Icon: PalsIcon },
  { to: "/advice", label: "Advice", Icon: AdviceIcon },
  { to: "/settings", label: "Settings", Icon: CogIcon },
];


/* iPhone status bar: live clock on the left, signal / Wi-Fi / battery on the right.
   Only shown inside the phone frame on computers (see App.css). */
const BATTERY = 67; // battery percentage shown in the status bar

const formatTime = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

const StatusBar = () => {
  const [time, setTime] = useState(formatTime(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setTime(formatTime(new Date())), 10000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="ios-statusbar" aria-hidden="true">
      <span className="ios-statusbar-time">{time}</span>
      <span className="ios-statusbar-icons">
        {/* Signal bars */}
        <svg viewBox="0 0 18 12" width="18" height="12">
          <rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor" />
          <rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor" />
          <rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor" />
        </svg>
        {/* Wi-Fi */}
        <svg viewBox="0 0 16 12" width="16" height="12">
          <path d="M8 2.2c2.4 0 4.6.9 6.3 2.5l1.2-1.3A10.6 10.6 0 0 0 8 .4 10.6 10.6 0 0 0 .5 3.4l1.2 1.3A9 9 0 0 1 8 2.2z" fill="currentColor" />
          <path d="M8 5.6c1.5 0 2.8.5 3.9 1.5l1.2-1.3A7.3 7.3 0 0 0 8 3.8 7.3 7.3 0 0 0 2.9 5.8l1.2 1.3A5.7 5.7 0 0 1 8 5.6z" fill="currentColor" />
          <path d="M8 9c.6 0 1.1.2 1.5.6L8 11.4 6.5 9.6c.4-.4.9-.6 1.5-.6z" fill="currentColor" />
          <path d="M8 7.2c1 0 2 .4 2.7 1.1l-1.2 1.3A2.2 2.2 0 0 0 8 9a2.2 2.2 0 0 0-1.5.6L5.3 8.3A3.9 3.9 0 0 1 8 7.2z" fill="currentColor" />
        </svg>
        {/* Battery with percentage inside, like iOS */}
        <span className="ios-battery">
          <span className="ios-battery-body">
            <span className="ios-battery-fill" style={{ width: `${BATTERY}%` }} />
            <span className="ios-battery-text">{BATTERY}</span>
          </span>
          <span className="ios-battery-cap" />
        </span>
      </span>
    </div>
  );
};


/* Sun (shown in dark mode) and moon (shown in light mode) */
const SunIcon = () => (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="4" fill="currentColor" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <rect
        key={a}
        x="11"
        y="1.5"
        width="2"
        height="4"
        rx="1"
        fill="currentColor"
        transform={`rotate(${a} 12 12)`}
      />
    ))}
  </svg>
);
const MoonIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <path
      fill="currentColor"
      d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"
    />
  </svg>
);

const ThemeToggle = () => {
  const [theme, setTheme] = useState(getTheme());
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
  };
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Light mode" : "Dark mode"}
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
};

// The safety team sees "Reports" instead of "Pals"
const ADMIN_TABS = tabs.map((t) => (t.to === "/pals" ? { to: "/admin/reports", label: "Reports", Icon: FlagIcon } : t));

const Shell = () => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const shownTabs = user?.isAdmin ? ADMIN_TABS : tabs;

  // The pretend iPhone home screen shows first; tapping Soul Space opens the app
  const [launched, setLaunched] = useState(() => {
    try {
      return sessionStorage.getItem("ada-launched") === "1";
    } catch {
      return false;
    }
  });
  const openApp = () => {
    try { sessionStorage.setItem("ada-launched", "1"); } catch {}
    setLaunched(true);
  };
  const goHome = () => {
    try { sessionStorage.removeItem("ada-launched"); } catch {}
    setLaunched(false);
  };

  // Touch gestures: swipe up from the bottom = phone home screen,
  // swipe from the left edge = go back (like an iPhone)
  const navigate = useNavigate();
  const onTabRoot = shownTabs.some((t) => t.to === pathname);
  useIosGestures({
    enabled: launched,
    onHome: goHome,
    onBack: () => { if (!onTabRoot) navigate(-1); },
  });
  // Page names for the top bar (pages without a tab go here too)
  const extraTitles = { "/call": "Call", "/chat": "Chat", "/profile": "Profile", "/workshop": "Example", "/group-chat": "Group chat" };
  const current = shownTabs.find((t) => (t.to === "/" ? pathname === "/" : pathname.startsWith(t.to)));
  const title = current ? current.label : extraTitles[pathname] || "Not Found";

  return (
    <div className="ios-app">
      <StatusBar />
      {/* Top bar (frosted glass) */}
      <header className="ios-navbar">
        <span className="brand-mark" role="img" aria-label="Soul Space"><span className="brand-dot" aria-hidden="true" />soul<b>space</b></span>
        <span className="ios-navbar-title">
          {title}
        </span>
        <span className="ios-navbar-right">
          <ThemeToggle />
        </span>
      </header>

      {/* Page content */}
      <main className={`ios-content${pathname === "/call" ? " full-bleed" : ""}`}>
        <ErrorBoundary resetKey={pathname}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/group-chat" element={<GroupChat />} />
          <Route path="/workshop" element={<Workshop />} />
          <Route path="/blankPage" element={<BlankPage />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/forums" element={<Forums />} />
          <Route path="/forums/:id" element={<ForumDetail />} />
          <Route path="/pals" element={<Pals />} />
          <Route path="/pals/web/:userId" element={<WebChat />} />
          <Route path="/pals/:palId" element={<PalChat />} />
          <Route path="/pals/:palId/letters" element={<LetterTracker />} />
          <Route path="/advice" element={<Advice />} />
          <Route path="/advice/cook" element={<CookSwipe />} />
          <Route path="/advice/recipe/:recipeId" element={<RecipePage />} />
          <Route path="/advice/:articleId" element={<AdviceArticle />} />
          <Route path="/call" element={<Call />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/reports/:id" element={<AdminReportDetail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </ErrorBoundary>
      </main>

      {launched ? (
        <>
          <AuthGate />
          <WarningNotice />
          <ProfanityNotice />
        </>
      ) : (
        <PhoneHome onOpen={openApp} />
      )}
      {launched && (
        <button type="button" className="home-bar-btn" onClick={goHome} aria-label="Go to the phone's home screen" />
      )}

      {/* Bottom tab bar */}
      <nav className="ios-tabbar">
        {shownTabs.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              "ios-tab" + (isActive ? " ios-tab-active" : "")
            }
          >
            <Icon />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

/* Router allows us to route between different pages */
const App = () => (
  <AuthProvider>
    <Router basename={process.env.PUBLIC_URL || undefined}>
      <Shell />
    </Router>
  </AuthProvider>
);

export default App;
