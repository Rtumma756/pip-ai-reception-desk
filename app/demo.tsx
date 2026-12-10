"use client";

import { useEffect, useRef, useState } from "react";

import {
  Dashboard,
  DEFAULT_PROFILE,
  TicketActions,
  loadProfile,
  saveProfile,
  ticketBucket,
  ticketMatches,
  ticketsToCsv,
  ticketsToJson,
  type BusinessProfile,
  type SavedTicket,
} from "./business";
import { ShareDemoButton } from "./share";

/* Interactive demo — SIMULATED incoming calls. No real calls, no mic
   unless the caller taps it: PIP's lines are spoken from pre-recorded
   neural-voice audio files (Kokoro-82M, generated offline — free,
   Apache-2.0, no keys, no runtime model download; each line is a small
   MP3 fetched on demand). If a recording can't play, the browser's
   built-in text-to-speech (window.speechSynthesis — free, no keys) reads
   the line instead, and if that fails too the demo still works with text
   + waveform only. The waveform is a visual of the spoken reply, never
   microphone input. Phase 3 adds OPTIONAL caller voice input: the mic
   button (tap-to-speak) uses the browser's built-in SpeechRecognition
   (free, on-device where the browser provides it, no keys, no audio
   leaves the demo except to the browser's own recogniser) to map what
   the caller says onto the reply chips — it never sends audio anywhere
   else, and tapping a reply always works instead. Maya Patel, Jordan Lee
   and Sam Rivera are synthetic demo data.
   See docs/VOICE-SMOOTHING.md for the voice comparison that picked this
   design, docs/PHASE2.md for the Phase 2 scenarios + Tickets inbox, and
   docs/PHASE3.md for voice input + callback scheduling. */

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

type Choice = { label: string; reply: string; slotId?: Slot["id"]; action?: Exclude<Action, null> };

