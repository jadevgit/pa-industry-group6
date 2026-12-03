// Decides which version of the app someone gets:
//   - phones and tablets  -> this app (the iPhone-style version)
//   - computers           -> your friend's version on Vercel
//
// Testing tip: add ?view=phone to the address on a computer to see the phone
// version anyway (remembered until you visit ?view=auto).

// Hosted at /phone on the website's own domain? Then the website is just "/".
export const DESKTOP_SITE_URL =
  process.env.REACT_APP_DESKTOP_URL || (process.env.PUBLIC_URL ? "/" : "https://soulspace-ada.vercel.app");

const OVERRIDE_KEY = "ada-view";

export const isPhoneOrTablet = () => {
  const ua = navigator.userAgent || "";
  // Newer browsers (Chrome, Edge) say directly whether it's a mobile device
  if (navigator.userAgentData && navigator.userAgentData.mobile) return true;
  // iPhone, Android phones, iPad, etc.
  if (/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|BlackBerry|Opera Mini/i.test(ua)) {
    return true;
  }
  // iPads on iPadOS 13+ pretend to be a Mac, but Macs have no touchscreen
  if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return true;
  return false;
};

// Returns true if this visitor should be sent to the computer version
export const shouldUseDesktopSite = () => {
  try {
    const view = new URLSearchParams(window.location.search).get("view");
    if (view === "phone") localStorage.setItem(OVERRIDE_KEY, "phone");
    if (view === "auto") localStorage.removeItem(OVERRIDE_KEY);
    if (localStorage.getItem(OVERRIDE_KEY) === "phone") return false;
  } catch {}
  return !isPhoneOrTablet();
};
