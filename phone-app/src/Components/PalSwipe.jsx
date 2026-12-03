import { useCallback, useEffect, useState } from "react";
import { fetchSuggestedPals, sendPalRequest, errorMessage } from "../services/api";
import { INTERESTS } from "../data/interests";
import SwipeDeck from "./SwipeDeck";
import ProfilePic from "./ProfilePic";
import VerifiedBadge from "./VerifiedBadge";
import Speaks from "./Speaks";

const KEY = "ada-swipe-filters";
const PREFERS = { written: "✉️ Prefers written letters", digital: "💬 Prefers chatting in the app", both: "✉️💬 Happy with either" };

const defaults = (teen) => ({ minAge: teen ? 13 : 18, maxAge: teen ? 17 : 99, type: "any", interests: [] });
const loadFilters = (teen) => {
  try {
    const f = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!f) return defaults(teen);
    const lo = teen ? 13 : 18, hi = teen ? 17 : 99;
    return { ...f, minAge: Math.min(hi, Math.max(lo, f.minAge)), maxAge: Math.min(hi, Math.max(lo, f.maxAge)) };
  } catch { return defaults(teen); }
};

// Big - / + stepper: easier than a tiny slider
const Stepper = ({ label, value, min, max, onChange }) => (
  <div className="stepper" role="group" aria-label={label}>
    <span className="stepper-label">{label}</span>
    <button type="button" onClick={() => onChange(Math.max(min, value - (value > 20 ? 5 : 1)))}
      aria-label={`${label}: lower`} disabled={value <= min}>−</button>
    <output aria-live="polite">{value === 99 ? "99+" : value}</output>
    <button type="button" onClick={() => onChange(Math.min(max, value + (value >= 20 ? 5 : 1)))}
      aria-label={`${label}: higher`} disabled={value >= max}>+</button>
  </div>
);

