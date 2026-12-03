import { useEffect, useRef, useState } from "react";

// Blue starburst tick. Hover or tap it to see what it means.
//   kind="dbs" -> professionals who passed an enhanced DBS check
//   kind="age" -> members who verified their age
const INFO = {
  dbs: {
    title: "DBS checked",
    text:
      "This professional has passed an enhanced DBS (Disclosure and Barring Service) check, " +
      "so they're cleared to work with young people and vulnerable adults.",
  },
  age: {
    title: "Age verified",
    text: "This person has confirmed their age with ID, so you know they're really in your age group.",
  },
};

// 12-point star with a tick, drawn as SVG so it stays sharp at any size
const starPoints = (() => {
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const r = i % 2 === 0 ? 11.5 : 9.3;
    const a = (Math.PI / 12) * i - Math.PI / 2;
    pts.push(`${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
})();

export const BadgeIcon = ({ size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="badge-svg">
    <polygon points={starPoints} fill="#3b97f3" />
    <path d="M7.4 12.4l3.1 3.3 6.2-6.1" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="square" />
  </svg>
);

const VerifiedBadge = ({ kind = "dbs", size = 18, interactive = true }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const info = INFO[kind] || INFO.dbs;

  // Close the little box when tapping anywhere else
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  // Inside another button (e.g. a search result) we can't nest a button,
  // so just show the built-in hover text
  if (!interactive) {
    return (
      <span className="vbadge" title={`${info.title}: ${info.text}`} role="img" aria-label={info.title}>
        <BadgeIcon size={size} />
      </span>
    );
  }

  return (
    <span className="vbadge-wrap" ref={ref}>
      <button
        type="button"
        className="vbadge"
        aria-label={`${info.title}. More info`}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        <BadgeIcon size={size} />
      </button>
      <span className={`vbadge-tip ${open ? "open" : ""}`} role="tooltip">
        <strong>{info.title}</strong>
        <span>{info.text}</span>
      </span>
    </span>
  );
};

export default VerifiedBadge;
