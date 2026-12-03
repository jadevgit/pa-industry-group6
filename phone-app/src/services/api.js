import axios from "axios";
import { demoAdapter } from "./demoBackend";
import {
  isWebId, liveForums, liveForum, livePosts, liveCreatePost, liveDeletePost,
} from "./live";

// The phone app uses the SAME backend as the website (Nearby), so forums,
// pals and accounts are shared. Requests go to "/api/...":
//   - on Vercel, /api is the website's backend
//   - locally, package.json "proxy" forwards /api to the live website
// Set REACT_APP_API_URL to point somewhere else (e.g. http://localhost:8080).
const rawBase = (process.env.REACT_APP_API_URL || "/api").trim().replace(/\/+$/, "");
const baseURL = rawBase.endsWith("/api") ? rawBase : `${rawBase}/api`;

// Same storage key as the website, so one login works for both once merged
const TOKEN_KEY = "nearby.token";

// Each browser tab remembers its own login (sessionStorage), so on one
// laptop you can have Julia in one window and Darren in another and watch
// them chat. A new tab starts as whoever logged in last (localStorage).
export const getToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
export const setToken = (token) => {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {}
};

// DEMO MODE (default): everything runs inside the browser using the pretend
// server in demoBackend.js, so the app works with no backend at all.
// To use a real server instead, set REACT_APP_USE_LIVE_API=true in .env.local
export const DEMO_MODE = process.env.REACT_APP_USE_LIVE_API !== "true";

const api = axios.create({ baseURL, timeout: 20000, ...(DEMO_MODE ? { adapter: demoAdapter } : {}) });

// Send the login token with every request
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the safety team bans this account, sign out straight away.
// If the swear filter stopped a message, show the "Oops" pop-up (ProfanityNotice).
api.interceptors.response.use(undefined, (err) => {
  const data = err?.response?.data || {};
  if (data.profanity) {
    window.dispatchEvent(new CustomEvent("ada-profanity", { detail: data }));
    if (data.banned) {
      setToken(null);
      try {
        sessionStorage.setItem("ada-notice", "Your account was banned for repeatedly using bad language.");
      } catch {}
      setTimeout(() => window.location.reload(), 3500);
    }
    return Promise.reject(err);
  }
  const detail = data.detail;
  if (err?.response?.status === 403 && typeof detail === "string" && detail.includes("suspended")) {
    setToken(null);
    try {
      sessionStorage.setItem("ada-notice", detail);
    } catch {}
    window.location.reload();
  }
  return Promise.reject(err);
});

export const idOf = (thing) => thing?._id || thing?.id;

// ===== Accounts =====
export const register = (payload) => api.post("/auth/register", payload);
export const login = (payload) => api.post("/auth/login", payload);
// No sign-up: just a display name (username becomes guest1, guest2...)
export const startAnonymous = (displayName) => api.post("/auth/anonymous", { displayName });
// "Log in as Ada": quick tester guest who can only use Ada Group Chat
export const startAdaGuest = (displayName, ageGroup = "adult") => api.post("/auth/ada-guest", { displayName, ageGroup });
export const banUser = (id, reason = "") => api.post(`/admin/users/${id}/ban`, { reason });
export const adminRemoveMessage = (id) => api.delete(`/admin/messages/${id}`);
export const unbanUser = (id) => api.post(`/admin/users/${id}/unban`);
export const fetchMe = () => api.get("/auth/me");
export const logoutRequest = () => api.post("/auth/logout");
export const updateMe = (changes) => api.patch("/users/me", changes);
export const fetchUser = (id) => api.get(`/users/${id}`);
export const verifyAge = () => api.post("/users/me/verify-age");
// People you could pen-pal with (same age group only)
export const fetchSuggestedPals = (filters) => api.get("/users/nearby", { params: filters || {} });
export const sendPalRequest = (toUser, message = "", kind = "digital") =>
  api.post("/pals/requests", { toUser, kind, message });

// ===== Safety =====
export const reportUser = (payload) => api.post("/reports", payload);

// Age from a YYYY-MM-DD date of birth
export const ageFromDob = (dob) => {
  if (!dob) return null;
  const d = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  return age;
};