// Swipe through like-minded people to find a pen pal
const PalSwipe = ({ user, onRequested }) => {
  const teen = user.ageGroup === "under18";
  const lo = teen ? 13 : 18;
  const hi = teen ? 17 : 99;
  const [filters, setFilters] = useState(() => loadFilters(teen));
  const [draft, setDraft] = useState(filters);
  const [editing, setEditing] = useState(false);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchSuggestedPals({
        minAge: filters.minAge, maxAge: filters.maxAge, type: filters.type, interests: filters.interests.join(","),
      });
      setPeople(res.data);
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);
  useEffect(() => { load(); }, [load]);

  const apply = () => {
    const f = { ...draft, minAge: Math.min(draft.minAge, draft.maxAge), maxAge: Math.max(draft.minAge, draft.maxAge) };
    setFilters(f);
    try { localStorage.setItem(KEY, JSON.stringify(f)); } catch {}
    setEditing(false);
  };

  const swiped = async (p, dir) => {
    if (dir !== "right") return;
    const kind = filters.type !== "any" ? filters.type : p.prefers === "written" ? "written" : "digital";
    try {
      await sendPalRequest(p.id, kind === "written"
        ? "Hi! We matched on Soul Space. Want to be written pen pals? ✉️" : "Hi! We matched on Soul Space. Want to be pen pals? 💬", kind);
      setToast(`💌 Request sent to ${p.displayName} as a ${kind} pen pal`);
      setTimeout(() => setToast(""), 3500);
      onRequested?.();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const typeLabel = { any: "Written or digital", written: "✉️ Written", digital: "💬 Digital" }[filters.type];
  const summary = `Ages ${filters.minAge}–${filters.maxAge === 99 ? "99+" : filters.maxAge} · ${typeLabel}`
    + (filters.interests.length ? ` · ${filters.interests.length} interest${filters.interests.length > 1 ? "s" : ""}` : "");

  const card = (p) => (
    <div className="pal-card">
      <div className="pal-card-hero">
        <ProfilePic photo={p.photo} avatar={p.avatar} size={150} label={p.displayName} />
      </div>
      <div className="pal-card-body">
        <div className="pal-card-name">
          {p.displayName} {p.ageVerified && <VerifiedBadge kind="age" size={20} interactive={false} />}
        </div>
        <div className="pal-card-sub">{p.ageBand ? `Age ${p.ageBand}` : ""}{p.area?.label ? ` · ${p.area.label}` : ""}</div>
        <div className="pal-card-prefers">{PREFERS[p.prefers] || PREFERS.both}</div>
        <Speaks langs={p.languages} mine={user.languages || []} />
        {p.bio && <p className="pal-card-bio">{p.bio}</p>}
        <div className="chips">
          {(p.interests || []).map((i) => (
            <span key={i} className={`chip ${(p.sharedInterests || []).includes(i) ? "match" : ""}`}>{i}</span>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="pal-swipe">
      <p className="ios-footnote page-sub">
        Swipe right 💌 to send a pen-pal request, left to skip. Or use the big buttons.
        Everyone here speaks at least one of your languages.
        {teen && " You'll only see people aged 13–17."}
      </p>

      <button type="button" className="filter-summary" onClick={() => { setDraft(filters); setEditing(!editing); }}
        aria-expanded={editing}>
        <span>⚙️ {summary}</span><span className="filter-edit">{editing ? "Close" : "Change"}</span>
      </button>

      {editing && (
        <div className="card filter-card">
          <div className="settings-row-title">Age range</div>
          <div className="stepper-row">
            <Stepper label="From" value={draft.minAge} min={lo} max={hi} onChange={(v) => setDraft((d) => ({ ...d, minAge: v }))} />
            <Stepper label="To" value={draft.maxAge} min={lo} max={hi} onChange={(v) => setDraft((d) => ({ ...d, maxAge: v }))} />
          </div>
          <div className="settings-row-title">How do you want to write?</div>
          <div className="segmented" role="radiogroup" aria-label="Written or digital">
            {[["written", "✉️ Written"], ["digital", "💬 Digital"], ["any", "Either"]].map(([id, label]) => (
              <button key={id} type="button" role="radio" aria-checked={draft.type === id}
                className={draft.type === id ? "segment active" : "segment"} onClick={() => setDraft((d) => ({ ...d, type: id }))}>
                {label}
              </button>
            ))}
          </div>
          <div className="settings-row-title">Things you'd like in common</div>
          <div className="chips pickable">
            {INTERESTS.map((i) => {
              const on = draft.interests.includes(i);
              return (
                <button key={i} type="button" className={`chip ${on ? "on" : ""}`} aria-pressed={on}
                  onClick={() => setDraft((d) => ({ ...d, interests: d.interests.includes(i) ? d.interests.filter((x) => x !== i) : [...d.interests, i] }))}>
                  {i}
                </button>
              );
            })}
          </div>
          <button type="button" className="wide-btn" onClick={apply}>Show people</button>
          <button type="button" className="wide-btn secondary-btn" onClick={() => setDraft(defaults(teen))}>Reset filters</button>
        </div>
      )}

      {error && <div className="alert error" role="alert">{error}</div>}
      {toast && <div className="swipe-toast" role="status">{toast}</div>}

      {loading ? <div className="text-center mt-2"><span className="loader" /></div> : (
        <SwipeDeck items={people} getKey={(p) => p.id} renderCard={card} onSwipe={swiped}
          noLabel="Skip" yesLabel="Connect" noIcon="✕" yesIcon="💌" yesStamp="CONNECT" noStamp="SKIP"
          ariaLabel="People you could pen-pal with"
          empty={<>
            <div style={{ fontSize: 44 }}>🌟</div>
            <p><strong>You've seen everyone for now.</strong></p>
            <p className="ios-footnote">Try changing your filters, or check back later for new members.</p>
            <button type="button" className="wide-btn secondary-btn" onClick={() => { setDraft(filters); setEditing(true); }}>Change filters</button>
            <button type="button" className="wide-btn" onClick={load}>Start again</button>
          </>} />
      )}
    </div>
  );
};

export default PalSwipe;
