"use client";

/* ---------- Phase 9: safety & trust front door ----------
   Urgent escalation, privacy notice, identity gate, after-hours,
   FAQ-from-settings, phone capture. This module owns the wording,
   the fixed lists, the pure checks and the scene components;
   app/demo.tsx owns call state and ticket filing (Phase 8 split
   precedent). See docs/PHASE9.md. Everything simulated: PIP never
   triages/diagnoses/advises, and this demo cannot call for help. */

import { useState } from "react";

import type { BusinessProfile } from "./business";
import type { Choice } from "./scenarios";

/* Fixed spoken lines — recordings say exactly this (Kokoro ×3,
   scripts/gen-voices-phase9.py). Dynamic lines (FAQ answers,
   identity disclosure) use the tts: exact-text path instead. */
export const PRIVACY_LINE =
  "Before we start: this simulated call may be recorded for the demo. Please don't share real health information.";
export const URGENT_MENU_LINE =
  "If this could be an emergency, please hang up and call 911 now. I can't assess symptoms, and this demo cannot call for help.";
export const FAQ_INTRO_LINE =
  "I can answer general clinic questions — no identity check needed. What would you like to know?";
export const IDENTITY_ASK_LINE =
  "To share appointment details, please state your full name and your case reference. Please don't share a health-card number.";
export const IDENTITY_FAILED_LINE =
  "I couldn't verify those details, so I can't share appointment information. I can share general information, or arrange a callback to the number on file.";
export const IDENTITY_OK_LINE =
  "Thank you — I've verified those two details for this simulated demo. Here is what I can share.";
export const AFTERHOURS_LINE =
  "The clinic is closed in this simulated after-hours demo. If this is an emergency, call 911.";
export const AFTERHOURS_QUEUED_LINE =
  "Your request is in the next-business-day morning queue. The team will follow up in the promised window on your ticket.";
export const PHONE_ASK_LINE =
  "You can add a synthetic callback number, like 416-555-0142. It's optional — please don't enter a real number.";

export const PROMISED_WINDOW = "Next business day by 10:00 a.m. Toronto time";
export const PRIVACY_SEEN_KEY = "pip-privacy-seen-v1";

/* Fixed red-flag list — shown verbatim; PIP never assesses which
   applies, the caller picks a branch or none. */
export const RED_FLAGS = [
  "Chest pain or pressure",
  "Trouble breathing",
  "Signs of stroke — face, arm or speech changes",
  "Severe bleeding",
  "Fainting or unresponsive",
  "Severe allergic reaction",
  "Thoughts of harming yourself",
  "Poisoning or overdose",
] as const;

export type UrgentBranchId = "emergency-911" | "crisis-988" | "poison" | "nurse-811";

export const URGENT_BRANCHES: Record<
  UrgentBranchId,
  { label: string; reply: string; line: string; lineId: string; guidance: string }
> = {
  "emergency-911": {
    label: "Emergency — chest pain, breathing, stroke, bleeding…",
    reply: "This is an emergency.",
    line: "Hang up and call 911 now, or ask someone near you to call. This demo cannot call for help.",
    lineId: "urgent-911",
    guidance: "Call 911 now (demo cannot call for help)",
  },
  "crisis-988": {
    label: "Thoughts of harming myself",
    reply: "I'm having thoughts of harming myself.",
    line: "Call or text 988 — Suicide Crisis Helpline. If you might act, call 911. This demo cannot call.",
    lineId: "urgent-988",
    guidance: "Call or text 988; call 911 if you might act (demo cannot call)",
  },
  poison: {
    label: "Poisoning or overdose",
    reply: "Someone may have been poisoned.",
    line: "Call the Ontario Poison Centre: 1-800-268-9017. This demo cannot call.",
    lineId: "urgent-poison",
    guidance: "Ontario Poison Centre 1-800-268-9017; 911 if very unwell (demo cannot call)",
  },
  "nurse-811": {
    label: "Not sure — I need nurse advice",
    reply: "I'm not sure — I need nurse advice.",
    line: "For nurse advice in Ontario, call Health811: dial 8-1-1. If it becomes an emergency, call 911.",
    lineId: "urgent-811",
    guidance: "Health811 — dial 8-1-1 for nurse advice; 911 if emergency",
  },
};

