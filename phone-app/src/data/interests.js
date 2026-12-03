// Interests people can pick, used for matching pen pals
export const INTERESTS = [
  "🍳 Cooking", "🌱 Gardening", "📚 Reading", "🧩 Puzzles", "🎵 Music", "⚽ Football", "🚶 Walking",
  "🎨 Art", "🎬 Films", "🎮 Gaming", "🐾 Animals", "🧶 Crafts", "✈️ Travel", "💻 Coding",
  "🏃 Fitness", "👶 Parenting", "🤝 Volunteering", "🙏 Faith",
];
const byWord = Object.fromEntries(INTERESTS.map((i) => [i.split(" ").slice(1).join(" "), i]));
export const interest = (word) => byWord[word] || word;

// Age bands shown on profiles (never the exact age or date of birth)
export const ageBandFor = (age) => {
  if (age == null) return "";
  if (age < 16) return "13–15";
  if (age < 18) return "16–17";
  if (age < 25) return "18–24";
  if (age < 35) return "25–34";
  if (age < 50) return "35–49";
  if (age < 65) return "50–64";
  if (age < 75) return "65–74";
  return "75+";
};
