// Written pen pals: what each stage of a letter's journey is called
export const STAGES = [
  { id: "posted", icon: "✏️", label: "Posted", detail: "In the post, heading to the Soul Space safe mailbox" },
  { id: "mailbox", icon: "🛡️", label: "Safety check", detail: "At the Soul Space mailbox, checked by the safety team" },
  { id: "transit", icon: "✈️", label: "On its way", detail: "Checked and forwarded on, flying to its new home" },
  { id: "delivered", icon: "📬", label: "Delivered", detail: "Arrived safely" },
];
export const stageOf = (id) => STAGES.find((s) => s.id === id) || STAGES[0];

// How far along the route the little plane is (0 to 1)
export const progressOf = (l, at = Date.now()) => {
  const t = (k) => new Date(l[k]).getTime();
  const seg = (a, b, from, to) => from + (to - from) * Math.min(1, Math.max(0, (at - t(a)) / Math.max(1, t(b) - t(a))));
  if (at >= t("deliveredAt")) return 1;
  if (at >= t("transitAt")) return seg("transitAt", "deliveredAt", 0.5, 1);
  if (at >= t("mailboxAt")) return seg("mailboxAt", "transitAt", 0.25, 0.5);
  return seg("postedAt", "mailboxAt", 0, 0.25);
};

export const whenText = (iso) => {
  const d = new Date(iso);
  const diff = d.getTime() - Date.now();
  if (Math.abs(diff) < 90e3) return diff > 0 ? "in a moment" : "just now";
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
};

// One line for the Pals list, e.g. "✈️ Your letter is on its way · arrives Thu 4 Dec"
export const letterSummary = (l, meId) => {
  if (!l) return "No letters yet. Write the first one!";
  const s = stageOf(l.stage);
  const mine = l.from === meId;
  if (l.stage === "delivered") return `📬 ${mine ? "Your letter arrived" : "A letter arrived for you"} · ${l.label}`;
  return `${s.icon} ${mine ? "Your letter" : "A letter for you"}: ${s.label.toLowerCase()} · arrives ${whenText(l.deliveredAt)}`;
};
