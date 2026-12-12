"use client";

import { torontoParts, torontoSlotLabel } from "./business";

/* Scenario scripts + live ticket rows, split out of app/demo.tsx in
   Phase 8 (demo.tsx had 2,781 bytes under the single-file deploy upload
   cap; see docs/PHASE8.md §0). Behaviour is the Phase 1-7 code moved,
   not rewritten. */

export const STATE_NAMES = ["Warm", "Empathetic", "Curious", "Calm", "Reassuring", "Delighted"] as const;

export const SLOTS = [
  { id: "thu-am", label: "Thursday at 10:30 a.m.", day: "Thursday" },
  { id: "thu-pm", label: "Thursday at 2:00 p.m.", day: "Thursday" },
  { id: "wed-am", label: "Wednesday at 9:15 a.m.", day: "Wednesday" },
] as const;

export type Slot = (typeof SLOTS)[number];

/* Reschedule/cancel (Scenario B) branches at beat 2: the caller either
   moves the appointment (action "reschedule", with a new slot) or cancels
   it (action "cancel", no new slot). The other scenarios never set it. */
export type Action = "reschedule" | "cancel" | null;

export type Ctx = { slot: Slot; action: Action };

export type Choice = {
  label: string;
  reply: string;
  slotId?: Slot["id"];
  /* D-32: the value a confirm beat offers (matcher-only; no
     ticket side effects, unlike slotId). */
  offeredSlotId?: Slot["id"];
  action?: Exclude<Action, null>;
  /* Phase 7: Maya's confirmed case reference, on the reference chips. */
  caseRef?: string;
  /* Phase 7: tagged choices (handoff offer, callback scene) the
     matcher handles on their own rules — see app/voice.tsx. */
  tag?: string;
};

export type Beat = {
  flow: number; // index into the six-step flow strip
  /* Phase 7: index into STATE_NAMES when it differs from the beat
     index (Maya has seven beats; her reference beat is Curious and
     the existing beats keep their moods). Defaults to the beat. */
  mood?: number;
  pip: (ctx: Ctx) => string;
  maya: (ctx: Ctx) => Choice[];
};

/* ---- Scenario: Maya Patel — missed appointment, rebook (Phase 1) ---- */
const MAYA_BEATS: Beat[] = [
  {
    flow: 0,
    pip: () => "Hi, this is Pip, your AI receptionist. How can I help today?",
    maya: () => [
      { label: "I missed my appointment", reply: "Hi — I missed my appointment today." },
      { label: "I need to rebook", reply: "Hello, I need to rebook my appointment." },
    ],
  },
  {
    flow: 1,
    pip: () =>
      "I'm so sorry you missed your appointment — let's get you rebooked. Can I take your name?",
    maya: () => [
      { label: "Maya Patel", reply: "Maya Patel." },
      { label: "It's Maya Patel", reply: "It's Maya Patel — M-A-Y-A." },
    ],
  },
  {
    /* Phase 7 (audit item 5): the depicted Curious beat — confirm the
       case reference, disambiguate the last digit. The matcher accepts
       spoken digits/words and never guesses (app/voice.tsx). */
    flow: 1,
    mood: 2,
    pip: () =>
      "Thanks, Maya — can I confirm your case reference? I heard 1042 or 1043. Could you read the last digit again?",
    maya: () => [
      { label: "It ends in 2 — 1042", reply: "It ends in two — 1042.", caseRef: "1042" },
      { label: "It ends in 3 — 1043", reply: "It ends in three — 1043.", caseRef: "1043" },
    ],
  },
  {
    flow: 2,
    mood: 2,
    pip: () => "Thanks, Maya. What time works best for you this week — morning or afternoon?",
    maya: () => [
      { label: "Thursday morning works", reply: "Thursday morning works for me.", slotId: "thu-am" },
      { label: "Thursday afternoon", reply: "Thursday afternoon would be good.", slotId: "thu-pm" },
      { label: "I need something sooner", reply: "I need something sooner, if you have it.", slotId: "wed-am" },
    ],
  },
  {
    flow: 3,
    mood: 3,
    pip: (ctx) => `Let me confirm that for you — ${ctx.slot.label} — does that work?`,
    maya: (ctx) => [
      { label: "Yes, that's perfect", reply: "Yes, that's perfect.", offeredSlotId: ctx.slot.id },
      { label: "Yes — please book it", reply: "Yes — please book it.", offeredSlotId: ctx.slot.id },
    ],
  },
  {
    flow: 4,
    mood: 4,
    pip: (ctx) =>
      `You're all set. I'll send a confirmation and a reminder the day before your ${ctx.slot.day} appointment.`,
    maya: () => [
      { label: "Thank you!", reply: "Thank you!" },
      { label: "Great, thanks so much", reply: "Great, thanks so much." },
    ],
  },
  {
    flow: 5,
    mood: 5,
    pip: (ctx) => `Wonderful — see you ${ctx.slot.day}!`,
    maya: () => [],
  },
];

