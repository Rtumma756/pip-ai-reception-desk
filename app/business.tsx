"use client";

import { useEffect, useState } from "react";

import type { TicketRows, Turn } from "./demo";
import {
  SAVE_FAILED_EVENT, cleanList, cleanRecord, isRecord, noteIgnored,
  noteSaveFailed, storageSaveFailed,
} from "./store-guard";
import { callerUtterances, fmtTalkSecs, hasVoiceTurns, talkTimeSecs } from "./voice";

/* ---------- Phase 4: the business side ----------
   Dashboard, ticket actions, business profile, search, export — all
   in-browser, localStorage, simulated, free, honest labelling. The
   ticket store itself still lives in app/demo.tsx; this module owns the
   Phase 4 data model on top of it (assignee / notes / filed time), the
   business profile, the search matcher, the export generators, and the
   dashboard + actions UI. See docs/PHASE4.md. */

/* ---------- Tickets inbox store (browser only) ----------
   Every answered or declined call files a ticket in localStorage, so the
   inbox survives reload. Numbers continue from PIP-1001: the first ticket
   this browser has ever filed is PIP-1001, the next PIP-1002, and so on.
   The live ticket panel always shows the current call's number. */
export const TICKET_STORE_KEY = "pip-tickets-v1";
const TICKET_COUNTER_KEY = "pip-ticket-counter-v1";

/* SavedTicket (the stored ticket, with Phase 3 callbackAt and the Phase 4
   createdAt / assignee / notes fields) and ticketBucket live in
   app/business.tsx — the dashboard shares them. */

/* D-C1: validate every stored ticket on load. A ticket missing a
   core field (id/scenario/rows) is dropped — never shown as a
   fabricated ghost; wrong-typed optional fields are stripped;
   invalid transcript turns / notes / timeline entries are dropped
   from their lists. Valid tickets pass through untouched. */
const TICKET_OPT_STRINGS = [
  "callbackAt", "createdAt", "assignee", "callbackPurpose",
  "caseReference", "callbackCompletedAt", "reviewUpdatedAt",
  "reviewedBy", "routedTo", "routingReason", "routingRule",
  "staffStatus", "updatedAt", "phoneNumber", "promisedWindow",
  "urgentBranch", "appointmentLabel", "lifecycleState", "barrier",
  "clinicalState", "clinicalQueue", "clinicalDetail",
  "clinicalTurnaround", "adminState", "adminQueue", "adminDetail",
  "adminTurnaround", "adminFee", "opsState", "opsQueue", "opsDetail",
  "opsTurnaround",
] as const;

function cleanTicket(v: unknown): SavedTicket | null {
  const t = cleanRecord<SavedTicket>(
    v,
    ["id", "scenario", "status", "caller", "need", "preferred",
     "slot", "callback", "outcome"],
    {
      ...Object.fromEntries(TICKET_OPT_STRINGS.map((f) => [f, "string"])),
      needsHuman: "boolean", callbackAgreedInCall: "boolean",
      afterHours: "boolean", lateMinutes: "number",
      reviewState: ["New", "Reviewed", "Approved"],
      assigneeSource: ["routing", "manual"],
      callbackSource: ["in-call", "post-call", "staff-adjusted"],
      priority: ["Urgent", "Normal"],
      identityState: ["verified", "failed"],
      lifecycleKind: ["confirm", "reminder", "waitlist", "backfill", "late", "no-show"],
      clinicalKind: ["refill", "results", "referral-out", "referral-in", "message", "pharmacy"],
      adminKind: ["intake", "billing", "waiver", "records", "contact"],
      opsKind: ["hold", "voicemail", "mass-reschedule", "complaint",
        "non-patient", "proxy", "language", "accessibility",
        "recall", "check-in", "check-out"],
    },
  );
  if (!t || !isRecord(v)) return null;
  /* Nested lists: repair by dropping invalid entries; a non-array
     transcript becomes empty (no turns are ever fabricated), a
     non-array notes/timeline field is stripped. */
  let out: SavedTicket | null = null;
  const patch = (f: string, val: unknown) => {
    if (!out) out = { ...t };
    if (val === undefined) delete (out as Record<string, unknown>)[f];
    else (out as Record<string, unknown>)[f] = val;
  };
  const turns = cleanList<Turn>(v.transcript, (x) =>
    cleanRecord<Turn>(x, ["who", "text"], {
      heard: "string", matchedLabel: "string", talkSecs: "number",
      matched: "boolean", capped: "boolean",
    }));
  if (!Array.isArray(v.transcript) || turns.length !== v.transcript.length
      || turns.some((x, i) => x !== (v.transcript as unknown[])[i]))
    patch("transcript", turns);
  for (const [f, req, opt] of [
    ["notes", ["text", "at"], {}],
    ["timeline", ["type", "label"], { detail: "string", at: "string" }],
  ] as const) {
    if (!(f in v) || v[f] === undefined) continue;
    if (!Array.isArray(v[f])) { patch(f, undefined); continue; }
    const list = cleanList(v[f], (x) => cleanRecord(x, [...req], { ...opt }));
    if (list.length !== (v[f] as unknown[]).length
        || list.some((x, i) => x !== (v[f] as unknown[])[i]))
      patch(f, list);
  }
  return out ?? t;
}