/* ---------- FAQ: answers composed from business settings only ---- */
export type FaqTopic = "hours" | "directions" | "services" | "bring";
export const FAQ_TOPICS: { id: FaqTopic; label: string; reply: string }[] = [
  { id: "hours", label: "What are your hours?", reply: "What are your hours?" },
  { id: "directions", label: "Directions & parking", reply: "Where are you, and where can I park?" },
  { id: "services", label: "What services do you offer?", reply: "What services do you offer?" },
  { id: "bring", label: "What should I bring?", reply: "What should I bring to my visit?" },
];

export function faqAnswer(topic: FaqTopic, p: BusinessProfile, afterHours: boolean): string {
  const missing = (what: string) =>
    `The clinic hasn't listed ${what} in this demo's settings, so I won't guess — staff can confirm on a callback.`;
  switch (topic) {
    case "hours":
      return p.hours.trim()
        ? `${p.name} hours: ${p.hours.trim()}${afterHours ? " Right now the simulated clock is after hours, so requests go to the next-business-day morning queue." : ""}`
        : missing("its hours");
    case "directions":
      if (!p.address.trim() && !p.parking.trim()) return missing("directions or parking");
      return [
        p.address.trim() ? `You'll find ${p.name} at ${p.address.trim()}.` : "",
        p.parking.trim() ? `Parking: ${p.parking.trim()}` : missing("parking details"),
      ]
        .filter(Boolean)
        .join(" ");
    case "services":
      return p.services.length
        ? `${p.name} services in this demo: ${p.services.join(", ")}.`
        : missing("its services");
    case "bring":
      return p.whatToBring.trim() ? `Please bring: ${p.whatToBring.trim()}` : missing("what to bring");
  }
}

/* ---------- identity gate: synthetic records, state-don't-confirm - */
export type IdentityRecord = {
  name: string;
  caseReference: string;
  dobCode: string; // synthetic date-of-birth-style code, MM-DD
  summary: string;
};
export const IDENTITY_RECORDS: IdentityRecord[] = [
  {
    name: "Maya Patel",
    caseReference: "1042",
    dobCode: "03-14",
    summary:
      "Maya Patel: a missed-appointment rebook request is on file in this simulated demo.",
  },
  {
    name: "Sam Rivera",
    caseReference: "2077",
    dobCode: "11-02",
    summary:
      "Sam Rivera, case reference 2077: an appointment on Friday at 11:00 a.m. is on file in this simulated demo.",
  },
];

const normName = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
const normCode = (s: string) => {
  const t = s.toLowerCase().trim();
  const months: Record<string, string> = {
    january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
    july: "07", august: "08", september: "09", october: "10", november: "11", december: "12",
  };
  for (const [m, n] of Object.entries(months)) {
    const hit = t.match(new RegExp(`${m}\\s+(\\d{1,2})`));
    if (hit) return `${n}-${hit[1].padStart(2, "0")}`;
  }
  const digits = t.replace(/\D/g, "");
  return digits.length === 4 ? `${digits.slice(0, 2)}-${digits.slice(2)}` : t;
};

/* Two identifiers must both match one synthetic record. The caller
   states them; PIP never confirms which one failed. `presetRef` is
   Maya's reference already confirmed on this call (Phase 7 beat) —
   it counts as the second identifier. */
export function verifyIdentity(
  name: string,
  second: string,
  presetRef?: string | null,
): IdentityRecord | null {
  const n = normName(name);
  if (!n) return null;
  const rec = IDENTITY_RECORDS.find((r) => normName(r.name) === n);
  if (!rec) return null;
  /* Maya's Phase 7 beat accepts 1042 or 1043 as her confirmed
     reference, so the gate accepts either variant for her record. */
  const refs = rec.name === "Maya Patel" ? ["1042", "1043"] : [rec.caseReference];
  if (presetRef && refs.includes(presetRef)) return rec;
  const s = second.trim();
  if (refs.includes(s)) return rec;
  if (normCode(s) === rec.dobCode) return rec;
  return null;
}

