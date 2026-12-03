import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ARTICLES, RECIPES, topicOf } from "../data/advice";
import { findProfessional } from "../data/professionals";
import { speak, stopSpeaking, canSpeak } from "../services/accessibility";
import ProfilePic from "../Components/ProfilePic";
import VerifiedBadge from "../Components/VerifiedBadge";

// Turns the simple article text into headings, paragraphs and bullet lists
const Body = ({ text }) => {
  const out = [];
  let bullets = [];
  const flush = () => { if (bullets.length) { out.push(<ul key={`u${out.length}`}>{bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>); bullets = []; } };
  text.split("\n").forEach((line, i) => {
    const l = line.trim();
    if (!l) return;
    if (l.startsWith("- ")) { bullets.push(l.slice(2)); return; }
    flush();
    if (l.startsWith("## ")) out.push(<h2 key={i}>{l.slice(3)}</h2>);
    else out.push(<p key={i}>{l}</p>);
  });
  flush();
  return <div className="article-body">{out}</div>;
};

const plain = (s) => s.replace(/^## /gm, "").replace(/^- /gm, "");

export const AdviceArticle = () => {
  const { articleId } = useParams();
  const navigate = useNavigate();
  const a = ARTICLES.find((x) => x.id === articleId);
  useEffect(() => () => stopSpeaking(), []);
  if (!a) return <div><h1>Not found</h1><button type="button" onClick={() => navigate("/advice")}>Back to Advice</button></div>;
  const pro = findProfessional(a.by);
  const t = topicOf(a.topic);
  const related = ARTICLES.filter((x) => x.topic === a.topic && x.id !== a.id).slice(0, 3);

  return (
    <article className="article-page">
      <button type="button" className="back-link" onClick={() => navigate(-1)}>‹ Advice</button>
      <div className={`article-hero t-${a.topic}`}><span aria-hidden="true">{t?.icon}</span><small>{t?.label}</small></div>
      <h1 className="article-title">{a.title}</h1>
      <div className="article-author">
        <ProfilePic avatar={pro?.avatar} size={44} label={pro?.name} />
        <div>
          <div className="article-author-name">{pro?.name} {pro?.dbsChecked && <VerifiedBadge kind="dbs" size={17} />}</div>
          <div className="ios-list-subtitle">{pro?.title} · {a.minutes} min read</div>
        </div>
      </div>
      {canSpeak() && (
        <div className="read-aloud">
          <button type="button" onClick={() => speak(`${a.title}. ${plain(a.body)}`, { force: true })}>🔊 Read it to me</button>
          <button type="button" className="secondary-btn" onClick={stopSpeaking}>⏹ Stop</button>
        </div>
      )}
      <Body text={a.body} />
      {related.length > 0 && (
        <section className="ios-section">
          <h3 className="ios-section-header">More on {t?.label.toLowerCase()}</h3>
          <ul className="ios-list">
            {related.map((r) => (
              <li key={r.id} className="ios-list-row tappable" role="button" tabIndex={0}
                onClick={() => navigate(`/advice/${r.id}`)} onKeyDown={(e) => e.key === "Enter" && navigate(`/advice/${r.id}`)}>
                <div className="ios-list-text"><div className="ios-list-title">{r.title}</div>
                  <div className="ios-list-subtitle">{r.minutes} min read</div></div>
                <span className="chevron" aria-hidden="true">›</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
};

export const RecipePage = () => {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const r = RECIPES.find((x) => x.id === recipeId);
  useEffect(() => () => stopSpeaking(), []);
  if (!r) return <div><h1>Not found</h1></div>;
  return (
    <article className="article-page">
      <button type="button" className="back-link" onClick={() => navigate(-1)}>‹ Back</button>
      <div className="article-hero recipe" style={{ background: `linear-gradient(135deg, ${r.colour[0]}, ${r.colour[1]})` }}>
        <span aria-hidden="true">{r.emoji}</span>
      </div>
      <h1 className="article-title">{r.title}</h1>
      <div className="recipe-facts">
        <span>⏱️ {r.minutes} min</span><span>🍽️ Serves {r.serves}</span><span>💷 {r.cost}</span>{r.veggie && <span>🌱 Veggie</span>}
      </div>
      <p>{r.blurb}</p>
      {canSpeak() && (
        <div className="read-aloud">
          <button type="button" onClick={() => speak(`${r.title}. You'll need: ${r.ingredients.join(", ")}. ${r.steps.map((s, i) => `Step ${i + 1}. ${s}`).join(" ")}`, { force: true })}>🔊 Read it to me</button>
          <button type="button" className="secondary-btn" onClick={stopSpeaking}>⏹ Stop</button>
        </div>
      )}
      <div className="article-body">
        <h2>You'll need</h2>
        <ul>{r.ingredients.map((i) => <li key={i}>{i}</li>)}</ul>
        <h2>Method</h2>
        <ol>{r.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <div className="share-tip">🤝 <strong>Share it:</strong> {r.share}</div>
      </div>
    </article>
  );
};

export default AdviceArticle;
