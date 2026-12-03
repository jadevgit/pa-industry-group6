// =====================================================================
// LIVE BRIDGE: the phone app <-> the website's real server
//
// Forums and direct messages are shared with the website (Nearby).
// Everything else (Ada Group Chat, letters, swipe, strikes...) stays in the
// phone app's own demo data.
//
// How it works: each phone account gets a matching account on the website's
// server automatically ("phone_<username>"), so posts and messages from the
// phone show up on the website under the same name, and the other way round.
//   - Online (Vercel): /api is the website's FastAPI backend (same domain).
//   - Laptop: "npm start" forwards /api to the online site (package.json "proxy").
// If the website can't be reached the phone app just carries on in demo mode.
// =====================================================================
import axios from "axios";
import { toWebTags, fromWebTags, sharedLanguages } from "../data/languages";

// Developer override (handy for testing): localStorage "ada-live-api" = "https://soulspace-ada.vercel.app/api"
const override = (() => { try { return localStorage.getItem("ada-live-api") || ""; } catch { return ""; } })();
const rawBase = (override || process.env.REACT_APP_API_URL || "/api").trim().replace(/\/+$/, "");
const baseURL = rawBase.endsWith("/api") ? rawBase : `${rawBase}/api`;
const live = axios.create({ baseURL, timeout: 15000 });

export const WEB_PREFIX = "web:";
export const isWebId = (id) => typeof id === "string" && id.startsWith(WEB_PREFIX);
export const webId = (id) => `${WEB_PREFIX}${id}`;
export const realId = (id) => (isWebId(id) ? id.slice(WEB_PREFIX.length) : id);

// ---------- is the website's server there? ----------
let checked = null; // { ok, at }
export const liveAvailable = async () => {
  if (checked && (checked.ok || Date.now() - checked.at < 30000)) return checked.ok;
  try {
    const r = await live.get("/health", { timeout: 6000 });
    checked = { ok: r?.data?.ok === true || r?.data?.status === "ok", at: Date.now() };
  } catch {
    checked = { ok: false, at: Date.now() };
  }
  return checked.ok;
};

// ---------- matching website account for a phone user ----------
// Demo only: the password is worked out from the username, so the same phone
// account works on every phone. Real accounts would use a proper sign-in.
const hash = (s) => {
  let h1 = 0x811c9dc5, h2 = 0x1234567;
  for (const c of String(s)) {
    h1 = Math.imul(h1 ^ c.charCodeAt(0), 16777619) >>> 0;
    h2 = Math.imul(h2 + c.charCodeAt(0), 2654435761) >>> 0;
  }
  return h1.toString(36) + h2.toString(36);
};
const bridgeUsername = (u, n = 0) => {
  const base = `phone_${String(u.username || "member").toLowerCase().replace(/[^a-z0-9_]/g, "")}`;
  const tag = u.isPersona ? "" : `_${hash(u.id || u._id).slice(0, 4)}`; // guests differ per phone
  return `${base}${tag}${n ? `_${n}` : ""}`.slice(0, 40);
};
const bridgePassword = (username) => `adaphone-${hash(`ada-bridge-v1:${username}`)}`;

const KEY = "ada-live-sessions";
const readSessions = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };
const saveSession = (id, s) => {
  const all = readSessions();
  if (s) all[id] = s; else delete all[id];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {}
};

const canBridge = (u) => u && !u.isAnonymous && !u.banned;
const pending = {};

