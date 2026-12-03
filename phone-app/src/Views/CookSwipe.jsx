import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { RECIPES } from "../data/advice";
import SwipeDeck from "../Components/SwipeDeck";

const KEY = "ada-saved-recipes";
const loadSaved = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };

// "What shall I cook?" - swipe right to save a recipe, left to skip
const CookSwipe = () => {
  const navigate = useNavigate();
  const [saved, setSaved] = useState(loadSaved);
  const [veggieOnly, setVeggieOnly] = useState(false);
  const [round, setRound] = useState(0);
  const deck = RECIPES.filter((r) => (!veggieOnly || r.veggie));

  const swiped = (r, dir) => {
    if (dir !== "right") return;
    setSaved((s) => {
      const next = s.includes(r.id) ? s : [...s, r.id];
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const remove = (id) => setSaved((s) => {
    const next = s.filter((x) => x !== id);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    return next;
  });

  const card = (r) => (
    <div className="recipe-card">
      <div className="recipe-card-hero" style={{ background: `linear-gradient(135deg, ${r.colour[0]}, ${r.colour[1]})` }}>
        <span aria-hidden="true">{r.emoji}</span>
      </div>
      <div className="pal-card-body">
        <div className="pal-card-name">{r.title}</div>
        <div className="recipe-facts"><span>⏱️ {r.minutes} min</span><span>🍽️ Serves {r.serves}</span><span>💷 {r.cost}</span>{r.veggie && <span>🌱</span>}</div>
        <p className="pal-card-bio">{r.blurb}</p>
        <button type="button" className="link-btn" onClick={() => navigate(`/advice/recipe/${r.id}`)}>See the recipe ›</button>
      </div>
    </div>
  );

  return (
    <div className="cook-page">
      <button type="button" className="back-link" onClick={() => navigate("/advice?topic=cooking")}>‹ Advice</button>
      <h1>What shall I cook?</h1>
      <p className="ios-footnote page-sub">Swipe right 😋 to save a recipe, left to skip. Or use the big buttons.</p>
      <label className="veggie-toggle">
        <input type="checkbox" checked={veggieOnly} onChange={(e) => setVeggieOnly(e.target.checked)} aria-label="Vegetarian only" />
        <span>🌱 Vegetarian only</span>
      </label>
      <SwipeDeck key={`${veggieOnly}-${round}`} items={deck} getKey={(r) => r.id} renderCard={card} onSwipe={swiped}
        noLabel="Not today" yesLabel="Save" noIcon="✕" yesIcon="😋" yesStamp="YUM" noStamp="NOPE" ariaLabel="Recipes"
        empty={<><div style={{ fontSize: 44 }}>🍽️</div><p><strong>That's all the recipes!</strong></p>
          <button type="button" className="wide-btn" onClick={() => setRound((n) => n + 1)}>Start again</button></>} />

      <section className="ios-section">
        <h3 className="ios-section-header">Your recipe list ({saved.length})</h3>
        {saved.length === 0 ? (
          <div className="card"><p className="ios-footnote settings-note">Swipe right on a recipe to save it here.</p></div>
        ) : (
          <ul className="ios-list">
            {saved.map((id) => RECIPES.find((r) => r.id === id)).filter(Boolean).map((r) => (
              <li key={r.id} className="ios-list-row">
                <span className="advice-thumb" style={{ background: `linear-gradient(135deg, ${r.colour[0]}, ${r.colour[1]})` }} aria-hidden="true">{r.emoji}</span>
                <button type="button" className="ios-list-text plain-btn" onClick={() => navigate(`/advice/recipe/${r.id}`)}>
                  <div className="ios-list-title">{r.title}</div>
                  <div className="ios-list-subtitle">{r.minutes} min · tap to cook</div>
                </button>
                <button type="button" className="report-link" onClick={() => remove(r.id)} aria-label={`Remove ${r.title}`}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default CookSwipe;
