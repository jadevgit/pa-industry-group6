import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { errorMessage, ageFromDob, updateMe } from "../services/api";
import { PERSONAS, PERSONA_PASSWORD, dobForAge, randomGuestName } from "../data/personas";
import ProfilePic from "./ProfilePic";
import AdminLogin from "./AdminLogin";

// Normal log in / sign up (shown on the laptop demo)
const AccountForm = ({ title, subtitle, onBack }) => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    displayName: "",
    username: "",
    dateOfBirth: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isSignup = mode === "signup";

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const switchMode = (m) => {
    setMode(m);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (isSignup && form.password !== form.confirm) {
      setError("Passwords don't match.");
      return;
    }
    if (isSignup) {
      const age = ageFromDob(form.dateOfBirth);
      if (age === null || age > 120 || age < 0) {
        setError("Please enter your date of birth.");
        return;
      }
      if (age < 13) {
        setError("Sorry, you need to be 13 or older to use the app.");
        return;
      }
    }
    setLoading(true);
    try {
      if (isSignup) {
        await register({
          displayName: form.displayName.trim(),
          username: form.username.trim(),
          dateOfBirth: form.dateOfBirth,
          email: form.email.trim() || null,
          password: form.password,
        });
      } else {
        await login({ username: form.username.trim(), password: form.password });
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      {onBack && <button type="button" className="text-back" onClick={onBack}>‹ Back</button>}
      <h1>{title || (isSignup ? "Create account" : "Welcome back")}</h1>
      <p className="ios-footnote auth-sub">
        {subtitle ||
          (isSignup
            ? "One account for the app and the website."
            : "Log in with your Nearby account.")}
      </p>

      <div className="segmented" role="tablist">
        <button type="button" role="tab" aria-selected={!isSignup}
          className={!isSignup ? "segment active" : "segment"} onClick={() => switchMode("login")}>
          Log in
        </button>
        <button type="button" role="tab" aria-selected={isSignup}
          className={isSignup ? "segment active" : "segment"} onClick={() => switchMode("signup")}>
          Sign up
        </button>
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}

      <form onSubmit={handleSubmit}>
        <fieldset>
          {isSignup && (
            <>
              <label htmlFor="displayName">Your name</label>
              <input id="displayName" name="displayName" autoComplete="name"
                value={form.displayName} onChange={handleChange} required maxLength={80} />
            </>
          )}

          <label htmlFor="username">Username</label>
          <input id="username" name="username" autoComplete="username" autoCapitalize="none"
            value={form.username} onChange={handleChange} required minLength={isSignup ? 3 : undefined} maxLength={40} />

          {isSignup && (
            <>
              <label htmlFor="dateOfBirth">Date of birth</label>
              <input id="dateOfBirth" name="dateOfBirth" type="date" autoComplete="bday"
                value={form.dateOfBirth} onChange={handleChange} required
                max={new Date().toISOString().slice(0, 10)} />
              {ageFromDob(form.dateOfBirth) !== null && ageFromDob(form.dateOfBirth) < 18 &&
                ageFromDob(form.dateOfBirth) >= 13 && (
                <p className="field-note">
                  🛡️ Teen safe mode: you'll only be matched with pals aged 13–17 and verified professionals.
                </p>
              )}
              <label htmlFor="email">Email (optional)</label>
              <input id="email" name="email" type="email" autoComplete="email"
                value={form.email} onChange={handleChange} />
            </>
          )}

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            minLength={isSignup ? 8 : undefined}
            value={form.password} onChange={handleChange} required />

          {isSignup && (
            <>
              <label htmlFor="confirm">Confirm password</label>
              <input id="confirm" name="confirm" type="password" autoComplete="new-password"
                value={form.confirm} onChange={handleChange} required />
            </>
          )}

          <button type="submit" disabled={loading}>
            {loading ? "Please wait…" : isSignup ? "Sign up" : "Log in"}
          </button>
        </fieldset>
      </form>
    </div>
  );
};

