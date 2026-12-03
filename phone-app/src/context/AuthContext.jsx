import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  fetchMe,
  login as apiLogin,
  register as apiRegister,
  logoutRequest,
  updateMe,
  getToken,
  setToken,
} from "../services/api";

// Keeps track of who is logged in, for every page of the app
const AuthContext = createContext(null);

// Until the website's backend can store photos, keep a copy on this device
const photoKey = (u) => `ada-photo-${u?.id}`;
const withLocalPhoto = (u) => {
  if (!u || u.photo) return u;
  try {
    const local = localStorage.getItem(photoKey(u));
    return local ? { ...u, photo: local } : u;
  } catch {
    return u;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On start-up, check the saved login is still valid
  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    fetchMe()
      .then((res) => setUser(withLocalPhoto(res.data)))
      .catch((err) => {
        const status = err?.response?.status;
        if (status === 401 || status === 403) setToken(null);
        if (status === 403) {
          try {
            sessionStorage.setItem("ada-notice", err.response.data?.detail || "This account has been suspended.");
          } catch {}
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (payload) => {
    const res = await apiLogin(payload);
    setToken(res.data.token);
    setUser(withLocalPhoto(res.data.user));
    return res.data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await apiRegister(payload);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } catch {}
    setToken(null);
    setUser(null);
  }, []);

  // Returns { savedLocally: true } if the server couldn't store the photo
  const saveProfile = useCallback(async (changes) => {
    const res = await updateMe(changes);
    let updated = res.data;
    let savedLocally = false;
    if ("photo" in changes) {
      try {
        if (changes.photo && !updated.photo) {
          localStorage.setItem(photoKey(updated), changes.photo);
          savedLocally = true;
        } else {
          localStorage.removeItem(photoKey(updated));
        }
      } catch {}
      if (changes.photo && !updated.photo) updated = { ...updated, photo: changes.photo };
    } else {
      updated = withLocalPhoto(updated);
    }
    setUser(updated);
    return { user: updated, savedLocally };
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, saveProfile, setUser }),
    [user, loading, login, register, logout, saveProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
