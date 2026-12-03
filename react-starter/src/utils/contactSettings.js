// Shared contact preference helpers. Onboarding and Profile must produce the
// same payload so a member's DM/Connect buttons stay predictable everywhere.

export const CONTACT_CHOICES = [
  {
    value: "pal_requests",
    label: "Pal requests",
    hint: "People can ask to connect with you from Soul Space or your profile.",
    icon: "users",
  },
  {
    value: "penpal",
    label: "Pen pal",
    hint: "Exchange letters once you both accept.",
    icon: "mail",
  },
  {
    value: "email_pal",
    label: "Email pal",
    hint: "Share email only after you both accept.",
    icon: "send",
  },
  {
    value: "forum_only",
    label: "Forum only",
    hint: "Post and reply in forums. No pal requests or direct messages.",
    icon: "forum",
  },
];

const MODE_BY_CHOICE = {
  pal_requests: "direct_message",
  penpal: "penpal",
  email_pal: "email_pal",
  forum_only: "forum_only",
};

export function allowsDm(contact) {
  if (!contact) return false;
  if (typeof contact.allowDm === "boolean") return contact.allowDm;
  return contact.mode !== "forum_only";
}

export function allowsPalRequests(contact) {
  if (!contact) return false;
  if (typeof contact.allowPalRequests === "boolean") return contact.allowPalRequests;
  return contact.mode !== "forum_only";
}

export function choiceFromContact(contact = {}) {
  const mode = contact?.mode || "direct_message";
  if (mode === "forum_only") return "forum_only";
  if (mode === "penpal") return "penpal";
  if (mode === "email_pal") return "email_pal";
  return "pal_requests";
}

export function contactPayloadFromSettings({
  contactChoice,
  allowDm,
  allowForums,
  shareEmail,
  sharePostal,
  postal,
}) {
  const mode = MODE_BY_CHOICE[contactChoice] || "direct_message";
  const isForumOnly = mode === "forum_only";
  const wantsEmail = mode === "email_pal" && Boolean(shareEmail);
  const wantsPostal = mode === "penpal" && Boolean(sharePostal);

  return {
    mode,
    allowForums: Boolean(allowForums),
    allowDm: isForumOnly ? false : Boolean(allowDm),
    allowPalRequests: !isForumOnly,
    shareEmail: wantsEmail,
    sharePostal: wantsPostal,
    postal: wantsPostal ? String(postal || "") : "",
  };
}

export function contactPreviewText({ contactChoice, allowDm }) {
  if (contactChoice === "forum_only") {
    return "Others see forum posts only — no Connect or DM button.";
  }
  if (allowDm) {
    return "Others see Message for accepted pals and Connect for everyone else.";
  }
  return "Others see Connect only — no in-app DM button.";
}

// Backend rejects a direct-message pal request when the target has DMs off.
// Fall back to a pen-pal connection so accepting pal requests still works.
export function palRequestKind(contact) {
  const mode = contact?.mode || "direct_message";
  if (mode === "penpal") return "penpal";
  if (mode === "email_pal") return "email_pal";
  if (!allowsDm(contact)) return "penpal";
  return "direct_message";
}
