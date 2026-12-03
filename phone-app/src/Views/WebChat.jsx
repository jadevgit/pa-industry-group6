import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { liveMessages, liveSend, liveUser } from "../services/live";
import { checkText, errorMessage } from "../services/api";
import ProfilePic from "../Components/ProfilePic";
import AuthForm from "../Components/AuthForm";

const QUICK = ["Hello! 👋", "How are you today?", "What have you been up to?", "Speak soon! 😊"];
const timeOf = (iso) => (iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "");

// A direct-message chat with someone on the website. Shared with the website,
// so whatever they type there shows up here within a few seconds.
const WebChat = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [other, setOther] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);
  const countRef = useRef(0);

  useEffect(() => { liveUser(userId).then(setOther); }, [userId]);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setMessages(await liveMessages(user, userId));
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [user, userId]);

  useEffect(() => {
    if (!user) return undefined;
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [user, load]);

  useEffect(() => {
    if (messages.length !== countRef.current) {
      countRef.current = messages.length;
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages]);

  const send = async (body) => {
    const t = String(body || "").trim();
    if (!t || sending) return;
    setSending(true);
    try {
      await checkText(t, "Website message"); // swear filter + strikes
      await liveSend(user, userId, t);
      setText("");
      await load();
    } catch (err) {
      if (!err?.response?.data?.profanity) setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (authLoading) return <div className="text-center mt-2"><span className="loader" /></div>;
  if (!user) return <AuthForm title="Messages" subtitle="Log in to chat." />;
  const name = other?.displayName || "Website member";

  return (
    <div className="chat-window pal-chat">
      <div className="chat-header">
        <button type="button" className="back-btn" onClick={() => navigate("/pals")} aria-label="Back to pals">‹</button>
        <ProfilePic avatar={other?.avatar} size={44} label={name} />
        <div className="chat-header-text">
          <div className="chat-header-name">{name}</div>
          <div className="chat-header-status">{other?.fromPhone ? "📱 Phone app" : "💻 On the Nearby website"}</div>
        </div>
      </div>
      <div className="chat-messages" aria-live="polite">
        <div className="chat-system">🌐 This chat is shared with the website. Messages disappear after 7 days. Never share bank details.</div>
        {error && <div className="alert error" role="alert">{error}</div>}
        {messages.length === 0 && !error && <div className="chat-system">Say hello to {name}! 👋</div>}
        {messages.map((m) => (
          <div key={m._id} className={`bubble-row ${m.mine ? "mine" : "theirs"}`}>
            {!m.mine && <ProfilePic avatar={other?.avatar} size={30} label={name} />}
            <div className={`bubble ${m.mine ? "bubble-me" : "bubble-them"}`}>
              {m.body}
              <span className="bubble-time">{timeOf(m.createdAt)}</span>
            </div>
          </div>
        ))}
        <div ref={endRef} className="chat-end" />
      </div>
      <div className="chat-footer">
        <div className="quick-replies quick-row">
          {QUICK.map((q) => <button key={q} type="button" className="quick-reply" onClick={() => send(q)} disabled={sending}>{q}</button>)}
        </div>
        <form className="chat-input pal-input" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${name}…`} maxLength={1000} aria-label="Type a message" />
          <button type="submit" disabled={sending || !text.trim()} aria-label="Send">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M3 20.5 21 12 3 3.5 3 10l12 2-12 2z" /></svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default WebChat;
