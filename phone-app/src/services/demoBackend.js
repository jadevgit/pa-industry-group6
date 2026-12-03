// =====================================================================
// DEMO BACKEND — a pretend server that lives inside the browser.
//
// The app talks to "the server" exactly like it would for real, but in
// demo mode every request is answered here instead, and everything is
// saved in this browser's localStorage. No internet or database needed.
//
// It follows the same safety rules as the real backend:
//   - you must be 13+ to sign up
//   - under-18s can only pen-pal other 13-17s (adults only with adults)
//   - under-18s never have contact details shared
//   - reports are saved and can block the person
//   - Developer mode needs the admin password ("pass")
//
// Turn it off (use a real server) with REACT_APP_USE_LIVE_API=true
// =====================================================================
import { AxiosError } from "axios";
import { PERSONAS, PERSONA_PASSWORD, dobForAge as personaDob } from "../data/personas";
import { interest, ageBandFor } from "../data/interests";
import { findProfanity, STRIKES_BEFORE_BAN } from "./profanity";

const DB_KEY = "ada-demo-db-v7";
export const GROUP_CHAT_ID = "forum-ada";
const ADMIN_PASSWORD = "pass";
const MIN_AGE = 13;

// ---------- small helpers ----------
const now = () => new Date().toISOString();
const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const daysAgo = (d, h = 0) => new Date(Date.now() - d * 864e5 - h * 36e5).toISOString();
const dobForAge = (age) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - age);
  d.setMonth(d.getMonth() - 3);
  return d.toISOString().slice(0, 10);
};
// Not real security: just so passwords aren't stored as plain text in the demo
const hash = (s) => {
  let h = 5381;
  for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
  return `demo$${(h >>> 0).toString(36)}`;
};

export const ageFromDob = (dob) => {
  if (!dob) return null;
  const d = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const t = new Date();
  let age = t.getFullYear() - d.getFullYear();
  const m = t.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && t.getDate() < d.getDate())) age -= 1;
  return age;
};
const ageGroup = (dob) => {
  const a = ageFromDob(dob);
  if (a === null) return "unknown";
  return a < 18 ? "under18" : "adult";
};
const canConnect = (a, b) => (a === "under18" || b === "under18" ? a === b : true);
const canShareContact = (a, b) => a !== "under18" && b !== "under18";

// ---------- pen-pal matching: interests and how people like to write ----------
const I = (...w) => w.map(interest);
const PROFILE_EXTRAS = {
  "demo-margaret": [I("Puzzles", "Gardening", "Reading"), "written"],
  "demo-george": [I("Music", "Volunteering", "Walking"), "both"],
  "demo-sunita": [I("Cooking", "Walking"), "written"],
  "demo-tom": [I("Films", "Walking", "Football"), "digital"],
  "demo-brian": [I("Football", "Films"), "digital"],
  "demo-amira": [I("Art", "Reading", "Gaming"), "digital"],
  "demo-josh": [I("Coding", "Football", "Gaming"), "both"],
  "demo-lily": [I("Animals", "Cooking"), "written"],
  "persona-julia": [I("Puzzles", "Reading", "Fitness"), "written"],
  "persona-rishi": [I("Coding", "Music"), "digital"],
  "persona-darren": [I("Walking", "Fitness"), "both"],
  "persona-ella": [I("Cooking", "Fitness"), "both"],
  "persona-sara": [I("Parenting", "Cooking"), "digital"],
  "persona-priya": [I("Puzzles", "Films"), "digital"],
};
// Languages each demo member speaks (pen pals must share at least one)
const DEMO_LANGUAGES = {
  "demo-margaret": ["en"], "demo-george": ["en", "yo"], "demo-sunita": ["en", "gu", "hi"], "demo-tom": ["en"],
  "demo-brian": ["en"], "demo-amira": ["en", "ar"], "demo-josh": ["en"], "demo-lily": ["en", "fr"],
  "demo-pat": ["en", "ga"], "demo-harold": ["en", "cy"], "demo-rosa": ["en", "es"], "demo-kwame": ["en", "tw"],
  "demo-mei": ["zh", "en"], "demo-zara": ["en", "so"], "demo-ollie": ["en"], "demo-noor": ["en", "ur", "pa"],
  "demo-wiktor": ["pl"], "demo-ana": ["ro", "it"],
  "persona-julia": ["en"], "persona-rishi": ["en"], "persona-darren": ["en"], "persona-ella": ["en"],
  "persona-sara": ["en"], "persona-priya": ["en"], admin: ["en"],
};
const applyExtras = (users) => users.forEach((u) => {
  const x = PROFILE_EXTRAS[u._id];
  if (x && !u.interests) { [u.interests, u.prefers] = x; }
  if (!u.languages && DEMO_LANGUAGES[u._id]) u.languages = DEMO_LANGUAGES[u._id];
});
const sharesLanguage = (a, b) => {
  const la = a?.languages || [], lb = b?.languages || [];
  return la.some((x) => lb.includes(x));
};

// ---------- starter data ----------
const av = (skin, hair, hairColor, background, accessory = "none") => ({
  skin, hair, hairColor, background, accessory, eyes: "happy", mouth: "smile", expression: "smile",
});
const person = (id, displayName, username, age, area, bio, avatar, extra = {}) => ({
  _id: id, displayName, username, email: `${username}@example.com`,
  passwordHash: hash("password123"), dateOfBirth: dobForAge(age), ageVerified: true,
  area: { label: area }, bio, avatar, photo: null, isDemo: true, isBot: true, createdAt: daysAgo(30), ...extra,
});

// Extra demo members, so there are plenty of people to swipe through
function swipeBots() {
  return [
    person("demo-pat", "Pat O'Brien", "pat_ob", 79, "York",
      "Widowed last year. My grandkids say I write a lovely letter!", av("pale", "curly", "gray", "purple"),
      { interests: I("Reading", "Faith", "Crafts"), prefers: "written" }),
    person("demo-harold", "Harold Price", "harold_p", 84, "Cardiff",
      "Former postman, so of course I'd love a written pen pal.", av("pale", "short", "gray", "blue", "glasses"),
      { interests: I("Walking", "Puzzles", "Travel"), prefers: "written" }),
    person("demo-rosa", "Rosa M.", "rosa_m", 45, "Bristol",
      "Allotment, sourdough and far too many cats.", av("tan", "curly", "brown", "green"),
      { interests: I("Gardening", "Cooking", "Animals"), prefers: "both" }),
    person("demo-kwame", "Kwame A.", "kwame_a", 27, "Leeds",
      "Night-shift nurse. Quiet hours are perfect for a good chat.", av("brown", "short", "black", "orange"),
      { interests: I("Music", "Fitness", "Films"), prefers: "digital" }),
    person("demo-mei", "Mei L.", "mei_l", 22, "Manchester",
      "Uni student a long way from home. Bubble tea and board games.", av("pale", "long", "black", "purple"),
      { interests: I("Gaming", "Art", "Travel"), prefers: "digital" }),
    person("demo-wiktor", "Wiktor N.", "wiktor_n", 71, "Nottingham",
      "Retired engineer from Kraków. I'd love someone to talk to in Polish.", av("pale", "short", "gray", "blue", "glasses"),
      { interests: I("Puzzles", "Football", "Music"), prefers: "written" }),
    person("demo-ana", "Ana P.", "ana_p", 38, "Leicester",
      "Nurse, mum of two, missing home. Vorbesc română!", av("tan", "long", "brown", "purple"),
      { interests: I("Cooking", "Walking", "Parenting"), prefers: "digital" }),
    person("demo-zara", "Zara H.", "zara_h", 17, "Leeds",
      "Year 12, doing A-level art. Postcards are my love language 💌", av("brown", "curly", "black", "orange"),
      { interests: I("Art", "Music", "Crafts"), prefers: "written" }),
    person("demo-ollie", "Ollie T.", "ollie_t", 13, "Nottingham",
      "Year 8. Football, Minecraft and my dog Biscuit.", av("warm", "short", "blonde", "blue"),
      { interests: I("Football", "Gaming", "Animals"), prefers: "both" }),
    person("demo-noor", "Noor S.", "noor_s", 15, "Leicester",
      "Love baking and K-dramas. Want a pen pal to swap recipes with!", av("tan", "long", "black", "green"),
      { interests: I("Cooking", "Films", "Reading"), prefers: "written" }),
  ];
}

