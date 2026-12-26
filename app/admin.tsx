"use client";

/* ---------- Phase 12: admin, coverage & money ----------
   New-patient intake checklist, coverage/billing enquiry + sample
   fee schedule, missed-fee dispute/waiver review, documents/
   records requests, contact updates. This module owns the admin
   store, its transitions, the section UI and the in-call overlay;
   app/demo.tsx owns call state. See docs/PHASE12.md.
   HARD BOUNDARIES: no real payment collection and no card details
   ever (no field asks for them); no real eligibility/OHIP
   verification (PIP says it can't verify and routes to staff);
   fee amounts only from the labelled sample fee schedule in
   Business profile settings; waiver decisions are human
   (labelled simulated staff decisions) — PIP never waives or
   charges; records requests are identity-gated and never
   released by PIP; contact updates are identity-gated, confirmed
   back, old value retained. Everything simulated, synthetic. */

import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  allocTicketNumber,
  appendTimeline,
  loadTickets,
  mergeWriteTickets,
  type AdminSummary,
  type BusinessProfile,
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

export const ADMIN_STORE_KEY = "pip-admin-v1";

/* Fixed spoken lines — recordings say exactly this (Kokoro ×3,
   scripts/gen-voices-phase12.py). Dynamic lines (fee quotes,
   confirm summaries, contact confirm-back) use tts: exact text.
   The identity ask reuses the Phase 11 recording, same words. */
export const ADMIN_MENU_LINE =
  "I can help with intake, coverage or billing, a missed-appointment fee, records, or contact details. I can't verify coverage, waive fees, release records, or take payment.";
export const ADMIN_IDENTITY_ASK_LINE =
  "For that, please state your full name and your case reference. Please don't share a health-card number.";
export const ADMIN_IDENTITY_FAILED_LINE =
  "I couldn't verify those details, so I can't share or change any account, records or contact information. I've ticketed a callback to the number on file instead.";
export const INTAKE_DONE_LINE =
  "Your intake checklist is filed for the front desk, with the forms list to complete before your first visit. Staff check it and call if anything is missing. This is simulated.";
export const BILLING_DONE_LINE =
  "I've ticketed that for staff review. PIP can't verify coverage or OHIP eligibility — staff check your coverage and confirm any amount. This is simulated.";
export const WAIVER_DONE_LINE =
  "Your waiver review request is ticketed. A person decides — PIP never waives or charges a fee, and no outcome is promised. This is simulated.";
export const RECORDS_DONE_LINE =
  "Your records request is ticketed for staff. PIP never releases records — staff need your signed consent and an ID check first. This is simulated.";
export const CONTACT_DONE_LINE =
  "Your contact update is ticketed for staff to apply, and the old value stays on the ticket. This is simulated.";

export type AdminKind = NonNullable<SavedTicket["adminKind"]>;

export type AdminRecord = {
  id: string;
  kind: AdminKind;
  patient: string;
  detail: string;
  state: string;
  queue: string;
  turnaround: string;
  fee?: string;
  source: string;
  ticketId?: string;
  /* identity-failed enquiry queue record (Phase 11 D4 pattern) */
  enquiry?: boolean;
  /* N1: closed by generic inbox resolve — no decision implied */
  closed?: boolean;
};

export type AdminStore = { records: AdminRecord[]; seq: number };

/* Sample fee schedule wording — amounts always from settings. */
export const missedFeeText = (p: BusinessProfile) =>
  `Sample missed-appointment fee: $${p.missedFee} (sample schedule — staff confirm)`;
export const recordsFeeText = (p: BusinessProfile) =>
  `Sample copy-of-records fee: $${p.recordsFee} (sample schedule — staff confirm)`;
export const formFeeText = (p: BusinessProfile) =>
  `Sample form-completion fee: $${p.formFee} (sample schedule — staff confirm)`;
export const uninsuredFeeText = (p: BusinessProfile) =>
  `Sample uninsured-visit fee: $${p.uninsuredFee} (sample schedule — staff confirm)`;

/* Synthetic sample contact values on file, for confirm-back. */
const SAMPLE_CONTACTS: Record<string, Record<string, string>> = {
  "Maya Patel": {
    Phone: "Phone ending 7781 (sample)",
    Email: "maya.sample@example.invalid (sample)",
    Address: "9 Sample Avenue, Toronto (simulated)",
    Pharmacy: "Maplewood Pharmacy (simulated)",
  },
  "Sam Rivera": {
    Phone: "Phone ending 3310 (sample)",
    Email: "sam.sample@example.invalid (sample)",
    Address: "21 Sample Road, Toronto (simulated)",
    Pharmacy: "Riverside Pharmacy (simulated)",
  },
};
const newSampleValue = (field: string, old: string): string =>
  field === "Phone" ? "Phone ending 0142 (sample)"
  : field === "Email" ? "new.sample@example.invalid (sample)"
  : field === "Address" ? "14 Sample Street, Toronto (simulated)"
  : old.startsWith("Maplewood")
    ? "Riverside Pharmacy (simulated)" : "Maplewood Pharmacy (simulated)";

const seed = (
  id: string, kind: AdminKind, patient: string, detail: string,
  state: string, queue: string, turnaround: string,
): AdminRecord => ({
  id, kind, patient, detail, state, queue, turnaround,
  source: "Sample seed (synthetic)",
});

export function seedAdmin(): AdminStore {
  return {
    seq: 100,
    records: [
      seed("adm-intake-elena", "intake", "Elena Petrova",
        "Demographics as stated (synthetic) · Coverage: Extended health (sample) · Pharmacy: Maplewood Pharmacy (simulated) · Records transfer: staff to confirm · Forms: intake form, privacy consent",
        "Intake checklist filed — forms outstanding (simulated)",
        "New-patient intake", "Staff check the checklist within 2 business days (simulated)"),
      seed("adm-billing-grace", "billing", "Grace Liu",
        "Receipt requested for a past visit (simulated)",
        "Receipt requested — staff to issue (simulated)",
        "Coverage & billing", "Staff issue within 2 business days (simulated)"),
      seed("adm-waiver-nadia", "waiver", "Nadia Hassan",
        "Missed-appointment fee waiver review · Reason: I was ill or it was an emergency",
        "Waiver review requested — human decision pending (simulated)",
        "Missed-fee & waiver review", "Staff decision within 3 business days (simulated)"),
      seed("adm-waiver-tom", "waiver", "Tom Becker",
        "Missed-appointment fee outstanding (sample schedule — staff confirm the amount)",
        "Missed fee outstanding — staff to issue invoice (simulated)",
        "Missed-fee & waiver review", "Staff issue the invoice (simulated) — no card details taken by PIP"),
      seed("adm-records-chris", "records", "Chris Novak",
        "Copy of my records · Delivery: Pick up with ID (simulated) · Consent + ID check by staff before release",
        "Records request filed — awaiting signed consent (simulated)",
        "Documents & records", "Within 10 business days after consent + ID check (simulated)"),
      seed("adm-contact-ruth", "contact", "Ruth Adler",
        "Phone: Phone ending 5520 (sample) → Phone ending 0142 (sample) (sample values; old value retained)",
        "Contact update filed — staff to apply (simulated)",
        "Contact updates", "Staff apply within 2 business days (simulated)"),
    ],
  };
}

/* D-C1: validate every stored record on load — incomplete
   records are dropped (no admin/fee/records state is ever
   fabricated), wrong-typed optional fields stripped, valid
   records untouched. A store whose shape is wrong reseeds. */
export function loadAdmin(): AdminStore {
  try {
    const raw = storageGet(ADMIN_STORE_KEY);
    if (raw === null) return seedAdmin(); /* D-W6 audit */
    const p: unknown = JSON.parse(raw);
    if (!isRecord(p) || !Array.isArray(p.records)) return seedAdmin();
    const records = dedupeById(cleanList<AdminRecord>(p.records, (x) =>
      cleanRecord<AdminRecord>(x,
        ["id", "patient", "detail", "state", "queue", "turnaround", "source"],
        { fee: "string", ticketId: "string",
          enquiry: "boolean", closed: "boolean" },
        { kind: ["intake", "billing", "waiver", "records", "contact"] })));
    noteIgnored("the admin queue store", p.records.length - records.length);
    return { records, seq: safeSeq(p.seq, records.map((r) => r.id)) };
  } catch {
    return seedAdmin();
  }
}
export function saveAdmin(store: AdminStore): void {
  try {
    storageSet(ADMIN_STORE_KEY, JSON.stringify(store));
  } catch { /* D-C2: in-memory state still updates */ noteSaveFailed(); }
}
export function clearAdminStore(): void {
  try { storageRemove(ADMIN_STORE_KEY); } catch { /* nothing to clear */ }
}

