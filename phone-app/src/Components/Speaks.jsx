import { languageName } from "../data/languages";

// "Speaks English, Polish" with the languages you share in green
const Speaks = ({ langs = [], mine = [] }) => (langs.length ? (
  <div className="speaks">
    🗣️ Speaks{" "}
    {langs.map((l, i) => (
      <span key={l}>{i ? ", " : ""}{mine.includes(l) ? <b>{languageName(l)}</b> : languageName(l)}</span>
    ))}
  </div>
) : null);
export default Speaks;