export function loadTickets(): SavedTicket[] {
  try {
    const raw = localStorage.getItem(TICKET_STORE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = cleanList(parsed, cleanTicket);
    /* Duplicate ids (tamper / partial write): keep the last copy,
       the same winner the two-tab merge would pick. */
    const byId = new Map<string, SavedTicket>();
    for (const t of cleaned) byId.set(t.id, t);
    const list = [...byId.values()];
    noteIgnored("the ticket store", parsed.length - list.length);
    return list;
  } catch {
    return [];
  }
}

/* Phase 5 fix: clear the ticket store as one unit (?fresh=1 and Clear). */
export function clearTicketStore() {
  try {
    localStorage.removeItem(TICKET_STORE_KEY);
    localStorage.removeItem(TICKET_COUNTER_KEY);
  } catch {
    /* Storage unavailable — nothing to clear. */
  }
}

export function peekTicketNumber(): number {
  try {
    const raw = localStorage.getItem(TICKET_COUNTER_KEY);
    /* D-W1: only a plain integer in a sane range is trusted.
       Counter values this app writes are always >= 1001 and far
       below the cap; anything else (tamper — including a huge
       value that would mint a malformed `PIP-1e+21` — partial
       write, float, junk) restarts from 1001 and the alloc guard
       below skips numbers already in the store. */
    if (!raw || !/^\d{1,9}$/.test(raw.trim())) return 1001;
    const n = Number(raw.trim());
    return n >= 1001 && n <= 999_999_999 ? n : 1001;
  } catch {
    return 1001;
  }
}

export function allocTicketNumber(): number {
  /* Phase 8 two-tab guard: skip numbers already present in the store,
     so a second tab that filed first can never be renumbered over. */
  const taken = new Set(loadTickets().map((t) => t.id));
  let next = peekTicketNumber();
  while (taken.has(`PIP-${next}`)) next += 1;
  try {
    localStorage.setItem(TICKET_COUNTER_KEY, String(next + 1));
  } catch {
    /* D-C2: quota/denied — numbering continues in memory and the
       taken-set guard above still prevents duplicate ids. */
    noteSaveFailed();
  }
  return next;
}

/* Phase 8 two-tab merge guard: every ticket write merges by id with
   what is currently stored — union of both lists, newer updatedAt
   wins per ticket — so a stale tab cannot drop a ticket another tab
   filed. Clearing saved tickets is the one deliberate whole-store
   removal and bypasses this (clearTicketStore). Same-ticket
   transcript interleaving from two tabs in the same call remains
   last-writer-wins; localStorage has no transactions (PHASE8.md §4). */
export function mergeWriteTickets(list: SavedTicket[]): SavedTicket[] {
  const stored = loadTickets();
  const byId = new Map<string, SavedTicket>();
  for (const t of stored) byId.set(t.id, t);
  for (const t of list) {
    const prev = byId.get(t.id);
    if (!prev || (t.updatedAt ?? "") >= (prev.updatedAt ?? "")) byId.set(t.id, t);
  }
  const merged = [...byId.values()].sort(
    (a, b) =>
      (a.createdAt ?? "").localeCompare(b.createdAt ?? "") ||
      a.id.localeCompare(b.id, undefined, { numeric: true }),
  );
  try {
    localStorage.setItem(TICKET_STORE_KEY, JSON.stringify(merged));
  } catch {
    /* D-C2: storage unavailable — the in-memory list still
       updates, and the save-failed note says so honestly. */
    noteSaveFailed();
  }
  return merged;
}


export type TicketNote = { text: string; at: string };

/* Phase 7: one entry in the ticket timeline (the depicted Outcome
   step — "Inbound call captured / Callback completed / Logged").
   `at` is absent only for events derived from a pre-Phase-7 ticket's
   existing fields, where no honest timestamp exists. */
export type TicketEvent = {
  type: string;
  label: string;
  detail?: string;
  at?: string;
};

export type SavedTicket = TicketRows & {
  id: string;
  scenario: string;
  transcript: Turn[];
  /* Phase 3: the callback time picked for this ticket. */
  callbackAt?: string;
  /* Phase 4: when the ticket was first filed (ISO). Tickets filed before
     Phase 4 have none — the dashboard shows "—" for them. */
  createdAt?: string;
  /* Phase 4: who owns this ticket, or undefined = Unassigned. */
  assignee?: string;
  /* Phase 4: staff notes, oldest first. */
  notes?: TicketNote[];
  /* Phase 7: why PIP will call back, captured at scheduling time. */
  callbackPurpose?: string;
  /* Phase 7: Maya's confirmed case reference ("1042" / "1043"). */
  caseReference?: string;
  /* Phase 7: flagged by the simulated human handoff (or a callback
     where the caller asked for help) until staff resolve it. */
  needsHuman?: boolean;
  /* Phase 7: when the simulated outbound callback completed (ISO). */
  callbackCompletedAt?: string;
  /* Phase 7: the event timeline, oldest first. Pre-Phase-7 tickets
     have none — deriveTimeline() reconstructs what it honestly can. */
  timeline?: TicketEvent[];
  /* Phase 8: staff review state, orthogonal to status. Absent on
     pre-Phase-8 tickets — reviewStateFor() (app/review.tsx) derives
     "New" for non-cancelled ones; no approval is ever fabricated. */
  reviewState?: "New" | "Reviewed" | "Approved";
  reviewUpdatedAt?: string;
  reviewedBy?: string;
  /* Phase 8: intake routing record + how the assignee got there. */
  routedTo?: string;
  routingReason?: string;
  routingRule?: string;
  assigneeSource?: "routing" | "manual";
  /* Phase 8: where the callback was agreed. */
  callbackSource?: "in-call" | "post-call" | "staff-adjusted";
  callbackAgreedInCall?: boolean;
  /* Phase 8: staff status set from the inbox during a live call —
     the live re-file must not overwrite it (see docs/PHASE8.md §4). */
  staffStatus?: string;
  /* Phase 8: last write (ISO), for the two-tab merge guard. */
  updatedAt?: string;
  /* Phase 9: safety front door. Absent on older tickets — priority
     derives "Normal", flags derive false; nothing is fabricated. */
  priority?: "Urgent" | "Normal";
  phoneNumber?: string;
  afterHours?: boolean;
  promisedWindow?: string;
  identityState?: "verified" | "failed";
  urgentBranch?: string;
  /* Phase 10: appointment lifecycle. Absent on older tickets. */
  lifecycleKind?: "confirm" | "reminder" | "waitlist" | "backfill" | "late" | "no-show";
  appointmentLabel?: string;
  lifecycleState?: string;
  barrier?: string;
  lateMinutes?: number;
  /* Phase 11: clinical-adjacent routing. Absent on older tickets. */
  clinicalKind?: "refill" | "results" | "referral-out" | "referral-in" | "message" | "pharmacy";
  clinicalState?: string;
  clinicalQueue?: string;
  clinicalDetail?: string;
  clinicalTurnaround?: string;
  /* Phase 12: admin, coverage & money. Absent on older tickets. */
  adminKind?: "intake" | "billing" | "waiver" | "records" | "contact";
  adminState?: string;
  adminQueue?: string;
  adminDetail?: string;
  adminTurnaround?: string;
  adminFee?: string;
  /* Phase 13: call-center operations. Absent on older tickets.
     Phase 14 extends the same field set with front-desk kinds
     (recall / check-in / check-out) so panel/inbox/search/export
     cannot drift — see docs/PHASE14.md §0. */
  opsKind?: "hold" | "voicemail" | "mass-reschedule" | "complaint" | "non-patient" | "proxy" | "language" | "accessibility" | "recall" | "check-in" | "check-out";
  opsState?: string;
  opsQueue?: string;
  opsDetail?: string;
  opsTurnaround?: string;
};

/* Phase 7: callback times are Toronto time, and say so wherever they
   are shown (the concept GIFs state the timezone). The stored label
   stays the plain slot label; this adds the label at display time, so
   pre-Phase-7 callback times gain it too. */
export function torontoTime(label?: string | null): string {
  if (!label) return "";
  return label.includes("Toronto time") ? label : `${label} · Toronto time`;
}

/* Phase 8 fix round (D-2): "Toronto time" must be computed in
   America/Toronto, never from device-local Date fields — a phone set
   to Asia/Kolkata was offered "tomorrow" while Toronto today 3 p.m.
   was still ahead. All slot/negotiation dates and the today/tomorrow
   decision go through these helpers (Intl timeZone, so DST is the
   platform's, not hand-rolled). Stored callback labels keep the exact
   existing format ("Today · Fri, Dec 11 · 3:00 PM (afternoon)"), so
   pre-fix records display/export unchanged. */
export function torontoParts(now = new Date()): {
  year: number; month: number; day: number; hour: number; minute: number;
} {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Toronto", hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric",
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour") % 24, minute: get("minute") };
}

/* Label for a Toronto wall-clock slot `offset` Toronto-days from now. */
export function torontoSlotLabel(now: Date, offset: number, h: number, part: string): string {
  const p = torontoParts(now);
  const date = new Date(Date.UTC(p.year, p.month - 1, p.day + offset));
  const day = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC", weekday: "short", month: "short", day: "numeric",
  }).format(date);
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  const time = `${hour12}:00 ${h < 12 ? "AM" : "PM"}`;
  return `${offset === 0 ? "Today" : "Tomorrow"} · ${day} · ${time} (${part})`;
}

/* Phase 7: append timeline events without duplicating the same event
   (the live call re-files its ticket on every beat, so "Slot booked"
   would otherwise be logged again and again). A re-scheduled callback
   has a different detail, so it appends — the timeline shows both.
   Phase 9 fix round (D1, spec §6): a re-saved callback phone replaces
   the number, so its single "phone-captured" event is updated in
   place (detail + timestamp) instead of appending a second event;
   any duplicates already stored collapse into that one event. */
export function appendTimeline(
  existing: TicketEvent[] | undefined,
  events: TicketEvent[],
): TicketEvent[] {
  let out = [...(existing ?? [])];
  for (const e of events) {
    if (e.type === "phone-captured") {
      const i = out.findIndex((x) => x.type === "phone-captured");
      if (i >= 0) {
        out[i] = { ...out[i], label: e.label, detail: e.detail, at: e.at ?? out[i].at };
        out = out.filter((x, j) => x.type !== "phone-captured" || j === i);
        continue;
      }
    }
    const dup = out.some(
      (x) => x.type === e.type && (x.detail ?? "") === (e.detail ?? ""),
    );
    if (!dup) out.push(e);
  }
  return out;
}

const TIMELINE_ORDER = [
  "inbound",
  "ticket-created",
  "after-hours",
  "urgent-escalation",
  "identity-verified",
  "identity-failed",
  "phone-captured",
  "routed",
  "reassigned",
  "callback-agreed-in-call",
  "staff-reviewed",
  "slot-adjusted",
  "callback-adjusted",
  "slot-approved",
  "staff-resolved",
  "case-reference",
  "slot-booked",
  "callback-scheduled",
  "callback-completed",
  "callback-attempted",
  "appointment-confirmed",
  "change-requested",
  "reminder-confirmed",
  "reminder-rescheduled",
  "reminder-cancelled",
  "waitlist-joined",
  "waitlist-left",
  "backfill-offered",
  "backfill-accepted",
  "backfill-declined",
  "backfill-expired",
  "late-within-grace",
  "late-staff-decision",
  "late-decision",
  "no-show",
  "no-show-followup",
  "refill-requested",
  "refill-incomplete",
  "refill-decision",
  "results-enquiry",
  "results-missing-requisition",
  "results-callback",
  "referral-enquiry",
  "referral-stage",
  "referral-inbound",
  "referral-returned",
  "clinician-message",
  "pharmacy-clarification",
  "pharmacy-answered",
  "intake-filed",
  "intake-forms",
  "intake-checked",
  "billing-enquiry",
  "billing-decision",
  "waiver-requested",
  "waiver-decision",
  "fee-disputed",
  "payment-recorded",
  "records-requested",
  "records-consent",
  "records-disclosure",
  "contact-update",
  "contact-updated",
  "late-decision-withdrawn",
  "human-handoff",
  "needs-human",
  "outcome",
];

/* Phase 7: the timeline for display/export. Stored events are the
   record; anything a pre-Phase-7 ticket never recorded is derived
   from its existing fields WITHOUT inventing events or timestamps —
   a derived slot/callback/outcome entry carries no time, because the
   old record does not know when it happened. Fix round (D-1): the
   merge is stored-first — a derived event is added ONLY when no
   stored equivalent exists, so a stored event (with its timestamp)
   is never shadowed or duplicated by its derived twin. "Outcome" is
   the one repeatable type whose derived form is the ticket's current
   outcome, so it fills in only when no stored outcome already says
   exactly that; "needs-human" is covered by a stored human-handoff. */