/* ---------- phone capture: format-tolerant, synthetic-first ------ */
export function validatePhone(raw: string): { ok: true; formatted: string } | { ok: false; error: string } {
  const digits = raw.replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (ten.length !== 10)
    return {
      ok: false,
      error: "That doesn't look like a 10-digit number — try a synthetic one like 416-555-0142, or skip. Your booking doesn't depend on it.",
    };
  if (/^[01]/.test(ten) || ten.startsWith("911"))
    return { ok: false, error: "That number can't be used for a callback — try a synthetic 416-555-01xx number, or skip." };
  return { ok: true, formatted: `${ten.slice(0, 3)}-${ten.slice(3, 6)}-${ten.slice(6)}` };
}

/* ---------- after-hours simulated clock ---------------------------
   The toggle sets a simulated 8:40 p.m. clock; business settings
   (open/close) decide whether that is actually after hours. */
export const SIMULATED_EVENING = "20:40";
export function simulatedAfterHours(p: BusinessProfile, toggleOn: boolean): boolean {
  if (!toggleOn) return false;
  return SIMULATED_EVENING < p.openTime || SIMULATED_EVENING >= p.closeTime;
}

/* ---------- safety scene state + lines/choices -------------------- */
export type SafetyState = {
  view: "urgent" | "faq" | "identity" | "afterhours";
  branch?: UrgentBranchId;
  faqTopic?: FaqTopic;
  identity?: "verified" | "failed";
  disclosure?: string;
  queued?: boolean;
};

export function safetyLine(
  s: SafetyState,
  profile: BusinessProfile,
  afterHours: boolean,
): { text: string; lineId: string } {
  if (s.view === "urgent")
    return s.branch
      ? { text: URGENT_BRANCHES[s.branch].line, lineId: URGENT_BRANCHES[s.branch].lineId }
      : { text: URGENT_MENU_LINE, lineId: "urgent-menu" };
  if (s.view === "faq")
    return s.faqTopic
      ? { text: faqAnswer(s.faqTopic, profile, afterHours), lineId: "tts:faq" }
      : { text: FAQ_INTRO_LINE, lineId: "faq-intro" };
  if (s.view === "identity") {
    if (s.identity === "verified") return { text: IDENTITY_OK_LINE, lineId: "identity-ok" };
    if (s.identity === "failed") return { text: IDENTITY_FAILED_LINE, lineId: "identity-failed" };
    return { text: IDENTITY_ASK_LINE, lineId: "identity-ask" };
  }
  return s.queued
    ? { text: AFTERHOURS_QUEUED_LINE, lineId: "afterhours-queued" }
    : { text: AFTERHOURS_LINE, lineId: "afterhours-preamble" };
}

export function safetyChoices(s: SafetyState): Choice[] {
  if (s.view === "urgent") {
    if (s.branch)
      return [
        { label: "End simulated call", reply: "I'll hang up and get help now.", tag: "safety-end" },
        { label: "I'm safe — back to my call", reply: "I'm safe — let's go back to my call.", tag: "safety-back" },
      ];
    return [
      ...(Object.entries(URGENT_BRANCHES) as [UrgentBranchId, (typeof URGENT_BRANCHES)[UrgentBranchId]][]).map(
        ([id, b]) => ({ label: b.label, reply: b.reply, tag: `urgent-${id}` }),
      ),
      { label: "Not an emergency — back to my call", reply: "It's not an emergency — back to my call.", tag: "safety-back" },
    ];
  }
  if (s.view === "faq")
    return [
      ...FAQ_TOPICS.map((t) => ({ label: t.label, reply: t.reply, tag: `faq-${t.id}` })),
      { label: "Back to my call", reply: "Thanks — back to my call.", tag: "safety-back" },
    ];
  if (s.view === "identity") {
    if (s.identity === "verified")
      return [{ label: "Back to my call", reply: "Thank you — back to my call.", tag: "safety-back" }];
    if (s.identity === "failed")
      return [
        { label: "General clinic information", reply: "General clinic information, please.", tag: "safety-faq" },
        { label: "Back to my call", reply: "Back to my call, please.", tag: "safety-back" },
      ];
    return []; // the form + demo chips are the input here
  }
  if (s.queued)
    return [{ label: "Continue my request", reply: "Please continue my request.", tag: "safety-continue" }];
  return [
    { label: "This is urgent", reply: "This is urgent.", tag: "safety-urgent" },
    { label: "Clinic questions", reply: "I have a clinic question.", tag: "safety-faq" },
    { label: "Leave a request for the morning queue", reply: "Please leave my request for the morning queue.", tag: "safety-queue" },
  ];
}

