import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchPals, fetchUser, fetchMessages, sendMessage, errorMessage, idOf } from "../services/api";
import ProfilePic from "../Components/ProfilePic";
import VerifiedBadge from "../Components/VerifiedBadge";
import ReportSheet from "../Components/ReportSheet";
import AuthForm from "../Components/AuthForm";
import TypingIndicator, { useTyping } from "../Components/TypingIndicator";

// Easy one-tap messages (handy for anyone who finds typing fiddly)
const QUICK = ["Hello! 👋", "How are you today?", "What have you been up to?", "Speak soon! 😊"];
const POLL_MS = 2500;

const timeOf = (iso) =>
  iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";

const dayOf = (iso) => {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 864e5);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
};

// A live chat between two pen pals. New messages appear automatically.
const PalChat = () => {
  const { palId } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [pal, setPal] = useState(null);
  const [other, setOther] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [reporting, setReporting] = useState(false);
  const endRef = useRef(null);
  const typingNow = useTyping(palId, !!user);
  const countRef = useRef(0);

  // Who is this chat with?
  useEffect(() => {
    if (!user) return;
    fetchPals()
      .then(async (res) => {
        const found = res.data.find((p) => idOf(p) === palId);
        if (!found) {
          setError("This chat isn't available any more.");
          return;
        }
        setPal(found);
        const otherId = found.userA === user.id ? found.userB : found.userA;
        const u = await fetchUser(otherId);
        setOther(u.data);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [user, palId]);

  const load = useCallback(async () => {
    try {
      const res = await fetchMessages(palId);
      setMessages(res.data);
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [palId]);

  // Check for new messages every few seconds
  useEffect(() => {
    if (!user) return undefined;
    load();
    const t = setInterval(load, POLL_MS);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [user, load]);

  // Scroll down when something new arrives
  useEffect(() => {
    if (messages.length !== countRef.current) {
      countRef.current = messages.length;
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages.length]);

  const send = async (body) => {
    const clean = body.trim();
    if (!clean || sending) return;
    setSending(true);
    setText("");
    typingNow.sent();
    try {
      const res = await sendMessage(palId, clean);
      setMessages((m) => [...m, res.data]);
    } catch (err) {
      // Blocked by the swear filter: the pop-up explains, so clear the box
      if (err?.response?.data?.profanity) return;
      setText(clean);
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (authLoading) return <div className="text-center mt-2"><span className="loader" /></div>;
  if (!user) return <AuthForm />;

  const name = other?.displayName || "Pen pal";
  const last = messages[messages.length - 1];
  // Demo members "type" for a few seconds before they write back
  const typing = pal?.otherIsBot && last && last.from === user.id && Date.now() - new Date(last.createdAt).getTime() < 9000;
  const teen = user.ageGroup === "under18";

  let lastDay = "";

  return (
    <div className="chat-window pal-chat">
      <div className="chat-header">
        <button type="button" className="back-btn" onClick={() => navigate("/pals")} aria-label="Back to pals">‹</button>
        <ProfilePic photo={other?.photo} avatar={other?.avatar} size={44} label={name} />
        <div className="chat-header-text">
          <div className="chat-header-name">
            {name} {other?.ageVerified && <VerifiedBadge kind="age" size={16} />}
          </div>
          <div className="chat-header-status">
            <span className="status-dot" /> Pen pal{other?.area?.label ? ` · ${other.area.label}` : ""}
          </div>
        </div>
        {other && (
          <button type="button" className="report-link" onClick={() => setReporting(true)}>Report</button>
        )}
      </div>

      <div className="chat-messages" aria-live="polite">
        <div className="chat-system">
          {teen
            ? "🛡️ Stay safe: never share your address, school or phone number."
            : "Be kind, and never share bank details or passwords."}
        </div>
        {messages.length === 0 && <div className="chat-system">Say hello to {name}! 👋</div>}
        {messages.map((m) => {
          const mine = m.from === user.id;
          const day = dayOf(m.createdAt);
          const showDay = day !== lastDay;
          lastDay = day;
          return (
            <div key={idOf(m)}>
              {showDay && <div className="chat-day">{day}</div>}
              <div className={`bubble-row ${mine ? "mine" : "theirs"}`}>
                {!mine && <ProfilePic photo={other?.photo} avatar={other?.avatar} size={30} label={name} />}
                <div className={`bubble ${m.removedByAdmin ? "bubble-removed" : mine ? "bubble-me" : "bubble-them"}`}>
                  {m.removedByAdmin ? "🛡️ Message removed by the safety team" : m.body}
                  <span className="bubble-time">{timeOf(m.createdAt)}</span>
                </div>
              </div>
            </div>
          );
        })}
        {typing && (
          <div className="bubble-row theirs">
            <ProfilePic photo={other?.photo} avatar={other?.avatar} size={30} label={name} />
            <div className="bubble bubble-them typing" aria-label={`${name} is typing`}>
              <span /><span /><span />
            </div>
          </div>
        )}
        {error && <div className="alert error" role="alert">{error}</div>}
        <div ref={endRef} className="chat-end" />
      </div>

      <div className="chat-footer">
        <TypingIndicator people={typingNow.people} />
      <div className="quick-replies quick-row">
        {QUICK.map((q) => (
          <button key={q} type="button" className="quick-reply" disabled={sending} onClick={() => send(q)}>{q}</button>
        ))}
      </div>

      <form className="chat-input pal-input" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input value={text} onChange={(e) => { setText(e.target.value); typingNow.onType(e.target.value); }} placeholder={`Message ${name}…`}
          aria-label="Type a message" maxLength={1000} />
        <button type="submit" disabled={!text.trim() || sending} aria-label="Send">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path fill="currentColor" d="M3 20.5 21 12 3 3.5 3 10l12 2-12 2z" />
          </svg>
        </button>
      </form>
      </div>

      {reporting && other && (
        <ReportSheet
          person={{ id: other.id, name }}
          onClose={() => setReporting(false)}
          onDone={({ blocked }) => blocked && navigate("/pals")}
        />
      )}
    </div>
  );
};

export default PalChat;