export function deriveTimeline(t: SavedTicket): TicketEvent[] {
  const derived: TicketEvent[] = [];
  if (t.createdAt) {
    derived.push({ type: "inbound", label: "Inbound call captured", at: t.createdAt });
    derived.push({ type: "ticket-created", label: "Ticket created", at: t.createdAt });
  }
  if (t.caseReference)
    derived.push({
      type: "case-reference",
      label: "Case reference confirmed",
      detail: t.caseReference,
    });
  if (t.slot && t.slot !== "—" && !t.slot.startsWith("Cancelled"))
    derived.push({ type: "slot-booked", label: "Slot booked", detail: t.slot });
  if (t.callbackAt)
    derived.push({
      type: "callback-scheduled",
      label: "Callback scheduled",
      detail: `${torontoTime(t.callbackAt)}${t.callbackPurpose ? ` · Purpose: ${t.callbackPurpose}` : ""}`,
    });
  if (t.callbackCompletedAt)
    derived.push({
      type: "callback-completed",
      label: "Callback completed",
      at: t.callbackCompletedAt,
    });
  if (t.needsHuman)
    derived.push({ type: "needs-human", label: "Needs human" });
  if (t.outcome && t.outcome !== "—")
    derived.push({ type: "outcome", label: "Outcome logged", detail: t.outcome });

  const stored = t.timeline ?? [];
  const merged = [...stored];
  /* D-3: a derived event is covered by ANY stored event that already
     records the same fact under a more specific type — an in-call
     agreement or a staff adjustment IS the callback scheduling, so
     deriving a second untimestamped "Callback scheduled" invents a
     duplicate. Same for a staff slot adjustment vs derived booking. */
  const COVERS: Record<string, string[]> = {
    "needs-human": ["needs-human", "human-handoff"],
    "callback-scheduled": ["callback-scheduled", "callback-agreed-in-call", "callback-adjusted"],
    "slot-booked": ["slot-booked", "slot-adjusted"],
  };
  for (const e of derived) {
    const covered =
      e.type === "outcome"
        ? stored.some(
            (x) => x.type === "outcome" && (x.detail ?? "") === (e.detail ?? ""),
          )
        : stored.some((x) => (COVERS[e.type] ?? [e.type]).includes(x.type));
    if (!covered) merged.push(e);
  }
  const rank = (e: TicketEvent) => {
    const i = TIMELINE_ORDER.indexOf(e.type);
    return i < 0 ? TIMELINE_ORDER.length : i;
  };
  return merged
    .map((e, i) => ({ e, i }))
    .sort((a, b) => {
      const at = a.e.at ?? "";
      const bt = b.e.at ?? "";
      /* Phase 8: near-equal timestamps (within 1s) are one filing
         moment — order by event sequence/rank, then insertion, not
         by millisecond noise. A handoff filed before the first reply
         carried a timestamp ~30ms BEFORE its own "Inbound call
         captured" (the handoff event is stamped in choose(), the
         inbound event in persistTicket()), which listed the handoff
         above the inbound capture. Genuinely separated events still
         sort by time; derived events keep honest absent timestamps. */
      if (at && bt) {
        const diff = Date.parse(at) - Date.parse(bt);
        if (Number.isFinite(diff) && diff !== 0) {
          /* D-4: rank reordering applies ONLY to the filing moment
             (events stamped by the live call filing itself, where the
             handoff can precede its own inbound capture by ~30 ms).
             Staff/later actions keep their real sequence even when
             clicked within a second — approve-then-adjust must list
             in that order. */
          const FILING = ["inbound", "ticket-created", "routed", "case-reference", "slot-booked", "human-handoff", "needs-human", "callback-agreed-in-call", "outcome"];
          const filingPair = FILING.includes(a.e.type) && FILING.includes(b.e.type);
          if (!filingPair || Math.abs(diff) > 1000) return diff < 0 ? -1 : 1;
        }
      }
      if (at && bt && Date.parse(at) === Date.parse(bt)) return a.i - b.i;
      if (rank(a.e) !== rank(b.e)) return rank(a.e) - rank(b.e);
      return a.i - b.i;
    })
    .map(({ e }) => e);
}

/* Phase 7: one-line timeline summary for the CSV export. */
export function formatTimeline(t: SavedTicket): string {
  return deriveTimeline(t)
    .map(
      (e) =>
        `${e.label}${e.detail ? ` — ${e.detail}` : ""}${e.at ? ` (${fmtTicketTime(e.at)})` : ""}`,
    )
    .join(" | ");
}

/* Same buckets as Phases 2–3 (moved here so the dashboard can share
   them): Scheduled covers the live "Callback logged" status too. */
export function ticketBucket(status: string): "Open" | "Scheduled" | "Resolved" | "Cancelled" {
  if (status === "Cancelled") return "Cancelled";
  if (status === "Resolved") return "Resolved";
  if (status === "Scheduled" || status === "Callback logged") return "Scheduled";
  return "Open";
}

/* ---------- staff ----------
   Fixed list, kept consistent everywhere an assignee appears (inbox
   detail, dashboard history, CSV/JSON export). "Nurse Alex" — not
   "Nurse Sam" — so staff are never confused with caller Sam Rivera. */
export const STAFF = ["Priya — Reception", "Dr. Lee", "Nurse Alex"] as const;

/* ---------- business profile ----------
   Business name, hours, services — editable, persisted in localStorage,
   reflected in the demo header, the hero note, and the dashboard. The
   defaults describe the small clinic the demo scenarios imply. The
   greeting line ("Hi, this is Pip, your AI receptionist…") has no
   business reference in it, so there is nothing to reflect there — the
   pre-recorded greeting audio says the same words as the on-screen
   line, and changing the words would make the audio lie. */
export type BusinessProfile = {
  name: string;
  hours: string;
  services: string[];
  /* Phase 9: FAQ + after-hours source of truth (settings-editable). */
  address: string;
  parking: string;
  whatToBring: string;
  openTime: string; // "09:00" 24h
  closeTime: string; // "17:00" 24h
  /* Phase 10: stated late-arrival grace rule (minutes). */
  lateGraceMinutes: number;
  /* Phase 12: labelled SAMPLE fee schedule (dollars) — the only
     source of fee amounts PIP may quote; staff confirm finals. */
  missedFee: number;
  recordsFee: number;
  formFee: number;
  uninsuredFee: number;
};

export const PROFILE_STORE_KEY = "pip-profile-v1";

export const DEFAULT_PROFILE: BusinessProfile = {
  name: "Maplewood Family Clinic",
  hours: "Mon–Fri 9:00 a.m.–5:00 p.m. · Sat 9:00 a.m.–1:00 p.m.",
  services: ["Check-ups", "New-patient visits", "Prescription renewals"],
  address: "128 Maplewood Avenue, Toronto (simulated address)",
  parking:
    "Free parking behind the clinic off Maplewood Lane; two accessible spots by the side entrance (simulated).",
  whatToBring:
    "Your appointment confirmation and a list of your current medications. Please don't bring or share a real health-card number in this demo.",
  openTime: "09:00",
  closeTime: "17:00",
  lateGraceMinutes: 10,
  missedFee: 40,
  recordsFee: 30,
  formFee: 25,
  uninsuredFee: 75,
};

const feeOr = (v: unknown, dflt: number): number =>
  typeof v === "number" && v >= 0 && v <= 10000 ? Math.round(v) : dflt;

export function loadProfile(): BusinessProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return DEFAULT_PROFILE;
    const p = parsed as Partial<BusinessProfile>;
    return {
      name:
        typeof p.name === "string" && p.name.trim()
          ? p.name.trim()
          : DEFAULT_PROFILE.name,
      hours: typeof p.hours === "string" ? p.hours : DEFAULT_PROFILE.hours,
      services: Array.isArray(p.services)
        ? p.services.filter((s): s is string => typeof s === "string")
        : DEFAULT_PROFILE.services,
      /* Phase 9 fields: pre-Phase-9 profiles gain the defaults —
         settings the demo always implied, now editable. */
      address: typeof p.address === "string" ? p.address : DEFAULT_PROFILE.address,
      parking: typeof p.parking === "string" ? p.parking : DEFAULT_PROFILE.parking,
      whatToBring:
        typeof p.whatToBring === "string" ? p.whatToBring : DEFAULT_PROFILE.whatToBring,
      openTime:
        typeof p.openTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.openTime)
          ? p.openTime
          : DEFAULT_PROFILE.openTime,
      closeTime:
        typeof p.closeTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.closeTime)
          ? p.closeTime
          : DEFAULT_PROFILE.closeTime,
      lateGraceMinutes:
        typeof p.lateGraceMinutes === "number" &&
        p.lateGraceMinutes >= 0 && p.lateGraceMinutes <= 60
          ? Math.round(p.lateGraceMinutes)
          : DEFAULT_PROFILE.lateGraceMinutes,
      /* Phase 12 sample fees: pre-Phase-12 profiles gain defaults. */
      missedFee: feeOr(p.missedFee, DEFAULT_PROFILE.missedFee),
      recordsFee: feeOr(p.recordsFee, DEFAULT_PROFILE.recordsFee),
      formFee: feeOr(p.formFee, DEFAULT_PROFILE.formFee),
      uninsuredFee: feeOr(p.uninsuredFee, DEFAULT_PROFILE.uninsuredFee),
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(p: BusinessProfile): void {
  try {
    localStorage.setItem(PROFILE_STORE_KEY, JSON.stringify(p));
  } catch {
    /* D-C2: storage unavailable — the in-memory profile still
       works, and the save-failed note says so honestly. */
    noteSaveFailed();
  }
}

/* ---------- ticket search ----------
   Matches caller name, ticket number, need/keyword (need, outcome,
   slot, callback, assignee, scenario, note text, preferred time, and
   — Phase 6 — the words the caller actually said, plus every
   transcript turn's text). Every word must match somewhere, so
   "maya thursday" narrows instead of widening. Fix round (Defect 3):
   the matcher used to index only callerSaid (voice) texts, so in a
   tap-only ticket "morning" — which lives only in the chip-reply
   transcript text and the preferred label — matched nothing. */
