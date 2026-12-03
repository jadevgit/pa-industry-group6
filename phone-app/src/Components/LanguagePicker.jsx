import { useMemo, useState } from "react";
import { LANGUAGES, languageLabel } from "../data/languages";

// Pick the languages you speak fluently (like the iPhone's language list)
const LanguagePicker = ({ initial = [], onSave, onCancel, saving = false, saveLabel = "Save" }) => {
  const [picked, setPicked] = useState(initial);
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return LANGUAGES.filter((l) => !t || l.name.toLowerCase().includes(t) || l.native.toLowerCase().includes(t));
  }, [q]);
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="lang-picker">
      {picked.length > 0 && (
        <div className="chips lang-picked" aria-label="Languages you chose">
          {picked.map((id) => (
            <button key={id} type="button" className="chip on" onClick={() => toggle(id)} aria-label={`Remove ${languageLabel(id)}`}>
              {languageLabel(id)} ✕
            </button>
          ))}
        </div>
      )}
      <label className="search-box">
        <span aria-hidden="true">🔍</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search languages" aria-label="Search languages" />
      </label>
      <ul className="ios-list lang-list" role="listbox" aria-multiselectable="true" aria-label="Languages">
        {list.map((l) => {
          const on = picked.includes(l.id);
          return (
            <li key={l.id} role="option" aria-selected={on} tabIndex={0} className={`ios-list-row tappable lang-row ${on ? "on" : ""}`}
              onClick={() => toggle(l.id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggle(l.id))}>
              <div className="ios-list-text">
                <div className="ios-list-title">{l.name}</div>
                {l.native !== l.name && <div className="ios-list-subtitle" lang={l.id}>{l.native}</div>}
              </div>
              <span className="lang-tick" aria-hidden="true">{on ? "✓" : ""}</span>
            </li>
          );
        })}
        {list.length === 0 && <li className="ios-list-row"><div className="ios-list-subtitle">No language found. Try another spelling.</div></li>}
      </ul>
      <div className="lang-actions">
        {onCancel && <button type="button" className="secondary-btn" onClick={onCancel}>Cancel</button>}
        <button type="button" disabled={!picked.length || saving} onClick={() => onSave(picked)}>
          {saving ? "Saving…" : picked.length ? `${saveLabel} (${picked.length})` : "Choose at least one"}
        </button>
      </div>
    </div>
  );
};

export default LanguagePicker;
