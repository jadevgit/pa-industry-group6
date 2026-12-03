import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { reversePlace, searchPlaces } from "../services/photon";
import { useAuth } from "../context/AuthContext";
import AvatarBuilder from "../Components/AvatarBuilder";
import Button from "../Components/Button";
import Chip from "../Components/Chip";
import Icon from "../Components/Icon";
import LocationAutocomplete from "../Components/LocationAutocomplete";
import ProgressSteps from "../Components/ProgressSteps";
import { DEFAULT_AVATAR_VALUE } from "../Components/Avatar";
import {
  CONTACT_CHOICES,
  choiceFromContact,
  contactPayloadFromSettings,
  contactPreviewText,
} from "../utils/contactSettings";

const STEPS = [
  { label: "Your area" },
  { label: "What you need" },
  { label: "Your avatar" },
  { label: "Connect" },
];

const TITLES = [
  "Where are you, roughly?",
  "What would help right now?",
  "Pick a face that feels like you.",
  "How would you like to connect?",
];

const HINTS = [
  "Share a general area so people nearby can find you.",
  "Pick anything that applies. You can skip optional fields.",
  "Choose a simple avatar instead of a photo.",
  "Choose whether to stay in forums or connect directly.",
];

const PRECISIONS = [
  { value: "1km", label: "About 1 km" },
  { value: "5km", label: "About 5 km" },
  { value: "hidden", label: "Hide me" },
];

const NEED_CHOICES = [
  { value: "listening", label: "Someone to listen" },
  { value: "company", label: "Company" },
  { value: "local-activity", label: "Local activities" },
  { value: "activity-buddy", label: "An activity buddy" },
  { value: "local-help", label: "Local help" },
  { value: "penpal", label: "A pen pal" },
  { value: "email-pal", label: "An email pal" },
];

const DRAFT_KEY = "nearby.onboarding.draft";

// Timeouts so location detection can never leave the button stuck.
const GEOLOCATION_TIMEOUT_MS = 12000;
const REVERSE_TIMEOUT_MS = 6000;
const IP_LOOKUP_TIMEOUT_MS = 6000;