export function ticketMatches(t: SavedTicket, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    t.id,
    t.caller,
    t.scenario,
    t.need,
    t.outcome,
    t.slot,
    t.callback,
    t.callbackAt ?? "",
    /* Phase 7: purpose, case reference, needs-human flag, timeline. */
    t.callbackPurpose ?? "",
    t.caseReference ?? "",
    t.needsHuman ? "needs human" : "",
    ...deriveTimeline(t).flatMap((e) => [e.label, e.detail ?? ""]),
    t.assignee ?? "",
    /* Phase 8: review state, routing, callback source. */
    t.reviewState ?? (ticketBucket(t.status) === "Cancelled" ? "" : "New"),
    t.routedTo ?? "",
    t.routingReason ?? "",
    t.callbackSource ?? "",
    t.callbackAgreedInCall ? "callback agreed in call" : "",
    /* Phase 9: priority, phone, after-hours, identity, branch. */
    t.priority ?? "Normal",
    t.priority === "Urgent" ? "urgent" : "",
    t.phoneNumber ?? "",
    (t.phoneNumber ?? "").replace(/\D/g, ""),
    t.afterHours ? "after hours morning queue" : "",
    t.promisedWindow ?? "",
    t.identityState ? `identity ${t.identityState}` : "",
    t.urgentBranch ?? "",
    /* Phase 10: lifecycle kind/state, appointment, barrier. */
    t.lifecycleKind ?? "",
    t.lifecycleKind ? `lifecycle ${t.lifecycleKind}` : "",
    t.appointmentLabel ?? "",
    t.lifecycleState ?? "",
    t.barrier ?? "",
    t.lateMinutes !== undefined ? `late ${t.lateMinutes} minutes` : "",
    /* Phase 11: clinical kind/state/queue/detail/turnaround. */
    t.clinicalKind ?? "",
    t.clinicalKind ? `clinical ${t.clinicalKind}` : "",
    t.clinicalState ?? "",
    t.clinicalQueue ?? "",
    t.clinicalDetail ?? "",
    t.clinicalTurnaround ?? "",
    /* Phase 12: admin kind/state/queue/detail/turnaround/fee. */
    t.adminKind ?? "",
    t.adminKind ? `admin ${t.adminKind}` : "",
    t.adminState ?? "",
    t.adminQueue ?? "",
    t.adminDetail ?? "",
    t.adminTurnaround ?? "",
    t.adminFee ?? "",
    /* Phase 13: operations kind/state/queue/detail/turnaround. */
    t.opsKind ?? "",
    t.opsKind ? `operations ${t.opsKind}` : "",
    t.opsState ?? "",
    t.opsQueue ?? "",
    t.opsDetail ?? "",
    t.opsTurnaround ?? "",
    t.createdAt ?? "",
    t.preferred,
    ...(t.notes ?? []).map((n) => n.text),
    /* Phase 6: a ticket can be found by what the caller actually said. */
    ...callerUtterances(t.transcript ?? []).map((u) => u.text),
    /* Fix round: every transcript turn's text (tap replies included)
       and what was heard, so spoken / tapped words are searchable
       whether or not the mic was used. */
    ...(t.transcript ?? []).map((turn) => turn.text),
    ...(t.transcript ?? []).map((turn) => turn.heard ?? ""),
  ]
    .join(" ")
    .toLowerCase();
  return q
    .split(/\s+/)
    .every((tok) => hay.includes(tok));
}