// ===== Forums =====
// Forums: the phone app's own forums PLUS the website's forums (ids start "web:"),
// so a post on the website shows up here and the other way round.
const currentUser = async () => { try { return (await api.get("/auth/me")).data; } catch { return null; } };
export const fetchForums = async (params = {}) => {
  const local = await api.get("/forums", { params });
  let web = [];
  try {
    web = (await liveForums()).filter((f) =>
      (!params.kind || f.kind === params.kind)
      && (!params.area || `${f.areaLabel} ${f.name}`.toLowerCase().includes(String(params.area).toLowerCase())));
  } catch {
    // website not reachable: just show the phone app's forums
  }
  return { ...local, data: [...local.data, ...web] };
};
export const fetchForum = async (id) => (isWebId(id) ? { data: await liveForum(id) } : api.get(`/forums/${id}`));
export const createForum = (payload) => api.post("/forums", payload);
export const fetchPosts = async (forumId) =>
  (isWebId(forumId) ? { data: await livePosts(forumId, await currentUser()) } : api.get(`/forums/${forumId}/posts`, { params: { limit: 50 } }));
export const createPost = async (forumId, body) => {
  if (!isWebId(forumId)) return api.post(`/forums/${forumId}/posts`, { body });
  const me = await currentUser();
  if (!me || me.isAnonymous) throw Object.assign(new Error("Members only"), { response: { status: 403, data: { detail: "Create an account to post." } } });
  await api.post("/moderation/check", { text: body, where: "Website forum" }); // swear filter + strikes still apply
  return { data: await liveCreatePost(me, forumId, body) };
};
export const deletePost = async (postId) => {
  if (!isWebId(postId)) return api.delete(`/posts/${postId}`);
  return liveDeletePost(await currentUser(), postId);
};

// ===== Pals =====
export const fetchPalRequests = () => api.get("/pals/requests");
export const respondToPalRequest = (id, status) => api.patch(`/pals/requests/${id}`, { status });
export const fetchPals = () => api.get("/pals");
export const fetchPalContact = (palId) => api.get(`/pals/${palId}/contact`);

// ===== Written pen pals: letters tracked through the Soul Space safe mailbox =====
export const fetchLetters = (palId) => api.get(`/pals/${palId}/letters`);
export const postLetter = (palId, label) => api.post(`/pals/${palId}/letters`, { label });

// ===== Messages between pen pals =====
export const fetchMessages = (palId) => api.get(`/pals/${palId}/messages`);
export const sendMessage = (palId, body) => api.post(`/pals/${palId}/messages`, { body });
// "is typing..." (room = "forum-ada" for the group chat, or a pal id)
export const sendTyping = (room) => api.post(`/typing/${room}`);
export const fetchTyping = (room) => api.get(`/typing/${room}`);

// ===== Safety team (admin account) =====
export const fetchReports = () => api.get("/admin/reports");
export const fetchReport = (id) => api.get(`/admin/reports/${id}`);
export const actOnReport = (id, action, message = "") => api.post(`/admin/reports/${id}/action`, { action, message });
export const acknowledgeWarnings = () => api.post("/users/me/warnings/ack");
// Swear filter
export const checkText = (text, where) => api.post("/moderation/check", { text, where });
export const fetchFlags = () => api.get("/admin/flags");
export const overrideFlag = (id) => api.post(`/admin/flags/${id}/override`);
export const resetStrikes = (id) => api.post(`/admin/flags/${id}/reset`);

// ===== Developer mode (admin) =====
const adminHeader = (password) => ({ headers: { "X-Admin-Password": password } });
export const adminOverview = (password) => api.get("/admin/overview", adminHeader(password));
export const adminDeleteUser = (password, id) => api.delete(`/admin/users/${id}`, adminHeader(password));

// ===== Old workshop example (customers) =====
export const fetchCustomers = () => api.get("/customers");
export const addCustomer = (payload) => api.post("/customers", payload);
export const deleteCustomer = (id) => api.delete(`/customers/${id}`);

// Turns a backend error into a friendly message for the screen
export const errorMessage = (err) => {
  const status = err?.response?.status;
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const field = detail[0]?.loc?.slice(-1)[0];
    if (field === "password") return "Password must be at least 8 characters.";
    if (field === "username") return "Username must be 3 to 40 characters.";
    if (field === "displayName") return "Please enter your name.";
    if (field === "body") return "Posts can be up to 2000 characters.";
    return "Please check the details you entered.";
  }
  if (status === 404) return "This feature isn't on the server yet.";
  if (!err?.response) return "Can't reach the server. Check your internet connection.";
  return "Something went wrong. Please try again.";
};

export default api;
