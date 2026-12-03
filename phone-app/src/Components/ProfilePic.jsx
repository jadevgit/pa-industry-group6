import { asset } from "../services/asset";
// Round profile picture. Uses the uploaded photo if there is one,
// otherwise draws the same cartoon avatar the website uses.
const SKIN = { pale: "#f6d3c4", warm: "#e8b98e", tan: "#c98e62", brown: "#8d5524", dark: "#5c3317" };
const HAIR = { black: "#1f1f1f", brown: "#5a3a22", blonde: "#c9a14a", gray: "#9a9a9a", red: "#9c4a2f" };
const BG = { blue: "#dbeafe", green: "#dcfce7", orange: "#ffedd5", purple: "#ede9fe", gray: "#f1f5f9" };

const CartoonAvatar = ({ config, size, label }) => {
  const a = {
    skin: "warm", hair: "short", hairColor: "black", eyes: "happy",
    mouth: "smile", accessory: "none", expression: "smile", background: "blue",
    ...(config || {}),
  };
  const happy = a.expression === "smile" || a.eyes === "happy";
  const hairPath =
    a.hair === "long"
      ? "M12 30 C12 12 52 12 52 30 L52 44 C48 36 40 34 32 34 C24 34 16 36 12 44 Z"
      : a.hair === "curly"
      ? "M14 30 C14 10 50 10 50 30 C50 22 44 20 38 22 C34 18 28 18 24 22 C18 20 14 22 14 30 Z"
      : "M14 30 C14 12 50 12 50 30 C50 22 44 22 38 24 C32 22 26 22 20 24 C16 22 14 24 14 30 Z";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={label}>
      <rect width="64" height="64" rx="32" fill={BG[a.background] || BG.blue} />
      {a.hair !== "none" && <path d={hairPath} fill={HAIR[a.hairColor] || HAIR.black} />}
      <circle cx="32" cy="30" r="15" fill={SKIN[a.skin] || SKIN.warm} />
      {happy ? (
        <>
          <path d="M24 30 q3 -3 6 0" stroke="#1f1f1f" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M34 30 q3 -3 6 0" stroke="#1f1f1f" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="26" cy="30" r="2" fill="#1f1f1f" />
          <circle cx="38" cy="30" r="2" fill="#1f1f1f" />
        </>
      )}
      {a.mouth === "smile" ? (
        <path d="M25 37 q7 5 14 0" stroke="#1f1f1f" strokeWidth="2" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M25 39 h14" stroke="#1f1f1f" strokeWidth="2" strokeLinecap="round" />
      )}
      {a.accessory === "glasses" && (
        <>
          <rect x="20" y="26" width="9" height="8" rx="2" fill="none" stroke="#1f1f1f" strokeWidth="1.5" />
          <rect x="35" y="26" width="9" height="8" rx="2" fill="none" stroke="#1f1f1f" strokeWidth="1.5" />
        </>
      )}
      {a.accessory === "hat" && <rect x="18" y="10" width="28" height="6" rx="2" fill="#1f1f1f" />}
    </svg>
  );
};

const ProfilePic = ({ photo, avatar, size = 40, label = "Profile picture" }) =>
  photo ? (
    <img
      src={asset(photo)}
      alt={label}
      width={size}
      height={size}
      className="profile-pic"
      style={{ width: size, height: size }}
    />
  ) : (
    <span className="profile-pic" style={{ width: size, height: size }}>
      <CartoonAvatar config={avatar} size={size} label={label} />
    </span>
  );

export default ProfilePic;
