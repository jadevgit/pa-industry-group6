// Accessibility settings: dyslexia-friendly font and the narrator voice.
// Both are saved in this browser and switched on with a class on <html>.
const FONT_KEY = "ada-dyslexia-font";
const VOICE_KEY = "ada-narrator";

const read = (k) => { try { return localStorage.getItem(k) === "on"; } catch { return false; } };
const write = (k, on) => { try { localStorage.setItem(k, on ? "on" : "off"); } catch {} };

// ---------- dyslexia-friendly font (OpenDyslexic, free licence) ----------
export const getDyslexiaFont = () => read(FONT_KEY);
export const applyDyslexiaFont = (on) => {
  document.documentElement.classList.toggle("dyslexia-font", !!on);
  write(FONT_KEY, on);
};

// ---------- narrator: reads things out loud when you tap them ----------
export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;
export const getNarrator = () => read(VOICE_KEY);

let voice = null;
const pickVoice = () => {
  if (!canSpeak()) return null;
  const vs = window.speechSynthesis.getVoices();
  voice = vs.find((v) => v.lang === "en-GB") || vs.find((v) => v.lang?.startsWith("en")) || null;
  return voice;
};

export const speak = (text, { force = false } = {}) => {
  if (!canSpeak() || (!force && !getNarrator())) return;
  const clean = String(text || "").replace(/\s+/g, " ").trim().slice(0, 600);
  if (!clean) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  u.voice = voice || pickVoice();
  u.lang = "en-GB";
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
};
export const stopSpeaking = () => { if (canSpeak()) window.speechSynthesis.cancel(); };

// What to say for the thing that was tapped
const SAYABLE = "button, a, [role=button], [role=tab], [role=radio], label, input, select, textarea, h1, h2, h3, p, li, .ios-list-row, .bubble, .settings-row-title, .ios-list-text, .ios-footnote, .swipe-card, .card";
const textFor = (el) => {
  if (!el) return "";
  if (el.matches("input, textarea")) {
    const label = el.getAttribute("aria-label") || el.labels?.[0]?.innerText || el.placeholder || "Text box";
    return el.value ? `${label}: ${el.value}` : label;
  }
  if (el.matches("select")) return `${el.getAttribute("aria-label") || "Menu"}: ${el.options[el.selectedIndex]?.text || ""}`;
  return el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "";
};
const onTap = (e) => {
  if (!getNarrator()) return;
  const el = e.target.closest?.(SAYABLE);
  if (el) speak(textFor(el));
};

export const applyNarrator = (on, { announce = false } = {}) => {
  write(VOICE_KEY, on);
  document.documentElement.classList.toggle("narrator-on", !!on);
  if (!on) stopSpeaking();
  if (on && announce) speak("Narrator is on. Tap anything and I'll read it out loud.", { force: true });
};

// Called once when the app starts
export const initAccessibility = () => {
  applyDyslexiaFont(getDyslexiaFont());
  document.documentElement.classList.toggle("narrator-on", getNarrator());
  if (canSpeak()) {
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }
  document.addEventListener("click", onTap, true);
};
