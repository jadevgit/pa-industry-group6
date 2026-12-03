import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Button from "../Components/Button";
import Icon from "../Components/Icon";

function formatDetail(detail) {
  if (Array.isArray(detail)) {
    return detail
      .map((d) => (typeof d === "string" ? d : d?.msg || d?.detail || ""))
      .filter(Boolean)
      .join(" ");
  }
  if (typeof detail === "string") return detail;
  return "";
}

const Auth = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const switchMode = () => {
    setMode(mode === "login" ? "register" : "login");
    setError("");
    setShowPassword(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    const form = new FormData(e.target);
    const username = String(form.get("username") || "").trim();
    const password = String(form.get("password") || "");
    const displayName = String(form.get("displayName") || "").trim();
    const email = String(form.get("email") || "").trim();

    // Client-side checks mirror backend; don't collapse everything to "username taken".
    if (mode !== "login") {
      if (username.length < 3) {
        setError("Username must be at least 3 characters.");
        return;
      }
      if (username.length > 40) {
        setError("Username must be at most 40 characters.");
        return;
      }
      if (!displayName) {
        setError("Display name is required.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
    }

    setSaving(true);
    try {
      if (mode === "login") {
        const data = await login({ username, password });
        // Onboarding completeness decides where a member lands.
        navigate(data?.user?.area?.label ? "/nearby" : "/onboarding", { replace: true });
      } else {
        await register({
          username,
          displayName: displayName || username,
          email: email || undefined,
          password,
        });
        navigate("/onboarding", { replace: true });
      }
    } catch (err) {
      const status = err?.response?.status;
      const detail = formatDetail(err?.response?.data?.detail);

      if (mode === "login") {
        setError("Invalid username or password.");
      } else if (status === 409) {
        setError("That username is already taken.");
      } else if (status === 422) {
        setError(detail || "Please check your username, display name, email, and password.");
      } else if (status === 429) {
        setError("Too many attempts. Please try again shortly.");
      } else {
        setError("Couldn't create account. Please check your connection and try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const isRegister = mode === "register";

  return (
    <section className="auth-layout" aria-labelledby="auth-title">
      <div className="auth-panel">
        <header className="auth-header">
          <h1 id="auth-title">{isRegister ? "Create your Soul Space account" : "Sign in to Soul Space"}</h1>
          <p className="lede">
            {isRegister
              ? "Choose a username, display name, and password."
              : "Meet people in your area through forums, pen pals, or email."}
          </p>
        </header>

        <div className="auth-card">

          <form onSubmit={submit} noValidate>
            {error && (
              <p role="alert" className="alert error auth-error">
                {error}
              </p>
            )}

            {isRegister && (
              <>
                <div className="field">
                  <label htmlFor="displayName">Display name</label>
                  <input
                    id="displayName"
                    name="displayName"
                    required
                    minLength={1}
                    maxLength={80}
                    autoComplete="name"
                  />
                  <p className="field-hint">This is the name other people will see.</p>
                </div>

                <div className="field">
                  <label htmlFor="email">
                    Email <span className="field-optional">(optional, private)</span>
                  </label>
                  <input id="email" name="email" type="email" autoComplete="email" />
                  <p className="field-hint">Private. Only shared if you both agree to connect by email.</p>
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                name="username"
                required
                minLength={3}
                maxLength={40}
                autoComplete="username"
              />
              {isRegister && (
                <p className="field-hint">3–40 characters. Uppercase letters are saved as lowercase.</p>
              )}
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="password-field">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={isRegister ? 8 : undefined}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-pressed={showPassword}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {isRegister && <p className="field-hint">At least 8 characters.</p>}
            </div>

            <Button type="submit" className="auth-submit" disabled={saving}>
              {saving ? "Please wait…" : isRegister ? "Create account" : "Log in"}
            </Button>
          </form>

          <div className="auth-switch">
            <span>{isRegister ? "Already have an account?" : "New to Soul Space?"}</span>
            <Button variant="ghost" onClick={switchMode}>
              {isRegister ? "Log in" : "Create account"}
            </Button>
          </div>
        </div>

        {isRegister && (
          <ul className="auth-notes">
            <li>
              <Icon name="pin" size={14} />
              <span>Approximate area only — never an exact street address.</span>
            </li>
            <li>
              <Icon name="lock" size={14} />
              <span>Contact details are shared only if you both agree.</span>
            </li>
          </ul>
        )}
      </div>
    </section>
  );
};

export default Auth;
