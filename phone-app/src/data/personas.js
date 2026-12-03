// The six PA Consulting personas, as ready-made demo accounts.
// "Log in as" signs straight into one of these so you can see the app
// through their eyes. Photos are the persona pictures from the PA brief
// (public/personas/*.jpg), with a cartoon avatar as a fallback.
// Health details from the brief are deliberately NOT put in their profiles.

// Shared demo password: these are public demo accounts, nothing private
export const PERSONA_PASSWORD = "ada-persona-demo";

const av = (skin, hair, hairColor, background, accessory = "none") => ({
  skin, hair, hairColor, background, accessory, eyes: "happy", mouth: "smile", expression: "smile",
});

export const PERSONAS = [
  {
    key: "julia", photo: "/personas/julia.jpg", username: "julia_persona", displayName: "Julia", age: 68, area: "Liverpool",
    tag: "The Independent Retiree",
    bio: "Retired teacher. I love puzzles, books and chair yoga. My family live abroad so I'd love someone to chat to.",
    avatar: av("pale", "curly", "gray", "orange", "glasses"),
  },
  {
    key: "rishi", photo: "/personas/rishi.jpg", username: "rishi_persona", displayName: "Rishi", age: 44, area: "North West London",
    tag: "The Caring Son",
    bio: "Software engineer and dad of three. My dad lives nearby and I'm always looking for ways to help him feel less alone.",
    avatar: av("tan", "short", "black", "green", "glasses"),
  },
  {
    key: "darren", photo: "/personas/darren.jpg", username: "darren_persona", displayName: "Darren", age: 55, area: "Manchester",
    tag: "The Thoughtful Advocate",
    bio: "I work for a public health charity. Getting back into hiking and always up for a good conversation.",
    avatar: av("dark", "short", "gray", "blue", "glasses"),
  },
  {
    key: "ella", photo: "/personas/ella.jpg", username: "ella_persona", displayName: "Ella", age: 16, area: "Birmingham",
    tag: "The Curious Teen",
    bio: "Year 11 student. Into skincare, cooking veggie food and finding exercise I actually enjoy.",
    avatar: av("pale", "long", "brown", "purple"),
  },
  {
    key: "sara", photo: "/personas/sara.jpg", username: "sara_persona", displayName: "Sara", age: 29, area: "Newcastle",
    tag: "The Expectant Mother",
    bio: "Hotel housekeeper, expecting my first baby! Would love to connect with other mums-to-be.",
    avatar: av("warm", "long", "brown", "green"),
  },
  {
    key: "priya", photo: "/personas/priya.jpg", username: "priya_persona", displayName: "Priya", age: 31, area: "Guildford",
    tag: "The Tech Enthusiast",
    bio: "UX designer at a health tech startup. Love new apps, the pub quiz and meeting new people.",
    avatar: av("tan", "long", "black", "blue", "glasses"),
  },
];

// A date of birth that makes someone the given age today
export const dobForAge = (age) => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - age);
  d.setMonth(d.getMonth() - 3);
  return d.toISOString().slice(0, 10);
};

// Friendly random names for guest accounts
const GUEST_NAMES = ["Robin", "Wren", "Sparrow", "Finch", "Bluebell", "Maple", "Willow", "Hazel", "Rowan", "Poppy", "Heather", "Ash"];
export const randomGuestName = () => GUEST_NAMES[Math.floor(Math.random() * GUEST_NAMES.length)];