/* ---- Scenario A: Jordan Lee — new-patient booking, first visit ---- */
const NEW_PATIENT_BEATS: Beat[] = [
  {
    flow: 0,
    pip: () => "Hi, this is Pip, your AI receptionist. How can I help today?",
    maya: () => [
      { label: "I'd like to book a first visit", reply: "Hi — I'd like to book a first visit, please." },
      { label: "I'm a new patient", reply: "Hello, I'm a new patient — I need an appointment." },
    ],
  },
  {
    flow: 1,
    pip: () =>
      "Welcome — I'd love to help you book your first visit. Could I take your name, please?",
    maya: () => [
      { label: "Jordan Lee", reply: "Jordan Lee." },
      { label: "It's Jordan Lee", reply: "It's Jordan Lee — J-O-R-D-A-N." },
    ],
  },
  {
    flow: 2,
    pip: () =>
      "Thanks, Jordan. What brings you in — and is there a time that works best this week?",
    maya: () => [
      { label: "A check-up — Thursday morning", reply: "A check-up, please — Thursday morning works for me.", slotId: "thu-am" },
      { label: "A check-up — Thursday afternoon", reply: "A check-up, please — Thursday afternoon would be good.", slotId: "thu-pm" },
      { label: "Something sooner, if possible", reply: "Something sooner, if possible.", slotId: "wed-am" },
    ],
  },
  {
    flow: 3,
    pip: (ctx) =>
      `Let me confirm that for you — ${ctx.slot.label} — for your first visit. Does that work?`,
    maya: (ctx) => [
      { label: "Yes, that's perfect", reply: "Yes, that's perfect.", offeredSlotId: ctx.slot.id },
      { label: "Yes — please book it", reply: "Yes — please book it.", offeredSlotId: ctx.slot.id },
    ],
  },
  {
    flow: 4,
    pip: (ctx) =>
      `You're all set. I'll send a confirmation and a reminder the day before your ${ctx.slot.day} visit.`,
    maya: () => [
      { label: "Thank you!", reply: "Thank you!" },
      { label: "Great, thanks so much", reply: "Great, thanks so much." },
    ],
  },
  {
    flow: 5,
    pip: (ctx) => `Wonderful — welcome aboard, and see you ${ctx.slot.day}!`,
    maya: () => [],
  },
];

/* ---- Scenario B: Sam Rivera — reschedule or cancel an existing appointment.
   Sam's existing appointment is Friday at 11:00 a.m. Beat 2 branches:
   reschedule picks a new slot; cancel ends the booking instead. Beats 3–5
   (and the ticket) read the branch from ctx.action. ---- */
export const EXISTING_APPT = "Friday at 11:00 a.m.";