const seed = () => {
  const users = [
    // adults
    person("demo-margaret", "Margaret Hughes", "margaret_h", 72, "Liverpool",
      "Retired librarian. Love crosswords, gardening and a good natter over tea.", av("pale", "curly", "gray", "green")),
    person("demo-george", "George Okafor", "george_o", 66, "Pimlico",
      "Ex-bus driver, now volunteering at the community café. Big jazz fan.", av("brown", "short", "gray", "orange", "glasses")),
    person("demo-sunita", "Sunita Patel", "sunita_p", 58, "Leicester",
      "Love cooking and walking. Looking for someone to swap recipes with!", av("tan", "long", "black", "purple")),
    person("demo-tom", "Tom Fletcher", "tom_f", 34, "Victoria",
      "Moved to London for work last year and still finding my feet.", av("warm", "short", "brown", "blue")),
    person("demo-brian", "Brian Walsh", "brian_w", 61, "Manchester",
      "Football, fishing and old films. Just joined.", av("pale", "short", "gray", "gray"), { ageVerified: false }),
    // 13-17 (teen safe mode)
    person("demo-amira", "Amira K.", "amira_k", 15, "Croydon",
      "Year 11. I draw, read manga and want to get better at chess.", av("tan", "long", "black", "purple")),
    person("demo-josh", "Josh M.", "josh_m", 16, "Lewisham",
      "Into coding and football. New school this year.", av("warm", "short", "brown", "green")),
    person("demo-lily", "Lily R.", "lily_r", 14, "Brighton",
      "Love animals and baking. Looking for a pen pal to write to!", av("pale", "long", "red", "orange"), { ageVerified: false }),
  ];
  const forums = [
    { _id: "forum-ada", name: "Ada Group Chat", kind: "topic", topic: "Testers",
      description: "Chat with everyone trying Ada today 👋", createdBy: "admin", createdAt: daysAgo(30), isGroupChat: true },
    { _id: "forum-tea", name: "Tea & a Chat", kind: "topic", topic: "Friendship",
      description: "A friendly place to say hello and talk about your day.", createdBy: "demo-margaret", createdAt: daysAgo(20) },
    { _id: "forum-garden", name: "Gardening Corner", kind: "topic", topic: "Hobbies",
      description: "Swap tips, seeds and photos of what's growing.", createdBy: "demo-george", createdAt: daysAgo(15) },
    { _id: "forum-pimlico", name: "Pimlico & Victoria", kind: "local", areaLabel: "Pimlico",
      description: "Local news, walks and meet-ups near you.", createdBy: "demo-george", createdAt: daysAgo(10) },
    { _id: "forum-newcity", name: "New to the City", kind: "topic", topic: "Friendship",
      description: "Just moved? Find people to explore with.", createdBy: "demo-tom", createdAt: daysAgo(8) },
  ];
  const posts = [
    { _id: "post-ada-welcome", forumId: "forum-ada", authorId: "admin",
      body: "Welcome to Ada Group Chat! 👋 Say hi to everyone. Please be kind — the safety team can see this chat. 🛡️",
      createdAt: daysAgo(0, 2) },
    { _id: newId(), forumId: "forum-tea", authorId: "demo-margaret", body: "Morning all! The sun's finally out in Liverpool ☀️ What's everyone up to today?", createdAt: daysAgo(0, 3) },
    { _id: newId(), forumId: "forum-tea", authorId: "demo-george", body: "Off to the café to help with the lunch club. Always nice to see the regulars.", createdAt: daysAgo(0, 2) },
    { _id: newId(), forumId: "forum-tea", authorId: "demo-sunita", body: "Trying a new dal recipe tonight. Happy to share if anyone wants it!", createdAt: daysAgo(0, 1) },
    { _id: newId(), forumId: "forum-garden", authorId: "demo-george", body: "My tomatoes have gone mad this year. Anyone want some seedlings?", createdAt: daysAgo(2) },
    { _id: newId(), forumId: "forum-garden", authorId: "demo-margaret", body: "Yes please George! Mine didn't take at all.", createdAt: daysAgo(1, 20) },
    { _id: newId(), forumId: "forum-pimlico", authorId: "demo-tom", body: "Anyone fancy a walk along the river on Saturday morning?", createdAt: daysAgo(1) },
    { _id: newId(), forumId: "forum-newcity", authorId: "demo-tom", body: "Six months in and still don't really know anyone. Any tips?", createdAt: daysAgo(3) },
    { _id: newId(), forumId: "forum-newcity", authorId: "demo-sunita", body: "Join a class! I met my best friend at a pottery course.", createdAt: daysAgo(2, 12) },
  ];
  users.push(...swipeBots());
  // The six PA personas - real people play these, so they never auto-reply
  PERSONAS.forEach((pz) => users.push({
    _id: `persona-${pz.key}`, displayName: pz.displayName, username: pz.username,
    email: `${pz.username}@example.com`, passwordHash: hash(PERSONA_PASSWORD),
    dateOfBirth: personaDob(pz.age), ageVerified: true, area: { label: pz.area }, bio: pz.bio,
    avatar: pz.avatar, photo: pz.photo || null, isDemo: true, isPersona: true, personaTag: pz.tag, createdAt: daysAgo(40),
  }));

  // Who is already pen pals with whom (same age group only, of course)
  const pals = [];
  const messages = [];
  const link = (a, b, convo = [], kind = "digital") => {
    const pal = { _id: `pal-${a}-${b}`, userA: a, userB: b, kind, createdAt: daysAgo(6) };
    pals.push(pal);
    convo.forEach(([from, body], i) => messages.push({
      _id: newId(), palId: pal._id, from, body, createdAt: daysAgo(0, convo.length - i + 1),
    }));
  };
  link("persona-julia", "demo-margaret", [
    ["demo-margaret", "Morning Julia! Did you finish that crossword in the paper?"],
    ["persona-julia", "Nearly! 14 across beat me. How are you, love?"],
    ["demo-margaret", "Not bad at all. Fancy a cuppa at the library café on Thursday?"],
  ]);
  link("persona-julia", "persona-darren", [
    ["persona-darren", "Hi Julia, lovely to meet you on here. How was chair yoga this week?"],
    ["persona-julia", "Hello Darren! Hard work but I did all three sessions 😊"],
  ]);
  link("persona-darren", "demo-george", [
    ["demo-george", "Darren! Any luck with the knee? Still on for a gentle walk?"],
  ]);
  link("persona-rishi", "demo-george", [
    ["persona-rishi", "Hi George, my dad's a big jazz fan too. Might bring him to the café!"],
    ["demo-george", "Please do! Thursdays are jazz afternoons. He'll be very welcome."],
  ]);
  link("persona-rishi", "persona-priya");
  link("persona-sara", "demo-sunita", [
    ["demo-sunita", "Hello Sara! How are you feeling this week?"],
    ["persona-sara", "Tired but excited! Only 12 weeks to go."],
  ]);
  link("persona-sara", "persona-priya");
  link("persona-ella", "demo-amira", [
    ["demo-amira", "Heyy Ella! Did you try that veggie pasta recipe? 🍝"],
    ["persona-ella", "Yes it was sooo good!! Sending you a pic later"],
  ]);

  // Written pen pals (real letters, tracked through the Soul Space safe mailbox)
  link("persona-julia", "demo-sunita", [], "written");
  link("persona-ella", "demo-josh", [], "written");
  const letters = seedLetters();

  const req = (from, to, message) => ({
    _id: newId(), fromUser: from, toUser: to, kind: from === "demo-brian" ? "written" : "digital", message, status: "pending",
    createdAt: daysAgo(0, 5), updatedAt: daysAgo(0, 5),
  });
  const palRequests = [
    req("demo-brian", "persona-julia", "Hello Julia, I'm new here too. Fancy being pen pals?"),
    req("demo-lily", "persona-ella", "Hi! I love baking too, want to be pen pals?"),
    req("demo-tom", "persona-priya", "Hey! Saw you like pub quizzes, want to swap tips?"),
  ];

  // The safety team's account ("Log in as" -> Admin, password: pass)
  users.push({
    _id: "admin", displayName: "Soul Space Safety Team", username: "admin", email: "",
    passwordHash: hash(ADMIN_PASSWORD), dateOfBirth: personaDob(35), ageVerified: true,
    area: { label: "" }, bio: "", avatar: av("warm", "short", "black", "blue"), photo: null,
    isDemo: true, isAdmin: true, createdAt: daysAgo(60),
  });

  // An example report already waiting for the admin, with the chat that caused it
  link("demo-sunita", "demo-brian", [
    ["demo-brian", "Hi Sunita, lovely to meet you!"],
    ["demo-sunita", "Hello Brian, nice to meet you too."],
    ["demo-brian", "I'm in a bit of a pickle. Could you lend me £200? I'll pay you back next week."],
    ["demo-sunita", "Sorry Brian, I don't feel comfortable with that."],
    ["demo-brian", "Go on, just send me your bank details and I'll sort it out for you."],
  ]);
  const reports = [{
    _id: "report-example", reporterId: "demo-sunita", targetId: "demo-brian", reason: "personal_info",
    details: "He keeps asking for money and my bank details.", context: "pals",
    status: "open", createdAt: daysAgo(0, 1),
  }];
  const blocks = [{ by: "demo-sunita", user: "demo-brian", createdAt: daysAgo(0, 1) }];

  applyExtras(users);
  return { users, forums, posts, palRequests, pals, messages, letters, reports, blocks, flags: [], sessions: {} };
};

