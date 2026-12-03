import { useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../context/AuthContext";
import { acknowledgeWarnings } from "../services/api";

// Shown when the safety team has sent this person a warning
const WarningNotice = () => {
  const { user, setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const warnings = user?.warnings || [];
  if (!warnings.length) return null;

  const ok = async () => {
    setBusy(true);
    try {
      const res = await acknowledgeWarnings();
      setUser((u) => ({ ...u, ...res.data, photo: u.photo }));
    } catch {
      setUser((u) => ({ ...u, warnings: [] }));
    }
  };

  // Drawn on top of the whole app (not inside the page)
  return createPortal(
    <div className="sheet-backdrop warning-backdrop">
      <div className="report-sheet warning-sheet" role="alertdialog" aria-label="Warning from the Soul Space safety team">
        <div className="warning-icon" aria-hidden="true">⚠️</div>
        <h3 className="report-title">A message from the Soul Space safety team</h3>
        {warnings.map((w) => (
          <p key={w.id} className="warning-text">{w.message}</p>
        ))}
        <p className="ios-footnote">
          Please follow our community rules. If this happens again, your account may be suspended.
        </p>
        <button type="button" className="wide-btn" disabled={busy} onClick={ok}>I understand</button>
      </div>
    </div>,
    document.querySelector(".ios-app") || document.body
  );
};

export default WarningNotice;
