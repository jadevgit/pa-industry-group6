// Shown to anonymous users where an account is needed
const MembersOnly = ({ icon = "🔒", title, text }) => (
  <div className="card members-only">
    <div className="members-only-icon" aria-hidden="true">{icon}</div>
    <h3>{title}</h3>
    <p>{text}</p>
    <button type="button" className="wide-btn" onClick={() => window.dispatchEvent(new Event("ada-open-signup"))}>
      Create a free account
    </button>
  </div>
);

export default MembersOnly;
