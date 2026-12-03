import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { STRIKES_BEFORE_BAN } from "../services/profanity";

// Pop-up when the swear filter stops a message
const ProfanityNotice = () => {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    const show = (e) => setInfo(e.detail || {});
    window.addEventListener("ada-profanity", show);
    return () => window.removeEventListener("ada-profanity", show);
  }, []);

  if (!info) return null;
  const { strike = 0, lastChance, banned } = info;

  return createPortal(
    <div className="sheet-backdrop warning-backdrop">
      <div className="report-sheet warning-sheet swear-sheet" role="alertdialog" aria-label="Message not sent">
        <div className="warning-icon" aria-hidden="true">{banned ? "⛔" : "🙊"}</div>
        <h3 className="report-title">Oops!</h3>
        <p className="warning-text">
          It's not nice to use such vulgar language. Please refrain from using it. Thank you.
        </p>
        {strike > 0 && (
          <div className={`strike-box ${lastChance ? "last" : ""} ${banned ? "banned" : ""}`} role="status">
            {banned ? (
              <>Strike {strike}: your account has been <strong>banned</strong>.</>
            ) : lastChance ? (
              <>Strike {strike} of {STRIKES_BEFORE_BAN}: this is your <strong>last chance</strong>.</>
            ) : (
              <>Strike number {strike}</>
            )}
            <span className="strike-dots" aria-hidden="true">
              {Array.from({ length: STRIKES_BEFORE_BAN }).map((_, i) => (
                <span key={i} className={i < strike ? "on" : ""} />
              ))}
            </span>
          </div>
        )}
        <p className="ios-footnote">Your message was not sent.</p>
        {!banned && (
          <button type="button" className="wide-btn" onClick={() => setInfo(null)}>OK, I understand</button>
        )}
      </div>
    </div>,
    document.querySelector(".ios-app") || document.body
  );
};

export default ProfanityNotice;
