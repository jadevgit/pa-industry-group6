import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { errorMessage, ageFromDob, verifyAge, startAnonymous, startAdaGuest, setToken } from "../services/api";
import { PERSONAS, PERSONA_PASSWORD, dobForAge } from "../data/personas";
import { TEXT_SIZES, getTextSize, applyTextSize } from "../services/textSize";
import ProfilePic from "./ProfilePic";
import AdminLogin from "./AdminLogin";
import { ADA_ICON } from "./PhoneHome";

const METHODS = [
  { id: "photo", emoji: "🪪", title: "Photo ID", sub: "Passport, driving licence or citizen card" },
  { id: "digital", emoji: "📱", title: "Digital ID app", sub: "Use an ID app you already have" },
  { id: "school", emoji: "🎓", title: "School or college ID", sub: "For ages 13 to 17" },
];

// Big "Aa" button: makes all text bigger (cycles through the sizes)
const TextSizeButton = () => {
  const [size, setSize] = useState(getTextSize());
  const next = () => {
    const i = TEXT_SIZES.findIndex((s) => s.id === size);
    const n = TEXT_SIZES[(i + 1) % TEXT_SIZES.length];
    applyTextSize(n.id);
    setSize(n.id);
  };
  const label = TEXT_SIZES.find((s) => s.id === size)?.label || "Default";
  return (
    <button type="button" className="gate-aa" onClick={next} aria-label={`Text size: ${label}. Tap to change.`}>
      <span aria-hidden="true">A<small>A</small></span> {label}
    </button>
  );
};