const OPEN_STATE =
  /^(Intake checklist|Forms pack|Callback needed|Coverage question|Fee quote|Receipt requested|Charge disputed|Waiver review|Waiver declined|Missed fee|Payment route|Records request filed|Signed consent|ID verified|Contact update|Callback to confirm|Identity not verified)/;
const isOpen = (r: AdminRecord): boolean =>
  !r.closed && OPEN_STATE.test(r.state);

export function adminSummary(store: AdminStore): AdminSummary {
  const open = (k: AdminKind) =>
    store.records.filter((r) => r.kind === k && !r.enquiry && isOpen(r)).length;
  return {
    intake: open("intake"), billing: open("billing"),
    waiver: open("waiver"), records: open("records"),
    contact: open("contact"),
    enquiries: store.records.filter((r) => r.enquiry && isOpen(r)).length,
  };
}

/* N1: generic inbox "Mark resolved" closes the linked open admin
   record too, so queue counts stay consistent. Housekeeping only
   — it never waives a fee, releases records, applies a contact
   change or records a payment. */
export function closeAdminForTicket(ticketId: string): string | null {
  const store = loadAdmin();
  const r = store.records.find((x) => x.ticketId === ticketId && isOpen(x));
  if (!r) return null;
  r.closed = true;
  r.state = "Closed by staff from inbox — no waiver, release, payment or update made by PIP (simulated)";
  saveAdmin(store);
  return r.state;
}

/* Demo wiring helpers (split before growing demo.tsx). */
export const preserveAdmin = (t: SavedTicket) => ({
  adminKind: t.adminKind, adminState: t.adminState,
  adminQueue: t.adminQueue, adminDetail: t.adminDetail,
  adminTurnaround: t.adminTurnaround, adminFee: t.adminFee,
});
export const adminExtras = (t: SavedTicket | null) =>
  t ? preserveAdmin(t) : {};
export function AdminInboxLine({ t }: { t: SavedTicket }) {
  if (!t.adminKind) return null;
  return (
    <small className="row-callback">
      Admin ({t.adminKind}): {t.adminState ?? ""} · {t.adminQueue ?? ""}
      {t.adminFee ? ` · ${t.adminFee}` : ""}
    </small>
  );
}
/* Entry chips, moved verbatim from demo.tsx (Phase 12 chip added)
   to fund the demo wiring under the per-file cap. */
export function EntryChips(p: {
  onUrgent: () => void; onFaq: () => void; onIdentity: () => void;
  onConfirm: () => void; onLate: () => void; onClinical: () => void;
  onAdmin: () => void; onOperations: () => void; onFrontDesk: () => void;
  onHandoff: () => void;
}) {
  return (
    <>
      <div className="safety-chips" role="group" aria-label="Safety and clinic help — simulated">
        <button type="button" className="chip urgent-chip" onClick={p.onUrgent}>
          This is urgent
        </button>
        <button type="button" className="chip" onClick={p.onFaq}>
          Clinic questions
        </button>
        <button type="button" className="chip" onClick={p.onIdentity}>
          My appointment details
        </button>
        <button type="button" className="chip" onClick={p.onConfirm}>
          Confirm my appointment
        </button>
        <button type="button" className="chip" onClick={p.onLate}>
          I&rsquo;m running late
        </button>
        <button type="button" className="chip" onClick={p.onClinical}>
          Refill, results or referral
        </button>
        <button type="button" className="chip" onClick={p.onAdmin}>
          Admin, coverage or fees
        </button>
        <button type="button" className="chip" onClick={p.onOperations}>
          Queue, messages &amp; preferences
        </button>
        <button type="button" className="chip" onClick={p.onFrontDesk}>
          Recalls, check-in &amp; check-out
        </button>
      </div>
      <button type="button" className="ctl handoff-btn" onClick={p.onHandoff}>
        Speak to a person
      </button>
    </>
  );
}

/* ---------- ticket helpers (same store as every other ticket) --- */
const ev = (type: string, label: string, detail: string): TicketEvent =>
  ({ type, label, detail, at: new Date().toISOString() });