const RESCHEDULE_BEATS: Beat[] = [
  {
    flow: 0,
    pip: () => "Hi, this is Pip, your AI receptionist. How can I help today?",
    maya: () => [
      { label: "I need to change my appointment", reply: "Hi — I need to change my appointment." },
      { label: "I need to reschedule", reply: "Hello, I need to reschedule — something came up." },
    ],
  },
  {
    flow: 1,
    pip: () =>
      "Of course — I'm sorry for the trouble. Could I take your name so I can find your appointment?",
    maya: () => [
      { label: "Sam Rivera", reply: "Sam Rivera." },
      { label: "It's Sam Rivera", reply: "It's Sam Rivera." },
    ],
  },
  {
    flow: 2,
    pip: () =>
      `Thanks, Sam. I found your appointment — ${EXISTING_APPT} Would you like to move it, or cancel it?`,
    maya: () => [
      { label: "Move it to Thursday morning", reply: "Could we move it to Thursday morning?", slotId: "thu-am", action: "reschedule" },
      { label: "Move it to Thursday afternoon", reply: "Could we move it to Thursday afternoon?", slotId: "thu-pm", action: "reschedule" },
      { label: "Cancel it, please", reply: "Please cancel it.", action: "cancel" },
    ],
  },
  {
    flow: 3,
    pip: (ctx) =>
      ctx.action === "cancel"
        ? `Just to confirm — you'd like to cancel your ${EXISTING_APPT} appointment. Is that right?`
        : `Let me confirm that for you — ${ctx.slot.label} — does that work?`,
    maya: (ctx) =>
      ctx.action === "cancel"
        ? [
            { label: "Yes, cancel it", reply: "Yes, cancel it." },
            { label: "Yes, that's right", reply: "Yes, that's right." },
          ]
        : [
            { label: "Yes, that's perfect", reply: "Yes, that's perfect.", offeredSlotId: ctx.slot.id },
            { label: "Yes — please move it", reply: "Yes — please move it.", offeredSlotId: ctx.slot.id },
          ],
  },
  {
    flow: 4,
    pip: (ctx) =>
      ctx.action === "cancel"
        ? "Done — your Friday appointment is cancelled. I'll send a confirmation so you have it in writing."
        : `You're all set. I'll send a confirmation and a reminder the day before your ${ctx.slot.day} appointment.`,
    maya: () => [
      { label: "Thank you!", reply: "Thank you!" },
      { label: "Great, thanks so much", reply: "Great, thanks so much." },
    ],
  },
  {
    flow: 5,
    pip: (ctx) =>
      ctx.action === "cancel"
        ? "Take care — and call us any time you'd like to rebook."
        : `Wonderful — see you ${ctx.slot.day}!`,
    maya: () => [],
  },
];

export type ScenarioId = "maya" | "new-patient" | "reschedule";

export type Scenario = {
  id: ScenarioId;
  name: string;
  caller: string;
  initials: string;
  tag: string;
  incomingSub: string;
  beats: Beat[];
};

export const SCENARIOS: Scenario[] = [
  {
    id: "maya",
    name: "Missed appointment",
    caller: "Maya Patel",
    initials: "MP",
    tag: "Missed appointment",
    incomingSub: "Missed appointment · Wants to rebook",
    beats: MAYA_BEATS,
  },
  {
    id: "new-patient",
    name: "New-patient booking",
    caller: "Jordan Lee",
    initials: "JL",
    tag: "New patient",
    incomingSub: "First visit · Wants to book a check-up",
    beats: NEW_PATIENT_BEATS,
  },
  {
    id: "reschedule",
    name: "Reschedule / cancel",
    caller: "Sam Rivera",
    initials: "SR",
    tag: "Change appointment",
    incomingSub: `Has ${EXISTING_APPT} · Wants to move or cancel it`,
    beats: RESCHEDULE_BEATS,
  },
];

/* Which recording plays for a beat. Maya keeps the Phase 1 files (b0–b5).
   Scenario A uses a0/a1/a2 + slot variants; Scenario B uses r1/r2 + slot
   and cancel variants. Beat 0 is the same greeting in every scenario, so
   all three share b0. The spoken words are identical to the on-screen
   line. */
export const lineIdFor = (scenarioId: ScenarioId, beat: number, slot: Slot, action: Action): string => {
  const day = slot.day === "Wednesday" ? "wed" : "thu";
  if (scenarioId === "new-patient") {
    if (beat === 0) return "b0";
    if (beat === 1) return "a1";
    if (beat === 2) return "a2";
    if (beat === 3) return `a3-${slot.id}`;
    return beat === 4 ? `a4-${day}` : `a5-${day}`;
  }
  if (scenarioId === "reschedule") {
    if (beat === 0) return "b0";
    if (beat === 1) return "r1";
    if (beat === 2) return "r2";
    if (beat === 3) return action === "cancel" ? "r3-cancel" : `r3-${slot.id}`;
    if (beat === 4) return action === "cancel" ? "r4-cancel" : `r4-${day}`;
    return action === "cancel" ? "r5-cancel" : `r5-${day}`;
  }
  /* Maya: seven beats since Phase 7 — beat 2 is the case-reference
     (Curious) line; the Phase 1 recordings shift by one after it. */
  if (beat === 0) return "b0";
  if (beat === 1) return "b1";
  if (beat === 2) return "b-ref";
  if (beat === 3) return "b2";
  if (beat === 4) return `b3-${slot.id}`;
  return beat === 5 ? `b4-${day}` : `b5-${day}`;
};

