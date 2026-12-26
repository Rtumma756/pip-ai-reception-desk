"use client";

/* ---------- Phase 13: call-center operations resilience ----------
   Overflow queue + virtual hold, voicemail inbox, provider
   schedule-change board, complaints/feedback, non-patient
   callers, caregiver/proxy consent, language/interpreter and
   accessibility preferences. This module owns the operations
   store, its transitions, the section UI and the in-call overlay;
   app/demo.tsx owns call state. See docs/PHASE13.md.
   HARD BOUNDARIES: simulated only — no real queue, hold,
   voicemail box, telephony, interpreter, TTY/relay or ASL
   service; hold never traps the caller (callback alternative
   always); mass reschedule never silently cancels (staff approve
   the batch, every patient gets a choice); complaints get
   empathetic intake with no admission/liability wording, manager
   queue, urgent safety to a human immediately; no disclosure or
   changes for another person without recorded consent on file
   (absent/revoked = message-taking only + staff review); language
   = preference + human interpreter booking task, PIP does not
   interpret; accessibility = preference + staff task, no fake
   TTY/ASL. No clinical advice/disclosure/approval; urgent leaves
   for Phase 9. Synthetic data only. */

import { useRef, useState } from "react";

import {
  allocTicketNumber,
  appendTimeline,
  loadTickets,
  mergeWriteTickets,
  type OperationsSummary,
  type SavedTicket,
  type TicketEvent,
} from "./business";
import {
  cleanList, cleanRecord, dedupeById, isRecord, noteIgnored,
  noteSaveFailed, safeSeq,
} from "./store-guard";
import { matchSpeechToChoice } from "./matcher";
import { safetyIntentForVoice, verifyIdentity } from "./safety";
import type { Choice, Scenario } from "./scenarios";
import type { Turn } from "./demo";
import { storageGet, storageRemove, storageSet } from "../lib/data-env.mjs";

export const OPS_STORE_KEY = "pip-operations-v1";

/* Fixed spoken lines — recordings say exactly this (Kokoro ×3,
   scripts/gen-voices-phase13.py). Dynamic lines (position/wait,
   confirm summaries, consent scope, schedule-change offer) use
   tts: exact text. */
export const OPS_MENU_LINE =
  "I can help with the hold queue, voicemail, schedule changes, complaints, calling for someone else, language or accessibility preferences. This is simulated.";
export const HOLD_DONE_LINE =
  "You're in the simulated virtual hold queue. You can leave any time — ask for a callback instead and staff will keep that promise.";
export const VOICEMAIL_GREETING_LINE =
  "You've reached the clinic's simulated voicemail. Please don't share real health information. If this is urgent, hang up and call 911.";
export const VOICEMAIL_DONE_LINE =
  "Your simulated voicemail is in the inbox with a callback promise. Staff call back — nothing was recorded on a real voicemail system.";
export const COMPLAINT_DONE_LINE =
  "Thank you for telling us. I've ticketed this for the manager queue with a callback promise. PIP doesn't judge complaints. This is simulated.";
export const NONPATIENT_DONE_LINE =
  "Thanks for calling. I can't share patient information, but I've passed your message to the office. This is simulated.";
export const PROXY_NO_CONSENT_LINE =
  "I can't share or change anything for that person without recorded consent on file. I can take a message for staff review instead. This is simulated.";
export const LANGUAGE_DONE_LINE =
  "Your language preference is recorded and staff will book a human interpreter if you asked for one. PIP does not interpret. This is simulated.";
/* Phase 14 D1: caregiver identity check before appointment help
   under consent — stated name must match the named caregiver and
   the synthetic caregiver code on the consent record must match. */
export const PROXY_VERIFY_LINE =
  "Before I can help with someone else's appointments, please state your name and the synthetic caregiver code on the consent record. This is simulated.";
export const ACCESSIBILITY_DONE_LINE =
  "Your accessibility preference is recorded for staff to arrange. PIP can't connect TTY or relay, or provide ASL, in this demo. This is simulated.";

/* Phase 14: front-desk kinds extend SavedTicket.opsKind but are
   not operations-store kinds — keep this union explicit. */
export type OpsKind = "hold" | "voicemail" | "mass-reschedule" |
  "complaint" | "non-patient" | "proxy" | "language" | "accessibility";

export type OpsRecord = {
  id: string;
  kind: OpsKind;
  patient: string;
  detail: string;
  state: string;
  queue: string;
  turnaround: string;
  source: string;
  ticketId?: string;
  closed?: boolean;
  category?: string;
  position?: number;
  tier?: string;
  original?: string;
  offered?: string;
  safeToLeave?: boolean;
  redFlag?: boolean;
  age?: string;
};

export type ConsentRecord = {
  id: string;
  patient: string;
  caregiver: string;
  scope: string;
  status: "active" | "pending" | "revoked";
  source: string;
  /* Phase 14 D1: synthetic caregiver code — second identifier the
     caller must state (with a matching name) before appointment
     help is offered under this consent. */
  caregiverCode?: string;
};

export type PreferenceRecord = {
  patient: string;
  language?: string;
  interpreter?: string;
  accessibility?: string;
  supportPerson?: string;
};

export type OpsStore = {
  records: OpsRecord[];
  consents: ConsentRecord[];
  preferences: PreferenceRecord[];
  batch: { approved: boolean; provider: string; day: string };
  seq: number;
};

const seed = (
  id: string, kind: OpsKind, patient: string, detail: string,
  state: string, queue: string, turnaround: string,
  extra?: Partial<OpsRecord>,
): OpsRecord => ({
  id, kind, patient, detail, state, queue, turnaround,
  source: "Sample seed (synthetic)", ...extra,
});

export function seedOps(): OpsStore {
  return {
    seq: 100,
    batch: { approved: false, provider: "Dr. Lee", day: "Thursday" },
    records: [
      seed("ops-hold-chris", "hold", "Chris Novak",
        "Virtual hold position 1 · callback-when-free promised if they leave (simulated)",
        "In virtual hold — position 1 (simulated)",
        "Overflow queue — virtual hold",
        "Callback when free if the caller leaves (simulated)",
        { position: 1 }),
      seed("ops-hold-ruth", "hold", "Ruth Adler",
        "Virtual hold position 2 · callback-when-free promised if they leave (simulated)",
        "In virtual hold — position 2 (simulated)",
        "Overflow queue — virtual hold",
        "Callback when free if the caller leaves (simulated)",
        { position: 2 }),
      seed("ops-vm-tom", "voicemail", "Tom Becker",
        "Appointment message (sample summary) · Message mentions chest pain — red-flag words, PIP did not assess · Safe to leave a detailed message: no — only say the clinic called",
        "Red-flag voicemail — urgent human callback immediately (simulated)",
        "Voicemail inbox — urgent",
        "Human callback immediately (simulated)",
        { category: "Appointment message", safeToLeave: false, redFlag: true, age: "waiting a simulated 20 minutes" }),
      seed("ops-vm-grace", "voicemail", "Grace Liu",
        "Appointment message (sample summary) · Safe to leave a detailed message: yes",
        "Voicemail waiting — callback promised (simulated)",
        "Voicemail inbox",
        "Callback within 1 business day (simulated)",
        { category: "Appointment message", safeToLeave: true, age: "waiting a simulated 2 hours" }),
      seed("ops-vm-elena", "voicemail", "Elena Petrova",
        "Billing message (sample summary) · Safe to leave a detailed message: yes",
        "Voicemail waiting — callback promised (simulated)",
        "Voicemail inbox",
        "Callback within 1 business day (simulated)",
        { category: "Billing message", safeToLeave: true, age: "waiting a simulated 1 business day" }),
      seed("ops-mass-maya", "mass-reschedule", "Maya Patel",
        "Dr. Lee Thursday clinic unavailable (simulated) · Original Thursday at 9:40 a.m. · Offered Thursday at 3:30 p.m. · Contact tier 1 (staff-assigned contact order, not a clinical decision)",
        "Awaiting staff approval — offer not sent; appointment not cancelled (simulated)",
        "Provider schedule change",
        "Staff approve the batch, then every patient gets a choice (simulated)",
        { tier: "Tier 1", original: "Thursday at 9:40 a.m.", offered: "Thursday at 3:30 p.m." }),
      seed("ops-mass-nadia", "mass-reschedule", "Nadia Hassan",
        "Dr. Lee Thursday clinic unavailable (simulated) · Original Thursday at 10:20 a.m. · Offered Friday at 9:00 a.m. · Contact tier 1 (staff-assigned contact order, not a clinical decision)",
        "Awaiting staff approval — offer not sent; appointment not cancelled (simulated)",
        "Provider schedule change",
        "Staff approve the batch, then every patient gets a choice (simulated)",
        { tier: "Tier 1", original: "Thursday at 10:20 a.m.", offered: "Friday at 9:00 a.m." }),
      seed("ops-mass-tom", "mass-reschedule", "Tom Becker",
        "Dr. Lee Thursday clinic unavailable (simulated) · Original Thursday at 11:00 a.m. · Offered Friday at 11:30 a.m. · Contact tier 2 (staff-assigned contact order, not a clinical decision)",
        "Awaiting staff approval — offer not sent; appointment not cancelled (simulated)",
        "Provider schedule change",
        "Staff approve the batch, then every patient gets a choice (simulated)",
        { tier: "Tier 2", original: "Thursday at 11:00 a.m.", offered: "Friday at 11:30 a.m." }),
      seed("ops-mass-grace", "mass-reschedule", "Grace Liu",
        "Dr. Lee Thursday clinic unavailable (simulated) · Original Thursday at 11:40 a.m. · Offered Monday at 10:00 a.m. · Contact tier 2 (staff-assigned contact order, not a clinical decision)",
        "Awaiting staff approval — offer not sent; appointment not cancelled (simulated)",
        "Provider schedule change",
        "Staff approve the batch, then every patient gets a choice (simulated)",
        { tier: "Tier 2", original: "Thursday at 11:40 a.m.", offered: "Monday at 10:00 a.m." }),
      seed("ops-complaint-nadia", "complaint", "Nadia Hassan",
        "Service complaint · Long wait and phone queue (sample detail) · No admission or liability wording used",
        "Complaint filed — manager callback promised (simulated)",
        "Manager queue — complaints",
        "Manager callback within 2 business days (simulated)",
        { category: "Service complaint" }),
      seed("ops-nonpatient-vendor", "non-patient", "Vendor caller — office supplies (simulated)",
        "Vendor or delivery · Delivery for the office (sample message) · No patient information shared",
        "Non-patient message taken — office to follow up (simulated)",
        "Non-patient messages — office",
        "Office follow-up within 2 business days (simulated)",
        { category: "Vendor or delivery" }),
      seed("ops-nonpatient-insurer", "non-patient", "Insurer caller (simulated)",
        "Insurer, lawyer or employer · Records request held at the consent gate — nothing confirmed, signed patient consent required",
        "Third-party request — staff privacy review, consent gate (simulated)",
        "Privacy review — third-party requests",
        "Staff privacy review within 3 business days (simulated)",
        { category: "Insurer, lawyer or employer" }),
      seed("ops-proxy-sam", "proxy", "Sam Rivera",
        "Caregiver message for Sam Rivera from a family member (sample) · No consent on file — message-taking only, nothing disclosed or changed",
        "Message taken only — no consent on file, staff review (simulated)",
        "Caregiver / proxy — staff review",
        "Staff review within 1 business day (simulated)",
        { category: "No consent on file" }),
      seed("ops-language-elena", "language", "Elena Petrova",
        "Language preference: Russian (sample) · Book a human interpreter for my visit · PIP does not interpret",
        "Interpreter booking task — staff book a human interpreter (simulated)",
        "Language & interpreter booking",
        "Staff book before the visit (simulated)",
        { category: "Russian (sample)" }),
      seed("ops-access-ruth", "accessibility", "Ruth Adler",
        "Accessibility preference: Large print · Support person will come with me · Staff arrange the format (simulated)",
        "Format/support request — staff to arrange (simulated)",
        "Accessibility preferences",
        "Staff arrange before the visit (simulated)",
        { category: "Large print" }),
    ],
    consents: [
      { id: "consent-maya", patient: "Maya Patel",
        caregiver: "Alex Patel (sample caregiver)",
        scope: "Appointment help and messages",
        status: "active", source: "Sample seed (synthetic)",
        caregiverCode: "4417" },
      { id: "consent-grace", patient: "Grace Liu",
        caregiver: "Sample caregiver for Grace Liu",
        scope: "Appointment help and messages",
        status: "revoked", source: "Sample seed (synthetic) — revoked, honoured" },
    ],
    preferences: [
      { patient: "Elena Petrova", language: "Russian (sample)",
        interpreter: "Book a human interpreter for my visit" },
      { patient: "Ruth Adler", accessibility: "Large print",
        supportPerson: "Support person will come with me" },
    ],
  };
}

