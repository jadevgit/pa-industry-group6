import { useState } from "react";
import { createPortal } from "react-dom";
import { reportUser, errorMessage } from "../services/api";

const REASONS = [
  { id: "inappropriate", label: "Inappropriate or upsetting messages" },
  { id: "personal_info", label: "Asking for personal details or photos" },
  { id: "age", label: "They seem older or younger than they say" },
  { id: "bullying", label: "Bullying or harassment" },
  { id: "spam", label: "Spam or a fake account" },
  { id: "other", label: "Something else" },
];

// Bottom sheet to report someone (and optionally block them)
const ReportSheet = ({ person, onClose, onDone }) => {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [block, setBlock] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!reason) {
      setError("Please choose a reason.");
      return;
    }
    setSending(true);
    setError("");
    try {
      await reportUser({ targetUserId: person.id, reason, details: details.trim(), context: "pals", block });
      setSent(true);
      onDone && onDone({ blocked: block });
    } catch (err) {
      setError(
        err?.response?.status === 404 || err?.response?.status === 405
          ? "Reporting will work once the website's backend is updated."
          : errorMessage(err)
      );
    } finally {
      setSending(false);
    }
  };

  const host = document.querySelector(".ios-app") || document.body;

  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="report-sheet" role="dialog" aria-label={`Report ${person.name}`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        {sent ? (
          <div className="report-done">
            <div className="report-done-icon">✓</div>
            <h3>Thanks for telling us</h3>
            <p className="ios-footnote">
              Our team will look at your report{block ? `, and ${person.name} can no longer contact you` : ""}.
              If you ever feel unsafe, talk to someone you trust. In an emergency call 999.
            </p>
            <button type="button" className="wide-btn" onClick={onClose}>Done</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h3 className="report-title">Report {person.name}</h3>
            <p className="ios-footnote no-margin">They won't be told who reported them.</p>
            <ul className="ios-list report-reasons" role="radiogroup">
              {REASONS.map((r) => (
                <li key={r.id} className="ios-list-row tappable" role="radio" aria-checked={reason === r.id}
                  tabIndex={0} onClick={() => setReason(r.id)} onKeyDown={(e) => e.key === "Enter" && setReason(r.id)}>
                  <span className="ios-list-text">{r.label}</span>
                  {reason === r.id && <span className="tick" aria-hidden="true">✓</span>}
                </li>
              ))}
            </ul>
            <textarea className="report-details" value={details} onChange={(e) => setDetails(e.target.value)}
              placeholder="Anything else we should know? (optional)" rows={2} maxLength={1000}
              aria-label="More details" />
            <label className="report-block">
              <input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} />
              Also block {person.name}
            </label>
            {error && <div className="alert error" role="alert">{error}</div>}
            <button type="submit" className="report-submit" disabled={sending}>
              {sending ? "Sending…" : "Send report"}
            </button>
            <button type="button" className="plain-btn" onClick={onClose}>Cancel</button>
          </form>
        )}
      </div>
    </div>,
    host
  );
};

export default ReportSheet;
