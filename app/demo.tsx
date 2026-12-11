"use client";

import { useEffect, useRef, useState } from "react";

import {
  Dashboard,
  DEFAULT_PROFILE,
  TicketActions,
  appendTimeline,
  loadProfile,
  saveProfile,
  ticketBucket,
  ticketMatches,
  ticketsToCsv,
  ticketsToJson,
  torontoTime,
  type BusinessProfile,
  type SavedTicket,
  type TicketEvent,
} from "./business";
import {
  CallbackScene,
  CallbackScheduler,
  TicketTimeline,
  applyCallbackAbandon,
  applyCallbackResult,
  callbackIntroFor,
  callbackSlots,
  canSimulateCallback,
  defaultPurposeFor,
  type CallbackResultKind,
  type CallbackSlot,
} from "./callback";
import {
  TicketPanel,
  TranscriptTurn,
  VoicePicker,
  Waveform,
  type VoiceId,
} from "./panels";
import { ShareDemoButton } from "./share";
import {
  fmtTalkSecs,
  hasVoiceTurns,
  isIOSDevice,
  matchSpeechToChoice,
  talkTimeSecs,
  useVoiceCapture,
  type VoiceFinal,
} from "./voice";

/* Interactive demo — SIMULATED incoming calls. No real calls, no mic
   unless the caller taps it. PIP's lines are pre-recorded Kokoro-82M
   audio (offline, free, no keys); browser TTS is the load-failure
   fallback, then text + waveform. Caller voice input maps speech onto
   the reply chips (app/voice.tsx). Maya Patel, Jordan Lee and Sam
   Rivera are synthetic demo data. See docs/PHASE2.md–PHASE7.md. */

const STATE_NAMES = ["Warm", "Empathetic", "Curious", "Calm", "Reassuring", "Delighted"] as const;

const SLOTS = [
  { id: "thu-am", label: "Thursday at 10:30 a.m.", day: "Thursday" },
  { id: "thu-pm", label: "Thursday at 2:00 p.m.", day: "Thursday" },
  { id: "wed-am", label: "Wednesday at 9:15 a.m.", day: "Wednesday" },
] as const;

type Slot = (typeof SLOTS)[number];

/* Reschedule/cancel (Scenario B) branches at beat 2: the caller either
   moves the appointment (action "reschedule", with a new slot) or cancels
   it (action "cancel", no new slot). The other scenarios never set it. */
type Action = "reschedule" | "cancel" | null;

type Ctx = { slot: Slot; action: Action };

export type Choice = {
  label: string;
  reply: string;
  slotId?: Slot["id"];
  action?: Exclude<Action, null>;
  /* Phase 7: Maya's confirmed case reference, on the reference chips. */
  caseRef?: string;
  /* Phase 7: tagged choices (handoff offer, callback scene) the
     matcher handles on their own rules — see app/voice.tsx. */
  tag?: string;
};

