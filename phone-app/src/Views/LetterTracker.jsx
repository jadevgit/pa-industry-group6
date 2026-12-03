import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchPals, fetchUser, fetchLetters, postLetter, errorMessage, idOf } from "../services/api";
import { STAGES, stageOf, progressOf, whenText } from "../services/letters";
import ProfilePic from "../Components/ProfilePic";
import VerifiedBadge from "../Components/VerifiedBadge";
import ReportSheet from "../Components/ReportSheet";
import AuthForm from "../Components/AuthForm";
import LetterFlightMap, { routeProgress } from "../Components/LetterFlightMap";
import { findArea, geocodeArea, DEFAULT_CENTRE } from "../services/areas";

// Rough town centre for someone's area (never an exact address)
const usePlace = (label) => {
  const [place, setPlace] = useState(null);
  useEffect(() => {
    let live = true;
    const known = findArea(label || "");
    if (known) { setPlace({ ...known, label: label.split(",")[0] }); return undefined; }
    if (!label) { setPlace(DEFAULT_CENTRE); return undefined; }
    geocodeArea(label).then((g) => live && setPlace(g || DEFAULT_CENTRE));
    return () => { live = false; };
  }, [label]);
  return place;
};

const POLL_MS = 3000;

// One letter: a dotted route with a little plane flying along it, then the 4 steps
const LetterCard = ({ l, mine, otherName, now, selected, onSelect }) => {
  const p = progressOf(l, now);
  const s = stageOf(l.stage);
  const done = l.stage === "delivered";
  return (
    <li className={`letter-card stage-${l.stage}${selected ? " selected" : ""}`}>
      <button type="button" className="letter-select" onClick={onSelect} aria-pressed={selected}
        aria-label={`Show ${l.label} on the map`} />
      <div className="letter-top">
        <span className="letter-env" aria-hidden="true">✉️</span>
        <div className="letter-title">
          <strong>{l.label}</strong>
          <span>{mine ? `To ${otherName}` : `From ${otherName}`} · posted {whenText(l.postedAt)}</span>
        </div>
        <span className={`letter-pill ${done ? "done" : ""}`}>{s.icon} {s.label}</span>
      </div>

      <div className="letter-route" role="img"
        aria-label={`${s.label}. ${done ? "Delivered" : `Arrives ${whenText(l.deliveredAt)}`}`}>
        <span className="route-end">{mine ? "You" : otherName.split(" ")[0]}</span>
        <div className="route-track">
          <div className="route-fill" style={{ width: `${p * 100}%` }} />
          <span className="route-mailbox" aria-hidden="true">🛡️</span>
          <span className={`route-plane ${done ? "landed" : ""}`} style={{ left: `${p * 100}%` }} aria-hidden="true">
            {done ? "📬" : "✈️"}
          </span>
        </div>
        <span className="route-end">{mine ? otherName.split(" ")[0] : "You"}</span>
      </div>

      <ol className="letter-steps">
        {STAGES.map((st, i) => (
          <li key={st.id} className={i < l.step ? "past" : i === l.step ? "now" : "next"}>
            <span className="step-dot">{i <= l.step ? st.icon : ""}</span>
            <span className="step-label">{st.label}</span>
          </li>
        ))}
      </ol>
      {selected && <div className="letter-onmap">📍 Showing on the map</div>}
      <div className="letter-foot">
        {done ? `Delivered ${whenText(l.deliveredAt)}` : `${s.detail}. Arrives ${whenText(l.deliveredAt)}.`}
      </div>
    </li>
  );
};

