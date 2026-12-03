import { useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";

// Pop-up for the safety team's account: asks for the password first
const AdminLogin = ({ onClose }) => {
  const { login } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login({ username: "admin", password });
    } catch (err) {
      setError(err?.response?.status === 401 ? "That password isn't right." : errorMessage(err));
      setBusy(false);
    }
  };

  // Drawn on top of the whole app (not inside the page)
  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="report-sheet admin-login" role="dialog" aria-label="Authorised account" onClick={(e) => e.stopPropagation()}>
        <div className="admin-lock" aria-hidden="true">🔒</div>
        <h3 className="report-title">This is an authorised account</h3>
        <p className="ios-footnote">Only the Soul Space safety team can sign in here. Please enter the password.</p>
        {error && <div className="alert error" role="alert">{error}</div>}
        <form onSubmit={submit}>
          <input type="password" className="admin-password" value={password} autoFocus
            onChange={(e) => setPassword(e.target.value)} placeholder="Password" aria-label="Admin password" />
          <button type="submit" disabled={busy || !password}>{busy ? "Checking…" : "Sign in"}</button>
        </form>
        <button type="button" className="link-btn" onClick={onClose}>Cancel</button>
      </div>
    </div>,
    document.querySelector(".ios-app") || document.body
  );
};

export default AdminLogin;
