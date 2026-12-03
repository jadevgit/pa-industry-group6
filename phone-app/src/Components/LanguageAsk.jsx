import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";
import LanguagePicker from "./LanguagePicker";

// Asked once, before matching pen pals: which languages do you speak?
const LanguageAsk = () => {
  const { saveProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const save = async (languages) => {
    setSaving(true);
    try { await saveProfile({ languages }); } catch (err) { setError(errorMessage(err)); setSaving(false); }
  };
  return (
    <div className="card lang-ask">
      <div className="lang-ask-icon" aria-hidden="true">🗣️</div>
      <h2>Which languages do you speak?</h2>
      <p className="ios-footnote">
        Pick every language you're fluent in. We'll only pair you with pen pals who speak at least one of the same
        languages, so you can always understand each other. You can change this later in Settings.
      </p>
      {error && <div className="alert error" role="alert">{error}</div>}
      <LanguagePicker onSave={save} saving={saving} saveLabel="Find my pen pals" />
    </div>
  );
};

export default LanguageAsk;
