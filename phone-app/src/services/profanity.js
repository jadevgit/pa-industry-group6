// =====================================================================
// Automatic bad-language detection (swearing, slurs, abuse).
//
// Catches the usual tricks: CAPITALS, repeated letters (fuuuck),
// symbols and numbers (f*ck, sh1t, n1gg3r, ni99er), and s p a c e d /
// d.o.t.t.e.d letters. Matches whole words, so ordinary words like
// "Scunthorpe", "assess", "class", "cocktail", "snigger" or "Niger" are fine.
//
// Health words (sex, vagina, penis, period, rape...) are deliberately NOT
// blocked: people must be able to talk about their health and to tell
// someone if something bad has happened to them.
//
// WARNING: this file contains offensive words. They are here only so the
// app can block them.
// =====================================================================

// ---------- whole words (plurals/-ing/-ed etc. are caught automatically) ----------
const GENERAL = [
  "fuck", "fucker", "fucking", "fuckin", "fucked", "fuckface", "fuckhead", "fuckwit", "fuckboy", "motherfucker",
  "motherfucking", "mofo", "fck", "fuk", "fking", "fkn", "fcking", "fuq", "phuck", "feck", "stfu", "gtfo", "wtf",
  "shit", "shite", "shitty", "shithead", "shitface", "bullshit", "horseshit", "dipshit", "shithole", "shitbag",
  "cunt", "cunty", "twat", "wanker", "wank", "wanking", "tosser", "bellend", "knobhead", "nobhead",
  "bitch", "bitchy", "sonofabitch", "bastard", "bollocks", "bollox", "arsehole", "asshole", "arse", "ass", "asshat",
  "jackass", "dumbass", "fatass", "dickhead", "dick", "dickwad", "prick", "piss", "pissed", "pisshead", "pissflaps",
  "bugger", "minger", "slag", "skank", "slut", "whore", "thot", "douche", "douchebag",
  "scumbag", "cocksucker", "cock", "cockhead", "pussy", "tits", "titties", "titty", "boobies", "jizz", "cum",
  "cumshot", "spunk", "blowjob", "handjob", "rimjob", "dildo", "porn", "porno", "wankstain", "jerkoff", 
];
const SLURS = [
  // racist / ethnic
  "nigger", "nigga", "niggah", "niggaz", "nigguh", "nigra", "negroid", "coon", "jigaboo", "jiggaboo", "sambo",
  "golliwog", "wog", "darkie", "darky", "spic", "spick", "spik", "wetback", "beaner", "chink",
  "chinky", "gook", "zipperhead", "jap", "paki", "pakis", "raghead", "towelhead", "kike", "kyke", "yid",
  "heeb", "hymie", "pikey", "gyppo", "gippo", "redskin", "squaw", "halfbreed", "mulatto", "honky",
  "honkey", "abo", "boong",
  // homophobic / transphobic
  "fag", "faggot", "faggy", "fagot", "dyke", "lesbo", "poof", "poofter", "poofta", "homo", "tranny", "shemale",
  "ladyboy", "trannie",
  // ableist
  "retard", "retarded", "tard", "libtard", "spaz", "spazz", "spastic", "spacker", "mong", "mongoloid", 
  "windowlicker",
];
// ---------- extra list ----------
// From "List of Dirty, Naughty, Obscene, and Otherwise Bad Words" (English)
// https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words
// Licence: CC BY 4.0. Health/safety words and everyday words were removed (see notes above).
const LDNOOBW_WORDS = ["2g1c", "acrotomophilia", "anilingus", "apeshit", "arsehole", "ass", "asshole", "assmunch", "autoerotic", "babeland", "bangbros", "bangbus", "bareback", "barenaked", "bastard", "bastardo", "bastinado", "bbw", "bdsm", "beaner", "beaners", "beastiality", "bestiality", "bimbos", "birdlock", "bitch", "bitches", "blowjob", "blumpkin", "bollocks", "boner", "bukkake", "bulldyke", "bullshit", "bunghole", "buttcheeks", "butthole", "camgirl", "camslut", "camwhore", "carpetmuncher", "circlejerk", "clit", "clusterfuck", "cock", "cocks", "coon", "coons", "coprolagnia", "coprophilia", "cornhole", "creampie", "cum", "cumming", "cumshot", "cumshots", "cunnilingus", "cunt", "darkie", "deepthroat", "dendrophilia", "dick", "dildo", "dingleberries", "dingleberry", "doggiestyle", "doggystyle", "dolcett", "dommes", "dvda", "ecchi", "erotism", "fag", "faggot", "fecal", "felch", "fellatio", "feltch", "femdom", "figging", "fingerbang", "fisting", "footjob", "frotting", "fuck", "fuckin", "fucking", "fucktards", "fudgepacker", "futanari", "gangbang", "goatcx", "goatse", "gokkun", "goodpoop", "goregasm", "guro", "handjob", "hentai", "homoerotic", "honkey", "hooker", "jailbait", "jigaboo", "jiggaboo", "jiggerboo", "jizz", "juggs", "kike", "kinbaku", "kinkster", "knobbing", "livesex", "milf", "mong", "motherfucker", "muffdiving", "nambla", "nawashi", "negro", "neonazi", "nigga", "nigger", "nimphomania", "nsfw", "nutten", "nympho", "nymphomania", "octopussy", "omorashi", "orgy", "paki", "pedobear", "pegging", "pikey", "pissing", "pisspig", "ponyplay", "poof", "poon", "poontang", "poopchute", "porn", "porno", "pornography", "pthc", "pubes", "punany", "pussy", "queaf", "queef", "quim", "raghead", "rimjob", "rimming", "schlong", "scissoring", "sexcam", "sexo", "shemale", "shibari", "shit", "shitblimp", "shitty", "shota", "shrimping", "skeet", "slanteye", "slut", "snowballing", "sodomize", "spastic", "spic", "splooge", "spooge", "spunk", "strapon", "strappado", "swastika", "threesome", "throating", "thumbzilla", "tit", "tits", "titties", "titty", "tosser", "towelhead", "tranny", "tribadism", "tubgirl", "twat", "upskirt", "urophilia", "vibrator", "vorarephilia", "voyeurweb", "voyuer", "wank", "wetback", "whore", "worldsex", "xxx", "yaoi", "yiffy", "zoophilia"];
const LDNOOBW_PHRASES = ["2 girls 1 cup", "alabama hot pocket", "alaskan pipeline", "auto erotic", "baby batter", "baby juice", "ball gag", "ball gravy", "ball kicking", "ball licking", "ball sack", "ball sucking", "barely legal", "beaver cleaver", "beaver lips", "big breasts", "big knockers", "big tits", "black cock", "blonde action", "blonde on blonde action", "blow job", "blow your load", "blue waffle", "booty call", "brown showers", "brunette action", "bullet vibe", "bung hole", "carpet muncher", "chocolate rosebuds", "cleveland steamer", "clover clamps", "deep throat", "dirty pillows", "dirty sanchez", "dog style", "doggie style", "doggy style", "donkey punch", "double dong", "double penetration", "dp action", "dry hump", "eat my ass", "female squirting", "foot fetish", "fuck buttons", "fudge packer", "g spot", "gang bang", "gay sex", "giant cock", "girl on top", "girls gone wild", "golden shower", "goo girl", "group sex", "hand job", "hot carl", "jack off", "jail bait", "jerk off", "leather restraint", "leather straight jacket", "lemon party", "make me come", "male squirting", "menage a trois", "missionary position", "mound of venus", "mr hands", "muff diver", "nig nog", "nsfw images", "one cup two girls", "one guy one jar", "phone sex", "piece of shit", "piss pig", "pleasure chest", "pole smoker", "poop chute", "prince albert piercing", "raging boner", "reverse cowgirl", "rosy palm", "rosy palm and her 5 sisters", "rusty trombone", "s m", "shaved beaver", "shaved pussy", "splooge moose", "strap on", "style doggy", "suicide girls", "sultry women", "tea bagging", "tub girl", "two girls one cup", "urethra play", "venus mound", "violet wand", "wet dream", "white power", "wrapping men", "wrinkled starfish", "yellow showers"];
// ---------- phrases (checked with spaces normalised) ----------
const PHRASES = [
  "kill yourself", "kill urself", "kill your self", "kys", "go die", "neck yourself", "hang yourself",
  "sand nigger", "porch monkey", "camel jockey", "slant eye", "slant eyes", "batty boy", "batty man",
  "window licker", "son of a bitch", "piece of shit", "go to hell", "suck my dick", "suck my cock",
];
// ---------- patterns for the worst slurs (catch any spelling) ----------
const PATTERNS = [
  /\bn+[i!1|y]+g{2,}(e+r+|a+|a+h+|a+z+|u+h+|e+r+z+|r+)/, // n-word variants (needs "gg": "Niger" is fine)
  /\bn+[i1!|]+g+[e3]+r+s?\b/,                          // n1ger / niger (only as a whole word with an insult form)
  /\bf+[a@4]+g+(o+t+s*|s+|g+o+t+)?\b/,                 // f-slur
  /\bk+[iy]+k+e+s?\b/,                                 // anti-Semitic slur
  /\br+e+t+a+r+d+(e+d+|s+)?\b/,                         // ableist slur
  /\bf+u+c*k+/,                                        // fuck + anything starting with it
  /\bc+u+n+t+/,                                        // c-word + anything starting with it
];
// Words with a * or symbol in place of letters, e.g. "f*ck", "sh!t", "n*gger"
const MASKED = [
  /\bf[\W_]?[u*@#]?[\W_]?c[\W_]?k/i,
  /\bs[\W_]?h[\W_]?[i1!*][\W_]?t\b/i,
  /\bc[\W_]?[u*][\W_]?n[\W_]?t\b/i,
  /\bn[\W_*]{1,2}gg[\W_]?[e3a*]/i,
];

// Look-alike characters -> letters
const LEET = { "0": "o", "1": "i", "!": "i", "|": "i", "3": "e", "4": "a", "@": "a", "$": "s", "5": "s", "7": "t",
  "9": "g", "6": "g", "8": "b", "€": "e", "£": "e", "*": "u", "+": "t" };

// Everyday words removed from the list on purpose: nip (to the shops), knob (door),
// hoe (garden), git, sod, tinker, cracker, golly, spook, puss, numpty.
// The "niger" pattern above would also hit the country Niger: allow those
const ALLOW = new Set(["niger", "nigeria", "nigerian", "nigerien", "niggle", "niggles", "niggling", "snigger",
  "sniggering", "scunthorpe", "cockpit", "cocktail", "cocktails", "cockney", "cockerel", "cockroach", "peacock",
  "hancock", "dickens", "dickson", "japan", "japanese", "nipple", "spice", "spicy", "assess", "assessment", "class",
  "classic", "passion", "grass", "glass", "mass", "brass", "bass", "pass", "massage", "assist", "assume", "hello",
  "shell", "therapist", "analysis", "analyse", "tinkerbell", "crackers", "homosexual", "homophobia", "homophobic",
  "homework", "homemade", "spooky", "gitlab", "github", "sodium", "soda", "sodden", "bugle", "cumbria", "cumulative",
  "cucumber", "document", "circumstance", "scrap", "skunk", "hoes", "shoe", "shoes", "pussycat", "titanic", "title",
  "titles", "constitution", "prickly", "dickie", "faggots" /* UK food (meatballs) */]);

const STRONG = new Set([...GENERAL, ...SLURS, ...LDNOOBW_WORDS]);

const toLetters = (text) =>
  String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // remove accents
    .replace(/[0134@$5798|!€£*+6]/g, (c) => LEET[c] || c)
    .replace(/(.)\1{2,}/g, "$1$1"); // fuuuuck -> fuuck

// Try a word, then without common endings, then with all repeats squashed
const SUFFIXES = ["s", "es", "ed", "ing", "in", "er", "ers", "y", "ies", "z"];
const isBadWord = (w) => {
  if (!w || ALLOW.has(w)) return false;
  const forms = new Set([w, w.replace(/(.)\1+/g, "$1")]);
  for (const f of [...forms]) for (const s of SUFFIXES) if (f.length > s.length + 2 && f.endsWith(s)) forms.add(f.slice(0, -s.length));
  for (const f of forms) if (STRONG.has(f)) return true;
  return false;
};
const matchPatterns = (t) => {
  for (const re of PATTERNS) {
    const m = t.match(re);
    if (m) {
      // make sure the whole word it sits in isn't an allowed word
      const word = (t.slice(m.index).match(/^[a-z]+/) || [m[0]])[0];
      if (!ALLOW.has(word)) return m[0];
    }
  }
  return null;
};

// Returns the first bad word found, or null if the text is fine
export const findProfanity = (text) => {
  if (!text) return null;
  const raw = String(text);
  for (const re of MASKED) {
    const m = raw.match(re);
    if (m) return m[0];
  }
  const t = toLetters(raw);
  const spaced = ` ${t.replace(/[^a-z]+/g, " ").trim()} `;

  // phrases
  for (const p of PHRASES) if (spaced.includes(` ${p} `)) return p;
  for (const p of LDNOOBW_PHRASES) if (spaced.includes(` ${p} `)) return p;
  if (raw.includes("\u{1F595}")) return "middle finger emoji";

  // single words
  const words = spaced.trim().split(" ");
  for (const w of words) if (isBadWord(w)) return w;

  // patterns on the whole text
  const pat = matchPatterns(spaced);
  if (pat) return pat;

  // s p a c e d   o u t  /  d.o.t.t.e.d  letters: join runs of single letters
  const runs = spaced.match(/(?:\b[a-z] ){2,}[a-z]\b/g) || [];
  for (const run of runs) {
    const joined = run.replace(/ /g, "");
    if (isBadWord(joined) || matchPatterns(` ${joined} `)) return joined;
  }
  // words split with dots/dashes inside, e.g. "n.i.g.g.e.r" already handled above;
  // also try the text with ALL spaces removed for short messages (e.g. "f uck")
  if (t.length <= 40) {
    const squashed = t.replace(/[^a-z]+/g, "");
    const hit = matchPatterns(` ${squashed} `);
    if (hit && words.length <= 4) return hit;
  }
  return null;
};

export const STRIKES_BEFORE_BAN = 3; // strike 1, 2, 3 (last chance), then the 4th is a ban
