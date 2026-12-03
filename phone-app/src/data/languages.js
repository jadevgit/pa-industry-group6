// Languages people can say they speak fluently. Pen pals are only matched
// with people who share at least one language. Names are shown in English
// with the language's own name, so everyone can find theirs.
export const LANGUAGES = [
  { id: "en", name: "English", native: "English" },
  { id: "bsl", name: "British Sign Language", native: "BSL" },
  { id: "cy", name: "Welsh", native: "Cymraeg" },
  { id: "gd", name: "Scottish Gaelic", native: "Gàidhlig" },
  { id: "ga", name: "Irish", native: "Gaeilge" },
  { id: "pl", name: "Polish", native: "Polski" },
  { id: "ro", name: "Romanian", native: "Română" },
  { id: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { id: "ur", name: "Urdu", native: "اردو" },
  { id: "bn", name: "Bengali", native: "বাংলা" },
  { id: "gu", name: "Gujarati", native: "ગુજરાતી" },
  { id: "hi", name: "Hindi", native: "हिन्दी" },
  { id: "ta", name: "Tamil", native: "தமிழ்" },
  { id: "ar", name: "Arabic", native: "العربية" },
  { id: "so", name: "Somali", native: "Soomaali" },
  { id: "tr", name: "Turkish", native: "Türkçe" },
  { id: "ku", name: "Kurdish", native: "Kurdî" },
  { id: "fa", name: "Persian (Farsi)", native: "فارسی" },
  { id: "es", name: "Spanish", native: "Español" },
  { id: "pt", name: "Portuguese", native: "Português" },
  { id: "fr", name: "French", native: "Français" },
  { id: "it", name: "Italian", native: "Italiano" },
  { id: "de", name: "German", native: "Deutsch" },
  { id: "lt", name: "Lithuanian", native: "Lietuvių" },
  { id: "uk", name: "Ukrainian", native: "Українська" },
  { id: "ru", name: "Russian", native: "Русский" },
  { id: "zh", name: "Chinese (Mandarin)", native: "中文" },
  { id: "yue", name: "Cantonese", native: "粵語" },
  { id: "tl", name: "Tagalog", native: "Tagalog" },
  { id: "yo", name: "Yoruba", native: "Yorùbá" },
  { id: "tw", name: "Twi", native: "Twi" },
  { id: "sw", name: "Swahili", native: "Kiswahili" },
];
const BY_ID = Object.fromEntries(LANGUAGES.map((l) => [l.id, l]));
export const languageName = (id) => BY_ID[id]?.name || id;
export const languageLabel = (id) => {
  const l = BY_ID[id];
  if (!l) return id;
  return l.native && l.native !== l.name ? `${l.name} · ${l.native}` : l.name;
};
export const sharedLanguages = (a = [], b = []) => a.filter((x) => b.includes(x));

// Website accounts have no language field, so the phone app stores them as
// interests like "Speaks Polish" on the matching website account.
export const toWebTags = (ids = []) => ids.map((id) => `Speaks ${languageName(id)}`);
export const fromWebTags = (interests = []) =>
  interests.filter((i) => /^Speaks /.test(i)).map((i) => LANGUAGES.find((l) => `Speaks ${l.name}` === i)?.id).filter(Boolean);