export type TicketRows = {
  status: string;
  caller: string;
  need: string;
  preferred: string;
  slot: string;
  callback: string;
  outcome: string;
};

/* Live ticket rows for a scenario at a beat. Maya's values are the Phase 1
   values, unchanged. The cancel branch files "Cancelled (was Friday
   11:00 a.m.)" as the slot, never a new slot. */
export function ticketRowsFor(
  sc: Scenario,
  beat: number,
  slot: Slot,
  action: Action,
  preferred: string | null,
): TicketRows {
  const isCancel = sc.id === "reschedule" && action === "cancel";
  /* Phase 7: Maya has seven beats (the case-reference beat), the
     others six — thresholds are relative to the final beat, so the
     values at each stage are the Phase 1 values, unchanged. */
  const final = sc.beats.length - 1;
  const status =
    beat === 0
      ? "Call in progress"
      : beat === 1
        ? "Call in progress — intake"
        : beat < final - 2
          ? "Open — ticket created"
          : beat === final - 2
            ? isCancel
              ? "Open — cancel requested"
              : "Scheduled"
            : beat === final - 1
              ? "Callback logged"
              : isCancel
                ? "Cancelled"
                : "Resolved";
  const need =
    sc.id === "new-patient"
      ? "New-patient booking — first visit (check-up)"
      : sc.id === "reschedule"
        ? isCancel || action === "cancel"
          ? "Cancel appointment"
          : beat >= 2 && action === "reschedule"
            ? "Reschedule appointment"
            : "Change appointment (reschedule or cancel)"
        : "Rebook missed appointment";
  const slotText =
    beat < final - 2
      ? "—"
      : isCancel
        ? `Cancelled (was ${EXISTING_APPT})`
        : slot.label;
  const callback =
    beat < final - 1
      ? "—"
      : isCancel
        ? "Cancellation confirmation sent"
        : sc.id === "new-patient"
          ? "Confirmation sent · Reminder day before · New-patient forms ready on arrival"
          : "Confirmation sent · Reminder day before";
  const outcome =
    beat < final
      ? "—"
      : isCancel
        ? "Cancelled — confirmation sent"
        : sc.id === "new-patient"
          ? `Confirmed — see you ${slot.day}`
          : `Confirmed — see you ${slot.day}`;
  return {
    /* Fix round: the caller is known from the incoming screen, and the
       ticket is first filed on the first choice (beat 1) — so the filed
       record (and the dashboard history row) names the caller from beat
       1, not beat 2. Before this the history showed "—" for a call
       still in progress until intake completed. Beat 0 is never filed,
       so it keeps "—". */
    status,
    caller: beat >= 1 ? sc.caller : "—",
    need: beat >= 1 ? need : "—",
    preferred: preferred ?? "—",
    slot: slotText,
    callback,
    outcome,
  };
}

/* Decline takes a message and opens the ticket: the caller is not lost,
   PIP files the message and a callback is pending. */
export function declinedRowsFor(sc: Scenario): TicketRows {
  return {
    status: "Open — message taken",
    caller: sc.caller,
    need:
      sc.id === "new-patient"
        ? "New-patient booking — first visit"
        : sc.id === "reschedule"
          ? "Change appointment (reschedule or cancel)"
          : "Rebook missed appointment",
    preferred: "—",
    slot: "—",
    callback: "Message taken — callback pending",
    outcome: "Message taken",
  };
}


/* ---------- Phase 7: human handoff (audit item 7, the Calm beat) ----
   "Speak to a person" during intake runs PIP's Calm line — the exact
   depicted words — and choosing it runs a simulated handoff: the
   ticket is flagged "Needs human", the outcome is recorded, and it
   stays assignable/actionable from the inbox. No real person is
   connected, and the UI says so. Declining continues intake at the
   same beat. */
export const HANDOFF_OFFER =
  "I can hear how frustrating this has been. Would you like me to get someone on the line?";
export const HANDOFF_DONE =
  "Of course — I'll get someone on the line for you now. I've flagged your ticket so the team can pick it up right away.";