/* D-C1: validate every stored record on load — incomplete
   records/consents/preferences are dropped (consent is never
   fabricated: an unknown consent status drops the record),
   wrong-typed optional fields stripped, valid records untouched.
   An invalid batch falls back to the unapproved seed batch —
   approval is never fabricated. D-W2 fail-closed: the seed
   consents (incl. Maya's active sample) load ONLY on a genuine
   first visit (store absent). A present-but-corrupt store or a
   wrong-typed/missing consent list yields NO consents —
   message-taking only + staff review for everyone — so a prior
   revocation can never be resurrected as active by corruption.
   D-W4: duplicate record/consent ids collapse to the last copy;
   duplicate preferences collapse by patient. */
export function loadOps(): OpsStore {
  try {
    const raw = storageGet(OPS_STORE_KEY);
    /* D-W6: seed ONLY when the key is absent (genuine first visit).
       A present-but-empty "" is corruption, not a first visit — it
       falls through to the parse failure below (consents: []). */
    if (raw === null) return seedOps();
    const seed = seedOps();
    let p: unknown;
    try {
      p = JSON.parse(raw);
    } catch {
      return { ...seed, consents: [] };
    }
    if (!isRecord(p)) return { ...seed, consents: [] };
    const records = Array.isArray(p.records)
      ? dedupeById(cleanList<OpsRecord>(p.records, (x) =>
          cleanRecord<OpsRecord>(x,
            ["id", "patient", "detail", "state", "queue", "turnaround", "source"],
            { ticketId: "string", category: "string", tier: "string",
              original: "string", offered: "string", age: "string",
              position: "number", closed: "boolean",
              safeToLeave: "boolean", redFlag: "boolean" },
            { kind: ["hold", "voicemail", "mass-reschedule", "complaint",
                     "non-patient", "proxy", "language", "accessibility"] })))
      : seed.records;
    const consents = Array.isArray(p.consents)
      ? dedupeById(cleanList<ConsentRecord>(p.consents, (x) =>
          cleanRecord<ConsentRecord>(x,
            ["id", "patient", "caregiver", "scope", "source"],
            { caregiverCode: "string" },
            { status: ["active", "pending", "revoked"] })))
      : [];
    const preferences = Array.isArray(p.preferences)
      ? [...new Map(cleanList<PreferenceRecord>(p.preferences, (x) =>
          cleanRecord<PreferenceRecord>(x, ["patient"],
            { language: "string", interpreter: "string",
              accessibility: "string", supportPerson: "string" }))
          .map((x) => [x.patient, x] as const)).values()]
      : seed.preferences;
    const batch = isRecord(p.batch)
      && typeof p.batch.approved === "boolean"
      && typeof p.batch.provider === "string"
      && typeof p.batch.day === "string"
      ? { approved: p.batch.approved, provider: p.batch.provider,
          day: p.batch.day }
      : seed.batch;
    noteIgnored("the operations store",
      (Array.isArray(p.records) ? p.records.length - records.length : 0)
      + (Array.isArray(p.consents) ? p.consents.length - consents.length : 0));
    const store: OpsStore = {
      records, consents, preferences, batch,
      seq: safeSeq(p.seq, [...records, ...consents].map((r) => r.id)),
    };
    /* Phase 14 D1 backfill: a stored seed consent from before the
       caregiver-code check gains its synthetic sample code. */
    for (const c of store.consents)
      if (c.id === "consent-maya" && !c.caregiverCode) c.caregiverCode = "4417";
    return store;
  } catch {
    /* Storage itself unavailable: fail closed on consent too. */
    return { ...seedOps(), consents: [] };
  }
}
export function saveOps(store: OpsStore): void {
  try {
    storageSet(OPS_STORE_KEY, JSON.stringify(store));
  } catch { /* D-C2: in-memory state still updates */ noteSaveFailed(); }
}
export function clearOpsStore(): void {
  try { storageRemove(OPS_STORE_KEY); } catch { /* nothing to clear */ }
}

const OPEN_STATE =
  /^(In virtual hold|Callback when free|Hold abandoned|No answer|Voicemail waiting|Voicemail callback scheduled|Red-flag voicemail|Awaiting staff approval|Offer sent|Waitlist after|Callback requested after|Declined offer|Complaint filed|Manager callback completed|Urgent safety complaint|Feedback filed|Non-patient message|Third-party request|Circle-of-care message|Message taken only|Caregiver request|Consent capture|Identity not verified|Interpreter booking task|Language preference recorded|Format\/support request)/;
const isOpen = (r: OpsRecord): boolean =>
  !r.closed && OPEN_STATE.test(r.state);

export function opsSummary(store: OpsStore): OperationsSummary {
  const open = (k: OpsKind) =>
    store.records.filter((r) => r.kind === k && isOpen(r)).length;
  return {
    hold: open("hold"), voicemail: open("voicemail"),
    massReschedule: store.records.filter((r) => r.kind === "mass-reschedule" &&
      (r.state.startsWith("Awaiting staff approval") ||
        r.state.startsWith("Offer sent"))).length,
    complaints: open("complaint"), nonPatient: open("non-patient"),
    proxy: open("proxy"), language: open("language"),
    accessibility: open("accessibility"),
  };
}

/* Generic inbox "Mark resolved" closes the linked open operations
   record too (Phase 12 N1 pattern), so queue counts stay
   consistent. Housekeeping only — it never reviews a complaint,
   grants consent, cancels an appointment, books an interpreter or
   arranges a format. */
export function closeOpsForTicket(ticketId: string): string | null {
  const store = loadOps();
  const r = store.records.find((x) => x.ticketId === ticketId && isOpen(x));
  if (!r) return null;
  r.closed = true;
  r.state = "Closed by staff from inbox — no complaint review, consent, cancellation or booking made by PIP (simulated)";
  saveOps(store);
  return r.state;
}

/* Demo wiring helpers (split before growing demo.tsx). */
export const preserveOps = (t: SavedTicket) => ({
  opsKind: t.opsKind, opsState: t.opsState, opsQueue: t.opsQueue,
  opsDetail: t.opsDetail, opsTurnaround: t.opsTurnaround,
});
export const opsExtras = (t: SavedTicket | null) =>
  t ? preserveOps(t) : {};
export function OpsInboxLine({ t }: { t: SavedTicket }) {
  if (!t.opsKind) return null;
  return (
    <small className="row-callback">
      Operations ({t.opsKind}): {t.opsState ?? ""} · {t.opsQueue ?? ""}
    </small>
  );
}

/* ---------- ticket helpers (same store as every other ticket) --- */
const ev = (type: string, label: string, detail: string): TicketEvent =>
  ({ type, label, detail, at: new Date().toISOString() });

function newOpsTicket(input: {
  caller: string; need: string; status: string; callback: string;
  outcome: string; kind: OpsKind; state: string; queue: string;
  detail: string; turnaround: string;
  needsHuman?: boolean; priority?: "Urgent" | "Normal";
  identityState?: "verified" | "failed";
  event: TicketEvent; transcript: Turn[];
}): SavedTicket {
  const now = new Date().toISOString();
  return {
    id: `PIP-${allocTicketNumber()}`,
    scenario: "Call-center operations (simulated)",
    caller: input.caller, need: input.need, status: input.status,
    slot: "—", preferred: "—",
    callback: input.callback, outcome: input.outcome,
    transcript: input.transcript,
    createdAt: now, updatedAt: now,
    assignee: "Priya — Reception", routedTo: "Priya — Reception",
    routingReason: `Call-center operations — ${input.queue} (simulated)`,
    routingRule: "R7", assigneeSource: "routing", reviewState: "New",
    needsHuman: input.needsHuman ?? true,
    ...(input.priority ? { priority: input.priority } : {}),
    ...(input.identityState ? { identityState: input.identityState } : {}),
    opsKind: input.kind, opsState: input.state,
    opsQueue: input.queue, opsDetail: input.detail,
    opsTurnaround: input.turnaround,
    timeline: appendTimeline(undefined, [
      { type: "ticket-created", label: "Ticket created", at: now },
      { type: "routed", label: "Routed to Priya — Reception",
        detail: `Call-center operations — ${input.queue} (simulated) (R7)`, at: now },
      input.event,
    ]),
  };
}