// ---------- written pen pals: letter tracking ----------
// Letters never go straight to someone's home. They go to the Soul Space safe mailbox,
// the safety team checks them, then they're forwarded. So nobody ever learns
// a pen pal's home address. Each letter has a timeline; the stage is worked
// out from the clock. New letters in the demo move fast so you can watch them.
const MIN = 60e3;
const HOUR = 60 * MIN;
const timeline = (start, steps) => {
  const t = new Date(start).getTime();
  return { postedAt: new Date(t).toISOString(), mailboxAt: new Date(t + steps[0]).toISOString(),
    transitAt: new Date(t + steps[1]).toISOString(), deliveredAt: new Date(t + steps[2]).toISOString() };
};
const DEMO_STEPS = [15e3, 30e3, 75e3]; // a demo letter arrives in about a minute
const letter = (palId, from, to, label, start, steps) => ({ _id: newId(), palId, from, to, label, ...timeline(start, steps) });
function seedLetters() {
  const t = Date.now();
  const day = 24 * HOUR;
  const J = "pal-persona-julia-demo-sunita";
  const E = "pal-persona-ella-demo-josh";
  return [
    letter(J, "demo-sunita", "persona-julia", "Letter + a pressed flower", t - 9 * day, [day, 2 * day, 3 * day]),
    letter(J, "persona-julia", "demo-sunita", "Reply with the crossword", t - 4 * day, [day, 2 * day, 3 * day]),
    letter(J, "demo-sunita", "persona-julia", "Birthday card", t - 2 * day, [day, 1.6 * day, 3 * day]),
    letter(E, "demo-josh", "persona-ella", "Drawing of my cat", t - 5 * day, [day, 2 * day, 3 * day]),
    letter(E, "persona-ella", "demo-josh", "Recipe card 🍝", t - 1.3 * day, [0.5 * day, day, 2.5 * day]),
  ];
}
const STAGES = ["posted", "mailbox", "transit", "delivered"];
export const letterStage = (l, at = Date.now()) => {
  if (at >= new Date(l.deliveredAt).getTime()) return "delivered";
  if (at >= new Date(l.transitAt).getTime()) return "transit";
  if (at >= new Date(l.mailboxAt).getTime()) return "mailbox";
  return "posted";
};
const letterOut = (l) => ({ ...withId(l), stage: letterStage(l), step: STAGES.indexOf(letterStage(l)) });

// Old saved demos (before written pals existed) get upgraded in place
const migrate = (db) => {
  if (!db) return db;
  if (!db.messages) db.messages = [];
  if (!db.flags) db.flags = [];
  const have = new Set(db.users.map((u) => u._id));
  db.users.push(...swipeBots().filter((u) => !have.has(u._id)));
  applyExtras(db.users);
  const team = db.users.find((u) => u._id === "admin");
  if (team && team.displayName === "Ada Safety Team") team.displayName = "Soul Space Safety Team"; // app was renamed
  if (!db.letters) {
    db.pals.forEach((p) => { if (p.kind === "penpal" || p.kind === "email_pal") p.kind = "digital"; });
    db.palRequests.forEach((r) => { if (r.kind === "penpal" || r.kind === "email_pal") r.kind = "digital"; });
    const add = (a, b) => {
      if (db.pals.some((p) => (p.userA === a && p.userB === b) || (p.userA === b && p.userB === a))) return;
      if (!db.users.some((u) => u._id === a) || !db.users.some((u) => u._id === b)) return;
      db.pals.push({ _id: `pal-${a}-${b}`, userA: a, userB: b, kind: "written", createdAt: new Date(Date.now() - 6 * 864e5).toISOString() });
    };
    add("persona-julia", "demo-sunita");
    add("persona-ella", "demo-josh");
    db.letters = seedLetters();
  }
  return db;
};

// ---------- storage ----------
// Read fresh from storage on every request, so two tabs or windows on the
// same device see each other's messages straight away
let cache = null;
const load = () => {
  try {
    const raw = localStorage.getItem(DB_KEY);
    cache = raw ? JSON.parse(raw) : cache || seed();
  } catch {
    cache = cache || seed();
  }
  return migrate(cache);
};
const save = () => {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(cache));
  } catch {
    // Storage full (e.g. big photo) - keep going in memory
  }
};
export const resetDemoData = async () => {
  cache = seed();
  save();
  // Shared mode: reset the laptop's copy for everyone too
  try {
    await pushShared(0, cache, true);
  } catch {}
};

// ---------- shapes the app expects ----------
const publicUser = (u) => ({
  _id: u._id, id: u._id, username: u.username, displayName: u.displayName, bio: u.bio || "",
  avatar: u.avatar || {}, photo: u.photo || null, area: u.area || { label: "" },
  ageGroup: ageGroup(u.dateOfBirth), ageVerified: !!u.ageVerified, isDemo: !!u.isDemo, createdAt: u.createdAt,
  isGuest: !!u.isGuest, isPersona: !!u.isPersona, personaTag: u.personaTag || "", isAnonymous: !!u.isAnonymous, isAdaGuest: !!u.isAdaGuest,
  interests: u.interests || [], prefers: u.prefers || "both", ageBand: ageBandFor(ageFromDob(u.dateOfBirth)),
  languages: u.languages || [],
});
// What you see about yourself (includes your own DOB and email)
const selfUser = (u) => ({
  ...publicUser(u), email: u.email || "", dateOfBirth: u.dateOfBirth || null, isAdmin: !!u.isAdmin,
  // Warnings from the safety team that this person hasn't seen yet
  warnings: (u.warnings || []).filter((w) => !w.acknowledged),
  strikes: u.strikes || 0,
});
const withId = (x) => ({ ...x, id: x._id });