type Beat = {
  flow: number; // index into the six-step flow strip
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
    flow: 2,
    pip: () => "Thanks, Maya. What time works best for you this week — morning or afternoon?",
    maya: () => [
      { label: "Thursday morning works", reply: "Thursday morning works for me.", slotId: "thu-am" },
      { label: "Thursday afternoon", reply: "Thursday afternoon would be good.", slotId: "thu-pm" },
      { label: "I need something sooner", reply: "I need something sooner, if you have it.", slotId: "wed-am" },
    ],
  },
  {
    flow: 3,
    pip: (ctx) => `Let me confirm that for you — ${ctx.slot.label} — does that work?`,
    maya: () => [
      { label: "Yes, that's perfect", reply: "Yes, that's perfect." },
      { label: "Yes — please book it", reply: "Yes — please book it." },
    ],
  },
  {
    flow: 4,
    pip: (ctx) =>
      `You're all set. I'll send a confirmation and a reminder the day before your ${ctx.slot.day} appointment.`,
    maya: () => [
      { label: "Thank you!", reply: "Thank you!" },
      { label: "Great, thanks so much", reply: "Great, thanks so much." },
    ],
  },
  {
    flow: 5,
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

/* PIP's voice — three pre-recorded Kokoro-82M voice packs (see
   docs/VOICE-SMOOTHING.md for the comparison that picked them). The picker
   switches packs; the browser-voice fallback below matches the same
   accent (en-US / en-GB) and pace. */
type VoiceId = "warm-us" | "warm-uk" | "calm";

const VOICE_CHOICES: { id: VoiceId; label: string; hint: string }[] = [
  { id: "warm-us", label: "Warm US", hint: "Warm American voice" },
  { id: "warm-uk", label: "Warm UK", hint: "Warm British voice" },
  { id: "calm", label: "Calm", hint: "Soft, unhurried voice" },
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
  if (beat === 0) return "b0";
  if (beat === 1) return "b1";
  if (beat === 2) return "b2";
  if (beat === 3) return `b3-${slot.id}`;
  return beat === 4 ? `b4-${day}` : `b5-${day}`;
};

/* ---------- Phase 3: caller voice input ----------
   Speech recognition maps the caller's spoken words onto the reply-chip
   options — it never invents an answer. If nothing matches, the heard
   text is shown and the caller retries or taps a chip; a wrong guess
   would book the wrong slot, so no-match is always safer than a guess.

   iOS Safari rules (see ~/AGENTS.md, Dec 1 voice findings — they govern
   every voice build): iOS ignores `continuous` and only allows
   recognition.start() from a user gesture, so iOS is push-to-talk (one
   tap = one utterance, results accumulate); a timer auto-restart is
   refused with `not-allowed` and must NEVER be reported as a blocked
   mic. Desktop keeps continuous + auto-restart. The mic is primed with
   getUserMedia before start() (iOS 18 grant-abort), and a 15 s watchdog
   covers the silent hang after audio playback (WebKit bug 321436):
   recognition that hears nothing for 15 s is aborted with a plain
   timeout message, never a silent stuck button. The button is never
   silently reset — its label always says what it will do next. */

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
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

const isIOSDevice = (): boolean => {
  if (typeof navigator === "undefined") return false;
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
};

const STOPWORDS = new Set(
  "a an the i id i'd i'll i'm ive it its it's this that please hi hello hey thanks thank you so much really very just can could would will want need like get me my for to of in on at and or but if then now".split(" "),
);

const normSpeech = (s: string): string =>
  s
    .toLowerCase()
    // Strip apostrophes first ("it's" -> "its"): replacing them with a
    // space would turn "it's maya" into "it s maya", which no `it'?s`
    // pattern matches. "that's perfect" still matches /that'?s perfect/.
    .replace(/'/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const contentTokens = (s: string): string[] =>
  normSpeech(s)
    .split(" ")
    .filter((t) => t && !STOPWORDS.has(t));

/* Fuzzy-match spoken words to one of the current reply chips. Returns
   the matched Choice, or null when nothing matches well enough.
   Explicit keyword rules run first (slot / yes / cancel / name /
   intent), then a token-overlap score — a choice needs at least two
   shared content words and a score of 0.4, so "Thursday" alone (one
   word, ambiguous between morning and afternoon) never picks a slot. */
function matchSpeechToChoice(spoken: string, choices: Choice[]): Choice | null {
  const n = ` ${normSpeech(spoken)} `;
  if (!n.trim()) return null;
  const bySlot = (id: Slot["id"]) => choices.find((c) => c.slotId === id) ?? null;
  const byAction = (a: Exclude<Action, null>) => choices.find((c) => c.action === a) ?? null;
  const byLabel = (re: RegExp) => choices.find((c) => re.test(c.label.toLowerCase())) ?? null;

  // Cancel is a destructive branch — only ever match it to the cancel chip.
  if (/\bcancel\b/.test(n)) return byAction("cancel");
  // Slot picks: "Thursday morning" / "Thursday afternoon" / "Wednesday"
  // / "sooner". "Sooner" is the Wednesday slot in every scenario.
  if (/\bwednesday\b/.test(n) || /\bsooner\b/.test(n) || /\bearlier\b/.test(n) || /as soon as possible/.test(n) || /\b9:?\s*15\b/.test(n) || /\bnine fifteen\b/.test(n))
    return bySlot("wed-am");
  if (/\bthursday\b/.test(n) && /\bmorning\b/.test(n)) return bySlot("thu-am");
  if (/\bthursday\b/.test(n) && /\bafternoon\b/.test(n)) return bySlot("thu-pm");
  if (/\b10:?\s*30\b/.test(n) || /\bten thirty\b/.test(n)) return bySlot("thu-am");
  if (/\b2:?\s*00\b/.test(n) || /\btwo (o'clock|pm)\b/.test(n) || /\btwo\b/.test(n)) return bySlot("thu-pm");
  // Confirmation: "yes" / "that's perfect" / "please book it" / "move it".
  // The specific phrasing picks its own chip first ("please book it" is
  // the book-it chip, not the first yes chip) — the chips are near
  // synonyms, but the caller's words should land on the chip that says
  // them.
  if (/please book/.test(n) || /book it/.test(n))
    return byLabel(/book it/) ?? byLabel(/^yes/);
  if (/please move/.test(n) || /move it/.test(n))
    return byLabel(/move it/) ?? byLabel(/^yes/);
  if (
    /^(yes|yeah|yep|yup|sure|correct|absolutely)\b/.test(n.trim()) ||
    /that'?s perfect/.test(n) ||
    /that'?s right/.test(n)
  )
    return byLabel(/^yes/);
  // Names. "It's Maya" picks the "It's Maya Patel" chip; a bare name
  // picks the bare-name chip.
  if (/\bit'?s maya\b/.test(n)) return byLabel(/^it'?s maya/) ?? byLabel(/maya patel/);
  if (/\bmaya patel\b/.test(n)) return byLabel(/maya patel/);
  if (/\bit'?s jordan\b/.test(n)) return byLabel(/^it'?s jordan/) ?? byLabel(/jordan lee/);
  if (/\bjordan lee\b/.test(n)) return byLabel(/jordan lee/);
  if (/\bit'?s sam\b/.test(n)) return byLabel(/^it'?s sam/) ?? byLabel(/sam rivera/);
  if (/\bsam rivera\b/.test(n)) return byLabel(/sam rivera/);
  // Intents at beat 0 / beat 2. Rebook is checked before "missed":
  // "I need to rebook" contains neither "missed" nor "rebook" in the
  // other chip, but the shared /missed|rebook/ pattern used to return
  // the missed chip first for a rebook utterance (wrong chip).
  if (/\brebook\b/.test(n)) return byLabel(/rebook/);
  if (/\bmissed\b/.test(n)) return byLabel(/missed/);
  if (/\bnew patient\b/.test(n) || /\bfirst visit\b/.test(n)) return byLabel(/first visit|new patient/);
  if (/\bcheck-?up\b/.test(n) && /\bthursday\b/.test(n)) return byLabel(/check-up/);
  if (/\bchange\b/.test(n) || /\breschedule\b/.test(n)) return byLabel(/change|reschedule/);
  if (/\bthank/.test(n)) {
    // "Great, thanks so much" is its own chip, not the "Thank you!" chip.
    if (/\bgreat\b/.test(n)) return byLabel(/great/) ?? byLabel(/^thank/);
    return byLabel(/^thank/);
  }
  // Token-overlap fallback: at least 2 shared content words, score ≥ 0.4.
  const spokenTokens = contentTokens(spoken);
  let best: Choice | null = null;
  let bestScore = 0;
  for (const c of choices) {
    const choiceTokens = new Set(contentTokens(`${c.label} ${c.reply}`));
    const shared = spokenTokens.filter((t) => choiceTokens.has(t)).length;
    const score = choiceTokens.size ? shared / Math.min(choiceTokens.size, 6) : 0;
    if (shared >= 2 && score > bestScore) {
      best = c;
      bestScore = score;
    }
  }
  return bestScore >= 0.4 ? best : null;
}

/* ---------- Phase 3: on-device voice diagnostics ----------
   Every recognition event is appended to localStorage
   (`pip-voice-diag-v1`, last 100 events) so a failure on a real phone
   leaves evidence even though nothing is sent anywhere. Shown in the
   call panel under "Voice diagnostics". */
const DIAG_KEY = "pip-voice-diag-v1";
type DiagEvent = { t: string; event: string; detail: string };

function loadDiag(): DiagEvent[] {
  try {
    const raw = localStorage.getItem(DIAG_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DiagEvent[]) : [];
  } catch {
    return [];
  }
}

function logVoiceDiag(event: string, detail = ""): DiagEvent[] {
  try {
    const list = loadDiag();
    list.push({ t: new Date().toISOString(), event, detail: detail.slice(0, 200) });
    while (list.length > 100) list.shift();
    localStorage.setItem(DIAG_KEY, JSON.stringify(list));
    return list;
  } catch {
    return [];
  }
}

/* ---------- Phase 3: callback scheduling ----------
   Today / tomorrow slots, generated from the real clock so the labels
   are always true dates (never a hard-coded weekday). Past slots for
   today are dropped; tomorrow's three always remain, so there is always
   something to pick. A scheduled ticket keeps its booked slot and moves
   to the Scheduled bucket. */
type CallbackSlot = { id: string; label: string };

function callbackSlots(now = new Date()): CallbackSlot[] {
  const dayFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
  const timeFmt = (h: number) =>
    new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(
      new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, 0),
    );
  const hours: { h: number; part: string }[] = [
    { h: 10, part: "morning" },
    { h: 14, part: "afternoon" },
    { h: 16, part: "afternoon" },
  ];
  const out: CallbackSlot[] = [];
  for (const offset of [0, 1]) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 0, 0, 0);
    const dayLabel = offset === 0 ? "Today" : "Tomorrow";
    for (const { h, part } of hours) {
      const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, 0, 0);
      if (at.getTime() <= now.getTime() + 30 * 60 * 1000) continue; // past / too soon
      out.push({
        id: `${offset === 0 ? "today" : "tomorrow"}-${h}`,
        label: `${dayLabel} · ${dayFmt.format(at)} · ${timeFmt(h)} (${part})`,
      });
    }
  }
  return out;
}