function newAdminTicket(input: {
  caller: string; need: string; status: string; callback: string;
  outcome: string; kind: AdminKind; state: string; queue: string;
  detail: string; turnaround: string; fee?: string;
  needsHuman?: boolean; identityState?: "verified" | "failed";
  event: TicketEvent; transcript: Turn[];
}): SavedTicket {
  const now = new Date().toISOString();
  return {
    id: `PIP-${allocTicketNumber()}`,
    scenario: "Admin, coverage & money (simulated)",
    caller: input.caller, need: input.need, status: input.status,
    slot: "—", preferred: "—",
    callback: input.callback, outcome: input.outcome,
    transcript: input.transcript,
    createdAt: now, updatedAt: now,
    assignee: "Priya — Reception", routedTo: "Priya — Reception",
    routingReason: `Admin, coverage & money — ${input.queue} (simulated)`,
    routingRule: "R6", assigneeSource: "routing", reviewState: "New",
    needsHuman: input.needsHuman ?? true,
    ...(input.identityState ? { identityState: input.identityState } : {}),
    adminKind: input.kind, adminState: input.state,
    adminQueue: input.queue, adminDetail: input.detail,
    adminTurnaround: input.turnaround,
    ...(input.fee ? { adminFee: input.fee } : {}),
    timeline: appendTimeline(undefined, [
      { type: "ticket-created", label: "Ticket created", at: now },
      { type: "routed", label: "Routed to Priya — Reception",
        detail: `Admin, coverage & money — ${input.queue} (simulated) (R6)`, at: now },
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

const KIND_EVENT: Record<AdminKind, [string, string]> = {
  intake: ["intake-filed", "Intake checklist filed (simulated)"],
  billing: ["billing-enquiry", "Coverage/billing enquiry (simulated)"],
  waiver: ["waiver-requested", "Missed-fee review requested (simulated)"],
  records: ["records-requested", "Records request filed (simulated)"],
  contact: ["contact-update", "Contact update filed (simulated)"],
};
const KIND_NEED: Record<AdminKind, string> = {
  intake: "New-patient intake checklist",
  billing: "Coverage / billing enquiry",
  waiver: "Missed-appointment fee review",
  records: "Documents / records request",
  contact: "Contact detail update",
};

/* File the record's ticket if it has none yet (seeded records only
   get a ticket when someone acts — nothing is fabricated). */
function ensureTicket(r: AdminRecord, tickets: SavedTicket[]): string {
  if (r.ticketId && tickets.some((t) => t.id === r.ticketId)) return r.ticketId;
  const [type, label] = KIND_EVENT[r.kind];
  const ticket = newAdminTicket({
    caller: r.patient, need: KIND_NEED[r.kind],
    status: "Open — admin queue", callback: r.turnaround,
    outcome: "Admin request routed to staff — PIP never verifies coverage, waives fees, releases records or takes payment (simulated)",
    kind: r.kind, state: r.state, queue: r.queue, detail: r.detail,
    turnaround: r.turnaround, fee: r.fee,
    event: ev(type, label, r.detail),
    transcript: [{ who: "PIP", text: `Simulated admin queue record: ${r.patient} — ${r.detail}. ${r.state}. No real message was sent.` }],
  });
  r.ticketId = ticket.id;
  tickets.push(ticket);
  return ticket.id;
}

/* ---------- in-call overlay definitions -------------------------- */
export type AdminOverlay = {
  stage:
    | "menu" | "intake-demo" | "intake-coverage" | "intake-pharmacy"
    | "intake-transfer" | "intake-confirm" | "billing-type"
    | "identity" | "waiver-menu" | "waiver-reason" | "waiver-confirm"
    | "records-type" | "records-delivery" | "records-confirm"
    | "contact-field" | "contact-value" | "contact-confirm" | "done";
  kind?: AdminKind;
  demo?: string;
  coverage?: string;
  pharmacy?: string;
  transfer?: string;
  reason?: string;
  recType?: string;
  delivery?: string;
  field?: string;
  newValue?: string;
  doneText?: string;
  doneLineId?: string;
};

const intakeForms = (transfer?: string) =>
  transfer?.startsWith("Transfer")
    ? "intake form, privacy consent, records-transfer consent"
    : "intake form, privacy consent";
const recordsFeeFor = (p: BusinessProfile, type?: string) =>
  type === "Copy of my records" ? recordsFeeText(p)
  : type === "Form for the clinician to complete" ? formFeeText(p)
  : "Fee confirmed by staff (simulated) — no amount quoted by PIP";

export function adminLine(
  o: AdminOverlay, p: BusinessProfile,
): { text: string; lineId: string } {
  switch (o.stage) {
    case "menu": return { text: ADMIN_MENU_LINE, lineId: "admin-menu" };
    case "intake-demo":
      return { text: "Let's complete your new-patient intake checklist. Are your details as stated on this call? These are synthetic demo details — please don't share real personal information.", lineId: "tts:intake-demo" };
    case "intake-coverage":
      return { text: "What is your coverage status? Please don't share a health-card number — PIP can't verify coverage, staff check it later.", lineId: "tts:intake-coverage" };
    case "intake-pharmacy":
      return { text: "Which pharmacy should the clinic have on file for you?", lineId: "tts:intake-pharmacy" };
    case "intake-transfer":
      return { text: "Should staff request a transfer of your records from a previous clinic? That needs your signed consent first — PIP sends nothing.", lineId: "tts:intake-transfer" };
    case "intake-confirm":
      return {
        text: `Please check your intake checklist: ${o.demo ?? ""}; coverage: ${o.coverage ?? ""}; pharmacy: ${o.pharmacy ?? ""}; records transfer: ${o.transfer ?? ""}. Forms to complete before your first visit: ${intakeForms(o.transfer)}. No health-card number was asked for. Shall I send the checklist to the front desk?`,
        lineId: "tts:intake-confirm",
      };
    case "billing-type":
      return { text: `I can explain the sample fee schedule and ticket questions for staff. PIP can't verify coverage or OHIP eligibility, and never takes payment. Sample fees: missed appointment $${p.missedFee}, copy of records $${p.recordsFee}, form completion $${p.formFee}, uninsured visit $${p.uninsuredFee} — staff confirm every amount. What is your question?`, lineId: "tts:billing-type" };
    case "identity":
      return { text: ADMIN_IDENTITY_ASK_LINE, lineId: "clinical-identity-ask" };
    case "waiver-menu":
      return { text: `The sample missed-appointment fee is $${p.missedFee} from the sample fee schedule — staff confirm the final amount. PIP can't waive or charge it; a person decides any waiver review. What would you like to do?`, lineId: "tts:waiver-menu" };
    case "waiver-reason":
      return { text: "What is the reason for the waiver review? Staff decide — PIP never waives the fee and no outcome is promised.", lineId: "tts:waiver-reason" };
    case "waiver-confirm":
      return { text: `Please check: waiver review for the sample $${p.missedFee} missed-appointment fee, reason: ${o.reason ?? ""}. A person decides; PIP never waives or charges. Shall I send the review request?`, lineId: "tts:waiver-confirm" };
    case "records-type":
      return { text: "What document do you need? Staff need your signed consent and an ID check before anything is released — PIP never releases records.", lineId: "tts:records-type" };
    case "records-delivery":
      return { text: "How should staff deliver it once consent and ID are checked?", lineId: "tts:records-delivery" };
    case "records-confirm":
      return { text: `Please check: ${o.recType ?? ""}, delivery: ${o.delivery ?? ""}. ${recordsFeeFor(p, o.recType)}. Turnaround is within 10 business days after signed consent and ID check, simulated. PIP never releases records — staff do. Shall I send the request?`, lineId: "tts:records-confirm" };
    case "contact-field":
      return { text: "Which contact detail should staff update? I'll confirm the old and new sample values back to you before filing.", lineId: "tts:contact-field" };
    case "contact-value":
      return { text: `What should the new ${o.field?.toLowerCase() ?? "detail"} be? Please use the synthetic sample value — don't share real personal information.`, lineId: "tts:contact-value" };
    case "contact-confirm":
      return { text: o.doneText ?? "", lineId: "tts:contact-confirm" };
    case "done":
      return { text: o.doneText ?? BILLING_DONE_LINE, lineId: o.doneLineId ?? "tts:admin-done" };
  }
}

const ch = (label: string, reply: string, tag: string): Choice => ({ label, reply, tag });

export function adminChoices(o: AdminOverlay): Choice[] {
  const back = ch("Back to my call", "Back to my call, please.", "ad-back");
  switch (o.stage) {
    case "menu":
      return [
        ch("New-patient intake", "I'm a new patient — intake checklist, please.", "ad-intake"),
        ch("Coverage or billing question", "I have a coverage or billing question.", "ad-billing"),
        ch("Missed-appointment fee", "I'm asking about a missed-appointment fee.", "ad-waiver"),
        ch("Documents or records", "I need documents or records.", "ad-records"),
        ch("Update my contact details", "I need to update my contact details.", "ad-contact"),
        ch("I have urgent symptoms", "I have urgent symptoms.", "ad-urgent"),
        back,
      ];
    case "intake-demo":
      return [
        ch("My details are as stated (synthetic)", "My details are as stated on this call.", "ad-demo-stated"),
        ch("Staff to confirm my details", "Staff can confirm my details.", "ad-demo-confirm"),
        back,
      ];
    case "intake-coverage":
      return [
        ch("OHIP covered (sample — no number shared)", "OHIP covered, sample status.", "ad-cov-ohip"),
        ch("Extended health (sample)", "Extended health, sample status.", "ad-cov-extended"),
        ch("No coverage — uninsured (sample)", "No coverage, uninsured sample status.", "ad-cov-none"),
        ch("Not sure — staff to check", "I'm not sure — staff can check.", "ad-cov-unsure"),
        back,
      ];
    case "intake-pharmacy":
      return [
        ch("Maplewood Pharmacy (simulated)", "Maplewood Pharmacy, please.", "ad-ph-maplewood"),
        ch("Riverside Pharmacy (simulated)", "Riverside Pharmacy, please.", "ad-ph-riverside"),
        ch("Another pharmacy", "Another pharmacy — staff can confirm.", "ad-ph-other"),
        back,
      ];
    case "intake-transfer":
      return [
        ch("Transfer my records (simulated)", "Transfer my records from my previous clinic.", "ad-tr-yes"),
        ch("No records to transfer", "No records to transfer.", "ad-tr-no"),
        ch("Staff to confirm transfer", "Staff can confirm the transfer.", "ad-tr-confirm"),
        back,
      ];
    case "intake-confirm":
      return [
        ch("Send intake checklist", "Yes, send the intake checklist.", "ad-intake-send"),
        ch("Start again", "Let me start again.", "ad-intake"),
        back,
      ];
    case "billing-type":
      return [
        ch("Is my visit covered?", "Is my visit covered?", "ad-bill-coverage"),
        ch("What does an uninsured service cost?", "What does an uninsured service cost?", "ad-bill-quote"),
        ch("I need a receipt", "I need a receipt.", "ad-bill-receipt"),
        ch("I dispute a charge", "I dispute a charge.", "ad-bill-dispute"),
        back,
      ];
    case "identity":
      return [
        ch("I'm Maya Patel, reference 1042", "I'm Maya Patel, reference 1042.", "ad-id-maya"),
        ch("I'm Sam Rivera, reference 2077", "I'm Sam Rivera, reference 2077.", "ad-id-sam"),
        ch("I don't know my reference", "I don't know my reference.", "ad-id-unknown"),
        back,
      ];
    case "waiver-menu":
      return [
        ch("Request a waiver review", "I'd like a waiver review.", "ad-waive-request"),
        ch("Dispute the fee", "I dispute the fee.", "ad-waive-dispute"),
        ch("How do I pay?", "How do I pay?", "ad-waive-pay"),
        back,
      ];
    case "waiver-reason":
      return [
        ch("I was ill or it was an emergency", "I was ill, or it was an emergency.", "ad-reason-illness"),
        ch("Transport let me down", "Transport let me down.", "ad-reason-transport"),
        ch("The clinic made an error", "The clinic made an error.", "ad-reason-clinic"),
        ch("Financial hardship", "Financial hardship.", "ad-reason-hardship"),
        ch("Another reason", "Another reason.", "ad-reason-other"),
        back,
      ];
    case "waiver-confirm":
      return [
        ch("Send waiver review request", "Yes, send the waiver review request.", "ad-waive-send"),
        ch("Start again", "Let me start again.", "ad-waive-request"),
        back,
      ];
    case "records-type":
      return [
        ch("Copy of my records", "A copy of my records.", "ad-rec-copy"),
        ch("Form for the clinician to complete", "A form for the clinician to complete.", "ad-rec-form"),
        ch("Letter from the clinic", "A letter from the clinic.", "ad-rec-letter"),
        ch("Immunization record (sample)", "An immunization record, sample.", "ad-rec-immunization"),
        back,
      ];
    case "records-delivery":
      return [
        ch("Pick up with ID (simulated)", "I'll pick it up with ID.", "ad-del-pickup"),
        ch("Secure portal (simulated)", "Secure portal, please.", "ad-del-portal"),
        ch("Mail to address on file (simulated)", "Mail it to the address on file.", "ad-del-mail"),
        back,
      ];
    case "records-confirm":
      return [
        ch("Send records request", "Yes, send the records request.", "ad-rec-send"),
        ch("Start again", "Let me start again.", "ad-records-start"),
        back,
      ];
    case "contact-field":
      return [
        ch("Phone number", "My phone number.", "ad-field-phone"),
        ch("Email address", "My email address.", "ad-field-email"),
        ch("Home address", "My home address.", "ad-field-address"),
        ch("Preferred pharmacy", "My preferred pharmacy.", "ad-field-pharmacy"),
        back,
      ];
    case "contact-value":
      return [
        ch(o.newValue ?? "New sample value", "Use the new sample value.", "ad-value-sample"),
        ch("Staff to confirm the new value", "Staff can confirm the new value.", "ad-value-confirm"),
        back,
      ];
    case "contact-confirm":
      return [
        ch("Confirm the update", "Yes, confirm the update.", "ad-contact-send"),
        ch("Start again", "Let me start again.", "ad-contact-start"),
        back,
      ];
    case "done":
      return [back];
  }
}

/* ---------- overlay hook (demo binds its call state) ------------- */
type AdminDeps = {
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

export function useAdminOverlay() {
  const [overlay, setOverlay] = useState<AdminOverlay | null>(null);
  const depsRef = useRef<AdminDeps | null>(null);
  const getDeps = (): AdminDeps => depsRef.current as AdminDeps;
  const bind = (d: AdminDeps) => { depsRef.current = d; };

  const show = (o: AdminOverlay, turns: Turn[]) => {
    const d = getDeps();
    const line = adminLine(o, d.profile);
    d.setTranscript([...turns, { who: "PIP", text: line.text }]);
    setOverlay(o);
    if (d.voiceOn && !d.paused) d.speakLine(line.text, line.lineId);
  };

  const open = () => {
    const d = getDeps();
    d.stopListening("admin-opened");
    show({ stage: "menu" }, d.transcript);
  };

  /* File a record + its own ticket (never the call ticket).
     Returns "duplicate:<ticketId>" when an open equivalent is
     already queued. Dedupe keys: intake/waiver per patient,
     records per patient+type, contact per patient+field, billing
     per patient+detail, enquiries per patient+kind. */
  const fileIntake = (
    record: Omit<AdminRecord, "id" | "source">,
    ticket: Omit<Parameters<typeof newAdminTicket>[0],
      "kind" | "state" | "queue" | "detail" | "turnaround" | "fee">,
  ): string => {
    const store = loadAdmin();
    const key = (kind: AdminKind, detail: string, enquiry?: boolean) =>
      enquiry ? "enquiry"
      : kind === "intake" || kind === "waiver" ? kind
      : kind === "records" ? detail.split(" · ")[0]
      : kind === "contact" ? detail.split(":")[0]
      : detail;
    const dup = store.records.find((r) =>
      r.kind === record.kind && r.patient === record.patient &&
      key(r.kind, r.detail, r.enquiry) === key(record.kind, record.detail, record.enquiry) &&
      !!r.enquiry === !!record.enquiry && isOpen(r));
    if (dup) return `duplicate:${dup.ticketId ?? ""}`;
    const rec: AdminRecord = {
      ...record, id: `adm-${++store.seq}`, source: "Filed on this call (simulated)",
    };
    const t = newAdminTicket({
      ...ticket, kind: rec.kind, state: rec.state, queue: rec.queue,
      detail: rec.detail, turnaround: rec.turnaround, fee: rec.fee,
    });
    rec.ticketId = t.id;
    store.records.push(rec);
    saveAdmin(store);
    mergeWriteTickets([...loadTickets(), t]);
    getDeps().bumpTick();
    return "filed";
  };

  const choose = (c: Choice, v?: { heard: string; talkSecs: number }) => {
    const d = getDeps();
    if (!overlay) return;
    d.stopListening("admin-choice");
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
        "tts:admin-duplicate");
    const me = d.scenario.caller;
    const p = d.profile;

    if (tag === "ad-back") { d.setTranscript(withCaller); setOverlay(null); return; }
    if (tag === "ad-urgent") { setOverlay(null); d.onUrgent(withCaller); return; }
    if (tag === "ad-intake") { show({ stage: "intake-demo", kind: "intake" }, withCaller); return; }
    if (tag === "ad-billing") { show({ stage: "billing-type", kind: "billing" }, withCaller); return; }
    if (tag === "ad-waiver") { show({ stage: "identity", kind: "waiver" }, withCaller); return; }
    if (tag === "ad-records") { show({ stage: "identity", kind: "records" }, withCaller); return; }
    if (tag === "ad-contact") { show({ stage: "identity", kind: "contact" }, withCaller); return; }
    if (tag === "ad-records-start") { show({ stage: "records-type", kind: "records" }, withCaller); return; }
    if (tag === "ad-contact-start") { show({ stage: "contact-field", kind: "contact" }, withCaller); return; }

    /* --- intake checklist --- */
    if (tag.startsWith("ad-demo-")) {
      show({ ...overlay, stage: "intake-coverage",
        demo: tag === "ad-demo-stated"
          ? "My details are as stated (synthetic)" : "Staff to confirm my details" }, withCaller);
      return;
    }
    if (tag.startsWith("ad-cov-")) {
      const coverage = { "ad-cov-ohip": "OHIP covered (sample — no number shared)",
        "ad-cov-extended": "Extended health (sample)",
        "ad-cov-none": "No coverage — uninsured (sample)",
        "ad-cov-unsure": "Not sure — staff to check" }[tag] ?? "";
      show({ ...overlay, stage: "intake-pharmacy", coverage }, withCaller);
      return;
    }
    if (tag.startsWith("ad-ph-")) {
      const pharmacy = tag === "ad-ph-maplewood" ? "Maplewood Pharmacy (simulated)"
        : tag === "ad-ph-riverside" ? "Riverside Pharmacy (simulated)"
        : "Another pharmacy — staff to confirm (simulated)";
      show({ ...overlay, stage: "intake-transfer", pharmacy }, withCaller);
      return;
    }
    if (tag.startsWith("ad-tr-")) {
      const transfer = tag === "ad-tr-yes" ? "Transfer my records (simulated)"
        : tag === "ad-tr-no" ? "No records to transfer" : "Staff to confirm transfer";
      show({ ...overlay, stage: "intake-confirm", transfer }, withCaller);
      return;
    }
    if (tag === "ad-intake-send") {
      const detail = `Demographics: ${overlay.demo} · Coverage: ${overlay.coverage} · Pharmacy: ${overlay.pharmacy} · Records transfer: ${overlay.transfer} · Forms: ${intakeForms(overlay.transfer)}`;
      const r = fileIntake(
        { kind: "intake", patient: me, detail,
          state: "Intake checklist filed — forms outstanding (simulated)",
          queue: "New-patient intake",
          turnaround: "Staff check the checklist within 2 business days (simulated)" },
        { caller: me, need: "New-patient intake checklist",
          status: "Open — intake checklist, forms outstanding",
          callback: "Staff check the intake checklist (simulated)",
          outcome: "Intake checklist filed — coverage status is a sample value, staff verify before acting; no health-card number was asked for (simulated)",
          event: ev("intake-filed", "Intake checklist filed (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: INTAKE_DONE_LINE }] },
      );
      if (r.startsWith("duplicate")) { dupDone(r, "intake checklist"); return; }
      done(INTAKE_DONE_LINE, "intake-done");
      return;
    }

    /* --- coverage / billing --- */
    if (tag.startsWith("ad-bill-")) {
      const kindMap = {
        "ad-bill-coverage": {
          detail: "Coverage question — PIP can't verify eligibility; staff review (simulated)",
          state: "Coverage question — staff to verify (simulated)",
          need: "Coverage question", status: "Open — coverage question, staff to verify",
          outcome: "Coverage question routed to staff — PIP cannot verify coverage or OHIP eligibility (simulated)",
          line: BILLING_DONE_LINE, lineId: "billing-done", fee: undefined as string | undefined,
        },
        "ad-bill-quote": {
          detail: `Fee quote from sample schedule: uninsured visit $${p.uninsuredFee}, form completion $${p.formFee}, copy of records $${p.recordsFee}, missed appointment $${p.missedFee} (sample — staff confirm)`,
          state: "Fee quote given from sample schedule — staff to confirm (simulated)",
          need: "Fee quote (sample schedule)", status: "Open — fee quote, staff to confirm",
          outcome: "Quote given only from the labelled sample fee schedule in settings — staff confirm the final amount (simulated)",
          line: `From the sample fee schedule: an uninsured visit is $${p.uninsuredFee}, form completion $${p.formFee}, a copy of records $${p.recordsFee}, and a missed appointment $${p.missedFee}. These are sample amounts — staff confirm the final amount, and PIP never takes payment. I've ticketed the quote for staff to confirm. This is simulated.`,
          lineId: "tts:billing-quote", fee: uninsuredFeeText(p),
        },
        "ad-bill-receipt": {
          detail: "Receipt requested (simulated)",
          state: "Receipt requested — staff to issue (simulated)",
          need: "Receipt request", status: "Open — receipt requested, staff to issue",
          outcome: "Receipt request routed to staff — PIP issues nothing (simulated)",
          line: "I've ticketed your receipt request for staff to issue. PIP never takes payment or issues receipts itself. This is simulated.",
          lineId: "tts:billing-receipt", fee: undefined as string | undefined,
        },
        "ad-bill-dispute": {
          detail: "Charge disputed — staff review (simulated)",
          state: "Charge disputed — staff review (simulated)",
          need: "Charge dispute", status: "Open — charge disputed, staff review",
          outcome: "Charge dispute routed to staff — PIP never adjusts a charge (simulated)",
          line: "I've ticketed your dispute for staff review. PIP never adjusts a charge — a person reviews it. This is simulated.",
          lineId: "tts:billing-dispute", fee: undefined as string | undefined,
        },
      }[tag];
      if (!kindMap) return;
      const r = fileIntake(
        { kind: "billing", patient: me, detail: kindMap.detail,
          state: kindMap.state, queue: "Coverage & billing",
          turnaround: "Staff review within 2 business days (simulated)",
          ...(kindMap.fee ? { fee: kindMap.fee } : {}) },
        { caller: me, need: kindMap.need, status: kindMap.status,
          callback: "Staff review (simulated) — within 2 business days",
          outcome: kindMap.outcome,
          event: ev("billing-enquiry", "Coverage/billing enquiry (simulated)", kindMap.detail),
          transcript: [...withCaller, { who: "PIP", text: kindMap.line }] },
      );
      if (r.startsWith("duplicate")) { dupDone(r, "billing enquiry"); return; }
      done(kindMap.line, kindMap.lineId);
      return;
    }

    /* --- identity gate (waiver / records / contact) --- */
    if (tag.startsWith("ad-id-")) {
      const stated = tag === "ad-id-maya" ? ["Maya Patel", "1042"]
        : tag === "ad-id-sam" ? ["Sam Rivera", "2077"] : [me, ""];
      const rec = verifyIdentity(stated[0], stated[1]);
      const verified = !!rec && rec.name === me;
      const kind = overlay.kind ?? "records";
      if (!verified) {
        const detail = kind === "waiver"
          ? "Missed-fee enquiry — identity not verified; nothing disclosed (simulated)"
          : kind === "records"
            ? "Records request — identity not verified; nothing disclosed or released (simulated)"
            : "Contact update — identity not verified; nothing disclosed or changed (simulated)";
        fileIntake(
          { kind, patient: me, detail, enquiry: true,
            state: "Identity not verified — callback to number on file (simulated)",
            queue: "Callback queue — identity not verified",
            turnaround: "Callback within 1 business day (simulated)" },
          { caller: me, need: KIND_NEED[kind],
            status: "Open — identity not verified, callback to number on file",
            callback: "Callback to the number on file (simulated)",
            outcome: "No account, records or contact information shared or changed — identity not verified (simulated)",
            identityState: "failed",
            event: ev(kind === "waiver" ? "waiver-requested" : kind === "records" ? "records-requested" : "contact-update",
              "Identity not verified (simulated)", "Nothing disclosed or changed — callback to number on file"),
            transcript: [...withCaller, { who: "PIP", text: ADMIN_IDENTITY_FAILED_LINE }] },
        );
        done(ADMIN_IDENTITY_FAILED_LINE, "admin-identity-failed");
        return;
      }
      if (kind === "waiver") { show({ ...overlay, stage: "waiver-menu" }, withCaller); return; }
      if (kind === "records") { show({ ...overlay, stage: "records-type" }, withCaller); return; }
      show({ ...overlay, stage: "contact-field" }, withCaller);
      return;
    }

    /* --- missed fee / waiver --- */
    if (tag === "ad-waive-request") { show({ ...overlay, stage: "waiver-reason" }, withCaller); return; }
    if (tag.startsWith("ad-reason-")) {
      const reason = { "ad-reason-illness": "I was ill or it was an emergency",
        "ad-reason-transport": "Transport let me down",
        "ad-reason-clinic": "The clinic made an error",
        "ad-reason-hardship": "Financial hardship",
        "ad-reason-other": "Another reason" }[tag] ?? "";
      show({ ...overlay, stage: "waiver-confirm", reason }, withCaller);
      return;
    }
    if (tag === "ad-waive-send" || tag === "ad-waive-dispute" || tag === "ad-waive-pay") {
      const m = tag === "ad-waive-send" ? {
        detail: `Missed-appointment fee waiver review · Reason: ${overlay.reason}`,
        state: "Waiver review requested — human decision pending (simulated)",
        need: "Missed-fee waiver review", status: "Open — waiver review, human decision pending",
        outcome: "Waiver review routed to staff — a person decides; PIP never waives or charges (simulated)",
        line: WAIVER_DONE_LINE, lineId: "waiver-done", event: "waiver-requested",
        eventLabel: "Waiver review requested (simulated)",
      } : tag === "ad-waive-dispute" ? {
        detail: "Missed-appointment fee disputed — staff review (simulated)",
        state: "Missed fee disputed — staff review (simulated)",
        need: "Missed-fee dispute", status: "Open — missed fee disputed, staff review",
        outcome: "Fee dispute routed to staff — PIP never adjusts or charges a fee (simulated)",
        line: "I've ticketed your fee dispute for staff review. PIP never adjusts or charges a fee — a person reviews it. This is simulated.",
        lineId: "tts:waiver-dispute", event: "fee-disputed",
        eventLabel: "Missed fee disputed (simulated)",
      } : {
        detail: "Missed-appointment fee — payment route requested (no card details taken)",
        state: "Payment route requested — staff to issue invoice (simulated)",
        need: "Missed-fee payment route", status: "Open — payment route, staff to issue invoice",
        outcome: "Staff issue a simulated invoice/payment route — PIP never takes payment or card details (simulated)",
        line: `Staff will issue a simulated invoice for the sample $${p.missedFee} fee. Please never share card details with PIP — PIP never takes payment. This is simulated.`,
        lineId: "tts:waiver-pay", event: "waiver-requested",
        eventLabel: "Payment route requested (simulated)",
      };
      const r = fileIntake(
        { kind: "waiver", patient: me, detail: m.detail, state: m.state,
          queue: "Missed-fee & waiver review", fee: missedFeeText(p),
          turnaround: "Staff decision within 3 business days (simulated)" },
        { caller: me, need: m.need, status: m.status,
          callback: "Staff review (simulated) — within 3 business days",
          outcome: m.outcome, identityState: "verified",
          event: ev(m.event, m.eventLabel, m.detail),
          transcript: [...withCaller, { who: "PIP", text: m.line }] },
      );
      if (r.startsWith("duplicate")) { dupDone(r, "missed-fee request"); return; }
      done(m.line, m.lineId);
      return;
    }

    /* --- documents / records --- */
    if (tag.startsWith("ad-rec-") && tag !== "ad-rec-send") {
      const recType = { "ad-rec-copy": "Copy of my records",
        "ad-rec-form": "Form for the clinician to complete",
        "ad-rec-letter": "Letter from the clinic",
        "ad-rec-immunization": "Immunization record (sample)" }[tag] ?? "";
      show({ ...overlay, stage: "records-delivery", recType }, withCaller);
      return;
    }
    if (tag.startsWith("ad-del-")) {
      const delivery = tag === "ad-del-pickup" ? "Pick up with ID (simulated)"
        : tag === "ad-del-portal" ? "Secure portal (simulated)"
        : "Mail to address on file (simulated)";
      show({ ...overlay, stage: "records-confirm", delivery }, withCaller);
      return;
    }
    if (tag === "ad-rec-send") {
      const detail = `${overlay.recType} · Delivery: ${overlay.delivery} · Consent + ID check by staff before release`;
      const fee = recordsFeeFor(p, overlay.recType);
      const r = fileIntake(
        { kind: "records", patient: me, detail, fee,
          state: "Records request filed — awaiting signed consent (simulated)",
          queue: "Documents & records",
          turnaround: "Within 10 business days after consent + ID check (simulated)" },
        { caller: me, need: "Documents / records request",
          status: "Open — records request, awaiting signed consent",
          callback: "Staff process after signed consent + ID check (simulated)",
          outcome: "Records request routed to staff — PIP never releases records; signed consent + ID check first (simulated)",
          identityState: "verified",
          event: ev("records-requested", "Records request filed (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: RECORDS_DONE_LINE }] },
      );
      if (r.startsWith("duplicate")) { dupDone(r, "records request"); return; }
      done(RECORDS_DONE_LINE, "records-done");
      return;
    }

    /* --- contact update --- */
    if (tag.startsWith("ad-field-")) {
      const field = { "ad-field-phone": "Phone", "ad-field-email": "Email",
        "ad-field-address": "Address", "ad-field-pharmacy": "Pharmacy" }[tag] ?? "";
      const old = SAMPLE_CONTACTS[me]?.[field] ?? "value on file (sample)";
      show({ ...overlay, stage: "contact-value", field,
        newValue: newSampleValue(field, old) }, withCaller);
      return;
    }
    if (tag === "ad-value-sample" || tag === "ad-value-confirm") {
      const field = overlay.field ?? "";
      const old = SAMPLE_CONTACTS[me]?.[field] ?? "value on file (sample)";
      const next = tag === "ad-value-sample"
        ? overlay.newValue ?? "" : "Staff to confirm the new value (simulated)";
      const text = `Please check: change ${field.toLowerCase()} from ${old} to ${next}. Staff apply the change, and the old value stays on the ticket. Shall I file the update?`;
      show({ ...overlay, stage: "contact-confirm", newValue: next, doneText: text }, withCaller);
      return;
    }
    if (tag === "ad-contact-send") {
      const field = overlay.field ?? "";
      const old = SAMPLE_CONTACTS[me]?.[field] ?? "value on file (sample)";
      const detail = `${field}: ${old} → ${overlay.newValue} (sample values; old value retained)`;
      const r = fileIntake(
        { kind: "contact", patient: me, detail,
          state: "Contact update filed — staff to apply (simulated)",
          queue: "Contact updates",
          turnaround: "Staff apply within 2 business days (simulated)" },
        { caller: me, need: "Contact detail update",
          status: "Open — contact update, staff to apply",
          callback: "Staff apply the update (simulated)",
          outcome: "Contact update routed to staff after identity check and confirm-back — old value retained on the ticket (simulated)",
          identityState: "verified",
          event: ev("contact-update", "Contact update filed (simulated)", detail),
          transcript: [...withCaller, { who: "PIP", text: CONTACT_DONE_LINE }] },
      );
      if (r.startsWith("duplicate")) { dupDone(r, "contact update"); return; }
      done(CONTACT_DONE_LINE, "contact-done");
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
    const m = matchSpeechToChoice(f.text, adminChoices(overlay));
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
export function AdminSection({
  tickets, setTickets, tick, onSummary, onSelectTicket, profile,
}: {
  tickets: SavedTicket[];
  setTickets: (t: SavedTicket[]) => void;
  tick: number;
  onSummary: (s: AdminSummary) => void;
  onSelectTicket: (id: string) => void;
  profile: BusinessProfile;
}) {
  const [store, setStore] = useState<AdminStore>(() => seedAdmin());
  const [notice, setNotice] = useState<string | null>(null);
  const reload = () => setStore(loadAdmin());
  useEffect(() => { queueMicrotask(reload); }, [tick, tickets]);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === ADMIN_STORE_KEY) reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    onSummary(adminSummary(store));
    (window as unknown as { __pipAdmin?: () => AdminStore }).__pipAdmin = () => store;
  }, [store, onSummary]);

  const commit = (fn: (s: AdminStore, t: SavedTicket[]) => string | null) => {
    const s = loadAdmin();
    const t = loadTickets();
    const msg = fn(s, t);
    saveAdmin(s);
    setStore(s);
    setTickets(mergeWriteTickets(t));
    if (msg) setNotice(msg);
  };

  const summary = adminSummary(store);
  const byKind = (k: AdminKind) => store.records.filter((r) => r.kind === k && !r.enquiry);

  /* Staff actions — simulated human decisions/actions, labelled.
     Guards make double-taps and stale clicks no-ops in words. */
  const closeRecord = (
    s: AdminStore, t: SavedTicket[], r: AdminRecord,
    state: string, outcome: string, event: TicketEvent,
  ): string => {
    r.state = state;
    const ticketId = ensureTicket(r, t);
    patchTicket(t, ticketId, {
      status: "Resolved", staffStatus: undefined, needsHuman: false,
      adminState: r.state, outcome,
    }, event);
    return `${r.patient}: ${state.charAt(0).toLowerCase()}${state.slice(1)} Ticket ${ticketId} updated.`;
  };
  const openRecord = (
    t: SavedTicket[], r: AdminRecord, state: string,
    outcome: string, event: TicketEvent,
  ): string => {
    r.state = state;
    const ticketId = ensureTicket(r, t);
    patchTicket(t, ticketId, {
      needsHuman: true, adminState: r.state, outcome,
    }, event);
    return `${r.patient}: ${state.charAt(0).toLowerCase()}${state.slice(1)} Ticket ${ticketId} updated.`;
  };

  const intakeAction = (id: string, kind: "forms" | "checked" | "callback") =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !isOpen(r)) return "That intake checklist was already closed — no change made.";
      if (kind === "forms" && r.state.startsWith("Forms pack"))
        return "The forms pack was already sent (simulated) — no change made.";
      if (kind === "forms")
        return openRecord(t, r,
          "Forms pack sent by staff — awaiting completion (simulated)",
          "Forms pack sent by staff (simulated — no real email or message was sent)",
          ev("intake-forms", "Forms pack sent by staff (simulated)", r.detail));
      if (kind === "callback")
        return openRecord(t, r,
          "Callback needed — missing intake details (simulated)",
          "Staff callback needed for missing intake details (simulated)",
          ev("intake-forms", "Callback needed — missing details (simulated)", r.detail));
      return closeRecord(s, t, r,
        "Intake checked — ready for first visit (simulated)",
        "Intake checked by staff — ready for first visit; coverage verified by staff, never by PIP (simulated)",
        ev("intake-checked", "Intake checked by staff (simulated)", r.detail));
    });

  const billingAction = (id: string) =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !isOpen(r)) return "That billing enquiry was already closed — no change made.";
      const state = r.state.startsWith("Coverage question")
        ? "Coverage checked by staff (simulated)"
        : r.state.startsWith("Fee quote")
          ? "Quote confirmed by staff (simulated)"
          : r.state.startsWith("Receipt requested")
            ? "Receipt issued by staff (simulated)"
            : "Dispute reviewed by staff (simulated)";
      return closeRecord(s, t, r, state,
        `${state} — a human decision recorded by PIP; PIP never verified coverage, adjusted a charge or took payment`,
        ev("billing-decision", state, r.detail));
    });

  const waiverAction = (id: string,
    kind: "approve" | "decline" | "pay" | "dispute-reviewed") =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !isOpen(r)) return "That missed-fee record was already closed — no change made.";
      const reviewPending = r.state.startsWith("Waiver review requested");
      if ((kind === "approve" || kind === "decline") && !reviewPending)
        return "No waiver review is pending on that record — a person already decided, or none was requested (simulated).";
      if (kind === "dispute-reviewed" && !r.state.startsWith("Missed fee disputed"))
        return "That record has no open fee dispute to review (simulated).";
      if (kind === "pay" && !(r.state.startsWith("Waiver declined") ||
          r.state.startsWith("Missed fee outstanding") ||
          r.state.startsWith("Payment route requested")))
        return "Payment can only be recorded once the fee is outstanding — waiver review or dispute comes first (simulated).";
      if (kind === "approve")
        return closeRecord(s, t, r,
          "Waiver approved by staff (simulated)",
          "Waiver approved by a person — recorded by PIP, never PIP's decision; no fee charged (simulated)",
          ev("waiver-decision", "Waiver approved by staff (simulated)", r.detail));
      if (kind === "decline")
        return openRecord(t, r,
          "Waiver declined by staff — fee outstanding, staff to issue invoice (simulated)",
          "Waiver declined by a person — recorded by PIP; staff issue the simulated invoice, no card details taken (simulated)",
          ev("waiver-decision", "Waiver declined by staff (simulated)", r.detail));
      if (kind === "dispute-reviewed")
        return closeRecord(s, t, r,
          "Fee dispute reviewed by staff (simulated)",
          "Fee dispute reviewed by a person — recorded by PIP; PIP never adjusted the fee (simulated)",
          ev("waiver-decision", "Fee dispute reviewed by staff (simulated)", r.detail));
      return closeRecord(s, t, r,
        "Payment recorded by staff — receipt issued (simulated)",
        "Simulated payment recorded by staff and receipt issued — no card details were taken and no real payment was collected",
        ev("payment-recorded", "Payment recorded by staff + receipt issued (simulated)", r.detail));
    });

  const recordsAction = (id: string,
    kind: "consent" | "id" | "release" | "decline") =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !isOpen(r)) return "That records request was already closed — no change made.";
      if (kind === "consent" && !r.state.startsWith("Records request filed"))
        return "Signed consent was already recorded for that request (simulated).";
      if (kind === "id" && !r.state.startsWith("Signed consent"))
        return "Record the signed consent first, then the ID check (simulated).";
      if (kind === "release" && !r.state.startsWith("ID verified"))
        return "Records can't be released before signed consent and an ID check by staff — PIP never releases records (simulated).";
      if (kind === "consent")
        return openRecord(t, r,
          "Signed consent received — ID check pending (simulated)",
          "Signed consent received by staff (simulated) — ID check still required before any release",
          ev("records-consent", "Signed consent received (simulated)", r.detail));
      if (kind === "id")
        return openRecord(t, r,
          "ID verified by staff — ready for staff release (simulated)",
          "ID verified by staff (simulated) — release is a staff action, never PIP's",
          ev("records-consent", "ID verified by staff (simulated)", r.detail));
      if (kind === "decline")
        return closeRecord(s, t, r,
          "Records request declined by staff (simulated)",
          "Records request declined by a person — recorded by PIP; nothing was released (simulated)",
          ev("records-disclosure", "Records request declined by staff (simulated)", r.detail));
      return closeRecord(s, t, r,
        "Released by staff — disclosure logged (simulated)",
        "Released by staff after signed consent + ID check — disclosure logged here; PIP never releases records (simulated)",
        ev("records-disclosure", "Disclosure log — released by staff (simulated)",
          `${r.detail}${r.fee ? ` · ${r.fee}` : ""}`));
    });

  const contactAction = (id: string, kind: "apply" | "callback") =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !isOpen(r)) return "That contact update was already closed — no change made.";
      if (kind === "callback")
        return openRecord(t, r,
          "Callback to confirm contact update first (simulated)",
          "Staff callback to confirm the new value before applying (simulated) — old value retained",
          ev("contact-update", "Callback to confirm first (simulated)", r.detail));
      return closeRecord(s, t, r,
        "Update applied by staff (simulated)",
        `Update applied by staff — ${r.detail}`,
        ev("contact-updated", "Contact update applied by staff (simulated)", r.detail));
    });

  const enquiryAction = (id: string) =>
    commit((s, t) => {
      const r = s.records.find((x) => x.id === id);
      if (!r || !r.enquiry || !isOpen(r))
        return "That enquiry was already closed — no change made.";
      return closeRecord(s, t, r,
        "Enquiry closed — callback to number on file completed (simulated)",
        "Callback to the number on file completed by staff — nothing was disclosed or changed by PIP (simulated)",
        ev("contact-update", "Callback to number on file completed (simulated)", r.detail));
    });

  const row = (r: AdminRecord, actions: ReactNode) => (
    <li key={r.id} className="lifecycle-row">
      <span className="live-conv-main">
        <b>{r.patient} — {r.detail}</b>
        <small>
          {r.state} · Queue: {r.queue} · {r.turnaround}
          {r.fee ? ` · ${r.fee}` : ""} · {r.source}
          {r.ticketId ? (
            <> · <button type="button" className="ctl" onClick={() => onSelectTicket(r.ticketId as string)}
              aria-label={`Open ticket ${r.ticketId} for ${r.patient}`}>Ticket {r.ticketId}</button></>
          ) : " · No ticket yet — filed when staff act"}
        </small>
      </span>
      {isOpen(r) && actions ? <span className="lifecycle-actions">{actions}</span> : null}
    </li>
  );

  const btn = (label: string, aria: string, onClick: () => void) => (
    <button type="button" className="chip" aria-label={aria} onClick={onClick}>{label}</button>
  );
  const empty = (what: string) => (
    <p className="cc-empty">No {what} yet — take one on the simulated call above: &ldquo;Admin, coverage or fees&rdquo;.</p>
  );

  return (
    <section className="tickets" id="admin"
      aria-label="Admin, coverage and money queues — simulated">
      <div className="tickets-head">
        <div>
          <p className="eyebrow">Admin, coverage &amp; money · Simulated</p>
          <h3>Intake, coverage, fees, records — routed, never decided.</h3>
          <p className="tickets-sub">
            PIP takes structured intake and routes it to staff. PIP
            can&rsquo;t verify coverage or OHIP eligibility, never
            waives or charges a fee, never releases records, and
            never takes payment — no card details are ever asked
            for. Fee amounts come only from the labelled sample fee
            schedule in Business profile settings; staff confirm
            every amount. Staff decisions below are simulated human
            decisions. No real telephony, SMS, email or payment is
            sent; seeded people and values are synthetic samples.
          </p>
          <p className="tickets-sub" role="status">
            {summary.intake} intake checklist{summary.intake === 1 ? "" : "s"} open ·{" "}
            {summary.billing} coverage/billing enquir{summary.billing === 1 ? "y" : "ies"} open ·{" "}
            {summary.waiver} missed-fee/waiver review{summary.waiver === 1 ? "" : "s"} open ·{" "}
            {summary.records} document/records request{summary.records === 1 ? "" : "s"} open ·{" "}
            {summary.contact} contact update{summary.contact === 1 ? "" : "s"} open ·{" "}
            {summary.enquiries} identity enquir{summary.enquiries === 1 ? "y" : "ies"} awaiting
            a callback (simulated).
          </p>
          {notice ? <p className="ticket-hint" role="status">{notice}</p> : null}
        </div>
      </div>

      <div className="cc-panel" aria-label="Sample fee schedule (simulated)">
        <h4>Sample fee schedule (simulated)</h4>
        <p className="cc-sub">
          From Business profile settings — the only amounts PIP may
          quote. Staff confirm every final amount; no payment is
          taken in this demo and no card details are ever asked for.
        </p>
        <ul className="live-conv-list">
          <li className="lifecycle-row"><span className="live-conv-main">
            <b>Missed-appointment fee — ${profile.missedFee} (sample)</b>
            <small>Waiver review is a human decision; PIP never waives or charges.</small>
          </span></li>
          <li className="lifecycle-row"><span className="live-conv-main">
            <b>Copy of records — ${profile.recordsFee} (sample)</b>
            <small>Released by staff only, after signed consent + ID check.</small>
          </span></li>
          <li className="lifecycle-row"><span className="live-conv-main">
            <b>Form completion — ${profile.formFee} (sample)</b>
            <small>Clinician completes the form; PIP never signs or releases it.</small>
          </span></li>
          <li className="lifecycle-row"><span className="live-conv-main">
            <b>Uninsured visit — ${profile.uninsuredFee} (sample)</b>
            <small>Insured vs uninsured is explained in general terms; staff verify coverage.</small>
          </span></li>
        </ul>
      </div>

      <div className="lifecycle-grid">
        <div className="cc-panel" aria-label="New-patient intake queue (simulated)">
          <h4>New-patient intake (simulated)</h4>
          <p className="cc-sub">
            Checklist: demographics, coverage status (sample values,
            never a health-card number), pharmacy, records-transfer
            task, forms list.
          </p>
          {byKind("intake").length === 0 ? empty("intake checklists") : (
            <ul className="live-conv-list">
              {byKind("intake").map((r) => row(r, <>
                {btn("Forms pack sent (simulated)", `Forms pack sent for ${r.patient} simulated`, () => intakeAction(r.id, "forms"))}
                {btn("Intake checked — ready for first visit (simulated)", `Intake checked ready for first visit ${r.patient} simulated`, () => intakeAction(r.id, "checked"))}
                {btn("Callback needed — missing details (simulated)", `Callback needed missing intake details ${r.patient} simulated`, () => intakeAction(r.id, "callback"))}
              </>))}
            </ul>
          )}
        </div>

        <div className="cc-panel" aria-label="Coverage and billing queue (simulated)">
          <h4>Coverage &amp; billing (simulated)</h4>
          <p className="cc-sub">
            PIP can&rsquo;t verify coverage or OHIP eligibility —
            staff check coverage, confirm quotes, issue receipts
            and review disputes.
          </p>
          {byKind("billing").length === 0 ? empty("coverage or billing enquiries") : (
            <ul className="live-conv-list">
              {byKind("billing").map((r) => row(r, <>
                {btn(
                  r.state.startsWith("Coverage question") ? "Coverage checked by staff (simulated)"
                  : r.state.startsWith("Fee quote") ? "Quote confirmed by staff (simulated)"
                  : r.state.startsWith("Receipt requested") ? "Receipt issued by staff (simulated)"
                  : "Dispute reviewed by staff (simulated)",
                  `Staff billing decision for ${r.patient} simulated`,
                  () => billingAction(r.id))}
              </>))}
            </ul>
          )}
        </div>

        <div className="cc-panel" aria-label="Missed-fee and waiver review queue (simulated)">
          <h4>Missed fee &amp; waiver review (simulated)</h4>
          <p className="cc-sub">
            Sample missed fee ${profile.missedFee} from settings.
            Waiver approve/decline is a human decision — PIP never
            waives, charges or takes card details.
          </p>
          {byKind("waiver").length === 0 ? empty("missed-fee reviews") : (
            <ul className="live-conv-list">
              {byKind("waiver").map((r) => row(r, <>
                {r.state.startsWith("Waiver review requested") ? <>
                  {btn("Waiver approved by staff (simulated)", `Waiver approved by staff for ${r.patient} simulated`, () => waiverAction(r.id, "approve"))}
                  {btn("Waiver declined by staff (simulated)", `Waiver declined by staff for ${r.patient} simulated`, () => waiverAction(r.id, "decline"))}
                </> : null}
                {r.state.startsWith("Missed fee disputed")
                  ? btn("Dispute reviewed by staff (simulated)", `Fee dispute reviewed by staff for ${r.patient} simulated`, () => waiverAction(r.id, "dispute-reviewed")) : null}
                {(r.state.startsWith("Waiver declined") ||
                  r.state.startsWith("Missed fee outstanding") ||
                  r.state.startsWith("Payment route requested"))
                  ? btn("Payment recorded by staff + receipt issued (simulated)", `Payment recorded by staff receipt issued for ${r.patient} simulated`, () => waiverAction(r.id, "pay")) : null}
              </>))}
            </ul>
          )}
        </div>

        <div className="cc-panel" aria-label="Documents and records queue (simulated)">
          <h4>Documents &amp; records (simulated)</h4>
          <p className="cc-sub">
            Signed consent → ID check → staff release with a
            disclosure log. PIP never releases records. Turnaround
            within 10 business days after consent + ID (simulated).
          </p>
          {byKind("records").length === 0 ? empty("records requests") : (
            <ul className="live-conv-list">
              {byKind("records").map((r) => row(r, <>
                {r.state.startsWith("Records request filed")
                  ? btn("Signed consent received (simulated)", `Signed consent received for ${r.patient} simulated`, () => recordsAction(r.id, "consent")) : null}
                {r.state.startsWith("Signed consent")
                  ? btn("ID verified by staff (simulated)", `ID verified by staff for ${r.patient} simulated`, () => recordsAction(r.id, "id")) : null}
                {r.state.startsWith("ID verified")
                  ? btn("Released by staff — disclosure logged (simulated)", `Released by staff disclosure logged for ${r.patient} simulated`, () => recordsAction(r.id, "release")) : null}
                {btn("Declined by staff (simulated)", `Records request declined by staff for ${r.patient} simulated`, () => recordsAction(r.id, "decline"))}
              </>))}
            </ul>
          )}
        </div>

        <div className="cc-panel" aria-label="Contact updates queue (simulated)">
          <h4>Contact updates (simulated)</h4>
          <p className="cc-sub">
            Identity-gated and confirmed back on the call; the old
            value stays on the ticket after staff apply the update.
          </p>
          {byKind("contact").length === 0 ? empty("contact updates") : (
            <ul className="live-conv-list">
              {byKind("contact").map((r) => row(r, <>
                {btn("Update applied by staff (simulated)", `Contact update applied by staff for ${r.patient} simulated`, () => contactAction(r.id, "apply"))}
                {btn("Callback to confirm first (simulated)", `Callback to confirm contact update for ${r.patient} simulated`, () => contactAction(r.id, "callback"))}
              </>))}
            </ul>
          )}
        </div>

        <div className="cc-panel" aria-label="Identity enquiries callback queue (simulated)">
          <h4>Identity enquiries — callback queue (simulated)</h4>
          <p className="cc-sub">
            Identity not verified means nothing was disclosed or
            changed — staff call back on the number on file. Every
            open enquiry is counted above.
          </p>
          {store.records.filter((r) => r.enquiry).length === 0 ? (
            <p className="cc-empty">No identity enquiries yet.</p>
          ) : (
            <ul className="live-conv-list">
              {store.records.filter((r) => r.enquiry).map((r) => row(r, <>
                {btn("Callback to number on file completed (simulated)",
                  `Close enquiry for ${r.patient} — ${r.detail} simulated`,
                  () => enquiryAction(r.id))}
              </>))}
            </ul>
          )}
        </div>
      </div>
      <p className="demo-fineprint">
        Simulated demo — synthetic data only. PIP routes admin,
        coverage and money requests to staff; it never verifies
        coverage, waives fees, releases records, or takes payment.
      </p>
    </section>
  );
}
