import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { TEXT_SIZES, getTextSize, applyTextSize } from "../services/textSize";
import { getDyslexiaFont, applyDyslexiaFont, getNarrator, applyNarrator, canSpeak, speak } from "../services/accessibility";
import { adminOverview, adminDeleteUser, errorMessage, DEMO_MODE, setToken } from "../services/api";
import { resetDemoData } from "../services/demoBackend";
import { useAuth } from "../context/AuthContext";
import ProfilePic from "../Components/ProfilePic";
import VerifiedBadge from "../Components/VerifiedBadge";
import LanguagePicker from "../Components/LanguagePicker";
import { languageLabel } from "../data/languages";

const COUNT_LABELS = {
  users: "Users",
  forums: "Forums",
  posts: "Posts",
  pals: "Pals",
  palRequests: "Pal requests",
  openReports: "Open reports",
  messages: "Messages",
};

const REASON_LABELS = {
  inappropriate: "Inappropriate messages",
  personal_info: "Asked for personal details",
  age: "Age doesn't seem right",
  bullying: "Bullying or harassment",
  spam: "Spam or fake account",
  other: "Something else",
};

const Settings = () => {
  const navigate = useNavigate();
  const { user, saveProfile } = useAuth();
  const [editLangs, setEditLangs] = useState(false);
  const [langSaving, setLangSaving] = useState(false);
  const [langError, setLangError] = useState("");
  const saveLangs = async (languages) => {
    setLangSaving(true);
    try { await saveProfile({ languages }); setEditLangs(false); } catch (err) { setLangError(errorMessage(err)); } finally { setLangSaving(false); }
  };

  // ----- Text size -----
  const [textSize, setTextSize] = useState(getTextSize());
  const changeTextSize = (id) => {
    setTextSize(id);
    applyTextSize(id);
  };

  // ----- Dyslexia font + narrator -----
  const [dyslexia, setDyslexia] = useState(getDyslexiaFont());
  const [narrator, setNarrator] = useState(getNarrator());
  const changeDyslexia = (on) => { setDyslexia(on); applyDyslexiaFont(on); };
  const changeNarrator = (on) => { setNarrator(on); applyNarrator(on, { announce: on }); };

  // ----- Developer mode -----
  const [devOn, setDevOn] = useState(false);
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async (pw = password) => {
    setLoading(true);
    setError("");
    try {
      const res = await adminOverview(pw);
      setData(res.data);
      setUnlocked(true);
    } catch (err) {
      setError(
        err?.response?.status === 404
          ? "Developer mode needs the updated backend. It will work after the merge."
          : errorMessage(err)
      );
      if (err?.response?.status === 401) setUnlocked(false);
    } finally {
      setLoading(false);
    }
  };

  const toggleDev = (e) => {
    const on = e.target.checked;
    setDevOn(on);
    if (!on) {
      setUnlocked(false);
      setPassword("");
      setData(null);
      setError("");
    }
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Delete ${u.username}? Their posts and pals are removed too. This can't be undone.`)) return;
    try {
      await adminDeleteUser(password, u.id);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div>
      <h1>Settings</h1>

      {/* ===== Profile card (like Apple Account) ===== */}
      <ul className="ios-list profile-card">
        <li className="ios-list-row tappable" role="button" tabIndex={0}
          onClick={() => navigate("/profile")} onKeyDown={(e) => e.key === "Enter" && navigate("/profile")}>
          {user ? (
            <ProfilePic photo={user.photo} avatar={user.avatar} size={60} label="Your profile picture" />
          ) : (
            <span className="profile-pic signed-out-pic" style={{ width: 60, height: 60 }} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="36" height="36">
                <circle cx="12" cy="8" r="4.5" fill="currentColor" />
                <path d="M3.5 21c.8-4.3 4.3-7 8.5-7s7.7 2.7 8.5 7z" fill="currentColor" />
              </svg>
            </span>
          )}
          <div className="ios-list-text">
            <div className="profile-card-name">
              {user ? user.displayName : "Sign in"}
              {user?.ageVerified && <VerifiedBadge kind="age" size={20} interactive={false} />}
            </div>
            <div className="ios-list-subtitle">
              {user ? `@${user.username} · Photo, details and account` : "Use your Nearby account, or create one"}
            </div>
          </div>
          <span className="chevron" aria-hidden="true">›</span>
        </li>
      </ul>

      {/* ===== Display ===== */}
      <section className="ios-section">
        <h3 className="ios-section-header">Display</h3>
        <div className="card">
          <div className="settings-row-title">Text size</div>
          <div className="segmented" role="tablist">
            {TEXT_SIZES.map((s) => (
              <button key={s.id} type="button" role="tab" aria-selected={textSize === s.id}
                className={textSize === s.id ? "segment active" : "segment"} onClick={() => changeTextSize(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <p className="ios-footnote settings-note">Makes all the writing in the app bigger or smaller.</p>
        </div>
      </section>

      {/* ===== Languages ===== */}
      {user && !user.isAnonymous && (
        <section className="ios-section">
          <h3 className="ios-section-header">Languages I speak</h3>
          <div className="card">
            {langError && <div className="alert error" role="alert">{langError}</div>}
            {editLangs ? (
              <LanguagePicker initial={user.languages || []} onSave={saveLangs} saving={langSaving} onCancel={() => setEditLangs(false)} />
            ) : (
              <>
                <div className="chips">
                  {(user.languages || []).length
                    ? user.languages.map((l) => <span key={l} className="chip">{languageLabel(l)}</span>)
                    : <span className="ios-footnote">Not chosen yet</span>}
                </div>
                <p className="ios-footnote settings-note">You're only paired with pen pals who speak at least one of these.</p>
                <button type="button" className="secondary-btn wide-btn" onClick={() => setEditLangs(true)}>🗣️ Change languages</button>
              </>
            )}
          </div>
        </section>
      )}

      {/* ===== Accessibility ===== */}
      <section className="ios-section">
        <h3 className="ios-section-header">Accessibility</h3>
        <ul className="ios-list">
          <li className="ios-list-row">
            <div className="ios-list-text">
              <div className="ios-list-title">Dyslexia-friendly font</div>
              <div className="ios-list-subtitle">Easier-to-read letters with more space between them</div>
            </div>
            <input type="checkbox" className="ios-switch" checked={dyslexia}
              onChange={(e) => changeDyslexia(e.target.checked)} aria-label="Dyslexia-friendly font" />
          </li>
        </ul>
        <div className="card narrator-card">
          <div className="settings-row-title">🔊 Narrator voice</div>
          <p className="ios-footnote settings-note">Reads things out loud when you tap them. Handy if reading is tiring or hard.</p>
          <div className="segmented" role="radiogroup" aria-label="Narrator voice">
            {[["No", false], ["Yes", true]].map(([label, on]) => (
              <button key={label} type="button" role="radio" aria-checked={narrator === on}
                className={narrator === on ? "segment active" : "segment"} onClick={() => changeNarrator(on)}>
                {label}
              </button>
            ))}
          </div>
          {!canSpeak() && <p className="ios-footnote settings-note">This browser can't speak, so the narrator won't work here.</p>}
          {narrator && canSpeak() && (
            <button type="button" className="secondary-btn wide-btn"
              onClick={() => speak("This is how I sound. You can turn me off here any time.", { force: true })}>
              ▶ Test the voice
            </button>
          )}
        </div>
      </section>

      {/* ===== Developer ===== */}
      <section className="ios-section">
        <h3 className="ios-section-header">Developer</h3>
        <ul className="ios-list">
          <li className="ios-list-row">
            <div className="ios-list-text">
              <div className="ios-list-title">Developer mode</div>
            </div>
            <input type="checkbox" checked={devOn} onChange={toggleDev} aria-label="Developer mode" />
          </li>
        </ul>

        {devOn && !unlocked && (
          <form onSubmit={(e) => { e.preventDefault(); load(); }}>
            <fieldset>
              <label htmlFor="adminPassword">Admin password</label>
              <input id="adminPassword" type="password" autoComplete="off" value={password}
                onChange={(e) => setPassword(e.target.value)} required />
              <button type="submit" disabled={loading}>{loading ? "Checking…" : "Unlock"}</button>
            </fieldset>
          </form>
        )}

        {error && <div className="alert error" role="alert">{error}</div>}
      </section>

      {devOn && unlocked && data && (
        <>
          <section className="ios-section">
            <h3 className="ios-section-header">Database</h3>
            <div className="dev-stats">
              {Object.entries(data.counts || {}).map(([key, value]) => (
                <div className="dev-stat" key={key}>
                  <div className="dev-stat-value">{value}</div>
                  <div className="dev-stat-label">{COUNT_LABELS[key] || key}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="ios-section">
            <h3 className="ios-section-header">All users ({data.users.length})</h3>
            <ul className="ios-list">
              {data.users.map((u) => (
                <li className="ios-list-row" key={u.id}>
                  <ProfilePic photo={u.photo} avatar={u.avatar} size={40} label={u.displayName || u.username} />
                  <div className="ios-list-text">
                    <div className="ios-list-title">
                      {u.displayName || u.username}
                      {u.isDemo && <span className="pill pill-blue small-pill">demo</span>}
                      {u.ageGroup === "under18" && <span className="pill pill-green small-pill">13–17</span>}
                      {u.ageVerified && <VerifiedBadge kind="age" size={15} />}
                    </div>
                    <div className="ios-list-subtitle">@{u.username}{u.email ? ` · ${u.email}` : ""}</div>
                    <div className="ios-list-subtitle">
                      Joined {u.createdAt
                        ? new Date(u.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
                        : "unknown"}
                    </div>
                  </div>
                  <button className="delete-btn" onClick={() => deleteUser(u)}>Delete</button>
                </li>
              ))}
            </ul>
          </section>

          {data.reports && (
            <section className="ios-section">
              <h3 className="ios-section-header">Reports ({data.reports.length})</h3>
              {data.reports.length === 0 ? (
                <div className="card"><p className="ios-footnote settings-note">No reports.</p></div>
              ) : (
                <ul className="ios-list">
                  {data.reports.map((r) => (
                    <li className="ios-list-row" key={r.id}>
                      <div className="report-flag" aria-hidden="true">⚑</div>
                      <div className="ios-list-text">
                        <div className="ios-list-title">@{r.target}</div>
                        <div className="ios-list-subtitle">{REASON_LABELS[r.reason] || r.reason} · by @{r.reporter}</div>
                        {r.details && <div className="request-message">“{r.details}”</div>}
                        <div className="ios-list-subtitle">
                          {r.createdAt ? new Date(r.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : ""}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {DEMO_MODE && (
            <button
              type="button"
              className="wide-btn secondary-btn"
              onClick={() => {
                if (!window.confirm("Reset the demo? All accounts, posts, pals and reports go back to the start.")) return;
                resetDemoData().finally(() => {
                  setToken(null);
                  window.location.reload();
                });
              }}
            >
              Reset demo data
            </button>
          )}

          <button className="refresh-btn" onClick={() => load()} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        </>
      )}
    </div>
  );
};

export default Settings;
