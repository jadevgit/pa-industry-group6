import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../context/AuthContext";
import { fetchPosts, createPost, deletePost, banUser, unbanUser, errorMessage, idOf } from "../services/api";
import ProfilePic from "../Components/ProfilePic";
import TypingIndicator, { useTyping } from "../Components/TypingIndicator";

export const GROUP_CHAT_ID = "forum-ada";
const POLL_MS = 2500;
const QUICK = ["Hi everyone! 👋", "This app is great 😊", "Where's everyone from?", "😂😂"];

const timeOf = (iso) =>
  iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";

// "Ada Group Chat": one big live chat for everyone testing the app.
// The safety team (admin) can tap anyone's name to ban them.
const GroupChat = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState(null); // message whose sender the admin tapped
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  const countRef = useRef(0);
  const isAdmin = !!user?.isAdmin;
  const allowed = !!(user?.isAdaGuest || user?.isAdmin);
  const typing = useTyping(GROUP_CHAT_ID, allowed);

  const load = useCallback(async () => {
    try {
      const res = await fetchPosts(GROUP_CHAT_ID);
      // Oldest at the top, like a chat
      setPosts([...res.data].sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1)));
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    if (!allowed) return undefined;
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load, allowed]);

  useEffect(() => {
    if (posts.length !== countRef.current) {
      countRef.current = posts.length;
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [posts.length]);

  const send = async (body) => {
    const clean = body.trim();
    if (!clean || sending) return;
    setSending(true);
    setText("");
    typing.sent();
    try {
      await createPost(GROUP_CHAT_ID, clean);
      await load();
    } catch (err) {
      // Blocked by the swear filter: the pop-up explains, so clear the box
      if (err?.response?.data?.profanity) return;
      setText(clean);
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const moderate = async (action) => {
    if (!picked) return;
    setBusy(true);
    try {
      if (action === "delete") await deletePost(idOf(picked));
      else if (action === "ban") await banUser(picked.authorId, "Broke the group chat rules");
      else await unbanUser(picked.authorId);
      setPicked(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const people = new Set(posts.map((p) => p.authorId)).size;

  // Only people who used "Log in as Ada" (and the safety team) can come in
  if (!allowed) {
    return (
      <div className="card members-only">
        <div className="members-only-icon" aria-hidden="true">🔒</div>
        <h3>Ada Group Chat is for Ada members</h3>
        <p>This live chat is only for people who joined with <strong>Log in as Ada</strong>.</p>
      </div>
    );
  }

  return (
    <div className="chat-window pal-chat group-chat">
      <div className="chat-header">
        <span className="group-avatar" aria-hidden="true">💬</span>
        <div className="chat-header-text">
          <div className="chat-header-name">Ada Group Chat</div>
          <div className="chat-header-status">
            <span className="status-dot" /> {people} {people === 1 ? "person" : "people"} · live
          </div>
        </div>
        {isAdmin && <span className="admin-chip">🛡️ Safety team</span>}
      </div>

      <div className="chat-messages" aria-live="polite">
        <div className="chat-system">
          {isAdmin
            ? "Tap someone's name to ban them."
            : "Be kind. The safety team can see this chat."}
          {isAdmin && " Tap a message to delete it."}
        </div>
        {posts.map((p, i) => {
          const mine = p.authorId === user?.id;
          const prev = posts[i - 1];
          const showName = !mine && (!prev || prev.authorId !== p.authorId);
          return (
            <div key={idOf(p)} className={`bubble-row ${mine ? "mine" : "theirs"} ${p.authorBanned ? "is-banned" : ""}`}>
              {!mine && (
                showName
                  ? <ProfilePic photo={p.authorPhoto} avatar={p.authorAvatar} size={30} label={p.authorName} />
                  : <span className="avatar-spacer" />
              )}
              <div className="bubble-stack">
                {showName && (
                  <button type="button" className={`sender-name ${isAdmin && !p.authorIsAdmin ? "can-ban" : ""}`}
                    disabled={!isAdmin || p.authorIsAdmin} onClick={() => setPicked(p)}
                    aria-label={isAdmin ? `${p.authorName}: options` : p.authorName}>
                    {p.authorIsAdmin ? "🛡️ " : ""}{p.authorName}
                    {p.authorBanned && <span className="banned-tag">Banned</span>}
                  </button>
                )}
                {p.removedByAdmin ? (
                  <div className="bubble bubble-removed">
                    🛡️ Message removed by the safety team
                    <span className="bubble-time">{timeOf(p.createdAt)}</span>
                  </div>
                ) : (
                  <div className={`bubble ${mine ? "bubble-me" : p.authorIsAdmin ? "bubble-admin" : "bubble-them"} ${isAdmin && !mine ? "admin-tappable" : ""}`}
                    role={isAdmin && !mine ? "button" : undefined} tabIndex={isAdmin && !mine ? 0 : undefined}
                    onClick={isAdmin && !mine ? () => setPicked(p) : undefined}
                    onKeyDown={isAdmin && !mine ? (e) => e.key === "Enter" && setPicked(p) : undefined}>
                    {p.body}
                    <span className="bubble-time">{timeOf(p.createdAt)}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {error && <div className="alert error" role="alert">{error}</div>}
        <div ref={endRef} className="chat-end" />
      </div>

      <div className="chat-footer">
        <TypingIndicator people={typing.people} />
        <div className="quick-replies quick-row">
          {QUICK.map((q) => (
            <button key={q} type="button" className="quick-reply" disabled={sending} onClick={() => send(q)}>{q}</button>
          ))}
        </div>
        <form className="chat-input pal-input" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <input value={text} onChange={(e) => { setText(e.target.value); typing.onType(e.target.value); }} placeholder="Message everyone…"
            aria-label="Type a message" maxLength={1000} />
          <button type="submit" disabled={!text.trim() || sending} aria-label="Send">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path fill="currentColor" d="M3 20.5 21 12 3 3.5 3 10l12 2-12 2z" />
            </svg>
          </button>
        </form>
      </div>

      {/* Admin: action sheet for the tapped person */}
      {picked && createPortal(
        <div className="sheet-backdrop" onClick={() => setPicked(null)}>
          <div className="report-sheet ban-sheet" role="dialog" aria-label={`Options for ${picked.authorName}`}
            onClick={(e) => e.stopPropagation()}>
            <ProfilePic photo={picked.authorPhoto} avatar={picked.authorAvatar} size={64} label={picked.authorName} />
            <h3 className="report-title">{picked.authorName}</h3>
            <p className="ios-footnote">@{picked.authorUsername}{picked.authorIsAdaGuest ? " · Ada guest" : ""}</p>
            {picked.body && <p className="ban-quote">“{picked.body}”</p>}
            {!picked.removedByAdmin && (
              <button type="button" className="wide-btn action-delete" disabled={busy} onClick={() => moderate("delete")}>
                🗑 Delete this message
              </button>
            )}
            {picked.authorIsAdmin ? null : picked.authorBanned ? (
              <button type="button" className="wide-btn secondary-btn" disabled={busy} onClick={() => moderate("unban")}>
                Lift the ban
              </button>
            ) : (
              <button type="button" className="wide-btn action-ban" disabled={busy} onClick={() => moderate("ban")}>
                ⛔ {busy ? "Please wait…" : `Ban ${picked.authorName}`}
              </button>
            )}
            <button type="button" className="link-btn" onClick={() => setPicked(null)}>Cancel</button>
          </div>
        </div>,
        document.querySelector(".ios-app") || document.body
      )}
    </div>
  );
};

export default GroupChat;
