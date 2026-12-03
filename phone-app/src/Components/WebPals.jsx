import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { liveCircle, liveRespond, liveSendRequest, realId, refreshBridgeLanguages } from "../services/live";
import Speaks from "./Speaks";
import { errorMessage } from "../services/api";
import ProfilePic from "./ProfilePic";

const fromTag = (u) => (u?.fromPhone ? <span className="from-tag phone">📱 Phone</span> : <span className="from-tag web">💻 Website</span>);

// Pals and direct messages shared with the website (Nearby)
const WebPals = ({ user }) => {
  const navigate = useNavigate();
  const [circle, setCircle] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | offline
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const teen = user.ageGroup === "under18";

  const load = useCallback(async () => {
    try {
      const c = await liveCircle(user);
      setCircle(c);
      setState(c ? "ready" : "offline");
      setError("");
    } catch (err) {
      setState("offline");
      setError(errorMessage(err));
    }
  }, [user]);

  useEffect(() => {
    if (teen || user.isAnonymous) return undefined;
    refreshBridgeLanguages(user).catch(() => {}).finally(load);
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load, teen, user.isAnonymous]);

  const act = async (key, fn) => {
    setBusy(key);
    try { await fn(); await load(); } catch (err) { setError(errorMessage(err)); } finally { setBusy(""); }
  };

  return (
    <section className="ios-section web-pals">
      <h3 className="ios-section-header">💻 Website members</h3>
      {teen ? (
        <div className="card"><p className="ios-footnote settings-note">
          🛡️ To keep you safe, messaging people on the website is for over-18s. You can still read and post in shared forums.
        </p></div>
      ) : state === "loading" ? (
        <div className="card"><p className="ios-footnote settings-note">Connecting to the website…</p></div>
      ) : state === "offline" ? (
        <div className="card"><p className="ios-footnote settings-note">
          Can't reach the website right now, so only phone pen pals are shown.{error ? ` (${error})` : ""}
        </p></div>
      ) : (
        <>
          <p className="ios-footnote page-sub">
            People on the Nearby website who speak one of your languages. Messages here show on the website too.
          </p>
          {error && <div className="alert error" role="alert">{error}</div>}
          <ul className="ios-list">
            {circle.incoming.map((r) => (
              <li key={r.id || r._id} className="ios-list-row request-row">
                <ProfilePic avatar={r.other.avatar} size={40} label={r.other.displayName} />
                <div className="ios-list-text">
                  <div className="ios-list-title">{r.other.displayName} {fromTag(r.other)}</div>
                  <div className="ios-list-subtitle">Wants to chat with you</div>
                  {r.message && <div className="request-message">“{r.message}”</div>}
                  <div className="request-actions">
                    <button type="button" disabled={busy === r.id} onClick={() => act(r.id, () => liveRespond(user, r.id, "accepted"))}>Accept</button>
                    <button type="button" className="secondary-btn" disabled={busy === r.id} onClick={() => act(r.id, () => liveRespond(user, r.id, "declined"))}>Decline</button>
                  </div>
                </div>
              </li>
            ))}
            {circle.pals.map((p) => (
              <li key={p.id || p._id} className="ios-list-row">
                <ProfilePic avatar={p.other.avatar} size={40} label={p.other.displayName} />
                <div className="ios-list-text">
                  <div className="ios-list-title">{p.other.displayName} {fromTag(p.other)}</div>
                  <div className="last-message">
                    {p.lastMessage ? `${p.lastMessage.senderId === circle.meLive ? "You: " : ""}${p.lastMessage.body}` : "Say hello!"}
                  </div>
                  <div className="pal-actions">
                    <button type="button" className="message-btn" onClick={() => navigate(`/pals/web/${realId(p.other.id)}`)}>💬 Message</button>
                  </div>
                </div>
              </li>
            ))}
            {circle.sent.map((r) => (
              <li key={r.id || r._id} className="ios-list-row">
                <ProfilePic avatar={r.other.avatar} size={40} label={r.other.displayName} />
                <div className="ios-list-text">
                  <div className="ios-list-title">{r.other.displayName} {fromTag(r.other)}</div>
                  <div className="ios-list-subtitle">Request sent · waiting for them to accept</div>
                </div>
              </li>
            ))}
            {circle.incoming.length + circle.pals.length + circle.sent.length === 0 && (
              <li className="ios-list-row"><div className="ios-list-text"><div className="ios-list-subtitle">
                {circle.people.length ? "No website pals yet. Add someone below." : "No website members share your languages yet. They'll show here once they add \"Speaks …\" to their profile on the website."}
              </div></div></li>
            )}
          </ul>
          {circle.people.length > 0 && (
            <>
              <h3 className="ios-section-header">Find people on the website</h3>
              <ul className="ios-list">
                {circle.people.slice(0, 8).map((p) => (
                  <li key={p.id} className="ios-list-row">
                    <ProfilePic avatar={p.avatar} size={40} label={p.displayName} />
                    <div className="ios-list-text">
                      <div className="ios-list-title">{p.displayName} {fromTag(p)}</div>
                      <div className="ios-list-subtitle">{[p.area?.city || p.area?.label?.split(",")[0], (p.interests || []).slice(0, 2).join(", ")].filter(Boolean).join(" · ") || "Nearby member"}</div>
                      <Speaks langs={p.languages} mine={user.languages || []} />
                    </div>
                    <button type="button" className="small-btn" disabled={busy === p.id}
                      onClick={() => act(p.id, () => liveSendRequest(user, p.id, `Hi! I'm ${user.displayName} on the Soul Space phone app. Fancy a chat?`))}
                      aria-label={`Add ${p.displayName}`}>{busy === p.id ? "…" : "Add"}</button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
};

export default WebPals;