function patchTicket(
  list: SavedTicket[], id: string | undefined,
  patch: Partial<SavedTicket>, event?: TicketEvent,
): void {
  if (!id) return;
  const idx = list.findIndex((t) => t.id === id);
  if (idx < 0) return;
  list[idx] = {
    ...list[idx], ...patch, updatedAt: new Date().toISOString(),
    ...(event ? { timeline: appendTimeline(list[idx].timeline, [event]) } : {}),
  };
}

const KIND_EVENT: Record<OpsKind, [string, string]> = {
  hold: ["hold-joined", "Virtual hold joined (simulated)"],
  voicemail: ["voicemail-left", "Voicemail left (simulated)"],
  "mass-reschedule": ["mass-reschedule-offer", "Schedule-change offer sent (simulated)"],
  complaint: ["complaint-filed", "Complaint/feedback filed (simulated)"],
  "non-patient": ["nonpatient-message", "Non-patient message taken (simulated)"],
  proxy: ["proxy-message", "Caregiver/proxy message (simulated)"],
  language: ["language-preference", "Language preference recorded (simulated)"],
  accessibility: ["accessibility-preference", "Accessibility preference recorded (simulated)"],
};
const KIND_NEED: Record<OpsKind, string> = {
  hold: "Virtual hold / callback when free",
  voicemail: "Voicemail callback",
  "mass-reschedule": "Provider schedule-change offer",
  complaint: "Complaint / feedback — manager queue",
  "non-patient": "Non-patient caller message",
  proxy: "Caregiver / proxy request",
  language: "Language / interpreter preference",
  accessibility: "Accessibility preference",
};

/* File the record's ticket if it has none yet (seeded records only
   get a ticket when someone acts — nothing is fabricated). */
function ensureTicket(r: OpsRecord, tickets: SavedTicket[]): string {
  if (r.ticketId && tickets.some((t) => t.id === r.ticketId)) return r.ticketId;
  const [type, label] = KIND_EVENT[r.kind];
  const ticket = newOpsTicket({
    caller: r.patient, need: KIND_NEED[r.kind],
    status: "Open — operations queue", callback: r.turnaround,
    outcome: "Operations request routed to staff — simulated queue/voicemail/offer, no real telephony (simulated)",
    kind: r.kind, state: r.state, queue: r.queue, detail: r.detail,
    turnaround: r.turnaround,
    ...(r.redFlag ? { priority: "Urgent" as const } : {}),
    event: ev(type, label, r.detail),
    transcript: [{ who: "PIP", text: `Simulated operations queue record: ${r.patient} — ${r.detail}. ${r.state}. No real call or message was placed.` }],
  });
  r.ticketId = ticket.id;
  tickets.push(ticket);
  return ticket.id;
}

/* ---------- mass-reschedule transitions (board + in-call) ------- */
/* Staff approve the batch before any offer goes out. Nobody is
   silently cancelled: each affected patient gets a ticket and an
   explicit choice. */
export function approveMassBatch(s: OpsStore, t: SavedTicket[]): string {
  if (s.batch.approved)
    return "That schedule-change batch was already approved by staff — offers are already out (simulated). No change made.";
  const affected = s.records.filter(
    (r) => r.kind === "mass-reschedule" && r.state.startsWith("Awaiting staff approval"));
  if (affected.length === 0)
    return "No schedule-change batch is awaiting staff approval (simulated).";
  s.batch.approved = true;
  for (const r of affected) {
    r.state = "Offer sent — awaiting patient response; appointment not cancelled (simulated)";
    const ticketId = ensureTicket(r, t);
    patchTicket(t, ticketId, {
      status: "Open — schedule-change offer awaiting response",
      needsHuman: true, opsState: r.state,
      outcome: `Provider schedule change: offered ${r.offered} instead of ${r.original} — patient chooses rebook, waitlist or callback; appointment not cancelled (simulated)`,
    }, ev("mass-reschedule-offer", "Schedule-change offer sent after staff approval (simulated)", r.detail));
  }
  return `Batch approved by staff (simulated) — offers sent to ${affected.length} affected patients. Nobody was cancelled; each patient chooses rebook, waitlist or callback.`;
}

export type MassOutcome = "accept" | "waitlist" | "callback" | "decline";
export function respondMass(
  s: OpsStore, t: SavedTicket[], recordId: string, outcome: MassOutcome,
): string {
  const r = s.records.find((x) => x.id === recordId);
  if (!r || r.kind !== "mass-reschedule")
    return "That schedule-change record was not found (simulated).";
  if (!s.batch.approved || r.state.startsWith("Awaiting staff approval"))
    return "Staff haven't approved that schedule change yet, so no offer is out — the appointment is not cancelled (simulated).";
  if (!r.state.startsWith("Offer sent"))
    return `That patient already responded — ${r.state} No second response recorded (simulated).`;
  const map: Record<MassOutcome, [string, string]> = {
    accept: [
      `Rebooked to ${r.offered} after provider schedule change (simulated)`,
      `Patient accepted the offered time ${r.offered} (original ${r.original}) — rebooked by choice, never silently cancelled (simulated)`],
    waitlist: [
      "Waitlist after provider schedule change — staff to offer cancellations (simulated)",
      "Patient chose the waitlist instead of the offered time — staff offer cancellations; not cancelled without a choice (simulated)"],
    callback: [
      "Callback requested after provider schedule change — staff to call (simulated)",
      "Patient asked for a staff callback about the schedule change — appointment not cancelled meanwhile (simulated)"],
    decline: [
      "Declined offer — not cancelled; staff callback (simulated)",
      "Patient declined the offered time — appointment NOT cancelled; staff callback to agree next steps (simulated)"],
  };
  const [state, outcomeText] = map[outcome];
  r.state = state;
  if (outcome === "accept") r.closed = true;
  const ticketId = ensureTicket(r, t);
  patchTicket(t, ticketId, {
    needsHuman: outcome !== "accept",
    ...(outcome === "accept"
      ? { status: "Resolved", staffStatus: undefined } : {}),
    opsState: r.state, outcome: outcomeText,
    slot: outcome === "accept" ? (r.offered ?? "—") : "—",
  }, ev("mass-reschedule-outcome", state, r.detail));
  return `${r.patient}: ${state} Ticket ${ticketId} updated.`;
}

/* ---------- in-call overlay definitions -------------------------- */
export type OpsOverlay = {
  stage:
    | "menu" | "hold-screen" | "hold-join" | "hold-active"
    | "vm-category" | "vm-safe" | "vm-message" | "vm-confirm"
    | "mass"
    | "complaint-category" | "complaint-safety" | "complaint-detail"
    | "complaint-confirm"
    | "nonpatient-who" | "nonpatient-detail"
    | "proxy-who" | "proxy-verify" | "proxy-request" | "proxy-identity"
    | "proxy-caregiver" | "proxy-scope"
    | "language-pick" | "language-interpreter" | "language-confirm"
    | "access-pick" | "access-support" | "access-confirm"
    | "done";
  kind?: OpsKind;
  category?: string;
  safe?: boolean;
  detail?: string;
  patient?: string;
  language?: string;
  interpreter?: string;
  access?: string;
  support?: string;
  caregiver?: string;
  scope?: string;
  caregiverVerified?: boolean;
  recordId?: string;
  position?: number;
  doneText?: string;
  doneLineId?: string;
};

const VM_SAMPLE: Record<string, string> = {
  "Appointment message": "Please call me back about my appointment (sample message)",
  "Prescription or results message": "Please call me back about a prescription or results question (sample message)",
  "Billing message": "Please call me back about a bill (sample message)",
  "Other message": "Please call me back when you can (sample message)",
};
const COMPLAINT_SAMPLE: Record<string, string> = {
  "Service complaint": "Long wait and phone queue (sample detail)",
  "Care complaint": "Concern about care I received (sample detail)",
  "Safety complaint": "Safety concern at the clinic (sample detail)",
  "Positive feedback": "Staff were kind and helpful (sample detail)",
};
const consentFor = (s: OpsStore, patient: string) =>
  s.consents.find((c) => c.patient === patient && c.status === "active");
const consentStatusFor = (s: OpsStore, patient: string): string => {
  const c = s.consents.find((x) => x.patient === patient);
  return c ? c.status : "none";
};
const holdPosition = (s: OpsStore): number =>
  s.records.filter((r) => r.kind === "hold" && isOpen(r)).length + 1;

