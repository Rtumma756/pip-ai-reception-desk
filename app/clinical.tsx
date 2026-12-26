"use client";

/* ---------- Phase 11: clinical-adjacent request routing ----------
   Refill intake, results enquiry, referral lifecycle + inbound
   completeness queue, clinician message, pharmacy queue. This
   module owns the clinical store, its transitions, the section UI
   and the in-call overlay; app/demo.tsx owns call state.
   See docs/PHASE11.md.
   HARD BOUNDARY: PIP never approves refills, never discloses
   results, never gives clinical advice/diagnosis/triage. It takes
   structured intake, verifies identity before patient-specific
   status is shared, routes to a human queue, states turnaround,
   and tracks status. Staff decisions in the queues are labelled
   simulated human decisions — PIP records them, never makes them.
   Everything simulated: no real telephony/SMS/email/fax/eReferral
   is sent; seeded people/medications/pharmacies are synthetic. */

import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  allocTicketNumber,
  appendTimeline,
  loadTickets,
  mergeWriteTickets,
  type ClinicalSummary,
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

export const CLINICAL_STORE_KEY = "pip-clinical-v1";

/* Fixed spoken lines — recordings say exactly this (Kokoro ×3,
   scripts/gen-voices-phase11.py). Dynamic lines (refill summary,
   referral status) use the tts: exact-text path. */
export const CLINICAL_MENU_LINE =
  "I can take a refill, results enquiry, referral question, clinician message, or pharmacy clarification, and route it to the team. I can't approve medication, share results, or give advice.";
export const CLINICAL_IDENTITY_ASK_LINE =
  "For that, please state your full name and your case reference. Please don't share a health-card number.";
export const CLINICAL_IDENTITY_FAILED_LINE =
  "I couldn't verify those details, so I can't share any status or results information. I've ticketed a callback to the number on file instead.";
export const REFILL_ASK_LINE =
  "Let's take the details exactly as they are on the bottle. Which medication is it?";
export const REFILL_DONE_LINE =
  "Sent for clinician review. A clinician reviews every refill — PIP can't approve medication, so approval is never promised. Simulated.";
export const REFILL_INCOMPLETE_LINE =
  "No problem — I've ticketed it as incomplete, and staff will call to confirm the bottle details. PIP won't guess a medication. This is simulated.";
export const RESULTS_DONE_LINE =
  "I've ticketed a nurse callback. I can't share or interpret results — the nurse will go through them with you. This is simulated.";
export const RESULTS_NO_REQUISITION_LINE =
  "I've ticketed that for the front desk to re-issue the requisition. No result is being shared or implied. This is simulated.";
export const MESSAGE_DONE_LINE =
  "Your message is queued for the team. PIP can't give clinical advice — a clinician or nurse replies. This is simulated.";
export const PHARMACY_DONE_LINE =
  "Ticketed for the prescriber. The front desk never authorizes medication — the prescriber or nurse answers the pharmacy. This is simulated.";

export type ClinicalKind = NonNullable<SavedTicket["clinicalKind"]>;

export type ClinicalRecord = {
  id: string;
  kind: ClinicalKind;
  patient: string;
  detail: string;
  state: string;
  queue: string;
  turnaround: string;
  source: string;
  ticketId?: string;
  /* referral-out lifecycle stage; referral-in checklist/sender */
  stage?: string;
  sender?: string;
  missing?: string[];
  /* D4: identity-failed / referral-status enquiry queue record —
     counted and closed separately, never a lifecycle stage. */
  enquiry?: boolean;
  /* Phase 12 N1: closed by generic inbox resolve (housekeeping —
     no clinical decision implied); excluded from open counts. */
  closed?: boolean;
};

export type ClinicalStore = { records: ClinicalRecord[]; seq: number };

export const REFERRAL_STAGES = [
  "Requested", "Sent", "Received", "Info needed", "Booked",
  "Consult note received",
] as const;

const seed = (
  id: string, kind: ClinicalKind, patient: string, detail: string,
  state: string, queue: string, turnaround: string,
  extra: Partial<ClinicalRecord> = {},
): ClinicalRecord => ({
  id, kind, patient, detail, state, queue, turnaround,
  source: "Sample seed (synthetic)", ...extra,
});

export function seedClinical(): ClinicalStore {
  return {
    seq: 100,
    records: [
      seed("refout-sam", "referral-out", "Sam Rivera",
        "Cardiology referral (simulated specialist)",
        "Referral received by specialist office (simulated)",
        "Referrals", "Staff update when the stage changes (simulated)",
        { stage: "Received" }),
      seed("refout-maya", "referral-out", "Maya Patel",
        "Dermatology referral (simulated specialist)",
        "Referral sent — awaiting receipt (simulated)",
        "Referrals", "Staff update when the stage changes (simulated)",
        { stage: "Sent" }),
      seed("refout-nadia", "referral-out", "Nadia Hassan",
        "Cardiology referral (simulated specialist)",
        "Referral sent — awaiting receipt (simulated)",
        "Referrals", "Staff update when the stage changes (simulated)",
        { stage: "Sent" }),
      seed("refout-grace", "referral-out", "Grace Liu",
        "Dermatology referral (simulated specialist)",
        "Info needed by specialist office (simulated)",
        "Referrals", "Staff supply the requested info (simulated)",
        { stage: "Info needed" }),
      seed("refout-tom", "referral-out", "Tom Becker",
        "Physiotherapy referral (simulated specialist)",
        "Specialist appointment booked (simulated)",
        "Referrals", "Consult note expected after the visit (simulated)",
        { stage: "Booked" }),
      seed("refout-elena", "referral-out", "Elena Petrova",
        "Ophthalmology referral (simulated specialist)",
        "Referral requested — not yet sent (simulated)",
        "Referrals", "Staff send within 3 business days (simulated)",
        { stage: "Requested" }),
      seed("refin-ruth", "referral-in", "Ruth Adler",
        "Inbound referral — completeness check (simulated)",
        "Incomplete — missing items listed (simulated)",
        "Inbound referrals", "Checked within 2 business days (simulated)",
        { sender: "Dr. Chen's office (simulated)",
          missing: ["Reason for referral", "Supporting documents", "Patient contact"] }),
      seed("refin-chris", "referral-in", "Chris Novak",
        "Inbound referral — completeness check (simulated)",
        "Complete — ready for clinician review (simulated)",
        "Inbound referrals", "Clinician review within 3 business days (simulated)",
        { sender: "Dr. Patel's office (simulated)", missing: [] }),
      seed("pharm-sam", "pharmacy", "Sam Rivera",
        "Maplewood Pharmacy (simulated) — directions unclear",
        "Awaiting prescriber answer (simulated)",
        "Pharmacy clarifications", "Prescriber answer within 1 business day (simulated)"),
      seed("pharm-nadia", "pharmacy", "Nadia Hassan",
        "Riverside Pharmacy (simulated) — quantity or repeats unclear",
        "Awaiting prescriber answer (simulated)",
        "Pharmacy clarifications", "Prescriber answer within 1 business day (simulated)"),
    ],
  };
}

/* D-C1: validate every stored record on load — incomplete
   records are dropped (no clinical state is ever fabricated),
   wrong-typed optional fields stripped, valid records untouched.
   A store whose overall shape is wrong reseeds, as before. */
export function loadClinical(): ClinicalStore {
  try {
    const raw = storageGet(CLINICAL_STORE_KEY);
    if (raw === null) return seedClinical(); /* D-W6 audit */
    const p: unknown = JSON.parse(raw);
    if (!isRecord(p) || !Array.isArray(p.records)) return seedClinical();
    const records = dedupeById(cleanList<ClinicalRecord>(p.records, (x) =>
      cleanRecord<ClinicalRecord>(x,
        ["id", "patient", "detail", "state", "queue", "turnaround", "source"],
        { ticketId: "string", stage: "string", sender: "string",
          missing: "strings", enquiry: "boolean", closed: "boolean" },
        { kind: ["refill", "results", "referral-out", "referral-in",
                 "message", "pharmacy"] })));
    noteIgnored("the clinical queue store", p.records.length - records.length);
    return { records, seq: safeSeq(p.seq, records.map((r) => r.id)) };
  } catch {
    return seedClinical();
  }
}
export function saveClinical(store: ClinicalStore): void {
  try {
    storageSet(CLINICAL_STORE_KEY, JSON.stringify(store));
  } catch { /* D-C2: in-memory state still updates */ noteSaveFailed(); }
}
export function clearClinicalStore(): void {
  try { storageRemove(CLINICAL_STORE_KEY); } catch { /* nothing to clear */ }
}

