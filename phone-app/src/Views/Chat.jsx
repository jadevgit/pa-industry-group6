import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthForm from "../Components/AuthForm";
import ProfilePic from "../Components/ProfilePic";
import professionals, { findProfessional } from "../data/professionals";
import { loadChats, addMessage, greeting, autoReply } from "../services/chats";
import VerifiedBadge from "../Components/VerifiedBadge";
import { checkText } from "../services/api";

const QUICK_REPLIES = [
  "I just want someone to talk to",
  "I've been feeling lonely lately",
  "Can we book a call?",
];

const timeOf = (iso) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

// One conversation, like an online live-chat window
const Conversation = ({ pro, user }) => {
  const navigate = useNavigate();
  const [chat, setChat] = useState(() => loadChats(user)[pro.id] || { messages: [] });
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef(null);
  const timers = useRef([]);

  const refresh = (chats) => setChat(chats[pro.id] || { messages: [] });

  // The professional "types" then replies
  const replyLater = (message, delay = 1800) => {
    setTyping(true);
    timers.current.push(
      setTimeout(() => {
        setTyping(false);
        refresh(addMessage(user, pro.id, "pro", message));
      }, delay)
    );
  };

  // First time: send the chat request and get a greeting
  useEffect(() => {
    const stored = loadChats(user)[pro.id]?.messages || [];
    if (stored.length === 0) {
      refresh(addMessage(user, pro.id, "system", `Chat request sent to ${pro.name}`));
    }
    if (!stored.some((m) => m.from === "pro")) {
      replyLater(greeting(pro, user), 2200);
    }
    const t = timers.current;
    return () => t.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chat.messages.length, typing]);

  const send = async (message) => {
    const clean = message.trim();
    if (!clean) return;
    // Swear filter (shows the "Oops" pop-up and stops the message)
    try {
      await checkText(clean, `Chat with ${pro.name}`);
    } catch {
      return;
    }
    setText("");
    refresh(addMessage(user, pro.id, "me", clean));
    const replies = chat.messages.filter((m) => m.from === "pro").length;
    if (replies > 0 && replies < 4) replyLater(autoReply(replies - 1));
  };

  const mineCount = chat.messages.filter((m) => m.from === "me").length;

  return (
    <div className="chat-window pal-chat">
      <div className="chat-header">
        <button type="button" className="back-btn" onClick={() => navigate("/chat")} aria-label="Back to messages">‹</button>
        <ProfilePic avatar={pro.avatar} size={40} label={pro.name} />
        <div className="chat-header-text">
          <div className="chat-header-name">
            {pro.name} {pro.dbsChecked && <VerifiedBadge kind="dbs" size={16} />}
          </div>
          <div className="chat-header-status"><span className="status-dot" /> {pro.title} · usually replies within a day</div>
        </div>
      </div>

      <div className="chat-messages" aria-live="polite">
        {chat.messages.map((m, i) =>
          m.from === "system" ? (
            <div key={i} className="chat-system">{m.text} · {timeOf(m.at)}</div>
          ) : (
            <div key={i} className={`bubble-row ${m.from === "me" ? "mine" : "theirs"}`}>
              {m.from === "pro" && <ProfilePic avatar={pro.avatar} size={28} label={pro.name} />}
              <div className={`bubble ${m.from === "me" ? "bubble-me" : "bubble-them"}`}>
                {m.text}
                <span className="bubble-time">{timeOf(m.at)}</span>
              </div>
            </div>
          )
        )}
        {typing && (
          <div className="bubble-row theirs">
            <ProfilePic avatar={pro.avatar} size={28} label={pro.name} />
            <div className="bubble bubble-them typing" aria-label={`${pro.name} is typing`}>
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={endRef} className="chat-end" />
      </div>

      <div className="chat-footer">
      {mineCount === 0 && !typing && (
        <div className="quick-replies quick-row">
          {QUICK_REPLIES.map((q) => (
            <button key={q} type="button" className="quick-reply" onClick={() => send(q)}>{q}</button>
          ))}
        </div>
      )}

      <form className="chat-input pal-input" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…"
          aria-label="Type a message" maxLength={1000} />
        <button type="submit" disabled={!text.trim()} aria-label="Send">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path fill="currentColor" d="M3 20.5 21 12 3 3.5 3 10l12 2-12 2z" />
          </svg>
        </button>
      </form>
      </div>
    </div>
  );
};

// Chat tab: your conversations, or one conversation if ?with=<id>
const Chat = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, loading } = useAuth();
  const pro = findProfessional(params.get("with"));

  if (loading) return <div className="text-center mt-2"><span className="loader" /></div>;
  if (!user) {
    return <AuthForm title="Chat" subtitle={pro ? `Log in to send ${pro.name} a chat request.` : "Log in to message professionals."} />;
  }
  const isTeen = user.ageGroup === "under18" || !!user.isAnonymous;
  if (pro && isTeen && !pro.dbsChecked) {
    return (
      <div className="card">
        <p className="no-margin">For your safety, you can only message professionals with the blue DBS-checked tick.</p>
        <button type="button" className="wide-btn" onClick={() => navigate("/call")}>Find a DBS-checked professional</button>
      </div>
    );
  }
  if (pro) return <Conversation key={pro.id} pro={pro} user={user} />;

  const chats = loadChats(user);
  const list = professionals
    .filter((p) => chats[p.id]?.messages?.length && (!isTeen || p.dbsChecked))
    .map((p) => ({ pro: p, last: chats[p.id].messages[chats[p.id].messages.length - 1] }))
    .sort((a, b) => (a.last.at < b.last.at ? 1 : -1));

  return (
    <div>
      <h1>Messages</h1>
      {list.length === 0 ? (
        <div className="card">
          <p className="no-margin">No chats yet. Find a professional on the Call map and send them a chat request.</p>
          <button type="button" className="wide-btn" onClick={() => navigate("/call")}>Open the map</button>
        </div>
      ) : (
        <ul className="ios-list">
          {list.map(({ pro: p, last }) => (
            <li key={p.id} className="ios-list-row tappable" role="button" tabIndex={0}
              onClick={() => navigate(`/chat?with=${p.id}`)}
              onKeyDown={(e) => e.key === "Enter" && navigate(`/chat?with=${p.id}`)}>
              <ProfilePic avatar={p.avatar} size={48} label={p.name} />
              <div className="ios-list-text">
                <div className="ios-list-title">{p.name}</div>
                <div className="ios-list-subtitle">{last.from === "me" ? "You: " : ""}{last.text}</div>
              </div>
              <span className="ios-list-subtitle">{timeOf(last.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Chat;