/* Voice picker — P8 mode control: names the selected voice, thumb-reach
   chips, same navy/teal treatment as the states strip. */
function VoicePicker({
  voiceId,
  onChange,
  centered,
}: {
  voiceId: VoiceId;
  onChange: (id: VoiceId) => void;
  centered?: boolean;
}) {
  return (
    <div
      className={`voice-picker${centered ? " center" : ""}`}
      role="group"
      aria-label="Choose PIP's voice"
    >
      <span className="voice-picker-label">PIP&rsquo;s voice</span>
      {VOICE_CHOICES.map((v) => (
        <button
          key={v.id}
          type="button"
          className="voice-chip"
          aria-pressed={voiceId === v.id}
          title={v.hint}
          onClick={() => onChange(v.id)}
        >
          {v.label}
        </button>
      ))}
    </div>
  );
}

/* Fixed bar heights for the waveform — a visual of PIP's spoken reply. */
const BARS = [
  0.5, 0.9, 0.35, 1, 0.6, 0.8, 0.4, 0.95, 0.55, 0.75, 0.3, 1, 0.65, 0.85, 0.45, 0.7, 0.95,
  0.5, 0.8, 0.35, 0.9, 0.6, 1, 0.4,
];

export type Turn = { who: string; text: string };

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
  const status =
    beat === 0
      ? "Call in progress"
      : beat === 1
        ? "Call in progress — intake"
        : beat === 2
          ? "Open — ticket created"
          : beat === 3
            ? isCancel
              ? "Open — cancel requested"
              : "Scheduled"
            : beat === 4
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
    beat < 3
      ? "—"
      : isCancel
        ? `Cancelled (was ${EXISTING_APPT})`
        : slot.label;
  const callback =
    beat < 4
      ? "—"
      : isCancel
        ? "Cancellation confirmation sent"
        : sc.id === "new-patient"
          ? "Confirmation sent · Reminder day before · New-patient forms ready on arrival"
          : "Confirmation sent · Reminder day before";
  const outcome =
    beat < 5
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