// First screen: start as a guest, log in as a persona, or use a real account
const AuthForm = ({ title, subtitle }) => {
  const { login, register } = useAuth();
  const [view, setView] = useState("welcome"); // welcome | guest | account
  const [busy, setBusy] = useState("");
  // e.g. "This account has been suspended" after a ban
  const [error, setError] = useState(() => {
    try {
      const n = sessionStorage.getItem("ada-notice");
      sessionStorage.removeItem("ada-notice");
      return n || "";
    } catch {
      return "";
    }
  });
  const [adminOpen, setAdminOpen] = useState(false);

  const run = async (key, job) => {
    setBusy(key);
    setError("");
    try {
      await job();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  // One tap: log in as a persona (creates the account the first time if needed)
  const loginAs = (pz) => run(pz.key, async () => {
    try {
      await login({ username: pz.username, password: PERSONA_PASSWORD });
    } catch (err) {
      if (err?.response?.status !== 401 && err?.response?.status !== 404) throw err;
      await register({
        displayName: pz.displayName, username: pz.username, dateOfBirth: dobForAge(pz.age),
        email: null, password: PERSONA_PASSWORD,
      });
      await updateMe({ bio: pz.bio }).catch(() => {});
    }
  });

  // One tap: a temporary guest account, no sign-up
  const startGuest = (teen) => run(teen ? "guest-teen" : "guest-adult", async () => {
    const name = randomGuestName();
    const tag = Math.random().toString(36).slice(2, 7);
    await register({
      displayName: `Guest ${name}`, username: `guest_${name.toLowerCase()}_${tag}`,
      dateOfBirth: dobForAge(teen ? 15 : 30), email: null,
      password: `${tag}-${Math.random().toString(36).slice(2)}-${Date.now()}`, isGuest: true,
    });
  });

  if (view === "account") return <AccountForm title={title} subtitle={subtitle} onBack={() => setView("welcome")} />;

  if (view === "guest") {
    return (
      <div className="auth easy">
        <button type="button" className="text-back" onClick={() => setView("welcome")}>‹ Back</button>
        <h1>How old are you?</h1>
        <p className="easy-sub">So we can match you with the right people.</p>
        {error && <div className="alert error" role="alert">{error}</div>}
        <button type="button" className="big-choice" disabled={!!busy} onClick={() => startGuest(false)}>
          <span className="big-choice-emoji" aria-hidden="true">🧑</span>
          <span>{busy === "guest-adult" ? "Setting up…" : "I'm 18 or over"}</span>
        </button>
        <button type="button" className="big-choice" disabled={!!busy} onClick={() => startGuest(true)}>
          <span className="big-choice-emoji" aria-hidden="true">🧒</span>
          <span>{busy === "guest-teen" ? "Setting up…" : "I'm 13 to 17"}</span>
        </button>
        <p className="ios-footnote easy-note">
          Under 13? Sorry, Soul Space is for ages 13 and up.<br />
          Guest accounts are just for trying Soul Space. If you log out, the guest account is gone.
        </p>
      </div>
    );
  }

  return (
    <div className="auth easy">
      <h1>Welcome to Soul Space</h1>
      <p className="easy-sub">Friendly people to talk to, whenever you need them.</p>
      {error && <div className="alert error" role="alert">{error}</div>}

      <button type="button" className="big-start" disabled={!!busy} onClick={() => setView("guest")}>
        <span className="big-start-title">Start chatting now</span>
        <span className="big-start-sub">No sign-up needed</span>
      </button>

      <h3 className="ios-section-header easy-header">Or log in as…</h3>
      <ul className="ios-list persona-list">
        {PERSONAS.map((pz) => (
          <li key={pz.key}>
            <button type="button" className="persona-row" disabled={!!busy} onClick={() => loginAs(pz)}>
              <ProfilePic photo={pz.photo} avatar={pz.avatar} size={56} label={pz.displayName} />
              <span className="persona-text">
                <span className="persona-name">{pz.displayName}, {pz.age}</span>
                <span className="persona-tag">{pz.tag} · {pz.area}</span>
              </span>
              <span className="persona-go" aria-hidden="true">{busy === pz.key ? "…" : "›"}</span>
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="persona-row" disabled={!!busy} onClick={() => setAdminOpen(true)}>
            <span className="admin-avatar" aria-hidden="true">🛡️</span>
            <span className="persona-text">
              <span className="persona-name">Admin</span>
              <span className="persona-tag">Soul Space safety team · authorised only</span>
            </span>
            <span className="persona-go" aria-hidden="true">›</span>
          </button>
        </li>
      </ul>
      {adminOpen && <AdminLogin onClose={() => setAdminOpen(false)} />}

      <button type="button" className="link-btn" onClick={() => setView("account")}>
        I have an account / Create an account
      </button>
    </div>
  );
};

export default AuthForm;