// Covers the app with a blur until you log in, sign up or go anonymous
const AuthGate = () => {
  const { user, loading, login, register, setUser } = useAuth();
  const [view, setView] = useState("choose"); // choose | login | signup | verify | anon
  const [forceOpen, setForceOpen] = useState(false);
  const [busy, setBusy] = useState("");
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
  const [form, setForm] = useState({ displayName: "", username: "", email: "", dateOfBirth: "", password: "", confirm: "" });
  const [anonName, setAnonName] = useState("");
  const [adaName, setAdaName] = useState("");
  const [method, setMethod] = useState("");
  const [progress, setProgress] = useState(0);
  const [verified, setVerified] = useState(false);
  const headingRef = useRef(null);

  // "Create an account" buttons elsewhere in the app (e.g. for anonymous users)
  useEffect(() => {
    const open = () => {
      setForceOpen(true);
      setView("signup");
      setError("");
    };
    window.addEventListener("ada-open-signup", open);
    return () => window.removeEventListener("ada-open-signup", open);
  }, []);

  // Move focus to the new heading so screen readers announce each step
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [view]);

  const show = !loading && (!user || forceOpen || view === "verify");
  if (!show) return null;

  const go = (v) => {
    setError("");
    setView(v);
  };
  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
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
  const close = () => {
    setForceOpen(false);
    setView("choose");
  };

  // ---------- actions ----------
  const doLogin = (e) => {
    e.preventDefault();
    run("login", async () => {
      await login({ username: form.username.trim(), password: form.password });
      close();
    });
  };
  const loginAs = (pz) => run(pz.key, async () => {
    try {
      await login({ username: pz.username, password: PERSONA_PASSWORD });
    } catch (err) {
      if (err?.response?.status !== 401) throw err;
      await register({ displayName: pz.displayName, username: pz.username, dateOfBirth: dobForAge(pz.age), email: null, password: PERSONA_PASSWORD });
    }
    close();
  });
  const age = ageFromDob(form.dateOfBirth);
  const doSignup = (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError("The two passwords don't match.");
    if (age === null || age > 120) return setError("Please enter your date of birth.");
    if (age < 13) return setError("Sorry, you need to be 13 or older to use Soul Space.");
    return run("signup", async () => {
      await register({
        displayName: form.displayName.trim(), username: form.username.trim(), email: form.email.trim() || null,
        dateOfBirth: form.dateOfBirth, password: form.password,
      });
      setForceOpen(false);
      setView("verify");
    });
  };
  const doAnon = (e) => {
    e.preventDefault();
    run("anon", async () => {
      const res = await startAnonymous(anonName.trim());
      setToken(res.data.token);
      setUser(res.data.user);
      close();
    });
  };
  const doAda = (ageGroup) => {
    if (!adaName.trim()) {
      setError("Please type a display name first.");
      return;
    }
    run(`ada-${ageGroup}`, async () => {
      const res = await startAdaGuest(adaName.trim(), ageGroup);
      setToken(res.data.token);
      setUser(res.data.user);
      close();
    });
  };

  // Pretend ID check (nothing is uploaded or stored)
  const startCheck = (id) => {
    setMethod(id);
    setProgress(0);
    let p = 0;
    const t = setInterval(async () => {
      p += 20;
      setProgress(p);
      if (p >= 100) {
        clearInterval(t);
        try {
          const res = await verifyAge();
          setUser((u) => ({ ...u, ...res.data, photo: u?.photo }));
        } catch {
          // If it fails, still let them in unverified
        }
        setVerified(true);
      }
    }, 450);
  };
  const finishVerify = () => {
    setView("choose");
    setMethod("");
    setVerified(false);
  };

  const Back = ({ to = "choose" }) => (
    <button type="button" className="text-back" onClick={() => (forceOpen && to === "choose" ? close() : go(to))}>‹ Back</button>
  );
  const Heading = ({ children }) => (
    <h2 className="gate-title" tabIndex={-1} ref={headingRef}>{children}</h2>
  );

  // ---------- screens ----------
  let content;
  if (view === "login") {
    content = (
      <>
        <Back />
        <Heading>Log in</Heading>
        {error && <div className="alert error" role="alert">{error}</div>}
        <form onSubmit={doLogin}>
          <fieldset>
            <label htmlFor="g-user">Username or email</label>
            <input id="g-user" name="username" autoComplete="username" autoCapitalize="none" required
              value={form.username} onChange={change} />
            <label htmlFor="g-pass">Password</label>
            <input id="g-pass" name="password" type="password" autoComplete="current-password" required
              value={form.password} onChange={change} />
            <button type="submit" disabled={!!busy}>{busy === "login" ? "Logging in…" : "Log in"}</button>
          </fieldset>
        </form>

        <h3 className="ios-section-header easy-header">Demo accounts · log in as…</h3>
        <ul className="ios-list persona-list">
          {PERSONAS.map((pz) => (
            <li key={pz.key}>
              <button type="button" className="persona-row" disabled={!!busy} onClick={() => loginAs(pz)}>
                <ProfilePic photo={pz.photo} avatar={pz.avatar} size={52} label={pz.displayName} />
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
      </>
    );
  } else if (view === "signup") {
    content = (
      <>
        <Back />
        <Heading>Create your account</Heading>
        <p className="gate-sub">It's free. We ask your date of birth to keep everyone safe.</p>
        {error && <div className="alert error" role="alert">{error}</div>}
        <form onSubmit={doSignup}>
          <fieldset>
            <label htmlFor="s-name">Your name</label>
            <input id="s-name" name="displayName" autoComplete="name" required maxLength={80}
              value={form.displayName} onChange={change} />
            <label htmlFor="s-user">Username</label>
            <input id="s-user" name="username" autoComplete="username" autoCapitalize="none" required minLength={3} maxLength={40}
              value={form.username} onChange={change} aria-describedby="s-user-hint" />
            <p id="s-user-hint" className="field-hint">3 to 40 letters or numbers. Others will see this.</p>
            <label htmlFor="s-email">Email</label>
            <input id="s-email" name="email" type="email" autoComplete="email" required
              value={form.email} onChange={change} />
            <label htmlFor="s-dob">Date of birth</label>
            <input id="s-dob" name="dateOfBirth" type="date" autoComplete="bday" required
              max={new Date().toISOString().slice(0, 10)} value={form.dateOfBirth} onChange={change} />
            {age !== null && age >= 13 && age < 18 && (
              <p className="field-note">🛡️ Teen safe mode will be on: pen pals aged 13–17 only, and DBS-checked professionals.</p>
            )}
            <label htmlFor="s-pass">Password</label>
            <input id="s-pass" name="password" type="password" autoComplete="new-password" required minLength={8}
              value={form.password} onChange={change} aria-describedby="s-pass-hint" />
            <p id="s-pass-hint" className="field-hint">At least 8 characters.</p>
            <label htmlFor="s-confirm">Type the password again</label>
            <input id="s-confirm" name="confirm" type="password" autoComplete="new-password" required
              value={form.confirm} onChange={change} />
            <button type="submit" disabled={!!busy}>{busy === "signup" ? "Creating…" : "Next: check my age"}</button>
          </fieldset>
        </form>
      </>
    );
  } else if (view === "verify") {
    const teen = user?.ageGroup === "under18";
    content = verified ? (
      <div className="verify-done">
        <div className="verify-tick" aria-hidden="true">✓</div>
        <Heading>Age checked</Heading>
        <p className="gate-sub" role="status">
          Thanks{user?.displayName ? `, ${user.displayName}` : ""}! You now have the blue tick.
          {teen ? " Teen safe mode is on to keep you safe." : ""}
        </p>
        <button type="button" className="gate-primary" onClick={finishVerify}>Start using Soul Space</button>
      </div>
    ) : method ? (
      <div className="verify-progress">
        <Heading>Checking your ID…</Heading>
        <div className="verify-card" aria-hidden="true">{METHODS.find((m) => m.id === method)?.emoji}</div>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}
          aria-label="Age check progress">
          <span style={{ width: `${progress}%` }} />
        </div>
        <p className="gate-sub" aria-live="polite">{progress < 100 ? `${progress}% done. Please wait.` : "Done!"}</p>
        <p className="demo-note">Demo: no ID is uploaded or stored.</p>
      </div>
    ) : (
      <>
        <Heading>We need to check your age</Heading>
        <p className="gate-sub">
          This keeps Soul Space safe: teenagers are only matched with other teenagers, and adults with adults.
          It takes about a minute.
        </p>
        <div className="method-list">
          {METHODS.map((m) => (
            <button key={m.id} type="button" className="big-choice method" onClick={() => startCheck(m.id)}>
              <span className="big-choice-emoji" aria-hidden="true">{m.emoji}</span>
              <span className="method-text">
                <span>{m.title}</span>
                <small>{m.sub}</small>
              </span>
            </button>
          ))}
        </div>
        <button type="button" className="link-btn" onClick={finishVerify}>Do this later</button>
        <p className="demo-note">Demo: this is a pretend check. No ID is uploaded or stored.</p>
      </>
    );
  } else if (view === "ada") {
    content = (
      <>
        <Back />
        <Heading>Log in as Ada</Heading>
        <p className="gate-sub">Try every part of Soul Space as a guest. Pick the name others will see; we'll give you a username like <strong>Ada_member1</strong>.</p>
        {error && <div className="alert error" role="alert">{error}</div>}
        <form onSubmit={(e) => { e.preventDefault(); doAda("adult"); }}>
          <fieldset>
            <label htmlFor="ada-name">Display name</label>
            <input id="ada-name" value={adaName} onChange={(e) => setAdaName(e.target.value)} required maxLength={30}
              placeholder="e.g. Naeem" autoComplete="nickname" />
          </fieldset>
        </form>
        <p className="gate-sub ada-age-q">How old are you? <small>(so pen pals are matched safely)</small></p>
        <button type="button" className="big-choice" disabled={!!busy} onClick={() => doAda("adult")}>
          <span className="big-choice-emoji" aria-hidden="true">🧑</span>
          <span>{busy === "ada-adult" ? "Joining…" : "I'm 18 or over"}</span>
        </button>
        <button type="button" className="big-choice" disabled={!!busy} onClick={() => doAda("under18")}>
          <span className="big-choice-emoji" aria-hidden="true">🧒</span>
          <span>{busy === "ada-under18" ? "Joining…" : "I'm 13 to 17"}</span>
        </button>
        <p className="ios-footnote">Be kind: rude words are blocked, and the safety team can ban people.</p>
      </>
    );
  } else if (view === "anon") {
    content = (
      <>
        <Back />
        <Heading>Stay anonymous</Heading>
        <p className="gate-sub">Pick a name to show. We'll give you a username like <strong>guest1</strong>.</p>
        <ul className="anon-rules">
          <li>✅ Read the forums</li>
          <li>✅ Talk to DBS-checked professionals</li>
          <li>🚫 Posting in forums and pen pals need a free account</li>
        </ul>
        {error && <div className="alert error" role="alert">{error}</div>}
        <form onSubmit={doAnon}>
          <fieldset>
            <label htmlFor="a-name">Display name</label>
            <input id="a-name" value={anonName} onChange={(e) => setAnonName(e.target.value)} required maxLength={30}
              placeholder="e.g. Sam" autoComplete="nickname" />
            <button type="submit" disabled={!!busy || !anonName.trim()}>{busy === "anon" ? "Please wait…" : "Continue"}</button>
          </fieldset>
        </form>
      </>
    );
  } else {
    content = (
      <div className="gate-choose">
        <img src={ADA_ICON} alt="" className="gate-icon" />
        <Heading>Welcome to Soul Space</Heading>
        <p className="gate-sub">Friendly people and trusted professionals, whenever you need someone to talk to.</p>
        {error && <div className="alert error" role="alert">{error}</div>}
        <button type="button" className="gate-ada" onClick={() => go("ada")}>
          Log in as Ada
          <small>Try everything as a guest. No sign-up</small>
        </button>
        <button type="button" className="gate-primary" onClick={() => go("signup")}>Create an account</button>
        <button type="button" className="gate-secondary" onClick={() => go("login")}>Log in</button>
        <button type="button" className="gate-plain" onClick={() => go("anon")}>Continue anonymously</button>
      </div>
    );
  }

  return (
    <div className="gate-backdrop">
      <div className="gate-sheet" role="dialog" aria-modal="true" aria-label="Sign in to Soul Space">
        <div className="gate-top">
          <span className="sheet-grabber" aria-hidden="true" />
          <TextSizeButton />
        </div>
        {content}
      </div>
      {adminOpen && <AdminLogin onClose={() => setAdminOpen(false)} />}
    </div>
  );
};

export default AuthGate;