// ---------- errors ----------
class HttpError extends Error {
  constructor(status, detail, extra = {}) {
    super(detail);
    this.status = status;
    this.detail = detail;
    this.extra = extra;
  }
}
const fail = (status, detail, extra) => {
  throw new HttpError(status, detail, extra);
};

// ---------- auth ----------
const currentUser = (db, headers) => {
  const auth = headers?.Authorization || headers?.authorization || "";
  const token = String(auth).replace(/^Bearer\s+/i, "");
  const uid = token && db.sessions[token];
  const user = uid && db.users.find((u) => u._id === uid);
  return user || null;
};
const SUSPENDED = "This account has been suspended by the Soul Space safety team.";

// Swear filter: the message is NOT sent. Strike 1, 2, 3 (last chance), then banned.
const screen = (db, me, text, where) => {
  const word = findProfanity(text);
  if (!word) return;
  if (!me) fail(422, "Please don't use rude words.", { profanity: true, strike: 0 });
  me.strikes = (me.strikes || 0) + 1;
  const banned = me.strikes > STRIKES_BEFORE_BAN;
  db.flags.push({
    _id: newId(), userId: me._id, text: String(text).slice(0, 500), word, where,
    strike: me.strikes, autoBanned: banned, status: "active", createdAt: now(),
  });
  if (banned) {
    me.banned = true;
    me.bannedAt = now();
    me.bannedReason = "Automatic: repeated bad language";
    me.autoBanned = true;
    fail(403, SUSPENDED, { profanity: true, strike: me.strikes, banned: true });
  }
  fail(422, "Message not sent: it contains language that isn't allowed.", {
    profanity: true, strike: me.strikes, lastChance: me.strikes === STRIKES_BEFORE_BAN,
  });
};
// Names are just refused (no strike) before an account exists
const cleanName = (name) => {
  if (findProfanity(name)) fail(422, "Please choose a different name.", { profanity: true, strike: 0 });
};
const requireUser = (db, headers) => {
  const u = currentUser(db, headers) || fail(401, "Please log in again.");
  if (u.banned) fail(403, SUSPENDED);
  return u;
};
const startSession = (db, user) => {
  const token = `demo-${newId()}${newId()}`;
  db.sessions[token] = user._id;
  return token;
};
const isBlocked = (db, a, b) =>
  db.blocks.some((x) => (x.by === a && x.user === b) || (x.by === b && x.user === a));

// A demo member sends the new person a pen-pal request (same age group), so
// there's something to try straight away
const welcomeRequest = (db, user) => {
  const group = ageGroup(user.dateOfBirth);
  const from = db.users.find(
    (u) => u.isDemo && u.ageVerified && canConnect(group, ageGroup(u.dateOfBirth))
      && (group === "under18" ? ageGroup(u.dateOfBirth) === "under18" : ageGroup(u.dateOfBirth) === "adult")
  );
  if (!from) return;
  db.palRequests.push({
    _id: newId(), fromUser: from._id, toUser: user._id, kind: "digital",
    message: group === "under18"
      ? "Hi! Saw you just joined. Want to be pen pals? 😊"
      : "Hello! I'm new here too. Fancy being pen pals?",
    status: "pending", createdAt: now(), updatedAt: now(),
  });
};

// Demo members say yes to your request after a few seconds
const autoAccept = (db) => {
  const t = Date.now();
  let changed = false;
  db.palRequests.forEach((r) => {
    const to = db.users.find((u) => u._id === r.toUser);
    if (r.status === "pending" && to?.isBot && t - new Date(r.createdAt).getTime() > 4000) {
      r.status = "accepted";
      r.updatedAt = now();
      db.pals.push({ _id: newId(), userA: r.fromUser, userB: r.toUser, kind: r.kind, createdAt: now() });
      changed = true;
    }
  });
  return changed;
};

// ---------- the routes ----------
const routes = [];
const route = (method, pattern, handler) => {
  const keys = [];
  const re = new RegExp(`^${pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return "([^/]+)"; })}/?$`);
  routes.push({ method, re, keys, handler });
};

// Accounts
route("post", "/auth/register", (db, { body }) => {
  const displayName = String(body.displayName || "").trim();
  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!displayName) fail(422, "Please enter your name.");
  cleanName(displayName);
  cleanName(username);
  if (username.length < 3 || username.length > 40) fail(422, "Username must be 3 to 40 characters.");
  if (password.length < 8) fail(422, "Password must be at least 8 characters.");
  const age = ageFromDob(body.dateOfBirth);
  if (age === null) fail(422, "Please enter your date of birth.");
  if (age < MIN_AGE) fail(422, `You need to be at least ${MIN_AGE} to join.`);
  if (age > 120) fail(422, "Please check your date of birth.");
  if (db.users.some((u) => u.username === username)) fail(409, "That username is taken.");
  const user = {
    _id: newId(), displayName, username, email: String(body.email || "").trim(),
    passwordHash: hash(password), dateOfBirth: body.dateOfBirth, ageVerified: false,
    area: { label: "" }, bio: "", avatar: av("warm", "short", "brown", "blue"), photo: null,
    isDemo: false, isGuest: !!body.isGuest, createdAt: now(),
  };
  db.users.push(user);
  welcomeRequest(db, user);
  return { status: 201, data: { token: startSession(db, user), user: selfUser(user) } };
});

// Anonymous: just a display name. Username is picked for you: guest1, guest2...
// Anonymous people can read forums and talk to professionals, but can't post
// in forums or use pen pals (they haven't proved their age).
route("post", "/auth/anonymous", (db, { body }) => {
  const displayName = String(body.displayName || "").trim().slice(0, 30);
  if (!displayName) fail(422, "Please choose a display name.");
  cleanName(displayName);
  let n = db.users.filter((u) => u.isAnonymous).length + 1;
  while (db.users.some((u) => u.username === `guest${n}`)) n += 1;
  const user = {
    _id: newId(), displayName, username: `guest${n}`, email: "", passwordHash: "",
    dateOfBirth: null, ageVerified: false, area: { label: "" }, bio: "",
    avatar: av("warm", "short", "brown", "gray"), photo: null,
    isDemo: false, isGuest: true, isAnonymous: true, createdAt: now(),
  };
  db.users.push(user);
  return { status: 201, data: { token: startSession(db, user), user: selfUser(user) } };
});

const noAnonymous = (me, what) => {
  if (me.isAnonymous) fail(403, `Create a free account to ${what}.`);
};

// "Log in as Ada": a quick guest for testers, with every feature.
// Username is picked for you: Ada_member1, Ada_member2...
route("post", "/auth/ada-guest", (db, { body }) => {
  const displayName = String(body.displayName || "").trim().slice(0, 30);
  if (!displayName) fail(422, "Please type a display name.");
  cleanName(displayName);
  let n = 1;
  while (db.users.some((u) => u.username.toLowerCase() === `ada_member${n}`)) n += 1;
  const colours = ["blue", "green", "orange", "purple"];
  const user = {
    _id: newId(), displayName, username: `Ada_member${n}`, email: "", passwordHash: "",
    dateOfBirth: personaDob(body.ageGroup === "under18" ? 15 : 30), ageVerified: false, area: { label: "" }, bio: "",
    avatar: av(["pale", "warm", "tan", "brown"][n % 4], ["short", "long", "curly"][n % 3], "brown", colours[n % 4]),
    photo: null, isDemo: false, isGuest: true, isAdaGuest: true, createdAt: now(),
  };
  db.users.push(user);
  welcomeRequest(db, user);
  return { status: 201, data: { token: startSession(db, user), user: selfUser(user) } };
});
// Ada Group Chat is only for people who used "Log in as Ada" (and the safety team)
const canUseGroupChat = (me) => !!(me && (me.isAdaGuest || me.isAdmin));
const onlyGroupChat = (me, forumId) => {
  if (forumId === GROUP_CHAT_ID && !canUseGroupChat(me)) {
    fail(403, "Ada Group Chat is only for people who logged in as Ada.");
  }
};