const isOpen = (r: ClinicalRecord): boolean => {
  if (r.closed) return false;
  if (r.enquiry) return !r.state.startsWith("Enquiry closed");
  switch (r.kind) {
    case "refill": return /^(Awaiting|Incomplete)/.test(r.state);
    case "results": return /^(Awaiting|Missing)/.test(r.state);
    case "message": return r.state.startsWith("Message queued");
    case "pharmacy": return r.state.startsWith("Awaiting");
    case "referral-out": return r.stage !== "Consult note received";
    case "referral-in": return !/^(Accepted|Returned)/.test(r.state);
  }
};

export function clinicalSummary(store: ClinicalStore): ClinicalSummary {
  const open = (k: ClinicalKind) =>
    store.records.filter((r) => r.kind === k && !r.enquiry && isOpen(r)).length;
  return {
    refills: open("refill"), results: open("results"),
    referralsOut: open("referral-out"), referralsIn: open("referral-in"),
    messages: open("message"), pharmacy: open("pharmacy"),
    enquiries: store.records.filter((r) => r.enquiry && isOpen(r)).length,
  };
}

/* Phase 12 N1: generic inbox "Mark resolved" closes the linked
   open clinical record too, so queue counts stay consistent. This
   is staff housekeeping only — it never approves a refill,
   discloses a result, or accepts a referral. Returns the synced
   state, or null when no open record is linked to the ticket. */
export function closeClinicalForTicket(ticketId: string): string | null {
  const store = loadClinical();
  const r = store.records.find((x) => x.ticketId === ticketId && isOpen(x));
  if (!r) return null;
  r.closed = true;
  r.state = "Closed by staff from inbox — no clinical decision made by PIP (simulated)";
  saveClinical(store);
  return r.state;
}

/* ---------- ticket helpers (same store as every other ticket) --- */
const ev = (type: string, label: string, detail: string): TicketEvent =>
  ({ type, label, detail, at: new Date().toISOString() });