export function opsLine(o: OpsOverlay): { text: string; lineId: string } {
  switch (o.stage) {
    case "menu": return { text: OPS_MENU_LINE, lineId: "ops-menu" };
    case "hold-screen":
      return { text: "Before the queue: is this urgent? If you have urgent symptoms, please choose urgent and I'll give you the emergency guidance. The hold queue is only for non-urgent requests, simulated.", lineId: "tts:hold-screen" };
    case "hold-join": {
      const pos = o.position ?? 3;
      return { text: `The simulated queue has ${pos - 1} callers ahead of you, so you would be position ${pos}, about ${pos * 2} simulated minutes — this is a simulated queue, not a real hold. You never have to stay: you can ask for a callback when free, or leave a voicemail instead. What would you like?`, lineId: "tts:hold-join" };
    }
    case "hold-active":
      return { text: o.doneText ?? HOLD_DONE_LINE, lineId: o.doneLineId ?? "hold-done" };
    case "vm-category":
      return { text: VOICEMAIL_GREETING_LINE, lineId: "voicemail-greeting" };
    case "vm-safe":
      return { text: "When staff call back, is it safe to leave a detailed message, or should they only say the clinic called? Your choice is recorded and honoured, simulated.", lineId: "tts:vm-safe" };
    case "vm-message":
      return { text: "Choose the sample message summary for this simulated voicemail. No audio is recorded and no real voicemail box exists — please don't share real health information.", lineId: "tts:vm-message" };
    case "vm-confirm":
      return { text: o.doneText ?? "", lineId: "tts:vm-confirm" };
    case "mass":
      return { text: o.doneText ?? "", lineId: "tts:mass" };
    case "complaint-category":
      return { text: "I'm sorry you've had a difficult experience, and thank you for telling us. What kind of complaint or feedback is it? I'll ticket it for the manager queue — PIP doesn't judge complaints.", lineId: "tts:complaint-category" };
    case "complaint-safety":
      return { text: "Is anyone unsafe right now? If someone may be unsafe, choose that and I'll connect you to the urgent guidance and a human queue immediately, simulated.", lineId: "tts:complaint-safety" };
    case "complaint-detail":
      return { text: "Choose the sample detail that fits best. Please don't share real health information in this simulated demo.", lineId: "tts:complaint-detail" };
    case "complaint-confirm":
      return { text: o.doneText ?? "", lineId: "tts:complaint-confirm" };
    case "nonpatient-who":
      return { text: "No problem. I can't share patient information with non-patients, but I can take a message for the office. Who is calling, simulated?", lineId: "tts:nonpatient-who" };
    case "nonpatient-detail":
      return { text: o.doneText ?? "", lineId: "tts:nonpatient-detail" };
    case "proxy-who":
      return { text: "I can only share or change things for another person when recorded consent is on file. Otherwise I take a message for staff review. Who are you calling for, simulated?", lineId: "tts:proxy-who" };
    case "proxy-verify":
      return { text: PROXY_VERIFY_LINE, lineId: "proxy-verify" };
    case "proxy-request":
      return { text: o.doneText ?? "", lineId: o.doneLineId ?? "tts:proxy-request" };
    case "proxy-identity":
      return { text: "For that, please state your full name and your case reference. Please don't share a health-card number.", lineId: "clinical-identity-ask" };
    case "proxy-caregiver":
      return { text: "Who may call for you? Choose the synthetic sample caregiver — staff confirm consent with you before it becomes active, simulated.", lineId: "tts:proxy-caregiver" };
    case "proxy-scope":
      return { text: "What may they help with? Consent scope is honoured — appointment help never extends to results or records, which keep their own gates.", lineId: "tts:proxy-scope" };
    case "language-pick":
      return { text: "Which language do you prefer? PIP records the preference and staff book a human interpreter — PIP does not interpret. This is simulated.", lineId: "tts:language-pick" };
    case "language-interpreter":
      return { text: "Would you like staff to book a human interpreter for your visit, for callbacks too, or is this a preference only, simulated?", lineId: "tts:language-interpreter" };
    case "language-confirm":
      return { text: o.doneText ?? "", lineId: "tts:language-confirm" };
    case "access-pick":
      return { text: "Which accessibility preference should staff arrange? PIP records it as a staff task — PIP can't connect TTY or relay, or provide ASL, in this demo.", lineId: "tts:access-pick" };
    case "access-support":
      return { text: "Will a support person come with you? Staff note it so the visit is set up properly, simulated.", lineId: "tts:access-support" };
    case "access-confirm":
      return { text: o.doneText ?? "", lineId: "tts:access-confirm" };
    case "done":
      return { text: o.doneText ?? OPS_MENU_LINE, lineId: o.doneLineId ?? "tts:ops-done" };
  }
}

const ch = (label: string, reply: string, tag: string): Choice => ({ label, reply, tag });

export function opsChoices(o: OpsOverlay): Choice[] {
  const back = ch("Back to my call", "Back to my call, please.", "op-back");
  switch (o.stage) {
    case "menu":
      return [
        ch("Join the hold queue", "I'd like to join the hold queue.", "op-hold"),
        ch("Leave a voicemail", "I'd like to leave a voicemail.", "op-voicemail"),
        ch("Respond to a schedule-change offer", "I'm responding to a schedule-change offer.", "op-mass"),
        ch("Complaint or feedback", "I have a complaint or feedback.", "op-complaint"),
        ch("I'm not a patient", "I'm not a patient.", "op-nonpatient"),
        ch("Calling for someone else", "I'm calling for someone else.", "op-proxy"),
        ch("Language or interpreter", "I need language or interpreter help.", "op-language"),
        ch("Accessibility preferences", "I have accessibility preferences.", "op-access"),
        ch("I have urgent symptoms", "I have urgent symptoms.", "op-urgent"),
        back,
      ];
    case "hold-screen":
      return [
        ch("This is urgent", "This is urgent.", "op-urgent"),
        ch("Not urgent — show the queue", "Not urgent — show me the queue.", "op-hold-queue"),
        back,
      ];
    case "hold-join":
      return [
        ch("Join virtual hold", "Yes, join the virtual hold queue.", "op-hold-join"),
        ch("Call me back when free instead", "Call me back when free instead.", "op-hold-callback"),
        ch("Leave a voicemail instead", "I'll leave a voicemail instead.", "op-voicemail"),
        back,
      ];
    case "hold-active":
      return [
        ch("Keep holding", "I'll keep holding.", "op-hold-keep"),
        ch("Abandon hold — call me back", "I'll leave the queue — please call me back.", "op-hold-abandon"),
        ch("Leave a voicemail instead", "I'll leave a voicemail instead.", "op-hold-voicemail"),
        back,
      ];
    case "vm-category":
      return [
        ch("Appointment message", "An appointment message.", "op-vm-appt"),
        ch("Prescription or results message", "A prescription or results message.", "op-vm-clinical"),
        ch("Billing message", "A billing message.", "op-vm-billing"),
        ch("Other message", "Another kind of message.", "op-vm-other"),
        ch("This is urgent", "This is urgent.", "op-urgent"),
        back,
      ];
    case "vm-safe":
      return [
        ch("Safe to leave a detailed message", "It's safe to leave a detailed message.", "op-vm-safe-yes"),
        ch("Only say the clinic called", "Only say the clinic called.", "op-vm-safe-no"),
        back,
      ];
    case "vm-message":
      return [
        ch(VM_SAMPLE[o.category ?? "Other message"], "Use that sample message summary.", "op-vm-sample"),
        back,
      ];
    case "vm-confirm":
      return [
        ch("Leave this voicemail", "Yes, leave this voicemail.", "op-vm-send"),
        ch("Start again", "Let me start again.", "op-voicemail"),
        back,
      ];
    case "mass":
      return o.recordId
        ? [
            ch("Accept the offered time", "Yes, I'll take the offered time.", "op-mass-accept"),
            ch("Join the waitlist instead", "I'll join the waitlist instead.", "op-mass-waitlist"),
            ch("Request a callback about this", "Please call me back about this.", "op-mass-callback"),
            ch("Decline the offered time", "I'll decline the offered time.", "op-mass-decline"),
            back,
          ]
        : [back];
    case "complaint-category":
      return [
        ch("Service complaint", "A service complaint.", "op-comp-service"),
        ch("Care complaint", "A complaint about care.", "op-comp-care"),
        ch("Safety complaint", "A safety complaint.", "op-comp-safety"),
        ch("Positive feedback", "Positive feedback.", "op-comp-feedback"),
        back,
      ];
    case "complaint-safety":
      return [
        ch("Someone may be unsafe right now", "Someone may be unsafe right now.", "op-comp-unsafe"),
        ch("No one is unsafe right now", "No one is unsafe right now.", "op-comp-safe"),
        back,
      ];
    case "complaint-detail":
      return [
        ch(COMPLAINT_SAMPLE[o.category ?? "Service complaint"], "Use that sample detail.", "op-comp-sample"),
        back,
      ];
    case "complaint-confirm":
      return [
        ch("Send to the manager queue", "Yes, send it to the manager queue.", "op-comp-send"),
        ch("Start again", "Let me start again.", "op-complaint"),
        back,
      ];
    case "nonpatient-who":
      return [
        ch("Wrong number", "Sorry, wrong number.", "op-np-wrong"),
        ch("Vendor or delivery", "I'm a vendor with a delivery.", "op-np-vendor"),
        ch("Sales / solicitor", "I'm calling about a sales offer.", "op-np-solicitor"),
        ch("Insurer, lawyer or employer", "I'm calling from an insurer, law office or employer.", "op-np-insurer"),
        ch("Another clinic or lab", "I'm calling from another clinic or lab.", "op-np-clinic"),
        back,
      ];
    case "nonpatient-detail":
      return [
        ch(o.detail ?? "Take my message for the office", "Please take my message for the office.", "op-np-send"),
        back,
      ];
    case "proxy-who":
      return [
        ch("Calling for Maya Patel", "I'm calling for Maya Patel.", "op-proxy-maya"),
        ch("Calling for Sam Rivera", "I'm calling for Sam Rivera.", "op-proxy-sam"),
        ch("Calling for Grace Liu", "I'm calling for Grace Liu.", "op-proxy-grace"),
        ch("Record who may call for me", "I'd like to record who may call for me.", "op-proxy-capture"),
        back,
      ];
    case "proxy-verify": {
      const base = (o.caregiver ?? "the caregiver").replace(" (sample caregiver)", "");
      const code = o.detail ?? "";
      const other = base === "Alex Patel" ? "Jordan Lee" : "Alex Patel";
      return [
        ch(`I'm ${base}, caregiver code ${code}`, `I'm ${base}, caregiver code ${code}.`, "op-cg-match"),
        ch(`I'm ${other}, caregiver code ${code}`, `I'm ${other}, caregiver code ${code}.`, "op-cg-wrongname"),
        ch(`I'm ${base}, caregiver code 0000`, `I'm ${base}, caregiver code 0000.`, "op-cg-wrongcode"),
        ch("I don't know the caregiver code", "I don't know the caregiver code.", "op-cg-unknown"),
        back,
      ];
    }
    case "proxy-request":
      return o.category === "consent"
        ? [
            /* Scope honoured: messages-only consent offers no
               appointment-help chip. */
            ...(o.scope?.startsWith("Appointment")
              ? [ch(`Appointment help for ${o.patient}`, "Appointment help, please.", "op-proxy-appt")]
              : []),
            ch(`Leave a message for ${o.patient}`, "I'll leave a message.", "op-proxy-message"),
            back,
          ]
        : [
            ch(`Leave a message for staff review`, "I'll leave a message for staff review.", "op-proxy-message"),
            back,
          ];
    case "proxy-identity":
      return [
        ch("I'm Maya Patel, reference 1042", "I'm Maya Patel, reference 1042.", "op-id-maya"),
        ch("I'm Sam Rivera, reference 2077", "I'm Sam Rivera, reference 2077.", "op-id-sam"),
        ch("I don't know my reference", "I don't know my reference.", "op-id-unknown"),
        back,
      ];
    case "proxy-caregiver":
      return [
        ch("Alex Patel (sample caregiver)", "Alex Patel may call for me.", "op-care-alex"),
        ch("Jordan Lee (sample caregiver)", "Jordan Lee may call for me.", "op-care-jordan"),
        back,
      ];
    case "proxy-scope":
      return [
        ch("Appointment help and messages", "Appointment help and messages.", "op-scope-appt"),
        ch("Messages only", "Messages only.", "op-scope-messages"),
        back,
      ];
    case "language-pick":
      return [
        ch("French", "French, please.", "op-lang-french"),
        ch("Punjabi", "Punjabi, please.", "op-lang-punjabi"),
        ch("Mandarin", "Mandarin, please.", "op-lang-mandarin"),
        ch("Spanish", "Spanish, please.", "op-lang-spanish"),
        ch("Arabic", "Arabic, please.", "op-lang-arabic"),
        ch("Another language — staff to confirm", "Another language — staff can confirm.", "op-lang-other"),
        back,
      ];
    case "language-interpreter":
      return [
        ch("Book a human interpreter for my visit", "Book a human interpreter for my visit.", "op-int-visit"),
        ch("Interpreter for callbacks too", "An interpreter for callbacks too.", "op-int-callbacks"),
        ch("Preference only — no interpreter needed", "Preference only, no interpreter needed.", "op-int-none"),
        back,
      ];
    case "language-confirm":
      return [
        ch("Record my language preference", "Yes, record my language preference.", "op-lang-send"),
        ch("Start again", "Let me start again.", "op-language"),
        back,
      ];
    case "access-pick":
      return [
        ch("Large print", "Large print, please.", "op-acc-large"),
        ch("Plain language", "Plain language, please.", "op-acc-plain"),
        ch("TTY / relay note", "Please note TTY or relay.", "op-acc-tty"),
        ch("Support person with me", "A support person will be with me.", "op-acc-support"),
        ch("Quiet waiting area", "A quiet waiting area, please.", "op-acc-quiet"),
        back,
      ];
    case "access-support":
      return [
        ch("Support person will come with me", "A support person will come with me.", "op-sup-yes"),
        ch("No support person", "No support person.", "op-sup-no"),
        back,
      ];
    case "access-confirm":
      return [
        ch("Record my accessibility preference", "Yes, record my accessibility preference.", "op-acc-send"),
        ch("Start again", "Let me start again.", "op-access"),
        back,
      ];
    case "done":
      return [back];
  }
}

