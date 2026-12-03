import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { fetchForum, fetchPosts, createPost, deletePost, errorMessage, idOf } from "../services/api";
import { useAuth } from "../context/AuthContext";
import ProfilePic from "../Components/ProfilePic";
import MembersOnly from "../Components/MembersOnly";

const timeAgo = (iso) => {
  if (!iso) return "";
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

// One forum and its posts
const ForumDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [forum, setForum] = useState(null);
  const [posts, setPosts] = useState([]);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [f, p] = await Promise.all([fetchForum(id), fetchPosts(id)]);
      setForum(f.data);
      setPosts(p.data);
      setError("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Check for new posts every few seconds (so website posts appear on their own)
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setPosting(true);
    try {
      await createPost(id, text);
      setBody("");
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  const remove = async (post) => {
    if (!window.confirm(post.authorId === user?.id ? "Delete this post?" : "Remove this post for everyone?")) return;
    try {
      await deletePost(idOf(post));
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  if (loading) return <div className="text-center mt-2"><span className="loader" /></div>;
  if (!forum) return <div className="alert error">{error || "Forum not found."}</div>;

  return (
    <div>
      <button type="button" className="back-btn" onClick={() => navigate("/forums")}>‹ Forums</button>
      <h1>{forum.name}</h1>
      <p className="ios-footnote page-sub">
        {[forum.kind === "local" ? "Local forum" : "Topic forum", forum.areaLabel].filter(Boolean).join(" · ")}
      </p>
      {forum.description && <div className="card mb-1"><p className="no-margin">{forum.description}</p></div>}

      {error && <div className="alert error" role="alert">{error}</div>}

      {/* Write a post */}
      {user?.isAnonymous ? (
        <MembersOnly icon="✍️" title="You're reading anonymously"
          text="You can read every post. To write your own, create a free account and check your age." />
      ) : user ? (
        <form className="composer" onSubmit={submit}>
          <ProfilePic photo={user.photo} avatar={user.avatar} size={36} label="You" />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a post…"
            rows={2} maxLength={2000} aria-label="Write a post" />
          <button type="submit" disabled={posting || !body.trim()}>{posting ? "…" : "Post"}</button>
        </form>
      ) : (
        <div className="card mb-1">
          <p className="no-margin">
            <button type="button" className="link-btn" onClick={() => navigate("/settings")}>Sign in</button>{" "}
            to join the conversation.
          </p>
        </div>
      )}

      {/* Posts */}
      {forum?.fromWebsite && (
        <div className="web-banner" role="note">🌐 <strong>Shared with the website.</strong> Posts here also show on the Nearby website, and theirs show here.</div>
      )}
      <h3 className="ios-section-header mt-1">Posts ({posts.length})</h3>
      {posts.length === 0 ? (
        <div className="card"><p className="ios-footnote settings-note">No posts yet. Say hello!</p></div>
      ) : (
        <ul className="ios-list">
          {posts.map((p) => (
            <li key={idOf(p)} className="ios-list-row post-row">
              <ProfilePic photo={p.authorPhoto} avatar={p.authorAvatar} size={40}
                label={p.authorName || "Member"} />
              <div className="ios-list-text">
                <div className="post-meta">
                  <strong>{p.authorName || p.authorUsername || "Member"}</strong>
                  {p.authorUsername && <span className="ios-list-subtitle"> @{p.authorUsername}</span>}
                  {p.fromWebsite && (
                    <span className={`from-tag ${p.fromPhone ? "phone" : "web"}`}>{p.fromPhone ? "📱 Phone" : "💻 Website"}</span>
                  )}
                  <span className="ios-list-subtitle"> · {timeAgo(p.createdAt)}</span>
                </div>
                {p.removedByAdmin
                  ? <p className="post-body post-removed">🛡️ Post removed by the safety team</p>
                  : <p className="post-body">{p.body}</p>}
              </div>
              {user && !p.removedByAdmin && (p.authorId === user.id || (user.isAdmin && !p.fromWebsite)) && (
                <button type="button" className="delete-btn" onClick={() => remove(p)}>
                  {p.authorId === user.id ? "Delete" : "Remove"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ForumDetail;
