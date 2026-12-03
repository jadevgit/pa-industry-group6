import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  fetchPalRequests, fetchPals, respondToPalRequest, fetchPalContact, fetchUser, errorMessage, idOf,
  fetchSuggestedPals, sendPalRequest,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import AuthForm from "../Components/AuthForm";
import ProfilePic from "../Components/ProfilePic";
import ReportSheet from "../Components/ReportSheet";
import VerifiedBadge from "../Components/VerifiedBadge";
import MembersOnly from "../Components/MembersOnly";
import { letterSummary } from "../services/letters";
import PalSwipe from "../Components/PalSwipe";
import WebPals from "../Components/WebPals";
import LanguageAsk from "../Components/LanguageAsk";
import Speaks from "../Components/Speaks";

// Two kinds of pen pal: chat in the app, or real letters through the post
const KIND_LABEL = {
  digital: "💬 Digital pen pal", written: "✉️ Written pen pal",
  penpal: "💬 Digital pen pal", email_pal: "💬 Digital pen pal",
};
const isWritten = (x) => x?.kind === "written";
// The three boxes at the top of Pals
const VIEWS = [
  { id: "written", icon: "✉️", label: "Written", sub: "Real letters" },
  { id: "digital", icon: "💬", label: "Digital", sub: "Chat in the app" },
  { id: "swipe", icon: "💞", label: "Swipe", sub: "Find a match" },
];
const VIEW_KEY = "ada-pals-view";

