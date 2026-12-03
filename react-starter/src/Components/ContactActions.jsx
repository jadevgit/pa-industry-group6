import { Link } from "react-router-dom";
import { allowsDm, allowsPalRequests } from "../utils/contactSettings";

// One source of truth for the Connect/DM decision. Used by the map hover card,
// the list cards, and the expanded profile so their labels and actions match.
const ContactActions = ({
  user,
  currentUser,
  isPal = false,
  pending = false,
  sending = false,
  onConnect,
  compact = false,
}) => {
  if (!user?.id) return null;

  const name = user.displayName || user.username || "this member";
  const sizeClass = compact ? " map-hover-btn" : "";
  const canDm =
    isPal && allowsDm(currentUser?.contact) && allowsDm(user?.contact);
  const acceptsRequests = allowsPalRequests(user?.contact);

  if (canDm) {
    return (
      <Link
        to={`/messages/${encodeURIComponent(user.id)}`}
        className={`button button--primary${sizeClass}`}
        aria-label={`Direct message ${name}`}
      >
        Message
      </Link>
    );
  }

  if (pending) {
    return (
      <button
        type="button"
        className={`button button--secondary${sizeClass}`}
        aria-label={`Request sent to ${name}`}
        disabled
        title="Waiting for this member to respond"
      >
        Request sent
      </button>
    );
  }

  if (isPal) {
    return (
      <Link
        to="/pals"
        className={`button button--secondary${sizeClass}`}
        aria-label={`View ${name} in Pals`}
      >
        View in Pals
      </Link>
    );
  }

  if (!onConnect || !acceptsRequests) return null;

  return (
    <button
      type="button"
      className={`button button--secondary${sizeClass}`}
      onClick={() => onConnect(user)}
      disabled={sending}
      aria-label={`Connect with ${name}`}
    >
      {sending ? "Sending…" : "Connect"}
    </button>
  );
};

export default ContactActions;
