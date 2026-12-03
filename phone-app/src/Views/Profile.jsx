import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { errorMessage } from "../services/api";
import AuthForm from "../Components/AuthForm";
import ProfilePic from "../Components/ProfilePic";
import AgeSafety from "../Components/AgeSafety";
import VerifiedBadge from "../Components/VerifiedBadge";

// Shrinks a picture to 256x256 (cropped to a square) so it's small enough to save
const resizePhoto = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const size = 256;
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      canvas
        .getContext("2d")
        .drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("That file isn't a picture we can read."));
    img.src = url;
  });

// Your profile: picture, name and details (like Apple Account in iPhone Settings)
const Profile = () => {
  const navigate = useNavigate();
  const { user, loading, saveProfile, logout } = useAuth();
  const fileInput = useRef(null);
  const [form, setForm] = useState({ displayName: "", email: "", area: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        displayName: user.displayName || "",
        email: user.email || "",
        area: user.area?.label || "",
      });
    }
  }, [user]);

  if (loading) return <div className="text-center mt-2"><span className="loader" /></div>;
  if (!user) return <AuthForm title="Sign in" subtitle="Use your Nearby account, or create one. It works on the website too." />;

  const show = (msg) => {
    setError("");
    setMessage(msg);
  };

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSaving(true);
    try {
      const photo = await resizePhoto(file);
      const { savedLocally } = await saveProfile({ photo });
      show(savedLocally
        ? "Photo saved on this device. It will show on the website after the backend update."
        : "Profile photo updated.");
    } catch (err) {
      setError(err.message && !err.response ? err.message : errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removePhoto = async () => {
    setSaving(true);
    try {
      await saveProfile({ photo: "" });
      show("Profile photo removed.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const saveDetails = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfile({
        displayName: form.displayName.trim(),
        email: form.email.trim(),
        area: { ...(user.area || {}), label: form.area.trim() },
      });
      show("Profile saved.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <button type="button" className="back-btn" onClick={() => navigate("/settings")}>‹ Settings</button>

      {/* Big picture + name, like the top of an iPhone profile */}
      <div className="profile-hero">
        <ProfilePic photo={user.photo} avatar={user.avatar} size={110} label="Your profile picture" />
        <h2 className="profile-name">
          {user.displayName}
          {user.ageVerified && <VerifiedBadge kind="age" size={22} />}
        </h2>
        <p className="ios-footnote no-margin">@{user.username}</p>
        <div className="profile-photo-actions">
          <button type="button" className="link-btn" disabled={saving} onClick={() => fileInput.current?.click()}>
            {user.photo ? "Change photo" : "Add photo"}
          </button>
          {user.photo && (
            <button type="button" className="link-btn danger" disabled={saving} onClick={removePhoto}>
              Remove
            </button>
          )}
        </div>
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={pickPhoto} />
      </div>

      {message && <div className="alert success" role="status">{message}</div>}
      {error && <div className="alert error" role="alert">{error}</div>}

      <form onSubmit={saveDetails}>
        <fieldset>
          <legend>Details</legend>
          <label htmlFor="pName">Name</label>
          <input id="pName" value={form.displayName} required maxLength={80}
            onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
          <label htmlFor="pEmail">Email</label>
          <input id="pEmail" type="email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <label htmlFor="pArea">Area (rough, e.g. "Tottenham")</label>
          <input id="pArea" value={form.area}
            onChange={(e) => setForm({ ...form, area: e.target.value })} />
          <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
        </fieldset>
      </form>

      <AgeSafety />

      <button type="button" className="logout-btn" onClick={async () => { await logout(); navigate("/settings"); }}>
        Log out
      </button>
    </div>
  );
};

export default Profile;