route("post", "/auth/login", (db, { body }) => {
  const username = String(body.username || "").trim().toLowerCase();
  const user = db.users.find((u) => u.username === username || (u.email && u.email.toLowerCase() === username));
  if (!user || !user.passwordHash || user.passwordHash !== hash(body.password)) fail(401, "Wrong username or password.");
  if (user.banned) fail(403, SUSPENDED);
  return { data: { token: startSession(db, user), user: selfUser(user) } };
});

route("get", "/auth/me", (db, { headers }) => ({ data: selfUser(requireUser(db, headers)) }));
// Logging out only forgets the login in that tab, so another tab or window
// that shares the same login keeps working
route("post", "/auth/logout", () => ({ status: 204, data: null }));

route("patch", "/users/me", (db, { headers, body }) => {
  const user = requireUser(db, headers);
  screen(db, user, `${body.displayName || ""} ${body.bio || ""}`, "Profile");
  ["displayName", "bio", "email"].forEach((k) => {
    if (typeof body[k] === "string") user[k] = body[k].trim();
  });
  if ("photo" in body) user.photo = body.photo || null;
  if (body.area) user.area = { label: String(body.area.label || body.area) };
  if (Array.isArray(body.languages)) {
    const langs = [...new Set(body.languages.map(String))].slice(0, 12);
    if (!langs.length) fail(422, "Choose at least one language you speak.");
    user.languages = langs;
    // Pending requests with people who don't share a language are dropped
    db.palRequests.forEach((r) => {
      if (r.status !== "pending" || (r.fromUser !== user._id && r.toUser !== user._id)) return;
      const other = db.users.find((u) => u._id === (r.fromUser === user._id ? r.toUser : r.fromUser));
      if (other && !sharesLanguage(user, other)) { r.status = "declined"; r.updatedAt = now(); }
    });
  }
  if (body.dateOfBirth !== undefined) {
    if (user.ageVerified) fail(400, "Your date of birth is locked because your age is verified.");
    const age = ageFromDob(body.dateOfBirth);
    if (age === null || age < MIN_AGE) fail(422, `You need to be at least ${MIN_AGE} to use Soul Space.`);
    user.dateOfBirth = body.dateOfBirth;
  }
  return { data: selfUser(user) };
});

route("post", "/users/me/verify-age", (db, { headers }) => {
  const user = requireUser(db, headers);
  if (!user.dateOfBirth) fail(400, "Add your date of birth first.");
  user.ageVerified = true;
  return { data: selfUser(user) };
});

// People you're allowed to pen-pal with (same age group, not blocked, not already linked)
route("get", "/users/nearby", (db, { headers, query }) => {
  const me = requireUser(db, headers);
  if (me.isAnonymous) return { data: [] };
  const mine = ageGroup(me.dateOfBirth);
  const linked = new Set();
  db.pals.forEach((p) => {
    if (p.userA === me._id) linked.add(p.userB);
    if (p.userB === me._id) linked.add(p.userA);
  });
  db.palRequests.forEach((r) => {
    if (r.status === "pending" && r.fromUser === me._id) linked.add(r.toUser);
    if (r.status === "pending" && r.toUser === me._id) linked.add(r.fromUser);
  });
  // Only people who speak at least one of the same languages
  if (!(me.languages || []).length) return { data: [] };
  const list = db.users.filter(
    (u) => u._id !== me._id && !u.isAdmin && !u.banned && !u.isAnonymous && !linked.has(u._id) && !isBlocked(db, me._id, u._id)
      && canConnect(mine, ageGroup(u.dateOfBirth)) && sharesLanguage(me, u)
  );
  // Swipe filters: age range, written/digital, interests (exact ages stay on the server)
  const q = query || {};
  const minAge = Number(q.minAge) || 0;
  const maxAge = Number(q.maxAge) || 200;
  const want = q.type === "written" || q.type === "digital" ? q.type : "";
  const likes = String(q.interests || "").split(",").filter(Boolean);
  const out = list
    .filter((u) => {
      const a = ageFromDob(u.dateOfBirth);
      return a === null || (a >= minAge && a <= maxAge);
    })
    .filter((u) => !want || !u.prefers || u.prefers === "both" || u.prefers === want)
    .map((u) => ({ u, shared: likes.filter((x) => (u.interests || []).includes(x)) }))
    .filter((x) => !likes.length || x.shared.length > 0)
    .sort((a, b) => b.shared.length - a.shared.length);
  return {
    data: out.map(({ u, shared }) => ({
      ...publicUser(u), sharedInterests: shared,
      sharedLanguages: (u.languages || []).filter((l) => (me.languages || []).includes(l)),
    })),
  };
});

route("get", "/users/:id", (db, { params }) => {
  const u = db.users.find((x) => x._id === params.id) || fail(404, "User not found.");
  return { data: publicUser(u) };
});

// Safety
// ----- "is typing..." -----
// room = "forum-ada" (group chat) or a pal id (pen-pal chat)
const TYPING_MS = 4000;
const canUseRoom = (db, me, room) => {
  if (room === GROUP_CHAT_ID) return canUseGroupChat(me);
  return db.pals.some((p) => p._id === room && (p.userA === me._id || p.userB === me._id));
};
route("post", "/typing/:room", (db, { headers, params }) => {
  const me = requireUser(db, headers);
  if (!canUseRoom(db, me, params.room)) fail(403, "Not allowed.");
  db.typing = db.typing || {};
  const room = (db.typing[params.room] = db.typing[params.room] || {});
  const t = Date.now();
  room[me._id] = t;
  Object.keys(room).forEach((id) => { if (t - room[id] > TYPING_MS * 2) delete room[id]; });
  return { data: { ok: true } };
});
route("get", "/typing/:room", (db, { headers, params }) => {
  const me = requireUser(db, headers);
  if (!canUseRoom(db, me, params.room)) return { data: [] };
  const room = (db.typing || {})[params.room] || {};
  const t = Date.now();
  const names = Object.entries(room)
    .filter(([id, at]) => id !== me._id && t - at < TYPING_MS)
    .map(([id]) => db.users.find((u) => u._id === id))
    .filter((u) => u && !u.banned)
    .map((u) => ({ id: u._id, name: u.displayName }));
  return { data: names };
});
// Stop showing "typing" as soon as the message is sent
const stopTyping = (db, me, room) => {
  if (db.typing?.[room]) delete db.typing[room][me._id];
};

// Check text that isn't saved here (e.g. chats with professionals)
route("post", "/moderation/check", (db, { headers, body }) => {
  const me = requireUser(db, headers);
  screen(db, me, body.text, body.where || "Chat");
  return { data: { ok: true } };
});

route("post", "/reports", (db, { headers, body }) => {
  const me = requireUser(db, headers);
  const target = db.users.find((u) => u._id === body.targetUserId) || fail(404, "User not found.");
  if (target._id === me._id) fail(400, "You can't report yourself.");
  db.reports.push({
    _id: newId(), reporterId: me._id, targetId: target._id, reason: body.reason || "other",
    details: String(body.details || "").slice(0, 1000), context: body.context || "pals",
    status: "open", createdAt: now(),
  });
  if (body.block) {
    if (!db.blocks.some((b) => b.by === me._id && b.user === target._id)) {
      db.blocks.push({ by: me._id, user: target._id, createdAt: now() });
    }
    db.palRequests.forEach((r) => {
      const between = (r.fromUser === me._id && r.toUser === target._id) || (r.fromUser === target._id && r.toUser === me._id);
      if (between && r.status === "pending") r.status = "declined";
    });
  }
  return { status: 201, data: { ok: true, blocked: !!body.block } };
});

