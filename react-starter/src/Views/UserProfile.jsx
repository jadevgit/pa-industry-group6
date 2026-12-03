import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Avatar from "../Components/Avatar";
import Button from "../Components/Button";
import ContactActions from "../Components/ContactActions";
import EmptyState from "../Components/EmptyState";
import Icon from "../Components/Icon";
import Loading from "../Components/Loading";
import { allowsDm, allowsPalRequests, palRequestKind } from "../utils/contactSettings";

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

const UserProfile = () => {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const [person, setPerson] = useState(null);
  const [isPal, setIsPal] = useState(false);
  const [pending, setPending] = useState(false);
  const [introMessage, setIntroMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [connectStatus, setConnectStatus] = useState("");
  const [connectError, setConnectError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all([
      api.get(`/users/${encodeURIComponent(id)}`),
      api.get("/pals").catch(() => ({ data: [] })),
      api.get("/pals/requests").catch(() => ({ data: [] })),
    ])
      .then(([userRes, palRes, requestRes]) => {
        if (cancelled) return;
        const loaded = userRes.data;
        setPerson(loaded);
        const palList = Array.isArray(palRes?.data) ? palRes.data : [];
        const matched = palList.some(
          (p) =>
            (p.userA === currentUser?.id && p.userB === loaded?.id) ||
            (p.userB === currentUser?.id && p.userA === loaded?.id)
        );
        setIsPal(matched);

        const requestList = Array.isArray(requestRes?.data) ? requestRes.data : [];
        const hasPending = requestList.some(
          (request) =>
            request.status === "pending" &&
            request.fromUser === currentUser?.id &&
            request.toUser === loaded?.id
        );
        setPending(hasPending);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err?.response?.status === 404
              ? "We couldn't find that member."
              : "Couldn't load this profile right now."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, currentUser?.id]);

  const sendRequest = async () => {
    if (!person?.id || pending) return;
    const mode = person.contact?.mode || "direct_message";
    if (mode === "forum_only" || !allowsPalRequests(person.contact)) return;
    setSending(true);
    setConnectStatus("");
    setConnectError("");
    const kind = palRequestKind(person.contact);
    try {
      await api.post("/pals/requests", {
        toUser: person.id,
        kind,
        message: introMessage.trim(),
      });
      setConnectStatus(`Sent a connection request to ${person.displayName || person.username}.`);
      setIntroMessage("");
      setPending(true);
    } catch (err) {
      if (err?.response?.status === 409) {
        setConnectError(`You already have a pending request with ${person.displayName || person.username}.`);
      } else if (err?.response?.status === 403) {
        setConnectError("This member is not accepting pal requests right now.");
      } else {
        setConnectError("Couldn't send request. Try again.");
      }
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <section className="view profile">
        <Loading label="Loading profile…" />
      </section>
    );
  }

  if (error || !person) {
    return (
      <section className="view profile">
        <EmptyState icon="users" title="Profile unavailable">
          {error || "This member couldn't be loaded."}
        </EmptyState>
        <p className="user-profile-back">
          <Link to="/nearby">
            <Icon name="arrowLeft" size={14} /> Back to Soul Space
          </Link>
        </p>
      </section>
    );
  }

  const name = person.displayName || person.username || "Soul Space member";
  const areaParts = [person.area?.label, person.area?.city, person.area?.region, person.area?.country]
    .map((p) => String(p || "").trim())
    .filter(Boolean);
  const uniqueArea = [...new Set(areaParts)].join(" · ") || person.geo?.label || "Area not shared";
  const isMe = currentUser?.id && currentUser.id === person.id;
  const contactMode = person.contact?.mode || "direct_message";
  const acceptsPalRequests = allowsPalRequests(person.contact);
  const canDmTogether =
    isPal && allowsDm(currentUser?.contact) && allowsDm(person.contact);

  return (
    <section className="view profile user-profile">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/nearby">
          <Icon name="arrowLeft" size={14} /> Back to Soul Space
        </Link>
      </nav>

      <header className="profile-hero user-profile-hero">
        <Avatar config={person.avatar} size={72} label={`${name} avatar`} />
        <div className="user-profile-identity">
          <p className="eyebrow">Member profile</p>
          <h1>{name}</h1>
          <p className="profile-handle">
            {person.username ? `@${person.username}` : ""}
            {person.username && uniqueArea ? " · " : ""}
            {uniqueArea}
          </p>
        </div>
        <span className="contact-mode">
          {CONTACT_LABELS[contactMode] || humanise(contactMode)}
        </span>
      </header>

      {connectStatus && <p role="status" className="alert success">{connectStatus}</p>}
      {connectError && <p role="alert" className="alert error">{connectError}</p>}

      <section className="profile-card">
        <h2>Approximate area</h2>
        <p className="rough-area">
          <Icon name="pin" size={15} />
          <span>{person.geo?.hidden ? "Area hidden by member" : uniqueArea}</span>
        </p>
      </section>

      <section className="profile-card">
        <h2>Looking for</h2>
        {person.needs?.length > 0 ? (
          <div className="chips" aria-label="Looking for">
            {person.needs.map((need) => (
              <span key={need} className="chip chip-need">{humanise(need)}</span>
            ))}
          </div>
        ) : (
          <p className="form-note">Nothing listed yet.</p>
        )}
      </section>

      <section className="profile-card">
        <h2>Interests</h2>
        {person.interests?.length > 0 ? (
          <div className="chips" aria-label="Interests">
            {person.interests.map((interest) => (
              <span key={interest} className="chip">{interest}</span>
            ))}
          </div>
        ) : (
          <p className="form-note">No interests listed yet.</p>
        )}
      </section>

      <section className="profile-card user-profile-connect">
        <div className="user-profile-connect-copy">
          <h2>Connect</h2>
          <p className="form-note">
            {isMe
              ? "This is how your public profile looks to other members."
              : isPal
                ? canDmTogether
                  ? "You're connected as pals. Exchange 7-day rolling direct messages in-app."
                  : "You're connected as pals."
                : pending
                  ? "You've already sent a pal request. Waiting for them to respond."
                  : !acceptsPalRequests
                    ? "This member isn't accepting pal requests right now."
                    : contactMode === "email_pal"
                      ? "Send an email pal request. Contact details are only shared if you both accept."
                      : contactMode === "penpal"
                        ? "Send a pen pal request. Contact details are only shared if you both accept."
                        : "Send a pal request to start 7-day rolling direct messages once they accept."}
          </p>
        </div>

        {isMe ? (
          <Link to="/profile" className="button button--secondary">
            Edit profile
          </Link>
        ) : isPal || pending ? (
          <ContactActions
            user={person}
            currentUser={currentUser}
            isPal={isPal}
            pending={pending}
            sending={sending}
            onConnect={sendRequest}
          />
        ) : acceptsPalRequests ? (
          <div className="user-profile-request-box">
            <label className="sr-only" htmlFor="pal-intro">
              Intro note (optional)
            </label>
            <input
              id="pal-intro"
              value={introMessage}
              maxLength={500}
              onChange={(event) => setIntroMessage(event.target.value)}
              placeholder="Add a short hello (optional)"
              disabled={sending || Boolean(connectStatus)}
            />
            <Button
              onClick={sendRequest}
              disabled={sending || Boolean(connectStatus)}
              aria-label={`Connect with ${name}`}
            >
              {connectStatus ? "Request sent" : sending ? "Sending…" : "Connect"}
            </Button>
          </div>
        ) : null}
      </section>
    </section>
  );
};

export default UserProfile;
