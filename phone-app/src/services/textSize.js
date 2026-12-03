// Text size setting: scales the page content. Saved in the browser.
const KEY = "ada-text-size";

export const TEXT_SIZES = [
  { id: "small", label: "Small", scale: 0.9 },
  { id: "default", label: "Default", scale: 1 },
  { id: "large", label: "Large", scale: 1.15 },
  { id: "xlarge", label: "XL", scale: 1.3 },
];

export const getTextSize = () => {
  try {
    return localStorage.getItem(KEY) || "large"; // bigger by default: easier to read
  } catch {
    return "large";
  }
};

export const applyTextSize = (id) => {
  const size = TEXT_SIZES.find((s) => s.id === id) || TEXT_SIZES[1];
  document.documentElement.style.setProperty("--text-zoom", size.scale);
  try {
    localStorage.setItem(KEY, size.id);
  } catch {}
};