// Logs the phone user into their website account (creating it the first time)
export const ensureBridge = async (u, { fresh = false } = {}) => {
  if (!canBridge(u)) return null;
  const id = u.id || u._id;
  if (!fresh) {
    const s = readSessions()[id];
    if (s?.token) return s;
  }
  if (pending[id]) return pending[id];
  pending[id] = (async () => {
    for (let n = 0; n < 4; n += 1) {
      const username = bridgeUsername(u, n);
      const password = bridgePassword(username);
      try {
        const r = await live.post("/auth/login", { username, password });
        const s = { token: r.data.token, liveId: r.data.user.id, username };
        saveSession(id, s);
        syncLanguages(u, s, r.data.user.interests).catch(() => {});
        return s;
      } catch (e) {
        if (e?.response?.status !== 401) throw e;
      }
      try {
        const r = await live.post("/auth/register", {
          username, password,
          displayName: u.displayName || u.username,
          area: { label: u.area?.label || "" },
          avatar: { ...(u.avatar || {}), style: "custom" },
          interests: [...(u.interests || []).map((i) => i.replace(/^\S+\s/, "")), ...toWebTags(u.languages)],
          contact: { mode: "direct_message", allowForums: true, allowDm: true, allowPalRequests: true },
        });
        const s = { token: r.data.token, liveId: r.data.user.id, username };
        saveSession(id, s);
        return s;
      } catch (e) {
        if (e?.response?.status !== 409) throw e; // someone else has that name: try the next one
      }
    }
    throw new Error("Couldn't connect your account to the website.");
  })();
  try { return await pending[id]; } finally { delete pending[id]; }
};

// Keep the website account's "Speaks ..." tags in step with the phone user's languages
const syncLanguages = async (u, s, current = []) => {
  const others = (current || []).filter((i) => !/^Speaks /.test(i));
  const want = [...others, ...toWebTags(u.languages)];
  if (JSON.stringify(want) === JSON.stringify(current)) return;
  await live.patch("/users/me", { interests: want }, { headers: { Authorization: `Bearer ${s.token}` } });
};
export const refreshBridgeLanguages = async (u) => {
  const s = await ensureBridge(u);
  if (!s) return;
  const me = await live.get("/auth/me", { headers: { Authorization: `Bearer ${s.token}` } });
  await syncLanguages(u, s, me.data.interests);
};

// A request as the phone user's website account (re-logs in once if the token ran out)
const asUser = async (u, config) => {
  let s = await ensureBridge(u);
  if (!s) throw Object.assign(new Error("Members only"), { response: { status: 401, data: { detail: "Sign in to do that." } } });
  try {
    return await live.request({ ...config, headers: { ...(config.headers || {}), Authorization: `Bearer ${s.token}` } });
  } catch (e) {
    if (e?.response?.status !== 401) throw e;
    s = await ensureBridge(u, { fresh: true });
    return live.request({ ...config, headers: { ...(config.headers || {}), Authorization: `Bearer ${s.token}` } });
  }
};
export const myLiveId = (u) => readSessions()[u?.id || u?._id]?.liveId || null;

// ---------- shapes ----------
export const isPhoneAccount = (username) => String(username || "").startsWith("phone_");
const mapForum = (f) => ({ ...f, _id: webId(f._id || f.id), id: webId(f._id || f.id), fromWebsite: true });
const mapPost = (p, me, myLive) => ({
  ...p,
  _id: webId(p._id || p.id), id: webId(p._id || p.id),
  forumId: webId(p.forumId),
  authorId: myLive && p.authorId === myLive ? (me?.id || me?._id) : webId(p.authorId),
  fromWebsite: true,
  fromPhone: isPhoneAccount(p.authorUsername),
  authorUsername: isPhoneAccount(p.authorUsername) ? "" : p.authorUsername,
});

// ---------- forums ----------
export const liveForums = async () => {
  if (!(await liveAvailable())) return [];
  const r = await live.get("/forums", { params: { limit: 100 } });
  return r.data.map(mapForum);
};
export const liveForum = async (id) => mapForum((await live.get(`/forums/${realId(id)}`)).data);
export const livePosts = async (forumId, me) => {
  const r = await live.get(`/forums/${realId(forumId)}/posts`, { params: { limit: 50 } });
  if (me) { try { await ensureBridge(me); } catch {} }
  const mine = myLiveId(me);
  return r.data.map((p) => mapPost(p, me, mine));
};
export const liveCreatePost = async (me, forumId, body) => {
  const r = await asUser(me, { method: "post", url: `/forums/${realId(forumId)}/posts`, data: { body } });
  return mapPost(r.data, me, myLiveId(me));
};
export const liveDeletePost = (me, postId) => asUser(me, { method: "delete", url: `/posts/${realId(postId)}` });

