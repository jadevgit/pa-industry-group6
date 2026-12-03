import { useEffect, useRef } from "react";

// iPhone-style touch gestures (also work with a mouse drag on a computer):
//   - swipe UP from the very bottom of the screen  -> onHome()
//   - swipe RIGHT starting at the left edge         -> onBack()
const EDGE = 28;      // px from the edge where a gesture can start
const DISTANCE = 70;  // px the finger must travel

export const useIosGestures = ({ onHome, onBack, enabled = true }) => {
  const start = useRef(null);
  const handlers = useRef({ onHome, onBack });
  handlers.current = { onHome, onBack };

  useEffect(() => {
    if (!enabled) return undefined;
    // Inside the phone frame on a computer, measure from the frame; on a real phone, the screen
    const box = () => {
      const el = document.querySelector(".ios-app");
      return el ? el.getBoundingClientRect() : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    };
    const point = (e) => (e.touches ? e.touches[0] : e.changedTouches ? e.changedTouches[0] : e);

    const down = (e) => {
      const p = point(e);
      const b = box();
      const fromBottom = b.bottom - p.clientY < EDGE + 6 && p.clientX > b.left && p.clientX < b.right;
      const fromLeft = p.clientX - b.left < EDGE && p.clientY > b.top && p.clientY < b.bottom;
      start.current = fromBottom || fromLeft ? { x: p.clientX, y: p.clientY, fromBottom, fromLeft } : null;
    };
    const up = (e) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const p = point(e);
      const dx = p.clientX - s.x;
      const dy = s.y - p.clientY;
      if (s.fromBottom && dy > DISTANCE && Math.abs(dx) < dy) handlers.current.onHome?.();
      else if (s.fromLeft && dx > DISTANCE && Math.abs(p.clientY - s.y) < dx) handlers.current.onBack?.();
    };

    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchend", up, { passive: true });
    window.addEventListener("mousedown", down);
    window.addEventListener("mouseup", up);
    return () => {
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchend", up);
      window.removeEventListener("mousedown", down);
      window.removeEventListener("mouseup", up);
    };
  }, [enabled]);
};