// Written pen pals: track every letter between you, like a parcel
const LetterTracker = () => {
  const { palId } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [other, setOther] = useState(null);
  const [letters, setLetters] = useState([]);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [reporting, setReporting] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const mePlace = usePlace(user?.area?.label);
  const otherPlace = usePlace(other?.area?.label);

  useEffect(() => {
    if (!user) return;
    fetchPals()
      .then(async (res) => {
        const found = res.data.find((p) => idOf(p) === palId);
        if (!found) { setError("This pen pal isn't available any more."); return; }
        const u = await fetchUser(found.userA === user.id ? found.userB : found.userA);
        setOther(u.data);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [user, palId]);

  const load = useCallback(async () => {
    try {
      const res = await fetchLetters(palId);
      setLetters(res.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [palId]);

  useEffect(() => {
    if (!user) return undefined;
    load();
    const t = setInterval(load, POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 500); // keeps the plane moving smoothly
    return () => { clearInterval(t); clearInterval(tick); };
  }, [user, load]);

  const post = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await postLetter(palId, label);
      setLabel("");
      setError("");
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) return <div className="text-center mt-2"><span className="loader" /></div>;
  if (!user) return <AuthForm title="Letters" subtitle="Log in to track your letters." />;

  const name = other?.displayName || "your pen pal";
  const onTheWay = letters.filter((l) => l.stage !== "delivered");
  const arrived = letters.filter((l) => l.stage === "delivered");
  const sel = letters.find((l) => idOf(l) === selectedId) || onTheWay[0] || letters[0] || null;
  const selMine = sel && sel.from === user.id;
  const from = sel && (selMine ? mePlace : otherPlace);
  const to = sel && (selMine ? otherPlace : mePlace);
  const pct = sel ? Math.round(routeProgress(sel, now) * 100) : 0;
  const card = (l) => (
    <LetterCard key={idOf(l)} l={l} mine={l.from === user.id} otherName={name} now={now}
      selected={sel && idOf(sel) === idOf(l)}
      onSelect={() => { setSelectedId(idOf(l)); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
  );

  return (
    <div className="letters-page">
      <div className="chat-header letters-header">
        <button type="button" className="back-btn" onClick={() => navigate("/pals")} aria-label="Back to pals">‹</button>
        <ProfilePic photo={other?.photo} avatar={other?.avatar} size={44} label={name} />
        <div className="chat-header-text">
          <div className="chat-header-name">{name} {other?.ageVerified && <VerifiedBadge kind="age" size={16} />}</div>
          <div className="chat-header-status">✉️ Written pen pal{other?.area?.label ? ` · ${other.area.label}` : ""}</div>
        </div>
        {other && <button type="button" className="report-link" onClick={() => setReporting(true)}>Report</button>}
      </div>

      <div className="safe-banner letters-safe" role="note">
        <strong>🛡️ Your address stays private.</strong> Send letters to the Soul Space mailbox, not to {name.split(" ")[0]}'s home.
        Our safety team checks each one, then sends it on.
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}

      {sel && from && to && (
        <section className="flight-panel" aria-label="Letter tracker map">
          <LetterFlightMap from={{ ...from, label: selMine ? "You" : from.label }} to={{ ...to, label: selMine ? to.label : "You" }}
            letter={sel} now={now} />
          <div className="flight-info">
            <div className="flight-codes">
              <span><b>{(selMine ? "You" : from.label).slice(0, 3).toUpperCase()}</b>{selMine ? "You" : from.label}</span>
              <span className="flight-arrow" aria-hidden="true">✈</span>
              <span><b>{(selMine ? to.label : "You").slice(0, 3).toUpperCase()}</b>{selMine ? to.label : "You"}</span>
            </div>
            <div className="flight-meta">
              <strong>{sel.label}</strong> · {stageOf(sel.stage).icon} {stageOf(sel.stage).label}
              {sel.stage !== "delivered" && <> · arrives {whenText(sel.deliveredAt)}</>}
            </div>
            <div className="flight-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
              aria-label="How far the letter has travelled">
              <span style={{ width: `${pct}%` }} />
            </div>
          </div>
        </section>
      )}

      <form className="card post-letter" onSubmit={post}>
        <label htmlFor="letter-label" className="post-letter-q">Posted a letter? Track it here</label>
        <input id="letter-label" value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)}
          placeholder="What's in it? e.g. Birthday card (optional)" />
        <button type="submit" disabled={busy}>{busy ? "…" : "✈️ I've posted a letter"}</button>
      </form>

      <section className="ios-section">
        <h3 className="ios-section-header">On the way ({onTheWay.length})</h3>
        {onTheWay.length === 0
          ? <div className="card"><p className="ios-footnote settings-note">Nothing in the post right now.</p></div>
          : <ul className="letter-list">{onTheWay.map(card)}</ul>}
      </section>
      <section className="ios-section">
        <h3 className="ios-section-header">Delivered ({arrived.length})</h3>
        {arrived.length === 0
          ? <div className="card"><p className="ios-footnote settings-note">No letters delivered yet.</p></div>
          : <ul className="letter-list">{arrived.map(card)}</ul>}
      </section>

      {reporting && other && (
        <ReportSheet person={{ id: other.id || other._id, name }} onClose={() => setReporting(false)}
          onDone={({ blocked }) => blocked && navigate("/pals")} />
      )}
    </div>
  );
};

export default LetterTracker;
