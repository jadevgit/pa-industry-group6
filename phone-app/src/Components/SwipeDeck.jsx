import { useEffect, useRef, useState } from "react";

// Tinder-style card stack. Drag (or use the big buttons / arrow keys):
// right = yes, left = no. Big buttons are always there for anyone who
// finds dragging hard.
const THRESHOLD = 100;

const SwipeDeck = ({ items, getKey, renderCard, onSwipe, noLabel = "Skip", yesLabel = "Yes", noIcon = "✕", yesIcon = "♥",
  yesStamp = "YES", noStamp = "NOPE", empty = null, ariaLabel = "Cards" }) => {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [leaving, setLeaving] = useState(null); // "left" | "right"
  const start = useRef(null);
  const deckRef = useRef(null);

  // New list of cards (e.g. filters changed): start from the top
  const keys = items.map(getKey).join("|");
  useEffect(() => { setIndex(0); setLeaving(null); setDrag({ x: 0, y: 0, active: false }); }, [keys]);

  const current = items[index];
  const next = items[index + 1];

  const finish = (dir) => {
    if (!current || leaving) return;
    setLeaving(dir);
    const item = current;
    setTimeout(() => {
      onSwipe(item, dir);
      setIndex((i) => i + 1);
      setLeaving(null);
      setDrag({ x: 0, y: 0, active: false });
    }, 260);
  };

  const onDown = (e) => {
    if (leaving || e.target.closest("button, a, input")) return;
    start.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ x: 0, y: 0, active: true });
  };
  const onMove = (e) => {
    if (!start.current) return;
    setDrag({ x: e.clientX - start.current.x, y: (e.clientY - start.current.y) * 0.3, active: true });
  };
  const onUp = () => {
    if (!start.current) return;
    start.current = null;
    if (drag.x > THRESHOLD) finish("right");
    else if (drag.x < -THRESHOLD) finish("left");
    else setDrag({ x: 0, y: 0, active: false });
  };
  const onKey = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); finish("right"); }
    if (e.key === "ArrowLeft") { e.preventDefault(); finish("left"); }
  };

  if (!current) return <div className="swipe-empty">{empty}</div>;

  const x = leaving === "right" ? 600 : leaving === "left" ? -600 : drag.x;
  const style = {
    transform: `translate(${x}px, ${leaving ? -40 : drag.y}px) rotate(${x / 18}deg)`,
    transition: drag.active && !leaving ? "none" : "transform .26s ease",
  };
  const yesOpacity = Math.max(0, Math.min(1, x / THRESHOLD));
  const noOpacity = Math.max(0, Math.min(1, -x / THRESHOLD));

  return (
    <div className="swipe-deck" ref={deckRef} tabIndex={0} onKeyDown={onKey} role="group"
      aria-label={`${ariaLabel}. Card ${index + 1} of ${items.length}. Use the buttons, or left and right arrow keys.`}>
      <div className="swipe-stack">
        {next && <div className="swipe-card under" aria-hidden="true">{renderCard(next)}</div>}
        <div className="swipe-card top" style={style}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span className="swipe-stamp yes" style={{ opacity: yesOpacity }}>{yesStamp}</span>
          <span className="swipe-stamp no" style={{ opacity: noOpacity }}>{noStamp}</span>
          {renderCard(current)}
        </div>
      </div>
      <div className="swipe-buttons">
        <button type="button" className="swipe-btn no" onClick={() => finish("left")} aria-label={noLabel}>
          <span aria-hidden="true">{noIcon}</span><small>{noLabel}</small>
        </button>
        <span className="swipe-count" aria-hidden="true">{index + 1} / {items.length}</span>
        <button type="button" className="swipe-btn yes" onClick={() => finish("right")} aria-label={yesLabel}>
          <span aria-hidden="true">{yesIcon}</span><small>{yesLabel}</small>
        </button>
      </div>
    </div>
  );
};

export default SwipeDeck;
