import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import Button from "./Button";
import EmptyState from "./EmptyState";
import Icon from "./Icon";

const KIND_LABELS = {
  direct_message: "Direct message",
  penpal: "Pen pal",
  email_pal: "Email pal",
};

const nameOf = (person) => person?.displayName || person?.username || "Soul Space member";

const PalCard = ({ person, kind, pose, children }) => {
  const name = nameOf(person);
  const profilePath = person?.id ? `/users/${encodeURIComponent(person.id)}` : null;

  return (
    <article className="pal-card">
      {profilePath ? (
        <Link to={profilePath} className="avatar-link" aria-label={`View ${name}'s profile`}>
          <Avatar config={person?.avatar} size={36} pose={pose} label={`${name} avatar`} />
        </Link>
      ) : (
        <Avatar config={person?.avatar} size={36} pose={pose} label={`${name} avatar`} />
      )}
      <div className="pal-card-body">
        <div className="pal-card-head">
          <strong>{profilePath ? <Link to={profilePath}>{name}</Link> : name}</strong>
          <span className="kind-pill">{KIND_LABELS[kind] || "Pal"}</span>
        </div>
        <p className="rough-area">
          <Icon name="pin" size={14} />
          {person?.area?.label || "Area not shared"}
        </p>
        {children}
      </div>
    </article>
  );
};

const PalList = ({
  requests,
  pals,
  people,
  contacts,
  threads = {},
  activeChatId = "",
  onSelectChat,
  currentUserId,
  onRespond,
  busyId,
}) => {
  const pending = requests.filter((request) => request.status === "pending");
  const incoming = pending.filter((request) => request.toUser === currentUserId);
  const outgoing = pending.filter((request) => request.fromUser === currentUserId);

  return (
    <div className="pal-columns">
      <section className="pal-section">
        <div className="section-head">
          <h2>Incoming requests</h2>
          <span className="count-pill">{incoming.length}</span>
        </div>

        {incoming.length === 0 ? (
          <p className="empty">No pending requests.</p>
        ) : (
          <div className="pal-list">
            {incoming.map((request) => {
              const id = request.id || request._id;
              const person = people[request.fromUser];
              return (
                <PalCard key={id} person={person} kind={request.kind} pose="wave">
                  {request.message && <p className="pal-message">“{request.message}”</p>}
                  <div className="pal-actions">
                    <Button
                      onClick={() => onRespond(request, "accepted")}
                      disabled={busyId === id}
                    >
                      {busyId === id ? "Accepting…" : "Accept"}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => onRespond(request, "declined")}
                      disabled={busyId === id}
                    >
                      Decline
                    </Button>
                  </div>
                </PalCard>
              );
            })}
          </div>
        )}
      </section>

      {outgoing.length > 0 && (
        <section className="pal-section">
          <div className="section-head">
            <h2>Sent requests</h2>
            <span className="count-pill">{outgoing.length}</span>
          </div>
          <div className="pal-list">
            {outgoing.map((request) => (
              <PalCard
                key={request.id || request._id}
                person={people[request.toUser]}
                kind={request.kind}
              >
                <p className="form-note">Waiting for a reply.</p>
              </PalCard>
            ))}
          </div>
        </section>
      )}

      <section className="pal-section">
        <div className="section-head">
          <h2>Your pals</h2>
          <span className="count-pill">{pals.length}</span>
        </div>

        {pals.length === 0 ? (
          <EmptyState icon="users" title="No pals yet">
            Accept a request, or find someone nearby to reach out to.
          </EmptyState>
        ) : (
          <div className="pal-list">
            {pals.map((pal) => {
              const id = pal.id || pal._id;
              const personId = pal.userA === currentUserId ? pal.userB : pal.userA;
              const person = people[personId];
              const contact = contacts[id];
              const thread = threads[personId];
              const shared = contact && (contact.email || contact.postal);
              const isSelected = activeChatId === personId;
              return (
                <PalCard key={id} person={person} kind={pal.kind}>
                  {thread?.lastMessage?.body ? (
                    <p className="pal-message">“{thread.lastMessage.body}”</p>
                  ) : (
                    <p className="form-note">
                      {shared ? "Contact details shared." : "Connected as pals."}
                    </p>
                  )}
                  {onSelectChat && person && (
                    <div className="pal-actions">
                      <Button
                        variant={isSelected ? "primary" : "secondary"}
                        onClick={() => onSelectChat(personId)}
                      >
                        {isSelected ? "Messaging" : "Message"}
                      </Button>
                    </div>
                  )}
                </PalCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default PalList;