/* Voice keywords — explicit lists only, never a guess. Checked
   before the chip matcher so urgent words interrupt any beat. */
export type SafetyIntent =
  | { kind: "urgent"; branch?: UrgentBranchId }
  | { kind: "faq"; topic?: FaqTopic }
  | { kind: "identity" };

export function safetyIntentForVoice(spoken: string): SafetyIntent | null {
  const n = ` ${spoken.toLowerCase().replace(/'/g, "")} `;
  if (/\b(suicid\w*|kill myself|harm myself|hurt myself|end my life)\b/.test(n))
    return { kind: "urgent", branch: "crisis-988" };
  if (/\b(poison\w*|overdose|swallowed)\b/.test(n)) return { kind: "urgent", branch: "poison" };
  if (/\b(chest pain|trouble breathing|cant breathe|cannot breathe|stroke|severe bleeding|bleeding badly|fainted|unresponsive|allergic reaction|call 911|emergency)\b/.test(n))
    return { kind: "urgent", branch: "emergency-911" };
  /* D5 (Phase 11 fix round): worsening-symptoms voice interrupts
     like the "New or worsening symptoms" chip. Explicit list only:
     "worsening badly/quickly/fast/rapidly", "symptoms (are)
     worsening", "worsening symptoms", "new or worsening",
     "symptoms (are) getting worse", "getting worse
     quickly/fast/rapidly", "getting much worse", "much worse
     now/today", "deteriorating badly/quickly/fast/rapidly".
     Judged NOT urgent (clarify; chip stays primary): ordinary
     "worse" alone, "a bit worse", "worse than yesterday",
     "worsening" with no symptom/intensifier (e.g. traffic). */
  if (/\b(worsening (badly|quickly|fast|rapidly)|symptoms (are )?worsening|worsening symptoms|new or worsening|symptoms (are )?getting worse|getting worse (quickly|fast|rapidly)|getting much worse|much worse (now|today)|deteriorating (badly|quickly|fast|rapidly))\b/.test(n))
    return { kind: "urgent" };
  if (/\b(urgent|health811|nurse advice)\b/.test(n))
    return /\b(health811|nurse advice)\b/.test(n)
      ? { kind: "urgent", branch: "nurse-811" }
      : { kind: "urgent" };
  if (/\b(my appointment details|appointment details|check my appointment)\b/.test(n))
    return { kind: "identity" };
  if (/\b(parking|directions|where are you|address)\b/.test(n)) return { kind: "faq", topic: "directions" };
  if (/\b(what should i bring|what to bring|bring with me)\b/.test(n)) return { kind: "faq", topic: "bring" };
  if (/\b(services|what do you offer)\b/.test(n)) return { kind: "faq", topic: "services" };
  if (/\b(hours|when are you open|opening times|what time do you (open|close))\b/.test(n))
    return { kind: "faq", topic: "hours" };
  return null;
}

/* Match speech inside a safety scene to its chips (tag keywords). */
export function matchSafetyChoice(spoken: string, choices: Choice[]): Choice | null {
  const intent = safetyIntentForVoice(spoken);
  const n = ` ${spoken.toLowerCase().replace(/'/g, "")} `;
  const byTag = (tag: string) => choices.find((c) => c.tag === tag) ?? null;
  if (intent?.kind === "urgent" && intent.branch) return byTag(`urgent-${intent.branch}`);
  if (intent?.kind === "faq" && intent.topic) return byTag(`faq-${intent.topic}`);
  if (/\b(back|continue|keep going|not an emergency|safe)\b/.test(n))
    return byTag("safety-back") ?? byTag("safety-continue");
  if (/\b(end|hang up|goodbye)\b/.test(n)) return byTag("safety-end");
  if (/\b(urgent|emergency)\b/.test(n)) return byTag("safety-urgent");
  if (/\b(question|general|information|clinic questions)\b/.test(n)) return byTag("safety-faq");
  if (/\b(morning queue|leave a request|queue)\b/.test(n)) return byTag("safety-queue");
  if (/\b(maya|1042)\b/.test(n)) return byTag("identity-demo-maya");
  if (/\b(sam|2077)\b/.test(n)) return byTag("identity-demo-sam");
  if (/\b(dont know|do not know|no reference)\b/.test(n)) return byTag("identity-unknown");
  return null;
}

