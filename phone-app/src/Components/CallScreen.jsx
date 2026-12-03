import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { startRinging } from "../services/ringtone";

const RING_SECONDS = 25; // how long it rings before going to voicemail
const VOICEMAIL_SECONDS = 4; // how long "Voicemail" shows before hanging up

// Icons for the call buttons (iOS 27 style)
const ICONS = {
  speaker: (
    <>
      <path fill="currentColor" d="M3 9.5h3.5L11 5.5v13l-4.5-4H3z" />
      <path d="M14.5 9a4 4 0 0 1 0 6M17 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  facetime: (
    <path fill="currentColor" d="M3 8a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm14 2.5 4-2.5v8l-4-2.5z" />
  ),
  mute: (
    <>
      <path fill="currentColor" d="M12 3.5a2.8 2.8 0 0 1 2.8 2.8v5.4a2.8 2.8 0 0 1-5.6 0V6.3A2.8 2.8 0 0 1 12 3.5z" />
      <path d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M4.5 4.5l15 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  more: (
    <g fill="currentColor">
      <circle cx="6" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="18" cy="12" r="1.8" />
    </g>
  ),
  keypad: (
    <g fill="currentColor">
      {[7, 12, 17].flatMap((x) => [6, 11, 16].map((y) => <rect key={`${x}-${y}`} x={x - 1.8} y={y - 1.8} width="3.6" height="3.6" rx="1" />))}
    </g>
  ),
};

const CallButton = ({ id, label, on, onClick }) => (
  <div className="cbtn-wrap">
    <button type="button" className={`cbtn ${on ? "on" : ""}`} onClick={onClick} aria-pressed={on} aria-label={label}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">{ICONS[id]}</svg>
    </button>
    <span className="cbtn-label">{label}</span>
  </div>
);

// Full-screen "Calling..." screen in the iOS 27 style. Always ends unanswered (demo).
const CallScreen = ({ pro, onEnded }) => {
  const [stage, setStage] = useState("calling"); // calling -> ringing -> voicemail -> ended
  const [on, setOn] = useState({ speaker: false, mute: false });
  const stopSound = useRef(null);
  const ended = useRef(false);

  const finish = () => {
    if (ended.current) return;
    ended.current = true;
    if (stopSound.current) stopSound.current();
    setStage("ended");
    setTimeout(onEnded, 1200);
  };

  useEffect(() => {
    const timers = [
      setTimeout(() => {
        setStage("ringing");
        stopSound.current = startRinging();
      }, 1200),
      setTimeout(() => {
        if (stopSound.current) stopSound.current();
        setStage("voicemail");
      }, (1.2 + RING_SECONDS) * 1000),
      setTimeout(finish, (1.2 + RING_SECONDS + VOICEMAIL_SECONDS) * 1000),
    ];
    return () => {
      timers.forEach(clearTimeout);
      if (stopSound.current) stopSound.current();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const status = { calling: "Calling…", ringing: "Calling…", voicemail: "Voicemail…", ended: "Call Ended" }[stage];
  const toggle = (k) => setOn((o) => ({ ...o, [k]: !o[k] }));
  const host = document.querySelector(".ios-app") || document.body;

  return createPortal(
    <div className={`call-screen ${stage === "ended" ? "is-ended" : ""}`} role="dialog" aria-label={`Calling ${pro.name}`}>
      <div className="call-top">
        <div className="call-status">{status}</div>
        <div className="call-name">{pro.name}</div>
      </div>

      <div className="call-controls">
        <div className="call-row">
          <CallButton id="speaker" label="Speaker" on={on.speaker} onClick={() => toggle("speaker")} />
          <CallButton id="facetime" label="FaceTime" />
          <CallButton id="mute" label="Mute" on={on.mute} onClick={() => toggle("mute")} />
        </div>
        <div className="call-row">
          <CallButton id="more" label="More" />
          <div className="cbtn-wrap">
            <button type="button" className="end-call" onClick={finish} disabled={stage === "ended"} aria-label="End call">
              <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                <path fill="#fff" d="M12 9.2c-2.7 0-5.2.6-7.4 1.8-.6.3-.9 1-.8 1.6l.3 2c.1.6.7 1 1.3.9l3-.5c.5-.1.9-.5.9-1v-1.5c1.8-.5 3.6-.5 5.4 0V14c0 .5.4.9.9 1l3 .5c.6.1 1.2-.3 1.3-.9l.3-2c.1-.6-.2-1.3-.8-1.6A15.8 15.8 0 0 0 12 9.2z" />
              </svg>
            </button>
            <span className="cbtn-label">End</span>
          </div>
          <CallButton id="keypad" label="Keypad" />
        </div>
      </div>
    </div>,
    host
  );
};

export default CallScreen;
