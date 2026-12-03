import Avatar, {
  AVATAR_OPTIONS,
  BACKGROUNDS,
  HAIR_COLORS,
  OUTFIT_COLORS,
  SKIN_TONES,
  decodeAvatarConfig,
  encodeAvatarConfig,
} from "./Avatar";
import Button from "./Button";
import Icon from "./Icon";

const LABELS = {
  skin: "Skin tone",
  faceShape: "Face shape",
  hair: "Hair",
  hairColor: "Hair color",
  brows: "Eyebrows",
  eyes: "Eyes",
  nose: "Nose",
  mouth: "Mouth",
  outfit: "Clothing",
  outfitColor: "Clothing color",
  accessory: "Accessory",
  pose: "Default pose",
  background: "Backdrop",
};

// Traits shown as colour swatches instead of mini avatar previews.
const SWATCH_KEYS = new Set(["skin", "hairColor", "outfitColor", "background"]);

const SWATCH_COLOR = {
  skin: (value) => (SKIN_TONES[value] || SKIN_TONES.warm).base,
  hairColor: (value) => (HAIR_COLORS[value] || HAIR_COLORS.black).base,
  outfitColor: (value) => (OUTFIT_COLORS[value] || OUTFIT_COLORS.navy).base,
  background: (value) => {
    const bg = BACKGROUNDS[value] || BACKGROUNDS.blue;
    return `linear-gradient(180deg, ${bg.top}, ${bg.bottom})`;
  },
};

// Traits grouped into scannable sections; every key in AVATAR_OPTIONS appears exactly once.
const GROUPS = [
  { title: "Face", keys: ["skin", "faceShape", "brows", "eyes", "nose", "mouth"] },
  { title: "Hair", keys: ["hair", "hairColor"] },
  { title: "Clothing & extras", keys: ["outfit", "outfitColor", "accessory"] },
  { title: "Vibe", keys: ["pose", "background"] },
];

const humanise = (value) =>
  value
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

// One trait rendered as a native-radio group of visual chips (no dropdown).
const TraitGroup = ({ traitKey, label, options, value, onChange, traits }) => {
  const swatch = SWATCH_KEYS.has(traitKey);
  return (
    <fieldset className="avatar-trait" role="radiogroup" aria-label={label}>
      <legend>{label}</legend>
      <div className={`avatar-chips${swatch ? " avatar-chips--swatch" : " avatar-chips--thumb"}`}>
        {options.map((option) => {
          const active = value === option;
          const id = `avatar-${traitKey}-${option}`;
          return (
            <label key={option} className={`avatar-chip${active ? " is-active" : ""}`} htmlFor={id}>
              <input
                type="radio"
                id={id}
                name={`avatar-${traitKey}`}
                value={option}
                checked={active}
                onChange={() => onChange(option)}
              />
              {swatch ? (
                <span
                  className="avatar-swatch"
                  style={{ background: SWATCH_COLOR[traitKey](option) }}
                  aria-hidden="true"
                />
              ) : (
                <span className="avatar-thumb" aria-hidden="true">
                  <Avatar
                    config={encodeAvatarConfig({ ...traits, [traitKey]: option })}
                    size={44}
                    pose={traitKey === "pose" ? undefined : "portrait"}
                    label=""
                  />
                </span>
              )}
              <span className="avatar-chip-label">{humanise(option)}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

const AvatarBuilder = ({ value, onChange }) => {
  const traits = decodeAvatarConfig(value);

  const update = (key, next) => {
    onChange(encodeAvatarConfig({ ...traits, [key]: next }));
  };

  const shuffle = () => {
    const next = {};
    Object.entries(AVATAR_OPTIONS).forEach(([key, options]) => {
      next[key] = options[Math.floor(Math.random() * options.length)];
    });
    onChange(encodeAvatarConfig(next));
  };

  return (
    <fieldset className="avatar-builder">
      <legend>Your avatar</legend>

      <div className="avatar-preview">
        <Avatar config={value} size={80} label="Avatar preview" />
        <div className="avatar-preview-copy">
          <strong>Preview</strong>
          <Button variant="secondary" onClick={shuffle}>
            <Icon name="shuffle" size={16} /> Shuffle
          </Button>
        </div>
      </div>

      <div className="avatar-groups">
        {GROUPS.map((group) => (
          <section className="avatar-group" key={group.title}>
            <h3 className="avatar-group-title">{group.title}</h3>
            {group.keys.map((key) => (
              <TraitGroup
                key={key}
                traitKey={key}
                label={LABELS[key]}
                options={AVATAR_OPTIONS[key]}
                value={traits[key]}
                onChange={(next) => update(key, next)}
                traits={traits}
              />
            ))}
          </section>
        ))}
      </div>
    </fieldset>
  );
};

export default AvatarBuilder;