/* Live ticket panel — shows the current call's ticket. Shared by the live
   call view and the declined-call (message taken) view. */
function TicketPanel({
  id,
  rows,
  assignee,
  hint,
}: {
  id: string;
  rows: TicketRows;
  /* Phase 4: who owns this ticket, when the filed record has one. */
  assignee?: string | null;
  /* Phase 5: a visible note when the filed record was changed from the
     inbox while this call is still live (see liveStatusHint below). */
  hint?: string | null;
}) {
  return (
    <aside className="ticket-panel" aria-label={`Ticket ${id}`}>
      <div className="ticket-head">
        <strong>Ticket {id}</strong>
        <span className="ticket-status">{rows.status}</span>
      </div>
      <dl>
        <div className="ticket-row">
          <dt>Caller</dt>
          <dd>{rows.caller}</dd>
        </div>
        <div className="ticket-row">
          <dt>Need</dt>
          <dd>{rows.need}</dd>
        </div>
        <div className="ticket-row">
          <dt>Preferred time</dt>
          <dd>{rows.preferred}</dd>
        </div>
        <div className="ticket-row">
          <dt>Slot booked</dt>
          <dd>{rows.slot}</dd>
        </div>
        <div className="ticket-row">
          <dt>Callback</dt>
          <dd>{rows.callback}</dd>
        </div>
        {"callbackAt" in rows && (rows as SavedTicket).callbackAt ? (
          <div className="ticket-row">
            <dt>Callback at</dt>
            <dd>{(rows as SavedTicket).callbackAt}</dd>
          </div>
        ) : null}
        <div className="ticket-row">
          <dt>Outcome</dt>
          <dd>{rows.outcome}</dd>
        </div>
        {assignee ? (
          <div className="ticket-row">
            <dt>Assigned to</dt>
            <dd>{assignee}</dd>
          </div>
        ) : null}
      </dl>
      <p className="ticket-note">
        Intake, schedule, callback and outcome — all filed on the same ticket. Nothing
        falls through the cracks.
      </p>
      {hint ? (
        <p className="ticket-hint" role="status">
          {hint}
        </p>
      ) : null}
    </aside>
  );
}

/* Phase 3: callback scheduler — pick a today/tomorrow slot for a
   ticket (after a call ends, or from the inbox detail view). The ticket
   moves to Scheduled with the callback time shown on it and in the
   inbox; the Scheduled filter lists it. Persisted in the same
   localStorage store as the inbox. */
