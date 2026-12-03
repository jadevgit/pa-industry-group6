import { BrowserRouter as Router, Routes, Route, Link, Navigate, NavLink } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Auth from "./Views/Auth";
import Onboarding from "./Views/Onboarding";
import Nearby from "./Views/Nearby";
import Forums from "./Views/Forums";
import ForumDetail from "./Views/ForumDetail";
import Pals from "./Views/Pals";
import Messages from "./Views/Messages";
import Profile from "./Views/Profile";
import UserProfile from "./Views/UserProfile";
import NotFound from "./Views/NotFound";
import Avatar from "./Components/Avatar";
import BrandMark from "./Components/BrandMark";
import "./App.css";

function Header({ user }) {
  return (
    <header className="app-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="Soul Space home">
          <BrandMark />
          <span className="brand-name">Soul Space</span>
        </Link>

        {user ? (
          <>
            <nav className="main-nav" aria-label="Main">
              <NavLink to="/nearby">Soul Space</NavLink>
              <NavLink to="/forums">Forums</NavLink>
              <NavLink to="/pals">Pals</NavLink>
              <NavLink to="/messages">Messages</NavLink>
              <NavLink to="/profile">Profile</NavLink>
            </nav>
            <NavLink
              to="/profile"
              className="user-chip"
              aria-label={`Your profile, ${user.displayName}`}
            >
              <Avatar config={user.avatar} size={22} label={`${user.displayName} avatar`} />
              <span className="user-chip-name">{user.displayName}</span>
            </NavLink>
          </>
        ) : (
          <nav className="main-nav" aria-label="Account">
            <NavLink to="/auth">Log in</NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}

// An authenticated user hasn't finished onboarding until they've set an area.
export function isOnboarded(user) {
  return Boolean(user?.area?.label);
}

function homeFor(user) {
  if (!user) return "/auth";
  return isOnboarded(user) ? "/nearby" : "/onboarding";
}

// Guard authenticated app routes behind onboarding completion.
function RequireAuth({ user, children }) {
  if (!user) return <Navigate to="/auth" replace />;
  if (!isOnboarded(user)) return <Navigate to="/onboarding" replace />;
  return children;
}

function Shell() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-loading">
        <BrandMark size={28} />
        <p className="loader" aria-live="polite">Loading…</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <Header user={user} />

      <main id="main" className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to={homeFor(user)} replace />} />
          <Route path="/auth" element={user ? <Navigate to={homeFor(user)} replace /> : <Auth />} />
          <Route
            path="/onboarding"
            element={
              !user ? (
                <Navigate to="/auth" replace />
              ) : isOnboarded(user) ? (
                <Navigate to="/nearby" replace />
              ) : (
                <Onboarding />
              )
            }
          />
          <Route path="/nearby" element={<RequireAuth user={user}><Nearby /></RequireAuth>} />
          <Route path="/forums" element={<RequireAuth user={user}><Forums /></RequireAuth>} />
          <Route path="/forums/:id" element={<RequireAuth user={user}><ForumDetail /></RequireAuth>} />
          <Route path="/pals" element={<RequireAuth user={user}><Pals /></RequireAuth>} />
          <Route path="/messages" element={<RequireAuth user={user}><Messages /></RequireAuth>} />
          <Route path="/messages/:peerId" element={<RequireAuth user={user}><Messages /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth user={user}><Profile /></RequireAuth>} />
          <Route path="/users/:id" element={<RequireAuth user={user}><UserProfile /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="app-footer">
        <p>Soul Space</p>
      </footer>
    </div>
  );
}

const App = () => (
  <Router>
    <AuthProvider>
      <Shell />
    </AuthProvider>
  </Router>
);

export default App;