/* ---------- overlay hook (demo binds its call state) ------------- */
type OpsDeps = {
  scenario: Scenario;
  transcript: Turn[];
  setTranscript: (t: Turn[]) => void;
  voiceOn: boolean;
  paused: boolean;
  speakLine: (text: string, lineId: string) => void;
  stopListening: (reason: string) => void;
  clearHeard: () => void;
  setVoiceError: (e: string) => void;
  appendUtterance: (text: string, secs: number) => void;
  isIOS: () => boolean;
  onUrgent: (turns: Turn[]) => void;
  bumpTick: () => void;
};

export function useOpsOverlay() {
  const [overlay, setOverlay] = useState<OpsOverlay | null>(null);
  const depsRef = useRef<OpsDeps | null>(null);
  const getDeps = (): OpsDeps => depsRef.current as OpsDeps;
  const bind = (d: OpsDeps) => { depsRef.current = d; };

  const show = (o: OpsOverlay, turns: Turn[]) => {
    const d = getDeps();
    const line = opsLine(o);
    d.setTranscript([...turns, { who: "PIP", text: line.text }]);
    setOverlay(o);
    if (d.voiceOn && !d.paused) d.speakLine(line.text, line.lineId);
  };

  const open = () => {
    const d = getDeps();
    d.stopListening("operations-opened");
    show({ stage: "menu" }, d.transcript);
  };

  /* File a record + its own ticket (never the call ticket).
     Returns duplicate:<ticketId> when an open equivalent is
     already queued. Dedupe keys: hold per caller, voicemail /
     complaint / non-patient per caller+category, proxy / language /
     accessibility per patient+detail. */
  const fileIntake = (
    record: Omit<OpsRecord, "id" | "source">,
    ticket: Omit<Parameters<typeof newOpsTicket>[0],
      "kind" | "state" | "queue" | "detail" | "turnaround">,
    mutate?: (s: OpsStore) => void,
  ): { result: string; recordId?: string } => {
    const store = loadOps();
    const key = (r: Pick<OpsRecord, "kind" | "detail" | "category">) =>
      r.kind === "hold" ? "hold"
      : r.kind === "voicemail" || r.kind === "non-patient"
        ? r.category ?? r.detail
        : r.detail;
    const dup = store.records.find((r) =>
      r.kind === record.kind && r.patient === record.patient &&
      key(r) === key(record) && isOpen(r));
    if (dup) return { result: `duplicate:${dup.ticketId ?? ""}` };
    const rec: OpsRecord = {
      ...record, id: `ops-${++store.seq}`, source: "Filed on this call (simulated)",
    };
    const t = newOpsTicket({
      ...ticket, kind: rec.kind, state: rec.state, queue: rec.queue,
      detail: rec.detail, turnaround: rec.turnaround,
    });
    rec.ticketId = t.id;
    store.records.push(rec);
    mutate?.(store);
    saveOps(store);
    mergeWriteTickets([...loadTickets(), t]);
    getDeps().bumpTick();
    return { result: "filed", recordId: rec.id };
  };

  const choose = (c: Choice, v?: { heard: string; talkSecs: number }) => {
    const d = getDeps();
    if (!overlay) return;
    d.stopListening("operations-choice");
    const caller: Turn = {
      who: d.scenario.caller, text: c.reply,
      ...(v ? { heard: v.heard, talkSecs: v.talkSecs, matched: true, matchedLabel: c.label } : {}),
    };
    const withCaller = [...d.transcript, caller];
    const tag = c.tag ?? "";
    const done = (text: string, lineId: string) =>
      show({ stage: "done", doneText: text, doneLineId: lineId }, withCaller);
    const dupDone = (r: string, what: string) =>
      done(`That ${what} is already queued for staff${r.split(":")[1] ? ` as ticket ${r.split(":")[1]}` : ""} — no duplicate filed. This is simulated.`,
        "tts:ops-duplicate");
    const me = d.scenario.caller;

    if (tag === "op-back") { d.setTranscript(withCaller); setOverlay(null); return; }
    if (tag === "op-urgent") { setOverlay(null); d.onUrgent(withCaller); return; }
    if (tag === "op-hold") { show({ stage: "hold-screen", kind: "hold" }, withCaller); return; }
    if (tag === "op-voicemail") { show({ stage: "vm-category", kind: "voicemail" }, withCaller); return; }
    if (tag === "op-complaint") { show({ stage: "complaint-category", kind: "complaint" }, withCaller); return; }
    if (tag === "op-nonpatient") { show({ stage: "nonpatient-who", kind: "non-patient" }, withCaller); return; }
    if (tag === "op-proxy") { show({ stage: "proxy-who", kind: "proxy" }, withCaller); return; }
    if (tag === "op-language") { show({ stage: "language-pick", kind: "language" }, withCaller); return; }
    if (tag === "op-access") { show({ stage: "access-pick", kind: "accessibility" }, withCaller); return; }

    /* --- overflow hold --- */
    if (tag === "op-hold-queue") {
      show({ stage: "hold-join", kind: "hold", position: holdPosition(loadOps()) }, withCaller);
      return;
    }
    if (tag === "op-hold-join" || tag === "op-hold-callback") {
      const pos = overlay.position ?? holdPosition(loadOps());
      const join = tag === "op-hold-join";
      const detail = join
        ? `Virtual hold position ${pos} · about ${pos * 2} simulated minutes · callback-when-free promised if they leave (simulated)`
        : `Callback when free requested instead of holding · would-be position ${pos} held in staff queue (simulated)`;
      const state = join
        ? `In virtual hold — position ${pos} (simulated)`
        : "Callback when free requested — position held in staff queue (simulated)";
      const r = fileIntake(
        { kind: "hold", patient: me, detail, state, position: pos,
          queue: "Overflow queue — virtual hold",
          turnaround: "Callback when free if the caller leaves (simulated)" },
        { caller: me, need: "Virtual hold / callback when free",
          status: join ? "Open — in virtual hold" : "Open — callback when free requested",
          callback: "Callback when free (simulated) — promise kept in staff queue",
          outcome: "Simulated overflow queue — caller can leave any time; callback-when-free promise ticketed for staff (simulated)",
          event: ev(join ? "hold-joined" : "callback-when-free",
            join ? "Virtual hold joined (simulated)" : "Callback when free requested (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: HOLD_DONE_LINE }] },
      );
      if (r.result.startsWith("duplicate")) { dupDone(r.result, "hold queue place"); return; }
      if (join) {
        show({ stage: "hold-active", kind: "hold", recordId: r.recordId, position: pos,
          doneText: HOLD_DONE_LINE, doneLineId: "hold-done" }, withCaller);
      } else {
        done(`You're not holding — staff will call you back when free, and that promise is ticketed in the staff queue. This is a simulated queue, not a real hold.`,
          "tts:hold-callback-done");
      }
      return;
    }
    if (tag === "op-hold-keep" || tag === "op-hold-abandon" || tag === "op-hold-voicemail") {
      const store = loadOps();
      const rec = store.records.find((x) => x.id === overlay.recordId && isOpen(x))
        ?? store.records.find((x) => x.kind === "hold" && x.patient === me && isOpen(x));
      if (tag === "op-hold-keep") {
        const pos = rec?.position ?? overlay.position ?? 1;
        show({ ...overlay, stage: "hold-active",
          doneText: `You're still position ${pos} in the simulated virtual hold queue, about ${pos * 2} simulated minutes. You can leave any time and ask for a callback instead — you are never trapped here.`,
          doneLineId: "tts:hold-keep" }, withCaller);
        return;
      }
      if (rec) {
        const tickets = loadTickets();
        if (tag === "op-hold-abandon") {
          rec.state = "Hold abandoned — callback when free promised (simulated)";
          rec.detail = `${rec.detail} · Caller left the queue — callback when free promised`;
          patchTicket(tickets, rec.ticketId, {
            status: "Open — callback when free promised", needsHuman: true,
            opsState: rec.state, opsDetail: rec.detail,
            outcome: "Caller abandoned virtual hold — callback-when-free promise kept in staff queue (simulated)",
          }, ev("hold-abandoned", "Hold abandoned — callback when free promised (simulated)", rec.detail));
        } else {
          rec.closed = true;
          rec.state = "Hold left — voicemail instead (simulated)";
          patchTicket(tickets, rec.ticketId, {
            status: "Resolved", staffStatus: undefined, needsHuman: false,
            opsState: rec.state,
            outcome: "Caller left virtual hold to leave a voicemail instead — hold place released (simulated)",
          }, ev("hold-abandoned", "Hold left — voicemail instead (simulated)", rec.detail));
        }
        saveOps(store);
        mergeWriteTickets(tickets);
        d.bumpTick();
      }
      if (tag === "op-hold-abandon") {
        done("You've left the simulated queue — no problem. Staff will call you back when free; that callback promise stays ticketed in the staff queue. This is simulated.",
          "tts:hold-abandon-done");
      } else {
        show({ stage: "vm-category", kind: "voicemail" }, withCaller);
      }
      return;
    }

    /* --- voicemail --- */
    if (tag.startsWith("op-vm-") && ["op-vm-appt", "op-vm-clinical", "op-vm-billing", "op-vm-other"].includes(tag)) {
      const category = { "op-vm-appt": "Appointment message",
        "op-vm-clinical": "Prescription or results message",
        "op-vm-billing": "Billing message", "op-vm-other": "Other message" }[tag] ?? "Other message";
      show({ ...overlay, stage: "vm-safe", category }, withCaller);
      return;
    }
    if (tag === "op-vm-safe-yes" || tag === "op-vm-safe-no") {
      show({ ...overlay, stage: "vm-message", safe: tag === "op-vm-safe-yes" }, withCaller);
      return;
    }
    if (tag === "op-vm-sample") {
      const sample = VM_SAMPLE[overlay.category ?? "Other message"];
      const text = `Please check your simulated voicemail: ${overlay.category}; sample summary: ${sample}; ${overlay.safe ? "safe to leave a detailed message" : "only say the clinic called"}. Staff call back within 1 business day, simulated. Nothing is recorded on a real voicemail system. Shall I leave it?`;
      show({ ...overlay, stage: "vm-confirm", detail: sample, doneText: text }, withCaller);
      return;
    }
    if (tag === "op-vm-send") {
      const detail = `${overlay.category} · ${overlay.detail} · Safe to leave a detailed message: ${overlay.safe ? "yes" : "no — only say the clinic called"}`;
      const r = fileIntake(
        { kind: "voicemail", patient: me, detail, category: overlay.category,
          safeToLeave: !!overlay.safe, age: "just left (simulated)",
          state: "Voicemail waiting — callback promised (simulated)",
          queue: "Voicemail inbox",
          turnaround: "Callback within 1 business day (simulated)" },
        { caller: me, need: "Voicemail callback",
          status: "Open — voicemail waiting, callback promised",
          callback: "Voicemail callback within 1 business day (simulated)",
          outcome: "Simulated voicemail in the staff inbox with a callback promise — no real voicemail system, nothing disclosed (simulated)",
          event: ev("voicemail-left", "Voicemail left (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: VOICEMAIL_DONE_LINE }] },
      );
      if (r.result.startsWith("duplicate")) { dupDone(r.result, "voicemail"); return; }
      done(VOICEMAIL_DONE_LINE, "voicemail-done");
      return;
    }

    /* --- mass reschedule (in-call response) --- */
    if (tag === "op-mass") {
      const store = loadOps();
      const rec = store.records.find(
        (x) => x.kind === "mass-reschedule" && x.patient === me);
      if (!rec) {
        show({ stage: "mass", kind: "mass-reschedule",
          doneText: "There's no schedule-change offer for you in this simulated demo, and nothing of yours was cancelled. If your provider becomes unavailable, staff approve any change first and you always get a choice — rebook, waitlist or callback." },
          withCaller);
        return;
      }
      if (!store.batch.approved || rec.state.startsWith("Awaiting staff approval")) {
        show({ stage: "mass", kind: "mass-reschedule",
          doneText: `Your ${rec.original} appointment with ${store.batch.provider} may need to move, but staff haven't approved the schedule change yet, so no offer is out. Your appointment is not cancelled. Once staff approve, you'll be offered ${rec.offered}, the waitlist, or a callback — your choice, simulated.` },
          withCaller);
        return;
      }
      if (!rec.state.startsWith("Offer sent")) {
        show({ stage: "mass", kind: "mass-reschedule",
          doneText: `You've already responded to the schedule change: ${rec.state} Nobody was silently cancelled. This is simulated.` },
          withCaller);
        return;
      }
      show({ stage: "mass", kind: "mass-reschedule", recordId: rec.id,
        doneText: `${store.batch.provider} is unavailable for your ${rec.original} appointment, simulated. Staff approved the change and your appointment is not cancelled. You can accept ${rec.offered}, join the waitlist, request a callback, or decline the offered time — declining never cancels you without a staff callback. What would you like?` },
        withCaller);
      return;
    }
    if (tag.startsWith("op-mass-") && overlay.recordId) {
      const outcome = tag.replace("op-mass-", "") as MassOutcome;
      const store = loadOps();
      const tickets = loadTickets();
      const msg = respondMass(store, tickets, overlay.recordId, outcome);
      saveOps(store);
      mergeWriteTickets(tickets);
      d.bumpTick();
      done(`${msg} This is simulated — nobody was silently cancelled.`, "tts:mass-done");
      return;
    }

    /* --- complaints / feedback --- */
    if (tag.startsWith("op-comp-") && ["op-comp-service", "op-comp-care", "op-comp-safety", "op-comp-feedback"].includes(tag)) {
      const category = { "op-comp-service": "Service complaint",
        "op-comp-care": "Care complaint", "op-comp-safety": "Safety complaint",
        "op-comp-feedback": "Positive feedback" }[tag] ?? "Service complaint";
      show({ ...overlay, stage: category === "Safety complaint" ? "complaint-safety" : "complaint-detail",
        category }, withCaller);
      return;
    }
    if (tag === "op-comp-safe") {
      show({ ...overlay, stage: "complaint-detail" }, withCaller);
      return;
    }
    if (tag === "op-comp-unsafe") {
      const detail = "Safety complaint · Someone may be unsafe right now (sample detail) · Human immediately — no admission or liability wording used";
      fileIntake(
        { kind: "complaint", patient: me, detail, category: "Safety complaint",
          state: "Urgent safety complaint — human immediately, manager queue (simulated)",
          queue: "Manager queue — complaints",
          turnaround: "Human callback immediately (simulated)" },
        { caller: me, need: "Urgent safety complaint — manager queue",
          status: "Open — urgent safety complaint, human immediately",
          callback: "Human callback immediately (simulated)",
          outcome: "Urgent safety complaint routed to a human immediately — PIP made no admission and judged nothing (simulated)",
          priority: "Urgent",
          event: ev("complaint-filed", "Urgent safety complaint filed (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: "I'm connecting you to the urgent guidance now, simulated." }] },
      );
      setOverlay(null);
      d.onUrgent(withCaller);
      return;
    }
    if (tag === "op-comp-sample") {
      const sample = COMPLAINT_SAMPLE[overlay.category ?? "Service complaint"];
      const feedback = overlay.category === "Positive feedback";
      const text = feedback
        ? `Please check: positive feedback — ${sample}. I'll pass it to the manager queue with thanks; no callback is promised unless staff need one. Shall I send it, simulated?`
        : `Please check: ${overlay.category?.toLowerCase()} — ${sample}. I'm sorry you've had this experience. I'll ticket it for the manager queue with a callback within 2 business days, simulated. PIP doesn't judge complaints and no outcome is promised. You can also contact the College of Physicians and Surgeons of Ontario — staff can share how. Shall I send it?`;
      show({ ...overlay, stage: "complaint-confirm", detail: sample, doneText: text }, withCaller);
      return;
    }
    if (tag === "op-comp-send") {
      const feedback = overlay.category === "Positive feedback";
      const detail = `${overlay.category} · ${overlay.detail} · No admission or liability wording used · CPSO information given neutrally`;
      const r = fileIntake(
        { kind: "complaint", patient: me, detail, category: overlay.category,
          state: feedback
            ? "Feedback filed — manager queue (simulated)"
            : "Complaint filed — manager callback promised (simulated)",
          queue: feedback ? "Manager queue — feedback" : "Manager queue — complaints",
          turnaround: feedback
            ? "Manager review (simulated) — no callback promised"
            : "Manager callback within 2 business days (simulated)" },
        { caller: me, need: feedback ? "Positive feedback — manager queue" : "Complaint — manager queue",
          status: feedback ? "Open — feedback, manager queue" : "Open — complaint, manager callback promised",
          callback: feedback ? "No callback promised (simulated)" : "Manager callback within 2 business days (simulated)",
          outcome: "Empathetic intake ticketed for the manager queue — no admission or liability wording, PIP judged nothing, CPSO information given neutrally (simulated)",
          needsHuman: !feedback,
          event: ev("complaint-filed", feedback ? "Positive feedback filed (simulated)" : "Complaint filed (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: COMPLAINT_DONE_LINE }] },
      );
      if (r.result.startsWith("duplicate")) { dupDone(r.result, "complaint or feedback"); return; }
      done(COMPLAINT_DONE_LINE, "complaint-done");
      return;
    }

    /* --- non-patient callers --- */
    if (tag === "op-np-wrong") {
      const store = loadOps();
      store.records.push({
        id: `ops-${++store.seq}`, kind: "non-patient",
        patient: "Wrong-number caller (simulated)",
        detail: "Wrong number · Polite close — nothing disclosed, no ticket filed",
        state: "Wrong number — closed politely, nothing disclosed (simulated)",
        queue: "Non-patient messages — office",
        turnaround: "No follow-up (simulated)",
        source: "Filed on this call (simulated)", closed: true,
        category: "Wrong number",
      });
      saveOps(store);
      d.bumpTick();
      done("No problem at all — sorry to trouble you. This is a simulated clinic demo, and no patient information was shared. Goodbye.",
        "tts:nonpatient-wrong");
      return;
    }
    if (["op-np-vendor", "op-np-solicitor", "op-np-insurer", "op-np-clinic"].includes(tag)) {
      const map: Record<string, [string, string, string]> = {
        "op-np-vendor": ["Vendor or delivery", "Delivery for the office (sample message)",
          "I can take a message for the office — deliveries and service visits go to the office. I can't share patient information or transfer you in this simulated demo. Choose the sample message and I'll ticket it."],
        "op-np-solicitor": ["Sales / solicitor", "Sales offer (sample message)",
          "Thanks for calling. The clinic doesn't take sales calls on this line, and I can't share any information. I'll note the call for the office, simulated."],
        "op-np-insurer": ["Insurer, lawyer or employer", "Records request — consent gate (sample message)",
          "I can't confirm whether anyone is a patient here, or share any records, without the patient's signed consent. I'll ticket your request for staff privacy review — staff decide what, if anything, can be shared. This is simulated."],
        "op-np-clinic": ["Another clinic or lab", "Message for the care team (sample message)",
          "I can take a message for the care team. Staff verify circle-of-care before anything is shared — PIP shares nothing on this call. This is simulated."],
      };
      const [category, sample, line] = map[tag];
      show({ ...overlay, stage: "nonpatient-detail", category, detail: sample, doneText: line }, withCaller);
      return;
    }
    if (tag === "op-np-send") {
      const cat = overlay.category ?? "Vendor or delivery";
      const solicitor = cat === "Sales / solicitor";
      const detail = `${cat} · ${overlay.detail} · No patient information shared${cat === "Insurer, lawyer or employer" ? " · Consent gate — signed patient consent required, nothing confirmed" : ""}${cat === "Another clinic or lab" ? " · Staff verify circle-of-care before sharing" : ""}`;
      const queue = cat === "Insurer, lawyer or employer"
        ? "Privacy review — third-party requests"
        : cat === "Another clinic or lab"
          ? "Circle-of-care messages — staff verify"
          : "Non-patient messages — office";
      const state = solicitor
        ? "Solicitor declined politely — no information shared (simulated)"
        : cat === "Insurer, lawyer or employer"
          ? "Third-party request — staff privacy review, consent gate (simulated)"
          : cat === "Another clinic or lab"
            ? "Circle-of-care message taken — staff verify (simulated)"
            : "Non-patient message taken — office to follow up (simulated)";
      const callerName = cat === "Vendor or delivery" ? "Vendor caller (simulated)"
        : solicitor ? "Solicitor caller (simulated)"
        : cat === "Another clinic or lab" ? "Other clinic/lab caller (simulated)"
        : "Insurer/lawyer/employer caller (simulated)";
      const r = fileIntake(
        { kind: "non-patient", patient: callerName, detail, category: cat,
          state, queue, closed: solicitor,
          turnaround: solicitor ? "No follow-up promised (simulated)"
            : "Staff follow-up within 2 business days (simulated)" },
        { caller: callerName, need: "Non-patient caller message",
          status: solicitor ? "Resolved" : "Open — non-patient message",
          callback: solicitor ? "No callback promised (simulated)" : "Staff follow-up (simulated)",
          outcome: "Non-patient caller handled with no patient information shared — consent gate / circle-of-care verification by staff where it applies (simulated)",
          needsHuman: !solicitor,
          event: ev("nonpatient-message", "Non-patient message taken (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: NONPATIENT_DONE_LINE }] },
      );
      if (r.result.startsWith("duplicate")) { dupDone(r.result, "non-patient message"); return; }
      done(solicitor
        ? "Thanks for calling — the clinic doesn't take sales calls on this line. No information was shared. This is simulated."
        : NONPATIENT_DONE_LINE,
        solicitor ? "tts:nonpatient-solicitor" : "nonpatient-done");
      return;
    }

    /* --- caregiver / proxy --- */
    if (["op-proxy-maya", "op-proxy-sam", "op-proxy-grace"].includes(tag)) {
      const patient = tag === "op-proxy-maya" ? "Maya Patel"
        : tag === "op-proxy-sam" ? "Sam Rivera" : "Grace Liu";
      const store = loadOps();
      const consent = consentFor(store, patient);
      if (consent) {
        /* Phase 14 D1: verify the caller IS the named caregiver
           (stated name + synthetic caregiver code) before any
           appointment help is offered. */
        show({ ...overlay, stage: "proxy-verify", patient, category: "consent",
          caregiver: consent.caregiver, scope: consent.scope,
          detail: consent.caregiverCode ?? "" }, withCaller);
      } else {
        const status = consentStatusFor(store, patient);
        show({ ...overlay, stage: "proxy-request", patient, category: status,
          doneText: status === "revoked"
            ? `Consent for ${patient} was revoked, and that revocation is honoured — I can't share or change anything for them. I can take a message for staff review instead. This is simulated.`
            : PROXY_NO_CONSENT_LINE,
          doneLineId: status === "revoked" ? "tts:proxy-revoked" : "proxy-no-consent" }, withCaller);
      }
      return;
    }
    if (tag.startsWith("op-cg-")) {
      const patient = overlay.patient ?? me;
      const store = loadOps();
      const consent = consentFor(store, patient);
      const base = (consent?.caregiver ?? overlay.caregiver ?? "")
        .replace(" (sample caregiver)", "");
      const statedName = tag === "op-cg-wrongname"
        ? (base === "Alex Patel" ? "Jordan Lee" : "Alex Patel") : base;
      const statedCode = tag === "op-cg-match" || tag === "op-cg-wrongname"
        ? (consent?.caregiverCode ?? "") : tag === "op-cg-wrongcode" ? "0000" : "";
      const verified = !!consent && statedName === base &&
        !!consent.caregiverCode && statedCode === consent.caregiverCode;
      if (verified && consent) {
        show({ ...overlay, stage: "proxy-request", category: "consent",
          caregiverVerified: true,
          doneText: `Thank you — caregiver identity verified. Recorded consent is on file for ${consent.caregiver} to help ${patient} with: ${consent.scope.toLowerCase()}. That scope is honoured — it doesn't extend to results or records, which keep their own gates. What would you like, simulated?`,
          doneLineId: "tts:proxy-consent" }, withCaller);
      } else {
        show({ ...overlay, stage: "proxy-request", category: "unverified",
          caregiverVerified: false,
          doneText: `I couldn't verify you as the named caregiver for ${patient}, so I can't share or change anything for them. I can take a message for staff review instead — staff check the consent record. This is simulated.`,
          doneLineId: "tts:proxy-unverified" }, withCaller);
      }
      return;
    }
    if (tag === "op-proxy-appt" || tag === "op-proxy-message") {
      const patient = overlay.patient ?? me;
      const consent = overlay.category === "consent";
      const appt = tag === "op-proxy-appt";
      const detail = consent
        ? `Caregiver ${appt ? "appointment help" : "message"} for ${patient} · Recorded consent on file, scope honoured · Caregiver identity verified — stated name matched the named caregiver and the synthetic caregiver code matched · No clinical disclosure`
        : `Caregiver message for ${patient} · ${overlay.category === "revoked" ? "Consent revoked — honoured" : overlay.category === "unverified" ? "Caregiver identity not verified — stated name/code did not match the consent record" : "No consent on file"} — message-taking only, nothing disclosed or changed`;
      const r = fileIntake(
        { kind: "proxy", patient, detail, category: overlay.category,
          state: consent
            ? "Caregiver request — consent on file, staff to action (simulated)"
            : overlay.category === "unverified"
              ? "Message taken only — caregiver identity not verified, staff review (simulated)"
              : "Message taken only — no consent on file, staff review (simulated)",
          queue: consent ? "Caregiver / proxy — consent on file" : "Caregiver / proxy — staff review",
          turnaround: "Staff review within 1 business day (simulated)" },
        { caller: me, need: "Caregiver / proxy request",
          status: "Open — caregiver/proxy, staff review",
          callback: "Staff review within 1 business day (simulated)",
          outcome: consent
            ? "Caregiver request taken under recorded consent with scope honoured and caregiver identity verified — no clinical disclosure (simulated)"
            : "Message-taking only — consent/identity gate not passed, nothing disclosed or changed for another person (simulated)",
          event: ev("proxy-message", consent ? "Caregiver request under consent (simulated)" : "Proxy message taken only (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: "Ticketed for staff, simulated." }] },
      );
      if (r.result.startsWith("duplicate")) { dupDone(r.result, "caregiver message"); return; }
      done(consent
        ? `Ticketed for staff under the recorded consent for ${patient}, scope honoured. Staff action it — PIP shared no clinical information. This is simulated.`
        : `Message taken for staff review. Nothing was shared or changed for ${patient} — the consent and caregiver-identity gate was not passed. This is simulated.`,
        "tts:proxy-done");
      return;
    }
    if (tag === "op-proxy-capture") {
      show({ ...overlay, stage: "proxy-identity", kind: "proxy" }, withCaller);
      return;
    }
    if (tag.startsWith("op-id-")) {
      const stated = tag === "op-id-maya" ? ["Maya Patel", "1042"]
        : tag === "op-id-sam" ? ["Sam Rivera", "2077"] : [me, ""];
      const rec = verifyIdentity(stated[0], stated[1]);
      const verified = !!rec && rec.name === me;
      if (!verified) {
        const detail = "Consent capture — identity not verified; nothing recorded, nothing disclosed (simulated)";
        fileIntake(
          { kind: "proxy", patient: me, detail, category: "identity-failed",
            state: "Identity not verified — callback to number on file (simulated)",
            queue: "Caregiver / proxy — staff review",
            turnaround: "Callback within 1 business day (simulated)" },
          { caller: me, need: "Caregiver / proxy consent capture",
            status: "Open — identity not verified, callback to number on file",
            callback: "Callback to the number on file (simulated)",
            outcome: "No consent recorded and nothing disclosed — identity not verified (simulated)",
            identityState: "failed",
            event: ev("proxy-message", "Identity not verified — consent not recorded (simulated)", detail),
            transcript: [...withCaller, { who: "PIP", text: PROXY_NO_CONSENT_LINE }] },
        );
        done("I couldn't verify those details, so I haven't recorded any consent. I've ticketed a callback to the number on file instead. This is simulated.",
          "tts:proxy-identity-failed");
        return;
      }
      show({ ...overlay, stage: "proxy-caregiver", patient: me }, withCaller);
      return;
    }
    if (tag === "op-care-alex" || tag === "op-care-jordan") {
      show({ ...overlay, stage: "proxy-scope",
        caregiver: tag === "op-care-alex" ? "Alex Patel (sample caregiver)" : "Jordan Lee (sample caregiver)" },
        withCaller);
      return;
    }
    if (tag === "op-scope-appt" || tag === "op-scope-messages") {
      const scope = tag === "op-scope-appt" ? "Appointment help and messages" : "Messages only";
      const store = loadOps();
      const existing = store.consents.find((x) =>
        x.patient === me && x.caregiver === overlay.caregiver && x.status !== "revoked");
      if (existing) {
        done(`Consent for ${overlay.caregiver} is already ${existing.status === "active" ? "on file" : "pending staff confirmation"} for you — no duplicate recorded. This is simulated.`,
          "tts:consent-duplicate");
        return;
      }
      const caregiverCode = overlay.caregiver?.startsWith("Alex") ? "4417" : "5528";
      const detail = `Consent capture for ${me} · Caregiver: ${overlay.caregiver} · Scope: ${scope} · Synthetic caregiver code ${caregiverCode} (sample — the caregiver states it with their name) · Pending staff confirmation with the patient`;
      const r = fileIntake(
        { kind: "proxy", patient: me, detail, category: "consent-capture",
          state: "Consent capture — staff confirmation pending (simulated)",
          queue: "Consent records — staff confirm",
          turnaround: "Staff confirm with the patient within 2 business days (simulated)" },
        { caller: me, need: "Caregiver / proxy consent capture",
          status: "Open — consent capture, staff confirmation pending",
          callback: "Staff confirm consent with the patient (simulated)",
          outcome: "Consent captured after identity check — not active until staff confirm with the patient (simulated)",
          identityState: "verified",
          event: ev("consent-recorded", "Consent captured — staff confirmation pending (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: "Consent captured for staff confirmation, simulated." }] },
        (s) => {
          s.consents.push({
            id: `consent-${++s.seq}`, patient: me,
            caregiver: overlay.caregiver ?? "Sample caregiver",
            scope, status: "pending", source: "Captured on this call (simulated)",
            caregiverCode,
          });
        },
      );
      if (r.result.startsWith("duplicate")) { dupDone(r.result, "consent capture"); return; }
      done(`Consent captured for ${overlay.caregiver}, scope: ${scope.toLowerCase()}. Their synthetic caregiver code is ${caregiverCode} — they state it with their name when they call. It becomes active only after staff confirm with you — until then, message-taking only. This is simulated.`,
        "tts:consent-captured");
      return;
    }

    /* --- language / interpreter --- */
    if (tag.startsWith("op-lang-") && tag !== "op-lang-send") {
      const language = { "op-lang-french": "French", "op-lang-punjabi": "Punjabi",
        "op-lang-mandarin": "Mandarin", "op-lang-spanish": "Spanish",
        "op-lang-arabic": "Arabic",
        "op-lang-other": "Another language — staff to confirm" }[tag] ?? "French";
      show({ ...overlay, stage: "language-interpreter", language }, withCaller);
      return;
    }
    if (tag.startsWith("op-int-")) {
      const interpreter = tag === "op-int-visit"
        ? "Book a human interpreter for my visit"
        : tag === "op-int-callbacks"
          ? "Interpreter for callbacks too"
          : "Preference only — no interpreter needed";
      const text = `Please check: language preference ${overlay.language}; ${interpreter.toLowerCase()}. PIP does not interpret — staff book a human interpreter as a simulated task, and the preference stays on file. Shall I record it?`;
      show({ ...overlay, stage: "language-confirm", interpreter, doneText: text }, withCaller);
      return;
    }
    if (tag === "op-lang-send") {
      const booking = overlay.interpreter !== "Preference only — no interpreter needed";
      const detail = `Language preference: ${overlay.language} · ${overlay.interpreter} · PIP does not interpret`;
      const r = fileIntake(
        { kind: "language", patient: me, detail, category: overlay.language,
          state: booking
            ? "Interpreter booking task — staff book a human interpreter (simulated)"
            : "Language preference recorded — staff to note (simulated)",
          queue: "Language & interpreter booking",
          turnaround: "Staff book before the visit (simulated)" },
        { caller: me, need: "Language / interpreter preference",
          status: "Open — language/interpreter task",
          callback: "Staff book a human interpreter (simulated)",
          outcome: "Language preference recorded; human interpreter booking is a staff task — PIP does not interpret (simulated)",
          event: ev("language-preference", "Language preference recorded (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: LANGUAGE_DONE_LINE }] },
        (s) => {
          const pref = s.preferences.find((x) => x.patient === me);
          if (pref) { pref.language = overlay.language; pref.interpreter = overlay.interpreter; }
          else s.preferences.push({ patient: me, language: overlay.language, interpreter: overlay.interpreter });
        },
      );
      if (r.result.startsWith("duplicate")) { dupDone(r.result, "language preference"); return; }
      done(LANGUAGE_DONE_LINE, "language-done");
      return;
    }

    /* --- accessibility --- */
    if (tag.startsWith("op-acc-") && tag !== "op-acc-send") {
      const access = { "op-acc-large": "Large print", "op-acc-plain": "Plain language",
        "op-acc-tty": "TTY / relay note", "op-acc-support": "Support person with me",
        "op-acc-quiet": "Quiet waiting area" }[tag] ?? "Large print";
      if (access === "Support person with me") {
        const text = `Please check: accessibility preference — support person with me. Staff note it and set up the visit, simulated. PIP can't connect TTY or relay, or provide ASL, in this demo. Shall I record it?`;
        show({ ...overlay, stage: "access-confirm", access,
          support: "Support person will come with me", doneText: text }, withCaller);
      } else {
        show({ ...overlay, stage: "access-support", access }, withCaller);
      }
      return;
    }
    if (tag === "op-sup-yes" || tag === "op-sup-no") {
      const support = tag === "op-sup-yes"
        ? "Support person will come with me" : "No support person";
      const text = `Please check: accessibility preference — ${overlay.access?.toLowerCase()}; ${support.toLowerCase()}. Staff arrange the format or support as a simulated task, and the preference stays on file. PIP can't connect TTY or relay, or provide ASL, in this demo. Shall I record it?`;
      show({ ...overlay, stage: "access-confirm", support, doneText: text }, withCaller);
      return;
    }
    if (tag === "op-acc-send") {
      const detail = `Accessibility preference: ${overlay.access} · ${overlay.support} · Staff arrange the format/support (simulated)`;
      const r = fileIntake(
        { kind: "accessibility", patient: me, detail, category: overlay.access,
          state: "Format/support request — staff to arrange (simulated)",
          queue: "Accessibility preferences",
          turnaround: "Staff arrange before the visit (simulated)" },
        { caller: me, need: "Accessibility preference",
          status: "Open — accessibility format/support task",
          callback: "Staff arrange format/support (simulated)",
          outcome: "Accessibility preference recorded as a staff task — PIP provides no TTY/relay/ASL service (simulated)",
          event: ev("accessibility-preference", "Accessibility preference recorded (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: ACCESSIBILITY_DONE_LINE }] },
        (s) => {
          const pref = s.preferences.find((x) => x.patient === me);
          if (pref) { pref.accessibility = overlay.access; pref.supportPerson = overlay.support; }
          else s.preferences.push({ patient: me, accessibility: overlay.access, supportPerson: overlay.support });
        },
      );
      if (r.result.startsWith("duplicate")) { dupDone(r.result, "accessibility preference"); return; }
      done(ACCESSIBILITY_DONE_LINE, "accessibility-done");
      return;
    }
  };

  /* Voice inside the overlay: exact chip text only (frozen
     whitelist); urgent keywords interrupt to the safety front door. */
  const handleVoice = (f: { text: string; talkSecs: number }): boolean => {
    const d = getDeps();
    if (!overlay) return false;
    const intent = safetyIntentForVoice(f.text);
    if (intent?.kind === "urgent") {
      d.clearHeard(); d.stopListening("matched"); setOverlay(null);
      d.onUrgent([...d.transcript, {
        who: d.scenario.caller, text: f.text, heard: f.text,
        talkSecs: f.talkSecs, matched: true, matchedLabel: "This is urgent",
      }]);
      return true;
    }
    const m = matchSpeechToChoice(f.text, opsChoices(overlay));
    if (m) {
      d.clearHeard(); d.stopListening("matched");
      choose(m, { heard: f.text, talkSecs: f.talkSecs });
    } else {
      d.setVoiceError(`Heard "${f.text}" — that didn't match any reply. Try again, or tap a reply.`);
      d.appendUtterance(f.text, f.talkSecs);
      if (d.isIOS()) d.stopListening("no-match-ios-end");
    }
    return true;
  };

  return { overlay, open, choose, handleVoice, bind, reset: () => setOverlay(null) };
}


/* Section UI lives in app/operations-board.tsx (split before
   growing past the per-file deploy cap). */
export { isOpen as isOpsOpen, ev as opsEvent, ensureTicket as ensureOpsTicket, patchTicket as patchOpsTicket };
