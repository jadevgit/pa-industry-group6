import { useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../context/AuthContext";
import { verifyAge, errorMessage, ageFromDob } from "../services/api";
import VerifiedBadge from "./VerifiedBadge";

// "Age & safety" section on the Profile page
const AgeSafety = () => {
  const { user, setUser, saveProfile } = useAuth();
  const [dob, setDob] = useState("");
  const [step, setStep] = useState(null); // null | "choose" | "checking" | "done"
  const [error, setError] = useState("");

  const group = user?.ageGroup; // "under18" | "adult" | "unknown" (missing until the backend update)
  const backendReady = group !== undefined;

  const addDob = async (e) => {
    e.preventDefault();
    setError("");
    const age = ageFromDob(dob);
    if (age === null || age < 13 || age > 120) {
      setError(age !== null && age < 13 ? "You need to be 13 or older to use the app." : "Please enter a real date of birth.");
      return;
    }
    try {
      await saveProfile({ dateOfBirth: dob });
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const runCheck = async () => {
    setStep("checking");
    setError("");
    try {
      await new Promise((r) => setTimeout(r, 2200)); // pretend to check the ID
      const res = await verifyAge();
      setUser((u) => ({ ...res.data, photo: res.data.photo || u?.photo }));
      setStep("done");
    } catch (err) {
      setStep(null);
      setError(errorMessage(err));
    }
  };

  const host = document.querySelector(".ios-app") || document.body;

  return (
    <section className="ios-section">
      <h3 className="ios-section-header">Age &amp; safety</h3>
      <ul className="ios-list">
        <li className="ios-list-row">
          <div className="ios-list-text">
            <div className="ios-list-title">Age group</div>
            <div className="ios-list-subtitle">
              {!backendReady
                ? "Available after the backend update"
                : group === "under18"
                ? "13–17 · Teen safe mode is on"
                : group === "adult"
                ? "18 or over"
                : "Not set yet"}
            </div>
          </div>
          {group === "under18" && <span className="pill pill-green">🛡️ Safe mode</span>}
        </li>
        {backendReady && group !== "unknown" && (
          <li className="ios-list-row">
            <div className="ios-list-text">
              <div className="ios-list-title">Age verification</div>
              <div className="ios-list-subtitle">
                {user.ageVerified ? "Verified - shown as ✓ to your pals" : "Not verified yet"}
              </div>
            </div>
            {user.ageVerified ? (
              <VerifiedBadge kind="age" size={28} />
            ) : (
              <button type="button" className="small-btn" onClick={() => setStep("choose")}>Verify my age</button>
            )}
          </li>
        )}
      </ul>

      {backendReady && group === "unknown" && (
        <form onSubmit={addDob} className="mt-1">
          <fieldset>
            <label htmlFor="addDob">Add your date of birth to use Pals safely</label>
            <input id="addDob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} required
              max={new Date().toISOString().slice(0, 10)} />
            <button type="submit">Save date of birth</button>
          </fieldset>
        </form>
      )}

      <p className="ios-footnote settings-note">
        Under-18s can only connect with people their own age and verified professionals. Contact details are
        never shared for under-18s.
      </p>
      {error && <div className="alert error" role="alert">{error}</div>}

      {step &&
        createPortal(
          <div className="sheet-backdrop" onClick={() => step !== "checking" && setStep(null)}>
            <div className="report-sheet" role="dialog" aria-label="Verify your age" onClick={(e) => e.stopPropagation()}>
              <div className="sheet-handle" />
              {step === "choose" && (
                <>
                  <h3 className="report-title">Verify your age</h3>
                  <p className="ios-footnote no-margin">
                    Verified accounts get a ✓ so pals know you're really their age.
                  </p>
                  <div className="demo-note">Demo: no ID is uploaded or stored.</div>
                  <ul className="ios-list report-reasons">
                    {["Photo ID (passport or driving licence)", "Digital ID app", "School or college ID"].map((m) => (
                      <li key={m} className="ios-list-row tappable" role="button" tabIndex={0}
                        onClick={runCheck} onKeyDown={(e) => e.key === "Enter" && runCheck()}>
                        <span className="ios-list-text">{m}</span>
                        <span className="chevron" aria-hidden="true">›</span>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="plain-btn" onClick={() => setStep(null)}>Cancel</button>
                </>
              )}
              {step === "checking" && (
                <div className="report-done">
                  <span className="loader" />
                  <h3>Checking…</h3>
                  <p className="ios-footnote">This usually takes a few seconds.</p>
                </div>
              )}
              {step === "done" && (
                <div className="report-done">
                  <div className="report-done-icon">✓</div>
                  <h3>You're verified</h3>
                  <p className="ios-footnote">Your pals will now see a ✓ next to your name.</p>
                  <button type="button" className="wide-btn" onClick={() => setStep(null)}>Done</button>
                </div>
              )}
            </div>
          </div>,
          host
        )}
    </section>
  );
};

export default AgeSafety;
