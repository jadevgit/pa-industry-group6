import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchForums, createForum, errorMessage, idOf } from "../services/api";
import { useAuth } from "../context/AuthContext";

// Forums list - same forums as the website
const KINDS = [
  { id: "", label: "All" },
  { id: "local", label: "Local" },
  { id: "topic", label: "Topic" },
];

const Forums = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [forums, setForums] = useState([]);
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newForum, setNewForum] = useState({ name: "", kind: "topic", areaLabel: "", description: "" });
  const [saving, setSaving] = useState(false);

  const load = async (areaSearch = search) => {
    setLoading(true);
    try {
      const params = {};
      if (kind) params.kind = kind;
      if (areaSearch.trim()) params.area = areaSearch.trim();
      const res = await fetchForums(params);
      setForums(res.data);
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [kind]);

  const submitForum = async (e) => {
    e.preventDefault();
    if (!newForum.name.trim()) return;
    setSaving(true);
    try {
      const res = await createForum({
        name: newForum.name.trim(),
        kind: newForum.kind,
        areaLabel: newForum.areaLabel.trim(),
        description: newForum.description.trim(),
      });
      setNewForum({ name: "", kind: "topic", areaLabel: "", description: "" });
      setShowCreate(false);
      navigate(`/forums/${idOf(res.data)}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1>Forums</h1>
      <p className="ios-footnote page-sub">Local communities and topic forums. Same posts as the website.</p>

      {/* Search bar */}
      <form className="search-bar" onSubmit={(e) => { e.preventDefault(); load(); }}>
        <input type="search" placeholder="Search by area" value={search}
          onChange={(e) => setSearch(e.target.value)} aria-label="Search forums by area" />
      </form>

      <div className="segmented" role="tablist">
        {KINDS.map((k) => (
          <button key={k.id} type="button" role="tab" aria-selected={kind === k.id}
            className={kind === k.id ? "segment active" : "segment"} onClick={() => setKind(k.id)}>
            {k.label}
          </button>
        ))}
      </div>

      {error && <div className="alert error" role="alert">{error}</div>}

      {loading ? (
        <div className="text-center mt-2"><span className="loader" /></div>
      ) : forums.length === 0 ? (
        <div className="card mt-1"><p className="ios-footnote settings-note">No forums found.</p></div>
      ) : (
        <ul className="ios-list mt-1">
          {forums.map((f) => f.isGroupChat ? (
            <li key={idOf(f)} className="group-chat-card" role="button" tabIndex={0}
              onClick={() => navigate("/group-chat")} onKeyDown={(e) => e.key === "Enter" && navigate("/group-chat")}>
              <span className="gcc-icon" aria-hidden="true">💬</span>
              <span className="gcc-text">
                <span className="gcc-title">Ada Group Chat <span className="gcc-live">● LIVE</span></span>
                <span className="gcc-sub">Ada members only · everyone at the event</span>
              </span>
              <span className="chevron" aria-hidden="true">›</span>
            </li>
          ) : (
            <li key={idOf(f)} className="ios-list-row tappable" role="button" tabIndex={0}
              onClick={() => navigate(f.isGroupChat ? "/group-chat" : `/forums/${idOf(f)}`)}
              onKeyDown={(e) => e.key === "Enter" && navigate(f.isGroupChat ? "/group-chat" : `/forums/${idOf(f)}`)}>
              <div className={`forum-icon ${f.kind === "local" ? "forum-local" : "forum-topic"}`}>
                {(f.name || "?").slice(0, 1).toUpperCase()}
              </div>
              <div className="ios-list-text">
                <div className="ios-list-title">{f.name}</div>
                <div className="ios-list-subtitle">
                  {[f.areaLabel, f.description || f.topic].filter(Boolean).join(" · ") || "No description"}
                </div>
              </div>
              {f.fromWebsite
                ? <span className="pill pill-web" title="Shared with the website">🌐 Website</span>
                : <span className={`pill ${f.kind === "local" ? "pill-green" : "pill-blue"}`}>{f.kind}</span>}
              <span className="chevron" aria-hidden="true">›</span>
            </li>
          ))}
        </ul>
      )}

      {/* Create a forum */}
      {user?.isAnonymous ? (
        <p className="ios-footnote mt-1">You're browsing anonymously. Create a free account to start a forum or post.</p>
      ) : user ? (
        showCreate ? (
          <form className="mt-1" onSubmit={submitForum}>
            <fieldset>
              <legend>New forum</legend>
              <label htmlFor="forumName">Name</label>
              <input id="forumName" value={newForum.name} required maxLength={120}
                onChange={(e) => setNewForum({ ...newForum, name: e.target.value })} />
              <label htmlFor="forumKind">Type</label>
              <select id="forumKind" value={newForum.kind}
                onChange={(e) => setNewForum({ ...newForum, kind: e.target.value })}>
                <option value="topic">Topic</option>
                <option value="local">Local</option>
              </select>
              <label htmlFor="forumArea">Area (optional)</label>
              <input id="forumArea" value={newForum.areaLabel}
                onChange={(e) => setNewForum({ ...newForum, areaLabel: e.target.value })} />
              <label htmlFor="forumDesc">Description (optional)</label>
              <input id="forumDesc" value={newForum.description}
                onChange={(e) => setNewForum({ ...newForum, description: e.target.value })} />
              <button type="submit" disabled={saving}>{saving ? "Creating…" : "Create forum"}</button>
              <button type="button" className="plain-btn" onClick={() => setShowCreate(false)}>Cancel</button>
            </fieldset>
          </form>
        ) : (
          <button type="button" className="wide-btn" onClick={() => setShowCreate(true)}>+ New forum</button>
        )
      ) : (
        <p className="ios-footnote settings-note mt-1">
          <button type="button" className="link-btn" onClick={() => navigate("/settings")}>Sign in</button>{" "}
          to post or start a forum.
        </p>
      )}
    </div>
  );
};

export default Forums;