type Beat = {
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
    maya: () => [
      { label: "Yes, that's perfect", reply: "Yes, that's perfect." },
      { label: "Yes — please book it", reply: "Yes — please book it." },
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
    maya: () => [
      { label: "Yes, that's perfect", reply: "Yes, that's perfect." },
      { label: "Yes — please book it", reply: "Yes — please book it." },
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
const EXISTING_APPT = "Friday at 11:00 a.m.";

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
            { label: "Yes, that's perfect", reply: "Yes, that's perfect." },
            { label: "Yes — please move it", reply: "Yes — please move it." },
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

type ScenarioId = "maya" | "new-patient" | "reschedule";

type Scenario = {
  id: ScenarioId;
  name: string;
  caller: string;
  initials: string;
  tag: string;
  incomingSub: string;
  beats: Beat[];
};

const SCENARIOS: Scenario[] = [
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
const lineIdFor = (scenarioId: ScenarioId, beat: number, slot: Slot, action: Action): string => {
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

/* Caller voice input + iOS rules live in app/voice.tsx (Phase 6 split). */

declare global {
  interface Window {
    __pipMatchSpeech?: (spoken: string) => string | null;
    __pipCallbackSlots?: () => { id: string; label: string }[];
    /* Phase 4 test hooks (headless probing only, read-only views of the
       ticket list): the export generators and the stored tickets, so QA
       can verify export content without driving a browser download. */
    __pipExportCsv?: () => string;
    __pipExportJson?: () => string;
    __pipTickets?: () => SavedTicket[];
  }
}

/* Phase 6: a caller turn captured by voice keeps the raw heard words
   (`heard`), the chip they matched to (`matchedLabel`), the talk
   duration in seconds (`talkSecs`), whether the matcher matched
   (`matched` — false = saved but not matched, never silently dropped),
   and whether the 60 s cap stopped the utterance (`capped`). Turns from
   tapped replies and PIP lines carry none of these fields. */
export type Turn = {
  who: string;
  text: string;
  heard?: string;
  matchedLabel?: string;
  talkSecs?: number;
  matched?: boolean;
  capped?: boolean;
};

function fmtElapsed(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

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
function ticketRowsFor(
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
function declinedRowsFor(sc: Scenario): TicketRows {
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

/* ---------- Tickets inbox store (browser only) ----------
   Every answered or declined call files a ticket in localStorage, so the
   inbox survives reload. Numbers continue from PIP-1001: the first ticket
   this browser has ever filed is PIP-1001, the next PIP-1002, and so on.
   The live ticket panel always shows the current call's number. */
const TICKET_STORE_KEY = "pip-tickets-v1";
const TICKET_COUNTER_KEY = "pip-ticket-counter-v1";

/* SavedTicket (the stored ticket, with Phase 3 callbackAt and the Phase 4
   createdAt / assignee / notes fields) and ticketBucket live in
   app/business.tsx — the dashboard shares them. */

function loadTickets(): SavedTicket[] {
  try {
    const raw = localStorage.getItem(TICKET_STORE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedTicket[]) : [];
  } catch {
    return [];
  }
}

/* Phase 5 fix: clear the ticket store as one unit (?fresh=1 and Clear). */
function clearTicketStore() {
  try {
    localStorage.removeItem(TICKET_STORE_KEY);
    localStorage.removeItem(TICKET_COUNTER_KEY);
  } catch {
    /* Storage unavailable — nothing to clear. */
  }
}

function peekTicketNumber(): number {
  const raw = localStorage.getItem(TICKET_COUNTER_KEY);
  return raw ? parseInt(raw, 10) || 1001 : 1001;
}

function allocTicketNumber(): number {
  const next = peekTicketNumber();
  localStorage.setItem(TICKET_COUNTER_KEY, String(next + 1));
  return next;
}

/* ---------- Phase 7: human handoff (audit item 7, the Calm beat) ----
   "Speak to a person" during intake runs PIP's Calm line — the exact
   depicted words — and choosing it runs a simulated handoff: the
   ticket is flagged "Needs human", the outcome is recorded, and it
   stays assignable/actionable from the inbox. No real person is
   connected, and the UI says so. Declining continues intake at the
   same beat. */
const HANDOFF_OFFER =
  "I can hear how frustrating this has been. Would you like me to get someone on the line?";
const HANDOFF_DONE =
  "Of course — I'll get someone on the line for you now. I've flagged your ticket so the team can pick it up right away.";
const HANDOFF_CHOICES: Choice[] = [
  { label: "Yes, get someone on the line", reply: "Yes, please get someone on the line.", tag: "handoff-accept" },
  { label: "No, let's keep going", reply: "No, let's keep going.", tag: "handoff-decline" },
];

export default function DemoCall({
  onStateChange,
  onFlowStep,
  onProfileName,
}: {
  onStateChange: (i: number) => void;
  onFlowStep: (i: number) => void;
  /* Phase 4: the business name, for the hero note in page.tsx. */
  onProfileName?: (name: string) => void;
}) {
  const [started, setStarted] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [scenarioId, setScenarioId] = useState<ScenarioId>("maya");
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const [beat, setBeat] = useState(0);
  const [slot, setSlot] = useState<Slot>(SLOTS[0]);
  const [action, setAction] = useState<Action>(null);
  const [preferred, setPreferred] = useState<string | null>(null);
  /* Phase 7: Maya's confirmed case reference, once she confirms it. */
  const [caseReference, setCaseReference] = useState<string | null>(null);
  /* Phase 7: human handoff — null (intake), "offer" (Calm line shown,
     awaiting the caller's choice), "done" (simulated handoff run). */
  const [handoff, setHandoff] = useState<null | "offer" | "done">(null);
  /* Phase 7: the ticket whose simulated callback scene is open, and a
     launch counter so re-launching remounts the scene fresh. */
  const [callbackSceneId, setCallbackSceneId] = useState<string | null>(null);
  const [callbackSceneKey, setCallbackSceneKey] = useState(0);
  const [transcript, setTranscript] = useState<Turn[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  /* Honest voice state: true only when a speak was attempted but the browser
     could not actually produce speech (no voices, utterance error, or the
     utterance never started). Shown in the demo so a silent waveform is
     never mistaken for audible speech. */
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const [voiceId, setVoiceId] = useState<VoiceId>("warm-us");
  /* ---------- Phase 3/6: caller voice input ----------
     Recognition lives in app/voice.tsx (useVoiceCapture); this component
     only decides what a final result means (handleVoiceFinal, below —
     it needs choose(), defined later, so the hook reads it through its
     options ref and always sees the current call state). */
  const voice = useVoiceCapture({
    onFinal: (f) => handleVoiceFinal(f),
    canRestart: () =>
      started && handoff !== "done" && (handoff === "offer" || beat < scenario.beats.length - 1),
    lang: voiceId === "warm-uk" ? "en-GB" : "en-US",
  });
  /* ---------- Phase 3: callback scheduling state ---------- */
  /* Callback time scheduled for the CURRENT call's ticket (live panel). */
  const [callbackScheduled, setCallbackScheduled] = useState<string | null>(null);
  /* Callback time scheduled from the inbox detail view, per ticket. */
  const [inboxScheduled, setInboxScheduled] = useState<Record<string, string>>({});
  /* Current call's ticket number (PIP-1001 first, then PIP-1002, …).
     Provisional until the call files its ticket (first choice, or
     Decline): Answering alone must not file a blank ticket — otherwise
     every Replay would litter the inbox with "Call in progress — —"
     tickets. filedIdRef is the number this call actually filed under. */
  const [ticketId, setTicketId] = useState<string>("PIP-1001");
  const filedIdRef = useRef<string | null>(null);
  /* Tickets inbox: every ticket filed in this browser. */
  const [tickets, setTickets] = useState<SavedTicket[]>([]);
  const [filter, setFilter] = useState<"All" | "Open" | "Scheduled" | "Resolved" | "Cancelled">("All");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  /* ---------- Phase 4: ticket search + business profile ---------- */
  const [ticketQuery, setTicketQuery] = useState("");
  /* Phase 5: increments every time saved tickets are cleared, so the
     dashboard search clears with them (see Dashboard searchResetKey). */
  const [clearCount, setClearCount] = useState(0);
  /* The profile starts as the default and is replaced from storage
     after mount (same deferred-load pattern as the inbox, so the
     server-rendered default and the first client render agree). */
  const [profile, setProfile] = useState<BusinessProfile>(DEFAULT_PROFILE);
  useEffect(() => {
    /* Deferred a microtask so the state update is a callback, not a
       synchronous setState in the effect body (same pattern as the
       inbox load below). */
    queueMicrotask(() => {
      const p = loadProfile();
      setProfile(p);
      onProfileName?.(p.name);
    });
  }, [onProfileName]);
  const handleProfileSave = (p: BusinessProfile) => {
    saveProfile(p);
    setProfile(p);
    onProfileName?.(p.name);
  };
  const timerRef = useRef<number | null>(null);
  /* One shared audio element for the pre-recorded lines. */
  const audioRef = useRef<HTMLAudioElement | null>(null);
  /* Generation of the audio line currently owned by the shared element.
     tryAudioLine arms a 5 s load-timeout that outlives stopAudio (a timer,
     not an element handler), so a voice switch / next beat / pause during
     the load window used to let the OLD line's timeout fire into the NEW
     line — pausing it mid-play and triggering a TTS re-speak of the old
     line in the old voice. stopAudio bumps this; the timeout only acts
     when its generation is still current. */
  const audioGenRef = useRef(0);

  const ctx: Ctx = { slot, action };
  /* Phase 7: Maya has seven beats; the final beat differs per scenario. */
  const finalBeat = scenario.beats.length - 1;
  const moodIndex =
    handoff !== null ? 3 : (scenario.beats[beat].mood ?? beat);
  const pipLine = !started
    ? ""
    : handoff === "offer"
      ? HANDOFF_OFFER
      : handoff === "done"
        ? HANDOFF_DONE
        : scenario.beats[beat].pip(ctx);

  /* Load the inbox once (browser storage only), deferred a microtask
     so the set is a callback, not a synchronous setState in the effect
     body. Phase 5 fix: ?fresh=1 must start with an empty inbox — the
     flag is read synchronously here, BEFORE the param is stripped
     below, and the store is cleared before the deferred load runs.
     Plain loads keep tickets; a fresh load lands on the picker. */
  useEffect(() => {
    const fresh =
      new URL(window.location.href).searchParams.get("fresh") === "1";
    queueMicrotask(() => {
      if (fresh) {
        clearTicketStore();
        setTickets([]);
      } else {
        setTickets(loadTickets());
      }
    });
    if (fresh) {
      const url = new URL(window.location.href);
      url.searchParams.delete("fresh");
      window.history.replaceState(null, "", url.toString());
    }
  }, []);

  /* ---------- Phase 3: caller voice input ----------
     Test hooks for headless probing (no mic exists there): the matcher
     and the slot list are exposed on window so QA can verify the
     fuzzy-match rules and the callback slots without a microphone.
     Recognition itself can only be probed by measurement/stub — never
     claimed as heard (see docs/PHASE3.md). */
  useEffect(() => {
    window.__pipCallbackSlots = () => callbackSlots();
  }, []);
  useEffect(() => {
    /* Test hook for headless QA: exposes the pure matcher so the
       fuzzy-match rules can be probed without a microphone (recognition
       itself is never claimed as heard; see docs/PHASE3.md). */
    // eslint-disable-next-line react-hooks/immutability
    window.__pipMatchSpeech = (spoken: string) => {
      const m = matchSpeechToChoice(
        spoken,
        handoff === "offer" ? HANDOFF_CHOICES : scenario.beats[beat].maya(ctx),
      );
      return m ? m.label : null;
    };
  }, [scenario, beat, ctx, handoff]);

  /* ---------- Phase 4: export test hooks ----------
     Read-only views of the ticket list for headless probing: the same
     generators the Download CSV / JSON buttons use, so the export
     content can be verified without driving a browser download. */
  useEffect(() => {
    window.__pipExportCsv = () => ticketsToCsv(tickets);
    window.__pipExportJson = () => ticketsToJson(tickets);
    window.__pipTickets = () => tickets;
  }, [tickets]);



  /* ---------- Phase 3: callback scheduling ----------
     Moves the ticket to Scheduled with the picked callback time, in the
     same localStorage store as the inbox. Works for a resolved call,
     an Open (message-taken) ticket, or any ticket from its inbox detail
     view. Cancelled tickets never offer scheduling (no scheduler is
     rendered for them). */
  const scheduleCallback = (id: string, slot: CallbackSlot, purpose: string) => {
    const list = loadTickets();
    const idx = list.findIndex((t) => t.id === id);
    if (idx < 0) return;
    /* Cancelled is terminal — refuse even if invoked from anywhere. */
    if (ticketBucket(list[idx].status) === "Cancelled") return;
    const updated: SavedTicket = {
      ...list[idx],
      status: "Scheduled",
      callback: `Callback scheduled — ${torontoTime(slot.label)}`,
      callbackAt: slot.label,
      /* Phase 7: the purpose, captured at scheduling (editable,
         per-scenario default), and the timeline event. */
      callbackPurpose: purpose,
      timeline: appendTimeline(list[idx].timeline, [
        {
          type: "callback-scheduled",
          label: "Callback scheduled",
          detail: `${torontoTime(slot.label)} · Purpose: ${purpose}`,
          at: new Date().toISOString(),
        },
      ]),
    };
    list[idx] = updated;
    try {
      localStorage.setItem(TICKET_STORE_KEY, JSON.stringify(list));
    } catch {
      /* Storage unavailable — the live panel still shows the schedule. */
    }
    setTickets(list);
    if (filedIdRef.current === id) setCallbackScheduled(slot.label);
    setInboxScheduled((prev) => ({ ...prev, [id]: slot.label }));
  };

  /* ---------- Phase 6: what a final result means ----------
     Matched -> the same choose() path as a tap, with the raw heard words
     and the talk duration kept on the caller line. Not matched -> the
     heard words are saved as a caller line (marked, never dropped) and
     the beat does not advance. Capped (60 s auto-stop) -> saved as
     not-matched: a long monologue is confirmed, never guessed at. */
  const appendCallerUtterance = (text: string, secs: number, capped: boolean) => {
    const turn: Turn = {
      who: scenario.caller,
      text,
      heard: text,
      talkSecs: secs,
      matched: false,
      ...(capped ? { capped: true } : {}),
    };
    const newTranscript = [...transcript, turn];
    setTranscript(newTranscript);
    /* File it now when this call already has a ticket; before the first
       choice there is no ticket yet, and the live transcript carries it
       until the first choice files. */
    if (filedIdRef.current)
      persistTicket(scenario, beat, slot, action, preferred, newTranscript);
  };

  const handleVoiceFinal = (f: VoiceFinal) => {
    if (f.capped) {
      appendCallerUtterance(f.text, f.talkSecs, true);
      return;
    }
    const choices =
      handoff === "offer" ? HANDOFF_CHOICES : scenario.beats[beat].maya(ctx);
    const match = matchSpeechToChoice(f.text, choices);
    if (match) {
      voice.logDiag("match", `${f.text} -> ${match.label}`);
      voice.clearHeard();
      voice.stopListening("matched");
      choose(match, { heard: f.text, talkSecs: f.talkSecs });
    } else {
      /* Never guess a wrong option: save what was heard and invite a
         retry or a tap. On iOS push-to-talk the session ends here
         anyway; on desktop it keeps listening for the retry. */
      voice.setVoiceError(
        `Heard "${f.text}" — that didn't match any reply. Try again, or tap a reply.`,
      );
      voice.logDiag("no-match", f.text);
      appendCallerUtterance(f.text, f.talkSecs, false);
      if (isIOSDevice()) voice.stopListening("no-match-ios-end");
    }
  };

  /* ---------- Phase 4: ticket actions ----------
     Assign / mark Resolved / add a note, from the inbox detail view.
     Each writes the same localStorage store as the inbox and refreshes
     the list, so the detail view, the dashboard, and the export all
     read the same record. Assigning to "Unassigned" clears the field. */
  const updateTicketFields = (
    id: string,
    patch: Partial<Pick<SavedTicket, "assignee" | "status" | "notes" | "needsHuman">>,
  ) => {
    const list = loadTickets();
    const idx = list.findIndex((t) => t.id === id);
    if (idx < 0) return;
    list[idx] = { ...list[idx], ...patch };
    try {
      localStorage.setItem(TICKET_STORE_KEY, JSON.stringify(list));
    } catch {
      /* Storage unavailable — the in-memory list still updates. */
    }
    setTickets(list);
  };

  const assignTicket = (id: string, assignee: string | null) => {
    /* Cancelled is terminal — refuse the write even if an assign is
       invoked on a cancelled ticket from anywhere (Q4-1). */
    const current = loadTickets().find((t) => t.id === id);
    if (current && ticketBucket(current.status) === "Cancelled") return;
    updateTicketFields(id, { assignee: assignee ?? undefined });
  };

  const resolveTicket = (id: string) => {
    /* Phase 7: resolving clears the needs-human flag — the timeline
       keeps the record that it was flagged. */
    updateTicketFields(id, { status: "Resolved", needsHuman: false });
  };

  const addTicketNote = (id: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const list = loadTickets();
    const idx = list.findIndex((t) => t.id === id);
    if (idx < 0) return;
    /* Cancelled is terminal — refuse the write (Q4-1). */
    if (ticketBucket(list[idx].status) === "Cancelled") return;
    const notes = [
      ...(list[idx].notes ?? []),
      { text: trimmed, at: new Date().toISOString() },
    ];
    updateTicketFields(id, { notes });
  };

  /* Drive the hero mascot pill, the states strip and the flow strip live. */
  useEffect(() => {
    onStateChange(moodIndex);
    onFlowStep(scenario.beats[beat].flow);
  }, [beat, moodIndex, onStateChange, onFlowStep, scenario]);

  /* Browser voices load ASYNCHRONOUSLY in Chrome: getVoices() returns []
     on first call and the list only arrives via the voiceschanged event.
     waitForVoices (below) handles that wait at speak time. */

  /* Wait (bounded) for voices to arrive, for the case where speakLine runs
     before the primed list is ready. Resolves true when voices are present. */
  const waitForVoices = (synth: SpeechSynthesis, ms = 1500): Promise<boolean> => {
    if (synth.getVoices().length > 0) return Promise.resolve(true);
    return new Promise((resolve) => {
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        synth.removeEventListener("voiceschanged", onChange);
        resolve(ok);
      };
      const timer = window.setTimeout(() => finish(synth.getVoices().length > 0), ms);
      const onChange = () => {
        if (synth.getVoices().length > 0) finish(true);
      };
      synth.addEventListener("voiceschanged", onChange);
    });
  };

  /* Stop the pre-recorded line, if one is playing. Detaches handlers
     first so a stopped line can't fire onended/onerror into a later one. */
  const stopAudio = () => {
    /* Invalidate any still-armed load-timeout from the stopped line, so
       it can never fire into a later line (see tryAudioLine). */
    audioGenRef.current += 1;
    const audio = audioRef.current;
    if (!audio) return;
    audio.onended = null;
    audio.onerror = null;
    audio.onplaying = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  };

  /* Play one pre-recorded line. Resolves true once playback has actually
     started; false on any failure (missing file, decode error, play()
     rejected, or nothing playing after 3 s) so the caller can fall back
     to the browser voice. On timeout the element is stopped and unloaded
     first, so a late start can never double up with the fallback voice. */
  const tryAudioLine = (lineId: string, vid: VoiceId): Promise<boolean> => {
    return new Promise((resolve) => {
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      /* This attempt's generation: the 5 s timeout below must be a no-op
         once a newer line has taken over the shared element. */
      const gen = ++audioGenRef.current;
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        console.log(`[PIP demo] audio line ${lineId} (${vid}): ${ok ? "playing" : "failed — falling back"}`);
        resolve(ok);
      };
      /* 5 s to first audio is generous for a ~30 KB file on a real
         network, but a shorter window falsely declares the recording dead
         on a slow/flaky connection (seen live through a proxy: a line
         that simply started late). The waveform animates while waiting,
         and the honest fallback still engages right after. */
      const timer = window.setTimeout(() => {
        /* Stale timeout: a newer line (voice switch, next beat, pause)
           has taken over the shared element since this load started.
           Do nothing — stopping here would pause the new line mid-play
           and resolve false, triggering a TTS re-speak of the old line. */
        if (gen !== audioGenRef.current) return;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        done(false);
      }, 5000);
      audio.onended = () => setSpeaking(false);
      /* Same generation rule as the timeout below: a stale attempt (a
         newer line took over the shared element) must not resolve false
         — that would send the superseded speakLine down the TTS fallback
         and re-speak the old line while the new line plays. */
      audio.onerror = () => {
        if (gen === audioGenRef.current) done(false);
      };
      /* NOTE: 'playing', not 'play'. The 'play' event fires the moment
         play() un-pauses the element — even when the file then fails to
         load and nothing is ever heard. 'playing' fires only once audio
         is actually rendering, so it is the honest signal. (Caught by
         the fallback probe: with 'play', a blocked MP3 reported
         "playing" and the honest fallback never engaged.) */
      audio.onplaying = () => {
        setVoiceUnavailable(false);
        done(true);
      };
      audio.src = `/voices/${vid}/${lineId}.mp3`;
      audio.load();
      const p = audio.play();
      /* Stale rejection: stopAudio() pauses + unloads the element when a
         newer line takes over mid-load, so this attempt's play() rejects
         with AbortError. Resolving false here would send the superseded
         speakLine down the TTS fallback — the old line re-spoken in the
         old voice while the new line plays (heard twice in full on a
         mid-load voice switch). Same rule as the stale 5s timeout: a
         superseded attempt stays silent and never settles. */
      if (p) p.catch(() => {
        if (gen === audioGenRef.current) done(false);
      });
    });
  };

  /* Best browser voice for the chosen accent (fallback path only).
     Prefers the premium / enhanced / natural system voices — on iOS
     Safari these are the "(Enhanced)" / "(Premium)" variants, which
     sound far less robotic than the compact defaults — in the matching
     locale, then any voice in that locale, then any English voice. */
  const pickSynthVoice = (
    voices: SpeechSynthesisVoice[],
    vid: VoiceId,
  ): SpeechSynthesisVoice | undefined => {
    const wantGb = vid === "warm-uk";
    const lang = wantGb ? "en-GB" : "en-US";
    const natural = /premium|enhanced|natural|neural/i;
    const score = (v: SpeechSynthesisVoice) => {
      let s = 0;
      if (v.lang === lang) s += 4;
      else if (v.lang?.startsWith("en")) s += 2;
      if (natural.test(v.name)) s += 3;
      return s;
    };
    return [...voices].sort((a, b) => score(b) - score(a))[0];
  };

  /* Speak PIP's line: pre-recorded neural audio first, browser TTS as the
     fallback. Called from user gestures (Answer, choice taps, Play, voice
     change) so mobile browsers allow playback. Falls back to a timed
     waveform when neither voice works — and says so on screen, so the
     waveform is never silently fake. vid defaults to the current picker
     choice; changeVoice passes the new one explicitly because state
     hasn't re-rendered yet inside its click handler. */
  const speakLine = async (text: string, lineId: string, vid: VoiceId = voiceId) => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    /* stopSpeech, not just stopAudio: a previous line's TTS fallback may
       still be speaking, and the new line must cut it — otherwise the old
       line's voice would overlap the new line's recording. */
    stopSpeech();
    const est = Math.max(1800, text.split(/\s+/).length * 420);
    const timedFallback = () => {
      setSpeaking(true);
      timerRef.current = window.setTimeout(() => setSpeaking(false), est);
    };
    setSpeaking(true);
    /* Primary voice: the pre-recorded line for this voice pack. */
    const audioOk = await tryAudioLine(lineId, vid);
    if (audioOk) {
      // Safety net: if onended never fires, stop the waveform anyway.
      timerRef.current = window.setTimeout(() => setSpeaking(false), est + 8000);
      return;
    }
    /* Generation of this speakLine's attempt: a voice switch / next beat
       during the fallback wait below starts a newer line (and bumps the
       generation). If that happened, this line is superseded and must
       never speak — checked again right before synth.speak. */
    const genAtFallback = audioGenRef.current;
    if (!synth) {
      setVoiceUnavailable(true);
      timedFallback();
      return;
    }
    /* Avoid the Chrome cancel-then-speak race: only cancel when something
       is actually speaking or pending, and yield a tick before speaking so
       the cancel settles instead of swallowing the new utterance. */
    if (synth.speaking || synth.pending) {
      synth.cancel();
      await new Promise((r) => window.setTimeout(r, 50));
    }
    /* Voices may still be loading on first speak — wait for them (bounded)
       instead of deciding "no voices" on an empty first call. */
    const haveVoices = await waitForVoices(synth);
    if (!haveVoices) {
      console.warn("[PIP demo] speechSynthesis: no voices available — text + waveform only");
      setVoiceUnavailable(true);
      timedFallback();
      return;
    }
    const voices = synth.getVoices();
    /* Pick the most natural voice for the chosen accent instead of the
       first en-US voice (which is usually a compact, robotic default). */
    const voice = pickSynthVoice(voices, vid);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = vid === "warm-uk" ? "en-GB" : "en-US";
    /* Per-voice pace for the fallback: Calm is slower and lower, Warm is
       near-natural pace with a slight lift. */
    u.rate = vid === "calm" ? 0.92 : 0.98;
    u.pitch = vid === "calm" ? 0.95 : 1.05;
    /* Setting .voice validates the object in some browsers — never let a
       rejected voice kill the utterance; fall back to the default voice. */
    try {
      if (voice) u.voice = voice;
    } catch (e) {
      console.warn("[PIP demo] could not set voice, using default:", e);
    }
    let started = false;
    let startTimer: number | null = null;
    u.onstart = () => {
      started = true;
      setVoiceUnavailable(false);
      if (startTimer !== null) {
        window.clearTimeout(startTimer);
        startTimer = null;
      }
    };
    u.onend = () => setSpeaking(false);
    u.onerror = (e) => {
      console.error("[PIP demo] speechSynthesis error:", e.error);
      setVoiceUnavailable(true);
      setSpeaking(false);
      timedFallback();
    };
    /* Superseded while waiting for voices (voice switch / next beat
       during the 1.5 s wait): a newer line owns the speech now. Stay
       silent — speaking here would double up with the new line. */
    if (genAtFallback !== audioGenRef.current) return;
    setSpeaking(true);
    synth.speak(u);
    /* If the utterance never starts (Chrome sometimes swallows it), fall
       back to the timed waveform and say so — never a silent waveform. */
    startTimer = window.setTimeout(() => {
      if (!started) {
        console.warn("[PIP demo] speechSynthesis: utterance never started — text + waveform only");
        setVoiceUnavailable(true);
        setSpeaking(false);
        timedFallback();
      }
    }, 2500);
    // Safety net: if onend never fires, stop the waveform anyway.
    timerRef.current = window.setTimeout(() => setSpeaking(false), est + 4000);
  };

  const stopSpeech = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    stopAudio();
    if (typeof window !== "undefined") {
      const synth = window.speechSynthesis;
      if (synth && (synth.speaking || synth.pending)) synth.cancel();
    }
    setSpeaking(false);
  };

  /* Stop any in-flight speech when the demo unmounts. */
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
      audioRef.current?.pause();
      /* Recognition cleanup (abort + timers) lives in useVoiceCapture. */
    };
  }, []);

  /* Call timer — runs while the call is live. */
  useEffect(() => {
    if (!started || beat >= finalBeat || handoff === "done") return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, beat, finalBeat, handoff]);

  /* File (or update) the current call's ticket in the inbox store, then
     refresh the inbox list. Called on every choice and on Decline — never
     on Answer alone, so a call that never gets past the greeting files
     nothing. The number is claimed on first file and then stays fixed
     for the rest of the call. */
  const persistTicket = (
    sc: Scenario,
    b: number,
    s: Slot,
    a: Action,
    pref: string | null,
    turns: Turn[],
    rowsOverride?: TicketRows,
    /* Phase 7: fields only some filings carry — Maya's case reference,
       the needs-human flag, extra timeline events (handoff). */
    extra?: {
      caseReference?: string;
      needsHuman?: boolean;
      events?: TicketEvent[];
    },
  ) => {
    let id = filedIdRef.current ?? `PIP-${allocTicketNumber()}`;
    if (!filedIdRef.current) {
      filedIdRef.current = id;
      setTicketId(id);
    }
    const rows = rowsOverride ?? ticketRowsFor(sc, b, s, a, pref);
    const list = loadTickets();
    let idx = list.findIndex((t) => t.id === id);
    if (idx >= 0) {
      /* Fix round (Defect 1): the write site used to trust filedIdRef
         blindly — if the ref ever still pointed at a finished ticket
         from ANOTHER scenario (stale after leaving a call, a second
         tab, a restored page), the next call overwrote that ticket in
         place: renumbered in effect, reset to the new call's early
         rows, transcript truncated, timestamp bumped. A live call
         always files under its own scenario, so a stored record whose
         scenario differs can never be this call's ticket — claim a
         fresh number for this call and leave the old record alone.
         (A missing scenario on an old record is not a mismatch.) */
      const prev = list[idx];
      if (prev.scenario && prev.scenario !== sc.name) {
        id = `PIP-${allocTicketNumber()}`;
        filedIdRef.current = id;
        setTicketId(id);
        idx = -1;
      }
    }
    /* Phase 7: timeline events for this filing. A new ticket logs the
       inbound call + its creation; a booked slot, a confirmed case
       reference, and a final outcome log as they first appear
       (appendTimeline dedupes the re-files on later beats). */
    const now = new Date().toISOString();
    const events: TicketEvent[] = [...(extra?.events ?? [])];
    if (idx < 0) {
      events.unshift(
        { type: "inbound", label: "Inbound call captured", at: now },
        { type: "ticket-created", label: "Ticket created", at: now },
      );
    }
    if (extra?.caseReference)
      events.push({
        type: "case-reference",
        label: "Case reference confirmed",
        detail: extra.caseReference,
        at: now,
      });
    if (rows.slot !== "—" && !rows.slot.startsWith("Cancelled"))
      events.push({ type: "slot-booked", label: "Slot booked", detail: rows.slot, at: now });
    if (rows.outcome !== "—")
      events.push({
        type: "outcome",
        label: "Outcome logged",
        detail: rows.outcome,
        at: now,
      });
    const record: SavedTicket = {
      ...rows,
      id,
      scenario: sc.name,
      transcript: turns,
      ...(extra?.caseReference ? { caseReference: extra.caseReference } : {}),
      ...(extra?.needsHuman !== undefined ? { needsHuman: extra.needsHuman } : {}),
    };
    if (idx >= 0) {
      /* Update in place, so a ticket keeps its position in the list —
         and keep the fields a later step may have set (assignee, notes,
         filed time, callback time/purpose, case reference, needs-human
         flag, timeline): the live call re-filing must never wipe work
         done on the ticket from the inbox. */
      const prev = list[idx];
      list[idx] = {
        ...record,
        assignee: prev.assignee,
        notes: prev.notes,
        createdAt: prev.createdAt ?? now,
        callbackAt: prev.callbackAt,
        callbackPurpose: prev.callbackPurpose,
        callbackCompletedAt: prev.callbackCompletedAt,
        caseReference: record.caseReference ?? prev.caseReference,
        needsHuman: record.needsHuman ?? prev.needsHuman,
        timeline: appendTimeline(prev.timeline, events),
      };
    } else {
      list.push({
        ...record,
        createdAt: now,
        timeline: appendTimeline(undefined, events),
      });
    }
    try {
      localStorage.setItem(TICKET_STORE_KEY, JSON.stringify(list));
    } catch {
      /* Browser storage full or unavailable — the live ticket still works;
         only the inbox persistence is lost. */
    }
    setTickets(list);
  };

  const start = () => {
    const firstTurn: Turn[] = [{ who: "PIP", text: scenario.beats[0].pip({ slot: SLOTS[0], action: null }) }];
    /* Provisional number: the live panel shows the number this call will
       file under, but nothing is filed (and the counter not advanced)
       until the caller says something or the call is declined. */
    filedIdRef.current = null;
    setTicketId(`PIP-${peekTicketNumber()}`);
    setTranscript(firstTurn);
    setBeat(0);
    /* D-2: setBeat(0) is a no-op when beat is already 0, so the effect
       above would not re-fire and the hero pill / states strip would keep
       a previously clicked mood at call start. Sync them explicitly. */
    onStateChange(0);
    onFlowStep(scenario.beats[0].flow);
    setSlot(SLOTS[0]);
    setAction(null);
    setPreferred(null);
    setCaseReference(null);
    setHandoff(null);
    setPaused(false);
    setDeclined(false);
    setElapsed(0);
    setCallbackScheduled(null);
    voice.resetVoice();
    if (voice.listening) voice.stopListening("call-started");
    setStarted(true);
    if (voiceOn) speakLine(scenario.beats[0].pip({ slot: SLOTS[0], action: null }), "b0");
  };

  const decline = () => {
    if (voice.listening) voice.stopListening("call-declined");
    setDeclined(true);
    /* Fix round: a decline must file its own ticket. filedIdRef still
       holds the previous call's number when Decline is reached from
       the picker after a completed call — reusing it overwrote that
       ticket (a Decline after Sam's cancel re-filed PIP-1003 as an
       Open message-taken ticket, destroying the Cancelled record).
       Claim a fresh number, mirroring start(). */
    filedIdRef.current = null;
    setCaseReference(null);
    setHandoff(null);
    setTicketId(`PIP-${peekTicketNumber()}`);
    persistTicket(scenario, 0, SLOTS[0], null, null, [], declinedRowsFor(scenario));
  };

  /* Phase 7: "Speak to a person" — PIP's Calm line offers the handoff.
     The offer goes in the transcript; the beat does not move. */
  const requestHandoff = () => {
    if (voice.listening) voice.stopListening("handoff-requested");
    setHandoff("offer");
    setTranscript((prev) => [...prev, { who: "PIP", text: HANDOFF_OFFER }]);
    if (voiceOn && !paused) speakLine(HANDOFF_OFFER, "handoff-offer");
  };

  const choose = (c: Choice, voiceInput?: { heard: string; talkSecs: number }) => {
    /* A tap answers the call — stop any live recognition first so PIP's
       next line is never picked up as the caller's reply. */
    if (voice.listening) voice.stopListening("choice-tapped");
    /* Phase 7: the handoff offer's own choices. Declining continues
       intake at the same beat; accepting runs the simulated handoff
       and flags the ticket "Needs human". */
    if (handoff === "offer") {
      const callerTurn: Turn = {
        who: scenario.caller,
        text: c.reply,
        ...(voiceInput
          ? {
              heard: voiceInput.heard,
              talkSecs: voiceInput.talkSecs,
              matched: true,
              matchedLabel: c.label,
            }
          : {}),
      };
      if (c.tag === "handoff-decline") {
        const beatLine = scenario.beats[beat].pip(ctx);
        const newTranscript = [
          ...transcript,
          callerTurn,
          { who: "PIP", text: beatLine },
        ];
        setTranscript(newTranscript);
        setHandoff(null);
        /* File only if this call already has a ticket — declining a
           handoff before the first reply files nothing (the transcript
           carries it until the first choice, as with voice capture). */
        if (filedIdRef.current)
          persistTicket(scenario, beat, slot, action, preferred, newTranscript, undefined, {
            caseReference: caseReference ?? undefined,
          });
        if (voiceOn && !paused)
          speakLine(beatLine, lineIdFor(scenario.id, beat, slot, action));
        return;
      }
      const newTranscript = [
        ...transcript,
        callerTurn,
        { who: "PIP", text: HANDOFF_DONE },
      ];
      setTranscript(newTranscript);
      setHandoff("done");
      const base = ticketRowsFor(scenario, beat, slot, action, preferred);
      persistTicket(
        scenario,
        beat,
        slot,
        action,
        preferred,
        newTranscript,
        {
          ...base,
          status: "Open — needs human",
          caller: scenario.caller,
          need: base.need === "—" ? declinedRowsFor(scenario).need : base.need,
          callback: "Needs human — team to follow up",
          outcome: "Handed off to a person (simulated) — needs human follow-up",
        },
        {
          caseReference: caseReference ?? undefined,
          needsHuman: true,
          events: [
            {
              type: "human-handoff",
              label: "Human handoff (simulated)",
              detail: "Caller asked to speak to a person — ticket flagged Needs human",
              at: new Date().toISOString(),
            },
          ],
        },
      );
      if (voiceOn && !paused) speakLine(HANDOFF_DONE, "handoff-done");
      return;
    }
    const nextSlot = c.slotId ? SLOTS.find((s) => s.id === c.slotId) ?? slot : slot;
    const nextAction: Action = c.action ?? action;
    if (c.slotId) {
      setSlot(nextSlot);
      setPreferred(c.label);
    }
    if (c.action) setAction(nextAction);
    /* Phase 7: Maya confirms her case reference on the Curious beat. */
    if (c.caseRef) setCaseReference(c.caseRef);
    const next = Math.min(beat + 1, scenario.beats.length - 1);
    const nextCtx: Ctx = { slot: nextSlot, action: nextAction };
    const pipTurn: Turn | null =
      next > beat ? { who: "PIP", text: scenario.beats[next].pip(nextCtx) } : null;
    const newTranscript: Turn[] = [
      ...transcript,
      {
        who: scenario.caller,
        text: c.reply,
        /* Phase 6: a voice-matched choice keeps the raw heard words, the
           matched chip label, and the talk duration on the caller line. */
        ...(voiceInput
          ? {
              heard: voiceInput.heard,
              talkSecs: voiceInput.talkSecs,
              matched: true,
              matchedLabel: c.label,
            }
          : {}),
      },
      ...(pipTurn ? [pipTurn] : []),
    ];
    setTranscript(newTranscript);
    setBeat(next);
    persistTicket(
      scenario,
      next,
      nextSlot,
      nextAction,
      c.slotId ? c.label : preferred,
      newTranscript,
      undefined,
      { caseReference: c.caseRef ?? caseReference ?? undefined },
    );
    if (pipTurn && voiceOn && !paused)
      speakLine(pipTurn.text, lineIdFor(scenario.id, next, nextSlot, nextAction));
  };

  const currentLineId =
    handoff === "offer"
      ? "handoff-offer"
      : handoff === "done"
        ? "handoff-done"
        : lineIdFor(scenario.id, beat, slot, action);

  const togglePause = () => {
    if (paused) {
      setPaused(false);
      if (voiceOn) speakLine(pipLine, currentLineId);
    } else {
      setPaused(true);
      stopSpeech();
    }
  };

  const toggleVoice = () => {
    if (voiceOn) {
      setVoiceOn(false);
      stopSpeech();
    } else {
      setVoiceOn(true);
      if (!paused) speakLine(pipLine, currentLineId);
    }
  };

  /* Switching voice re-speaks the current line in the new voice when the
     call is live and voice is on — the picker is a mode control, and the
     new voice should be heard immediately, not on the next beat. The new
     id is passed explicitly: setVoiceId hasn't re-rendered yet inside
     this handler, so speakLine's default would still be the old voice. */
  const changeVoice = (id: VoiceId) => {
    setVoiceId(id);
    if (started && voiceOn && !paused) speakLine(pipLine, currentLineId, id);
  };

  /* Fix round: return to the scenario picker (incoming screen) without
     starting a call. The picker is the hub for trying another scenario,
     and Decline lives on the incoming screen — so after a call ends
     (or the saved tickets are cleared) this is how the next scenario
     is reached, with no storage-clearing by hand. Resetting beat to 0
     re-fires the hero-pill / flow-strip effect for the picked scenario. */
  const backToPicker = () => {
    if (voice.listening) voice.stopListening("back-to-picker");
    stopSpeech();
    setStarted(false);
    setDeclined(false);
    setHandoff(null);
    setCaseReference(null);
    setBeat(0);
    setElapsed(0);
    setCallbackScheduled(null);
    setSelectedTicketId(null);
    /* Fix round (Defect 1): leaving the call screen must release the
       filed id, the same hole the Decline fix closed for Decline —
       backToPicker used not to reset filedIdRef, so the previous
       call's number stayed live after the call was left and any later
       file that skipped a fresh start() would reuse it and overwrite
       that finished ticket. No live call => no filed id; start() (or
       Decline) claims a fresh one. */
    filedIdRef.current = null;
    setTicketId(`PIP-${peekTicketNumber()}`);
  };

  const clearTickets = () => {
    clearTicketStore();
    setTickets([]);
    setSelectedTicketId(null);
    /* Phase 5: clearing also clears the search boxes (inbox + dashboard
       via clearCount) — a stale query must never filter an empty list. */
    setTicketQuery("");
    setClearCount((c) => c + 1);
    /* Clearing also resets the demo / call state, so the scenario
       picker returns immediately — clearing + reload used to leave the
       call view in place with no way back to the picker. */
    backToPicker();
    setTicketId(`PIP-${peekTicketNumber()}`);
  };

  /* ---------- Phase 7: simulated outbound callback ----------
     Launch from the inbox detail, the dashboard row, or the ended-call
     screen after scheduling. The intro line is spoken from the launch
     click (a user gesture). Completing logs the outcome on the SAME
     ticket — exactly one ticket per call, earlier tickets untouched. */
  const launchCallback = (id: string) => {
    const t = loadTickets().find((x) => x.id === id);
    if (!t || !canSimulateCallback(t)) return;
    if (voice.listening) voice.stopListening("callback-launched");
    setCallbackSceneId(id);
    setCallbackSceneKey((k) => k + 1);
    const intro = callbackIntroFor(t);
    if (voiceOn && !paused) speakLine(intro.text, intro.lineId);
    window.setTimeout(() => {
      document
        .getElementById("callback-scene")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const writeCallbackTicket = (fn: (t: SavedTicket) => SavedTicket) => {
    if (!callbackSceneId) return;
    const list = loadTickets();
    const idx = list.findIndex((t) => t.id === callbackSceneId);
    if (idx < 0 || ticketBucket(list[idx].status) === "Cancelled") return;
    list[idx] = fn(list[idx]);
    try {
      localStorage.setItem(TICKET_STORE_KEY, JSON.stringify(list));
    } catch {
      /* Storage unavailable — the in-memory list still updates. */
    }
    setTickets(list);
  };
  const completeCallback = (kind: CallbackResultKind, turns: Turn[]) =>
    writeCallbackTicket((t) => applyCallbackResult(t, kind, turns));
  const abandonCallback = (turns: Turn[]) =>
    writeCallbackTicket((t) => applyCallbackAbandon(t, turns));

  /* Phase 4: the filed record for the current call's ticket — the same
     store the inbox, dashboard, and export read. */
  const liveTicketRecord = tickets.find((t) => t.id === ticketId) ?? null;
  const ticketBase = ticketRowsFor(scenario, beat, slot, action, preferred);
  /* The live panel reads status / callback from the filed record, not
     from the beat-derived rows alone: a change made from the inbox
     (Mark resolved, schedule a callback) must show here too. The
     beat-derived rows went stale — the panel kept "Scheduled" after the
     inbox said Resolved. While the call is still live each choice
     re-files the beat-derived status, so the stored status agrees with
     the live call; only after the call ends can the inbox and the panel
     diverge, and the store is the tie-breaker. The callbackScheduled
     override survives only as a fallback for a filed record storage
     failed to persist. */
  const liveExtras = {
    callbackAt: liveTicketRecord?.callbackAt,
    callbackPurpose: liveTicketRecord?.callbackPurpose,
    caseReference: liveTicketRecord?.caseReference ?? caseReference ?? undefined,
    needsHuman: liveTicketRecord?.needsHuman,
  };
  const ticket = liveTicketRecord
    ? {
        ...ticketBase,
        status: liveTicketRecord.status,
        callback: liveTicketRecord.callback,
        ...liveExtras,
      }
    : callbackScheduled
      ? {
          ...ticketBase,
          status: "Scheduled",
          callback: `Callback scheduled — ${torontoTime(callbackScheduled)}`,
          callbackAt: callbackScheduled,
          caseReference: caseReference ?? undefined,
        }
      : { ...ticketBase, caseReference: caseReference ?? undefined };
  const declinedBase = declinedRowsFor(scenario);
  const declinedTicket = liveTicketRecord
    ? {
        ...declinedBase,
        status: liveTicketRecord.status,
        callback: liveTicketRecord.callback,
        ...liveExtras,
      }
    : callbackScheduled
      ? {
          ...declinedBase,
          status: "Scheduled",
          callback: `Callback scheduled — ${torontoTime(callbackScheduled)}`,
          callbackAt: callbackScheduled,
        }
      : declinedBase;

  /* Phase 5 (O-1, Phase 4 QA): a ticket marked Resolved from the inbox
     while its call is still live is re-filed with the call's status on
     the next reply. The re-file rule is UNCHANGED — this only makes the
     behaviour visible while it can still happen, so staff don't think
     the app lost their work. After the call ends nothing re-files, so
     the hint shows only while the call is live and the filed status
     differs from the beat-derived status. */
  const liveStatusHint =
    started && beat < finalBeat && handoff === null && liveTicketRecord && liveTicketRecord.status !== ticketBase.status
      ? "Changed from the inbox — while this call is still live, the next reply re-files the ticket with the call's status."
      : null;

  /* Phase 6: total caller talk time for this call, from the transcript —
     undefined when nothing was captured, so no "0:00" noise. */
  const liveTalkSecs = hasVoiceTurns(transcript) ? talkTimeSecs(transcript) : undefined;

  /* Outcome panel copy for the finished call. */
  const outcomeHeading =
    scenario.id === "reschedule" && action === "cancel"
      ? "All done — your Friday appointment is cancelled."
      : `You’re all set — see you ${slot.day}!`;
  const outcomeBody =
    scenario.id === "reschedule" && action === "cancel"
      ? `Cancellation confirmed · Confirmation sent · Ticket ${ticketId} cancelled. Every step of this call is filed on the same ticket.`
      : scenario.id === "new-patient"
        ? `Confirmation sent · Reminder scheduled for the day before · New-patient forms ready on arrival · Ticket ${ticketId} resolved. Every step of this call is filed on the same ticket.`
        : `Confirmation sent · Reminder scheduled for the day before · Ticket ${ticketId} resolved. Every step of this call is filed on the same ticket.`;

  /* Phase 4: the status filter and the search query combine — the
     search matches caller, ticket number, need, and keywords. */
  const filteredTickets = tickets
    .filter((t) => filter === "All" || ticketBucket(t.status) === filter)
    .filter((t) => ticketMatches(t, ticketQuery));
  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) ?? null;
  const callbackSceneTicket =
    tickets.find((t) => t.id === callbackSceneId) ?? null;
  /* Phase 7 fold: an open detail closes when filter/search excludes
     its ticket, instead of persisting under a filter that hides it. */
  useEffect(() => {
    if (
      selectedTicketId &&
      !filteredTickets.some((t) => t.id === selectedTicketId)
    )
      queueMicrotask(() => setSelectedTicketId(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, ticketQuery, tickets]);
  const countFor = (f: "All" | "Open" | "Scheduled" | "Resolved" | "Cancelled") =>
    f === "All" ? tickets.length : tickets.filter((t) => ticketBucket(t.status) === f).length;
  /* Phase 7: the outbound-callback action, wherever a Scheduled
     ticket is shown (ended call, declined view, inbox detail). */
  const simulateBtn = (t: SavedTicket | null) =>
    t && canSimulateCallback(t) ? (
      <button
        type="button"
        className="btn btn-primary simulate-callback-btn"
        onClick={() => launchCallback(t.id)}
        aria-label={`Simulate callback call for ticket ${t.id}`}
      >
        Simulate callback call
      </button>
    ) : null;

  return (
    <>
      <div className="demo-frame" aria-label="Interactive demo: simulated incoming call">
        <div className="demo-bar">
          <span className="demo-live">
            <i aria-hidden="true" /> INTERACTIVE DEMO
          </span>
          <ShareDemoButton />
          <span className="demo-note">
            {profile.name} · Simulated — no real calls, synthetic data only
          </span>
        </div>

        {!started ? (
          declined ? (
            <div className="demo-grid">
              <div className="call-panel">
                <div className="outcome">
                  <h3>Message taken — ticket {ticketId} is open</h3>
                  <p>
                    PIP took a message — {scenario.caller} called about{" "}
                    {scenario.id === "new-patient"
                      ? "booking a first visit"
                      : scenario.id === "reschedule"
                        ? "changing an appointment"
                        : "a missed appointment"}{" "}
                    and wants us to call back.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setDeclined(false)}
                  >
                    Back to incoming call
                  </button>
                  {/* Phase 7 fold: the declined view was a dead end. */}
                  <button type="button" className="btn btn-ghost" onClick={backToPicker}>
                    Try another scenario
                  </button>
                </div>
                {/* Phase 3: a declined (message-taken) ticket can be
                    scheduled for callback too. */}
                <CallbackScheduler
                  key={ticketId}
                  ticketId={ticketId}
                  onScheduled={scheduleCallback}
                  scheduledLabel={callbackScheduled}
                  scheduledPurpose={liveTicketRecord?.callbackPurpose ?? null}
                  defaultPurpose={defaultPurposeFor(scenario.name, "Message taken")}
                />
                {simulateBtn(liveTicketRecord)}
                <p className="demo-fineprint">
                  Simulated demo — no real calls, synthetic data only.
                </p>
              </div>
              <TicketPanel
                id={ticketId}
                rows={declinedTicket}
                assignee={liveTicketRecord?.assignee ?? null}
              />
            </div>
          ) : (
            <div className="incoming">
              <div
                className="scenario-picker"
                role="group"
                aria-label="Choose a call scenario"
              >
                <p className="scenario-label">Choose a scenario — simulated</p>
                {SCENARIOS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="scenario-card"
                    aria-pressed={scenarioId === s.id}
                    onClick={() => setScenarioId(s.id)}
                  >
                    <span className="scenario-tag">{s.tag}</span>
                    <b>{s.name}</b>
                    <small>
                      {s.caller} · {s.incomingSub}
                    </small>
                  </button>
                ))}
              </div>
              <div className="incoming-avatar" aria-hidden="true">
                {scenario.initials}
              </div>
              <p className="incoming-label">Incoming call</p>
              <h3>{scenario.caller}</h3>
              <p className="incoming-sub">{scenario.incomingSub}</p>
              <p className="incoming-practice">Answering for {profile.name}</p>
              <VoicePicker voiceId={voiceId} onChange={changeVoice} centered />
              <div className="incoming-actions">
                <button type="button" className="btn btn-primary" onClick={start}>
                  Answer the call
                </button>
                <button type="button" className="btn btn-ghost" onClick={decline}>
                  Decline
                </button>
              </div>
              <p className="demo-fineprint">
                Simulated demo — no real calls, synthetic data only. PIP speaks
                with a natural pre-recorded voice; no microphone is used unless
                you tap the mic on the call screen — then your browser listens
                so you can speak a reply instead of tapping one. If the
                recording can&rsquo;t play, your browser&rsquo;s built-in voice
                reads the line instead.
              </p>
            </div>
          )
        ) : (
          <div className="demo-grid">
            {/* ---------- call panel ---------- */}
            <div className="call-panel">
              <div className="call-head">
                <div className="caller">
                  <span className="caller-avatar" aria-hidden="true">
                    {scenario.initials}
                  </span>
                  <div>
                    <strong>{scenario.caller}</strong>
                    <span>
                      {beat >= finalBeat || handoff === "done" ? "Call ended" : "On the call"} · {fmtElapsed(elapsed)}
                    </span>
                  </div>
                </div>
                <span className="state-pill">{STATE_NAMES[moodIndex]}</span>
              </div>

              <Waveform speaking={speaking} />

              <p className="pip-line" aria-live="polite">
                <span className="pip-who">PIP · {STATE_NAMES[moodIndex]}</span>
                {pipLine}
              </p>

              {voiceUnavailable && (
                <p className="voice-note" role="status">
                  Voice unavailable in this browser — showing text + waveform.
                </p>
              )}

              <VoicePicker voiceId={voiceId} onChange={changeVoice} />

              {handoff === "done" ? (
                <div className="outcome">
                  <h3>Handed off — ticket {ticketId} needs a human</h3>
                  <p>
                    Simulated handoff — no real person was connected. Ticket{" "}
                    {ticketId} is flagged &ldquo;Needs human&rdquo; and is
                    assignable from the inbox below.
                  </p>
                  <button type="button" className="btn btn-primary" onClick={start}>
                    Run it again
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={backToPicker}>
                    Try another scenario
                  </button>
                </div>
              ) : beat < finalBeat ? (
                <>
                  {/* ---------- Phase 3: caller voice input ---------- */}
                  <div className="voice-input" aria-label="Voice input — speak your reply">
                    {voice.voiceSupported === false ? (
                      <p className="voice-note" role="status">
                        Voice input isn&rsquo;t available in this browser — tap a reply instead.
                      </p>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={`mic-btn${voice.listening ? " listening" : ""}`}
                          aria-pressed={voice.listening}
                          onClick={voice.toggleMic}
                        >
                          {voice.listening ? "Listening… tap to stop" : "Tap to speak"}
                        </button>
                        <span className="mic-hint">
                          {voice.listening ? (
                            /* Phase 6: live recording timer — elapsed talk
                               time for this utterance, resetting per
                               utterance (see useVoiceCapture). */
                            <span
                              role="timer"
                              aria-label={`Listening, ${fmtTalkSecs(voice.talkSecs)} elapsed`}
                            >
                              Listening… {fmtTalkSecs(voice.talkSecs)}
                            </span>
                          ) : isIOSDevice() ? (
                            "Push-to-talk: one tap, one reply — say it like you'd tap it."
                          ) : (
                            "Speak a reply — e.g. “Thursday morning” or “Yes, that's perfect.”"
                          )}
                        </span>
                      </>
                    )}
                    {voice.heard && (
                      <p className="heard" aria-live="polite">
                        Heard: &ldquo;{voice.heard}&rdquo;
                      </p>
                    )}
                    {voice.voiceError && (
                      <p className="voice-error" role="status">
                        {voice.voiceError}
                      </p>
                    )}
                    {voice.diag.length > 0 && (
                      <details className="voice-diag">
                        <summary>Voice diagnostics ({voice.diag.length})</summary>
                        <ul>
                          {voice.diag.slice(-8).map((d, i) => (
                            <li key={`${d.t}-${i}`}>
                              {new Date(d.t).toLocaleTimeString()} — {d.event}
                              {d.detail ? `: ${d.detail}` : ""}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>

                  <div className="choices" role="group" aria-label={`Choose ${scenario.caller.split(" ")[0]}'s reply`}>
                    <p className="choices-label">
                      {scenario.caller.split(" ")[0]} replies — tap one to continue the call:
                    </p>
                    {(handoff === "offer"
                      ? HANDOFF_CHOICES
                      : scenario.beats[beat].maya(ctx)
                    ).map((c) => (
                      <button key={c.label} type="button" className="chip" onClick={() => choose(c)}>
                        {c.label}
                      </button>
                    ))}
                  </div>
                  {/* Phase 7: human handoff, available during intake. */}
                  {handoff === null ? (
                    <button type="button" className="ctl handoff-btn" onClick={requestHandoff}>
                      Speak to a person
                    </button>
                  ) : null}
                </>
              ) : (
                <div className="outcome">
                  <h3>{outcomeHeading}</h3>
                  <p>{outcomeBody}</p>
                  {/* Phase 3: schedule a callback for this ticket — never
                      for a cancelled appointment (same rule as the inbox
                      detail view: a cancelled ticket is done). */}
                  {ticket.status !== "Cancelled" && (
                    <CallbackScheduler
                      key={ticketId}
                      ticketId={ticketId}
                      onScheduled={scheduleCallback}
                      scheduledLabel={callbackScheduled}
                      scheduledPurpose={liveTicketRecord?.callbackPurpose ?? null}
                      defaultPurpose={defaultPurposeFor(scenario.name)}
                    />
                  )}
                  {simulateBtn(liveTicketRecord)}
                  <button type="button" className="btn btn-primary" onClick={start}>
                    Run it again
                  </button>
                  {/* Fix round: the picker used to be one-shot — after a
                      call only "Run it again" / "Replay call" existed,
                      both re-answering the same scenario, so a second
                      scenario (or Decline) needed a fresh browser
                      profile. This returns to the scenario picker, where
                      any scenario — and Decline — is reachable again. */}
                  <button type="button" className="btn btn-ghost" onClick={backToPicker}>
                    Try another scenario
                  </button>
                </div>
              )}

              <div className="call-controls">
                <button
                  type="button"
                  className="ctl"
                  onClick={togglePause}
                  aria-pressed={paused}
                >
                  {paused ? "Play voice" : "Pause voice"}
                </button>
                <button
                  type="button"
                  className="ctl"
                  onClick={toggleVoice}
                  aria-pressed={voiceOn}
                >
                  {voiceOn ? "Voice on" : "Voice muted"}
                </button>
                <button type="button" className="ctl" onClick={start}>
                  Replay call
                </button>
                {/* Fix round: picker escape mid-call too — a restart
                    ("Run it again" / "Replay call") must never strand
                    the user in the same scenario with no way out until
                    the call ends. */}
                <button type="button" className="ctl" onClick={backToPicker}>
                  Try another scenario
                </button>
              </div>

              <div className="transcript" role="log" aria-label="Call transcript so far">
                {transcript.map((t, i) => (
                  <TranscriptTurn key={i} turn={t} />
                ))}
              </div>
            </div>

            {/* ---------- live ticket panel ---------- */}
            <TicketPanel
              id={ticketId}
              rows={ticket}
              assignee={liveTicketRecord?.assignee ?? null}
              hint={liveStatusHint}
              talkSecs={liveTalkSecs}
            />
          </div>
        )}
      </div>

      {/* Phase 7: the simulated outbound callback scene. */}
      {callbackSceneTicket && (
        <CallbackScene
          key={callbackSceneKey}
          ticket={callbackSceneTicket}
          speaking={speaking}
          voiceId={voiceId}
          onSpeak={(text, lineId) => {
            if (voiceOn && !paused) speakLine(text, lineId);
          }}
          onComplete={completeCallback}
          onAbandon={abandonCallback}
          onClose={() => {
            stopSpeech();
            setCallbackSceneId(null);
          }}
        />
      )}

      {/* ---------- Tickets inbox ---------- */}
      <section
        className="tickets"
        id="tickets"
        aria-label="Tickets inbox — every ticket filed in this browser"
      >
        <div className="tickets-head">
          <div>
            <p className="eyebrow">Tickets inbox</p>
            <h3>Every call, filed on a ticket.</h3>
            <p className="tickets-sub">
              Tickets from this browser&rsquo;s demo calls — Maya Patel, Jordan Lee
              and Sam Rivera — in the order they were filed. Saved in this browser
              only; simulated demo data, no real calls.
            </p>
          </div>
          {tickets.length > 0 && (
            <button type="button" className="ctl" onClick={clearTickets}>
              Clear saved tickets
            </button>
          )}
        </div>

        {/* Phase 4: search across tickets — caller, ticket number,
            need, keyword. Combines with the status filter above. */}
        <div className="ticket-search">
          <input
            className="search-input"
            type="search"
            value={ticketQuery}
            onChange={(e) => setTicketQuery(e.target.value)}
            placeholder="Search tickets — caller, ticket number, or keyword"
            aria-label="Search tickets by caller, ticket number, or keyword"
          />
          {ticketQuery ? (
            <button type="button" className="ctl" onClick={() => setTicketQuery("")}>
              Clear
            </button>
          ) : null}
        </div>

        <div className="ticket-filters" role="group" aria-label="Filter tickets by status">
          {(["All", "Open", "Scheduled", "Resolved", "Cancelled"] as const).map((f) => (
            <button
              key={f}
              type="button"
              className="filter-chip"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f} ({countFor(f)})
            </button>
          ))}
        </div>

        {filteredTickets.length === 0 ? (
          <p className="ticket-empty">
            {tickets.length === 0
              ? "No tickets yet — answer a call above and PIP will file the ticket here."
              : ticketQuery.trim()
                ? `No tickets match “${ticketQuery.trim()}” — try another search, or clear the search.`
                : `No ${filter.toLowerCase()} tickets — try another filter.`}
          </p>
        ) : (
          <ul className="ticket-list">
            {filteredTickets.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className="ticket-item"
                  aria-pressed={selectedTicketId === t.id}
                  onClick={() => setSelectedTicketId(selectedTicketId === t.id ? null : t.id)}
                >
                  <span className="ticket-item-id">{t.id}</span>
                  <span className="ticket-item-caller">
                    {t.caller}
                    {/* Phase 7: callback time/purpose on the row. */}
                    {t.callbackAt ? (
                      <small className="row-callback">
                        Callback: {torontoTime(t.callbackAt)}
                        {t.callbackPurpose ? ` · ${t.callbackPurpose}` : ""}
                      </small>
                    ) : null}
                    {t.needsHuman ? (
                      <small className="row-callback">Needs human</small>
                    ) : null}
                  </span>
                  <span className="ticket-item-need">{t.need}</span>
                  <span className="ticket-status">{t.status}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {selectedTicket && (
          <div className="ticket-detail">
            <div className="ticket-detail-head">
              <h4>
                Ticket {selectedTicket.id} — {selectedTicket.caller}
              </h4>
              <button
                type="button"
                className="ctl"
                onClick={() => setSelectedTicketId(null)}
              >
                Close detail
              </button>
            </div>
            <TicketPanel
              id={selectedTicket.id}
              rows={selectedTicket}
              assignee={selectedTicket.assignee ?? null}
              talkSecs={
                hasVoiceTurns(selectedTicket.transcript)
                  ? talkTimeSecs(selectedTicket.transcript)
                  : undefined
              }
            />
            {/* Phase 4: assign, mark resolved, add a note. Cancelled
                tickets get no actions (see TicketActions). */}
            <TicketActions
              ticket={selectedTicket}
              onAssign={assignTicket}
              onResolve={resolveTicket}
              onAddNote={addTicketNote}
            />
            {/* Phase 3: schedule a callback for this ticket from the inbox.
                Cancelled tickets are never scheduled. */}
            {selectedTicket.status !== "Cancelled" && (
              <CallbackScheduler
                key={selectedTicket.id}
                ticketId={selectedTicket.id}
                onScheduled={scheduleCallback}
                scheduledLabel={
                  inboxScheduled[selectedTicket.id] ?? selectedTicket.callbackAt ?? null
                }
                scheduledPurpose={selectedTicket.callbackPurpose ?? null}
                defaultPurpose={defaultPurposeFor(
                  selectedTicket.scenario,
                  selectedTicket.outcome,
                )}
              />
            )}
            {simulateBtn(selectedTicket)}
            <TicketTimeline ticket={selectedTicket} />
            <h5>Call transcript</h5>
            {selectedTicket.transcript.length === 0 ? (
              <p className="ticket-empty">No transcript — the call was declined, so PIP took a message instead.</p>
            ) : (
              <div className="transcript" role="log" aria-label={`Transcript for ticket ${selectedTicket.id}`}>
                {selectedTicket.transcript.map((turn, i) => (
                  <TranscriptTurn key={i} turn={turn} />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ---------- Phase 4: business dashboard ----------
          Call history, ticket counts, export, and the business profile —
          all from the same ticket list as the inbox above. */}
      <Dashboard
        tickets={tickets}
        profile={profile}
        onProfileSave={handleProfileSave}
        searchResetKey={clearCount}
        onSimulateCallback={launchCallback}
        onSelectTicket={(id) => {
          /* Opening from the dashboard clears any excluding filter /
             search first (Phase 7 detail-close fold). */
          setFilter("All");
          setTicketQuery("");
          setSelectedTicketId(id);
          document
            .getElementById("tickets")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />
    </>
  );
}
