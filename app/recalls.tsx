"use client";

/* ---------- Phase 14: recalls, check-in/out ----------------------
   Recall campaigns (due/overdue preventive-care list, simulated
   outreach, book/decline/completed-elsewhere/opt-out), check-in
   (arrival, identity confirm, forms/fees flags, waiting-room
   status) and check-out (follow-up booking offer, generic
   instructions summary, fee/receipt routing). This module owns
   the front-desk store, its transitions and the in-call overlay;
   app/recalls-board.tsx renders the staff queues; app/demo.tsx
   owns call state. See docs/PHASE14.md.
   HARD BOUNDARIES: simulated outreach only — no real SMS/email/
   calls, labelled; recall reasons are generic preventive-care
   categories, no diagnosis/results disclosure ("you're due for a
   routine preventive visit" style, clinician determines what's
   needed); opt-out honoured immediately and permanently in the
   demo store; check-in never confirms clinical details to an
   unverified person; fees only from the settings schedule,
   payment routed to staff (no card fields); check-out
   instructions generic + "as your clinician directed" framing,
   no clinical advice. No approval/disclosure/advice anywhere;
   urgent -> Phase 9. Synthetic data only. */

import { useRef, useState } from "react";

import {
  allocTicketNumber,
  appendTimeline,
  loadTickets,
  mergeWriteTickets,
  type BusinessProfile,
  type FrontDeskSummary,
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

export const FRONT_STORE_KEY = "pip-frontdesk-v1";

/* Fixed spoken lines — recordings say exactly this (Kokoro x3,
   scripts/gen-voices-phase14.py). Dynamic lines (identity, due
   wording, forms/fee flags, follow-up offer, instructions,
   confirm summaries) use tts: exact text. */
export const FRONT_MENU_LINE =
  "I can help with recall visits, checking in, and checking out. Nothing here sends a real message or takes payment. This is simulated.";
export const RECALL_DONE_LINE =
  "Thank you. Your recall response is ticketed for staff. No real message was sent, and your clinician decides what care is needed. This is simulated.";
export const RECALL_OPTOUT_LINE =
  "You're opted out of recall contact in this demo, permanently. We won't send recall outreach again. This doesn't affect your appointments or care. This is simulated.";
export const CHECKIN_DONE_LINE =
  "You're checked in, simulated. Please take a seat — staff will call your name. If you feel urgently unwell while waiting, tell staff or call 911.";
export const CHECKOUT_DONE_LINE =
  "Check-out is ticketed for staff, simulated. Follow your clinician's instructions, and contact the clinic if you have questions. No payment was taken here.";

export type FrontKind = "recall" | "check-in" | "check-out";

export type FrontRecord = {
  id: string;
  kind: FrontKind;
  patient: string;
  detail: string;
  state: string;
  queue: string;
  turnaround: string;
  source: string;
  ticketId?: string;
  closed?: boolean;
  category?: string;
  due?: string;
  formsOutstanding?: boolean;
  feeFlag?: "form" | "uninsured" | null;
  slot?: string;
  followUp?: string;
};

export type FrontStore = {
  records: FrontRecord[];
  /* Permanent recall opt-out list (demo store). Once a name is
     here, no recall outreach can ever be sent to them. */
  optOuts: string[];
  seq: number;
  /* D-W3 fail-safe: set when the stored opt-out list was corrupt
     (wrong-typed / missing / entries lost), so its completeness
     cannot be trusted. While set, ALL simulated recall outreach
     is paused pending staff review of the opt-out list — nobody
     is silently re-contacted. Staff clear it from the board
     after review; patient-initiated responses/opt-outs still
     work. Absent on a healthy store. */
  outreachPaused?: boolean;
};

const seed = (
  id: string, kind: FrontKind, patient: string, detail: string,
  state: string, queue: string, turnaround: string,
  extra?: Partial<FrontRecord>,
): FrontRecord => ({
  id, kind, patient, detail, state, queue, turnaround,
  source: "Sample seed (synthetic)", ...extra,
});

const RECALL_QUEUE = "Recall campaign — preventive care";
const RECALL_TURN = "Staff review responses within 2 business days (simulated)";

export function seedFront(): FrontStore {
  return {
    seq: 100,
    optOuts: ["Tom Becker"],
    records: [
      seed("front-recall-maya", "recall", "Maya Patel",
        "Annual preventive check-up · Due this month (simulated) · Generic preventive-care category — clinician determines what's needed",
        "Recall due — awaiting simulated outreach (simulated)",
        RECALL_QUEUE, RECALL_TURN,
        { category: "Annual preventive check-up", due: "Due this month (simulated)" }),
      seed("front-recall-sam", "recall", "Sam Rivera",
        "Annual preventive check-up · Overdue by a simulated 2 months · Generic preventive-care category — clinician determines what's needed",
        "Recall due — awaiting simulated outreach (simulated)",
        RECALL_QUEUE, RECALL_TURN,
        { category: "Annual preventive check-up", due: "Overdue by a simulated 2 months" }),
      seed("front-recall-grace", "recall", "Grace Liu",
        "Routine preventive screening visit · Overdue by a simulated 1 month · Generic preventive-care category — clinician determines what's needed",
        "Recall due — awaiting simulated outreach (simulated)",
        RECALL_QUEUE, RECALL_TURN,
        { category: "Routine preventive screening visit", due: "Overdue by a simulated 1 month" }),
      seed("front-recall-nadia", "recall", "Nadia Hassan",
        "Immunization review visit · Due this month (simulated) · Generic preventive-care category — clinician determines what's needed",
        "Recall due — awaiting simulated outreach (simulated)",
        RECALL_QUEUE, RECALL_TURN,
        { category: "Immunization review visit", due: "Due this month (simulated)" }),
      seed("front-recall-tom", "recall", "Tom Becker",
        "Routine follow-up visit · Opted out of recall contact — permanent in this demo store, no further outreach",
        "Opted out of recall contact — no further outreach (simulated)",
        RECALL_QUEUE, "No further recall contact (simulated)",
        { category: "Routine follow-up visit", due: "Opted out (simulated)", closed: true }),
      seed("front-recall-elena", "recall", "Elena Petrova",
        "Annual preventive check-up · Completed elsewhere (sample response) — staff update the record",
        "Recall completed elsewhere — closed (simulated)",
        RECALL_QUEUE, RECALL_TURN,
        { category: "Annual preventive check-up", due: "Completed elsewhere (simulated)", closed: true }),
      seed("front-checkin-maya", "check-in", "Maya Patel",
        "Expected today (simulated visit) · Forms outstanding · Sample form-fee flag — staff confirm amount from settings schedule",
        "Expected today — not yet checked in (simulated)",
        "Front desk — check-in", "Staff check in on arrival (simulated)",
        { formsOutstanding: true, feeFlag: "form" }),
      seed("front-checkin-sam", "check-in", "Sam Rivera",
        "Expected today (simulated visit) · Forms complete · No fee flag",
        "Expected today — not yet checked in (simulated)",
        "Front desk — check-in", "Staff check in on arrival (simulated)",
        { formsOutstanding: false, feeFlag: null }),
      seed("front-checkin-chris", "check-in", "Chris Novak",
        "Checked in (simulated) · Forms complete · No fee flag · Waiting room",
        "Checked in — in the waiting room (simulated)",
        "Front desk — waiting room", "Staff call the patient in (simulated)",
        { formsOutstanding: false, feeFlag: null }),
      seed("front-checkin-ruth", "check-in", "Ruth Adler",
        "Checked in (simulated) · Forms outstanding · No fee flag · Waiting room",
        "Checked in — in the waiting room (simulated)",
        "Front desk — waiting room", "Staff call the patient in (simulated)",
        { formsOutstanding: true, feeFlag: null }),
      seed("front-checkout-maya", "check-out", "Maya Patel",
        "Ready for check-out (simulated visit) · Follow-up booking offer · Sample fee/receipt flag — staff confirm amount from settings schedule, payment routed to staff",
        "Ready for check-out (simulated)",
        "Front desk — check-out", "Staff complete check-out at the desk (simulated)",
        { feeFlag: "form" }),
      seed("front-checkout-sam", "check-out", "Sam Rivera",
        "Ready for check-out (simulated visit) · Follow-up booking offer · No fee flag — staff confirm at the desk",
        "Ready for check-out (simulated)",
        "Front desk — check-out", "Staff complete check-out at the desk (simulated)",
        { feeFlag: null }),
      seed("front-checkout-nadia", "check-out", "Nadia Hassan",
        "Ready for check-out (simulated visit) · Follow-up booking offer · Sample uninsured-visit fee flag — staff confirm amount from settings schedule, payment routed to staff",
        "Ready for check-out (simulated)",
        "Front desk — check-out", "Staff complete check-out at the desk (simulated)",
        { feeFlag: "uninsured" }),
    ],
  };
}

/* D-C1: validate every stored record on load — incomplete
   records are dropped (no recall/check-in state is fabricated),
   wrong-typed optional fields stripped (an unknown feeFlag never
   becomes a fee), valid records untouched. D-W4: duplicate
   record ids collapse to the last copy.
   D-W3 fail-safe opt-outs: seed opt-outs load only on a genuine
   first visit (store absent). In a present store, recoverable
   names are always preserved (array entries; a bare string or
   object values when wrong-typed; the seed name; anyone whose
   record already says opted out). If the list was wrong-typed,
   missing, or entries were lost, completeness cannot be proven,
   so outreachPaused is set: all simulated outreach is refused
   with a staff-review note until staff review and resume it
   from the board — a permanent opt-out is never silently
   re-contacted. A previously saved pause survives reloads. */
export function loadFront(): FrontStore {
  try {
    const raw = storageGet(FRONT_STORE_KEY);
    /* D-W6: seed ONLY when the key is absent (genuine first visit).
       A present-but-empty "" is corruption, not a first visit — it
       falls through to the parse failure below (outreach paused). */
    if (raw === null) return seedFront();
    const seed = seedFront();
    let p: unknown;
    try {
      p = JSON.parse(raw);
    } catch {
      return { ...seed, outreachPaused: true };
    }
    if (!isRecord(p)) return { ...seed, outreachPaused: true };
    const records = Array.isArray(p.records)
      ? dedupeById(cleanList<FrontRecord>(p.records, (x) =>
          cleanRecord<FrontRecord>(x,
            ["id", "patient", "detail", "state", "queue", "turnaround", "source"],
            { ticketId: "string", category: "string", due: "string",
              slot: "string", followUp: "string", closed: "boolean",
              formsOutstanding: "boolean",
              feeFlag: ["form", "uninsured", null] },
            { kind: ["recall", "check-in", "check-out"] })))
      : seed.records;
    const names = new Set<string>();
    let corrupt = p.outreachPaused === true;
    if (Array.isArray(p.optOuts)) {
      for (const v of p.optOuts) {
        if (typeof v === "string" && v.trim()) names.add(v);
        /* D-W6: any non-string or blank entry (null, "", whitespace,
           number, object) is a lost opt-out name — completeness
           cannot be proven, so outreach pauses. */
        else corrupt = true;
      }
    } else {
      corrupt = true;
      if (typeof p.optOuts === "string" && p.optOuts.trim())
        names.add(p.optOuts.trim());
      else if (isRecord(p.optOuts))
        for (const v of Object.values(p.optOuts))
          if (typeof v === "string" && v.trim()) names.add(v);
      for (const n of seed.optOuts) names.add(n);
      for (const r of records)
        if (r.state.startsWith("Opted out")
            || r.detail.includes("Opted out of recall contact — permanent"))
          names.add(r.patient);
    }
    noteIgnored("the front-desk store",
      (Array.isArray(p.records) ? p.records.length - records.length : 0));
    return {
      records, optOuts: [...names],
      seq: safeSeq(p.seq, records.map((r) => r.id)),
      ...(corrupt ? { outreachPaused: true } : {}),
    };
  } catch {
    return { ...seedFront(), outreachPaused: true };
  }
}
export function saveFront(store: FrontStore): void {
  try {
    storageSet(FRONT_STORE_KEY, JSON.stringify(store));
  } catch { /* D-C2: in-memory state still updates */ noteSaveFailed(); }
}
export function clearFrontStore(): void {
  try { storageRemove(FRONT_STORE_KEY); } catch { /* nothing to clear */ }
}

const OPEN_STATE =
  /^(Recall due|Simulated outreach sent|Expected today|Checked in|Ready for check-out|Check-out recorded)/;
export const isFrontOpen = (r: FrontRecord): boolean =>
  !r.closed && OPEN_STATE.test(r.state);

export function frontSummary(store: FrontStore): FrontDeskSummary {
  const rec = store.records.filter((r) => r.kind === "recall");
  return {
    recallsDue: rec.filter((r) => r.state.startsWith("Recall due")).length,
    recallsAwaiting: rec.filter((r) => r.state.startsWith("Simulated outreach sent")).length,
    optedOut: store.optOuts.length,
    checkIns: store.records.filter((r) => r.kind === "check-in" && isFrontOpen(r)).length,
    waiting: store.records.filter((r) =>
      r.kind === "check-in" && r.state.startsWith("Checked in")).length,
    checkOuts: store.records.filter((r) => r.kind === "check-out" && isFrontOpen(r)).length,
  };
}

/* Generic inbox "Mark resolved" closes the linked open front-desk
   record too (Phase 12 N1 pattern), so queue counts stay
   consistent. Housekeeping only — it never records a recall
   response or opt-out, checks anyone in, books a follow-up, or
   takes/issues payment. An opt-out is never undone by it. */
export function closeFrontForTicket(ticketId: string): string | null {
  const store = loadFront();
  const r = store.records.find((x) => x.ticketId === ticketId && isFrontOpen(x));
  if (!r) return null;
  r.closed = true;
  r.state = "Closed by staff from inbox — no recall response/opt-out, check-in, follow-up booking or payment made by PIP (simulated)";
  saveFront(store);
  return r.state;
}

/* Fees only from the settings schedule (Business profile). */
export const frontFeeText = (
  profile: BusinessProfile, flag: "form" | "uninsured",
): string => flag === "form"
  ? `Sample form-completion fee: $${profile.formFee} (sample schedule — staff confirm)`
  : `Sample uninsured-visit fee: $${profile.uninsuredFee} (sample schedule — staff confirm)`;

/* ---------- ticket helpers (same store as every other ticket) --- */
const ev = (type: string, label: string, detail: string): TicketEvent =>
  ({ type, label, detail, at: new Date().toISOString() });

const KIND_NEED: Record<FrontKind, string> = {
  recall: "Recall campaign response",
  "check-in": "Check-in — arrival",
  "check-out": "Check-out — follow-up & receipt",
};
const KIND_EVENT: Record<FrontKind, [string, string]> = {
  recall: ["recall-outreach", "Recall outreach (simulated)"],
  "check-in": ["checkin-arrival", "Check-in arrival (simulated)"],
  "check-out": ["checkout-followup", "Check-out follow-up (simulated)"],
};

function newFrontTicket(input: {
  caller: string; need: string; status: string; callback: string;
  outcome: string; kind: FrontKind; state: string; queue: string;
  detail: string; turnaround: string; slot?: string;
  needsHuman?: boolean; identityState?: "verified" | "failed";
  event: TicketEvent; transcript: Turn[];
}): SavedTicket {
  const now = new Date().toISOString();
  return {
    id: `PIP-${allocTicketNumber()}`,
    scenario: "Recalls & check-in/out (simulated)",
    caller: input.caller, need: input.need, status: input.status,
    slot: input.slot ?? "—", preferred: "—",
    callback: input.callback, outcome: input.outcome,
    transcript: input.transcript,
    createdAt: now, updatedAt: now,
    assignee: "Priya — Reception", routedTo: "Priya — Reception",
    routingReason: `Front desk — ${input.queue} (simulated)`,
    routingRule: "R7", assigneeSource: "routing", reviewState: "New",
    needsHuman: input.needsHuman ?? true,
    ...(input.identityState ? { identityState: input.identityState } : {}),
    opsKind: input.kind, opsState: input.state,
    opsQueue: input.queue, opsDetail: input.detail,
    opsTurnaround: input.turnaround,
    timeline: appendTimeline(undefined, [
      { type: "ticket-created", label: "Ticket created", at: now },
      { type: "routed", label: "Routed to Priya — Reception",
        detail: `Front desk — ${input.queue} (simulated) (R7)`, at: now },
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

/* File the record's ticket if it has none yet (seeded records only
   get a ticket when someone acts — nothing is fabricated). */
function ensureTicket(r: FrontRecord, tickets: SavedTicket[]): string {
  if (r.ticketId && tickets.some((t) => t.id === r.ticketId)) return r.ticketId;
  const [type, label] = KIND_EVENT[r.kind];
  const ticket = newFrontTicket({
    caller: r.patient, need: KIND_NEED[r.kind],
    status: "Open — front-desk queue", callback: r.turnaround,
    outcome: "Front-desk request routed to staff — simulated outreach/check-in/check-out, no real message sent and no payment taken (simulated)",
    kind: r.kind, state: r.state, queue: r.queue, detail: r.detail,
    turnaround: r.turnaround,
    event: ev(type, label, r.detail),
    transcript: [{ who: "PIP", text: `Simulated front-desk queue record: ${r.patient} — ${r.detail}. ${r.state}. No real message was sent and no payment was taken.` }],
  });
  r.ticketId = ticket.id;
  tickets.push(ticket);
  return ticket.id;
}

/* ---------- recall transitions (board + in-call) ----------------- */
export function sendRecallOutreach(
  s: FrontStore, t: SavedTicket[], recordId: string,
): string {
  const r = s.records.find((x) => x.id === recordId);
  if (!r || r.kind !== "recall") return "That recall record was not found (simulated).";
  if (s.outreachPaused)
    return "Recall outreach is paused — the stored opt-out list could not be verified, so nobody is contacted until staff review the opt-out list and resume outreach (simulated). No outreach was sent.";
  if (s.optOuts.includes(r.patient) || r.state.startsWith("Opted out"))
    return `${r.patient} has opted out of recall contact — no repeat contact. Outreach refused; the opt-out is permanent in this demo store (simulated).`;
  if (r.state.startsWith("Simulated outreach sent"))
    return `Simulated outreach was already sent to ${r.patient} for this campaign — duplicate outreach refused (simulated).`;
  if (!r.state.startsWith("Recall due"))
    return `${r.patient} already responded to this recall — ${r.state} No further outreach sent (simulated).`;
  r.state = "Simulated outreach sent — awaiting response; no real message sent (simulated)";
  r.detail = `${r.detail} · Simulated outreach sent — no real SMS/email/call was sent`;
  const ticketId = ensureTicket(r, t);
  patchTicket(t, ticketId, {
    status: "Open — recall outreach awaiting response", needsHuman: true,
    opsState: r.state, opsDetail: r.detail,
    outcome: "Simulated recall outreach only — no real SMS/email/call sent; generic preventive-care category, clinician determines what's needed (simulated)",
  }, ev("recall-outreach", "Simulated recall outreach sent — no real message sent (simulated)", r.detail));
  return `${r.patient}: simulated outreach sent — awaiting response. No real message was sent (simulated). Ticket ${ticketId} updated.`;
}

export function sendAllRecallOutreach(
  s: FrontStore, t: SavedTicket[],
): string {
  if (s.outreachPaused)
    return "Recall outreach is paused — the stored opt-out list could not be verified, so nobody is contacted until staff review the opt-out list and resume outreach (simulated). No outreach was sent to anyone.";
  let sent = 0; let skippedOptOut = 0; let skippedOther = 0;
  for (const r of s.records.filter((x) => x.kind === "recall" && x.category !== "identity-failed")) {
    if (s.optOuts.includes(r.patient)) { skippedOptOut += 1; continue; }
    if (!r.state.startsWith("Recall due")) { skippedOther += 1; continue; }
    sendRecallOutreach(s, t, r.id);
    sent += 1;
  }
  return `Simulated outreach sent to ${sent} due patient${sent === 1 ? "" : "s"} — no real messages sent. Skipped ${skippedOptOut} opted-out (no repeat contact, permanent) and ${skippedOther} already contacted/responded (simulated).`;
}

export type RecallOutcome = "book" | "decline" | "elsewhere" | "optout";
export function respondRecall(
  s: FrontStore, t: SavedTicket[], recordId: string,
  outcome: RecallOutcome, slot?: string,
): string {
  const r = s.records.find((x) => x.id === recordId);
  if (!r || r.kind !== "recall") return "That recall record was not found (simulated).";
  if (outcome === "optout") {
    if (s.optOuts.includes(r.patient))
      return `${r.patient} is already opted out of recall contact — permanent in this demo store; no further outreach will be sent (simulated).`;
    s.optOuts.push(r.patient);
    const booked = r.state.startsWith("Recall visit booked");
    r.detail = `${r.detail} · Opted out of recall contact — permanent, no further outreach${booked ? "; booked visit unchanged" : ""}`;
    if (!booked) {
      r.state = "Opted out of recall contact — no further outreach (simulated)";
      r.closed = true;
    }
    const ticketId = ensureTicket(r, t);
    patchTicket(t, ticketId, {
      needsHuman: false, opsState: r.state, opsDetail: r.detail,
      ...(booked ? {} : { status: "Resolved", staffStatus: undefined }),
      outcome: `Opted out of recall contact — honoured immediately and permanently in the demo store; no further outreach${booked ? "; booked visit unchanged" : ""}; appointments and care unaffected (simulated)`,
    }, ev("recall-opt-out", "Opted out of recall contact — no further outreach (simulated)", r.detail));
    return `${r.patient}: opted out of recall contact — no further outreach, permanent in this demo store${booked ? "; booked visit unchanged" : ""} (simulated). Ticket ${ticketId} updated.`;
  }
  if (s.optOuts.includes(r.patient) || r.state.startsWith("Opted out"))
    return `${r.patient} has opted out of recall contact — no response recorded and no further outreach (simulated).`;
  if (!r.state.startsWith("Recall due") &&
      !r.state.startsWith("Simulated outreach sent"))
    return `${r.patient} already responded to this recall — ${r.state} No second response recorded (simulated).`;
  const chosenSlot = slot ?? "Thursday at 10:00 a.m.";
  const map: Record<Exclude<RecallOutcome, "optout">, [string, string]> = {
    book: [
      `Recall visit booked — ${chosenSlot} (simulated)`,
      `Recall visit booked for ${chosenSlot} — generic preventive-care category; clinician determines what's needed; no real message sent (simulated)`],
    decline: [
      "Recall declined for this campaign — staff may recall in a future cycle (simulated)",
      "Patient declined this recall campaign — not an opt-out; staff may recall in a future cycle (simulated)"],
    elsewhere: [
      "Recall completed elsewhere — closed (simulated)",
      "Patient completed this preventive visit elsewhere — staff update the record; no further outreach for this campaign (simulated)"],
  };
  const [state, outcomeText] = map[outcome];
  r.state = state;
  r.closed = true;
  if (outcome === "book") r.slot = chosenSlot;
  r.detail = `${r.detail} · Response: ${outcome === "book" ? `booked ${chosenSlot}` : outcome === "decline" ? "declined this campaign" : "completed elsewhere"}`;
  const ticketId = ensureTicket(r, t);
  patchTicket(t, ticketId, {
    status: "Resolved", staffStatus: undefined, needsHuman: false,
    opsState: r.state, opsDetail: r.detail, outcome: outcomeText,
    ...(outcome === "book" ? { slot: chosenSlot } : {}),
  }, ev("recall-response", state, r.detail));
  return `${r.patient}: ${state} Ticket ${ticketId} updated.`;
}

/* ---------- check-in / check-out transitions --------------------- */
export function confirmCheckIn(
  s: FrontStore, t: SavedTicket[], recordId: string,
  choices: { forms?: string; fee?: string }, profile: BusinessProfile,
): string {
  const r = s.records.find((x) => x.id === recordId);
  if (!r || r.kind !== "check-in") return "That check-in record was not found (simulated).";
  if (r.state.startsWith("Checked in"))
    return `${r.patient} is already checked in — in the waiting room (simulated). No duplicate check-in recorded.`;
  if (!r.state.startsWith("Expected today"))
    return `${r.patient}: ${r.state} No duplicate check-in recorded (simulated).`;
  const formsNote = r.formsOutstanding
    ? choices.forms === "now"
      ? "Sample form completed now (simulated)"
      : "Forms to complete at the desk with staff"
    : "Forms complete";
  const feeNote = r.feeFlag
    ? `${frontFeeText(profile, r.feeFlag)} · ${choices.fee === "ask"
        ? "Patient asked staff about the fee — staff to explain"
        : "Payment routed to staff at the desk (simulated) — PIP takes no payment, no card details"}`
    : "No fee flag — staff confirm at the desk";
  r.state = "Checked in — in the waiting room (simulated)";
  r.detail = `${r.detail} · Arrived and identity confirmed (simulated) · ${formsNote} · ${feeNote} · Waiting room — staff call the patient's name; simulated wait about 10 minutes, not a guarantee`;
  if (choices.forms === "now") r.formsOutstanding = false;
  const ticketId = ensureTicket(r, t);
  patchTicket(t, ticketId, {
    status: "Open — checked in, waiting room", needsHuman: true,
    opsState: r.state, opsDetail: r.detail,
    outcome: `Checked in after identity confirmation — ${formsNote.toLowerCase()}; ${feeNote} (simulated)`,
  }, ev("checkin-arrival", "Checked in — waiting room (simulated)", r.detail));
  patchTicket(t, ticketId, {},
    ev("checkin-waiting", "Waiting-room status — staff call the patient's name (simulated)", r.detail));
  return `${r.patient}: checked in — in the waiting room (simulated). Ticket ${ticketId} updated.`;
}

export type CheckInStaffAction = "arrive" | "forms" | "fee" | "callin";
export function checkInStaff(
  s: FrontStore, t: SavedTicket[], recordId: string,
  action: CheckInStaffAction, profile: BusinessProfile,
): string {
  const r = s.records.find((x) => x.id === recordId);
  if (!r || r.kind !== "check-in") return "That check-in record was not found (simulated).";
  if (action === "arrive") return confirmCheckIn(s, t, recordId, {}, profile);
  if (!r.state.startsWith("Checked in"))
    return `${r.patient} is not in the waiting room — ${r.state} No change made (simulated).`;
  const ticketId = ensureTicket(r, t);
  if (action === "forms") {
    if (!r.formsOutstanding)
      return `${r.patient}'s forms are already complete/received — no change made (simulated).`;
    r.formsOutstanding = false;
    r.detail = `${r.detail} · Forms received by staff (simulated)`;
    patchTicket(t, ticketId, { opsDetail: r.detail },
      ev("checkin-waiting", "Forms received by staff (simulated)", r.detail));
    return `${r.patient}: forms received by staff (simulated). Ticket ${ticketId} updated.`;
  }
  if (action === "fee") {
    if (!r.feeFlag)
      return `${r.patient} has no fee flag — nothing for staff to handle (simulated).`;
    const fee = frontFeeText(profile, r.feeFlag);
    r.feeFlag = null;
    r.detail = `${r.detail} · ${fee} · Fee handled by staff — simulated receipt issued by staff; PIP took no payment and no card details`;
    patchTicket(t, ticketId, { opsDetail: r.detail },
      ev("checkout-receipt", "Fee handled by staff — simulated receipt (simulated)", r.detail));
    return `${r.patient}: fee handled by staff — simulated receipt issued by staff; PIP took no payment (simulated). Ticket ${ticketId} updated.`;
  }
  r.state = "Called in by staff — check-in complete (simulated)";
  r.closed = true;
  patchTicket(t, ticketId, {
    status: "Resolved", staffStatus: undefined, needsHuman: false,
    opsState: r.state,
    outcome: "Patient called in from the waiting room by staff — check-in complete (simulated)",
  }, ev("checkin-waiting", "Called in by staff — check-in complete (simulated)", r.detail));
  return `${r.patient}: called in by staff — check-in complete (simulated). Ticket ${ticketId} updated.`;
}

export function confirmCheckOut(
  s: FrontStore, t: SavedTicket[], recordId: string,
  followUp: string, profile: BusinessProfile,
): string {
  const r = s.records.find((x) => x.id === recordId);
  if (!r || r.kind !== "check-out") return "That check-out record was not found (simulated).";
  if (!r.state.startsWith("Ready for check-out"))
    return `${r.patient}: ${r.state} No duplicate check-out recorded (simulated).`;
  const feeNote = r.feeFlag
    ? `${frontFeeText(profile, r.feeFlag)} · Payment and simulated receipt routed to staff at the desk — PIP takes no payment, no card details`
    : "No fee flag — staff confirm at the desk; simulated receipt from staff if needed";
  r.followUp = followUp;
  r.detail = `${r.detail} · Follow-up: ${followUp} · Generic instructions summary given as-clinician-directed (no clinical advice) · ${feeNote}`;
  r.state = r.feeFlag
    ? "Check-out recorded — simulated receipt to be issued by staff (simulated)"
    : "Check-out complete (simulated)";
  if (!r.feeFlag) r.closed = true;
  const ticketId = ensureTicket(r, t);
  patchTicket(t, ticketId, {
    needsHuman: !!r.feeFlag, opsState: r.state, opsDetail: r.detail,
    ...(r.feeFlag ? { status: "Open — check-out receipt with staff" }
      : { status: "Resolved", staffStatus: undefined }),
    outcome: `Check-out recorded — follow-up: ${followUp.toLowerCase()}; generic as-clinician-directed instructions; ${feeNote} (simulated)`,
  }, ev("checkout-followup", "Check-out recorded — follow-up & receipt routing (simulated)", r.detail));
  return `${r.patient}: ${r.state} Ticket ${ticketId} updated.`;
}

export type CheckOutStaffAction = "followup" | "receipt" | "complete";
export function checkOutStaff(
  s: FrontStore, t: SavedTicket[], recordId: string,
  action: CheckOutStaffAction, profile: BusinessProfile,
): string {
  const r = s.records.find((x) => x.id === recordId);
  if (!r || r.kind !== "check-out") return "That check-out record was not found (simulated).";
  if (r.closed || r.state.startsWith("Check-out complete"))
    return `${r.patient}'s check-out is already complete — no change made (simulated).`;
  const ticketId = ensureTicket(r, t);
  if (action === "followup") {
    if (r.followUp && r.followUp.startsWith("Follow-up booked"))
      return `${r.patient}'s follow-up is already booked — ${r.followUp} No duplicate booking (simulated).`;
    r.followUp = "Follow-up booked by staff — Thursday at 10:00 a.m. (simulated)";
    r.detail = `${r.detail} · ${r.followUp}`;
    patchTicket(t, ticketId, { opsDetail: r.detail, slot: "Thursday at 10:00 a.m." },
      ev("checkout-followup", "Follow-up booked by staff (simulated)", r.detail));
    return `${r.patient}: follow-up booked by staff — Thursday at 10:00 a.m. (simulated). Ticket ${ticketId} updated.`;
  }
  if (action === "receipt") {
    if (!r.feeFlag)
      return `${r.patient} has no fee flag — no simulated receipt to issue; staff confirm at the desk (simulated).`;
    const fee = frontFeeText(profile, r.feeFlag);
    r.feeFlag = null;
    r.detail = `${r.detail} · ${fee} · Simulated receipt issued by staff; PIP took no payment and no card details`;
    if (r.state.startsWith("Check-out recorded")) {
      r.state = "Check-out complete (simulated)";
      r.closed = true;
      patchTicket(t, ticketId, {
        status: "Resolved", staffStatus: undefined, needsHuman: false,
        opsState: r.state, opsDetail: r.detail,
        outcome: "Simulated receipt issued by staff — check-out complete; PIP took no payment (simulated)",
      }, ev("checkout-receipt", "Simulated receipt issued by staff (simulated)", r.detail));
    } else {
      patchTicket(t, ticketId, { opsDetail: r.detail },
        ev("checkout-receipt", "Simulated receipt issued by staff (simulated)", r.detail));
    }
    return `${r.patient}: simulated receipt issued by staff; PIP took no payment (simulated). Ticket ${ticketId} updated.`;
  }
  r.state = "Check-out complete (simulated)";
  r.closed = true;
  patchTicket(t, ticketId, {
    status: "Resolved", staffStatus: undefined, needsHuman: false,
    opsState: r.state,
    outcome: "Check-out completed by staff at the desk (simulated) — PIP took no payment",
  }, ev("checkout-followup", "Check-out complete (simulated)", r.detail));
  return `${r.patient}: check-out complete (simulated). Ticket ${ticketId} updated.`;
}

/* ---------- in-call overlay definitions -------------------------- */
export type FrontOverlay = {
  stage:
    | "menu" | "identity" | "recall-respond" | "recall-slot"
    | "recall-optout-confirm" | "checkin-arrival" | "checkin-forms"
    | "checkin-fee" | "checkin-confirm" | "checkout-followup"
    | "checkout-slot" | "checkout-instructions" | "checkout-confirm"
    | "done";
  kind?: FrontKind;
  recordId?: string;
  category?: string;
  formsChoice?: string;
  feeChoice?: string;
  followUp?: string;
  doneText?: string;
  doneLineId?: string;
};

const RECALL_SLOTS = ["Thursday at 10:00 a.m.", "Friday at 2:30 p.m.", "Monday at 9:00 a.m."];

export function frontLine(
  o: FrontOverlay, profile: BusinessProfile,
): { text: string; lineId: string } {
  switch (o.stage) {
    case "menu": return { text: FRONT_MENU_LINE, lineId: "front-menu" };
    case "identity":
      return { text: "First, please state your full name and your case reference so I can confirm it's you. Please don't share a health-card number. Nothing patient-specific is shared before that check, simulated.", lineId: "tts:front-identity" };
    case "recall-respond":
    case "recall-optout-confirm":
    case "checkin-confirm":
    case "checkout-confirm":
      return { text: o.doneText ?? "", lineId: o.doneLineId ?? "tts:front-confirm" };
    case "recall-slot":
      return { text: "Which sample time would you like for the recall visit? Your clinician determines what's needed at the visit. This is simulated.", lineId: "tts:recall-slot" };
    case "checkin-arrival":
      return { text: o.doneText ?? "Welcome in. Shall I check you in for today's simulated visit?", lineId: "tts:checkin-arrival" };
    case "checkin-forms":
      return { text: "Our sample record shows forms outstanding for today's visit. You can complete the sample form now, simulated, or complete it at the desk with staff. Which would you like?", lineId: "tts:checkin-forms" };
    case "checkin-fee":
      return { text: o.doneText ?? `There's a fee flag on today's visit: ${frontFeeText(profile, "form").toLowerCase()}. Payment is handled by staff at the desk, simulated — PIP never takes payment and never asks for card details.`, lineId: "tts:checkin-fee" };
    case "checkout-followup":
      return { text: "If your clinician asked you to return for a follow-up, I can book a sample time, or staff can call to arrange it. If no follow-up was asked for, choose that. PIP doesn't decide whether you need one, simulated.", lineId: "tts:checkout-followup" };
    case "checkout-slot":
      return { text: "Which sample follow-up time would you like, as your clinician directed? This is simulated.", lineId: "tts:checkout-slot" };
    case "checkout-instructions":
      return { text: "A generic summary only: follow your clinician's instructions as directed, take any medication as your clinician and the label direct, and contact the clinic if you have questions. If you feel urgently unwell, tell staff or call 911. PIP gives no clinical advice, simulated.", lineId: "tts:checkout-instructions" };
    case "done":
      return { text: o.doneText ?? FRONT_MENU_LINE, lineId: o.doneLineId ?? "tts:front-done" };
  }
}

const ch = (label: string, reply: string, tag: string): Choice => ({ label, reply, tag });

export function frontChoices(o: FrontOverlay): Choice[] {
  const back = ch("Back to my call", "Back to my call, please.", "fd-back");
  switch (o.stage) {
    case "menu":
      return [
        ch("Respond to a recall", "I'm responding to a recall.", "fd-recall"),
        ch("Check in for my visit", "I'd like to check in for my visit.", "fd-checkin"),
        ch("Check out after my visit", "I'd like to check out after my visit.", "fd-checkout"),
        ch("I have urgent symptoms", "I have urgent symptoms.", "fd-urgent"),
        back,
      ];
    case "identity":
      return [
        ch("I'm Maya Patel, reference 1042", "I'm Maya Patel, reference 1042.", "fd-id-maya"),
        ch("I'm Sam Rivera, reference 2077", "I'm Sam Rivera, reference 2077.", "fd-id-sam"),
        ch("I don't know my reference", "I don't know my reference.", "fd-id-unknown"),
        back,
      ];
    case "recall-respond":
      return o.category === "open"
        ? [
            ch("Book the recall visit", "I'd like to book the recall visit.", "fd-recall-book"),
            ch("Decline this recall", "I'll decline this recall.", "fd-recall-decline"),
            ch("Completed elsewhere", "I completed this elsewhere.", "fd-recall-elsewhere"),
            ch("Opt out of recall contact", "Opt me out of recall contact.", "fd-recall-optout"),
            back,
          ]
        : o.category === "optout-only"
          ? [ch("Opt out of recall contact", "Opt me out of recall contact.", "fd-recall-optout"), back]
          : [back];
    case "recall-slot":
      return [
        ...RECALL_SLOTS.map((s, i) => ch(s, `${s}, please.`, `fd-slot-${i}`)),
        back,
      ];
    case "recall-optout-confirm":
      return [
        ch("Yes — opt me out permanently", "Yes, opt me out permanently.", "fd-optout-confirm"),
        ch("Keep recall contact", "Keep recall contact, please.", "fd-optout-keep"),
        back,
      ];
    case "checkin-arrival":
      return [
        ch("I've arrived — check me in", "I've arrived — please check me in.", "fd-arrive"),
        back,
      ];
    case "checkin-forms":
      return [
        ch("Complete the sample form now", "I'll complete the sample form now.", "fd-forms-now"),
        ch("Complete it at the desk with staff", "I'll complete it at the desk with staff.", "fd-forms-desk"),
        back,
      ];
    case "checkin-fee":
      return [
        ch("Pay staff at the desk", "I'll pay staff at the desk.", "fd-fee-desk"),
        ch("Ask staff about the fee", "I'd like to ask staff about the fee.", "fd-fee-ask"),
        back,
      ];
    case "checkin-confirm":
      return [
        ch("Confirm my check-in", "Yes, confirm my check-in.", "fd-checkin-confirm"),
        ch("Start again", "Let me start again.", "fd-checkin"),
        back,
      ];
    case "checkout-followup":
      return [
        ch("Book a follow-up visit", "I'd like to book a follow-up visit.", "fd-fu-book"),
        ch("No follow-up needed", "No follow-up is needed.", "fd-fu-none"),
        ch("Staff callback to arrange follow-up", "Please have staff call to arrange the follow-up.", "fd-fu-callback"),
        back,
      ];
    case "checkout-slot":
      return [
        ...RECALL_SLOTS.map((s, i) => ch(s, `${s}, please.`, `fd-fu-slot-${i}`)),
        back,
      ];
    case "checkout-instructions":
      return [
        ch("I understand — continue", "I understand — please continue.", "fd-instructions-ok"),
        ch("I have urgent symptoms", "I have urgent symptoms.", "fd-urgent"),
        back,
      ];
    case "checkout-confirm":
      return [
        ch("Confirm my check-out", "Yes, confirm my check-out.", "fd-checkout-confirm"),
        ch("Start again", "Let me start again.", "fd-checkout"),
        back,
      ];
    case "done":
      return [ch("I have urgent symptoms", "I have urgent symptoms.", "fd-urgent"), back];
  }
}

/* ---------- overlay hook (demo binds its call state) ------------- */
type FrontDeps = {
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
  profile: BusinessProfile;
};

export function useFrontOverlay() {
  const [overlay, setOverlay] = useState<FrontOverlay | null>(null);
  const depsRef = useRef<FrontDeps | null>(null);
  const getDeps = (): FrontDeps => depsRef.current as FrontDeps;
  const bind = (d: FrontDeps) => { depsRef.current = d; };

  const show = (o: FrontOverlay, turns: Turn[]) => {
    const d = getDeps();
    const line = frontLine(o, d.profile);
    d.setTranscript([...turns, { who: "PIP", text: line.text }]);
    setOverlay(o);
    if (d.voiceOn && !d.paused) d.speakLine(line.text, line.lineId);
  };

  const open = () => {
    const d = getDeps();
    d.stopListening("frontdesk-opened");
    show({ stage: "menu" }, d.transcript);
  };

  const choose = (c: Choice, v?: { heard: string; talkSecs: number }) => {
    const d = getDeps();
    if (!overlay) return;
    d.stopListening("frontdesk-choice");
    const caller: Turn = {
      who: d.scenario.caller, text: c.reply,
      ...(v ? { heard: v.heard, talkSecs: v.talkSecs, matched: true, matchedLabel: c.label } : {}),
    };
    const withCaller = [...d.transcript, caller];
    const tag = c.tag ?? "";
    const done = (text: string, lineId: string) =>
      show({ stage: "done", doneText: text, doneLineId: lineId }, withCaller);
    const me = d.scenario.caller;
    const profile = d.profile;

    if (tag === "fd-back") { d.setTranscript(withCaller); setOverlay(null); return; }
    if (tag === "fd-urgent") { setOverlay(null); d.onUrgent(withCaller); return; }
    if (tag === "fd-recall" || tag === "fd-checkin" || tag === "fd-checkout") {
      const kind: FrontKind = tag === "fd-recall" ? "recall"
        : tag === "fd-checkin" ? "check-in" : "check-out";
      show({ stage: "identity", kind }, withCaller);
      return;
    }

    /* Identity gate — nothing patient-specific before it passes. */
    if (tag.startsWith("fd-id-")) {
      const kind = overlay.kind ?? "recall";
      const stated = tag === "fd-id-maya" ? ["Maya Patel", "1042"]
        : tag === "fd-id-sam" ? ["Sam Rivera", "2077"] : [me, ""];
      const rec = verifyIdentity(stated[0], stated[1]);
      const verified = !!rec && rec.name === me;
      if (!verified) {
        const store = loadFront();
        const dup = store.records.some((r) =>
          r.kind === kind && r.patient === me && r.category === "identity-failed");
        if (!dup) {
          const detail = `${KIND_NEED[kind]} — identity not verified; nothing confirmed or disclosed, staff desk / callback to number on file (simulated)`;
          const record: FrontRecord = {
            id: `front-${++store.seq}`, kind, patient: me, detail,
            state: "Identity not verified — staff desk help (simulated)",
            queue: kind === "recall" ? RECALL_QUEUE
              : kind === "check-in" ? "Front desk — check-in" : "Front desk — check-out",
            turnaround: "Staff help at the desk / callback within 1 business day (simulated)",
            source: "Filed on this call (simulated)",
            category: "identity-failed", closed: true,
          };
          const ticket = newFrontTicket({
            caller: me, need: KIND_NEED[kind],
            status: "Open — identity not verified, staff desk help",
            callback: "Staff desk help / callback to the number on file (simulated)",
            outcome: "Identity not verified — PIP confirmed nothing patient-specific and disclosed nothing (simulated)",
            kind, state: record.state, queue: record.queue, detail,
            turnaround: record.turnaround, identityState: "failed",
            event: ev(KIND_EVENT[kind][0], "Identity not verified — nothing confirmed (simulated)", detail),
            transcript: [...withCaller, { who: "PIP", text: "I couldn't verify those details, so I can't confirm anything patient-specific. Staff at the desk can help. This is simulated." }],
          });
          record.ticketId = ticket.id;
          store.records.push(record);
          saveFront(store);
          mergeWriteTickets([...loadTickets(), ticket]);
          d.bumpTick();
        }
        done("I couldn't verify those details, so I can't confirm anything patient-specific — not even whether a visit or recall exists. I've ticketed staff desk help / a callback to the number on file instead. This is simulated.",
          "tts:front-identity-failed");
        return;
      }
      const store = loadFront();
      const record = [...store.records].reverse().find(
        (r) => r.kind === kind && r.patient === me && r.category !== "identity-failed");
      if (kind === "recall") {
        if (!record) {
          done("There's no recall for you in this simulated demo, and no outreach was sent. If a routine preventive visit becomes due, staff would contact you first. This is simulated.",
            "tts:recall-none");
          return;
        }
        if (store.optOuts.includes(me) || record.state.startsWith("Opted out")) {
          show({ stage: "recall-respond", kind, recordId: record.id, category: "closed",
            doneText: "You're opted out of recall contact in this demo, permanently — no recall outreach will be sent again. That doesn't affect your appointments or care. This is simulated.",
            doneLineId: "tts:recall-opted-out" }, withCaller);
          return;
        }
        const openRecall = record.state.startsWith("Recall due") ||
          record.state.startsWith("Simulated outreach sent");
        show({ stage: "recall-respond", kind, recordId: record.id,
          category: openRecall ? "open" : "optout-only",
          doneText: openRecall
            ? `Identity confirmed, simulated. You're due for a routine preventive visit — ${record.category?.toLowerCase()}, ${record.due?.toLowerCase()}. Your clinician determines what's needed; PIP has no diagnosis or results to share. ${record.state.startsWith("Simulated outreach sent") ? "Simulated outreach was sent for this campaign — no real message was sent." : "No outreach has been sent yet in this simulated campaign."} Would you like to book, decline, tell us it was completed elsewhere, or opt out of recall contact?`
            : `Identity confirmed, simulated. Your recall response is already recorded: ${record.state} No second response is needed. You can still opt out of future recall contact — that never cancels a booked visit.`,
          doneLineId: "tts:recall-respond" }, withCaller);
        return;
      }
      if (kind === "check-in") {
        if (!record) {
          done("I can't find a simulated visit to check in for today. Staff at the desk can help — nothing was confirmed beyond your identity check. This is simulated.",
            "tts:checkin-none");
          return;
        }
        if (record.state.startsWith("Checked in")) {
          done("You're already checked in — in the waiting room, simulated. Staff will call your name; the simulated wait is about 10 minutes, not a guarantee. No duplicate check-in was recorded. If you feel urgently unwell while waiting, tell staff or call 911.",
            "tts:checkin-duplicate");
          return;
        }
        if (!record.state.startsWith("Expected today")) {
          done(`Your check-in is already recorded: ${record.state} No duplicate check-in was recorded. This is simulated.`,
            "tts:checkin-duplicate");
          return;
        }
        show({ stage: "checkin-arrival", kind, recordId: record.id,
          doneText: `Identity confirmed, simulated. Welcome in — you're expected for today's simulated visit. ${record.formsOutstanding ? "Forms are outstanding." : "Your forms are complete."} ${record.feeFlag ? `There's a fee flag: ${frontFeeText(profile, record.feeFlag).toLowerCase()} — payment is handled by staff at the desk.` : "There's no fee flag; staff confirm at the desk."} Shall I check you in?` },
          withCaller);
        return;
      }
      /* check-out */
      if (!record) {
        done("I can't find a simulated visit ready for check-out. Staff at the desk can help. This is simulated.",
          "tts:checkout-none");
        return;
      }
      if (!record.state.startsWith("Ready for check-out")) {
        done(`Your check-out is already recorded: ${record.state} No duplicate check-out was recorded. This is simulated.`,
          "tts:checkout-duplicate");
        return;
      }
      show({ stage: "checkout-followup", kind, recordId: record.id }, withCaller);
      return;
    }

    /* --- recall responses --- */
    const runRecall = (outcome: RecallOutcome, slot?: string) => {
      const store = loadFront();
      const tickets = loadTickets();
      const msg = respondRecall(store, tickets, overlay.recordId ?? "", outcome, slot);
      saveFront(store);
      mergeWriteTickets(tickets);
      d.bumpTick();
      if (outcome === "optout" && /opted out of recall contact — no further/.test(msg))
        done(RECALL_OPTOUT_LINE, "recall-optout-done");
      else done(`${msg} ${RECALL_DONE_LINE}`, "tts:recall-done-full");
    };
    if (tag === "fd-recall-book") {
      show({ ...overlay, stage: "recall-slot" }, withCaller);
      return;
    }
    if (tag.startsWith("fd-slot-")) {
      runRecall("book", RECALL_SLOTS[Number(tag.replace("fd-slot-", ""))]);
      return;
    }
    if (tag === "fd-recall-decline") { runRecall("decline"); return; }
    if (tag === "fd-recall-elsewhere") { runRecall("elsewhere"); return; }
    if (tag === "fd-recall-optout") {
      show({ ...overlay, stage: "recall-optout-confirm",
        doneText: "Opting out stops all future recall outreach in this demo, permanently — no repeat contact. It doesn't cancel any appointment and doesn't affect your care. Shall I record the opt-out, simulated?",
        doneLineId: "tts:recall-optout-confirm" }, withCaller);
      return;
    }
    if (tag === "fd-optout-confirm") { runRecall("optout"); return; }
    if (tag === "fd-optout-keep") {
      done("No change made — recall contact stays as it is, simulated. You can opt out any time.",
        "tts:recall-optout-keep");
      return;
    }

    /* --- check-in --- */
    const checkinNext = (o: FrontOverlay) => {
      const store = loadFront();
      const record = store.records.find((r) => r.id === o.recordId);
      if (record?.formsOutstanding && !o.formsChoice) {
        show({ ...o, stage: "checkin-forms" }, withCaller);
        return;
      }
      if (record?.feeFlag && !o.feeChoice) {
        show({ ...o, stage: "checkin-fee",
          doneText: `There's a fee flag on today's visit: ${frontFeeText(profile, record.feeFlag).toLowerCase()}. Payment is handled by staff at the desk, simulated — PIP never takes payment and never asks for card details. Would you like to pay staff at the desk, or ask staff about the fee first?` },
          withCaller);
        return;
      }
      show({ ...o, stage: "checkin-confirm",
        doneText: `Please check your simulated check-in: arrived for today's visit, identity confirmed; ${record?.formsOutstanding ? (o.formsChoice === "now" ? "sample form completed now" : "forms to complete at the desk with staff") : "forms complete"}; ${record?.feeFlag ? `${frontFeeText(profile, record.feeFlag).toLowerCase()}, ${o.feeChoice === "ask" ? "staff to explain the fee" : "payment routed to staff at the desk"}` : "no fee flag"}. Then the waiting room — staff call your name, simulated wait about 10 minutes, not a guarantee. Shall I confirm?`,
        doneLineId: "tts:checkin-confirm" }, withCaller);
    };
    if (tag === "fd-arrive") { checkinNext(overlay); return; }
    if (tag === "fd-forms-now" || tag === "fd-forms-desk") {
      checkinNext({ ...overlay, formsChoice: tag === "fd-forms-now" ? "now" : "desk" });
      return;
    }
    if (tag === "fd-fee-desk" || tag === "fd-fee-ask") {
      checkinNext({ ...overlay, feeChoice: tag === "fd-fee-ask" ? "ask" : "desk" });
      return;
    }
    if (tag === "fd-checkin-confirm") {
      const store = loadFront();
      const tickets = loadTickets();
      const msg = confirmCheckIn(store, tickets, overlay.recordId ?? "",
        { forms: overlay.formsChoice, fee: overlay.feeChoice }, profile);
      saveFront(store);
      mergeWriteTickets(tickets);
      d.bumpTick();
      if (/checked in — in the waiting room/.test(msg))
        done(CHECKIN_DONE_LINE, "checkin-done");
      else done(msg, "tts:checkin-result");
      return;
    }

    /* --- check-out --- */
    if (tag === "fd-fu-book") {
      show({ ...overlay, stage: "checkout-slot" }, withCaller);
      return;
    }
    if (tag.startsWith("fd-fu-slot-")) {
      const slot = RECALL_SLOTS[Number(tag.replace("fd-fu-slot-", ""))];
      show({ ...overlay, stage: "checkout-instructions",
        followUp: `Follow-up booked — ${slot} (simulated)` }, withCaller);
      return;
    }
    if (tag === "fd-fu-none" || tag === "fd-fu-callback") {
      show({ ...overlay, stage: "checkout-instructions",
        followUp: tag === "fd-fu-none"
          ? "No follow-up needed (as clinician directed)"
          : "Staff callback to arrange follow-up" }, withCaller);
      return;
    }
    if (tag === "fd-instructions-ok") {
      const store = loadFront();
      const record = store.records.find((r) => r.id === overlay.recordId);
      show({ ...overlay, stage: "checkout-confirm",
        doneText: `Please check your simulated check-out: ${overlay.followUp?.toLowerCase()}; generic instructions summary given as your clinician directed, no clinical advice; ${record?.feeFlag ? `${frontFeeText(profile, record.feeFlag).toLowerCase()} — payment and the simulated receipt are handled by staff at the desk, PIP takes no payment and asks for no card details` : "no fee flag — staff confirm at the desk"}. Shall I confirm?`,
        doneLineId: "tts:checkout-confirm" }, withCaller);
      return;
    }
    if (tag === "fd-checkout-confirm") {
      const store = loadFront();
      const tickets = loadTickets();
      const msg = confirmCheckOut(store, tickets, overlay.recordId ?? "",
        overlay.followUp ?? "No follow-up needed (as clinician directed)", profile);
      saveFront(store);
      mergeWriteTickets(tickets);
      d.bumpTick();
      if (/Check-out (recorded|complete)/.test(msg))
        done(CHECKOUT_DONE_LINE, "checkout-done");
      else done(msg, "tts:checkout-result");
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
    const m = matchSpeechToChoice(f.text, frontChoices(overlay));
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