async function fetchIpLocation() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), IP_LOOKUP_TIMEOUT_MS);
  try {
    const res = await fetch("https://get.geojs.io/v1/ip/geo.json", { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const splitList = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const needLabel = (value) => NEED_CHOICES.find((item) => item.value === value)?.label || value;

const Onboarding = () => {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const headingRef = useRef(null);
  const hydrated = useRef(false);
  const savingRef = useRef(false);

  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [saving, setSaving] = useState(false);

  const [area, setArea] = useState({ label: "", city: "", region: "", country: "" });
  const [precision, setPrecision] = useState("5km");
  const [precise, setPrecise] = useState(null); // transient; server re-coarsens
  const [locationValidated, setLocationValidated] = useState(false);
  const [validatingLocation, setValidatingLocation] = useState(false);
  const [locating, setLocating] = useState(false);
  const [needs, setNeeds] = useState([]);
  const [interests, setInterests] = useState("");
  const [avatar, setAvatar] = useState({ ...DEFAULT_AVATAR_VALUE });
  const [contactChoice, setContactChoice] = useState("pal_requests");
  const [allowForums, setAllowForums] = useState(true);
  const [allowDm, setAllowDm] = useState(true);
  const [availableForums, setAvailableForums] = useState([]);
  const [joinedForums, setJoinedForums] = useState([]);
  const [shareEmail, setShareEmail] = useState(false);
  const [sharePostal, setSharePostal] = useState(false);
  const [postal, setPostal] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(api.get("/forums?limit=24"))
      .then((res) => {
        if (!cancelled && Array.isArray(res?.data) && res.data.length > 0) {
          setAvailableForums(res.data);
        }
      })
      .catch(() => { /* optional in offline/test */ });
    return () => { cancelled = true; };
  }, []);

  // Restore a draft once, so Back and refreshes never lose answers.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft.area) setArea((current) => ({ ...current, ...draft.area }));
      if (draft.precision) setPrecision(draft.precision);
      if (Array.isArray(draft.needs)) setNeeds(draft.needs);
      if (typeof draft.interests === "string") setInterests(draft.interests);
      if (draft.avatar) setAvatar({ ...DEFAULT_AVATAR_VALUE, ...draft.avatar });
      if (draft.contactChoice) setContactChoice(draft.contactChoice);
      else if (draft.contactMode) {
        setContactChoice(choiceFromContact({ mode: draft.contactMode }));
      }
      if (typeof draft.allowForums === "boolean") setAllowForums(draft.allowForums);
      if (typeof draft.allowDm === "boolean") setAllowDm(draft.allowDm);
      if (Array.isArray(draft.joinedForums)) setJoinedForums(draft.joinedForums);
      if (typeof draft.shareEmail === "boolean") setShareEmail(draft.shareEmail);
      if (typeof draft.sharePostal === "boolean") setSharePostal(draft.sharePostal);
      if (typeof draft.postal === "string") setPostal(draft.postal);
    } catch {
      /* ignore malformed drafts */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist answers, but never the transient exact coordinates.
  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true;
      return;
    }
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          area,
          precision,
          needs,
          interests,
          avatar,
          contactChoice,
          allowForums,
          allowDm,
          joinedForums,
          shareEmail,
          sharePostal,
          postal,
        })
      );
    } catch {
      /* ignore storage errors */
    }
  }, [area, precision, needs, interests, avatar, contactChoice, allowForums, allowDm, joinedForums, shareEmail, sharePostal, postal]);

  useEffect(() => {
    if (started) headingRef.current?.focus();
  }, [started, step]);

  const toggleNeed = (value) =>
    setNeeds((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );

  const toggleForum = (forumId) =>
    setJoinedForums((current) =>
      current.includes(forumId) ? current.filter((item) => item !== forumId) : [...current, forumId]
    );

  const selectContactChoice = (nextChoice) => {
    setContactChoice(nextChoice);
  };

  const applyCoordinates = async (lat, lon) => {
    // Sent to the server for coarsening. Not stored exactly. Cleared after submit.
    setPrecise({ lat, lon });
    const fallbackLabel = `Near ${lat.toFixed(2)}, ${lon.toFixed(2)}`;
    // Give the user a usable coarse area immediately; refine if reverse geocoding succeeds.
    setArea((current) => ({ ...current, label: current.label.trim() || fallbackLabel }));
    setLocationValidated(true);
    setFieldError("");

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REVERSE_TIMEOUT_MS);
      let place = null;
      try {
        place = await reversePlace(lat, lon, { signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
      if (place) {
        setArea({
          label: place.label,
          city: place.city,
          region: place.region,
          country: place.country,
        });
      }
    } catch {
      /* keep the immediate coarse label; the user can still edit or search */
    }
  };

  const useMyLocation = () => {
    setError("");
    setFieldError("");
    if (!navigator.geolocation) {
      setError("Location isn't available in this browser. Search your area above instead.");
      return;
    }
    if (window.isSecureContext === false) {
      setError("Location needs a secure connection (HTTPS or localhost). Search and pick your area above instead.");
      return;
    }

    setLocating(true);
    let settled = false;
    const finishLocating = () => {
      if (settled) return;
      settled = true;
      setLocating(false);
    };
    // Belt-and-braces: never leave the button stuck if a browser never calls back.
    const watchdog = setTimeout(() => {
      if (settled) return;
      finishLocating();
      setError("Couldn't detect your location. Search and pick your area above instead.");
    }, GEOLOCATION_TIMEOUT_MS + 2000);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        clearTimeout(watchdog);
        try {
          await applyCoordinates(position.coords.latitude, position.coords.longitude);
        } finally {
          finishLocating();
        }
      },
      async (geoError) => {
        clearTimeout(watchdog);
        // Permission explicitly denied -> respect refusal and prompt manual search.
        if (geoError?.code === 1) {
          finishLocating();
          setError("Location permission was denied. Search and pick your area above instead.");
          return;
        }
        // No OS geolocation provider (code 2/3) -> fall back to a coarse IP city lookup.
        try {
          const data = await fetchIpLocation();
          if (data) {
            const lat = Number(data.latitude);
            const lon = Number(data.longitude);
            if (Number.isFinite(lat) && Number.isFinite(lon)) {
              const labelParts = [data.city, data.region, data.country].filter(Boolean);
              if (labelParts.length > 0) {
                setArea({
                  label: labelParts.join(", "),
                  city: data.city || "",
                  region: data.region || "",
                  country: data.country || "",
                });
                setPrecise({ lat, lon });
                setLocationValidated(true);
                setFieldError("");
                finishLocating();
                return;
              }
              await applyCoordinates(lat, lon);
              finishLocating();
              return;
            }
          }
        } catch {
          /* ignore IP fallback failure */
        }
        finishLocating();
        setError("Couldn't detect your location. Search and pick your area above instead.");
      },
      { enableHighAccuracy: false, timeout: GEOLOCATION_TIMEOUT_MS, maximumAge: 300000 }
    );
  };

  const validateArea = async () => {
    const query = area.label.trim();
    if (!query) {
      setFieldError("Please enter your area so people know roughly where you are.");
      return null;
    }
    if (locationValidated && (precise || precision === "hidden")) {
      setFieldError("");
      return { area, precise };
    }

    setValidatingLocation(true);
    try {
      const results = await searchPlaces(query, { limit: 3 });
      if (!results || results.length === 0) {
        setFieldError("We couldn't find that location. Please choose a valid place from the suggestions.");
        return null;
      }
      const best = results[0];
      const nextArea = {
        label: best.label,
        city: best.city,
        region: best.region,
        country: best.country,
      };
      const nextPrecise = precise || { lat: best.lat, lon: best.lon };
      setArea(nextArea);
      setPrecise(nextPrecise);
      setLocationValidated(true);
      setFieldError("");
      return { area: nextArea, precise: nextPrecise };
    } catch {
      setFieldError("Couldn't verify that location right now. Please select a suggested place.");
      return null;
    } finally {
      setValidatingLocation(false);
    }
  };

  const next = async () => {
    setError("");
    if (step === 0) {
      const validated = await validateArea();
      if (!validated) return;
    }
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  };

  const back = () => {
    setError("");
    if (step === 0) setStarted(false);
    else setStep((current) => current - 1);
  };

  // The final action is an explicit button, not a form submit (avoids the
  // type="button" -> type="submit" swap on a reused DOM node skipping step 4).
  const finish = async () => {
    if (savingRef.current) return;
    const validated = await validateArea();
    if (!validated) {
      setStarted(true);
      setStep(0);
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setError("");
    const effectiveHidden = precision === "hidden";
    const resolvedArea = validated.area;
    const resolvedPrecise = validated.precise;
    const contact = contactPayloadFromSettings({
      contactChoice,
      allowDm,
      allowForums,
      shareEmail,
      sharePostal,
      postal,
    });
    const payload = {
      area: resolvedArea,
      geo: {
        cell: "",
        lat: effectiveHidden ? null : resolvedPrecise?.lat ?? null,
        lon: effectiveHidden ? null : resolvedPrecise?.lon ?? null,
        precision: effectiveHidden ? "hidden" : precision,
        hidden: effectiveHidden,
        label: resolvedArea.label,
      },
      needs,
      interests: splitList(interests),
      joinedForums: allowForums ? joinedForums : [],
      avatar,
      contact,
    };

    try {
      const res = await api.post("/onboarding", payload);
      if (res?.data) setUser?.(res.data);
      setPrecise(null); // don't keep exact location
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore storage errors */
      }
      navigate("/nearby");
    } catch {
      setError("Couldn't save your answers. Please check your connection and try again.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();

    // Pressing Enter mid-flow advances rather than submitting early.
    if (step < STEPS.length - 1) {
      await next();
      return;
    }
    await finish();
  };

  if (!started) {
    return (
      <section className="onboarding onboarding--cover" aria-labelledby="onboarding-title">
        <div className="onboarding-card">
          <p className="eyebrow">Profile setup</p>
          <h1 id="onboarding-title">
            Hello{user?.displayName ? `, ${user.displayName}` : ""}. Let&apos;s set up your profile.
          </h1>
          <p className="lede">
            Share your general area, what you&apos;re looking for, and how you&apos;d like to
            connect. You can skip optional details and update your profile later.
          </p>
          <div className="onboarding-cover-actions">
            <Button onClick={() => setStarted(true)}>
              Continue <Icon name="arrowRight" size={16} />
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <form className="onboarding onboarding--steps" onSubmit={submit} noValidate aria-labelledby="step-title">
      <div className="onboarding-panel">
        <div className="onboarding-card">
          <ProgressSteps current={step} total={STEPS.length} label={STEPS[step].label} />
          <p className="sr-only" aria-live="polite">
            Step {step + 1} of {STEPS.length}: {STEPS[step].label}
          </p>

          <div className="step" key={step}>
            <h1 id="step-title" className="step-title" ref={headingRef} tabIndex={-1}>
              {TITLES[step]}
            </h1>
            <p className="step-hint">{HINTS[step]}</p>

            {step === 0 && (
              <>
                <LocationAutocomplete
                  id="area-label"
                  label="Area / town / postcode"
                  value={area.label}
                  validated={locationValidated}
                  onChangeText={(text) => {
                    setArea({ ...area, label: text });
                    setLocationValidated(false);
                    setPrecise(null);
                    if (fieldError) setFieldError("");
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
                    setFieldError("");
                  }}
                  onBlur={() => {
                    if (!area.label.trim()) {
                      setFieldError("Please enter your area so people know roughly where you are.");
                    }
                  }}
                  placeholder="e.g. London, SE1"
                  hint="Search and select a town, neighbourhood, or postcode."
                  error={fieldError}
                />

                <details className="onboarding-details">
                  <summary>Add city, region or country (optional)</summary>
                  <div className="field-grid">
                    <div className="field">
                      <label htmlFor="area-city">City</label>
                      <input
                        id="area-city"
                        value={area.city}
                        onChange={(event) => setArea({ ...area, city: event.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="area-region">Region</label>
                      <input
                        id="area-region"
                        value={area.region}
                        onChange={(event) => setArea({ ...area, region: event.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="area-country">Country</label>
                      <input
                        id="area-country"
                        value={area.country}
                        onChange={(event) => setArea({ ...area, country: event.target.value })}
                      />
                    </div>
                  </div>
                </details>

                <fieldset className="field-set">
                  <legend>How precise should your area be?</legend>
                  <div className="segmented" role="radiogroup" aria-label="Location precision">
                    {PRECISIONS.map((option) => {
                      const active = precision === option.value;
                      return (
                        <label
                          key={option.value}
                          className={`segmented-option${active ? " is-active" : ""}`}
                        >
                          <input
                            type="radio"
                            name="precision"
                            value={option.value}
                            checked={active}
                            onChange={() => setPrecision(option.value)}
                          />
                          <span>{option.label}</span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="form-note">Only an approximate area is saved.</p>
                </fieldset>

                <div className="inline-action">
                  <Button variant="secondary" onClick={useMyLocation} disabled={locating}>
                    <Icon name="pin" size={16} />{" "}
                    {locating ? "Finding approximate area…" : "Use my approximate location"}
                  </Button>
                  {precise && (
                    <p className="form-note">Approximate area ready.</p>
                  )}
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="field">
                  <span className="field-label">What would help right now?</span>
                  <div className="chips" role="group" aria-label="What you need">
                    {NEED_CHOICES.map((option) => (
                      <Chip
                        key={option.value}
                        checked={needs.includes(option.value)}
                        onChange={() => toggleNeed(option.value)}
                      >
                        {option.label}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="interests">
                    Things you enjoy <span className="field-optional">(optional)</span>
                  </label>
                  <input
                    id="interests"
                    value={interests}
                    onChange={(event) => setInterests(event.target.value)}
                    placeholder="gardening, reading, walking, music"
                  />
                  <p className="field-hint">
                    Separate with commas. Shared interests make starting easier.
                  </p>
                </div>
              </>
            )}

            {step === 2 && (
              <AvatarBuilder value={avatar} onChange={setAvatar} />
            )}

            {step === 3 && (
              <>
                <fieldset className="field-set">
                  <legend>How would you like to connect?</legend>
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
                            onChange={() => selectContactChoice(choice.value)}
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

                <fieldset className="field-set">
                  <legend>Forums &amp; direct messaging</legend>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      checked={allowForums}
                      onChange={(event) => setAllowForums(event.target.checked)}
                    />
                    Participate in local &amp; topic forums
                  </label>

                  {allowForums && availableForums.length > 0 && (
                    <div className="field">
                      <span className="field-label">Pick forums you&apos;d like to follow</span>
                      <div className="chips" role="group" aria-label="Forums to follow">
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
                    </div>
                  )}

                  {contactChoice !== "forum_only" && (
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={allowDm}
                        onChange={(event) => setAllowDm(event.target.checked)}
                      />
                      Allow in-app direct messages
                    </label>
                  )}
                </fieldset>

                <div className="contact-preview" aria-live="polite">
                  <Icon name="lock" size={16} />
                  <p>
                    <strong>What others see:</strong>{" "}
                    {contactPreviewText({ contactChoice, allowDm })}
                  </p>
                </div>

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

                <div className="notice">
                  <Icon name="lock" size={16} />
                  <p>
                    Your email or postal address is only shared with pals when you both choose to
                    share it.
                  </p>
                </div>

                <div className="review">
                  <h3>Does this look right?</h3>
                  <dl className="review-list">
                    <dt>Area</dt>
                    <dd>{area.label || "—"}</dd>
                    <dt>Visibility</dt>
                    <dd>
                      {precision === "hidden"
                        ? "Hidden from Soul Space"
                        : `About ${precision === "1km" ? "1 km" : "5 km"}`}
                    </dd>
                    <dt>Looking for</dt>
                    <dd>{needs.map(needLabel).join(", ") || "—"}</dd>
                    <dt>Interests</dt>
                    <dd>{splitList(interests).join(", ") || "—"}</dd>
                    <dt>Connect</dt>
                    <dd>{CONTACT_CHOICES.find((choice) => choice.value === contactChoice)?.label}</dd>
                    <dt>DMs &amp; requests</dt>
                    <dd>
                      {contactChoice === "forum_only"
                        ? "Off (forum only)"
                        : `${allowDm ? "DMs on" : "DMs off"} · Accepting pal requests`}
                    </dd>
                    <dt>Forums</dt>
                    <dd>
                      {!allowForums
                        ? "Disabled"
                        : joinedForums.length > 0
                          ? joinedForums
                              .map((fId) => availableForums.find((f) => (f.slug || f.id || f._id) === fId)?.name || fId)
                              .join(", ")
                          : "Open to all forums"}
                    </dd>
                  </dl>
                </div>
              </>
            )}
          </div>

          {error && (
            <p role="alert" className="alert error">
              {error}
            </p>
          )}

          <div className="step-actions">
            <Button variant="ghost" onClick={back}>
              <Icon name="arrowLeft" size={16} /> Back
            </Button>
            {step < STEPS.length - 1 ? (
              <Button key="next" type="button" onClick={next} disabled={validatingLocation}>
                {validatingLocation ? "Checking area…" : (
                  <>
                    Next <Icon name="arrowRight" size={16} />
                  </>
                )}
              </Button>
            ) : (
              <Button key="finish" type="button" onClick={finish} disabled={saving}>
                {saving ? "Joining…" : "Join Soul Space"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
};

export default Onboarding;
