import { useEffect, useRef, useState } from "react";
import { sendTyping, fetchTyping } from "../services/api";

// Discord-style "Sam is typing..." with three bouncing dots.
export const typingText = (people) => {
  const names = people.map((p) => p.name);
  if (names.length === 0) return "";
  if (names.length === 1) return <><strong>{names[0]}</strong> is typing</>;
  if (names.length === 2) return <><strong>{names[0]}</strong> and <strong>{names[1]}</strong> are typing</>;
  if (names.length === 3) return <><strong>{names[0]}</strong>, <strong>{names[1]}</strong> and <strong>{names[2]}</strong> are typing</>;
  return <>Several people are typing</>;
};

const TypingIndicator = ({ people }) => (
  <div className={`typing-line ${people.length ? "show" : ""}`} aria-live="polite">
    {people.length > 0 && (
      <>
        <span className="typing-dots" aria-hidden="true"><span /><span /><span /></span>
        <span className="typing-text">{typingText(people)}…</span>
      </>
    )}
  </div>
);

// Hook: tells others when *you* type, and checks who else is typing
export const useTyping = (room, enabled = true) => {
  const [people, setPeople] = useState([]);
  const lastPing = useRef(0);

  useEffect(() => {
    if (!enabled || !room) return undefined;
    let live = true;
    const check = () => fetchTyping(room).then((res) => live && setPeople(res.data)).catch(() => {});
    check();
    const t = setInterval(check, 1500);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [room, enabled]);

  // Call this on every keystroke; it only tells the server every 2 seconds
  const onType = (text) => {
    if (!enabled || !room || !text.trim()) return;
    const now = Date.now();
    if (now - lastPing.current < 2000) return;
    lastPing.current = now;
    sendTyping(room).catch(() => {});
  };
  const sent = () => {
    lastPing.current = 0;
  };

  return { people, onType, sent };
};

export default TypingIndicator;