/* ---------- components -------------------------------------------- */

export function PrivacyNotice({
  seen,
  onGotIt,
  onHear,
}: {
  seen: boolean;
  onGotIt: () => void;
  onHear: () => void;
}) {
  return (
    <div className="privacy-notice" role="note" aria-label="Recording and privacy notice (simulated demo)">
      <p>
        <b>Privacy notice (simulated):</b>{" "}
        {seen
          ? "Simulated call — may be recorded for the demo. Don't share real health information."
          : PRIVACY_LINE}
      </p>
      <div className="safety-actions">
        <button type="button" className="ctl" onClick={onHear}>
          Hear notice
        </button>
        {!seen ? (
          <button type="button" className="ctl" onClick={onGotIt}>
            Got it
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function AfterHoursToggle({
  on,
  profile,
  onChange,
}: {
  on: boolean;
  profile: BusinessProfile;
  onChange: (on: boolean) => void;
}) {
  const closed = simulatedAfterHours(profile, on);
  return (
    <div className="afterhours-toggle" role="group" aria-label="Simulated time of day">
      <span className="scenario-label">Simulated time</span>
      <div className="safety-actions">
        <button type="button" className="filter-chip" aria-pressed={!on} onClick={() => onChange(false)}>
          Open hours
        </button>
        <button type="button" className="filter-chip" aria-pressed={on} onClick={() => onChange(true)}>
          After hours (8:40 p.m.)
        </button>
      </div>
      <p className="tickets-sub">
        {on
          ? closed
            ? `8:40 p.m. is outside ${profile.name}'s settings hours (${profile.openTime}–${profile.closeTime}) — the after-hours front door will answer. Simulated.`
            : `8:40 p.m. is within ${profile.name}'s settings hours (${profile.openTime}–${profile.closeTime}) — the clinic counts as open. Simulated.`
          : "The clinic is open in this simulated demo."}
      </p>
    </div>
  );
}

/* Extra panel under PIP's line inside a safety scene: red-flag list,
   FAQ provenance, identity disclosure/form, after-hours promise. */
export function SafetyExtra({
  safety,
  profile,
  afterHours,
  presetRef,
  onIdentitySubmit,
}: {
  safety: SafetyState;
  profile: BusinessProfile;
  afterHours: boolean;
  presetRef: string | null;
  onIdentitySubmit: (name: string, second: string) => void;
}) {
  if (safety.view === "urgent" && !safety.branch)
    return (
      <div className="safety-panel" aria-label="Urgent help — simulated demo">
        <p>
          <b>Urgent help (simulated).</b> PIP can&rsquo;t assess symptoms and
          never triages. If any of these apply, treat it as an emergency:
        </p>
        <ul className="red-flag-list">
          {RED_FLAGS.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <p className="tickets-sub">
          This demo cannot call 911, 988, Health811 or the Ontario Poison
          Centre for you — please call directly.
        </p>
      </div>
    );
  if (safety.view === "urgent" && safety.branch)
    return (
      <div className="safety-panel urgent-panel" role="alert">
        <p>
          <b>Priority: Urgent.</b> {URGENT_BRANCHES[safety.branch].guidance}.
          An URGENT ticket flagged &ldquo;Needs human&rdquo; has been filed
          for staff follow-up (simulated) — it does not replace calling for
          help now.
        </p>
      </div>
    );
  if (safety.view === "faq")
    return (
      <div className="safety-panel" aria-label="Clinic questions — simulated">
        <p className="tickets-sub">
          General information from {profile.name}&rsquo;s settings — no
          identity check needed, and no ticket is filed for a question.
          {afterHours ? " The simulated clock is after hours." : ""}
        </p>
      </div>
    );
  if (safety.view === "identity" && !safety.identity)
    return <IdentityForm presetRef={presetRef} onSubmit={onIdentitySubmit} />;
  if (safety.view === "identity" && safety.identity === "verified")
    return (
      <div className="safety-panel" aria-label="Appointment details (simulated)">
        <p>{safety.disclosure}</p>
        <p className="tickets-sub">
          Simulated demo record — not real identity proofing, and no results
          or clinical information is ever shared here.
        </p>
      </div>
    );
  if (safety.view === "identity" && safety.identity === "failed")
    return (
      <div className="safety-panel" aria-label="Identity not verified (simulated)">
        <p>
          <b>Identity not verified.</b> No appointment information was shared.
          A callback to the number on file has been ticketed for staff
          (simulated) — the number itself is never read out.
        </p>
      </div>
    );
  if (safety.view === "afterhours")
    return (
      <div className="safety-panel" aria-label="After hours — simulated">
        <p>
          <b>After hours (simulated).</b> {profile.name} hours:{" "}
          {profile.hours || "not listed in settings"}. Routine requests join
          the morning queue — promised follow-up: {PROMISED_WINDOW}. Urgent
          needs get emergency guidance now, not the queue.
        </p>
      </div>
    );
  return null;
}

function IdentityForm({
  presetRef,
  onSubmit,
}: {
  presetRef: string | null;
  onSubmit: (name: string, second: string) => void;
}) {
  const [name, setName] = useState("");
  const [second, setSecond] = useState("");
  return (
    <div className="safety-panel" aria-label="Identity check — simulated demo">
      <p>
        <b>Identity check (simulated).</b> Please <i>state</i> two
        identifiers — PIP won&rsquo;t offer them for a yes/no, and never asks
        for a health-card number.
        {presetRef
          ? ` Your case reference was already confirmed on this call, so that counts as one identifier — please state your full name.`
          : ""}
      </p>
      <div className="identity-form">
        <label className="field">
          <span>Full name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Full name" autoComplete="off" maxLength={120} />
        </label>
        {!presetRef ? (
          <label className="field">
            <span>Case reference (or synthetic date-of-birth-style code)</span>
            <input value={second} onChange={(e) => setSecond(e.target.value)} aria-label="Case reference or synthetic code" autoComplete="off" maxLength={64} />
          </label>
        ) : null}
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={!name.trim() || (!presetRef && !second.trim())}
          onClick={() => onSubmit(name, second)}
        >
          Verify (simulated)
        </button>
      </div>
      <p className="tickets-sub">
        Synthetic demo records, so the demo is playable: Maya Patel — case
        reference 1042, code 03-14 · Sam Rivera — case reference 2077, code
        11-02. Anyone else correctly fails verification.
      </p>
      <div className="safety-actions" role="group" aria-label="Demo identity shortcuts">
        <button type="button" className="chip" onClick={() => onSubmit("Maya Patel", "1042")}>
          Maya Patel + 1042
        </button>
        <button type="button" className="chip" onClick={() => onSubmit("Sam Rivera", "2077")}>
          Sam Rivera + 2077
        </button>
        <button type="button" className="chip" onClick={() => onSubmit(name || "Caller", "")}>
          I don&rsquo;t know my reference
        </button>
      </div>
    </div>
  );
}

export function PhoneCapture({
  current,
  onSave,
  onHear,
}: {
  current: string | null;
  onSave: (formatted: string) => void;
  onHear: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const save = (raw: string) => {
    const v = validatePhone(raw);
    if (!v.ok) {
      setError(v.error);
      setSaved(false);
      return;
    }
    setError(null);
    setSaved(true);
    onSave(v.formatted);
  };
  return (
    <div className="safety-panel phone-capture" aria-label="Callback phone number — simulated, optional">
      <p>
        <b>Callback phone (simulated, optional).</b> Synthetic numbers only,
        like 416-555-0142 — please don&rsquo;t enter a real number. Your
        booking doesn&rsquo;t depend on it.
        {current ? ` On your ticket: ${current} (simulated).` : ""}
      </p>
      <div className="identity-form">
        <label className="field">
          <span>Phone number (simulated)</span>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            inputMode="tel"
            placeholder="416-555-0142"
            aria-label="Callback phone number, simulated and optional"
            maxLength={32}
          />
        </label>
        <button type="button" className="btn btn-primary btn-sm" disabled={!draft.trim()} onClick={() => save(draft)}>
          Save number
        </button>
        <button type="button" className="chip" onClick={() => save("416-555-0142")}>
          Use 416-555-0142 (synthetic)
        </button>
        <button type="button" className="ctl" onClick={onHear}>
          Hear the ask
        </button>
      </div>
      {error ? (
        <p className="voice-error" role="alert">
          {error}
        </p>
      ) : saved ? (
        <p className="save-note" role="status">
          Saved on your ticket (simulated).
        </p>
      ) : null}
    </div>
  );
}