// Pals - same requests and pals as the website
const Pals = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [pals, setPals] = useState([]);
  const [people, setPeople] = useState({}); // userId -> public profile
  const [contacts, setContacts] = useState({}); // palId -> revealed contact
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [reporting, setReporting] = useState(null); // person being reported
  const [error, setError] = useState("");
  const [suggested, setSuggested] = useState([]); // people you could pen-pal with
  const [view, setViewState] = useState(() => { try { return sessionStorage.getItem(VIEW_KEY) || "digital"; } catch { return "digital"; } });
  const setView = (v) => { setViewState(v); try { sessionStorage.setItem(VIEW_KEY, v); } catch {} };

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [r, p] = await Promise.all([fetchPalRequests(), fetchPals()]);
      setRequests(r.data);
      setPals(p.data);
      setError("");

      // Look up the names/pictures of everyone involved
      const ids = new Set();
      r.data.forEach((x) => ids.add(x.fromUser === user.id ? x.toUser : x.fromUser));
      p.data.forEach((x) => ids.add(x.userA === user.id ? x.userB : x.userA));
      const found = await Promise.all(
        [...ids].map((uid) => fetchUser(uid).then((res) => [uid, res.data]).catch(() => [uid, null]))
      );
      setPeople(Object.fromEntries(found));

      // Contact details are only shown if both people agreed to share
      const revealed = await Promise.all(
        p.data.map((pal) => fetchPalContact(idOf(pal)).then((res) => [idOf(pal), res.data]).catch(() => [idOf(pal), null]))
      );
      setContacts(Object.fromEntries(revealed));

      // Only people in your own age group are suggested (the server checks this too)
      fetchSuggestedPals().then((res) => setSuggested(res.data)).catch(() => setSuggested([]));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const respond = async (req, status) => {
    setBusy(idOf(req));
    try {
      await respondToPalRequest(idOf(req), status);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const sendRequest = async (person, kind) => {
    setBusy(person.id);
    try {
      await sendPalRequest(person.id, kind === "written"
        ? "Hi! Would you like to be written pen pals? ✉️" : "Hi! Would you like to be pen pals?", kind);
      await load();
      // Demo members reply after a few seconds
      setTimeout(() => load(), 5000);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  if (authLoading) return <div className="text-center mt-2"><span className="loader" /></div>;
  if (!user) {
    return <AuthForm title="Pals" subtitle="Log in to see your pen pals and email pals." />;
  }
  if (user.isAnonymous) {
    return (
      <div>
        <h1>Pals</h1>
        <MembersOnly icon="💌" title="Pen pals are for members"
          text="To keep everyone safe, pen pals are only matched once we've checked your age. It only takes a minute." />
      </div>
    );
  }

  const personRow = (uid) => {
    const p = people[uid];
    return {
      id: uid,
      verified: Boolean(p?.ageVerified),
      name: p?.displayName || p?.username || "Someone",
      sub: p ? `@${p.username}${p.area?.label ? ` · ${p.area.label}` : ""}` : "",
      pic: <ProfilePic photo={p?.photo} avatar={p?.avatar} size={40} label={p?.displayName || "Member"} />,
    };
  };

  const incoming = requests.filter((r) => r.status === "pending" && r.toUser === user.id);
  const sent = requests.filter((r) => r.status === "pending" && r.fromUser === user.id);
  const ofView = (x) => (view === "written") === isWritten(x);
  const shownPals = pals.filter(ofView);
  const shownIn = incoming.filter(ofView);
  const shownSent = sent.filter(ofView);
  // People who like this way of writing (or either)
  const shownSuggested = suggested.filter((x) => !x.prefers || x.prefers === "both" || x.prefers === view).slice(0, 8);
  const countFor = (id) => ({
    pals: pals.filter((x) => (id === "written") === isWritten(x)).length,
    asks: incoming.filter((x) => (id === "written") === isWritten(x)).length,
  });

  // First time: ask which languages they speak (pen pals must share one)
  if (!user.isAdmin && !(user.languages || []).length) {
    return (
      <div>
        <h1>Pals</h1>
        <LanguageAsk />
      </div>
    );
  }

  return (
    <div>
      <h1>Pals</h1>
      <p className="ios-footnote page-sub">
        Keep in touch your way: real letters, chatting in the app, or swipe to find someone like-minded.
      </p>

      <div className="pal-views" role="tablist" aria-label="Kinds of pen pal">
        {VIEWS.map((v) => {
          const c = v.id === "swipe" ? null : countFor(v.id);
          return (
            <button key={v.id} type="button" role="tab" aria-selected={view === v.id}
              className={`pal-view-tile ${v.id} ${view === v.id ? "active" : ""}`} onClick={() => setView(v.id)}>
              {c?.asks > 0 && <span className="tile-badge" aria-label={`${c.asks} new requests`}>{c.asks}</span>}
              <span className="tile-icon" aria-hidden="true">{v.icon}</span>
              <span className="tile-label">{v.label}</span>
              <span className="tile-sub">{c ? `${c.pals} pal${c.pals === 1 ? "" : "s"}` : v.sub}</span>
            </button>
          );
        })}
      </div>

      {user.ageGroup === "under18" && (
        <div className="safe-banner" role="note">
          <strong>🛡️ Teen safe mode is on.</strong> You can only become pals with people aged 13–17, and
          your contact details are never shared. You can still message verified professionals from the Call map.
        </div>
      )}

      {error && <div className="alert error" role="alert">{error}</div>}

      {view === "swipe" ? (
        <PalSwipe user={user} onRequested={() => setTimeout(load, 5000)} />
      ) : loading ? (
        <div className="text-center mt-2"><span className="loader" /></div>
      ) : (
        <>
          <section className="ios-section">
            <h3 className="ios-section-header">Requests ({shownIn.length})</h3>
            {shownIn.length === 0 ? (
              <div className="card"><p className="ios-footnote settings-note">No pending requests.</p></div>
            ) : (
              <ul className="ios-list">
                {shownIn.map((r) => {
                  const who = personRow(r.fromUser);
                  return (
                    <li key={idOf(r)} className="ios-list-row request-row">
                      {who.pic}
                      <div className="ios-list-text">
                        <div className="ios-list-title">
                          {who.name}
                          {who.verified && <VerifiedBadge kind="age" size={17} />}
                        </div>
                        <div className="ios-list-subtitle">Wants to be your {KIND_LABEL[r.kind] || r.kind}</div>
                        {r.message && <div className="request-message">“{r.message}”</div>}
                        <div className="request-actions">
                          <button type="button" disabled={busy === idOf(r)} onClick={() => respond(r, "accepted")}>Accept</button>
                          <button type="button" className="secondary-btn" disabled={busy === idOf(r)}
                            onClick={() => respond(r, "declined")}>Decline</button>
                          <button type="button" className="report-link" onClick={() => setReporting(who)}>
                            Report
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="ios-section">
            <h3 className="ios-section-header">Your {view} pen pals ({shownPals.length})</h3>
            {shownPals.length === 0 ? (
              <div className="card"><p className="ios-footnote settings-note">
                {view === "written" ? "No written pen pals yet. Add someone below, or try Swipe."
                  : "No digital pen pals yet. Add someone below, or try Swipe."}
              </p></div>
            ) : (
              <ul className="ios-list">
                {shownPals.map((pal) => {
                  const who = personRow(pal.userA === user.id ? pal.userB : pal.userA);
                  const c = contacts[idOf(pal)];
                  return (
                    <li key={idOf(pal)} className="ios-list-row">
                      {who.pic}
                      <div className="ios-list-text">
                        <div className="ios-list-title">
                          {who.name}
                          {who.verified && <VerifiedBadge kind="age" size={17} />}
                        </div>
                        <div className="ios-list-subtitle">{KIND_LABEL[pal.kind] || pal.kind}{who.sub ? ` · ${who.sub}` : ""}</div>
                        {isWritten(pal) && (
                          <div className={`last-message letter-line stage-${pal.lastLetter?.stage || "none"}`}>
                            {letterSummary(pal.lastLetter, user.id)}
                          </div>
                        )}
                        {!isWritten(pal) && pal.lastMessage && (
                          <div className="last-message">
                            {pal.lastMessage.from === user.id ? "You: " : ""}{pal.lastMessage.body}
                          </div>
                        )}
                        {!isWritten(pal) && c?.email && <a className="contact-line" href={`mailto:${c.email}`}>✉️ {c.email}</a>}
                        {!isWritten(pal) && c?.postal && <div className="contact-line">📮 {c.postal}</div>}
                        {isWritten(pal) && <div className="ios-list-subtitle">🛡️ Letters go via the Soul Space mailbox, so addresses stay private</div>}
                        {!isWritten(pal) && c && !c.email && !c.postal && (
                          <div className="ios-list-subtitle">
                            {user.ageGroup === "under18" ? "Contact details are hidden in teen safe mode" : "Contact details not shared yet"}
                          </div>
                        )}
                        <div className="pal-actions">
                          {isWritten(pal) ? (
                            <button type="button" className="message-btn letter-btn"
                              onClick={() => navigate(`/pals/${idOf(pal)}/letters`)}>
                              ✈️ Track letters
                            </button>
                          ) : (
                            <button type="button" className="message-btn" onClick={() => navigate(`/pals/${idOf(pal)}`)}>
                              💬 Message
                            </button>
                          )}
                          <button type="button" className="report-link" onClick={() => setReporting(who)}
                            aria-label={`Report ${who.name}`}>Report</button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {shownSent.length > 0 && (
            <section className="ios-section">
              <h3 className="ios-section-header">Sent ({shownSent.length})</h3>
              <ul className="ios-list">
                {shownSent.map((r) => {
                  const who = personRow(r.toUser);
                  return (
                    <li key={idOf(r)} className="ios-list-row">
                      {who.pic}
                      <div className="ios-list-text">
                        <div className="ios-list-title">{who.name}</div>
                        <div className="ios-list-subtitle">{KIND_LABEL[r.kind] || r.kind} · Waiting for reply</div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className="ios-section">
            <h3 className="ios-section-header">
              Find {view} pen pals {user.ageGroup === "under18" ? "(13–17 only)" : ""}
            </h3>
            {shownSuggested.length === 0 ? (
              <div className="card"><p className="ios-footnote settings-note">No one new to suggest right now.</p></div>
            ) : (
              <ul className="ios-list">
                {shownSuggested.map((p) => (
                  <li key={p.id} className="ios-list-row">
                    <ProfilePic photo={p.photo} avatar={p.avatar} size={40} label={p.displayName} />
                    <div className="ios-list-text">
                      <div className="ios-list-title">
                        {p.displayName}
                        {p.ageVerified && <VerifiedBadge kind="age" size={17} />}
                      </div>
                      <div className="ios-list-subtitle">@{p.username}{p.area?.label ? ` · ${p.area.label}` : ""}</div>
                      <Speaks langs={p.languages} mine={user.languages || []} />
                      {p.bio && <div className="request-message">{p.bio}</div>}
                    </div>
                    <button type="button" className="small-btn" disabled={busy === p.id} onClick={() => sendRequest(p, view)}
                      aria-label={`Add ${p.displayName} as a ${view} pen pal`}>
                      {busy === p.id ? "…" : "Add"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {view === "digital" && <WebPals user={user} />}

          <button type="button" className="wide-btn secondary-btn" onClick={load}>Refresh</button>
        </>
      )}

      {reporting && (
        <ReportSheet person={reporting} onClose={() => setReporting(null)} onDone={({ blocked }) => blocked && load()} />
      )}
    </div>
  );
};

export default Pals;
