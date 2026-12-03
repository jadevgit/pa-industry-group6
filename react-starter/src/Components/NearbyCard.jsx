import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import ContactActions from "./ContactActions";
import Icon from "./Icon";

const humanise = (value) =>
  String(value || "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const CONTACT_LABELS = {
  forum_only: "Forum only",
  direct_message: "Direct messages",
  penpal: "Pen pal",
  email_pal: "Email pal",
};

const NearbyCard = ({
  user,
  currentUser,
  isPal = false,
  pending = false,
  sending = false,
  onConnect,
}) => {
  const name = user.displayName || user.username || "Soul Space member";
  const area = user.area?.label || user.geo?.label || "Area not shared";
  const needs = (user.needs || []).slice(0, 4);
  const interests = (user.interests || []).slice(0, 5);

  const profilePath = user.id ? `/users/${encodeURIComponent(user.id)}` : null;
  const contactLabel =
    user.contact?.mode === "direct_message" && user.contact?.allowDm === false
      ? "Pal requests"
      : CONTACT_LABELS[user.contact?.mode] ||
        humanise(user.contact?.mode) ||
        "Forum only";

  return (
    <article className="nearby-card">
      <div className="nearby-card-head">
        {profilePath ? (
          <Link to={profilePath} className="avatar-link" aria-label={`View ${name}'s profile`}>
            <Avatar config={user.avatar} size={36} label={`${name} avatar`} />
          </Link>
        ) : (
          <Avatar config={user.avatar} size={36} label={`${name} avatar`} />
        )}
        <div className="nearby-card-id">
          <h3>{profilePath ? <Link to={profilePath}>{name}</Link> : name}</h3>
          {user.username && <p className="nearby-handle">@{user.username}</p>}
        </div>
        <span className="contact-mode">
          {contactLabel}
        </span>
      </div>

      <p className="rough-area nearby-area">
        <Icon name="pin" size={14} />
        {area}
      </p>

      {needs.length > 0 && (
        <div className="chips" aria-label="Looking for">
          {needs.map((need) => (
            <span key={need} className="chip chip-need">{humanise(need)}</span>
          ))}
        </div>
      )}

      {interests.length > 0 && (
        <div className="chips" aria-label="Interests">
          {interests.map((interest) => (
            <span key={interest} className="chip">{interest}</span>
          ))}
        </div>
      )}

      <div className="card-actions">
        <ContactActions
          user={user}
          currentUser={currentUser}
          isPal={isPal}
          pending={pending}
          sending={sending}
          onConnect={onConnect}
        />
      </div>
    </article>
  );
};

export default NearbyCard;