export function fmtTicketTime(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  /* D-2: clinic timestamps display in Toronto time on any device. */
  return d.toLocaleString("en-US", {
    timeZone: "America/Toronto",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/* ---------- export ----------
   CSV and JSON of the same tickets, same columns. The download buttons
   use these generators; the headless test hooks in demo.tsx expose them
   so QA can verify the content without driving a browser download. */
const EXPORT_COLUMNS = [
  "Ticket",
  "Caller",
  "Scenario",
  "Need",
  "Status",
  "Slot booked",
  "Outcome",
  "Callback time",
  /* Phase 7: callback purpose, case reference, needs-human flag,
     and the timeline summary. */
  "Callback purpose",
  "Case reference",
  "Needs human",
  "Timeline",
  "Review state",
  "Routed to",
  "Routing reason",
  "Callback source",
  "Callback agreed in call",
  "Assigned to",
  "Notes",
  "Filed at",
  /* Phase 6: what the caller actually said, and how long they talked. */
  "Caller said",
  "Talk time",
  /* Phase 9 */
  "Priority",
  "Callback phone (simulated)",
  "After hours",
  "Promised window",
  "Identity",
  /* Phase 10 */
  "Lifecycle",
  "Appointment",
  "Lifecycle state",
  "Barrier",
  "Late minutes",
  /* Phase 11 */
  "Clinical kind",
  "Clinical state",
  "Clinical queue",
  "Clinical detail",
  "Turnaround",
  /* Phase 12 */
  "Admin kind",
  "Admin state",
  "Admin queue",
  "Admin detail",
  "Admin turnaround",
  "Admin fee (sample schedule)",
  /* Phase 13 */
  "Operations kind",
  "Operations state",
  "Operations queue",
  "Operations detail",
  "Operations turnaround",
] as const;

/* Phase 6: one captured utterance as an export cell — the raw heard
   words, the duration, and what PIP understood (or that it didn't
   match). Capped utterances say so. */
export function formatCallerSaid(t: SavedTicket): string {
  return callerUtterances(t.transcript ?? [])
    .map(
      (u) =>
        `"${u.text}" (${fmtTalkSecs(u.talkSecs)}, ${
          u.matched
            ? `matched "${u.matchedLabel ?? ""}"`
            : "not matched"
        }${u.capped ? ", stopped at 60 seconds" : ""})`,
    )
    .join(" | ");
}

export function ticketsToCsv(list: SavedTicket[]): string {
  const esc = (v: string) =>
    /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  const rows = list.map((t) =>
    [
      t.id,
      t.caller,
      t.scenario,
      t.need,
      t.status,
      t.slot,
      t.outcome,
      torontoTime(t.callbackAt),
      t.callbackPurpose ?? "",
      t.caseReference ?? "",
      t.needsHuman ? "Yes" : "",
      formatTimeline(t),
      t.reviewState ??
        (ticketBucket(t.status) === "Cancelled" ? "" : "New"),
      t.routedTo ?? "",
      t.routingReason ?? "",
      t.callbackSource ?? "",
      t.callbackAgreedInCall ? "Yes" : "",
      t.assignee ?? "Unassigned",
      (t.notes ?? [])
        .map((n) => `${n.text} (${fmtTicketTime(n.at)})`)
        .join(" | "),
      t.createdAt ?? "",
      formatCallerSaid(t),
      /* Fix round (Defect 2): a tap-only ticket has no talk time — the
         UI shows nothing (hasVoiceTurns guard), so the export must not
         write "0:00" either. Blank, like the UI. */
      hasVoiceTurns(t.transcript ?? [])
        ? fmtTalkSecs(talkTimeSecs(t.transcript ?? []))
        : "",
      t.priority ?? "Normal",
      t.phoneNumber ?? "",
      t.afterHours ? "Yes" : "",
      t.promisedWindow ?? "",
      t.identityState ?? "",
      t.lifecycleKind ?? "",
      t.appointmentLabel ?? "",
      t.lifecycleState ?? "",
      t.barrier ?? "",
      t.lateMinutes !== undefined ? String(t.lateMinutes) : "",
      t.clinicalKind ?? "",
      t.clinicalState ?? "",
      t.clinicalQueue ?? "",
      t.clinicalDetail ?? "",
      t.clinicalTurnaround ?? "",
      t.adminKind ?? "",
      t.adminState ?? "",
      t.adminQueue ?? "",
      t.adminDetail ?? "",
      t.adminTurnaround ?? "",
      t.adminFee ?? "",
      t.opsKind ?? "",
      t.opsState ?? "",
      t.opsQueue ?? "",
      t.opsDetail ?? "",
      t.opsTurnaround ?? "",
    ]
      .map(esc)
      .join(","),
  );
  return [EXPORT_COLUMNS.join(","), ...rows].join("\r\n");
}

export function ticketsToJson(list: SavedTicket[]): string {
  const rows = list.map((t) => ({
    ticket: t.id,
    caller: t.caller,
    scenario: t.scenario,
    need: t.need,
    status: t.status,
    slot: t.slot,
    outcome: t.outcome,
    callbackTime: t.callbackAt ?? null,
    /* Phase 7: the timezone the callback time is stated in, the
       purpose, Maya's case reference, the needs-human flag, when the
       simulated callback completed, and the event timeline. Absent
       values follow the blank/null convention (Phase 6 talk time). */
    callbackTimezone: t.callbackAt ? "Toronto time" : null,
    callbackPurpose: t.callbackPurpose ?? null,
    caseReference: t.caseReference ?? null,
    needsHuman: t.needsHuman ?? false,
    callbackCompletedAt: t.callbackCompletedAt ?? null,
    timeline: deriveTimeline(t).map((e) => ({
      type: e.type,
      label: e.label,
      detail: e.detail ?? null,
      at: e.at ?? null,
    })),
    reviewState:
      t.reviewState ??
      (ticketBucket(t.status) === "Cancelled" ? null : "New"),
    reviewUpdatedAt: t.reviewUpdatedAt ?? null,
    reviewedBy: t.reviewedBy ?? null,
    routedTo: t.routedTo ?? null,
    routingReason: t.routingReason ?? null,
    routingRule: t.routingRule ?? null,
    assigneeSource: t.assigneeSource ?? null,
    callbackSource: t.callbackSource ?? null,
    callbackAgreedInCall: t.callbackAgreedInCall ?? false,
    assignee: t.assignee ?? null,
    notes: (t.notes ?? []).map((n) => ({ text: n.text, at: n.at })),
    filedAt: t.createdAt ?? null,
    /* Phase 6: captured utterances + total talk time. */
    callerSaid: callerUtterances(t.transcript ?? []).map((u) => ({
      text: u.text,
      talkSecs: u.talkSecs,
      matched: u.matched,
      matchedLabel: u.matchedLabel ?? null,
      capped: u.capped ?? false,
    })),
    talkTimeSecs: talkTimeSecs(t.transcript ?? []),
    /* Fix round (Defect 2): a tap-only ticket has no talk time — the UI
       shows nothing (hasVoiceTurns guard), so the export must not write
       "0:00" either. null, like the UI's absence. talkTimeSecs stays 0
       (the numeric zero is factually correct). */
    talkTime: hasVoiceTurns(t.transcript ?? [])
      ? fmtTalkSecs(talkTimeSecs(t.transcript ?? []))
      : null,
    /* Phase 9 */
    priority: t.priority ?? "Normal",
    phoneNumber: t.phoneNumber ?? null,
    afterHours: t.afterHours ?? false,
    promisedWindow: t.promisedWindow ?? null,
    identityState: t.identityState ?? null,
    urgentBranch: t.urgentBranch ?? null,
    /* Phase 10 */
    lifecycleKind: t.lifecycleKind ?? null,
    appointmentLabel: t.appointmentLabel ?? null,
    lifecycleState: t.lifecycleState ?? null,
    barrier: t.barrier ?? null,
    lateMinutes: t.lateMinutes ?? null,
    /* Phase 11 */
    clinicalKind: t.clinicalKind ?? null,
    clinicalState: t.clinicalState ?? null,
    clinicalQueue: t.clinicalQueue ?? null,
    clinicalDetail: t.clinicalDetail ?? null,
    clinicalTurnaround: t.clinicalTurnaround ?? null,
    /* Phase 12 */
    adminKind: t.adminKind ?? null,
    adminState: t.adminState ?? null,
    adminQueue: t.adminQueue ?? null,
    adminDetail: t.adminDetail ?? null,
    adminTurnaround: t.adminTurnaround ?? null,
    adminFee: t.adminFee ?? null,
    /* Phase 13 */
    opsKind: t.opsKind ?? null,
    opsState: t.opsState ?? null,
    opsQueue: t.opsQueue ?? null,
    opsDetail: t.opsDetail ?? null,
    opsTurnaround: t.opsTurnaround ?? null,
  }));
  return JSON.stringify(rows, null, 2);
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportFilename(ext: "csv" | "json"): string {
  const p = torontoParts();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `pip-tickets-${p.year}-${pad(p.month)}-${pad(p.day)}.${ext}`;
}

/* ---------- ticket actions (inbox detail view) ----------
   Assign to a staff member (immediate — assignment is the action, no
   separate save), mark Resolved, add a note. Cancelled tickets get no
   actions at all (Q4-1): no assign select, no note form — only the
   "Cancelled — no further action" line and the read-only list of notes
   already on the ticket. Resolved tickets keep assign + notes
   (ownership and notes still matter after resolution) but no second
   Resolve button. */
export function TicketActions({
  ticket,
  onAssign,
  onResolve,
  onAddNote,
}: {
  ticket: SavedTicket;
  onAssign: (id: string, assignee: string | null) => void;
  onResolve: (id: string) => void;
  onAddNote: (id: string, text: string) => void;
}) {
  const [noteDraft, setNoteDraft] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const bucket = ticketBucket(ticket.status);
  const notes = ticket.notes ?? [];

  const addNote = () => {
    if (!noteDraft.trim()) return;
    onAddNote(ticket.id, noteDraft.trim());
    setNoteDraft("");
    setNoteSaved(true);
    window.setTimeout(() => setNoteSaved(false), 3000);
  };

  return (
    <div className="ticket-actions" aria-label={`Actions for ticket ${ticket.id}`}>
      <h5>Ticket actions</h5>
      {bucket === "Cancelled" ? (
        /* Cancelled is terminal — no actions at all (Q4-1): no assign
           select, no note form, so no write is possible from here. */
        <p className="action-state">Cancelled — no further action</p>
      ) : (
        <>
          <div className="action-row">
            <label className="field field-inline">
              <span>Assigned to</span>
              <select
                className="assign-select"
                value={ticket.assignee ?? ""}
                onChange={(e) => onAssign(ticket.id, e.target.value || null)}
                aria-label={`Assign ticket ${ticket.id}`}
              >
                <option value="">Unassigned</option>
                {STAFF.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            {bucket === "Resolved" ? (
              <span className="action-state">Resolved</span>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onResolve(ticket.id)}
              >
                Mark resolved
              </button>
            )}
          </div>
          <div className="note-form">
            <label className="field" htmlFor={`note-${ticket.id}`}>
              <span>Add a note</span>
              <textarea
                id={`note-${ticket.id}`}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                rows={2}
                placeholder="e.g. Called back — confirmed Thursday 10:30 a.m."
                maxLength={2000}
              />
            </label>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={addNote}
              disabled={!noteDraft.trim()}
            >
              Add note
            </button>
            {noteSaved ? (
              <span className="save-note" role="status">
                Note saved.
              </span>
            ) : null}
          </div>
        </>
      )}
      {notes.length > 0 ? (
        <ul className="note-list">
          {notes.map((n, i) => (
            <li key={`${n.at}-${i}`}>
              <span>{n.text}</span>
              <small>{fmtTicketTime(n.at)}</small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ticket-empty">No notes yet.</p>
      )}
    </div>
  );
}

/* ---------- business profile settings (dashboard section) ----------
   Name is required — an empty name is refused inline and the saved
   profile is untouched, so valid work is never lost to one bad field
   (P9). Hours and services are optional; services are one per line. */
export function ProfileSettings({
  profile,
  onSave,
}: {
  profile: BusinessProfile;
  onSave: (p: BusinessProfile) => void;
}) {
  const [name, setName] = useState(profile.name);
  const [hours, setHours] = useState(profile.hours);
  const [servicesText, setServicesText] = useState(profile.services.join("\n"));
  const [address, setAddress] = useState(profile.address);
  const [parking, setParking] = useState(profile.parking);
  const [whatToBring, setWhatToBring] = useState(profile.whatToBring);
  const [openTime, setOpenTime] = useState(profile.openTime);
  const [closeTime, setCloseTime] = useState(profile.closeTime);
  const [lateGrace, setLateGrace] = useState(String(profile.lateGraceMinutes));
  const [fees, setFees] = useState({ missed: String(profile.missedFee), records: String(profile.recordsFee), form: String(profile.formFee), uninsured: String(profile.uninsuredFee) });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  /* The saved profile can arrive after mount (loaded from storage in an
     effect in the demo) — sync the draft when it changes. Deferred a
     microtask so the update is a callback, not a synchronous setState in
     the effect body. Edits only ever leave through Save, so syncing
     never clobbers in-progress work. */
  useEffect(() => {
    queueMicrotask(() => {
      setName(profile.name);
      setHours(profile.hours);
      setServicesText(profile.services.join("\n"));
      setAddress(profile.address);
      setParking(profile.parking);
      setWhatToBring(profile.whatToBring);
      setOpenTime(profile.openTime);
      setCloseTime(profile.closeTime);
      setLateGrace(String(profile.lateGraceMinutes));
      setFees({ missed: String(profile.missedFee), records: String(profile.recordsFee), form: String(profile.formFee), uninsured: String(profile.uninsuredFee) });
    });
  }, [profile]);

  const save = () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Business name can't be empty.");
      /* Fix round: revert the field to the saved name instead of
         leaving it empty — the refusal used to strand a blank field
         that no longer matched the saved profile. */
      setName(profile.name);
      return;
    }
    setError(null);
    onSave({
      name: cleanName,
      hours: hours.trim(),
      services: servicesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      address: address.trim(),
      parking: parking.trim(),
      whatToBring: whatToBring.trim(),
      openTime: openTime || DEFAULT_PROFILE.openTime,
      closeTime: closeTime || DEFAULT_PROFILE.closeTime,
      lateGraceMinutes: Math.min(60, Math.max(0, parseInt(lateGrace, 10) || 0)),
      missedFee: feeOr(parseInt(fees.missed, 10), DEFAULT_PROFILE.missedFee),
      recordsFee: feeOr(parseInt(fees.records, 10), DEFAULT_PROFILE.recordsFee),
      formFee: feeOr(parseInt(fees.form, 10), DEFAULT_PROFILE.formFee),
      uninsuredFee: feeOr(parseInt(fees.uninsured, 10), DEFAULT_PROFILE.uninsuredFee),
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 4000);
  };

  return (
    <div className="profile-settings" aria-label="Business profile settings">
      <h4>Business profile</h4>
      <p className="tickets-sub">
        The name shows in the demo header and the hero; hours, services,
        address, parking and what-to-bring are what PIP answers clinic
        questions from, and open/close times decide the simulated
        after-hours clock. Saved in this browser only.
      </p>
      <div className="profile-form">
        <label className="field">
          <span>Business name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Maplewood Family Clinic"
            aria-label="Business name"
            maxLength={120}
          />
        </label>
        <label className="field">
          <span>Hours</span>
          <input
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            placeholder="Mon–Fri 9:00 a.m.–5:00 p.m."
            aria-label="Business hours"
            maxLength={120}
          />
        </label>
        <label className="field">
          <span>Opens (for after-hours clock)</span>
          <input type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} aria-label="Opening time" />
        </label>
        <label className="field">
          <span>Closes (for after-hours clock)</span>
          <input type="time" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} aria-label="Closing time" />
        </label>
        <label className="field">
          <span>Late-arrival grace (minutes)</span>
          <input type="number" min={0} max={60} value={lateGrace} onChange={(e) => setLateGrace(e.target.value)} aria-label="Late-arrival grace period in minutes" />
        </label>
        {([
          ["missed", "Sample missed-appointment fee ($)"],
          ["records", "Sample copy-of-records fee ($)"],
          ["form", "Sample form-completion fee ($)"],
          ["uninsured", "Sample uninsured-visit fee ($)"],
        ] as const).map(([key, label]) => (
          <label className="field" key={key}>
            <span>{label}</span>
            <input type="number" min={0} max={10000} value={fees[key]}
              onChange={(e) => setFees((f) => ({ ...f, [key]: e.target.value }))}
              aria-label={label} />
          </label>
        ))}
        <p className="tickets-sub field-wide">
          Sample fee schedule (simulated) — the only amounts PIP may
          quote; staff confirm every final amount. No payment is taken
          in this demo and no card details are ever asked for.
        </p>
        <label className="field field-wide">
          <span>Address / directions</span>
          <input value={address} onChange={(e) => setAddress(e.target.value)} aria-label="Address and directions" maxLength={300} />
        </label>
        <label className="field field-wide">
          <span>Parking</span>
          <input value={parking} onChange={(e) => setParking(e.target.value)} aria-label="Parking details" maxLength={300} />
        </label>
        <label className="field field-wide">
          <span>What to bring</span>
          <textarea value={whatToBring} onChange={(e) => setWhatToBring(e.target.value)} rows={2} aria-label="What to bring" maxLength={1000} />
        </label>
        <label className="field field-wide">
          <span>Services — one per line</span>
          <textarea
            value={servicesText}
            onChange={(e) => setServicesText(e.target.value)}
            rows={3}
            aria-label="Services, one per line"
            maxLength={2000}
          />
        </label>
      </div>
      {error ? (
        <p className="voice-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="action-row">
        <button type="button" className="btn btn-primary btn-sm" onClick={save}>
          Save profile
        </button>
        {saved ? (
          <span className="save-note" role="status">
            Saved — the demo header and Command Center now show &ldquo;{profile.name}
            &rdquo;.
          </span>
        ) : null}
      </div>
    </div>
  );
}

/* ---------- dashboard ----------
   P3/W1 pattern: 3–5 stat cards above the fold, then the history list
   (count line, compact rows, status as a labelled pill), then the
   profile settings. Every figure derives from the same ticket list as
   the inbox — no second ledger. Empty state first: with no calls the
   stats read 0 and the history says where calls come from. */
export type LifecycleSummary = {
  booked: number; open: number; waitlist: number; offers: number;
  reminders: number; noShows: number; lateDecisions: number;
};

export type ClinicalSummary = {
  refills: number; results: number; referralsOut: number;
  referralsIn: number; messages: number; pharmacy: number;
  /* Phase 11 fix round D4: identity/referral enquiry queue. */
  enquiries: number;
};

export type AdminSummary = {
  intake: number; billing: number; waiver: number;
  records: number; contact: number; enquiries: number;
};

export type OperationsSummary = {
  hold: number; voicemail: number; massReschedule: number;
  complaints: number; nonPatient: number; proxy: number;
  language: number; accessibility: number;
};

/* Phase 14: recalls + check-in/out counts, from the front-desk
   store (app/recalls.tsx). */
export type FrontDeskSummary = {
  recallsDue: number; recallsAwaiting: number; optedOut: number;
  checkIns: number; waiting: number; checkOuts: number;
};

export type LiveCallInfo = {
  caller: string;
  need: string;
  elapsedSecs: number;
  ticketId: string;
};

/* D-C2: honest in-product note when a browser-storage write has
   failed (quota/denied). Renders nothing while saves succeed, so
   the normal Command Center is unchanged; the demo keeps working
   in memory either way. */
function StorageSaveNote() {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const check = () => setFailed(storageSaveFailed());
    queueMicrotask(check);
    window.addEventListener(SAVE_FAILED_EVENT, check);
    return () => window.removeEventListener(SAVE_FAILED_EVENT, check);
  }, []);
  if (!failed) return null;
  return (
    <p className="tickets-sub" role="status">
      Saving to this browser failed (storage full or blocked) — this
      simulated demo keeps working in memory, but changes may not
      survive a reload.
    </p>
  );
}

export function Dashboard({
  tickets,
  profile,
  onProfileSave,
  onSelectTicket,
  onSimulateCallback,
  searchResetKey,
  liveCall,
  lifecycleSummary,
  clinicalSummary,
  adminSummary,
  operationsSummary,
  frontDeskSummary,
}: {
  tickets: SavedTicket[];
  profile: BusinessProfile;
  onProfileSave: (p: BusinessProfile) => void;
  onSelectTicket: (id: string) => void;
  /* Phase 7: run the simulated outbound callback for a Scheduled
     ticket straight from its history row. */
  onSimulateCallback?: (id: string) => void;
  /* Phase 5: increments when "Clear saved tickets" runs — the
     dashboard search clears with the tickets, so a stale query never
     filters an empty list. */
  searchResetKey?: number;
  /* Rebrand §5: the in-progress simulated call, for Live Conversations. */
  liveCall?: LiveCallInfo | null;
  /* Phase 10: appointment-lifecycle counts, from the lifecycle store. */
  lifecycleSummary?: LifecycleSummary | null;
  /* Phase 11: clinical queue counts, from the clinical store. */
  clinicalSummary?: ClinicalSummary | null;
  /* Phase 12: admin queue counts, from the admin store. */
  adminSummary?: AdminSummary | null;
  /* Phase 13: operations queue counts, from the operations store. */
  operationsSummary?: OperationsSummary | null;
  /* Phase 14: recall/check-in/out counts, from the front-desk store. */
  frontDeskSummary?: FrontDeskSummary | null;
}) {
  const [query, setQuery] = useState("");
  /* Phase 5: "Clear saved tickets" clears the dashboard search too.
     Deferred a microtask so the update is a callback, not a synchronous
     setState in the effect body (same pattern as the profile sync). */
  useEffect(() => {
    queueMicrotask(() => {
      if (searchResetKey) setQuery("");
    });
  }, [searchResetKey]);
  const countFor = (f: "All" | "Open" | "Scheduled" | "Resolved" | "Cancelled") =>
    f === "All"
      ? tickets.length
      : tickets.filter((t) => ticketBucket(t.status) === f).length;
  /* Newest first — history reads backwards from the inbox's filing
     order. The same search matcher as the inbox. */
  const history = [...tickets].reverse().filter((t) => ticketMatches(t, query));
  /* Phase 5 fix: the hours string already ends in a period ("…1:00
     p.m.") — appending one more rendered "p.m.." in the subtitle. Add
     the sentence period only when the hours text does not end in one. */
  const hoursText = profile.hours || "Hours not set";
  const hoursPeriod = hoursText.endsWith(".") ? "" : ".";
  /* ---------- Command Center figures (rebrand §5) ----------
     Every figure derives from the ticket store; an empty store shows
     real zeroes or an honest dash, never a sample percentage.
     AI Resolved % denominator: completed tickets (Resolved +
     Cancelled); numerator: completed with no human handoff
     (needsHuman flag or a human-handoff timeline event). */
  /* "Today" is read after mount — the prerender must not bake a date
     in (and Next flags new Date() during prerender). Tickets also
     load after mount, so figures settle together. */
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    queueMicrotask(() => setNow(new Date()));
  }, []);
  const todayKey = now?.toDateString();
  const callsToday = tickets.filter(
    (t) => t.createdAt && new Date(t.createdAt).toDateString() === todayKey,
  ).length;
  const completed = tickets.filter((t) =>
    ["Resolved", "Cancelled"].includes(ticketBucket(t.status)),
  );
  const aiResolved = completed.filter(
    (t) =>
      !t.needsHuman &&
      !(t.timeline ?? []).some((e) => e.type === "human-handoff"),
  ).length;
  const aiResolvedPct =
    completed.length === 0
      ? "—"
      : `${Math.round((aiResolved / completed.length) * 100)}%`;
  const appointments = tickets.filter(
    (t) =>
      t.slot && t.slot !== "—" && !t.slot.startsWith("Cancelled") &&
      ticketBucket(t.status) !== "Cancelled",
  ).length;
  const needsHumanCount = tickets.filter((t) => t.needsHuman).length;
  const urgentCount = tickets.filter((t) => t.priority === "Urgent").length;
  /* Phase 9: morning queue — after-hours tickets, urgent first. */
  const morningQueue = tickets
    .filter((t) => t.afterHours)
    .sort((a, b) =>
      (a.priority === "Urgent" ? 0 : 1) - (b.priority === "Urgent" ? 0 : 1));
  const unapprovedCount = tickets.filter(
    (t) =>
      ticketBucket(t.status) !== "Cancelled" &&
      (t.reviewState ?? "New") !== "Approved",
  ).length;
  const attention = tickets.filter(
    (t) =>
      ticketBucket(t.status) === "Open" ||
      t.needsHuman ||
      (ticketBucket(t.status) !== "Cancelled" &&
        (t.reviewState ?? "New") !== "Approved"),
  ).length;
  /* Call Activity: tickets filed per day, last 7 days, from store
     timestamps. Tickets without a filed time are not charted. */
  const chartDays = Array.from({ length: 7 }, (_, i) => {
    const d = now ? new Date(now) : new Date(0);
    d.setDate(d.getDate() - (6 - i));
    const key = d.toDateString();
    return {
      label: d.toLocaleDateString("en-US", { weekday: "short" }),
      full: d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }),
      count: tickets.filter(
        (t) => t.createdAt && new Date(t.createdAt).toDateString() === key,
      ).length,
    };
  });
  const chartMax = Math.max(1, ...chartDays.map((d) => d.count));
  const recentTickets = [...tickets].reverse().slice(0, 3);
  const fmtElapsed = (secs: number) =>
    `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

  return (
    <section
      className="dashboard"
      id="dashboard"
      aria-label="Command Center — front desk and contact center at a glance (simulated demo data)"
    >
      <div className="tickets-head">
        <div>
          <p className="eyebrow">Command Center · Simulated</p>
          <h3>Command Center</h3>
          <p className="tickets-sub" style={{ marginBottom: 8 }}>
            Your front desk and contact center at a glance.
          </p>
          <p className="tickets-sub">
            {profile.name} · {hoursText}
            {hoursPeriod} Every call that filed a ticket in this browser,
            newest first. Simulated demo data, no real calls.
          </p>
          <StorageSaveNote />
        </div>
        <span
          className="ai-online-pill"
          title="Simulated demo — no real phone line is live"
          aria-label="Simulated — AI online in this demo; no real phone line is live"
        >
          <i aria-hidden="true" /> Simulated — AI online
        </span>
        <div className="export-row">
          <button
            type="button"
            className="ctl"
            disabled={tickets.length === 0}
            title={tickets.length === 0 ? "No tickets to export yet" : undefined}
            onClick={() =>
              downloadFile(exportFilename("csv"), ticketsToCsv(tickets), "text/csv")
            }
          >
            Download CSV
          </button>
          <button
            type="button"
            className="ctl"
            disabled={tickets.length === 0}
            title={tickets.length === 0 ? "No tickets to export yet" : undefined}
            onClick={() =>
              downloadFile(
                exportFilename("json"),
                ticketsToJson(tickets),
                "application/json",
              )
            }
          >
            Download JSON
          </button>
        </div>
      </div>

      <div className="stat-grid cc-stats" role="group" aria-label="Command Center figures from the ticket store">
        <div className="stat-card">
          <span className="stat-num">{callsToday}</span>
          <span className="stat-label">Calls Today</span>
          <span className="stat-sub">{countFor("All")} total in this browser</span>
        </div>
        <div
          className="stat-card"
          title="Completed tickets (Resolved + Cancelled) finished without a human handoff, divided by all completed tickets. A dash means none completed yet."
        >
          <span className="stat-num">{aiResolvedPct}</span>
          <span className="stat-label">AI Resolved</span>
          <span className="stat-sub">
            {completed.length === 0
              ? "No completed calls yet"
              : `${aiResolved} of ${completed.length} completed, without human help`}
          </span>
        </div>
        <div className="stat-card">
          <span className="stat-num">{appointments}</span>
          <span className="stat-label">Appointments</span>
          <span className="stat-sub">{countFor("Scheduled")} scheduled · {countFor("Resolved")} resolved</span>
        </div>
        <div className="stat-card attention">
          <span className="stat-num">{attention}</span>
          <span className="stat-label">Needs Attention</span>
          <span className="stat-sub">
            {urgentCount} urgent · {needsHumanCount} needs human · {countFor("Open")} open ·{" "}
            {unapprovedCount} not yet approved
          </span>
        </div>
      </div>
      <p className="tickets-sub" style={{ marginBottom: 20 }}>
        Ticket counts — Total {countFor("All")} · Open {countFor("Open")} ·
        Scheduled {countFor("Scheduled")} · Resolved {countFor("Resolved")} ·
        Cancelled {countFor("Cancelled")}. All figures come from the tickets
        filed in this browser; simulated demo data only.
      </p>

      <div className="cc-grid">
        <div className="cc-panel">
          <h4>Live Conversations{liveCall ? " (1 live)" : ""}</h4>
          <p className="cc-sub">
            {liveCall
              ? "The simulated call in progress, then the most recent tickets."
              : "No call in progress — the most recent tickets are below. Answer a call above to see one live here."}
          </p>
          {!liveCall && recentTickets.length === 0 ? (
            <p className="cc-empty">
              No conversations yet — answer a call above and it will appear
              here while it happens.
            </p>
          ) : (
            <ul className="live-conv-list">
              {liveCall ? (
                <li>
                  <button
                    type="button"
                    className="live-conv"
                    onClick={() => onSelectTicket(liveCall.ticketId)}
                    aria-label={`Open live ticket ${liveCall.ticketId} for ${liveCall.caller}`}
                  >
                    <span className="caller-avatar" aria-hidden="true">
                      {liveCall.caller.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                    </span>
                    <span className="live-conv-main">
                      <b>{liveCall.caller}</b>
                      <small>{liveCall.need} · {liveCall.ticketId}</small>
                    </span>
                    <span className="live-pill">Live · {fmtElapsed(liveCall.elapsedSecs)}</span>
                  </button>
                </li>
              ) : null}
              {recentTickets
                .filter((t) => !liveCall || t.id !== liveCall.ticketId)
                .map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      className="live-conv"
                      onClick={() => onSelectTicket(t.id)}
                      aria-label={`Open ticket ${t.id} for ${t.caller}`}
                    >
                      <span className="caller-avatar" aria-hidden="true">
                        {t.caller.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                      </span>
                      <span className="live-conv-main">
                        <b>{t.caller}</b>
                        <small>
                          {t.need} · {t.id} · filed {fmtTicketTime(t.createdAt)}
                          {t.needsHuman ? " · Needs human" : ""}
                        </small>
                      </span>
                      <span className="ticket-status">{t.status}</span>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </div>

        <div className="cc-panel">
          <h4>Call Activity</h4>
          <p className="cc-sub">Tickets filed per day, last 7 days (simulated demo).</p>
          {tickets.length === 0 ? (
            <p className="cc-empty">
              No activity yet — each call you answer files a ticket, and its
              day lights up here.
            </p>
          ) : (
            <>
              <div className="call-chart" aria-hidden="true">
                {chartDays.map((d) => (
                  <div className="chart-col" key={d.full}>
                    <span className="chart-count">{d.count}</span>
                    <div
                      className={`chart-bar${d.count === 0 ? " zero" : ""}`}
                      style={{ height: `${Math.max(4, (d.count / chartMax) * 78)}px` }}
                    />
                    <span className="chart-day">{d.label}</span>
                  </div>
                ))}
              </div>
              <p className="sr-only">
                Call activity, tickets filed per day:{" "}
                {chartDays.map((d) => `${d.full}: ${d.count}`).join("; ")}.
              </p>
            </>
          )}
        </div>
      </div>

      <div className="morning-queue" aria-label="Morning queue — after-hours requests (simulated)">
        <h4>Morning queue — after-hours requests (simulated)</h4>
        <p className="cc-sub">
          Requests left while the simulated clock was after hours, urgent
          first. Routine requests are promised a follow-up in the window on
          their ticket; urgent ones were given emergency guidance on the call.
        </p>
        {morningQueue.length === 0 ? (
          <p className="cc-empty">
            No after-hours requests yet — set the simulated time to after
            hours on the incoming-call screen, answer, and leave a request.
          </p>
        ) : (
          <ul className="live-conv-list">
            {morningQueue.map((t) => (
              <li key={t.id}>
                <button type="button" className="live-conv" onClick={() => onSelectTicket(t.id)}
                  aria-label={`Open morning-queue ticket ${t.id} for ${t.caller}`}>
                  <span className="live-conv-main">
                    <b>{t.caller} · {t.id}</b>
                    <small>
                      {t.need} · Priority: {t.priority ?? "Normal"} · After hours
                      {t.promisedWindow ? ` · Promised: ${t.promisedWindow}` : ""}
                      {t.phoneNumber ? ` · Phone (simulated): ${t.phoneNumber}` : ""}
                    </small>
                  </span>
                  <span className="ticket-status">{t.status}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {lifecycleSummary ? (
        <div className="morning-queue" aria-label="Appointment lifecycle summary (simulated)">
          <h4>Appointment lifecycle (simulated)</h4>
          <p className="cc-sub">
            Shared schedule board: {lifecycleSummary.booked} booked ·{" "}
            {lifecycleSummary.open} open · {lifecycleSummary.waitlist} on
            the waitlist · {lifecycleSummary.offers} backfill offer
            {lifecycleSummary.offers === 1 ? "" : "s"} pending ·{" "}
            {lifecycleSummary.reminders} simulated reminder
            {lifecycleSummary.reminders === 1 ? "" : "s"} awaiting a
            response · {lifecycleSummary.noShows} no-show
            {lifecycleSummary.noShows === 1 ? "" : "s"} awaiting
            follow-up · {lifecycleSummary.lateDecisions} late-arrival
            decision{lifecycleSummary.lateDecisions === 1 ? "" : "s"}{" "}
            pending. No real SMS, email or calls are sent.{" "}
            <a href="#lifecycle">Open the lifecycle board</a>
          </p>
        </div>
      ) : null}

      {clinicalSummary ? (
        <div className="morning-queue" aria-label="Clinical request queues summary (simulated)">
          <h4>Clinical request queues (simulated)</h4>
          <p className="cc-sub">
            Routed to humans, never decided by PIP: {clinicalSummary.refills}{" "}
            refill{clinicalSummary.refills === 1 ? "" : "s"} awaiting clinician
            review · {clinicalSummary.results} results enquir
            {clinicalSummary.results === 1 ? "y" : "ies"} awaiting a nurse
            callback · {clinicalSummary.referralsOut} outbound referral
            {clinicalSummary.referralsOut === 1 ? "" : "s"} in progress ·{" "}
            {clinicalSummary.referralsIn} inbound referral
            {clinicalSummary.referralsIn === 1 ? "" : "s"} to check ·{" "}
            {clinicalSummary.messages} clinician message
            {clinicalSummary.messages === 1 ? "" : "s"} queued ·{" "}
            {clinicalSummary.pharmacy} pharmacy clarification
            {clinicalSummary.pharmacy === 1 ? "" : "s"} open ·{" "}
            {clinicalSummary.enquiries} identity/referral enquir
            {clinicalSummary.enquiries === 1 ? "y" : "ies"} awaiting
            callback/staff update. PIP never
            approves medication or discloses results.{" "}
            <a href="#clinical">Open the clinical queues</a>
          </p>
        </div>
      ) : null}

      {adminSummary ? (
        <div className="morning-queue" aria-label="Admin, coverage and money queues summary (simulated)">
          <h4>Admin, coverage &amp; money queues (simulated)</h4>
          <p className="cc-sub">
            Routed to staff, never decided by PIP: {adminSummary.intake}{" "}
            new-patient intake{adminSummary.intake === 1 ? "" : "s"} open ·{" "}
            {adminSummary.billing} coverage/billing enquir
            {adminSummary.billing === 1 ? "y" : "ies"} open ·{" "}
            {adminSummary.waiver} missed-fee/waiver review
            {adminSummary.waiver === 1 ? "" : "s"} open ·{" "}
            {adminSummary.records} document/records request
            {adminSummary.records === 1 ? "" : "s"} open ·{" "}
            {adminSummary.contact} contact update
            {adminSummary.contact === 1 ? "" : "s"} open ·{" "}
            {adminSummary.enquiries} identity enquir
            {adminSummary.enquiries === 1 ? "y" : "ies"} awaiting a callback.
            PIP never verifies coverage, waives fees, releases records or
            takes payment.{" "}
            <a href="#admin">Open the admin queues</a>
          </p>
        </div>
      ) : null}

      {operationsSummary ? (
        <div className="morning-queue" aria-label="Call-center operations queues summary (simulated)">
          <h4>Call-center operations queues (simulated)</h4>
          <p className="cc-sub">
            Simulated queue, voicemail and offers — no real telephony:{" "}
            {operationsSummary.hold} in virtual hold / awaiting callback
            when free · {operationsSummary.voicemail} voicemail
            {operationsSummary.voicemail === 1 ? "" : "s"} awaiting
            callback · {operationsSummary.massReschedule} schedule-change
            offer{operationsSummary.massReschedule === 1 ? "" : "s"}{" "}
            awaiting approval/response (nobody silently cancelled) ·{" "}
            {operationsSummary.complaints} complaint/feedback item
            {operationsSummary.complaints === 1 ? "" : "s"} in the manager
            queue · {operationsSummary.nonPatient} non-patient message
            {operationsSummary.nonPatient === 1 ? "" : "s"} open ·{" "}
            {operationsSummary.proxy} caregiver/proxy item
            {operationsSummary.proxy === 1 ? "" : "s"} open ·{" "}
            {operationsSummary.language} language/interpreter task
            {operationsSummary.language === 1 ? "" : "s"} open ·{" "}
            {operationsSummary.accessibility} accessibility task
            {operationsSummary.accessibility === 1 ? "" : "s"} open.
            PIP does not interpret and provides no TTY/relay/ASL service.{" "}
            <a href="#operations">Open the operations queues</a>
          </p>
        </div>
      ) : null}

      {frontDeskSummary ? (
        <div className="morning-queue" aria-label="Recalls and check-in out summary (simulated)">
          <h4>Recalls &amp; check-in/out (simulated)</h4>
          <p className="cc-sub">
            Simulated outreach only — no real message is sent and
            opt-outs are honoured permanently: {frontDeskSummary.recallsDue}{" "}
            recall{frontDeskSummary.recallsDue === 1 ? "" : "s"} due / awaiting
            simulated outreach · {frontDeskSummary.recallsAwaiting} awaiting
            patient response · {frontDeskSummary.optedOut} opted out of
            recall contact (no further outreach) · {frontDeskSummary.checkIns}{" "}
            check-in{frontDeskSummary.checkIns === 1 ? "" : "s"} expected/open
            ({frontDeskSummary.waiting} in the waiting room) ·{" "}
            {frontDeskSummary.checkOuts} check-out
            {frontDeskSummary.checkOuts === 1 ? "" : "s"} ready/open.
            Fees come only from the sample schedule and payment is
            handled by staff — PIP never takes payment.{" "}
            <a href="#frontdesk">Open recalls &amp; check-in/out</a>
          </p>
        </div>
      ) : null}

      <div className="practice-line" aria-label="Practice services">
        <span className="practice-label">Services</span>
        {profile.services.length > 0 ? (
          profile.services.map((s) => (
            <span key={s} className="service-chip">
              {s}
            </span>
          ))
        ) : (
          <span className="ticket-empty">No services listed yet.</span>
        )}
      </div>

      <div className="history-head">
        <h4>
          Call history
          {query.trim()
            ? ` — ${history.length} of ${tickets.length}`
            : ` — ${tickets.length} call${tickets.length === 1 ? "" : "s"}`}
        </h4>
        <div className="history-search">
          <input
            className="search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search — caller, ticket number, or keyword"
            aria-label="Search call history by caller, ticket number, or keyword"
            maxLength={200}
          />
          {/* Phase 6 fix (carried over): Clear search used to render only
              when a search matched nothing — with matches, the query had
              to be deleted by hand. It now renders whenever a query is
              present, so one tap clears it in either case. */}
          {query ? (
            <button type="button" className="ctl" onClick={() => setQuery("")}>
              Clear search
            </button>
          ) : null}
        </div>
      </div>

      {tickets.length === 0 ? (
        <p className="ticket-empty">
          No calls yet — answer a call above and PIP will file the ticket
          here, and the history will fill in.
        </p>
      ) : history.length === 0 ? (
        <p className="ticket-empty">
          No calls match &ldquo;{query.trim()}&rdquo;.{" "}
          <button type="button" className="link-btn" onClick={() => setQuery("")}>
            Clear search
          </button>
        </p>
      ) : (
        <ul className="history-list">
          {history.map((t) => (
            <li key={t.id} className="history-row">
              <button
                type="button"
                className="history-item"
                onClick={() => onSelectTicket(t.id)}
                aria-label={`Open ticket ${t.id} for ${t.caller}`}
              >
                <span className="history-id">{t.id}</span>
                <span className="history-main">
                  <b>{t.caller}</b>
                  <small>
                    {t.scenario} · {t.outcome}
                    {t.assignee ? ` · Assigned: ${t.assignee}` : ""}
                    {ticketBucket(t.status) !== "Cancelled"
                      ? ` · Review: ${t.reviewState ?? "New"}`
                      : ""}
                    {/* Phase 6: total caller talk time, when anything was
                        captured on this ticket. */}
                    {hasVoiceTurns(t.transcript ?? [])
                      ? ` · Talk ${fmtTalkSecs(talkTimeSecs(t.transcript ?? []))}`
                      : ""}{" "}
                    · {fmtTicketTime(t.createdAt)}
                  </small>
                  {/* Phase 7: the callback time (Toronto time) and
                      purpose on the row itself, not detail-only. */}
                  {t.callbackAt ? (
                    <small className="row-callback">
                      Callback: {torontoTime(t.callbackAt)}
                      {t.callbackPurpose ? ` · Purpose: ${t.callbackPurpose}` : ""}
                      {t.needsHuman ? " · Needs human" : ""}
                    </small>
                  ) : t.needsHuman ? (
                    <small className="row-callback">Needs human</small>
                  ) : null}
                </span>
                <span className="ticket-status">{t.status}</span>
              </button>
              {/* Phase 7: the simulated outbound callback, from the
                  dashboard. Only a Scheduled ticket with an agreed
                  callback time offers it — never a cancelled one. */}
              {onSimulateCallback &&
              t.callbackAt &&
              ticketBucket(t.status) === "Scheduled" ? (
                <button
                  type="button"
                  className="ctl simulate-callback-btn"
                  onClick={() => onSimulateCallback(t.id)}
                  aria-label={`Simulate callback call for ticket ${t.id}`}
                >
                  Simulate callback call
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <ProfileSettings profile={profile} onSave={onProfileSave} />
    </section>
  );
}
