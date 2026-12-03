import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { searchPlaces } from "../services/photon";
import Avatar from "../Components/Avatar";
import AvatarBuilder from "../Components/AvatarBuilder";
import Button from "../Components/Button";
import Chip from "../Components/Chip";
import Icon from "../Components/Icon";
import LocationAutocomplete from "../Components/LocationAutocomplete";
import { DEFAULT_AVATAR_VALUE } from "../Components/Avatar";
import {
  CONTACT_CHOICES,
  allowsDm,
  choiceFromContact,
  contactPayloadFromSettings,
  contactPreviewText,
} from "../utils/contactSettings";

const Profile = () => {
  const { user, setUser, logout } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [area, setArea] = useState({
    label: user?.area?.label || "",
    city: user?.area?.city || "",
    region: user?.area?.region || "",
    country: user?.area?.country || "",
  });
  const [precise, setPrecise] = useState(null);
  const [locationValidated, setLocationValidated] = useState(
    Boolean(user?.area?.label && (user?.geo?.lat != null || user?.geo?.hidden))
  );
  const [areaError, setAreaError] = useState("");
  const [needs, setNeeds] = useState((user?.needs || []).join(", "));
  const [interests, setInterests] = useState((user?.interests || []).join(", "));
  const [hidden, setHidden] = useState(!!user?.geo?.hidden);
  const [contactChoice, setContactChoice] = useState(() =>
    choiceFromContact(user?.contact)
  );
  const [allowForums, setAllowForums] = useState(user?.contact?.allowForums ?? true);
  const [allowDm, setAllowDm] = useState(() => allowsDm(user?.contact));
  const [shareEmail, setShareEmail] = useState(user?.contact?.shareEmail ?? false);
  const [sharePostal, setSharePostal] = useState(user?.contact?.sharePostal ?? false);
  const [postal, setPostal] = useState(user?.contact?.postal || "");
  const [joinedForums, setJoinedForums] = useState(user?.joinedForums || []);
  const [availableForums, setAvailableForums] = useState([]);
  const [avatar, setAvatar] = useState(user?.avatar || { ...DEFAULT_AVATAR_VALUE });
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(api.get("/forums?limit=30"))
      .then((res) => {
        if (!cancelled && Array.isArray(res?.data)) setAvailableForums(res.data);
      })
      .catch(() => { /* ignore */ });
    return () => { cancelled = true; };
  }, []);

  const toggleForum = (forumId) =>
    setJoinedForums((current) =>
      current.includes(forumId) ? current.filter((item) => item !== forumId) : [...current, forumId]
    );

  const split = (value) => value.split(",").map((item) => item.trim()).filter(Boolean);

  const save = async (event) => {
    event.preventDefault();
    setFeedback(null);
    setAreaError("");

    const trimmedArea = area.label.trim();
    if (!trimmedArea) {
      setAreaError("Please enter your area.");
      return;
    }

    setSaving(true);
    try {
      let resolvedArea = area;
      let resolvedPrecise = precise;
      const needsValidation =
        !locationValidated || (!hidden && resolvedPrecise == null && user?.geo?.lat == null);

      if (needsValidation) {
        try {
          const results = await searchPlaces(trimmedArea, { limit: 3 });
          if (!results || results.length === 0) {
            setAreaError("We couldn't find that location. Please choose a valid place from the suggestions.");
            setSaving(false);
            return;
          }
          const best = results[0];
          resolvedArea = {
            label: best.label,
            city: best.city,
            region: best.region,
            country: best.country,
          };
          resolvedPrecise = { lat: best.lat, lon: best.lon };
          setArea(resolvedArea);
          setPrecise(resolvedPrecise);
          setLocationValidated(true);
        } catch {
          setAreaError("Couldn't verify that location right now. Please select a suggested place.");
          setSaving(false);
          return;
        }
      }

      const nextPrecision = hidden
        ? "hidden"
        : user?.geo?.precision && user.geo.precision !== "hidden"
          ? user.geo.precision
          : "5km";

      const contact = contactPayloadFromSettings({
        contactChoice,
        allowDm,
        allowForums,
        shareEmail,
        sharePostal,
        postal,
      });

      await api.patch("/users/me", {
        displayName,
        needs: split(needs),
        interests: split(interests),
        joinedForums: allowForums ? joinedForums : [],
        contact,
        avatar,
      });
      await api.post("/users/me/area", {
        area: resolvedArea,
        geo: {
          ...(user?.geo || {}),
          lat: hidden ? null : resolvedPrecise?.lat ?? user?.geo?.lat ?? null,
          lon: hidden ? null : resolvedPrecise?.lon ?? user?.geo?.lon ?? null,
          hidden,
          precision: nextPrecision,
          label: resolvedArea.label,
        },
      });
      const me = await api.get("/users/me");
      setUser(me.data);
      setPrecise(null);
      setFeedback({ type: "success", text: "Profile saved." });
    } catch {
      setFeedback({ type: "error", text: "Couldn't save your profile. Try again." });
    } finally {
      setSaving(false);
    }
  };

  const saveAvatar = async () => {
    setFeedback(null);
    setSavingAvatar(true);
    try {
      const res = await api.post("/users/me/avatar", avatar);
      setUser(res.data);
      setFeedback({ type: "success", text: "Avatar saved." });
    } catch {
      setFeedback({ type: "error", text: "Couldn't save your avatar. Try again." });
    } finally {
      setSavingAvatar(false);
    }
  };

  const deleteAccount = async () => {
    setFeedback(null);
    try {
      await api.delete("/users/me");
      await logout();
    } catch {
      setFeedback({ type: "error", text: "Couldn't delete your account. Try again." });
    }
  };

  return (
    <section className="view profile">
      <header className="profile-hero">
        <Avatar
          config={user?.avatar}
          size={56}
          label={`${user?.displayName || "Your"} avatar`}
        />
        <div>
          <p className="eyebrow">Profile</p>
          <h1>{user?.displayName || "Your profile"}</h1>
          <p className="profile-handle">
            @{user?.username}
            {user?.area?.label ? ` · ${user.area.label}` : ""}
          </p>
        </div>
      </header>

      {feedback && (
        <p
          role={feedback.type === "error" ? "alert" : "status"}
          className={`alert ${feedback.type}`}
        >
          {feedback.text}
        </p>
      )}

      <form className="profile-form" onSubmit={save}>
        <section className="profile-card">
          <h2>About you</h2>
          <div className="field">
            <label htmlFor="displayName">Display name</label>
            <input
              id="displayName"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
            />
            <p className="field-hint">The name people see on your posts and nearby card.</p>
          </div>

          <LocationAutocomplete
            id="areaLabel"
            label="Area"
            value={area.label}
            validated={locationValidated}
            onChangeText={(text) => {
              setArea({ ...area, label: text });
              setLocationValidated(false);
              setPrecise(null);
              if (areaError) setAreaError("");
            }}
            onSelectPlace={(place) => {
              setArea({
                label: place.label,
                city: place.city,
                region: place.region,
                country: place.country,
              });
              setPrecise({ lat: place.lat, lon: place.lon });
              setLocationValidated(true);
              setAreaError("");
            }}
            placeholder="e.g. North London"
            hint="Search and select a town, neighbourhood, or postcode."
            error={areaError}
          />

          <label className="checkbox">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(event) => setHidden(event.target.checked)}
            />
            Hide me from Soul Space
          </label>
        </section>

        <section className="profile-card">
          <h2>What you&apos;re looking for</h2>
          <div className="field">
            <label htmlFor="needs">Needs</label>
            <input
              id="needs"
              value={needs}
              onChange={(event) => setNeeds(event.target.value)}
              placeholder="listening, company, local-activity"
            />
            <p className="field-hint">Comma separated. These show as tags on your nearby card.</p>
          </div>

          <div className="field">
            <label htmlFor="interests">Interests</label>
            <input
              id="interests"
              value={interests}
              onChange={(event) => setInterests(event.target.value)}
              placeholder="gardening, reading, walking"
            />
            <p className="field-hint">Comma separated. Shared interests make starting easier.</p>
          </div>
        </section>

        <section className="profile-card">
          <h2>How people can reach you</h2>

          <fieldset className="field-set">
            <legend>Choose how you&apos;d like to connect</legend>
            <div className="contact-modes">
              {CONTACT_CHOICES.map((choice) => {
                const active = contactChoice === choice.value;
                return (
                  <label
                    key={choice.value}
                    className={`contact-mode-card${active ? " is-active" : ""}`}
                  >
                    <input
                      type="radio"
                      name="contact-choice"
                      value={choice.value}
                      checked={active}
                      onChange={() => setContactChoice(choice.value)}
                    />
                    <Icon name={choice.icon} />
                    <span className="contact-mode-copy">
                      <strong>{choice.label}</strong>
                      <span>{choice.hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {contactChoice !== "forum_only" && (
            <>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={allowDm}
                  onChange={(event) => setAllowDm(event.target.checked)}
                />
                Allow in-app direct messages
              </label>
              <p className="field-hint">
                Accepted pals can send 7-day rolling messages. Pal requests stay on.
              </p>
            </>
          )}

          {contactChoice === "email_pal" && (
            <label className="checkbox">
              <input
                type="checkbox"
                checked={shareEmail}
                onChange={(event) => setShareEmail(event.target.checked)}
              />
              Share my email with accepted email pals
            </label>
          )}

          {contactChoice === "penpal" && (
            <>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={sharePostal}
                  onChange={(event) => setSharePostal(event.target.checked)}
                />
                Share my postal address with accepted pen pals
              </label>
              {sharePostal && (
                <div className="field">
                  <label htmlFor="postal">Postal address</label>
                  <input
                    id="postal"
                    value={postal}
                    onChange={(event) => setPostal(event.target.value)}
                  />
                </div>
              )}
            </>
          )}

          <div className="contact-preview" aria-live="polite">
            <Icon name="lock" size={16} />
            <p>
              <strong>What others see:</strong>{" "}
              {contactPreviewText({ contactChoice, allowDm })}
            </p>
          </div>

          <label className="checkbox">
            <input
              type="checkbox"
              checked={allowForums}
              onChange={(event) => setAllowForums(event.target.checked)}
            />
            Participate in forums
          </label>

          {allowForums && availableForums.length > 0 && (
            <div className="field">
              <span className="field-label">Your forums</span>
              <div className="chips" role="group" aria-label="Your forums">
                {availableForums.map((forum) => {
                  const fId = forum.slug || forum.id || forum._id;
                  return (
                    <Chip
                      key={fId}
                      checked={joinedForums.includes(fId)}
                      onChange={() => toggleForum(fId)}
                    >
                      {forum.name}
                    </Chip>
                  );
                })}
              </div>
              <p className="field-hint">Pick local or topic forums to highlight in your feed.</p>
            </div>
          )}
        </section>

        <div className="profile-save">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
          <p className="form-note">Changes apply to your profile and nearby card.</p>
        </div>
      </form>

      <section className="profile-card avatar-card">
        <div className="section-head">
          <h2>Avatar</h2>
        </div>
        <AvatarBuilder value={avatar} onChange={setAvatar} />
        <div className="form-actions">
          <Button variant="secondary" onClick={saveAvatar} disabled={savingAvatar}>
            {savingAvatar ? "Saving avatar…" : "Save avatar"}
          </Button>
        </div>
      </section>

      <section className="profile-card account-card">
        <div>
          <h2>Account</h2>
          <p className="form-note">Log out on this device. Your profile stays saved.</p>
        </div>
        <Button variant="secondary" onClick={logout}>Log out</Button>
      </section>

      <div className="danger-zone">
        <h2>Delete account</h2>
        <p>Deletes your profile, connections, and requests. Your forum posts will no longer be shown.</p>
        {!confirmDelete ? (
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            Delete my data
          </Button>
        ) : (
          <div className="danger-actions">
            <Button variant="danger" onClick={deleteAccount}>Confirm delete</Button>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          </div>
        )}
      </div>
    </section>
  );
};

export default Profile;