function newClinicalTicket(input: {
  caller: string; need: string; status: string; callback: string;
  outcome: string; kind: ClinicalKind; state: string; queue: string;
  detail: string; turnaround: string; assignee: string;
  needsHuman?: boolean; identityState?: "verified" | "failed";
  event: TicketEvent; transcript: Turn[];
}): SavedTicket {
  const now = new Date().toISOString();
  return {
    id: `PIP-${allocTicketNumber()}`,
    scenario: "Clinical requests (simulated)",
    caller: input.caller, need: input.need, status: input.status,
    slot: "—", preferred: "—",
    callback: input.callback, outcome: input.outcome,
    transcript: input.transcript,
    createdAt: now, updatedAt: now,
    assignee: input.assignee, routedTo: input.assignee,
    routingReason: `Clinical-adjacent routing — ${input.queue} (simulated)`,
    routingRule: "R5", assigneeSource: "routing", reviewState: "New",
    needsHuman: input.needsHuman ?? true,
    ...(input.identityState ? { identityState: input.identityState } : {}),
    clinicalKind: input.kind, clinicalState: input.state,
    clinicalQueue: input.queue, clinicalDetail: input.detail,
    clinicalTurnaround: input.turnaround,
    timeline: appendTimeline(undefined, [
      { type: "ticket-created", label: "Ticket created", at: now },
      { type: "routed", label: `Routed to ${input.assignee}`,
        detail: `Clinical-adjacent routing — ${input.queue} (simulated) (R5)`, at: now },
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
function ensureTicket(
  r: ClinicalRecord, tickets: SavedTicket[],
  input: Omit<Parameters<typeof newClinicalTicket>[0],
    "kind" | "state" | "queue" | "detail" | "turnaround" | "transcript">,
): string {
  if (r.ticketId && tickets.some((t) => t.id === r.ticketId)) return r.ticketId;
  const ticket = newClinicalTicket({
    ...input, kind: r.kind, state: r.state, queue: r.queue,
    detail: r.detail, turnaround: r.turnaround,
    transcript: [{ who: "PIP", text: `Simulated clinical queue record: ${r.patient} — ${r.detail}. ${r.state}. No real message was sent.` }],
  });
  r.ticketId = ticket.id;
  tickets.push(ticket);
  return ticket.id;
}

/* ---------- in-call overlay definitions -------------------------- */
export type ClinicalOverlay = {
  stage:
    | "menu" | "refill-med" | "refill-pharmacy" | "refill-runout"
    | "refill-confirm" | "identity" | "results-type" | "message-topic"
    | "message-check" | "pharmacy-name" | "pharmacy-patient"
    | "pharmacy-type" | "done";
  kind?: ClinicalKind;
  med?: string;
  pharmacy?: string;
  runout?: string;
  topic?: string;
  patient?: string;
  doneText?: string;
  doneLineId?: string;
};

export function clinicalLine(o: ClinicalOverlay): { text: string; lineId: string } {
  switch (o.stage) {
    case "menu": return { text: CLINICAL_MENU_LINE, lineId: "clinical-menu" };
    case "refill-med": return { text: REFILL_ASK_LINE, lineId: "refill-ask" };
    case "refill-pharmacy":
      return { text: "Which pharmacy should the clinic send it to, if the clinician approves? Approval is never promised.", lineId: "tts:refill-pharmacy" };
    case "refill-runout":
      return { text: "When do you run out? That sets how quickly the clinician reviews it — it never promises approval.", lineId: "tts:refill-runout" };
    case "refill-confirm":
      return {
        text: `Please check: ${o.med ?? ""}, to ${o.pharmacy ?? ""}, ${o.runout?.toLowerCase() ?? ""}. A clinician reviews every refill request — PIP can't approve medication. Shall I send it for clinician review?`,
        lineId: "tts:refill-confirm",
      };
    case "identity":
      return { text: CLINICAL_IDENTITY_ASK_LINE, lineId: "clinical-identity-ask" };
    case "results-type":
      return { text: "Thank you. I can't share or interpret results here. Which test is this about, so the nurse can call you back?", lineId: "tts:results-type" };
    case "message-topic":
      return { text: "What is the message about? PIP takes the message — a clinician or nurse replies, and PIP can't give clinical advice.", lineId: "tts:message-topic" };
    case "message-check":
      return { text: "One check before I queue it: is this routine, or do you have new or worsening symptoms?", lineId: "tts:message-check" };
    case "pharmacy-name":
      return { text: "Which pharmacy is calling? The front desk never authorizes medication — clarifications go to the prescriber or nurse.", lineId: "tts:pharmacy-name" };
    case "pharmacy-patient":
      return { text: "Which patient is the clarification about? Please use the synthetic demo names.", lineId: "tts:pharmacy-patient" };
    case "pharmacy-type":
      return { text: "What needs clarifying? The prescriber or nurse answers — PIP and the front desk never authorize.", lineId: "tts:pharmacy-type" };
    case "done":
      return { text: o.doneText ?? MESSAGE_DONE_LINE, lineId: o.doneLineId ?? "tts:clinical-done" };
  }
}

const ch = (label: string, reply: string, tag: string): Choice => ({ label, reply, tag });

export function clinicalChoices(o: ClinicalOverlay): Choice[] {
  const back = ch("Back to my call", "Back to my call, please.", "cl-back");
  switch (o.stage) {
    case "menu":
      return [
        ch("Prescription refill", "I need a prescription refill.", "cl-refill"),
        ch("Test results enquiry", "I'm asking about test results.", "cl-results"),
        ch("Referral status", "I'm asking about my referral status.", "cl-referral"),
        ch("Message for clinician", "I have a message for the clinician.", "cl-message"),
        ch("Pharmacy calling", "This is the pharmacy calling.", "cl-pharmacy"),
        ch("I have urgent symptoms", "I have urgent symptoms.", "cl-urgent"),
        back,
      ];
    case "refill-med":
      return [
        ch("Sample medication A 10 mg (synthetic)", "The bottle says Sample medication A, 10 milligrams.", "cl-med-a"),
        ch("Sample medication B 5 mg (synthetic)", "The bottle says Sample medication B, 5 milligrams.", "cl-med-b"),
        ch("I don't have the bottle with me", "I don't have the bottle with me.", "cl-med-none"),
        back,
      ];
    case "refill-pharmacy":
      return [
        ch("Maplewood Pharmacy (simulated)", "Maplewood Pharmacy, please.", "cl-ph-maplewood"),
        ch("Riverside Pharmacy (simulated)", "Riverside Pharmacy, please.", "cl-ph-riverside"),
        ch("Another pharmacy", "Another pharmacy — staff can confirm.", "cl-ph-other"),
        back,
      ];
    case "refill-runout":
      return [
        ch("Runs out today", "It runs out today.", "cl-out-today"),
        ch("Already out", "I'm already out.", "cl-out-already"),
        ch("Runs out in 2–3 days", "It runs out in two to three days.", "cl-out-soon"),
        ch("Runs out next week", "It runs out next week.", "cl-out-week"),
        back,
      ];
    case "refill-confirm":
      return [
        ch("Send refill request", "Yes, send the refill request for clinician review.", "cl-refill-send"),
        ch("Start again", "Let me start again.", "cl-refill"),
        back,
      ];
    case "identity":
      return [
        ch("I'm Maya Patel, reference 1042", "I'm Maya Patel, reference 1042.", "cl-id-maya"),
        ch("I'm Sam Rivera, reference 2077", "I'm Sam Rivera, reference 2077.", "cl-id-sam"),
        ch("I don't know my reference", "I don't know my reference.", "cl-id-unknown"),
        back,
      ];
    case "results-type":
      return [
        ch("Blood test done last week (simulated)", "A blood test done last week.", "cl-test-blood"),
        ch("Imaging done last week (simulated)", "Imaging done last week.", "cl-test-imaging"),
        ch("I don't have a requisition", "I don't have a requisition.", "cl-test-noreq"),
        ch("I haven't had the test yet", "I haven't had the test yet.", "cl-test-notyet"),
        back,
      ];
    case "message-topic":
      return [
        ch("Question about my medication", "A question about my medication.", "cl-topic-medication"),
        ch("Question about my care plan", "A question about my care plan.", "cl-topic-careplan"),
        ch("Form or letter for the clinician", "A form or letter for the clinician.", "cl-topic-form"),
        ch("Another message", "Another message for the team.", "cl-topic-other"),
        back,
      ];
    case "message-check":
      return [
        ch("It's routine", "It's routine.", "cl-msg-send"),
        ch("New or worsening symptoms", "I have new or worsening symptoms.", "cl-urgent"),
        back,
      ];
    case "pharmacy-name":
      return [
        ch("Maplewood Pharmacy (simulated)", "Maplewood Pharmacy calling.", "cl-phname-maplewood"),
        ch("Riverside Pharmacy (simulated)", "Riverside Pharmacy calling.", "cl-phname-riverside"),
        back,
      ];
    case "pharmacy-patient":
      return [
        ch("About Sam Rivera (synthetic)", "It's about Sam Rivera.", "cl-phpatient-sam"),
        ch("About Nadia Hassan (synthetic)", "It's about Nadia Hassan.", "cl-phpatient-nadia"),
        ch("Another patient — staff will confirm", "Another patient — staff will confirm.", "cl-phpatient-other"),
        back,
      ];
    case "pharmacy-type":
      return [
        ch("Directions unclear", "The directions are unclear.", "cl-phtype-directions"),
        ch("Quantity or repeats unclear", "The quantity or repeats are unclear.", "cl-phtype-quantity"),
        ch("Refill too soon — prescriber to decide", "The refill looks too soon — prescriber to decide.", "cl-phtype-soon"),
        back,
      ];
    case "done":
      return [back];
  }
}

/* ---------- overlay hook (demo binds its call state) ------------- */
type ClinicalDeps = {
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

export function useClinicalOverlay() {
  const [overlay, setOverlay] = useState<ClinicalOverlay | null>(null);
  const depsRef = useRef<ClinicalDeps | null>(null);
  const getDeps = (): ClinicalDeps => depsRef.current as ClinicalDeps;
  const bind = (d: ClinicalDeps) => { depsRef.current = d; };

  const show = (o: ClinicalOverlay, turns: Turn[]) => {
    const d = getDeps();
    const line = clinicalLine(o);
    d.setTranscript([...turns, { who: "PIP", text: line.text }]);
    setOverlay(o);
    if (d.voiceOn && !d.paused) d.speakLine(line.text, line.lineId);
  };

  const open = () => {
    const d = getDeps();
    d.stopListening("clinical-opened");
    show({ stage: "menu" }, d.transcript);
  };

  /* File an intake record + its own ticket (never the call ticket).
     Returns "duplicate:<ticketId>" when an open request is already
     queued. D3: a complete refill dedupes on patient + medication +
     pharmacy (spec §2) — a different run-out date is still the same
     request; other kinds dedupe on the full detail. */
  const fileIntake = (
    record: Omit<ClinicalRecord, "id" | "source">,
    ticket: Omit<Parameters<typeof newClinicalTicket>[0],
      "kind" | "state" | "queue" | "detail" | "turnaround">,
    opts: { allowDuplicate?: boolean } = {},
  ): string => {
    const store = loadClinical();
    const dupKey = (kind: ClinicalKind, detail: string) =>
      kind === "refill" && detail.includes(" · ")
        ? detail.split(" · ").slice(0, 2).join(" · ") : detail;
    const dup = opts.allowDuplicate ? undefined : store.records.find((r) =>
      r.kind === record.kind && r.patient === record.patient &&
      dupKey(r.kind, r.detail) === dupKey(record.kind, record.detail) &&
      !!r.enquiry === !!record.enquiry && isOpen(r));
    if (dup) return `duplicate:${dup.ticketId ?? ""}`;
    const rec: ClinicalRecord = {
      ...record, id: `clin-${++store.seq}`, source: "Filed on this call (simulated)",
    };
    const t = newClinicalTicket({
      ...ticket, kind: rec.kind, state: rec.state, queue: rec.queue,
      detail: rec.detail, turnaround: rec.turnaround,
    });
    rec.ticketId = t.id;
    store.records.push(rec);
    saveClinical(store);
    mergeWriteTickets([...loadTickets(), t]);
    getDeps().bumpTick();
    return "filed";
  };

  const choose = (c: Choice, v?: { heard: string; talkSecs: number }) => {
    const d = getDeps();
    if (!overlay) return;
    d.stopListening("clinical-choice");
    const caller: Turn = {
      who: d.scenario.caller, text: c.reply,
      ...(v ? { heard: v.heard, talkSecs: v.talkSecs, matched: true, matchedLabel: c.label } : {}),
    };
    const withCaller = [...d.transcript, caller];
    const tag = c.tag ?? "";
    const done = (text: string, lineId: string) =>
      show({ stage: "done", doneText: text, doneLineId: lineId }, withCaller);
    const me = d.scenario.caller;

    if (tag === "cl-back") { d.setTranscript(withCaller); setOverlay(null); return; }
    if (tag === "cl-urgent") { setOverlay(null); d.onUrgent(withCaller); return; }
    if (tag === "cl-refill") { show({ stage: "refill-med", kind: "refill" }, withCaller); return; }
    if (tag === "cl-results") { show({ stage: "identity", kind: "results" }, withCaller); return; }
    if (tag === "cl-referral") { show({ stage: "identity", kind: "referral-out" }, withCaller); return; }
    if (tag === "cl-message") { show({ stage: "message-topic", kind: "message" }, withCaller); return; }
    if (tag === "cl-pharmacy") { show({ stage: "pharmacy-name", kind: "pharmacy" }, withCaller); return; }

    if (tag.startsWith("cl-med-")) {
      if (tag === "cl-med-none") {
        const detail = "Medication not confirmed — bottle not available (simulated)";
        const r = fileIntake(
          { kind: "refill", patient: me, detail,
            state: "Incomplete — staff to confirm bottle details (simulated)",
            queue: "Clinician review",
            turnaround: "Staff callback within 1 business day (simulated)" },
          { caller: me, need: "Prescription refill request — incomplete",
            status: "Open — refill incomplete, staff to confirm",
            callback: "Staff callback to confirm bottle details (simulated)",
            outcome: "Refill intake incomplete — medication not guessed; staff verifies identity and confirms bottle details before acting (simulated)",
            assignee: "Priya — Reception",
            event: ev("refill-incomplete", "Refill request incomplete (simulated)",
              "Bottle not available — staff to confirm; PIP did not guess"),
            transcript: [...withCaller, { who: "PIP", text: REFILL_INCOMPLETE_LINE }] },
        );
        done(r.startsWith("duplicate")
          ? `That incomplete refill request is already queued for staff${r.split(":")[1] ? ` as ticket ${r.split(":")[1]}` : ""} — no duplicate filed. This is simulated.`
          : REFILL_INCOMPLETE_LINE, r.startsWith("duplicate") ? "tts:clinical-duplicate" : "refill-incomplete");
        return;
      }
      const med = tag === "cl-med-a"
        ? "Sample medication A 10 mg (synthetic)" : "Sample medication B 5 mg (synthetic)";
      show({ ...overlay, stage: "refill-pharmacy", med }, withCaller);
      return;
    }
    if (tag.startsWith("cl-ph-")) {
      const pharmacy = tag === "cl-ph-maplewood" ? "Maplewood Pharmacy (simulated)"
        : tag === "cl-ph-riverside" ? "Riverside Pharmacy (simulated)"
        : "Another pharmacy — staff to confirm (simulated)";
      show({ ...overlay, stage: "refill-runout", pharmacy }, withCaller);
      return;
    }
    if (tag.startsWith("cl-out-")) {
      const runout = { "cl-out-today": "Runs out today", "cl-out-already": "Already out",
        "cl-out-soon": "Runs out in 2–3 days", "cl-out-week": "Runs out next week" }[tag] ?? "";
      show({ ...overlay, stage: "refill-confirm", runout }, withCaller);
      return;
    }
    if (tag === "cl-refill-send") {
      const urgentRunout = overlay.runout === "Runs out today" || overlay.runout === "Already out";
      const detail = `${overlay.med} · ${overlay.pharmacy} · ${overlay.runout}`;
      const turnaround = urgentRunout
        ? "Clinician review same business day (simulated) — approval never promised"
        : "Clinician review within 2 business days (simulated) — approval never promised";
      const r = fileIntake(
        { kind: "refill", patient: me, detail,
          state: "Awaiting clinician review (simulated)",
          queue: "Clinician review", turnaround },
        { caller: me, need: "Prescription refill request",
          status: "Open — refill awaiting clinician review",
          callback: `Clinician review (simulated) — ${turnaround}`,
          outcome: "Refill request routed to clinician — PIP cannot approve medication; clinician verifies identity before acting (simulated)",
          assignee: "Dr. Lee",
          event: ev("refill-requested", "Refill requested (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: REFILL_DONE_LINE }] },
      );
      done(r.startsWith("duplicate")
        ? `That refill request is already in the clinician queue${r.split(":")[1] ? ` as ticket ${r.split(":")[1]}` : ""} — no duplicate filed, and approval is never promised. This is simulated.`
        : REFILL_DONE_LINE, r.startsWith("duplicate") ? "tts:clinical-duplicate" : "refill-done");
      return;
    }

    if (tag.startsWith("cl-id-")) {
      const stated = tag === "cl-id-maya" ? ["Maya Patel", "1042"]
        : tag === "cl-id-sam" ? ["Sam Rivera", "2077"] : [me, ""];
      const rec = verifyIdentity(stated[0], stated[1]);
      /* The stated identity must BE the caller — stating someone
         else's details never discloses anything. */
      const verified = !!rec && rec.name === me;
      const kind = overlay.kind ?? "results";
      if (!verified) {
        const detail = kind === "results"
          ? "Results enquiry — identity not verified; nothing disclosed (simulated)"
          : "Referral status enquiry — identity not verified; nothing disclosed (simulated)";
        /* D4: file a queue record too — no invisible needs-human
           work; the callback is counted, rowed and closable. A
           repeat failure while one is open files no second ticket. */
        fileIntake(
          { kind, patient: me, detail, enquiry: true,
            state: "Identity not verified — callback to number on file (simulated)",
            queue: "Callback queue — identity not verified",
            turnaround: "Callback within 1 business day (simulated)" },
          { caller: me,
            need: kind === "results" ? "Test results enquiry" : "Referral status enquiry",
            status: "Open — identity not verified, callback to number on file",
            callback: "Callback to the number on file (simulated)",
            outcome: "No status or results information shared — identity not verified (simulated)",
            assignee: "Priya — Reception", identityState: "failed",
            event: ev(kind === "results" ? "results-enquiry" : "referral-enquiry",
              "Identity not verified (simulated)", "Nothing disclosed — callback to number on file"),
            transcript: [...withCaller, { who: "PIP", text: CLINICAL_IDENTITY_FAILED_LINE }] },
        );
        done(CLINICAL_IDENTITY_FAILED_LINE, "clinical-identity-failed");
        return;
      }
      if (kind === "results") { show({ ...overlay, stage: "results-type" }, withCaller); return; }
      /* Referral status: state the caller's stage, ticket the enquiry. */
      const store = loadClinical();
      const ref = store.records.find((r) => r.kind === "referral-out" && r.patient === me);
      const text = ref
        ? `Your ${ref.detail.replace(" (simulated specialist)", "")} is at stage: ${ref.stage}. ${ref.state} PIP can't speed a referral up or promise an appointment — staff update you when the stage changes. This is simulated.`
        : "I don't see a referral on file for you in this simulated demo. I've ticketed it for staff to check — PIP won't guess a status.";
      /* D4: enquiry queue record (not a lifecycle stage) so the
         staff update is counted, rowed and closable. */
      fileIntake(
        { kind: "referral-out", patient: me, enquiry: true,
          detail: ref ? ref.detail : "Referral status enquiry — none on file (simulated)",
          state: ref ? `Status shared — ${ref.stage} (simulated)` : "No referral on file — staff to check (simulated)",
          queue: "Referrals",
          turnaround: "Staff update when the stage changes (simulated)" },
        { caller: me, need: "Referral status enquiry",
          status: "Open — referral status shared, staff to update",
          callback: "Staff update when the stage changes (simulated)",
          outcome: ref
            ? `Referral status shared after identity check: ${ref.stage} (simulated)`
            : "No referral on file in this demo — staff to check (simulated)",
          assignee: "Priya — Reception", identityState: "verified",
          event: ev("referral-enquiry", "Referral status enquiry (simulated)",
            ref ? `${ref.detail} — stage ${ref.stage}` : "No referral on file — staff to check"),
          transcript: [...withCaller, { who: "PIP", text }] },
        { allowDuplicate: true },
      );
      done(text, "tts:referral-status");
      return;
    }

    if (tag.startsWith("cl-test-")) {
      const missingReq = tag === "cl-test-noreq" || tag === "cl-test-notyet";
      const detail = tag === "cl-test-blood" ? "Blood test done last week (simulated)"
        : tag === "cl-test-imaging" ? "Imaging done last week (simulated)"
        : tag === "cl-test-noreq" ? "No requisition — staff to re-issue (simulated)"
        : "Test not yet done — requisition help needed (simulated)";
      const line = missingReq ? RESULTS_NO_REQUISITION_LINE : RESULTS_DONE_LINE;
      const r = fileIntake(
        { kind: "results", patient: me, detail,
          state: missingReq
            ? "Missing requisition — staff to re-issue (simulated)"
            : "Awaiting nurse callback — nothing disclosed (simulated)",
          queue: missingReq ? "Front desk" : "Nurse callback",
          turnaround: missingReq
            ? "Requisition re-issued within 2 business days (simulated)"
            : "Nurse callback within 1 business day (simulated)" },
        { caller: me, need: "Test results enquiry",
          status: missingReq
            ? "Open — missing requisition, staff to re-issue"
            : "Open — results enquiry, nurse callback",
          callback: missingReq
            ? "Staff to re-issue requisition (simulated)"
            : "Nurse callback (simulated) — nothing disclosed by PIP",
          outcome: missingReq
            ? "Missing-requisition branch — staff to re-issue; no result implied (simulated)"
            : "Results enquiry routed to nurse — PIP cannot share or interpret results (simulated)",
          assignee: missingReq ? "Priya — Reception" : "Nurse Alex",
          identityState: "verified",
          event: ev(missingReq ? "results-missing-requisition" : "results-enquiry",
            missingReq ? "Missing requisition (simulated)" : "Results enquiry (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: line }] },
      );
      done(r.startsWith("duplicate")
        ? "That enquiry is already queued — no duplicate filed, and nothing has been disclosed. This is simulated."
        : line, r.startsWith("duplicate") ? "tts:clinical-duplicate"
          : missingReq ? "results-no-requisition" : "results-done");
      return;
    }

    if (tag.startsWith("cl-topic-")) {
      const topic = { "cl-topic-medication": "Question about my medication",
        "cl-topic-careplan": "Question about my care plan",
        "cl-topic-form": "Form or letter for the clinician",
        "cl-topic-other": "Another message for the team" }[tag] ?? "";
      show({ ...overlay, stage: "message-check", topic }, withCaller);
      return;
    }
    if (tag === "cl-msg-send") {
      const toClinician = /medication|Form/.test(overlay.topic ?? "");
      const assignee = toClinician ? "Dr. Lee" : "Nurse Alex";
      const detail = `${overlay.topic} (simulated)`;
      const r = fileIntake(
        { kind: "message", patient: me, detail,
          state: "Message queued for clinician/nurse (simulated)",
          queue: toClinician ? "Clinician messages" : "Nurse messages",
          turnaround: "Reply within 2 business days (simulated)" },
        { caller: me, need: "Message for clinician/nurse",
          status: "Open — clinician message queued",
          callback: `Reply within 2 business days (simulated) — ${assignee}`,
          outcome: "Message routed — PIP cannot give clinical advice; clinician verifies identity before acting (simulated)",
          assignee,
          event: ev("clinician-message", "Clinician message queued (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: MESSAGE_DONE_LINE }] },
      );
      done(r.startsWith("duplicate")
        ? "That message is already queued for the team — no duplicate filed. This is simulated."
        : MESSAGE_DONE_LINE, r.startsWith("duplicate") ? "tts:clinical-duplicate" : "message-done");
      return;
    }

    if (tag.startsWith("cl-phname-")) {
      const pharmacy = tag === "cl-phname-maplewood"
        ? "Maplewood Pharmacy (simulated)" : "Riverside Pharmacy (simulated)";
      show({ ...overlay, stage: "pharmacy-patient", pharmacy }, withCaller);
      return;
    }
    if (tag.startsWith("cl-phpatient-")) {
      const patient = tag === "cl-phpatient-sam" ? "Sam Rivera"
        : tag === "cl-phpatient-nadia" ? "Nadia Hassan" : "Another patient — staff to confirm";
      show({ ...overlay, stage: "pharmacy-type", patient }, withCaller);
      return;
    }
    if (tag.startsWith("cl-phtype-")) {
      const what = tag === "cl-phtype-directions" ? "directions unclear"
        : tag === "cl-phtype-quantity" ? "quantity or repeats unclear"
        : "refill too soon — prescriber to decide";
      const detail = `${overlay.pharmacy} — ${what}`;
      const r = fileIntake(
        { kind: "pharmacy", patient: overlay.patient ?? "Patient", detail,
          state: "Awaiting prescriber answer (simulated)",
          queue: "Pharmacy clarifications",
          turnaround: "Prescriber answer within 1 business day (simulated)" },
        { caller: overlay.pharmacy ?? "Pharmacy (simulated)",
          need: "Pharmacy clarification",
          status: "Open — pharmacy clarification, prescriber to answer",
          callback: "Prescriber/nurse answers the pharmacy (simulated)",
          outcome: "Clarification routed to prescriber — front desk never authorizes medication; prescriber/nurse verifies identity before acting (simulated)",
          assignee: "Dr. Lee",
          event: ev("pharmacy-clarification", "Pharmacy clarification (simulated)",
            `${detail} · patient ${overlay.patient}`),
          transcript: [...withCaller, { who: "PIP", text: PHARMACY_DONE_LINE }] },
      );
      done(r.startsWith("duplicate")
        ? "That clarification is already in the prescriber queue — no duplicate filed. This is simulated."
        : PHARMACY_DONE_LINE, r.startsWith("duplicate") ? "tts:clinical-duplicate" : "pharmacy-done");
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
    const m = matchSpeechToChoice(f.text, clinicalChoices(overlay));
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

/* ---------- section UI ------------------------------------------- */
export function ClinicalSection({
  tickets, setTickets, tick, onSummary, onSelectTicket,
}: {
  tickets: SavedTicket[];
  setTickets: (t: SavedTicket[]) => void;
  tick: number;
  onSummary: (s: ClinicalSummary) => void;
  onSelectTicket: (id: string) => void;
}) {
  const [store, setStore] = useState<ClinicalStore>(() => seedClinical());
  const [notice, setNotice] = useState<string | null>(null);
  const reload = () => setStore(loadClinical());
  useEffect(() => { queueMicrotask(reload); }, [tick, tickets]);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CLINICAL_STORE_KEY) reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    onSummary(clinicalSummary(store));
    (window as unknown as { __pipClinical?: () => ClinicalStore }).__pipClinical = () => store;
  }, [store, onSummary]);

  const commit = (fn: (s: ClinicalStore, t: SavedTicket[]) => string | null) => {
    const s = loadClinical();
    const t = loadTickets();
    const msg = fn(s, t);
    saveClinical(s);
    setStore(s);
    setTickets(mergeWriteTickets(t));
    if (msg) setNotice(msg);
  };

  const summary = clinicalSummary(store);
  const byKind = (k: ClinicalKind) => store.records.filter((r) => r.kind === k && !r.enquiry);

  /* Staff actions — simulated human decisions, labelled as such.
     Guards make double-taps and stale clicks no-ops in words. */
  /* D1: an incomplete (no-bottle) refill can never be clinician-
     approved/declined or pharmacy-notified — the medication is
     unconfirmed. Staff may request bottle details, complete the
     confirming callback (which unlocks clinician review), or route
     to needs-appointment. Guarded here as well as in the buttons. */
  const refillDecision = (id: string,
    kind: "approved" | "appointment" | "declined" | "request-details" | "confirm-details") =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !isOpen(r)) return "That refill request was already decided — no change made.";
      const incomplete = r.state.startsWith("Incomplete");
      if (incomplete && (kind === "approved" || kind === "declined"))
        return "That refill is incomplete — the medication is not confirmed, so it can't be approved or declined yet. Request the bottle details or complete the confirming callback first (simulated).";
      if (!incomplete && (kind === "request-details" || kind === "confirm-details"))
        return "Those bottle details are already confirmed — no change made.";
      const ticketId = ensureTicket(r, t, {
        caller: r.patient, need: "Prescription refill request",
        status: "Open — refill awaiting clinician review",
        callback: "Clinician review (simulated)",
        outcome: "Refill request routed to clinician — clinician verifies identity before acting (simulated)",
        assignee: "Dr. Lee",
        event: ev("refill-requested", "Refill requested (simulated)", r.detail),
      });
      if (kind === "request-details") {
        r.state = "Incomplete — bottle details requested, staff callback pending (simulated)";
        patchTicket(t, ticketId, {
          status: "Open — refill incomplete, staff to confirm",
          clinicalState: r.state, needsHuman: true,
          outcome: "Bottle details requested by staff — medication still not confirmed; staff verifies identity before acting (simulated)",
          callback: "Staff callback to confirm bottle details (simulated)",
        }, ev("refill-incomplete", "Bottle details requested (simulated)",
          "Medication not confirmed — no clinician decision offered"));
        return `Bottle details requested for ${r.patient} (simulated). Ticket ${ticketId} updated.`;
      }
      if (kind === "confirm-details") {
        r.detail = "Bottle details confirmed by staff callback — medication as on bottle (simulated)";
        r.state = "Awaiting clinician review — bottle details confirmed (simulated)";
        r.queue = "Clinician review";
        r.turnaround = "Clinician review within 2 business days (simulated) — approval never promised";
        patchTicket(t, ticketId, {
          status: "Open — refill awaiting clinician review",
          assignee: "Dr. Lee", routedTo: "Dr. Lee", needsHuman: true,
          clinicalState: r.state, clinicalDetail: r.detail,
          clinicalQueue: r.queue, clinicalTurnaround: r.turnaround,
          outcome: "Bottle details confirmed by staff callback — routed to clinician; clinician verifies identity before acting (simulated)",
          callback: `Clinician review (simulated) — ${r.turnaround}`,
        }, ev("refill-requested", "Bottle details confirmed — sent for clinician review (simulated)", r.detail));
        return `${r.patient}: bottle details confirmed — now awaiting clinician review (simulated). Ticket ${ticketId} updated.`;
      }
      const label = kind === "approved" ? "Clinician approved (simulated)"
        : kind === "appointment" ? "Clinician needs an appointment first (simulated)"
        : "Clinician declined (simulated)";
      r.state = kind === "approved"
        ? `${label} — pharmacy notified by clinic staff (simulated)`
        : kind === "appointment"
          ? `${label} — staff to arrange appointment (simulated)`
          : `${label} — staff to tell the patient (simulated)`;
      patchTicket(t, ticketId, {
        status: "Resolved", staffStatus: undefined, needsHuman: false,
        clinicalState: r.state,
        outcome: `${label} — a human decision recorded by PIP, never PIP's own (simulated)`,
        callback: kind === "approved"
          ? "Clinic staff notify the pharmacy (simulated) — PIP sends nothing"
          : kind === "appointment"
            ? "Staff to arrange an appointment (simulated)"
            : "Staff to tell the patient (simulated)",
      }, ev("refill-decision", `${label}`, r.detail));
      return `${r.patient}: ${label.toLowerCase()}. Ticket ${ticketId} updated (simulated).`;
    });

  const resultsAction = (id: string, kind: "callback" | "requisition") =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !isOpen(r)) return "That results enquiry was already closed — no change made.";
      if (kind === "callback" && !r.state.startsWith("Awaiting"))
        return "That enquiry is waiting on a requisition, not a nurse callback.";
      if (kind === "requisition" && !r.state.startsWith("Missing"))
        return "That enquiry has no missing requisition to re-issue.";
      r.state = kind === "callback"
        ? "Nurse callback completed (simulated)"
        : "Requisition re-issued by staff (simulated)";
      const ticketId = ensureTicket(r, t, {
        caller: r.patient, need: "Test results enquiry",
        status: "Open — results enquiry", callback: "Nurse callback (simulated)",
        outcome: "Results enquiry routed — nothing disclosed by PIP (simulated)",
        assignee: "Nurse Alex",
        event: ev("results-enquiry", "Results enquiry (simulated)", r.detail),
      });
      patchTicket(t, ticketId, {
        status: "Resolved", staffStatus: undefined, needsHuman: false,
        clinicalState: r.state,
        outcome: kind === "callback"
          ? "Nurse callback completed — results discussed by the nurse, never by PIP (simulated)"
          : "Requisition re-issued by staff (simulated) — no result implied",
      }, ev("results-callback",
        kind === "callback" ? "Nurse callback completed (simulated)" : "Requisition re-issued (simulated)",
        r.detail));
      return `${r.patient}: ${r.state.toLowerCase()}. Ticket ${ticketId} updated.`;
    });

  const messageAction = (id: string) =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !isOpen(r)) return "That message was already answered — no change made.";
      r.state = "Clinician/nurse replied (simulated)";
      const ticketId = ensureTicket(r, t, {
        caller: r.patient, need: "Message for clinician/nurse",
        status: "Open — clinician message queued",
        callback: "Reply within 2 business days (simulated)",
        outcome: "Message routed (simulated)", assignee: "Nurse Alex",
        event: ev("clinician-message", "Clinician message queued (simulated)", r.detail),
      });
      patchTicket(t, ticketId, {
        status: "Resolved", staffStatus: undefined, needsHuman: false,
        clinicalState: r.state,
        outcome: "Clinician/nurse replied — PIP gave no clinical advice (simulated)",
      }, ev("clinician-message", "Clinician/nurse replied (simulated)", r.detail));
      return `${r.patient}'s message answered by the team (simulated). Ticket ${ticketId} updated.`;
    });

  /* D7: double-tap guard — the advance button disables during the
     transition and a repeat tap for the same referral inside
     300 ms is a no-op in words; the expected-stage check makes a
     stale click harmless. One stage per deliberate tap. */
  const [advancingId, setAdvancingId] = useState<string | null>(null);
  const referralAdvance = (id: string, expectedStage?: string) => {
    if (advancingId === id) {
      setNotice("That referral just moved — one stage at a time (simulated).");
      return;
    }
    setAdvancingId(id);
    setTimeout(() => setAdvancingId((cur) => (cur === id ? null : cur)), 300);
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || r.kind !== "referral-out" || r.enquiry) return null;
      if (expectedStage && r.stage !== expectedStage)
        return "That referral already moved — one stage at a time (simulated).";
      const i = REFERRAL_STAGES.indexOf((r.stage ?? "Requested") as typeof REFERRAL_STAGES[number]);
      if (i < 0 || i >= REFERRAL_STAGES.length - 1)
        return "That referral is at its final stage — consult note received (simulated).";
      const next = REFERRAL_STAGES[i + 1];
      r.stage = next;
      r.state = {
        Requested: "Referral requested — not yet sent (simulated)",
        Sent: "Referral sent — awaiting receipt (simulated)",
        Received: "Referral received by specialist office (simulated)",
        "Info needed": "Info needed by specialist office (simulated)",
        Booked: "Specialist appointment booked (simulated)",
        "Consult note received": "Consult note received — referral complete (simulated)",
      }[next];
      const ticketId = ensureTicket(r, t, {
        caller: r.patient, need: "Outbound referral tracking",
        status: "Open — referral in progress",
        callback: "Staff update when the stage changes (simulated)",
        outcome: "Referral tracked by staff (simulated)",
        assignee: "Priya — Reception", needsHuman: false,
        event: ev("referral-stage", "Referral stage (simulated)", `${r.detail} — ${r.stage}`),
      });
      patchTicket(t, ticketId, {
        status: next === "Consult note received" ? "Resolved" : "Open — referral in progress",
        staffStatus: undefined, needsHuman: false, clinicalState: r.state,
        outcome: `Referral stage: ${next} (simulated)${r.stage === "Booked" && i === 3 ? " — requested info supplied by staff" : ""}`,
      }, ev("referral-stage", `Referral stage: ${next} (simulated)`, `${r.detail} — ${next}`));
      return `${r.patient}'s referral moved to ${next} (simulated). Ticket ${ticketId} updated.`;
    });
  };

  /* D4: close an identity/referral enquiry — the promised callback
     or staff update, completed by a human (simulated). */
  const enquiryAction = (id: string) =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !r.enquiry || !isOpen(r))
        return "That enquiry was already closed — no change made.";
      const identityFailed = r.state.startsWith("Identity not verified");
      r.state = identityFailed
        ? "Enquiry closed — callback to number on file completed (simulated)"
        : "Enquiry closed — staff update completed (simulated)";
      const ticketId = ensureTicket(r, t, {
        caller: r.patient, need: "Clinical enquiry",
        status: "Open — enquiry", callback: "Staff callback/update (simulated)",
        outcome: "Enquiry queued for staff (simulated)",
        assignee: "Priya — Reception",
        event: ev("referral-enquiry", "Enquiry queued (simulated)", r.detail),
      });
      patchTicket(t, ticketId, {
        status: "Resolved", staffStatus: undefined, needsHuman: false,
        clinicalState: r.state,
        outcome: identityFailed
          ? "Callback to the number on file completed by staff — nothing was disclosed by PIP (simulated)"
          : "Referral enquiry closed by staff (simulated)",
      }, ev(identityFailed ? "results-enquiry" : "referral-enquiry",
        identityFailed ? "Callback to number on file completed (simulated)"
          : "Referral enquiry closed (simulated)", r.detail));
      return `${r.patient}: enquiry closed (simulated). Ticket ${ticketId} updated.`;
    });

  const inboundAction = (id: string, kind: "request" | "received" | "accept" | "return") =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || r.kind !== "referral-in") return null;
      if (!isOpen(r)) return "That inbound referral was already closed — no change made.";
      const missing = r.missing ?? [];
      if (kind === "request" && missing.length === 0)
        return "That referral is complete — nothing to request.";
      if (kind === "received" && !r.state.startsWith("Info requested"))
        return "Request the missing info first, then mark it received.";
      if (kind === "accept" && missing.length > 0)
        return `That referral is incomplete (${missing.join(", ").toLowerCase()} missing) — it can't be accepted for clinician review yet (simulated).`;
      const ensure = (assignee: string) => ensureTicket(r, t, {
        caller: r.sender ?? "Referring office (simulated)",
        need: "Inbound referral completeness check",
        status: "Open — inbound referral check",
        callback: "Completeness check (simulated)",
        outcome: "Inbound referral checked by staff (simulated)",
        assignee, needsHuman: false,
        event: ev("referral-inbound", "Inbound referral received (simulated)",
          `${r.patient} from ${r.sender}`),
      });
      if (kind === "request") {
        r.state = "Info requested from sender (simulated)";
        const ticketId = ensure("Priya — Reception");
        patchTicket(t, ticketId, { clinicalState: r.state, needsHuman: true,
          outcome: `Missing info requested from sender: ${missing.join(", ")} (simulated)` },
          ev("referral-inbound", "Missing info requested (simulated)", missing.join(", ")));
        return `Missing info requested for ${r.patient}'s referral (simulated). Ticket ${ticketId} updated.`;
      }
      if (kind === "received") {
        r.missing = [];
        r.state = "Complete — ready for clinician review (simulated)";
        const ticketId = ensure("Priya — Reception");
        patchTicket(t, ticketId, { clinicalState: r.state, needsHuman: false,
          outcome: "Missing info received — referral complete (simulated)" },
          ev("referral-inbound", "Missing info received (simulated)", r.patient));
        return `${r.patient}'s referral is now complete (simulated). Ticket ${ticketId} updated.`;
      }
      if (kind === "accept") {
        r.state = "Accepted for clinician review (simulated)";
        const ticketId = ensure("Dr. Lee");
        patchTicket(t, ticketId, { status: "Resolved", staffStatus: undefined,
          needsHuman: false, assignee: "Dr. Lee", routedTo: "Dr. Lee",
          clinicalState: r.state,
          outcome: "Accepted for clinician review — a staff/clinician decision, never PIP's (simulated)" },
          ev("referral-inbound", "Accepted for clinician review (simulated)", r.patient));
        return `${r.patient}'s referral accepted for clinician review (simulated). Ticket ${ticketId} updated.`;
      }
      r.state = "Returned to sender (simulated)";
      const ticketId = ensure("Priya — Reception");
      patchTicket(t, ticketId, { status: "Resolved", staffStatus: undefined,
        needsHuman: false, clinicalState: r.state,
        outcome: "Returned to sender by staff (simulated) — PIP made no clinical decision" },
        ev("referral-returned", "Referral returned to sender (simulated)", r.patient));
      return `${r.patient}'s referral returned to sender (simulated). Ticket ${ticketId} updated.`;
    });

  const pharmacyAction = (id: string, kind: "prescriber" | "nurse" | "answered" | "duplicate") =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !isOpen(r)) return "That clarification was already closed — no change made.";
      const ensure = (assignee: string) => ensureTicket(r, t, {
        caller: r.detail.split(" — ")[0], need: "Pharmacy clarification",
        status: "Open — pharmacy clarification, prescriber to answer",
        callback: "Prescriber/nurse answers the pharmacy (simulated)",
        outcome: "Clarification routed — front desk never authorizes; prescriber/nurse verifies identity before acting (simulated)",
        assignee,
        event: ev("pharmacy-clarification", "Pharmacy clarification (simulated)", r.detail),
      });
      if (kind === "prescriber" || kind === "nurse") {
        const assignee = kind === "prescriber" ? "Dr. Lee" : "Nurse Alex";
        r.state = kind === "prescriber"
          ? "Awaiting prescriber answer (simulated)" : "Awaiting nurse answer (simulated)";
        const ticketId = ensure(assignee);
        patchTicket(t, ticketId, { assignee, routedTo: assignee, clinicalState: r.state },
          ev("pharmacy-clarification", `Routed to ${assignee} (simulated)`, r.detail));
        return `Clarification for ${r.patient} routed to ${assignee} (simulated). Ticket ${ticketId} updated.`;
      }
      r.state = kind === "answered"
        ? "Answered by clinician (simulated)" : "Closed as duplicate (simulated)";
      const ticketId = ensure("Dr. Lee");
      patchTicket(t, ticketId, { status: "Resolved", staffStatus: undefined,
        needsHuman: false, clinicalState: r.state,
        outcome: kind === "answered"
          ? "Answered by the clinician — a human answer, never PIP's or the front desk's (simulated)"
          : "Closed as duplicate by staff (simulated)" },
        ev("pharmacy-answered",
          kind === "answered" ? "Pharmacy answered by clinician (simulated)" : "Pharmacy clarification closed as duplicate (simulated)",
          r.detail));
      return `Clarification for ${r.patient}: ${r.state.toLowerCase()}. Ticket ${ticketId} updated.`;
    });

  const row = (r: ClinicalRecord, actions: ReactNode) => (
    <li key={r.id} className="lifecycle-row">
      <span className="live-conv-main">
        <b>{r.patient} — {r.detail}</b>
        <small>
          {r.state} · Queue: {r.queue} · {r.turnaround}
          {r.sender ? ` · From: ${r.sender}` : ""}
          {r.missing && r.missing.length > 0
            ? ` · Missing: ${r.missing.join(", ")}` : ""}
          {r.kind === "referral-in" && (r.missing ?? []).length === 0
            ? " · Checklist complete: reason, documents, contact" : ""}
          {" "}· {r.source}
          {r.ticketId ? (
            <> · <button type="button" className="ctl" onClick={() => onSelectTicket(r.ticketId as string)}
              aria-label={`Open ticket ${r.ticketId} for ${r.patient}`}>Ticket {r.ticketId}</button></>
          ) : " · No ticket yet — filed when staff act"}
        </small>
      </span>
      {isOpen(r) && actions ? <span className="lifecycle-actions">{actions}</span> : null}
    </li>
  );

  const btn = (label: string, aria: string, onClick: () => void, disabled = false) => (
    <button type="button" className="chip" aria-label={aria} onClick={onClick} disabled={disabled}>{label}</button>
  );

  return (
    <section className="tickets" id="clinical"
      aria-label="Clinical request queues — simulated">
      <div className="tickets-head">
        <div>
          <p className="eyebrow">Clinical-adjacent routing · Simulated</p>
          <h3>Refills, results, referrals — routed, never decided.</h3>
          <p className="tickets-sub">
            PIP takes structured intake and routes it to a human queue.
            A clinician reviews every refill request — PIP can&rsquo;t
            approve medication. PIP never discloses or interprets
            results, and never gives clinical advice. No real
            telephony, SMS, email, fax or eReferral is sent; seeded
            people, medications and pharmacies are synthetic samples.
            Staff decisions below are simulated human decisions.
          </p>
          <p className="tickets-sub" role="status">
            {summary.refills} refill{summary.refills === 1 ? "" : "s"} awaiting
            clinician review · {summary.results} results enquir
            {summary.results === 1 ? "y" : "ies"} open ·{" "}
            {summary.referralsOut} outbound referral
            {summary.referralsOut === 1 ? "" : "s"} in progress ·{" "}
            {summary.referralsIn} inbound referral
            {summary.referralsIn === 1 ? "" : "s"} to check ·{" "}
            {summary.messages} clinician message
            {summary.messages === 1 ? "" : "s"} queued ·{" "}
            {summary.pharmacy} pharmacy clarification
            {summary.pharmacy === 1 ? "" : "s"} open ·{" "}
            {summary.enquiries} identity/referral enquir
            {summary.enquiries === 1 ? "y" : "ies"} awaiting
            callback/staff update (simulated).
          </p>
          {notice ? <p className="ticket-hint" role="status">{notice}</p> : null}
        </div>
      </div>

      <div className="lifecycle-grid">
        <div className="cc-panel" aria-label="Refill queue — clinician review (simulated)">
          <h4>Refill queue — clinician review (simulated)</h4>
          <p className="cc-sub">
            Approval is never promised and never PIP&rsquo;s to give.
            Take a request on the call: &ldquo;Refill, results or
            referral&rdquo; → &ldquo;Prescription refill&rdquo;.
          </p>
          {byKind("refill").length === 0 ? (
            <p className="cc-empty">No refill requests yet — take one on the simulated call above.</p>
          ) : (
            <ul className="live-conv-list">
              {byKind("refill").map((r) => row(r, r.state.startsWith("Incomplete") ? <>
                {btn("Request bottle details (simulated)", `Request bottle details for ${r.patient} simulated`, () => refillDecision(r.id, "request-details"))}
                {btn("Callback completed — bottle details confirmed (simulated)", `Callback completed bottle details confirmed for ${r.patient} simulated`, () => refillDecision(r.id, "confirm-details"))}
                {btn("Needs appointment first (simulated)", `Clinician needs appointment first for ${r.patient} simulated`, () => refillDecision(r.id, "appointment"))}
              </> : <>
                {btn("Clinician approved (simulated)", `Clinician approved refill for ${r.patient} simulated`, () => refillDecision(r.id, "approved"))}
                {btn("Needs appointment first (simulated)", `Clinician needs appointment first for ${r.patient} simulated`, () => refillDecision(r.id, "appointment"))}
                {btn("Clinician declined (simulated)", `Clinician declined refill for ${r.patient} simulated`, () => refillDecision(r.id, "declined"))}
              </>))}
            </ul>
          )}
        </div>

        <div className="cc-panel" aria-label="Results and clinician messages (simulated)">
          <h4>Results enquiries &amp; clinician messages (simulated)</h4>
          <p className="cc-sub">
            Nothing is disclosed here — a nurse calls back about
            results, and a clinician or nurse replies to messages.
          </p>
          {[...byKind("results"), ...byKind("message")].length === 0 ? (
            <p className="cc-empty">No results enquiries or messages yet — take one on the simulated call above.</p>
          ) : (
            <ul className="live-conv-list">
              {byKind("results").map((r) => row(r, r.state.startsWith("Missing") ? <>
                {btn("Requisition re-issued by staff (simulated)", `Requisition re-issued for ${r.patient} simulated`, () => resultsAction(r.id, "requisition"))}
              </> : <>
                {btn("Nurse callback completed (simulated)", `Nurse callback completed for ${r.patient} simulated`, () => resultsAction(r.id, "callback"))}
              </>))}
              {byKind("message").map((r) => row(r, <>
                {btn("Clinician/nurse replied (simulated)", `Clinician or nurse replied to ${r.patient} simulated`, () => messageAction(r.id))}
              </>))}
            </ul>
          )}
        </div>

        <div className="cc-panel" aria-label="Outbound referrals (simulated)">
          <h4>Outbound referrals (simulated)</h4>
          <p className="cc-sub">
            Requested → Sent → Received → Info needed → Booked →
            Consult note received. One stage at a time; PIP
            can&rsquo;t speed a referral up.
          </p>
          <ul className="live-conv-list">
            {byKind("referral-out").map((r) => {
              const i = REFERRAL_STAGES.indexOf((r.stage ?? "Requested") as typeof REFERRAL_STAGES[number]);
              const next = REFERRAL_STAGES[i + 1];
              return row(r, next ? <>
                {btn(`Advance to ${next} (simulated)`,
                  `Advance referral for ${r.patient} to ${next} simulated`,
                  () => referralAdvance(r.id, r.stage), advancingId === r.id)}
              </> : null);
            })}
          </ul>
        </div>

        <div className="cc-panel" aria-label="Inbound referral completeness queue (simulated)">
          <h4>Inbound referrals — completeness check (simulated)</h4>
          <p className="cc-sub">
            Checklist: reason for referral, supporting documents,
            patient contact. Incomplete referrals can&rsquo;t be
            accepted for clinician review.
          </p>
          <ul className="live-conv-list">
            {byKind("referral-in").map((r) => row(r, <>
              {(r.missing ?? []).length > 0 && !r.state.startsWith("Info requested")
                ? btn("Request missing info (simulated)", `Request missing info for inbound referral ${r.patient} simulated`, () => inboundAction(r.id, "request")) : null}
              {r.state.startsWith("Info requested")
                ? btn("Mark info received (simulated)", `Mark info received for inbound referral ${r.patient} simulated`, () => inboundAction(r.id, "received")) : null}
              {btn("Accept for clinician review (simulated)", `Accept inbound referral ${r.patient} for clinician review simulated`, () => inboundAction(r.id, "accept"))}
              {btn("Return to sender (simulated)", `Return inbound referral ${r.patient} to sender simulated`, () => inboundAction(r.id, "return"))}
            </>))}
          </ul>
        </div>

        <div className="cc-panel" aria-label="Pharmacy clarification queue (simulated)">
          <h4>Pharmacy clarifications (simulated)</h4>
          <p className="cc-sub">
            Clarifications go to the prescriber or nurse — the front
            desk never authorizes medication.
          </p>
          <ul className="live-conv-list">
            {byKind("pharmacy").map((r) => row(r, <>
              {btn("Route to prescriber (simulated)", `Route pharmacy clarification for ${r.patient} to prescriber simulated`, () => pharmacyAction(r.id, "prescriber"))}
              {btn("Route to nurse (simulated)", `Route pharmacy clarification for ${r.patient} to nurse simulated`, () => pharmacyAction(r.id, "nurse"))}
              {btn("Answered by clinician (simulated)", `Pharmacy clarification for ${r.patient} answered by clinician simulated`, () => pharmacyAction(r.id, "answered"))}
              {btn("Close as duplicate (simulated)", `Close pharmacy clarification for ${r.patient} as duplicate simulated`, () => pharmacyAction(r.id, "duplicate"))}
            </>))}
          </ul>
        </div>

        <div className="cc-panel" aria-label="Identity and referral enquiries callback queue (simulated)">
          <h4>Identity &amp; referral enquiries — callback queue (simulated)</h4>
          <p className="cc-sub">
            Identity not verified means nothing was disclosed — staff
            call back on the number on file. Referral enquiries wait
            for a staff update. Every open enquiry is counted above.
          </p>
          {store.records.filter((r) => r.enquiry).length === 0 ? (
            <p className="cc-empty">No identity or referral enquiries yet.</p>
          ) : (
            <ul className="live-conv-list">
              {store.records.filter((r) => r.enquiry).map((r) => row(r, <>
                {btn("Callback / staff update completed (simulated)",
                  `Close enquiry for ${r.patient} — ${r.detail} simulated`,
                  () => enquiryAction(r.id))}
              </>))}
            </ul>
          )}
        </div>
      </div>
      <p className="demo-fineprint">
        Simulated demo — synthetic data only. PIP routes clinical-adjacent
        requests to humans; it never approves medication, discloses
        results, or gives clinical advice.
      </p>
    </section>
  );
}