// Forums
const forumOut = (f) => withId(f);
route("get", "/forums", (db, { headers }) => {
  const me = currentUser(db, headers);
  const list = db.forums.filter((f) => f._id !== GROUP_CHAT_ID || canUseGroupChat(me));
  // Group chat first, then newest
  return { data: [...list].sort((a, b) => (a.isGroupChat ? -1 : b.isGroupChat ? 1 : a.createdAt < b.createdAt ? 1 : -1)).map(forumOut) };
});
route("post", "/forums", (db, { headers, body }) => {
  const me = requireUser(db, headers);
  noAnonymous(me, "start a forum");
  const name = String(body.name || "").trim();
  if (!name) fail(422, "Please give the forum a name.");
  screen(db, me, `${name} ${body.description || ""}`, "New forum");
  const f = {
    _id: newId(), name, kind: body.kind === "local" ? "local" : "topic", topic: body.topic || "",
    description: String(body.description || "").trim(), areaLabel: body.areaLabel || me.area?.label || "",
    createdBy: me._id, createdAt: now(),
  };
  db.forums.push(f);
  return { status: 201, data: forumOut(f) };
});
route("get", "/forums/:id", (db, { params, headers }) => (onlyGroupChat(currentUser(db, headers), params.id), {
  data: forumOut(db.forums.find((f) => f._id === params.id) || fail(404, "Forum not found.")),
}));
const postOut = (db, p) => {
  const a = db.users.find((u) => u._id === p.authorId);
  return {
    ...withId(p), authorName: a?.displayName || "Former member", authorUsername: a?.username || "",
    authorAvatar: a?.avatar || {}, authorPhoto: a?.photo || null,
    authorBanned: !!a?.banned, authorIsAdmin: !!a?.isAdmin, authorIsAdaGuest: !!a?.isAdaGuest,
    removedByAdmin: !!p.removedByAdmin,
  };
};
route("get", "/forums/:id/posts", (db, { params, headers }) => {
  const me = currentUser(db, headers);
  onlyGroupChat(me, params.id);
  if (me?.banned) fail(403, SUSPENDED);
  const list = db.posts
    .filter((p) => p.forumId === params.id && !(me && isBlocked(db, me._id, p.authorId)))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return { data: list.map((p) => postOut(db, p)) };
});
route("post", "/forums/:id/posts", (db, { params, headers, body }) => {
  const me = requireUser(db, headers);
  onlyGroupChat(me, params.id);
  noAnonymous(me, "post in forums");
  if (!db.forums.some((f) => f._id === params.id)) fail(404, "Forum not found.");
  const text = String(body.body || "").trim();
  if (!text) fail(422, "Write something first.");
  screen(db, me, text, params.id === GROUP_CHAT_ID ? "Ada Group Chat" : "Forum post");
  if (text.length > 2000) fail(422, "Posts can be up to 2000 characters.");
  const p = { _id: newId(), forumId: params.id, authorId: me._id, body: text, createdAt: now() };
  stopTyping(db, me, params.id);
  db.posts.push(p);
  return { status: 201, data: postOut(db, p) };
});
route("delete", "/posts/:id", (db, { params, headers }) => {
  const me = requireUser(db, headers);
  const p = db.posts.find((x) => x._id === params.id) || fail(404, "Post not found.");
  if (p.authorId === me._id) {
    db.posts = db.posts.filter((x) => x._id !== p._id);
    return { status: 204, data: null };
  }
  if (!me.isAdmin) fail(403, "You can only delete your own posts.");
  // The safety team removes it but leaves a note, so everyone sees moderation happening
  p.removedByAdmin = true;
  p.removedAt = now();
  p.originalBody = p.body;
  p.body = "";
  return { status: 204, data: null };
});

// Pals
route("post", "/pals/requests", (db, { headers, body }) => {
  const me = requireUser(db, headers);
  noAnonymous(me, "find pen pals");
  const to = db.users.find((u) => u._id === body.toUser) || fail(404, "User not found.");
  if (to._id === me._id) fail(400, "You can't pen-pal yourself.");
  if (isBlocked(db, me._id, to._id)) fail(403, "You can't contact this person.");
  if (!canConnect(ageGroup(me.dateOfBirth), ageGroup(to.dateOfBirth))) {
    fail(403, "For safety, pen pals have to be in the same age group.");
  }
  if (!sharesLanguage(me, to)) fail(403, "You can only be pen pals with people who speak one of your languages.");
  const dup = db.palRequests.some((r) => r.status === "pending"
    && ((r.fromUser === me._id && r.toUser === to._id) || (r.fromUser === to._id && r.toUser === me._id)));
  if (dup) fail(409, "There's already a request between you two.");
  screen(db, me, body.message, "Pen pal request");
  const r = {
    _id: newId(), fromUser: me._id, toUser: to._id, kind: body.kind === "written" ? "written" : "digital",
    message: String(body.message || "").slice(0, 500), status: "pending", createdAt: now(), updatedAt: now(),
  };
  db.palRequests.push(r);
  return { status: 201, data: withId(r) };
});
route("get", "/pals/requests", (db, { headers }) => {
  const me = requireUser(db, headers);
  if (autoAccept(db)) save();
  return {
    data: db.palRequests
      .filter((r) => (r.fromUser === me._id || r.toUser === me._id) && !isBlocked(db, r.fromUser, r.toUser))
      .map(withId),
  };
});
route("patch", "/pals/requests/:id", (db, { params, headers, body }) => {
  const me = requireUser(db, headers);
  const r = db.palRequests.find((x) => x._id === params.id) || fail(404, "Request not found.");
  if (r.toUser !== me._id) fail(403, "This request isn't for you.");
  if (r.status !== "pending") fail(400, "This request has already been answered.");
  const from = db.users.find((u) => u._id === r.fromUser);
  if (body.status === "accepted") {
    if (!from || !canConnect(ageGroup(me.dateOfBirth), ageGroup(from.dateOfBirth))) {
      fail(403, "For safety, pen pals have to be in the same age group.");
    }
    if ((me.languages || []).length && !sharesLanguage(me, from)) {
      fail(403, "You don't share a language with this person, so you can't be pen pals.");
    }
    db.pals.push({ _id: newId(), userA: r.fromUser, userB: r.toUser, kind: r.kind, createdAt: now() });
  }
  r.status = body.status === "accepted" ? "accepted" : "declined";
  r.updatedAt = now();
  return { data: withId(r) };
});
route("get", "/pals", (db, { headers }) => {
  const me = requireUser(db, headers);
  if (autoAccept(db)) save();
  const users = Object.fromEntries(db.users.map((u) => [u._id, u]));
  return {
    data: db.pals
      .filter((p) => (p.userA === me._id || p.userB === me._id) && !isBlocked(db, p.userA, p.userB))
      .map((p) => {
        const other = users[p.userA === me._id ? p.userB : p.userA];
        const msgs = db.messages.filter((m) => m.palId === p._id);
        const last = msgs[msgs.length - 1] || null;
        const ls = (db.letters || []).filter((l) => l.palId === p._id);
        const lastLetter = ls.sort((a, b) => (a.postedAt > b.postedAt ? 1 : -1))[ls.length - 1] || null;
        return {
          ...withId(p), lastMessage: last ? withId(last) : null, otherIsBot: !!other?.isBot,
          lastLetter: lastLetter ? letterOut(lastLetter) : null,
        };
      })
      .sort((a, b) => ((b.lastMessage?.createdAt || b.createdAt) > (a.lastMessage?.createdAt || a.createdAt) ? 1 : -1)),
  };
});

// ----- Messages between pen pals -----
const TEEN_REPLIES = [
  "Haha same 😂 what are you up to this weekend?",
  "That's so cool! I've been revising all day 😩",
  "Omg yes! What music are you into?",
  "Nice!! Talk later, mum's calling me for tea 🍕",
];
const ADULT_REPLIES = [
  "Oh that's lovely to hear! How's your week been?",
  "Ha! You've made me smile. What have you got planned today?",
  "I know exactly what you mean. It's nice to have someone to chat to.",
  "Lovely. Speak again soon, take care of yourself!",
];
const palFor = (db, me, palId) =>
  db.pals.find((p) => p._id === palId && (p.userA === me._id || p.userB === me._id)) || fail(404, "Pal not found.");