// ---------- people, pals and direct messages ----------
// The website's server sends ids as "_id"; give everything a plain "id" too
const withPlainId = (x) => ({ ...x, id: x.id || x._id });
const mapUser = (u) => ({
  ...u, _id: webId(u.id), id: webId(u.id), fromWebsite: true, fromPhone: isPhoneAccount(u.username),
  languages: fromWebTags(u.interests), interests: (u.interests || []).filter((i) => !/^Speaks /.test(i)),
});
const userCache = {};
export const liveUser = async (id) => {
  const rid = realId(id);
  if (!userCache[rid]) userCache[rid] = live.get(`/users/${rid}`).then((r) => mapUser(r.data)).catch(() => null);
  return userCache[rid];
};

// Everything the Pals page needs about website members, in one go
export const liveCircle = async (me) => {
  if (!(await liveAvailable())) return null;
  const s = await ensureBridge(me);
  if (!s) return null;
  const [pals, requests, people] = await Promise.all([
    asUser(me, { url: "/pals" }).then((r) => r.data.map(withPlainId)),
    asUser(me, { url: "/pals/requests" }).then((r) => r.data.map(withPlainId)),
    asUser(me, { url: "/users/nearby", params: { limit: 60 } }).then((r) => r.data).catch(() => []),
  ]);
  const otherOf = (x) => (x.userA === s.liveId ? x.userB : x.userA);
  const linked = new Set(pals.map(otherOf));
  const waiting = new Set(requests.filter((r) => r.status === "pending").flatMap((r) => [r.fromUser, r.toUser]));
  const threads = await asUser(me, { url: "/messages/threads" }).then((r) => r.data).catch(() => []);
  const lastBy = Object.fromEntries(threads.map((t) => [t.otherUserId, t.lastMessage]));
  const ids = [...new Set([...pals.map(otherOf), ...requests.map((r) => (r.fromUser === s.liveId ? r.toUser : r.fromUser))])];
  const users = Object.fromEntries((await Promise.all(ids.map(async (id) => [id, await liveUser(id)]))));
  return {
    meLive: s.liveId,
    pals: pals.map((p) => ({ ...p, other: users[otherOf(p)], lastMessage: lastBy[otherOf(p)] || null })).filter((p) => p.other),
    incoming: requests.filter((r) => r.status === "pending" && r.toUser === s.liveId).map((r) => ({ ...r, other: users[r.fromUser] })).filter((r) => r.other),
    sent: requests.filter((r) => r.status === "pending" && r.fromUser === s.liveId).map((r) => ({ ...r, other: users[r.toUser] })).filter((r) => r.other),
    // Only website members who speak one of your languages (they add it as "Speaks ..." on their profile)
    people: people
      .filter((p) => p.id !== s.liveId && !linked.has(p.id) && !waiting.has(p.id))
      .filter((p) => sharedLanguages(fromWebTags(p.interests), me.languages || []).length > 0)
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || ""))) // newest members first
      .map(mapUser),
  };
};
export const liveSendRequest = (me, toUser, message = "") =>
  asUser(me, { method: "post", url: "/pals/requests", data: { toUser: realId(toUser), kind: "direct_message", message } });
export const liveRespond = (me, requestId, status) =>
  asUser(me, { method: "patch", url: `/pals/requests/${requestId}`, data: { status } });
export const liveMessages = async (me, otherId) => {
  const r = await asUser(me, { url: `/messages/${realId(otherId)}`, params: { limit: 100 } });
  const mine = myLiveId(me);
  return r.data.map((m) => ({ ...m, _id: m._id || m.id, mine: m.senderId === mine }));
};
export const liveSend = (me, otherId, body) =>
  asUser(me, { method: "post", url: `/messages/${realId(otherId)}`, data: { body } });