export const HANDOFF_CHOICES: Choice[] = [
  { label: "Yes, get someone on the line", reply: "Yes, please get someone on the line.", tag: "handoff-accept" },
  { label: "No, let's keep going", reply: "No, let's keep going.", tag: "handoff-decline" },
];

/* ---------- Phase 8: in-call callback negotiation ----------
   The Reassuring beat: after the caller confirms the slot, PIP agrees
   the callback time in-call ("I'll add that to your ticket") instead
   of only scheduling after the call. Fixed spoken lines (recordings
   say exactly what is on screen); the stored label uses the Phase 7
   scheduler format with the real date. See docs/PHASE8.md §2. */
const NEG_OFFER_TODAY =
  "Would a callback today at 3:00 p.m. Toronto time work? I'll add that to your ticket.";
const NEG_OFFER_TOMORROW =
  "Would a callback tomorrow at 3:00 p.m. Toronto time work? I'll add that to your ticket.";
export const NEG_AGREED =
  "Perfect — I've added that callback to your ticket. We'll call you then to confirm everything is set.";
export const NEG_DECLINED =
  "No problem at all — I won't add a callback. Your ticket has everything on it.";

export type Negotiation = {
  line: string;
  lineId: string;
  offerLabel: string;
  offerShort: string;
  altLabel: string;
  altShort: string;
};

export function negotiationFor(now = new Date()): Negotiation {
  /* D-2: the today/tomorrow decision and the stored label dates are
     Toronto wall-clock (America/Toronto), not device-local. Today
     3 p.m. is offered while Toronto time is before 2:30 p.m. */
  const p = torontoParts(now);
  if (p.hour * 60 + p.minute < 14 * 60 + 30)
    return {
      line: NEG_OFFER_TODAY, lineId: "neg-offer-today",
      offerLabel: torontoSlotLabel(now, 0, 15, "afternoon"), offerShort: "today at 3:00 p.m.",
      altLabel: torontoSlotLabel(now, 1, 10, "morning"), altShort: "tomorrow at 10:00 a.m.",
    };
  return {
    line: NEG_OFFER_TOMORROW, lineId: "neg-offer-tomorrow",
    offerLabel: torontoSlotLabel(now, 1, 15, "afternoon"), offerShort: "tomorrow at 3:00 p.m.",
    altLabel: torontoSlotLabel(now, 1, 16, "afternoon"), altShort: "tomorrow at 4:00 p.m.",
  };
}

export function negotiationChoices(n: Negotiation): Choice[] {
  return [
    { label: `Yes — ${n.offerShort} works`, reply: `Yes — ${n.offerShort} works for me.`, tag: "callback-agree" },
    { label: `${n.altShort[0].toUpperCase()}${n.altShort.slice(1)} instead`, reply: `Could we do ${n.altShort} instead?`, tag: "callback-alt" },
    { label: "No callback needed", reply: "No callback needed, thanks.", tag: "callback-decline" },
  ];
}


/* Outcome panel copy for the finished call (moved from demo.tsx in
   Phase 10 for the deploy cap; wording unchanged). */
export function outcomeCopy(
  scenarioId: ScenarioId, action: Action, slot: Slot,
  agreedCallback: { label: string } | null, ticketId: string,
  torontoTime: (label: string) => string,
): { heading: string; body: string } {
  return {
    heading:
      scenarioId === "reschedule" && action === "cancel"
        ? "All done — your Friday appointment is cancelled."
        : `You’re all set — see you ${slot.day}!`,
    body: agreedCallback
      ? `Confirmation sent · Callback agreed on the call for ${torontoTime(agreedCallback.label)} · Ticket ${ticketId} is Scheduled — staff review, then PIP calls back (simulated). Every step is filed on the same ticket.`
      : scenarioId === "reschedule" && action === "cancel"
        ? `Cancellation confirmed · Confirmation sent · Ticket ${ticketId} cancelled. Every step of this call is filed on the same ticket.`
        : scenarioId === "new-patient"
          ? `Confirmation sent · Reminder scheduled for the day before · New-patient forms ready on arrival · Ticket ${ticketId} resolved. Every step of this call is filed on the same ticket.`
          : `Confirmation sent · Reminder scheduled for the day before · Ticket ${ticketId} resolved. Every step of this call is filed on the same ticket.`,
  };
}