// Demo "bot" members write back a few seconds after you message them
const botReply = (db, pal) => {
  const msgs = db.messages.filter((m) => m.palId === pal._id);
  const last = msgs[msgs.length - 1];
  if (!last) return false;
  const bot = db.users.find((u) => u.isBot && (u._id === pal.userA || u._id === pal.userB));
  if (!bot || last.from === bot._id) return false;
  if (Date.now() - new Date(last.createdAt).getTime() < 3000) return false;
  const lines = ageGroup(bot.dateOfBirth) === "under18" ? TEEN_REPLIES : ADULT_REPLIES;
  const sent = msgs.filter((m) => m.from === bot._id).length;
  db.messages.push({ _id: newId(), palId: pal._id, from: bot._id, body: lines[sent % lines.length], createdAt: now() });
  return true;
};

route("get", "/pals/:id/messages", (db, { params, headers }) => {
  const me = requireUser(db, headers);
  const pal = palFor(db, me, params.id);
  botReply(db, pal);
  return { data: db.messages.filter((m) => m.palId === pal._id).map(withId) };
});
route("post", "/pals/:id/messages", (db, { params, headers, body }) => {
  const me = requireUser(db, headers);
  const pal = palFor(db, me, params.id);
  if (isBlocked(db, pal.userA, pal.userB)) fail(403, "You can't message this person.");
  const text = String(body.body || "").trim();
  if (!text) fail(422, "Write a message first.");
  screen(db, me, text, "Pen pal chat");
  if (text.length > 1000) fail(422, "Messages can be up to 1000 characters.");
  const m = { _id: newId(), palId: pal._id, from: me._id, body: text, createdAt: now() };
  stopTyping(db, me, pal._id);
  db.messages.push(m);
  return { status: 201, data: withId(m) };
});
// Demo pen pals write back once your letter has arrived
const letterReply = (db, pal) => {
  const bot = db.users.find((u) => u.isBot && (u._id === pal.userA || u._id === pal.userB));
  if (!bot) return false;
  const ls = db.letters.filter((l) => l.palId === pal._id).sort((a, b) => (a.postedAt > b.postedAt ? 1 : -1));
  const last = ls[ls.length - 1];
  if (!last || last.from === bot._id || letterStage(last) !== "delivered") return false;
  const lines = ageGroup(bot.dateOfBirth) === "under18" ? ["Postcard from the seaside 🏖️", "Comic I drew for you", "Friendship bracelet"] : ["Thank-you card", "Letter + seeds from my garden", "Newspaper crossword"];
  const n = ls.filter((l) => l.from === bot._id).length;
  db.letters.push(letter(pal._id, bot._id, last.from, lines[n % lines.length], Date.now(), DEMO_STEPS));
  return true;
};
route("get", "/pals/:id/letters", (db, { params, headers }) => {
  const me = requireUser(db, headers);
  const pal = palFor(db, me, params.id);
  if (letterReply(db, pal)) save();
  return {
    data: db.letters.filter((l) => l.palId === pal._id)
      .sort((a, b) => (a.postedAt < b.postedAt ? 1 : -1)).map(letterOut),
  };
});
route("post", "/pals/:id/letters", (db, { params, headers, body }) => {
  const me = requireUser(db, headers);
  const pal = palFor(db, me, params.id);
  if (pal.kind !== "written") fail(400, "This is a digital pen pal. Send them a message instead.");
  if (isBlocked(db, pal.userA, pal.userB)) fail(403, "You can't write to this person.");
  const label = String(body.label || "").trim().slice(0, 60) || "Letter";
  screen(db, me, label, "Letter label");
  const to = pal.userA === me._id ? pal.userB : pal.userA;
  const l = letter(pal._id, me._id, to, label, Date.now(), DEMO_STEPS);
  db.letters.push(l);
  return { status: 201, data: letterOut(l) };
});

route("get", "/pals/:id/contact", (db, { params, headers }) => {
  const me = requireUser(db, headers);
  const pal = db.pals.find((p) => p._id === params.id && (p.userA === me._id || p.userB === me._id))
    || fail(404, "Pal not found.");
  const other = db.users.find((u) => u._id === (pal.userA === me._id ? pal.userB : pal.userA));
  const allowed = other && canShareContact(ageGroup(me.dateOfBirth), ageGroup(other.dateOfBirth));
  return { data: { kind: pal.kind, email: allowed ? other.email || null : null, postal: null } };
});

route("post", "/users/me/warnings/ack", (db, { headers }) => {
  const me = requireUser(db, headers);
  (me.warnings || []).forEach((w) => { w.acknowledged = true; });
  return { data: selfUser(me) };
});

// Developer mode / safety team: the admin password, or logged in as the admin account
const checkAdmin = (headers, db) => {
  const pw = headers?.["X-Admin-Password"] || headers?.["x-admin-password"];
  if (pw === ADMIN_PASSWORD) return;
  const u = db && currentUser(db, headers);
  if (u?.isAdmin) return;
  fail(401, "Wrong admin password.");
};

route("delete", "/admin/messages/:id", (db, { headers, params }) => {
  checkAdmin(headers, db);
  const m = db.messages.find((x) => x._id === params.id) || fail(404, "Message not found.");
  m.removedByAdmin = true;
  m.originalBody = m.body;
  m.body = "";
  return { status: 204, data: null };
});

// ----- Safety team: automatic swear detection -----
route("get", "/admin/flags", (db, { headers }) => {
  checkAdmin(headers, db);
  const byId = Object.fromEntries(db.users.map((u) => [u._id, u]));
  return {
    data: [...db.flags].reverse().map((f) => {
      const u = byId[f.userId];
      return {
        ...withId(f),
        user: u ? { ...publicUser(u), banned: !!u.banned, strikes: u.strikes || 0 } : null,
      };
    }),
  };
});
// Override: the filter got it wrong -> take the strike away (and lift an automatic ban)
route("post", "/admin/flags/:id/override", (db, { headers, params }) => {
  checkAdmin(headers, db);
  const f = db.flags.find((x) => x._id === params.id) || fail(404, "Not found.");
  if (f.status !== "overridden") {
    f.status = "overridden";
    f.overriddenAt = now();
    const u = db.users.find((x) => x._id === f.userId);
    if (u) {
      u.strikes = Math.max(0, (u.strikes || 0) - 1);
      if (u.banned && u.autoBanned && u.strikes <= STRIKES_BEFORE_BAN) {
        u.banned = false;
        u.autoBanned = false;
      }
    }
  }
  return { data: withId(f) };
});
route("post", "/admin/flags/:id/reset", (db, { headers, params }) => {
  checkAdmin(headers, db);
  const f = db.flags.find((x) => x._id === params.id) || fail(404, "Not found.");
  const u = db.users.find((x) => x._id === f.userId);
  if (u) {
    u.strikes = 0;
    u.banned = false;
    u.autoBanned = false;
    db.flags.filter((x) => x.userId === u._id).forEach((x) => { x.status = "overridden"; });
  }
  return { data: withId(f) };
});

