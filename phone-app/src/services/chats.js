// Chats with professionals (demo). Saved in the browser per account.
const key = (user) => `ada-chats-${user?.id || "guest"}`;

export const loadChats = (user) => {
  try {
    return JSON.parse(localStorage.getItem(key(user)) || "{}");
  } catch {
    return {};
  }
};

export const saveChats = (user, chats) => {
  try {
    localStorage.setItem(key(user), JSON.stringify(chats));
  } catch {}
};

export const addMessage = (user, proId, from, text) => {
  const chats = loadChats(user);
  const chat = chats[proId] || { messages: [] };
  chat.messages = [...chat.messages, { from, text, at: new Date().toISOString() }];
  chats[proId] = chat;
  saveChats(user, chats);
  return chats;
};

// Friendly automatic replies (the professionals aren't real)
export const greeting = (pro, user) =>
  `Hi ${user?.displayName?.split(" ")[0] || "there"}! Sorry I missed your call - I was with someone. ` +
  `Thanks for sending a chat request. What would you like to talk about?`;

const REPLIES = [
  "Thank you for sharing that with me. It takes courage to reach out.",
  "That makes sense. Would you like to set up a proper call later this week?",
  "I've made a note of that. I'll get back to you properly as soon as I'm free.",
];
export const autoReply = (count) => REPLIES[Math.min(count, REPLIES.length - 1)];
