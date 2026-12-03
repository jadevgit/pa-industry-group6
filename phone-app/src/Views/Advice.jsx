import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ARTICLES, TOPICS, RECIPES, topicOf } from "../data/advice";
import { findProfessional } from "../data/professionals";
import ProfilePic from "../Components/ProfilePic";

const norm = (s) => String(s || "").toLowerCase();

// Advice: ready-made articles from professionals, plus the food swiper
const Advice = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const topic = params.get("topic") || "all";
  const [q, setQ] = useState("");
  const setTopic = (t) => setParams(t === "all" ? {} : { topic: t }, { replace: true });

  const list = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    return ARTICLES.filter((a) => topic === "all" || a.topic === topic).filter((a) => {
      if (!words.length) return true;
      const hay = norm(`${a.title} ${a.summary} ${a.body} ${topicOf(a.topic)?.label} ${findProfessional(a.by)?.title}`);
      return words.every((w) => hay.includes(w));
    });
  }, [q, topic]);
  const recipeHits = q.trim() ? RECIPES.filter((r) => norm(`${r.title} ${r.blurb} ${r.ingredients.join(" ")}`).includes(norm(q.trim()))) : [];

  return (
    <div className="advice-page">
      <h1>Advice</h1>
      <p className="ios-footnote page-sub">Helpful guides written by professionals: feelings, food, safety, things to do and ways to connect.</p>

      <div className="advice-search">
        <label className="search-box">
          <span aria-hidden="true">🔍</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search advice, e.g. scams, soup"
            aria-label="Search advice" />
        </label>
        <select className="topic-select" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Choose a topic">
          <option value="all">All topics</option>
          {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.label}</option>)}
        </select>
      </div>

      {!q && topic === "all" && (
        <>
          <button type="button" className="cook-banner" onClick={() => navigate("/advice/cook")}>
            <span className="cook-emojis" aria-hidden="true">🍝🍛🥞</span>
            <span className="cook-text"><strong>What shall I cook?</strong><small>Swipe through easy recipes and save the ones you like</small></span>
            <span className="chevron" aria-hidden="true">›</span>
          </button>
          <h3 className="ios-section-header">Topics</h3>
          <div className="topic-grid">
            {TOPICS.map((t) => (
              <button key={t.id} type="button" className={`topic-tile t-${t.id}`} onClick={() => setTopic(t.id)}>
                <span className="topic-icon" aria-hidden="true">{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {topic === "cooking" && !q && (
        <button type="button" className="cook-banner" onClick={() => navigate("/advice/cook")}>
          <span className="cook-emojis" aria-hidden="true">🍝🍛🥞</span>
          <span className="cook-text"><strong>What shall I cook?</strong><small>Swipe through easy recipes</small></span>
          <span className="chevron" aria-hidden="true">›</span>
        </button>
      )}

      <h3 className="ios-section-header">
        {q ? `Results (${list.length + recipeHits.length})` : topic === "all" ? "All guides" : `${topicOf(topic)?.icon} ${topicOf(topic)?.label}`}
        {topic !== "all" && <button type="button" className="link-btn" onClick={() => setTopic("all")}>Show all</button>}
      </h3>

      {list.length === 0 && recipeHits.length === 0 && (
        <div className="card"><p className="ios-footnote settings-note">Nothing found. Try another word, or pick "All topics".</p></div>
      )}

      <ul className="ios-list advice-list">
        {recipeHits.map((r) => (
          <li key={r.id} className="ios-list-row tappable" role="button" tabIndex={0}
            onClick={() => navigate(`/advice/recipe/${r.id}`)} onKeyDown={(e) => e.key === "Enter" && navigate(`/advice/recipe/${r.id}`)}>
            <span className="advice-thumb" style={{ background: `linear-gradient(135deg, ${r.colour[0]}, ${r.colour[1]})` }} aria-hidden="true">{r.emoji}</span>
            <div className="ios-list-text">
              <div className="ios-list-title">{r.title}</div>
              <div className="ios-list-subtitle">Recipe · {r.minutes} min · serves {r.serves}</div>
            </div>
            <span className="chevron" aria-hidden="true">›</span>
          </li>
        ))}
        {list.map((a) => {
          const pro = findProfessional(a.by);
          const t = topicOf(a.topic);
          return (
            <li key={a.id} className="ios-list-row tappable advice-row" role="button" tabIndex={0}
              onClick={() => navigate(`/advice/${a.id}`)} onKeyDown={(e) => e.key === "Enter" && navigate(`/advice/${a.id}`)}>
              <span className={`advice-thumb t-${a.topic}`} aria-hidden="true">{t?.icon}</span>
              <div className="ios-list-text">
                <div className="ios-list-title">{a.title}</div>
                <div className="advice-summary">{a.summary}</div>
                <div className="advice-by">
                  <ProfilePic avatar={pro?.avatar} size={20} label={pro?.name} />
                  {pro?.name} · {a.minutes} min read{a.audience === "teen" ? " · For 13–17s" : ""}
                </div>
              </div>
              <span className="chevron" aria-hidden="true">›</span>
            </li>
          );
        })}
      </ul>
      <p className="ios-footnote demo-note">Demo content: written for this prototype and credited to our made-up demo professionals. Helpline numbers are real UK services.</p>
    </div>
  );
};

export default Advice;