// ----- Safety team: reports, chat logs, warnings and bans -----
const reportOut = (db, r) => {
  const byId = (id) => db.users.find((u) => u._id === id);
  const reporter = byId(r.reporterId);
  const target = byId(r.targetId);
  const pal = db.pals.find((p) =>
    (p.userA === r.reporterId && p.userB === r.targetId) || (p.userA === r.targetId && p.userB === r.reporterId));
  const chat = pal ? db.messages.filter((m) => m.palId === pal._id).map((m) => ({ ...withId(m), body: m.removedByAdmin ? m.originalBody : m.body })) : [];
  const person = (u) => (u ? { ...publicUser(u), banned: !!u.banned, warningCount: (u.warnings || []).length } : null);
  return {
    ...withId(r), reporter: person(reporter), target: person(target), chat,
    otherReports: db.reports.filter((x) => x.targetId === r.targetId && x._id !== r._id).length,
  };
};
route("get", "/admin/reports", (db, { headers }) => {
  checkAdmin(headers, db);
  return { data: [...db.reports].reverse().map((r) => reportOut(db, r)) };
});
route("get", "/admin/reports/:id", (db, { headers, params }) => {
  checkAdmin(headers, db);
  const r = db.reports.find((x) => x._id === params.id) || fail(404, "Report not found.");
  return { data: reportOut(db, r) };
});
route("post", "/admin/reports/:id/action", (db, { headers, params, body }) => {
  checkAdmin(headers, db);
  const r = db.reports.find((x) => x._id === params.id) || fail(404, "Report not found.");
  const target = db.users.find((u) => u._id === r.targetId);
  const note = String(body.message || "").trim();
  if (body.action === "warn") {
    if (!target) fail(404, "That account no longer exists.");
    target.warnings = target.warnings || [];
    target.warnings.push({
      id: newId(), at: now(), acknowledged: false,
      message: note || "Please keep conversations kind and safe. Never ask anyone for money, bank details or personal information.",
    });
    r.status = "warned";
  } else if (body.action === "ban") {
    if (!target) fail(404, "That account no longer exists.");
    target.banned = true;
    target.bannedAt = now();
    target.bannedReason = note || r.reason;
    r.status = "banned";
  } else if (body.action === "dismiss") {
    r.status = "dismissed";
  } else if (body.action === "reopen") {
    r.status = "open";
  } else if (body.action === "unban") {
    if (target) target.banned = false;
    r.status = "open";
  } else {
    fail(422, "Unknown action.");
  }
  r.resolvedAt = now();
  r.resolution = note;
  return { data: reportOut(db, r) };
});
route("get", "/admin/overview", (db, { headers }) => {
  checkAdmin(headers, db);
  const name = (id) => db.users.find((u) => u._id === id)?.username || "deleted";
  return {
    data: {
      counts: {
        users: db.users.length, forums: db.forums.length, posts: db.posts.length, pals: db.pals.length,
        palRequests: db.palRequests.filter((r) => r.status === "pending").length,
        openReports: db.reports.filter((r) => r.status === "open").length,
        messages: (db.messages || []).length,
      },
      users: db.users.map((u) => ({
        ...publicUser(u), email: u.email, createdAt: u.createdAt, age: ageFromDob(u.dateOfBirth),
      })),
      reports: [...db.reports].reverse().map((r) => ({
        id: r._id, reporter: name(r.reporterId), target: name(r.targetId), reason: r.reason,
        details: r.details, createdAt: r.createdAt, status: r.status,
      })),
    },
  };
});
route("post", "/admin/users/:id/ban", (db, { params, headers, body }) => {
  checkAdmin(headers, db);
  const u = db.users.find((x) => x._id === params.id) || fail(404, "User not found.");
  if (u.isAdmin) fail(400, "You can't ban the safety team.");
  u.banned = true;
  u.bannedAt = now();
  u.bannedReason = String(body.reason || "Broke the community rules").slice(0, 200);
  return { data: { ...publicUser(u), banned: true } };
});
route("post", "/admin/users/:id/unban", (db, { params, headers }) => {
  checkAdmin(headers, db);
  const u = db.users.find((x) => x._id === params.id) || fail(404, "User not found.");
  u.banned = false;
  return { data: { ...publicUser(u), banned: false } };
});

route("delete", "/admin/users/:id", (db, { params, headers }) => {
  checkAdmin(headers, db);
  const id = params.id;
  db.users = db.users.filter((u) => u._id !== id);
  db.posts = db.posts.filter((p) => p.authorId !== id);
  db.palRequests = db.palRequests.filter((r) => r.fromUser !== id && r.toUser !== id);
  const gone = new Set(db.pals.filter((p) => p.userA === id || p.userB === id).map((p) => p._id));
  db.messages = (db.messages || []).filter((m) => !gone.has(m.palId));
  db.pals = db.pals.filter((p) => p.userA !== id && p.userB !== id);
  Object.keys(db.sessions).forEach((t) => db.sessions[t] === id && delete db.sessions[t]);
  return { status: 204, data: null };
});

// ---------- axios plugs in here ----------
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs one request against a copy of the data
const handle = (db, config) => {
  cache = db;
  if (!db.messages) db.messages = [];
  if (!db.flags) db.flags = [];
  const method = (config.method || "get").toLowerCase();
  const path = (config.url || "").replace(/^https?:\/\/[^/]+/, "").replace(/^\/api/, "").split("?")[0];
  const headers = typeof config.headers?.toJSON === "function" ? config.headers.toJSON() : config.headers || {};
  let body = config.data;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  const respond = (status, data) => ({ data, status, statusText: String(status), headers: {}, config, request: {} });

  for (const r of routes) {
    if (r.method !== method) continue;
    const m = path.match(r.re);
    if (!m) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
    try {
      const out = r.handler(db, { params, headers, body, query: config.params || {} });
      return respond(out.status || 200, out.data);
    } catch (e) {
      if (!(e instanceof HttpError)) console.error("[demo backend]", e);
      const status = e.status || 500;
      const res = respond(status, { detail: e.detail || "Something went wrong.", ...(e.extra || {}) });
      throw new AxiosError(e.detail || "Error", String(status), config, {}, res);
    }
  }
  const res = respond(404, { detail: "Not found" });
  throw new AxiosError("Not found", "404", config, {}, res);
};

// ---------- shared mode: every phone uses ONE copy of the demo data ----------
//   - Laptop ("npm start"): the dev server keeps it (src/setupProxy.js)
//   - Online (Vercel): the website's backend keeps it (/api/phone-demo/db)
// If neither can be reached, each browser keeps its own copy in localStorage.
const SYNC_URL = process.env.NODE_ENV === "production"
  ? (process.env.REACT_APP_SHARED_DB_URL || "/api/phone-demo/db")
  : "/__ada-demo-db";
let shared = null; // null = not checked yet
let lastCheck = 0;
const fetchShared = async () => {
  const r = await fetch(SYNC_URL, { cache: "no-store" });
  if (!r.ok) throw new Error("no shared store");
  const j = await r.json();
  if (typeof j?.version !== "number") throw new Error("no shared store");
  return j;
};
const pushShared = (baseVersion, db, force = false) =>
  fetch(SYNC_URL, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ baseVersion, db, force }),
  });
export const isSharedDemo = () => shared === true;

export const demoAdapter = async (config) => {
  await delay(120); // feels like a real network
  // Check for the shared copy (and try again every 20s if it wasn't there)
  if (shared === null || (shared === false && Date.now() - lastCheck > 20000)) {
    lastCheck = Date.now();
    try {
      await fetchShared();
      shared = true;
    } catch {
      shared = false;
    }
  }

  if (!shared) {
    const db = load();
    try {
      const out = handle(db, config);
      save();
      return out;
    } catch (e) {
      save(); // keep strikes etc.
      throw e;
    }
  }

  // Shared: read the latest copy, apply the change, save it back.
  // If someone else saved first, start again with their copy.
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const st = await fetchShared();
    const before = st.db ? JSON.stringify(st.db) : ""; // before any upgrade, so upgrades get saved
    const db = st.db ? migrate(st.db) : seed();
    let out;
    let err;
    try {
      out = handle(db, config);
    } catch (e) {
      err = e;
    }
    if (JSON.stringify(db) !== before) {
      const r = await pushShared(st.version, db);
      if (r.status === 409) {
        await delay(40 + Math.random() * 120);
        continue;
      }
    }
    if (err) throw err;
    return out;
  }
  throw new AxiosError("The app is busy, please try again.", "503", config, {}, {
    data: { detail: "The app is busy, please try again." }, status: 503, statusText: "503", headers: {}, config,
  });
};