function CallbackScheduler({
  ticketId,
  onScheduled,
  scheduledLabel,
}: {
  ticketId: string;
  onScheduled: (ticketId: string, slot: CallbackSlot) => void;
  scheduledLabel?: string | null;
}) {
  const slots = callbackSlots();
  return (
    <div className="callback-scheduler" aria-label={`Schedule a callback for ticket ${ticketId}`}>
      <p className="callback-label">Schedule a callback</p>
      {scheduledLabel ? (
        <p className="callback-done" role="status">
          Callback scheduled — {scheduledLabel}
        </p>
      ) : null}
      <div className="callback-slots" role="group" aria-label="Choose a callback time">
        {slots.map((s) => (
          <button
            key={s.id}
            type="button"
            className="chip callback-chip"
            aria-pressed={scheduledLabel === s.label}
            onClick={() => onScheduled(ticketId, s)}
          >
            {s.label}
          </button>
        ))}
      </div>
      <p className="callback-note">
        The ticket moves to Scheduled and shows the callback time in the inbox.
      </p>
    </div>
  );
}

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
  /* ---------- Phase 3: caller voice input state ----------
     voiceSupported / diag are initialised lazily (not set in an effect):
     the support check reads window only, and loadDiag() is guarded by
     its own try/catch, so server prerender safely yields null / []. */
  const [voiceSupported] = useState<boolean | null>(() =>
    typeof window !== "undefined" &&
    !!(window.SpeechRecognition || window.webkitSpeechRecognition),
  );
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [diag, setDiag] = useState<DiagEvent[]>(() => loadDiag());
  const recogRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  /* wantListening = the desktop auto-restart intent. iOS never sets it:
     push-to-talk ends on result/end and only a fresh user tap restarts. */
  const wantListeningRef = useRef(false);
  const heardAnyRef = useRef(false);
  const watchdogRef = useRef<number | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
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
  const pipLine = started ? scenario.beats[beat].pip(ctx) : "";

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
      const m = matchSpeechToChoice(spoken, scenario.beats[beat].maya(ctx));
      return m ? m.label : null;
    };
  }, [scenario, beat, ctx]);

  /* ---------- Phase 4: export test hooks ----------
     Read-only views of the ticket list for headless probing: the same
     generators the Download CSV / JSON buttons use, so the export
     content can be verified without driving a browser download. */
  useEffect(() => {
    window.__pipExportCsv = () => ticketsToCsv(tickets);
    window.__pipExportJson = () => ticketsToJson(tickets);
    window.__pipTickets = () => tickets;
  }, [tickets]);

  const clearWatchdog = () => {
    if (watchdogRef.current !== null) {
      window.clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
  };

  const stopMicStream = () => {
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
  };

  /* Stop recognition and leave the button in an explicit, honest state:
     the label returns to "Tap to speak" and any error message stays
     visible until the next attempt — never a silent reset. */
  const stopListening = (reason: string) => {
    wantListeningRef.current = false;
    clearWatchdog();
    const recog = recogRef.current;
    recogRef.current = null;
    if (recog) {
      try {
        recog.onresult = null;
        recog.onend = null;
        recog.onerror = null;
        recog.abort();
      } catch {
        /* Already ended — nothing to stop. */
      }
    }
    stopMicStream();
    setListening(false);
    setDiag(logVoiceDiag("stop", reason));
  };

  const mapVoiceError = (code: string): string => {
    switch (code) {
      case "not-allowed":
      case "service-not-allowed":
        return "Microphone is blocked — allow microphone access in your browser's site settings, then tap the mic again.";
      case "network":
        return "No connection — check Wi-Fi or mobile data, then try again.";
      case "no-speech":
        return "Didn't catch that — try again, or tap a reply.";
      case "audio-capture":
        return "No microphone found on this device — tap a reply instead.";
      case "aborted":
        return "";
      default:
        return "Voice input didn't work — tap a reply instead, or tap the mic to try again.";
    }
  };

  /* One recognition session. Runs only from the mic button's user
     gesture (toggleMic) or from the DESKTOP auto-restart in onend —
     never from a timer on iOS, where a timer-started recognition is
     refused with not-allowed. Split from the toggle so the restart
     can't trip over the toggle's "already listening → stop" check
     (that bug used to stop desktop listening after the first
     utterance instead of restarting it). */
  const startSession = async () => {
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceError("Voice input isn't available in this browser — tap a reply instead.");
      setDiag(logVoiceDiag("unsupported", navigator.userAgent));
      return;
    }
    if (recogRef.current) return; // a session is already live
    setVoiceError(null);
    setHeard("");
    setDiag(logVoiceDiag("start-attempt", isIOSDevice() ? "ios-push-to-talk" : "desktop-continuous"));
    /* Prime the mic with getUserMedia before start() (iOS 18
       grant-abort): the permission grant must exist before
       recognition starts. The stream itself is stopped right away —
       recognition opens the mic itself; the prime is only the grant. */
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch (e) {
      const name = e instanceof Error ? e.name : "NotAllowedError";
      const msg =
        name === "NotAllowedError" || name === "SecurityError"
          ? "Microphone is blocked — allow microphone access in your browser's site settings, then tap the mic again."
          : name === "NotFoundError"
            ? "No microphone found on this device — tap a reply instead."
            : "Couldn't open the microphone — tap a reply instead, or tap the mic to try again.";
      setVoiceError(msg);
      setDiag(logVoiceDiag("mic-prime-failed", name));
      return;
    }
    const recog = new Ctor();
    recogRef.current = recog;
    recog.lang = voiceId === "warm-uk" ? "en-GB" : "en-US";
    recog.interimResults = true;
    recog.continuous = !isIOSDevice(); // iOS ignores continuous anyway
    recog.maxAlternatives = 1;
    heardAnyRef.current = false;
    wantListeningRef.current = !isIOSDevice();
    setListening(true);
    /* 15 s watchdog (WebKit bug 321436 silent hang after audio
       playback): recognition that hears nothing for 15 s is aborted
       with a plain timeout message — never a stuck Listening button. */
    clearWatchdog();
    watchdogRef.current = window.setTimeout(() => {
      if (!heardAnyRef.current && recogRef.current === recog) {
        stopListening("watchdog-15s");
        setVoiceError("Voice input timed out — no speech heard. Tap the mic to try again, or tap a reply.");
        setDiag(logVoiceDiag("watchdog-15s", "no result in 15s"));
      }
    }, 15000);
    recog.onresult = (e) => {
      heardAnyRef.current = true;
      clearWatchdog();
      let interim = "";
      let finalText = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      const text = (finalText || interim).trim();
      if (text) setHeard(text);
      if (!finalText.trim()) return; // interim only — keep listening
      setDiag(logVoiceDiag("result-final", finalText.trim()));
      const choices = scenario.beats[beat].maya(ctx);
      const match = matchSpeechToChoice(finalText, choices);
      if (match) {
        setDiag(logVoiceDiag("match", `${finalText.trim()} -> ${match.label}`));
        setHeard("");
        stopListening("matched");
        choose(match);
      } else {
        /* Never guess a wrong option: show what was heard and invite a
           retry or a tap. On iOS push-to-talk the session ends here
           anyway; on desktop it keeps listening for the retry. */
        setVoiceError(
          `Heard "${finalText.trim()}" — that didn't match any reply. Try again, or tap a reply.`,
        );
        setDiag(logVoiceDiag("no-match", finalText.trim()));
        if (isIOSDevice()) stopListening("no-match-ios-end");
      }
    };
    recog.onerror = (e) => {
      /* A timer auto-restart refusal surfaces as not-allowed too — but
         this path only ever starts from a user tap, so a not-allowed
         here genuinely means the mic is blocked. */
      const msg = mapVoiceError(e.error);
      setDiag(logVoiceDiag("error", e.error));
      if (e.error === "aborted") return;
      wantListeningRef.current = false;
      setListening(false);
      /* Q4-2: clear the stale recognition ref (and disarm the watchdog)
         so the next mic tap starts a fresh session instead of hitting
         startSession's "a session is already live" early-return — and
         so the watchdog can't later swap this error for a misleading
         timeout message (O-2). The plain-language error stays visible
         until the next attempt. */
      clearWatchdog();
      recogRef.current = null;
      if (msg) setVoiceError(msg);
    };
    recog.onend = () => {
      setDiag(logVoiceDiag("end", wantListeningRef.current ? "auto-restart-desktop" : "ended"));
      if (wantListeningRef.current && !isIOSDevice() && started && beat < 5) {
        /* Desktop continuous + auto-restart: a fresh session from the
           end event (not a timer) keeps listening across the pauses
           iOS-style browsers insert. Guarded by wantListening, so a
           user stop or an error never restarts. Calls startSession
           directly — the toggle would see listening===true and stop. */
        window.setTimeout(() => {
          if (wantListeningRef.current) void startSession();
        }, 300);
      } else {
        setListening(false);
      }
    };
    try {
      recog.start();
    } catch (e) {
      setDiag(logVoiceDiag("start-failed", e instanceof Error ? e.message : "unknown"));
      /* Same stale-ref trap as onerror (Q4-2): a failed start must not
         leave a dead session behind that blocks the next tap. */
      clearWatchdog();
      recogRef.current = null;
      setListening(false);
      setVoiceError("Voice input didn't start — tap a reply instead, or tap the mic to try again.");
    }
  };

  /* Mic button toggle — the ONLY user-gesture entry to recognition.
     Tapping while listening stops; tapping while idle starts a session. */
  const toggleMic = async () => {
    if (listening) {
      stopListening("user-tap-stop");
      return;
    }
    await startSession();
  };

  /* ---------- Phase 3: callback scheduling ----------
     Moves the ticket to Scheduled with the picked callback time, in the
     same localStorage store as the inbox. Works for a resolved call,
     an Open (message-taken) ticket, or any ticket from its inbox detail
     view. Cancelled tickets never offer scheduling (no scheduler is
     rendered for them). */
  const scheduleCallback = (id: string, slot: CallbackSlot) => {
    const list = loadTickets();
    const idx = list.findIndex((t) => t.id === id);
    if (idx < 0) return;
    const updated: SavedTicket = {
      ...list[idx],
      status: "Scheduled",
      callback: `Callback scheduled — ${slot.label}`,
      callbackAt: slot.label,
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

  /* ---------- Phase 4: ticket actions ----------
     Assign / mark Resolved / add a note, from the inbox detail view.
     Each writes the same localStorage store as the inbox and refreshes
     the list, so the detail view, the dashboard, and the export all
     read the same record. Assigning to "Unassigned" clears the field. */
  const updateTicketFields = (
    id: string,
    patch: Partial<Pick<SavedTicket, "assignee" | "status" | "notes">>,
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
    updateTicketFields(id, { status: "Resolved" });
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
    onStateChange(beat);
    onFlowStep(scenario.beats[beat].flow);
  }, [beat, onStateChange, onFlowStep, scenario]);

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
      try {
        recogRef.current?.abort();
      } catch {
        /* Recognition already ended. */
      }
      if (watchdogRef.current !== null) window.clearTimeout(watchdogRef.current);
    };
  }, []);

  /* Call timer — runs while the call is live. */
  useEffect(() => {
    if (!started || beat >= 5) return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, beat]);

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
  ) => {
    const id = filedIdRef.current ?? `PIP-${allocTicketNumber()}`;
    if (!filedIdRef.current) {
      filedIdRef.current = id;
      setTicketId(id);
    }
    const rows = rowsOverride ?? ticketRowsFor(sc, b, s, a, pref);
    const record: SavedTicket = {
      ...rows,
      id,
      scenario: sc.name,
      transcript: turns,
    };
    const list = loadTickets();
    const idx = list.findIndex((t) => t.id === id);
    if (idx >= 0) {
      /* Update in place, so a ticket keeps its position in the list —
         and keep the Phase 4 fields a later step may have set (assignee,
         notes, filed time, callback time): the live call re-filing must
         never wipe work done on the ticket from the inbox. */
      const prev = list[idx];
      list[idx] = {
        ...record,
        assignee: prev.assignee,
        notes: prev.notes,
        createdAt: prev.createdAt ?? new Date().toISOString(),
        callbackAt: prev.callbackAt,
      };
    } else {
      list.push({ ...record, createdAt: new Date().toISOString() });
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
    setPaused(false);
    setDeclined(false);
    setElapsed(0);
    setCallbackScheduled(null);
    setHeard("");
    setVoiceError(null);
    if (listening) stopListening("call-started");
    setStarted(true);
    if (voiceOn) speakLine(scenario.beats[0].pip({ slot: SLOTS[0], action: null }), "b0");
  };

  const decline = () => {
    if (listening) stopListening("call-declined");
    setDeclined(true);
    /* Fix round: a decline must file its own ticket. filedIdRef still
       holds the previous call's number when Decline is reached from
       the picker after a completed call — reusing it overwrote that
       ticket (a Decline after Sam's cancel re-filed PIP-1003 as an
       Open message-taken ticket, destroying the Cancelled record).
       Claim a fresh number, mirroring start(). */
    filedIdRef.current = null;
    setTicketId(`PIP-${peekTicketNumber()}`);
    persistTicket(scenario, 0, SLOTS[0], null, null, [], declinedRowsFor(scenario));
  };

  const choose = (c: Choice) => {
    /* A tap answers the call — stop any live recognition first so PIP's
       next line is never picked up as the caller's reply. */
    if (listening) stopListening("choice-tapped");
    const nextSlot = c.slotId ? SLOTS.find((s) => s.id === c.slotId) ?? slot : slot;
    const nextAction: Action = c.action ?? action;
    if (c.slotId) {
      setSlot(nextSlot);
      setPreferred(c.label);
    }
    if (c.action) setAction(nextAction);
    const next = Math.min(beat + 1, scenario.beats.length - 1);
    const nextCtx: Ctx = { slot: nextSlot, action: nextAction };
    const pipTurn: Turn | null =
      next > beat ? { who: "PIP", text: scenario.beats[next].pip(nextCtx) } : null;
    const newTranscript: Turn[] = [
      ...transcript,
      { who: scenario.caller, text: c.reply },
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
    );
    if (pipTurn && voiceOn && !paused)
      speakLine(pipTurn.text, lineIdFor(scenario.id, next, nextSlot, nextAction));
  };

  const togglePause = () => {
    if (paused) {
      setPaused(false);
      if (voiceOn) speakLine(pipLine, lineIdFor(scenario.id, beat, slot, action));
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
      if (!paused) speakLine(pipLine, lineIdFor(scenario.id, beat, slot, action));
    }
  };

  /* Switching voice re-speaks the current line in the new voice when the
     call is live and voice is on — the picker is a mode control, and the
     new voice should be heard immediately, not on the next beat. The new
     id is passed explicitly: setVoiceId hasn't re-rendered yet inside
     this handler, so speakLine's default would still be the old voice. */
  const changeVoice = (id: VoiceId) => {
    setVoiceId(id);
    if (started && voiceOn && !paused)
      speakLine(pipLine, lineIdFor(scenario.id, beat, slot, action), id);
  };

  /* Fix round: return to the scenario picker (incoming screen) without
     starting a call. The picker is the hub for trying another scenario,
     and Decline lives on the incoming screen — so after a call ends
     (or the saved tickets are cleared) this is how the next scenario
     is reached, with no storage-clearing by hand. Resetting beat to 0
     re-fires the hero-pill / flow-strip effect for the picked scenario. */
  const backToPicker = () => {
    if (listening) stopListening("back-to-picker");
    stopSpeech();
    setStarted(false);
    setDeclined(false);
    setBeat(0);
    setElapsed(0);
    setCallbackScheduled(null);
    setSelectedTicketId(null);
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
  const ticket: TicketRows & { callbackAt?: string } = liveTicketRecord
    ? {
        ...ticketBase,
        status: liveTicketRecord.status,
        callback: liveTicketRecord.callback,
        callbackAt: liveTicketRecord.callbackAt,
      }
    : callbackScheduled
      ? {
          ...ticketBase,
          status: "Scheduled",
          callback: `Callback scheduled — ${callbackScheduled}`,
          callbackAt: callbackScheduled,
        }
      : ticketBase;
  const declinedBase = declinedRowsFor(scenario);
  const declinedTicket: TicketRows & { callbackAt?: string } = liveTicketRecord
    ? {
        ...declinedBase,
        status: liveTicketRecord.status,
        callback: liveTicketRecord.callback,
        callbackAt: liveTicketRecord.callbackAt,
      }
    : callbackScheduled
      ? {
          ...declinedBase,
          status: "Scheduled",
          callback: `Callback scheduled — ${callbackScheduled}`,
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
    started && beat < 5 && liveTicketRecord && liveTicketRecord.status !== ticketBase.status
      ? "Changed from the inbox — while this call is still live, the next reply re-files the ticket with the call's status."
      : null;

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
  const countFor = (f: "All" | "Open" | "Scheduled" | "Resolved" | "Cancelled") =>
    f === "All" ? tickets.length : tickets.filter((t) => ticketBucket(t.status) === f).length;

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
                </div>
                {/* Phase 3: a declined (message-taken) ticket can be
                    scheduled for callback too. */}
                <CallbackScheduler
                  ticketId={ticketId}
                  onScheduled={scheduleCallback}
                  scheduledLabel={callbackScheduled}
                />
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
                      {beat >= 5 ? "Call ended" : "On the call"} · {fmtElapsed(elapsed)}
                    </span>
                  </div>
                </div>
                <span className="state-pill">{STATE_NAMES[beat]}</span>
              </div>

              <div
                className={`waveform${speaking ? " speaking" : ""}`}
                aria-hidden="true"
                title="Waveform of PIP's spoken reply — a visual, not a microphone"
              >
                {BARS.map((h, i) => (
                  <span
                    key={i}
                    className="bar"
                    style={
                      {
                        "--h": h,
                        animationDelay: `${(i % 6) * 0.09}s`,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>

              <p className="pip-line" aria-live="polite">
                <span className="pip-who">PIP · {STATE_NAMES[beat]}</span>
                {pipLine}
              </p>

              {voiceUnavailable && (
                <p className="voice-note" role="status">
                  Voice unavailable in this browser — showing text + waveform.
                </p>
              )}

              <VoicePicker voiceId={voiceId} onChange={changeVoice} />

              {beat < 5 ? (
                <>
                  {/* ---------- Phase 3: caller voice input ---------- */}
                  <div className="voice-input" aria-label="Voice input — speak your reply">
                    {voiceSupported === false ? (
                      <p className="voice-note" role="status">
                        Voice input isn&rsquo;t available in this browser — tap a reply instead.
                      </p>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={`mic-btn${listening ? " listening" : ""}`}
                          aria-pressed={listening}
                          onClick={toggleMic}
                        >
                          {listening ? "Listening… tap to stop" : "Tap to speak"}
                        </button>
                        <span className="mic-hint">
                          {isIOSDevice()
                            ? "Push-to-talk: one tap, one reply — say it like you&rsquo;d tap it."
                            : "Speak a reply — e.g. “Thursday morning” or “Yes, that&rsquo;s perfect.”"}
                        </span>
                      </>
                    )}
                    {heard && (
                      <p className="heard" aria-live="polite">
                        Heard: &ldquo;{heard}&rdquo;
                      </p>
                    )}
                    {voiceError && (
                      <p className="voice-error" role="status">
                        {voiceError}
                      </p>
                    )}
                    {diag.length > 0 && (
                      <details className="voice-diag">
                        <summary>Voice diagnostics ({diag.length})</summary>
                        <ul>
                          {diag.slice(-8).map((d, i) => (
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
                    {scenario.beats[beat].maya(ctx).map((c) => (
                      <button key={c.label} type="button" className="chip" onClick={() => choose(c)}>
                        {c.label}
                      </button>
                    ))}
                  </div>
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
                      ticketId={ticketId}
                      onScheduled={scheduleCallback}
                      scheduledLabel={callbackScheduled}
                    />
                  )}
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
                  <p key={i} className={t.who === "PIP" ? "t-pip" : "t-maya"}>
                    <b>{t.who}:</b> {t.text}
                  </p>
                ))}
              </div>
            </div>

            {/* ---------- live ticket panel ---------- */}
            <TicketPanel
              id={ticketId}
              rows={ticket}
              assignee={liveTicketRecord?.assignee ?? null}
              hint={liveStatusHint}
            />
          </div>
        )}
      </div>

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
                  <span className="ticket-item-caller">{t.caller}</span>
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
                ticketId={selectedTicket.id}
                onScheduled={scheduleCallback}
                scheduledLabel={
                  inboxScheduled[selectedTicket.id] ?? selectedTicket.callbackAt ?? null
                }
              />
            )}
            <h5>Call transcript</h5>
            {selectedTicket.transcript.length === 0 ? (
              <p className="ticket-empty">No transcript — the call was declined, so PIP took a message instead.</p>
            ) : (
              <div className="transcript" role="log" aria-label={`Transcript for ticket ${selectedTicket.id}`}>
                {selectedTicket.transcript.map((turn, i) => (
                  <p key={i} className={turn.who === "PIP" ? "t-pip" : "t-maya"}>
                    <b>{turn.who}:</b> {turn.text}
                  </p>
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
        onSelectTicket={(id) => {
          setSelectedTicketId(id);
          document
            .getElementById("tickets")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />
    </>
  );
}
