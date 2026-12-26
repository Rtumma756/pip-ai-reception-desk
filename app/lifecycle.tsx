"use client";

/* ---------- Phase 10: appointment lifecycle completion ----------
   Confirm flow, simulated reminders inbox, waitlist + backfill,
   late-arrival handling, no-show follow-up, seeded shared schedule
   board. This module owns the lifecycle store, its transitions and
   the section UI; app/demo.tsx owns call state and what an overlay
   action means for the current call's ticket. See docs/PHASE10.md.
   Everything simulated: no real SMS/email/calls are sent, seeded
   people are synthetic sample data, PIP never decides fees or
   beyond-grace late arrivals — humans do, via tickets. */

import { storageGet, storageRemove, storageSet } from "../lib/data-env.mjs";
import { useEffect, useRef, useState } from "react";

import {
  allocTicketNumber,
  appendTimeline,
  loadTickets,
  mergeWriteTickets,
  type BusinessProfile,
  type LifecycleSummary,
  type SavedTicket,
  type TicketEvent,
} from "./business";
import { noteSaveFailed, parseLifecycleStore } from "./store-guard";
import { faqAnswer, safetyIntentForVoice } from "./safety";
import { matchSpeechToChoice } from "./matcher";
import {
  EXISTING_APPT, ticketRowsFor,
  type Action, type Choice, type Scenario, type Slot,
} from "./scenarios";

export const LIFECYCLE_STORE_KEY = "pip-lifecycle-v1";
export const OFFER_EXPIRY_LABEL = "15 simulated minutes";

export const CONFIRM_DONE_LINE =
  "Perfect — you're confirmed. A simulated reminder will appear in your reminder inbox the day before.";
export const CONFIRM_NONE_LINE =
  "I don't see a booked appointment on this call yet. We can book one together, or staff can check for you.";
export const CONFIRM_CHANGE_LINE =
  "No problem — I've ticketed your change request for the front desk. Your appointment stays booked until staff confirm the change.";
export const LATE_ASK_LINE =
  "Thanks for letting us know you're running late. How many minutes away are you?";
export const LATE_WITHIN_LINE =
  "You're within the grace period — please come in and check in at the front desk when you arrive.";
export const LATE_BEYOND_LINE =
  "That's past the grace period, so the front desk will decide. I've ticketed it for them and they'll confirm your options.";

export type ApptStatus =
  | "open" | "booked" | "confirmed" | "cancelled" | "no-show" | "checked-in-late";
export type Appointment = {
  id: string;
  slotLabel: string;
  day: string;
  part: "morning" | "afternoon";
  provider: string;
  patient: string | null;
  status: ApptStatus;
  source: string;
  note?: string;
  ticketRefs?: number;
  barrier?: string;
  followUp?: string;
  ticketId?: string;
};
export type WaitEntry = {
  id: string;
  patient: string;
  preference: string;
  laterLabel: string | null;
  laterApptId: string | null;
  seq: number;
  status: "waiting" | "accepted" | "left" | "closed";
  ticketId?: string;
};
export type Offer = {
  id: string;
  apptId: string;
  slotLabel: string;
  waitId: string;
  patient: string;
  status: "pending" | "accepted" | "declined" | "expired" | "closed";
  ticketId?: string;
};
export type Reminder = {
  id: string;
  apptId: string;
  patient: string;
  slotLabel: string;
  status: "pending" | "confirmed" | "cancelled" | "rescheduled" | "closed";
  ticketId?: string;
};
export type LifecycleStore = {
  appointments: Appointment[];
  waitlist: WaitEntry[];
  offers: Offer[];
  reminders: Reminder[];
  seq: number;
  /* Ticket ids that existed at the last board reset (D7): reset
     restores the sample day and withdraws pending offers; those
     older tickets stay in the inbox unchanged but no longer drive
     the board, so a later ticket change cannot re-free a slot or
     file a duplicate offer. New tickets sync normally. */
  resetIgnoredTicketIds?: string[];
};

const appt = (
  id: string, slotLabel: string, day: string, part: "morning" | "afternoon",
  patient: string | null, status: ApptStatus, source = "Sample seed (synthetic)",
): Appointment => ({ id, slotLabel, day, part, provider: "Dr. Lee", patient, status, source });

export function seedLifecycle(): LifecycleStore {
  return {
    seq: 100,
    appointments: [
      appt("wed-am", "Wednesday at 9:15 a.m.", "Wednesday", "morning", null, "open"),
      appt("thu-0900", "Thursday at 9:00 a.m.", "Thursday", "morning", "Nadia Hassan", "confirmed"),
      appt("thu-am", "Thursday at 10:30 a.m.", "Thursday", "morning", null, "open"),
      appt("thu-1130", "Thursday at 11:30 a.m.", "Thursday", "morning", "Tom Becker", "booked"),
      appt("thu-pm", "Thursday at 2:00 p.m.", "Thursday", "afternoon", null, "open"),
      appt("thu-1530", "Thursday at 3:30 p.m.", "Thursday", "afternoon", null, "open"),
      appt("fri-0930", "Friday at 9:30 a.m.", "Friday", "morning", "Grace Liu", "booked"),
      appt("fri-1015", "Friday at 10:15 a.m.", "Friday", "morning", null, "open"),
      appt("fri-1100", "Friday at 11:00 a.m.", "Friday", "morning", "Sam Rivera", "booked"),
      appt("fri-1330", "Friday at 1:30 p.m.", "Friday", "afternoon", "Elena Petrova", "booked"),
      appt("mon-1000", "Monday at 10:00 a.m.", "Monday", "morning", "Chris Novak", "booked"),
      { ...appt("tue-1000", "Tuesday at 10:00 a.m.", "Tuesday", "morning", "Ruth Adler", "no-show"),
        followUp: "Awaiting follow-up (simulated)" },
    ],
    waitlist: [
      { id: "wait-elena", patient: "Elena Petrova", preference: "Friday morning",
        laterLabel: "Friday at 1:30 p.m.", laterApptId: "fri-1330", seq: 1, status: "waiting" },
      { id: "wait-chris", patient: "Chris Novak", preference: "Friday",
        laterLabel: "Monday at 10:00 a.m.", laterApptId: "mon-1000", seq: 2, status: "waiting" },
    ],
    offers: [],
    reminders: [
      { id: "rem-nadia", apptId: "thu-0900", patient: "Nadia Hassan", slotLabel: "Thursday at 9:00 a.m.", status: "pending" },
      { id: "rem-grace", apptId: "fri-0930", patient: "Grace Liu", slotLabel: "Friday at 9:30 a.m.", status: "pending" },
      { id: "rem-sam", apptId: "fri-1100", patient: "Sam Rivera", slotLabel: "Friday at 11:00 a.m.", status: "pending" },
    ],
  };
}

/* D-C1: validate every stored record on load (store-guard) —
   incomplete appointments/waitlist/offers/reminders are dropped,
   no booking state is fabricated, valid records untouched. */
export function loadLifecycle(): LifecycleStore {
  try {
    return parseLifecycleStore(
      storageGet(LIFECYCLE_STORE_KEY), seedLifecycle);
  } catch {
    return seedLifecycle();
  }
}
export function saveLifecycle(store: LifecycleStore): void {
  try {
    storageSet(LIFECYCLE_STORE_KEY, JSON.stringify(store));
  } catch { /* D-C2: in-memory state still updates */ noteSaveFailed(); }
}
export function clearLifecycleStore(): void {
  try { storageRemove(LIFECYCLE_STORE_KEY); } catch { /* nothing to clear */ }
}

export function lifecycleSummary(store: LifecycleStore, tickets: SavedTicket[]): LifecycleSummary {
  return {
    booked: store.appointments.filter((a) => a.status === "booked" || a.status === "confirmed" || a.status === "checked-in-late").length,
    open: store.appointments.filter((a) => a.status === "open").length,
    waitlist: store.waitlist.filter((w) => w.status === "waiting").length,
    offers: store.offers.filter((o) => o.status === "pending").length,
    /* D9: count actionable reminders only — a stale reminder (its
       appointment already cancelled/moved/no-show) needs no action
       and must not inflate the board/Command Center pending count. */
    reminders: store.reminders.filter((r) => {
      if (r.status !== "pending") return false;
      const a = store.appointments.find((x) => x.id === r.apptId);
      return !!a && a.patient === r.patient &&
        a.status !== "cancelled" && a.status !== "no-show";
    }).length,
    noShows: store.appointments.filter((a) => a.status === "no-show" && a.followUp !== "Closed").length,
    lateDecisions: tickets.filter(
      (t) => t.lifecycleKind === "late" && (t.lifecycleState ?? "").startsWith("Staff decision pending"),
    ).length,
  };
}

/* Phase 12 N1: generic inbox "Mark resolved" closes linked open
   lifecycle queue records (waiting waitlist entry, pending offer,
   pending reminder, no-show follow-up) so board/CC counts stay
   consistent. Appointments are never cancelled by this; the late-
   decision count derives from the ticket and is synced by the
   caller. Returns true when a record was closed. */
export function closeLifecycleForTicket(ticketId: string): boolean {
  const store = loadLifecycle();
  let changed = false;
  for (const w of store.waitlist)
    if (w.ticketId === ticketId && w.status === "waiting") { w.status = "closed"; changed = true; }
  for (const o of store.offers)
    if (o.ticketId === ticketId && o.status === "pending") { o.status = "closed"; changed = true; }
  for (const r of store.reminders)
    if (r.ticketId === ticketId && r.status === "pending") { r.status = "closed"; changed = true; }
  for (const a of store.appointments)
    if (a.ticketId === ticketId && a.status === "no-show" && a.followUp !== "Closed") {
      a.followUp = "Closed"; changed = true;
    }
  if (changed) saveLifecycle(store);
  return changed;
}

/* ---------- ticket helpers (same store as every other ticket) --- */
type LifecycleKind = NonNullable<SavedTicket["lifecycleKind"]>;
const ev = (type: string, label: string, detail: string): TicketEvent =>
  ({ type, label, detail, at: new Date().toISOString() });

function newTicket(input: {
  caller: string; need: string; status: string; slot?: string;
  preferred?: string; callback: string; outcome: string;
  kind: LifecycleKind; appointmentLabel: string; lifecycleState: string;
  needsHuman?: boolean; barrier?: string; lateMinutes?: number;
  assignee?: string; event: TicketEvent; pipText: string;
}): SavedTicket {
  const now = new Date().toISOString();
  const assignee = input.assignee ?? "Priya — Reception";
  return {
    id: `PIP-${allocTicketNumber()}`,
    scenario: "Appointment lifecycle (simulated)",
    caller: input.caller, need: input.need, status: input.status,
    slot: input.slot ?? "—", preferred: input.preferred ?? "—",
    callback: input.callback, outcome: input.outcome,
    transcript: [{ who: "PIP", text: input.pipText }],
    createdAt: now, updatedAt: now, assignee, routedTo: assignee,
    routingReason: "Appointment lifecycle — front desk (simulated)",
    routingRule: "R4", assigneeSource: "routing", reviewState: "New",
    needsHuman: input.needsHuman ?? false,
    lifecycleKind: input.kind, appointmentLabel: input.appointmentLabel,
    lifecycleState: input.lifecycleState,
    ...(input.barrier ? { barrier: input.barrier } : {}),
    ...(input.lateMinutes !== undefined ? { lateMinutes: input.lateMinutes } : {}),
    timeline: appendTimeline(undefined, [
      { type: "ticket-created", label: "Ticket created", at: now },
      { type: "routed", label: `Routed to ${assignee}`,
        detail: "Appointment lifecycle — front desk (simulated) (R4)", at: now },
      input.event,
    ]),
  };
}

function patchTicket(
  list: SavedTicket[], id: string | undefined,
  patch: Partial<SavedTicket>, event?: TicketEvent,
): SavedTicket[] {
  if (!id) return list;
  const idx = list.findIndex((t) => t.id === id);
  if (idx < 0) return list;
  list[idx] = {
    ...list[idx], ...patch, updatedAt: new Date().toISOString(),
    ...(event ? { timeline: appendTimeline(list[idx].timeline, [event]) } : {}),
  };
  return list;
}

/* Phase 11 carry-in G1: cancelling or moving an appointment
   withdraws any pending late-arrival staff decision for that
   person+appointment — it must not stay queued for an appointment
   that no longer exists. Queue/summary counts derive from
   lifecycleState, so they update with the patch. Returns true when
   a decision was withdrawn. */
function withdrawLateDecision(
  tickets: SavedTicket[], patient: string, slotLabel: string, reason: string,
): boolean {
  let withdrew = false;
  for (const x of tickets) {
    if (x.lifecycleKind !== "late" || x.caller !== patient) continue;
    if (!(x.lifecycleState ?? "").startsWith("Staff decision pending")) continue;
    if ((x.appointmentLabel ?? "") !== slotLabel && (x.appointmentLabel ?? "") !== "") continue;
    /* D2: the late decision may live on the call ticket itself,
       whose slot the main-flow move already updated to Thursday —
       keep that move outcome/callback and append the withdrawal. */
    const movedTicket = reason === "moved" && x.slot.startsWith("Thursday");
    patchTicket(tickets, x.id, {
      status: x.status === "Cancelled" ? "Cancelled" : "Resolved",
      staffStatus: undefined, needsHuman: false,
      lifecycleState: `Late decision withdrawn — appointment ${reason} (simulated)`,
      ...(movedTicket ? {} : {
        callback: `Late decision withdrawn — appointment ${reason} (simulated)`,
      }),
      ...(x.status === "Cancelled" ? {} : {
        outcome: movedTicket
          ? `${x.outcome} Late-arrival staff decision withdrawn — appointment moved (simulated).`
          : `Late-arrival staff decision withdrawn — appointment ${reason} (simulated)`,
      }),
    }, ev("late-decision-withdrawn",
      `Late decision withdrawn — appointment ${reason} (simulated)`,
      `${patient} — ${slotLabel}: no staff decision needed`));
    withdrew = true;
  }
  return withdrew;
}

/* Offer a freed slot to the first waiting person in fair order who
   has not already declined/expired for this slot (spec §4 — D2:
   preference is recorded on the entry but is NOT a filter; the
   undisclosed preference filter that starved non-Friday slots is
   removed, so staff-cancel and decline/expiry chains offer in the
   same fair order as every other source). D1 fairness choice: a
   waiter who already holds a pending offer is skipped for this
   slot — one person never holds two pending offers — and the slot
   passes to the next eligible waiter; if nobody is eligible it
   rests Open with the staff "Offer to waitlist" action. Mutates
   the draft store + ticket list; returns the offer or null. */
function maybeOffer(
  store: LifecycleStore, tickets: SavedTicket[], apptId: string,
  opts: { ignorePreference?: boolean; freshRound?: boolean } = {},
): Offer | null {
  const a = store.appointments.find((x) => x.id === apptId);
  if (!a || a.status !== "open") return null;
  if (store.offers.some((o) => o.apptId === apptId && o.status === "pending")) return null;
  const tried = new Set(
    opts.freshRound ? [] :
    store.offers.filter((o) => o.apptId === apptId && o.status !== "pending").map((o) => o.waitId),
  );
  const pendingHolders = new Set(
    store.offers.filter((o) => o.status === "pending")
      .flatMap((o) => [o.waitId, o.patient.toLowerCase()]),
  );
  const next = [...store.waitlist]
    .filter((w) => w.status === "waiting" && !tried.has(w.id))
    .filter((w) => !pendingHolders.has(w.id) &&
      !pendingHolders.has(w.patient.toLowerCase()))
    .sort((x, y) => x.seq - y.seq)[0];
  if (!next) return null;
  const offer: Offer = {
    id: `offer-${++store.seq}`, apptId, slotLabel: a.slotLabel,
    waitId: next.id, patient: next.patient, status: "pending",
  };
  const ticket = newTicket({
    caller: next.patient, need: "Waitlist backfill offer",
    status: "Open — backfill offer pending", preferred: next.preference,
    callback: `Simulated offer — expires after ${OFFER_EXPIRY_LABEL}; no real message sent`,
    outcome: `Offered ${a.slotLabel} from the waitlist (simulated)`,
    kind: "backfill", appointmentLabel: a.slotLabel,
    lifecycleState: `Offer pending — expires after ${OFFER_EXPIRY_LABEL}`,
    event: ev("backfill-offered", "Backfill offered (simulated)",
      `${a.slotLabel} offered to ${next.patient} (waitlist fair order)`),
    pipText: `Simulated backfill offer: ${a.slotLabel} is open and has been offered to ${next.patient}. No real message was sent.`,
  });
  offer.ticketId = ticket.id;
  tickets.push(ticket);
  store.offers.push(offer);
  a.note = `Offer pending — ${next.patient} (expires after ${OFFER_EXPIRY_LABEL})`;
  return offer;
}

/* ---------- in-call overlay definitions (confirm / late) -------- */
export type LifecycleOverlay = {
  view: "confirm" | "late";
  stage: "ask" | "done" | "bring" | "change" | "none" | "within" | "beyond";
  slotLabel: string | null;
};

export function overlayLine(
  o: LifecycleOverlay, profile: BusinessProfile,
): { text: string; lineId: string } {
  if (o.view === "late") {
    if (o.stage === "within") return { text: LATE_WITHIN_LINE, lineId: "late-within" };
    if (o.stage === "beyond") return { text: LATE_BEYOND_LINE, lineId: "late-beyond" };
    return { text: LATE_ASK_LINE, lineId: "late-ask" };
  }
  if (o.stage === "done") return { text: CONFIRM_DONE_LINE, lineId: "confirm-done" };
  if (o.stage === "change") return { text: CONFIRM_CHANGE_LINE, lineId: "confirm-change" };
  if (o.stage === "none") return { text: CONFIRM_NONE_LINE, lineId: "confirm-none" };
  if (o.stage === "bring")
    return { text: faqAnswer("bring", profile, false), lineId: "tts:bring" };
  return {
    text: `You're booked for ${(o.slotLabel ?? "").replace(/\.$/, "")}. Will you be there? I can also tell you what to bring.`,
    lineId: "tts:confirm-ask",
  };
}

export function overlayChoices(o: LifecycleOverlay): Choice[] {
  const back: Choice = { label: "Back to my call", reply: "Back to my call, please.", tag: "lc-back" };
  if (o.view === "late") {
    if (o.stage === "ask")
      return [
        { label: "About 5 minutes", reply: "About five minutes away.", tag: "lc-late-5" },
        { label: "About 10 minutes", reply: "About ten minutes away.", tag: "lc-late-10" },
        { label: "About 25 minutes", reply: "About twenty-five minutes away.", tag: "lc-late-25" },
        back,
      ];
    return [back];
  }
  if (o.stage === "ask")
    return [
      { label: "Yes, I'll be there", reply: "Yes, I'll be there.", tag: "lc-confirm-yes" },
      { label: "What should I bring?", reply: "What should I bring?", tag: "lc-bring" },
      { label: "I need to change it", reply: "I need to change it.", tag: "lc-change" },
      back,
    ];
  if (o.stage === "none")
    return [
      { label: "Book one together", reply: "Let's book one together.", tag: "lc-back" },
      { label: "Speak to a person about it", reply: "Please get someone to check for me.", tag: "lc-person" },
    ];
  return [back];
}

/* Board-side effects of overlay actions (read-modify-write). */
export function boardConfirm(caller: string, slotLabel: string | null): void {
  if (!slotLabel) return;
  const store = loadLifecycle();
  const a = store.appointments.find(
    (x) => x.patient === caller && x.slotLabel === slotLabel &&
      (x.status === "booked" || x.status === "confirmed"),
  );
  if (a) { a.status = "confirmed"; a.note = "Confirmed on the call (simulated)"; saveLifecycle(store); }
}
export function boardNote(caller: string, slotLabel: string | null, note: string): void {
  if (!slotLabel) return;
  const store = loadLifecycle();
  const a = store.appointments.find(
    (x) => x.patient === caller && x.slotLabel === slotLabel &&
      (x.status === "booked" || x.status === "confirmed"),
  );
  if (a) { a.note = note; saveLifecycle(store); }
}

/* ---------- section UI ------------------------------------------- */
const STATUS_LABEL: Record<ApptStatus, string> = {
  open: "Open", booked: "Booked", confirmed: "Confirmed",
  cancelled: "Cancelled", "no-show": "No-show", "checked-in-late": "Checked in late",
};
const BARRIERS = ["Transport", "Work or school", "Forgot", "Feeling unwell", "Cost concern", "Other", "Prefer not to say"];

export function LifecycleSection({
  tickets, setTickets, profile, tick, onSummary, onSelectTicket,
}: {
  tickets: SavedTicket[];
  setTickets: (t: SavedTicket[]) => void;
  profile: BusinessProfile;
  tick: number;
  onSummary: (s: LifecycleSummary) => void;
  onSelectTicket: (id: string) => void;
}) {
  const [store, setStore] = useState<LifecycleStore>(() => seedLifecycle());
  const [notice, setNotice] = useState<string | null>(null);
  const [rescheduleFor, setRescheduleFor] = useState<string | null>(null);
  const [rebookFor, setRebookFor] = useState<string | null>(null);
  const [joinName, setJoinName] = useState("");
  const [joinPref, setJoinPref] = useState("earliest");
  const [joinLater, setJoinLater] = useState("");
  const loadedRef = useRef(false);

  const reload = () => setStore(loadLifecycle());
  useEffect(() => { queueMicrotask(() => { loadedRef.current = true; reload(); }); }, [tick, tickets]);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LIFECYCLE_STORE_KEY) reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    onSummary(lifecycleSummary(store, tickets));
    (window as unknown as { __pipLifecycle?: () => LifecycleStore }).__pipLifecycle = () => store;
  }, [store, tickets, onSummary]);

  /* Commit one transition: fresh store + fresh tickets, mutate,
     persist both, refresh state. Guards inside each action make
     double-taps and stale clicks no-ops. */
  const commit = (fn: (s: LifecycleStore, t: SavedTicket[]) => string | null) => {
    const s = loadLifecycle();
    const t = loadTickets();
    const msg = fn(s, t);
    saveLifecycle(s);
    setStore(s);
    setTickets(mergeWriteTickets(t));
    if (msg) setNotice(msg);
  };

  /* Shared-resource sync: scenario bookings land on the board; Sam
     cancelling/moving frees Fri 11:00 and starts backfill. Runs
     only when a change is detected, so it cannot loop. */
  useEffect(() => {
    if (!loadedRef.current) return;
    const s = loadLifecycle();
    let changed = false;
    const t = loadTickets();
    const ignored = new Set(s.resetIgnoredTicketIds ?? []);
    for (const slotId of ["wed-am", "thu-am", "thu-pm"]) {
      const a = s.appointments.find((x) => x.id === slotId);
      if (!a) continue;
      const holders = tickets.filter(
        (x) => x.slot === a.slotLabel && x.status !== "Cancelled" &&
          x.scenario !== "Appointment lifecycle (simulated)" && !ignored.has(x.id),
      );
      if (holders.length && a.status === "open" && !s.offers.some((o) => o.apptId === a.id && o.status === "pending")) {
        a.patient = holders[0].caller; a.status = "booked";
        a.source = `Booked on ticket ${holders[0].id} (simulated)`;
        changed = true;
      }
      const refs = holders.filter((h) => h.caller !== a.patient).length;
      if (a.patient && (a.ticketRefs ?? 0) !== refs) { a.ticketRefs = refs; changed = true; }
    }
    const fri = s.appointments.find((x) => x.id === "fri-1100");
    const sam = tickets.find((x) => x.caller === "Sam Rivera" && x.scenario === "Reschedule / cancel" && !ignored.has(x.id));
    if (fri && sam && fri.patient === "Sam Rivera" && (fri.status === "booked" || fri.status === "confirmed")) {
      if (sam.status === "Cancelled") {
        fri.patient = null; fri.status = "open";
        fri.source = "Freed — Sam cancelled (simulated)"; fri.note = undefined;
        /* G1: a pending late decision for the cancelled appointment
           is withdrawn, not left queued. */
        withdrawLateDecision(t, "Sam Rivera", fri.slotLabel, "cancelled");
        maybeOffer(s, t, fri.id); changed = true;
      } else if (sam.slot.startsWith("Thursday")) {
        /* D2: main-flow move — the shared call ticket may still
           carry the open late-decision status, so the Thursday slot
           alone is the move signal (cancel keys off status). */
        fri.patient = null; fri.status = "open";
        fri.source = "Freed — Sam rescheduled (simulated)"; fri.note = undefined;
        withdrawLateDecision(t, "Sam Rivera", fri.slotLabel, "moved");
        maybeOffer(s, t, fri.id); changed = true;
      }
    }
    /* G1, order-independent: Sam's main-flow cancel/move withdraws a
       pending late decision even if the board slot was already freed
       by an earlier sync pass. */
    if (sam && sam.status === "Cancelled" &&
        withdrawLateDecision(t, "Sam Rivera", "Friday at 11:00 a.m.", "cancelled")) changed = true;
    if (sam && sam.slot.startsWith("Thursday") && sam.status !== "Cancelled" &&
        withdrawLateDecision(t, "Sam Rivera", "Friday at 11:00 a.m.", "moved")) changed = true;
    if (changed) {
      saveLifecycle(s); setStore(s); setTickets(mergeWriteTickets(t));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tickets]);

  const openSlots = store.appointments.filter(
    (a) => a.status === "open" && !store.offers.some((o) => o.apptId === a.id && o.status === "pending"),
  );
  const summary = lifecycleSummary(store, tickets);
  const lateQueue = tickets.filter(
    (t) => t.lifecycleKind === "late" && (t.lifecycleState ?? "").startsWith("Staff decision pending"),
  );
  const noShows = store.appointments.filter((a) => a.status === "no-show" && a.followUp !== "Closed");
  const waiting = [...store.waitlist].filter((w) => w.status === "waiting").sort((a, b) => a.seq - b.seq);

  /* ----- actions ----- */
  const reminderRespond = (remId: string, kind: "confirm" | "cancel" | "reschedule", newApptId?: string) =>
    commit((s, t) => {
      const r = s.reminders.find((x) => x.id === remId);
      if (!r || r.status !== "pending") return "That reminder was already answered — no change made.";
      const a = s.appointments.find((x) => x.id === r.apptId);
      if (!a || a.patient !== r.patient || a.status === "cancelled" || a.status === "no-show")
        return "That appointment already changed — the reminder needs no action.";
      if (kind === "confirm") {
        a.status = "confirmed"; a.note = "Confirmed from simulated reminder";
        r.status = "confirmed";
        const ticket = newTicket({
          caller: r.patient, need: "Confirm appointment (simulated reminder)",
          status: "Resolved", slot: a.slotLabel, preferred: a.slotLabel,
          callback: "Simulated reminder confirmed — no real message was sent",
          outcome: "Appointment confirmed from simulated reminder",
          kind: "reminder", appointmentLabel: a.slotLabel,
          lifecycleState: "Reminder confirmed (simulated)",
          event: ev("reminder-confirmed", "Reminder confirmed (simulated)", a.slotLabel),
          pipText: `Simulated reminder confirmed by ${r.patient} for ${a.slotLabel}. No real SMS or email was sent.`,
        });
        r.ticketId = ticket.id; t.push(ticket);
        return `${r.patient} confirmed ${a.slotLabel} (simulated). Ticket ${ticket.id}.`;
      }
      if (kind === "cancel") {
        a.patient = null; a.status = "open"; a.source = "Freed — reminder cancel (simulated)"; a.note = undefined;
        r.status = "cancelled";
        const ticket = newTicket({
          caller: r.patient, need: "Cancel appointment (simulated reminder)",
          status: "Cancelled", slot: `Cancelled (was ${r.slotLabel})`,
          callback: "Simulated reminder cancelled — no real message was sent",
          outcome: "Cancelled from simulated reminder — slot freed for waitlist",
          kind: "reminder", appointmentLabel: r.slotLabel,
          lifecycleState: "Reminder cancelled (simulated) — slot freed",
          event: ev("reminder-cancelled", "Reminder cancelled (simulated)", r.slotLabel),
          pipText: `Simulated reminder cancelled by ${r.patient} for ${r.slotLabel}. The slot is open for the waitlist. No real SMS or email was sent.`,
        });
        r.ticketId = ticket.id; t.push(ticket);
        withdrawLateDecision(t, r.patient, r.slotLabel, "cancelled");
        const offer = maybeOffer(s, t, a.id);
        return `${r.slotLabel} cancelled and freed (simulated).${offer ? ` Offered to ${offer.patient} from the waitlist.` : ""}`;
      }
      const target = s.appointments.find((x) => x.id === newApptId);
      if (!target || target.status !== "open" ||
          s.offers.some((o) => o.apptId === target.id && o.status === "pending"))
        return "That slot is no longer open — please pick another.";
      const oldLabel = a.slotLabel;
      target.patient = r.patient; target.status = "booked";
      target.source = "Rescheduled from simulated reminder"; target.note = undefined;
      a.patient = null; a.status = "open"; a.source = "Freed — reminder reschedule (simulated)"; a.note = undefined;
      r.status = "rescheduled";
      const ticket = newTicket({
        caller: r.patient, need: "Reschedule appointment (simulated reminder)",
        status: "Scheduled", slot: target.slotLabel, preferred: target.slotLabel,
        callback: "Simulated reminder rescheduled — no real message was sent",
        outcome: `Rescheduled ${oldLabel} → ${target.slotLabel} (simulated)`,
        kind: "reminder", appointmentLabel: target.slotLabel,
        lifecycleState: "Reminder rescheduled (simulated)",
        event: ev("reminder-rescheduled", "Reminder rescheduled (simulated)", `${oldLabel} → ${target.slotLabel}`),
        pipText: `Simulated reminder reschedule by ${r.patient}: ${oldLabel} moved to ${target.slotLabel}. No real SMS or email was sent.`,
      });
      r.ticketId = ticket.id; t.push(ticket);
      withdrawLateDecision(t, r.patient, oldLabel, "moved");
      const offer = maybeOffer(s, t, a.id);
      setRescheduleFor(null);
      return `${r.patient} moved to ${target.slotLabel} (simulated).${offer ? ` ${oldLabel} offered to ${offer.patient}.` : ""}`;
    });

  const boardAction = (apptId: string, action: "cancel" | "no-show" | "remind" | "offer-again" | "late-8" | "late-25") =>
    commit((s, t) => {
      const a = s.appointments.find((x) => x.id === apptId);
      if (!a) return null;
      if (action === "remind") {
        if (!a.patient || (a.status !== "booked" && a.status !== "confirmed"))
          return "Only a booked appointment can get a simulated reminder.";
        if (s.reminders.some((r) => r.apptId === a.id && r.status === "pending"))
          return `A simulated reminder for ${a.patient} is already pending.`;
        s.reminders.push({ id: `rem-${++s.seq}`, apptId: a.id, patient: a.patient, slotLabel: a.slotLabel, status: "pending" });
        return `Simulated reminder queued for ${a.patient} — no real SMS or email was sent.`;
      }
      if (action === "offer-again") {
        const pending = s.offers.find((o) => o.apptId === a.id && o.status === "pending");
        if (pending)
          return `${a.slotLabel} is already offered to ${pending.patient} — no duplicate offer made (simulated).`;
        const offer = maybeOffer(s, t, a.id, { ignorePreference: true, freshRound: true });
        return offer ? `${a.slotLabel} offered to ${offer.patient} (staff offer, simulated).`
          : "Nobody eligible is waiting for that slot right now — anyone waiting already holds a pending offer, or the waitlist is empty.";
      }
      if (action === "cancel") {
        if (!a.patient || a.status === "cancelled" || a.status === "open") return "That slot is already open.";
        const patient = a.patient;
        a.patient = null; a.status = "open"; a.source = "Freed — staff cancellation (simulated)"; a.note = undefined;
        const ticket = newTicket({
          caller: patient, need: "Appointment cancelled by staff (simulated)",
          status: "Cancelled", slot: `Cancelled (was ${a.slotLabel})`,
          callback: "Staff cancellation (simulated) — slot freed for waitlist",
          outcome: "Cancelled by staff (simulated) — slot freed",
          kind: "reminder", appointmentLabel: a.slotLabel,
          lifecycleState: "Cancelled by staff (simulated) — slot freed",
          event: ev("reminder-cancelled", "Cancelled by staff (simulated)", a.slotLabel),
          pipText: `Staff cancelled ${patient}'s ${a.slotLabel} appointment in this simulated demo. The slot is open for the waitlist.`,
        });
        t.push(ticket);
        withdrawLateDecision(t, patient, a.slotLabel, "cancelled");
        const offer = maybeOffer(s, t, a.id);
        return `${a.slotLabel} freed (simulated).${offer ? ` Offered to ${offer.patient}.` : ""}`;
      }
      if (action === "no-show") {
        if (!a.patient || a.status === "no-show") return "That appointment is already in the no-show queue.";
        a.status = "no-show"; a.followUp = "Awaiting follow-up (simulated)"; a.note = "Slot time passed — no backfill";
        const ticket = newTicket({
          caller: a.patient, need: "No-show follow-up",
          status: "Open — no-show follow-up", slot: a.slotLabel,
          callback: "Simulated outreach pending — no real call or message sent",
          outcome: "Missed appointment — follow-up queued (simulated)",
          kind: "no-show", appointmentLabel: a.slotLabel,
          lifecycleState: "No-show — awaiting follow-up (simulated)",
          event: ev("no-show", "No-show recorded (simulated)", a.slotLabel),
          pipText: `${a.patient} did not arrive for ${a.slotLabel} in this simulated demo. Follow-up is queued; no real outreach was sent.`,
        });
        a.ticketId = ticket.id; t.push(ticket);
        withdrawLateDecision(t, a.patient, a.slotLabel, "marked no-show");
        return `${a.patient} added to the no-show follow-up queue (simulated).`;
      }
      /* late report from the board */
      const minutes = action === "late-8" ? 8 : 25;
      if (!a.patient) return "That slot has no patient to report late.";
      const within = minutes <= profile.lateGraceMinutes;
      a.note = within ? `Running ${minutes} min late — within grace (simulated)`
        : `Running ${minutes} min late — staff decision pending (simulated)`;
      /* D3: one late ticket per person+appointment while it is
         unresolved — a repeat report (within or beyond grace)
         updates that ticket in place instead of filing a second
         staff-decision ticket that would orphan in the queue. */
      const existing = t.find((x) => x.lifecycleKind === "late" &&
        x.caller === a.patient && x.appointmentLabel === a.slotLabel &&
        ((x.lifecycleState ?? "").startsWith("Staff decision pending") ||
         (x.lifecycleState ?? "").startsWith("Within grace")));
      if (existing) {
        patchTicket(t, existing.id, {
          status: within ? "Open — running late, within grace" : "Open — late arrival, staff decision",
          staffStatus: within ? undefined : "Open — late arrival, staff decision",
          needsHuman: !within, lateMinutes: minutes,
          ...(existing.assigneeSource === "manual" ? {} :
            { assignee: "Priya — Reception", routedTo: "Priya — Reception" }),
          lifecycleState: within ? "Within grace (simulated)" : "Staff decision pending (simulated)",
          callback: within ? "Within grace — check in on arrival (simulated)"
            : "Staff decision pending — front desk to confirm options (simulated)",
          outcome: within ? `Running ${minutes} minutes late — within the ${profile.lateGraceMinutes}-minute grace period`
            : `Running ${minutes} minutes late — past the ${profile.lateGraceMinutes}-minute grace period`,
        }, ev(within ? "late-within-grace" : "late-staff-decision",
          within ? "Running late — within grace (simulated)" : "Late arrival — staff decision (simulated)",
          `${minutes} minutes late for ${a.slotLabel}; grace ${profile.lateGraceMinutes} minutes`));
        return `${a.patient} was already reported late for ${a.slotLabel} — ticket ${existing.id} updated, no duplicate filed (simulated).`;
      }
      const ticket = newTicket({
        caller: a.patient, need: "Late arrival",
        status: within ? "Open — running late, within grace" : "Open — late arrival, staff decision",
        slot: a.slotLabel, preferred: a.slotLabel,
        callback: within ? "Within grace — check in on arrival (simulated)"
          : "Staff decision pending — front desk to confirm options (simulated)",
        outcome: within ? `Running ${minutes} minutes late — within the ${profile.lateGraceMinutes}-minute grace period`
          : `Running ${minutes} minutes late — past the ${profile.lateGraceMinutes}-minute grace period`,
        kind: "late", appointmentLabel: a.slotLabel,
        lifecycleState: within ? "Within grace (simulated)" : "Staff decision pending (simulated)",
        needsHuman: !within, lateMinutes: minutes,
        event: ev(within ? "late-within-grace" : "late-staff-decision",
          within ? "Running late — within grace (simulated)" : "Late arrival — staff decision (simulated)",
          `${minutes} minutes late for ${a.slotLabel}; grace ${profile.lateGraceMinutes} minutes`),
        pipText: within ? LATE_WITHIN_LINE : LATE_BEYOND_LINE,
      });
      t.push(ticket);
      return within ? `${a.patient} is within the grace period (simulated). Ticket ${ticket.id}.`
        : `${a.patient} is past the grace period — staff-decision ticket ${ticket.id} filed (simulated).`;
    });

  const offerRespond = (offerId: string, kind: "accept" | "decline" | "expire") =>
    commit((s, t) => {
      const o = s.offers.find((x) => x.id === offerId);
      if (!o || o.status !== "pending") return "That offer was already answered — no change made.";
      const a = s.appointments.find((x) => x.id === o.apptId);
      const w = s.waitlist.find((x) => x.id === o.waitId);
      if (kind === "accept") {
        if (!a || a.status !== "open") {
          o.status = "expired";
          patchTicket(t, o.ticketId, { status: "Resolved", lifecycleState: "Offer expired — slot no longer free (simulated)",
            outcome: "Backfill offer expired — slot was no longer free" },
            ev("backfill-expired", "Backfill offer expired (simulated)", `${o.slotLabel} was no longer free`));
          return "That slot is no longer free, so the offer has expired — no change to the schedule.";
        }
        /* D1: re-check at accept time — the entry must still be
           waiting and the person must not already be booked into
           another offered slot. A second accept (legacy double
           offer, two-tab race) is refused honestly, this offer
           expires, and the slot passes to the next eligible waiter. */
        const alreadyBookedOffer = s.offers.some((x) => x.id !== o.id &&
          x.status === "accepted" && x.patient.toLowerCase() === o.patient.toLowerCase() &&
          s.appointments.some((y) => y.id === x.apptId && y.patient === o.patient &&
            (y.status === "booked" || y.status === "confirmed")));
        if (!w || w.status !== "waiting" || alreadyBookedOffer) {
          o.status = "expired";
          if (a.note?.includes(o.patient)) a.note = undefined;
          patchTicket(t, o.ticketId, { status: "Resolved",
            lifecycleState: "Offer expired — already booked / no longer waiting (simulated)",
            outcome: `${o.patient} is no longer waiting or is already booked into another offered slot — second accept refused, no double-booking` },
            ev("backfill-expired", "Backfill accept refused (simulated)",
              `${o.patient} — ${o.slotLabel}: entry no longer waiting or already booked`));
          const next = maybeOffer(s, t, a.id);
          return `${o.patient} is no longer waiting or is already booked into another slot, so this offer has expired — no double-booking (simulated).${next ? ` ${o.slotLabel} is now offered to ${next.patient}.` : ""}`;
        }
        o.status = "accepted";
        a.patient = o.patient; a.status = "booked";
        a.source = "Waitlist backfill accepted (simulated)"; a.note = undefined;
        if (w) w.status = "accepted";
        patchTicket(t, o.ticketId, {
          status: "Scheduled", slot: o.slotLabel, needsHuman: false,
          lifecycleState: "Backfill accepted (simulated)",
          callback: "Backfill accepted (simulated) — no real message was sent",
          outcome: `Moved to ${o.slotLabel} from the waitlist (simulated)`,
        }, ev("backfill-accepted", "Backfill accepted (simulated)", `${o.patient} moved to ${o.slotLabel}`));
        /* Any other pending offer for this person (legacy double
           offer) expires now and its slot re-offers in fair order,
           so accepting can never leave a second live offer behind. */
        const otherSlots: string[] = [];
        for (const x of s.offers) {
          if (x.id !== o.id && x.status === "pending" &&
              (x.waitId === o.waitId || x.patient.toLowerCase() === o.patient.toLowerCase())) {
            x.status = "expired"; otherSlots.push(x.apptId);
            const xa = s.appointments.find((y) => y.id === x.apptId);
            if (xa?.note?.includes(x.patient)) xa.note = undefined;
            patchTicket(t, x.ticketId, { status: "Resolved",
              lifecycleState: "Offer expired — accepted another slot (simulated)",
              outcome: `${x.patient} accepted ${o.slotLabel} — this offer expired, no double-booking` },
              ev("backfill-expired", "Backfill offer expired (simulated)",
                `${x.patient} accepted ${o.slotLabel}; ${x.slotLabel} offer withdrawn`));
          }
        }
        let chain = "";
        if (w?.laterApptId) {
          const later = s.appointments.find((x) => x.id === w.laterApptId);
          if (later && later.patient === o.patient &&
              (later.status === "booked" || later.status === "confirmed")) {
            later.patient = null; later.status = "open";
            later.source = "Freed — waitlister accepted an earlier slot (simulated)"; later.note = undefined;
            const next = maybeOffer(s, t, later.id);
            chain = next ? ` Their later ${later.slotLabel} slot is now offered to ${next.patient}.`
              : ` Their later ${later.slotLabel} slot is now open.`;
          }
        }
        for (const slotId of otherSlots) {
          const reoffered = maybeOffer(s, t, slotId);
          if (reoffered) chain += ` ${reoffered.slotLabel} is now offered to ${reoffered.patient}.`;
        }
        return `${o.patient} accepted ${o.slotLabel} (simulated).${chain}`;
      }
      o.status = kind === "decline" ? "declined" : "expired";
      if (a && a.status === "open") a.note = undefined;
      patchTicket(t, o.ticketId, {
        status: "Resolved",
        lifecycleState: kind === "decline" ? "Offer declined (simulated)" : "Offer expired (simulated)",
        outcome: kind === "decline"
          ? `${o.patient} declined ${o.slotLabel} — keeps waitlist position`
          : `Offer of ${o.slotLabel} to ${o.patient} expired after ${OFFER_EXPIRY_LABEL}`,
      }, ev(kind === "decline" ? "backfill-declined" : "backfill-expired",
        kind === "decline" ? "Backfill declined (simulated)" : "Backfill offer expired (simulated)",
        `${o.patient} — ${o.slotLabel}`));
      const next = a ? maybeOffer(s, t, a.id) : null;
      return kind === "decline"
        ? `${o.patient} declined ${o.slotLabel} and keeps their waitlist position (simulated).${next ? ` Offered to ${next.patient} next.` : ""}`
        : `The offer to ${o.patient} expired after ${OFFER_EXPIRY_LABEL}.${next ? ` Offered to ${next.patient} next.` : ""}`;
    });

  const joinWaitlist = () => {
    const name = joinName.trim();
    if (!name) { setNotice("Please add a synthetic name to join the waitlist."); return; }
    commit((s, t) => {
      if (s.waitlist.some((w) => w.status === "waiting" && w.patient.toLowerCase() === name.toLowerCase()))
        return `${name} is already on the waitlist — no duplicate entry made.`;
      const entry: WaitEntry = {
        id: `wait-${++s.seq}`, patient: name, preference: joinPref,
        laterLabel: joinLater.trim() || null, laterApptId: null,
        seq: Math.max(0, ...s.waitlist.map((w) => w.seq)) + 1, status: "waiting",
      };
      const position = s.waitlist.filter((w) => w.status === "waiting").length + 1;
      const ticket = newTicket({
        caller: name, need: "Join waitlist",
        status: "Open — on waitlist", preferred: joinPref,
        callback: "Waitlist (simulated) — offered in fair order when a slot frees",
        outcome: `On the waitlist at position ${position} (simulated)`,
        kind: "waitlist", appointmentLabel: entry.laterLabel ?? "Waitlist",
        lifecycleState: `Waiting — position ${position} (simulated)`,
        event: ev("waitlist-joined", "Joined waitlist (simulated)",
          `Position ${position} · preference ${joinPref}${entry.laterLabel ? ` · later appointment ${entry.laterLabel} stays booked until an offer is accepted` : ""}`),
        pipText: `${name} joined the simulated waitlist at position ${position}. No real message was sent.`,
      });
      entry.ticketId = ticket.id; t.push(ticket); s.waitlist.push(entry);
      setJoinName(""); setJoinLater("");
      return `${name} joined the waitlist at position ${position} (simulated). Ticket ${ticket.id}.`;
    });
  };

  const leaveWaitlist = (waitId: string) =>
    commit((s, t) => {
      const w = s.waitlist.find((x) => x.id === waitId);
      if (!w || w.status !== "waiting") return "That waitlist entry already closed.";
      w.status = "left";
      patchTicket(t, w.ticketId, { status: "Resolved", lifecycleState: "Left waitlist (simulated)",
        outcome: "Left the waitlist (simulated)" },
        ev("waitlist-left", "Left waitlist (simulated)", w.patient));
      let passed = "";
      for (const o of s.offers) {
        if (o.status === "pending" && o.waitId === w.id) {
          o.status = "expired";
          const oa = s.appointments.find((x) => x.id === o.apptId);
          if (oa?.note?.includes(o.patient)) oa.note = undefined;
          patchTicket(t, o.ticketId, { status: "Resolved",
            lifecycleState: "Offer expired — left waitlist (simulated)",
            outcome: `${o.patient} left the waitlist — offer of ${o.slotLabel} withdrawn` },
            ev("backfill-expired", "Backfill offer expired (simulated)",
              `${o.patient} left the waitlist; ${o.slotLabel} offer withdrawn`));
          const next = maybeOffer(s, t, o.apptId);
          if (next) passed = ` ${o.slotLabel} is now offered to ${next.patient}.`;
        }
      }
      return `${w.patient} left the waitlist (simulated).${passed}`;
    });

  const lateDecision = (ticketId: string, kind: "override" | "rebook" | "waitlist") =>
    commit((s, t) => {
      const ticket = t.find((x) => x.id === ticketId);
      if (!ticket || !(ticket.lifecycleState ?? "").startsWith("Staff decision pending"))
        return "That late-arrival decision was already made.";
      const a = s.appointments.find(
        (x) => x.patient === ticket.caller && x.slotLabel === ticket.appointmentLabel,
      );
      if (kind === "override") {
        if (a) { a.status = "checked-in-late"; a.note = "Seen anyway — staff override (simulated)"; }
        patchTicket(t, ticketId, { status: "Resolved", staffStatus: undefined, needsHuman: false,
          lifecycleState: "Staff override — seen anyway (simulated)",
          outcome: "Staff override: patient seen despite late arrival (simulated)" },
          ev("late-decision", "Late decision — staff override (simulated)", ticket.caller));
        return `${ticket.caller} will be seen anyway — staff override recorded (simulated).`;
      }
      if (kind === "rebook") {
        const target = s.appointments.find(
          (x) => x.status === "open" && !s.offers.some((o) => o.apptId === x.id && o.status === "pending"),
        );
        if (!target) return "No open slot to rebook into right now — waitlist is the option.";
        target.patient = ticket.caller; target.status = "booked";
        target.source = "Rebooked after late arrival (simulated)"; target.note = undefined;
        if (a) { a.patient = null; a.status = "open"; a.source = "Freed — late arrival rebooked (simulated)"; a.note = undefined; maybeOffer(s, t, a.id); }
        patchTicket(t, ticketId, { status: "Scheduled", staffStatus: undefined, needsHuman: false,
          slot: target.slotLabel, appointmentLabel: target.slotLabel,
          lifecycleState: "Rebooked after late arrival (simulated)",
          outcome: `Rebooked to ${target.slotLabel} after late arrival (simulated)` },
          ev("late-decision", "Late decision — rebooked (simulated)", target.slotLabel));
        return `${ticket.caller} rebooked to ${target.slotLabel} (simulated).`;
      }
      /* D4: never duplicate an existing waiter. */
      const already = [...s.waitlist].filter((w) => w.status === "waiting")
        .sort((x, y) => x.seq - y.seq)
        .findIndex((w) => w.patient.toLowerCase() === ticket.caller.toLowerCase());
      if (already >= 0) {
        patchTicket(t, ticketId, { status: "Open — on waitlist", staffStatus: undefined, needsHuman: false,
          lifecycleKind: "waitlist",
          lifecycleState: `Already on waitlist at position ${already + 1} — no duplicate entry (simulated)`,
          outcome: `Already on the waitlist at position ${already + 1} — no duplicate entry made after late arrival (simulated)` },
          ev("late-decision", "Late decision — already on waitlist (simulated)",
            `${ticket.caller} already waiting at position ${already + 1}`));
        return `${ticket.caller} is already on the waitlist at position ${already + 1} — no duplicate entry made (simulated).`;
      }
      const entry: WaitEntry = {
        id: `wait-${++s.seq}`, patient: ticket.caller, preference: "earliest",
        laterLabel: ticket.appointmentLabel ?? null, laterApptId: a?.id ?? null,
        seq: Math.max(0, ...s.waitlist.map((w) => w.seq)) + 1, status: "waiting",
        ticketId,
      };
      s.waitlist.push(entry);
      patchTicket(t, ticketId, { status: "Open — on waitlist", staffStatus: undefined, needsHuman: false,
        lifecycleKind: "waitlist", lifecycleState: "Added to waitlist after late arrival (simulated)",
        outcome: "Added to the waitlist after late arrival (simulated)" },
        ev("late-decision", "Late decision — added to waitlist (simulated)", ticket.caller));
      return `${ticket.caller} added to the waitlist (simulated).`;
    });

  const noShowAction = (apptId: string, kind: string, newApptId?: string) =>
    commit((s, t) => {
      const a = s.appointments.find((x) => x.id === apptId);
      if (!a || a.status !== "no-show" || a.followUp === "Closed") return "That follow-up already closed.";
      const ensureTicket = (): string => {
        if (a.ticketId && t.some((x) => x.id === a.ticketId)) return a.ticketId;
        const ticket = newTicket({
          caller: a.patient ?? "Patient", need: "No-show follow-up",
          status: "Open — no-show follow-up", slot: a.slotLabel,
          callback: "Simulated outreach — no real call or message sent",
          outcome: "Missed appointment — follow-up in progress (simulated)",
          kind: "no-show", appointmentLabel: a.slotLabel,
          lifecycleState: "No-show — follow-up in progress (simulated)",
          event: ev("no-show", "No-show recorded (simulated)", a.slotLabel),
          pipText: `Simulated no-show follow-up for ${a.patient} (${a.slotLabel}). No real outreach was sent.`,
        });
        a.ticketId = ticket.id; t.push(ticket); return ticket.id;
      };
      if (BARRIERS.includes(kind)) {
        a.barrier = kind;
        const unwell = kind === "Feeling unwell";
        /* D5: barrier + fee-review combine in either order — capturing
           a barrier never clears a pending fee review (or its human
           flag), and both needs stay visible in state + outcome.
           D6: unwell routes Nurse Alex; otherwise Priya — Reception
           (including a pending fee review). */
        const ticketId = ensureTicket();
        const cur = t.find((x) => x.id === ticketId);
        const feePending = a.followUp === "Fee review requested (simulated)" ||
          /Fee review requested/.test(cur?.lifecycleState ?? "");
        const assignee = unwell ? "Nurse Alex" : "Priya — Reception";
        patchTicket(t, ticketId, {
          barrier: kind, needsHuman: unwell || feePending,
          assignee, routedTo: assignee,
          lifecycleState: feePending
            ? `Barrier captured: ${kind} · Fee review requested — staff decide (simulated)`
            : `Barrier captured: ${kind} (simulated)`,
          outcome: (unwell
            ? "Barrier: feeling unwell — staff will check in (simulated; no clinical advice given)"
            : `Barrier captured: ${kind} (simulated)`) +
            (feePending ? " · Fee review still pending — staff decide whether a fee applies; PIP doesn't decide or charge anything" : ""),
        }, ev("no-show-followup", "No-show barrier captured (simulated)", kind));
        return unwell
          ? `Barrier recorded for ${a.patient}. Staff will check in — PIP gives no clinical advice (simulated).${feePending ? " The fee review stays open for staff." : ""}`
          : `Barrier recorded for ${a.patient}: ${kind} (simulated).${feePending ? " The fee review stays open for staff." : ""}`;
      }
      if (kind === "rebook") {
        const target = s.appointments.find((x) => x.id === newApptId);
        if (!target || target.status !== "open" ||
            s.offers.some((o) => o.apptId === target.id && o.status === "pending"))
          return "That slot is no longer open.";
        target.patient = a.patient; target.status = "booked";
        target.source = "Rebooked after no-show (simulated)"; target.note = undefined;
        const ticketId = ensureTicket();
        const cur = t.find((x) => x.id === ticketId);
        const feePending = a.followUp === "Fee review requested (simulated)" ||
          /Fee review requested/.test(cur?.lifecycleState ?? "");
        a.followUp = "Closed";
        patchTicket(t, ticketId, { status: "Scheduled", slot: target.slotLabel,
          appointmentLabel: target.slotLabel,
          needsHuman: feePending || a.barrier === "Feeling unwell",
          lifecycleState: `Rebooked after no-show (simulated)${feePending ? " · Fee review requested — staff decide" : ""}`,
          outcome: `Rebooked to ${target.slotLabel} after no-show (simulated)${a.barrier ? ` · barrier: ${a.barrier}` : ""}${feePending ? " · fee review still pending for staff" : ""}` },
          ev("no-show-followup", "No-show follow-up — rebooked (simulated)", target.slotLabel));
        setRebookFor(null);
        return `${a.patient} rebooked to ${target.slotLabel} (simulated).`;
      }
      if (kind === "waitlist") {
        /* D4: never duplicate an existing waiter. A pending fee
           review / unwell check-in stays flagged for a human. */
        const ticketId = ensureTicket();
        const cur = t.find((x) => x.id === ticketId);
        const feePending = a.followUp === "Fee review requested (simulated)" ||
          /Fee review requested/.test(cur?.lifecycleState ?? "");
        const humanNeed = feePending || a.barrier === "Feeling unwell";
        const already = [...s.waitlist].filter((w) => w.status === "waiting")
          .sort((x, y) => x.seq - y.seq)
          .findIndex((w) => w.patient.toLowerCase() === (a.patient ?? "").toLowerCase());
        a.followUp = "Closed";
        if (already >= 0) {
          patchTicket(t, ticketId, { status: "Open — on waitlist", needsHuman: humanNeed,
            lifecycleKind: "waitlist",
            lifecycleState: `Already on waitlist at position ${already + 1} — no duplicate entry (simulated)${feePending ? " · Fee review requested — staff decide" : ""}`,
            outcome: `Already on the waitlist at position ${already + 1} — no duplicate entry made after no-show (simulated)${a.barrier ? ` · barrier: ${a.barrier}` : ""}` },
            ev("no-show-followup", "No-show follow-up — already on waitlist (simulated)",
              `${a.patient} already waiting at position ${already + 1}`));
          return `${a.patient} is already on the waitlist at position ${already + 1} — no duplicate entry made (simulated).`;
        }
        s.waitlist.push({
          id: `wait-${++s.seq}`, patient: a.patient ?? "Patient", preference: "earliest",
          laterLabel: null, laterApptId: null,
          seq: Math.max(0, ...s.waitlist.map((w) => w.seq)) + 1, status: "waiting",
          ticketId,
        });
        patchTicket(t, ticketId, { status: "Open — on waitlist", needsHuman: humanNeed,
          lifecycleKind: "waitlist",
          lifecycleState: `On waitlist after no-show (simulated)${feePending ? " · Fee review requested — staff decide" : ""}`,
          outcome: `Added to the waitlist after no-show (simulated)${a.barrier ? ` · barrier: ${a.barrier}` : ""}${feePending ? " · fee review still pending for staff" : ""}` },
          ev("no-show-followup", "No-show follow-up — waitlisted (simulated)", a.patient ?? ""));
        return `${a.patient} added to the waitlist (simulated).`;
      }
      if (kind === "fee-review") {
        /* D5+D6: fee review routes Priya — Reception (spec §6) and
           combines with any captured barrier instead of overwriting
           it; an unwell barrier's staff check-in stays in the words.
           Repeat taps are idempotent (timeline dedupes the event). */
        a.followUp = "Fee review requested (simulated)";
        patchTicket(t, ensureTicket(), { needsHuman: true,
          assignee: "Priya — Reception", routedTo: "Priya — Reception",
          lifecycleState: a.barrier
            ? `Barrier captured: ${a.barrier} · Fee review requested — staff decide (simulated)`
            : "Fee review requested — staff decide (simulated)",
          outcome: "Missed-appointment fee review requested — staff decide whether a fee applies; PIP doesn't decide or charge anything (simulated)" +
            (a.barrier === "Feeling unwell" ? " · Barrier: feeling unwell — staff will check in (no clinical advice given)" : a.barrier ? ` · Barrier: ${a.barrier}` : "") },
          ev("no-show-followup", "Fee review requested (simulated)", "Staff decide — PIP does not decide or charge"));
        return `Fee review ticketed for ${a.patient} — staff decide; PIP doesn't decide or charge anything (simulated).`;
      }
      /* decline follow-up */
      a.followUp = "Closed";
      patchTicket(t, ensureTicket(), { status: "Resolved", needsHuman: false,
        lifecycleState: "Follow-up declined — no repeat contact (simulated)",
        outcome: "Declined follow-up — no repeat contact (simulated)" },
        ev("no-show-followup", "No-show follow-up declined (simulated)", "No repeat contact"));
      return `Follow-up closed for ${a.patient} — no repeat contact (simulated).`;
    });

  const resetBoard = () => {
    /* D7 reset semantics (docs/PHASE10.md §3): the sample day is
       restored, every pending backfill offer is withdrawn (its
       ticket resolved with a timeline note — never left "Offer
       pending" with no offer behind it), and tickets that existed
       at reset stay in the inbox unchanged but stop driving the
       board, so the next ticket change cannot re-free a slot or
       file a duplicate offer. New activity re-syncs normally. */
    const t = loadTickets();
    let withdrawn = 0;
    for (const ticket of t) {
      if (ticket.lifecycleKind === "backfill" &&
          (ticket.lifecycleState ?? "").startsWith("Offer pending")) {
        withdrawn += 1;
        patchTicket(t, ticket.id, { status: "Resolved",
          lifecycleState: "Offer withdrawn — simulated schedule reset",
          outcome: "Backfill offer withdrawn when the simulated schedule was reset — no offer is pending" },
          ev("backfill-expired", "Backfill offer withdrawn — schedule reset (simulated)",
            `${ticket.caller} — ${ticket.appointmentLabel ?? "offered slot"}`));
      }
    }
    const s = seedLifecycle();
    s.resetIgnoredTicketIds = t.map((x) => x.id);
    saveLifecycle(s); setStore(s);
    setTickets(mergeWriteTickets(t));
    setNotice(`Simulated schedule reset to the sample day.${withdrawn ? ` ${withdrawn} pending backfill offer${withdrawn === 1 ? "" : "s"} withdrawn.` : ""} Existing tickets stay in the inbox but no longer drive the board; new activity re-syncs.`);
  };

  return (
    <section className="tickets lifecycle" id="lifecycle"
      aria-label="Appointment lifecycle — simulated schedule board, reminders, waitlist, late arrivals and no-show follow-up">
      <div className="tickets-head">
        <div>
          <p className="eyebrow">Appointment lifecycle · Simulated</p>
          <h3>Confirm, remind, backfill — the whole appointment loop.</h3>
          <p className="tickets-sub">
            Shared schedule board for {profile.name} (sample business,
            synthetic people). Reminders and offers are simulated
            in-app messages — <b>no real SMS, email or calls are sent</b>.
            Late-arrival grace: up to {profile.lateGraceMinutes} minutes,
            come in and check in; later than that, the front desk decides.
          </p>
        </div>
        <button type="button" className="ctl" onClick={resetBoard}>
          Reset simulated schedule
        </button>
      </div>
      <p className="tickets-sub" role="status">
        {summary.booked} booked · {summary.open} open · {summary.waitlist} waiting ·{" "}
        {summary.offers} offer{summary.offers === 1 ? "" : "s"} pending ·{" "}
        {summary.reminders} reminder{summary.reminders === 1 ? "" : "s"} pending ·{" "}
        {summary.noShows} no-show{summary.noShows === 1 ? "" : "s"} to follow up ·{" "}
        {summary.lateDecisions} late decision{summary.lateDecisions === 1 ? "" : "s"} pending
      </p>
      {notice ? <p className="ticket-hint" role="status">{notice}</p> : null}

      <div className="lifecycle-grid">
        <div className="cc-panel" aria-label="Schedule board (simulated)">
          <h4>Schedule board (simulated)</h4>
          <p className="cc-sub">One shared schedule across scenarios — bookings, cancels and backfills all land here.</p>
          <ul className="live-conv-list">
            {store.appointments.map((a) => (
              <li key={a.id} className="lifecycle-row">
                <span className="live-conv-main">
                  <b>{a.slotLabel}</b>
                  <small>
                    {a.patient ?? "Open slot"} · {a.provider} · Status: {STATUS_LABEL[a.status]}
                    {a.note ? ` · ${a.note}` : ""}
                    {a.ticketRefs ? ` · also referenced by ${a.ticketRefs} demo ticket${a.ticketRefs === 1 ? "" : "s"} — staff review` : ""}
                    {" "}· {a.source}
                  </small>
                </span>
                <span className="lifecycle-actions">
                  {(a.status === "booked" || a.status === "confirmed") && (
                    <>
                      <button type="button" className="ctl" aria-label={`Queue simulated reminder for ${a.patient} ${a.slotLabel}`}
                        onClick={() => boardAction(a.id, "remind")}>Queue reminder</button>
                      <button type="button" className="ctl" aria-label={`Report ${a.patient} running 8 minutes late`}
                        onClick={() => boardAction(a.id, "late-8")}>8 min late</button>
                      <button type="button" className="ctl" aria-label={`Report ${a.patient} running 25 minutes late`}
                        onClick={() => boardAction(a.id, "late-25")}>25 min late</button>
                      <button type="button" className="ctl" aria-label={`Mark ${a.patient} ${a.slotLabel} cancelled simulated`}
                        onClick={() => boardAction(a.id, "cancel")}>Mark cancelled</button>
                      <button type="button" className="ctl" aria-label={`Mark ${a.patient} ${a.slotLabel} no-show simulated`}
                        onClick={() => boardAction(a.id, "no-show")}>Mark no-show</button>
                    </>
                  )}
                  {a.status === "open" && waiting.length > 0 && (
                    <button type="button" className="ctl" aria-label={`Offer ${a.slotLabel} to waitlist`}
                      onClick={() => boardAction(a.id, "offer-again")}>Offer to waitlist</button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="cc-panel" aria-label="Simulated reminders inbox">
          <h4>Reminders inbox (simulated)</h4>
          <p className="cc-sub">Simulated reminder — no real SMS or email was sent. Respond as the patient would.</p>
          {store.reminders.length === 0 ? (
            <p className="cc-empty">No simulated reminders yet — queue one from the schedule board.</p>
          ) : (
            <ul className="live-conv-list">
              {store.reminders.map((r) => {
                const a = store.appointments.find((x) => x.id === r.apptId);
                const stale = r.status === "pending" &&
                  (!a || a.patient !== r.patient || a.status === "cancelled" || a.status === "no-show");
                return (
                  <li key={r.id} className="lifecycle-row">
                    <span className="live-conv-main">
                      <b>{r.patient} — {r.slotLabel}</b>
                      <small>
                        “Reminder: your appointment is {r.slotLabel}. Reply to confirm,
                        reschedule or cancel.” Simulated reminder — no real SMS or email
                        was sent. Status: {stale ? "appointment already changed — no action needed" : r.status}
                        {r.ticketId ? ` · Ticket ${r.ticketId}` : ""}
                      </small>
                    </span>
                    {r.status === "pending" && !stale && (
                      <span className="lifecycle-actions">
                        <button type="button" className="chip" aria-label={`Confirm reminder for ${r.patient}`}
                          onClick={() => reminderRespond(r.id, "confirm")}>Confirm</button>
                        <button type="button" className="chip" aria-label={`Reschedule reminder for ${r.patient}`}
                          onClick={() => setRescheduleFor(rescheduleFor === r.id ? null : r.id)}>Reschedule</button>
                        <button type="button" className="chip" aria-label={`Cancel appointment from reminder for ${r.patient}`}
                          onClick={() => reminderRespond(r.id, "cancel")}>Cancel appointment</button>
                      </span>
                    )}
                    {rescheduleFor === r.id && r.status === "pending" && !stale && (
                      <span className="lifecycle-actions" role="group" aria-label={`Pick a new slot for ${r.patient}`}>
                        {openSlots.length === 0
                          ? <small>No open slots right now — keep the appointment or join the waitlist.</small>
                          : openSlots.map((s) => (
                            <button key={s.id} type="button" className="chip"
                              aria-label={`Move ${r.patient} to ${s.slotLabel}`}
                              onClick={() => reminderRespond(r.id, "reschedule", s.id)}>
                              {s.slotLabel}
                            </button>
                          ))}
                        <button type="button" className="ctl" onClick={() => setRescheduleFor(null)}>
                          Keep my appointment
                        </button>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="cc-panel" aria-label="Waitlist and backfill offers (simulated)">
          <h4>Waitlist &amp; backfill (simulated)</h4>
          <p className="cc-sub">
            Fair order — first waiting is offered first. Offers expire after{" "}
            {OFFER_EXPIRY_LABEL}; a later appointment stays booked until an
            offer is accepted. No real message is sent.
          </p>
          {waiting.length === 0 ? (
            <p className="cc-empty">Nobody is waiting right now.</p>
          ) : (
            <ul className="live-conv-list">
              {waiting.map((w, i) => (
                <li key={w.id} className="lifecycle-row">
                  <span className="live-conv-main">
                    <b>#{i + 1} {w.patient}</b>
                    <small>
                      Prefers: {w.preference}
                      {w.laterLabel ? ` · later appointment ${w.laterLabel} stays booked until they accept an offer` : ""}
                      {w.ticketId ? ` · Ticket ${w.ticketId}` : ""}
                    </small>
                  </span>
                  <span className="lifecycle-actions">
                    <button type="button" className="ctl" aria-label={`Remove ${w.patient} from waitlist`}
                      onClick={() => leaveWaitlist(w.id)}>Leave waitlist</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {store.offers.filter((o) => o.status === "pending").map((o) => {
            const w = store.waitlist.find((x) => x.id === o.waitId);
            return (
              <div key={o.id} className="safety-panel" aria-label={`Backfill offer for ${o.patient}`}>
                <p>
                  <b>Offer pending (simulated):</b> {o.slotLabel} offered to{" "}
                  {o.patient} — expires after {OFFER_EXPIRY_LABEL}.
                  {w?.laterLabel ? ` ${o.patient}'s later appointment (${w.laterLabel}) stays booked until they accept.` : ""}
                  {o.ticketId ? ` Ticket ${o.ticketId}.` : ""}
                </p>
                <div className="lifecycle-actions">
                  <button type="button" className="chip" aria-label={`Accept backfill offer for ${o.patient}`}
                    onClick={() => offerRespond(o.id, "accept")}>Accept {o.slotLabel}</button>
                  <button type="button" className="chip" aria-label={`Decline backfill offer for ${o.patient}`}
                    onClick={() => offerRespond(o.id, "decline")}>Decline — keep my place</button>
                  <button type="button" className="ctl" aria-label={`Simulate offer expiry for ${o.patient}`}
                    onClick={() => offerRespond(o.id, "expire")}>Simulate {OFFER_EXPIRY_LABEL} passing</button>
                </div>
              </div>
            );
          })}
          <div className="identity-form" aria-label="Join the waitlist (simulated)">
            <label className="field">
              <span>Name (synthetic)</span>
              <input value={joinName} onChange={(e) => setJoinName(e.target.value)}
                placeholder="e.g. Alex Morgan (sample)" aria-label="Waitlist name, synthetic" autoComplete="off" maxLength={120} />
            </label>
            <label className="field">
              <span>Preference</span>
              <select value={joinPref} onChange={(e) => setJoinPref(e.target.value)} aria-label="Waitlist preference">
                <option value="earliest">Earliest available</option>
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
              </select>
            </label>
            <label className="field">
              <span>Later appointment (optional)</span>
              <input value={joinLater} onChange={(e) => setJoinLater(e.target.value)}
                placeholder="e.g. Monday at 11:00 a.m." aria-label="Later appointment, optional" autoComplete="off" maxLength={120} />
            </label>
            <button type="button" className="btn btn-primary btn-sm" onClick={joinWaitlist}>
              Join waitlist (simulated)
            </button>
          </div>
        </div>

        <div className="cc-panel" aria-label="Late arrivals and no-show follow-up (simulated)">
          <h4>Late arrivals &amp; no-show follow-up (simulated)</h4>
          <p className="cc-sub">
            Grace rule: up to {profile.lateGraceMinutes} minutes late, check in
            on arrival. Later than that, staff decide — PIP tickets it and
            never decides beyond-grace itself.
          </p>
          {lateQueue.length === 0 ? (
            <p className="cc-empty">No late-arrival decisions pending. Report a patient 25 minutes late on the board to see one.</p>
          ) : (
            <ul className="live-conv-list">
              {lateQueue.map((t) => (
                <li key={t.id} className="lifecycle-row">
                  <span className="live-conv-main">
                    <b>{t.caller} — {t.lateMinutes} minutes late</b>
                    <small>{t.appointmentLabel} · Ticket {t.id} · staff decision pending (simulated)</small>
                  </span>
                  <span className="lifecycle-actions">
                    <button type="button" className="chip" aria-label={`See ${t.caller} anyway staff override`}
                      onClick={() => lateDecision(t.id, "override")}>See anyway (override)</button>
                    <button type="button" className="chip" aria-label={`Rebook ${t.caller} after late arrival`}
                      onClick={() => lateDecision(t.id, "rebook")}>Rebook to next open slot</button>
                    <button type="button" className="chip" aria-label={`Add ${t.caller} to waitlist after late arrival`}
                      onClick={() => lateDecision(t.id, "waitlist")}>Add to waitlist</button>
                    <button type="button" className="ctl" onClick={() => onSelectTicket(t.id)}>Open ticket</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {noShows.length === 0 ? (
            <p className="cc-empty">No no-shows awaiting follow-up.</p>
          ) : (
            <ul className="live-conv-list">
              {noShows.map((a) => (
                <li key={a.id} className="lifecycle-row">
                  <span className="live-conv-main">
                    <b>{a.patient} — missed {a.slotLabel}</b>
                    <small>
                      {a.followUp ?? "Awaiting follow-up (simulated)"}
                      {a.barrier ? ` · Barrier: ${a.barrier}` : " · Barrier not captured yet"}
                      {a.ticketId ? ` · Ticket ${a.ticketId}` : ""}
                      {" "}· Simulated outreach — no real call or message was sent.
                    </small>
                  </span>
                  <span className="lifecycle-actions" role="group" aria-label={`No-show follow-up for ${a.patient}`}>
                    {BARRIERS.map((b) => (
                      <button key={b} type="button" className="chip" aria-pressed={a.barrier === b}
                        aria-label={`Barrier ${b} for ${a.patient}`}
                        onClick={() => noShowAction(a.id, b)}>{b}</button>
                    ))}
                  </span>
                  <span className="lifecycle-actions">
                    <button type="button" className="chip" aria-label={`Rebook ${a.patient} after no-show`}
                      onClick={() => setRebookFor(rebookFor === a.id ? null : a.id)}>Rebook</button>
                    <button type="button" className="chip" aria-label={`Add ${a.patient} to waitlist after no-show`}
                      onClick={() => noShowAction(a.id, "waitlist")}>Join waitlist</button>
                    <button type="button" className="chip" aria-label={`Request fee review for ${a.patient}`}
                      onClick={() => noShowAction(a.id, "fee-review")}>Ask staff to review the fee</button>
                    <button type="button" className="ctl" aria-label={`Decline follow-up for ${a.patient}`}
                      onClick={() => noShowAction(a.id, "decline")}>Decline follow-up</button>
                  </span>
                  {rebookFor === a.id && (
                    <span className="lifecycle-actions" role="group" aria-label={`Pick a rebook slot for ${a.patient}`}>
                      {openSlots.length === 0
                        ? <small>No open slots right now — join the waitlist instead.</small>
                        : openSlots.map((s) => (
                          <button key={s.id} type="button" className="chip"
                            aria-label={`Rebook ${a.patient} to ${s.slotLabel}`}
                            onClick={() => noShowAction(a.id, "rebook", s.id)}>{s.slotLabel}</button>
                        ))}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- overlay hook (confirm / late in-call scenes) -------- */

type OverlayDeps = {
  scenario: Scenario; beat: number; slot: Slot; action: Action;
  preferred: string | null; profile: BusinessProfile;
  filedTicketId: () => string | null;
  transcript: { who: string; text: string; heard?: string; talkSecs?: number; matched?: boolean; matchedLabel?: string }[];
  setTranscript: (t: OverlayDeps["transcript"]) => void;
  voiceOn: boolean; paused: boolean;
  speakLine: (text: string, lineId: string) => void;
  stopListening: (why: string) => void;
  clearHeard: () => void;
  setVoiceError: (e: string) => void;
  appendUtterance: (text: string, secs: number) => void;
  isIOS: () => boolean;
  persist: (rows: ReturnType<typeof ticketRowsFor> | undefined, turns: OverlayDeps["transcript"], extra: Record<string, unknown>) => void;
  requestHandoff: () => void;
  onUrgent: (branch: string | null, turns: OverlayDeps["transcript"]) => void;
  bumpTick: () => void;
};

export function useLifecycleOverlay() {
  const [overlay, setOverlay] = useState<LifecycleOverlay | null>(null);
  const depsRef = useRef<OverlayDeps | null>(null);
  const getDeps = (): OverlayDeps => depsRef.current as OverlayDeps;
  const bind = (d: OverlayDeps) => { depsRef.current = d; };
  const slotLabelFor = (d: OverlayDeps): string | null =>
    d.scenario.id === "reschedule"
      ? d.action === "cancel" ? null : d.preferred ? d.slot.label : EXISTING_APPT
      : d.preferred ? d.slot.label : null;
  const open = (view: "confirm" | "late") => {
    const d = getDeps();
    d.stopListening("lifecycle-opened");
    const slotLabel = slotLabelFor(d);
    const o: LifecycleOverlay = {
      view, slotLabel,
      stage: view === "confirm" && !slotLabel ? "none" : "ask",
    };
    const line = overlayLine(o, d.profile);
    d.setTranscript([...d.transcript, { who: "PIP", text: line.text }]);
    setOverlay(o);
    if (d.voiceOn && !d.paused) d.speakLine(line.text, line.lineId);
  };
  const choose = (c: Choice, v?: { heard: string; talkSecs: number }) => {
    const d = getDeps();
    if (!overlay) return;
    d.stopListening("lifecycle-choice");
    const caller = {
      who: d.scenario.caller, text: c.reply,
      ...(v ? { heard: v.heard, talkSecs: v.talkSecs, matched: true, matchedLabel: c.label } : {}),
    };
    const withCaller = [...d.transcript, caller];
    const tag = c.tag ?? "";
    const finish = (stage: LifecycleOverlay["stage"], extra?: Record<string, unknown>,
      rows?: ReturnType<typeof ticketRowsFor>) => {
      const o = { ...overlay, stage };
      const line = overlayLine(o, d.profile);
      const turns = [...withCaller, { who: "PIP", text: line.text }];
      d.setTranscript(turns);
      setOverlay(o);
      if (extra) d.persist(rows, turns, extra);
      d.bumpTick();
      if (d.voiceOn && !d.paused) d.speakLine(line.text, line.lineId);
    };
    const base = ticketRowsFor(d.scenario, d.beat, d.slot, d.action, d.preferred);
    if (tag === "lc-back") { d.setTranscript(withCaller); setOverlay(null); return; }
    if (tag === "lc-person") { d.setTranscript(withCaller); setOverlay(null); d.requestHandoff(); return; }
    if (tag === "lc-bring") { finish("bring"); return; }
    /* F1: a second overlay action in one call must not overwrite
       the first. Overlay filings carry the caller's identity (the
       beyond-grace late path always did); a late re-report updates
       the existing unresolved late ticket wherever it was filed
       (board or in-call — D3 extended); a different action landing
       while the call ticket carries an unresolved lifecycle state
       files its own ticket and re-files the call ticket with its
       identity rows untouched, so caller, kind/state, needs-human
       and the staff queue survive every ordering. An exact repeat
       (confirm→confirm, change→change) updates/dedupes instead of
       filing a duplicate. */
    const ticketsNow = loadTickets();
    const callId = d.filedTicketId();
    const callTicket = callId ? ticketsNow.find((x) => x.id === callId) : undefined;
    const label = overlay.slotLabel ?? "";
    const stateOf = (x?: SavedTicket) => x?.lifecycleState ?? "";
    const unresolvedOnCall =
      (callTicket?.lifecycleKind === "late" &&
        /^(Staff decision pending|Within grace)/.test(stateOf(callTicket))) ||
      (callTicket?.lifecycleKind === "confirm" &&
        /^(Change requested|Confirmed on the call)/.test(stateOf(callTicket)));
    const identityRows = callTicket ? {
      caller: callTicket.caller, need: callTicket.need, status: callTicket.status,
      slot: callTicket.slot, preferred: callTicket.preferred,
      callback: callTicket.callback, outcome: callTicket.outcome,
    } : base;
    const fileSeparate = (input: Parameters<typeof newTicket>[0]) =>
      mergeWriteTickets([...loadTickets(), newTicket(input)]);
    const repeatOf = (statePrefix: string) => ticketsNow.find((x) =>
      x.lifecycleKind === "confirm" && x.caller === d.scenario.caller &&
      (x.appointmentLabel ?? "") === label && stateOf(x).startsWith(statePrefix));
    if (tag === "lc-confirm-yes") {
      boardConfirm(d.scenario.caller, overlay.slotLabel);
      const event = ev("appointment-confirmed", "Appointment confirmed (simulated)", label);
      const repeat = repeatOf("Confirmed on the call");
      if (repeat && repeat.id !== callId) { finish("done", { events: [event] }, identityRows); return; }
      if (unresolvedOnCall && !repeat) {
        fileSeparate({
          caller: d.scenario.caller, need: "Confirm appointment", status: "Resolved",
          slot: label || "—", preferred: label || "—",
          callback: "Confirmed on the call (simulated) — no real message sent",
          outcome: `Confirmed ${label} on the call (simulated)`,
          kind: "confirm", appointmentLabel: label,
          lifecycleState: "Confirmed on the call (simulated)",
          event, pipText: CONFIRM_DONE_LINE,
        });
        finish("done", { events: [event] }, identityRows);
        return;
      }
      finish("done", {
        lifecycleKind: "confirm", appointmentLabel: overlay.slotLabel ?? undefined,
        lifecycleState: "Confirmed on the call (simulated)",
        events: [event],
      }, { ...base, caller: d.scenario.caller });
      return;
    }
    if (tag === "lc-change") {
      boardNote(d.scenario.caller, overlay.slotLabel, "Change requested — staff to confirm (simulated)");
      const event = ev("change-requested", "Change requested (simulated)",
        `${label} stays booked until staff confirm`);
      const repeat = repeatOf("Change requested");
      if (repeat && repeat.id !== callId) { finish("change", { events: [event] }, identityRows); return; }
      if (unresolvedOnCall && !repeat) {
        fileSeparate({
          caller: d.scenario.caller, need: "Change appointment",
          status: "Open — change requested", slot: label || "—", preferred: label || "—",
          callback: "Change requested — staff to confirm (simulated)",
          outcome: `${label} stays booked until staff confirm`,
          kind: "confirm", appointmentLabel: label, needsHuman: true,
          lifecycleState: "Change requested — stays booked until staff confirm (simulated)",
          event, pipText: CONFIRM_CHANGE_LINE,
        });
        finish("change", { events: [event] }, identityRows);
        return;
      }
      finish("change", {
        /* D6: change requests route Priya — Reception (spec §1),
           not the generic needs-human Nurse Alex route. */
        needsHuman: true, lifecycleKind: "confirm",
        routeTo: { routedTo: "Priya — Reception",
          reason: "Change request — front desk (simulated)", rule: "R4" },
        appointmentLabel: overlay.slotLabel ?? undefined,
        lifecycleState: "Change requested — stays booked until staff confirm (simulated)",
        events: [event],
      }, { ...base, caller: d.scenario.caller });
      return;
    }
    if (tag.startsWith("lc-late-")) {
      const minutes = parseInt(tag.slice(8), 10);
      const within = minutes <= d.profile.lateGraceMinutes;
      boardNote(d.scenario.caller, overlay.slotLabel,
        within ? `Running ${minutes} min late — within grace (simulated)`
          : `Running ${minutes} min late — staff decision pending (simulated)`);
      /* D3 + F1: if an unresolved late ticket already exists for
         this person+appointment — filed from the board OR earlier
         in this call — update that one ticket in place instead of
         overwriting the call ticket or filing a second
         staff-decision ticket. D6: beyond-grace routes Priya. */
      const event = ev(within ? "late-within-grace" : "late-staff-decision",
        within ? "Running late — within grace (simulated)" : "Late arrival — staff decision (simulated)",
        `${minutes} minutes late for ${label}; grace ${d.profile.lateGraceMinutes} minutes`);
      const status = within ? "Open — running late, within grace" : "Open — late arrival, staff decision";
      const callback = within ? "Within grace — check in on arrival (simulated)"
        : "Staff decision pending — front desk to confirm options (simulated)";
      const outcome = within
        ? `Running ${minutes} minutes late — within the ${d.profile.lateGraceMinutes}-minute grace period`
        : `Running ${minutes} minutes late — past the ${d.profile.lateGraceMinutes}-minute grace period`;
      const lateUnresolved = (x?: SavedTicket): x is SavedTicket => !!x &&
        x.lifecycleKind === "late" && x.caller === d.scenario.caller &&
        /^(Staff decision pending|Within grace)/.test(stateOf(x));
      /* Label match first; empty-label fallback covers a late report
         filed before booking (no label yet) re-reported after. */
      const existing = [callTicket, ...ticketsNow].find((x) =>
        lateUnresolved(x) && (x.appointmentLabel ?? "") === label) ??
        [callTicket, ...ticketsNow].find((x) =>
          lateUnresolved(x) && ((x.appointmentLabel ?? "") === "" || label === ""));
      if (existing) {
        patchTicket(ticketsNow, existing.id, {
          status, callback, outcome,
          staffStatus: within ? undefined : "Open — late arrival, staff decision",
          needsHuman: !within, lateMinutes: minutes,
          ...(existing.assigneeSource === "manual" ? {} :
            { assignee: "Priya — Reception", routedTo: "Priya — Reception" }),
          lifecycleState: within ? "Within grace (simulated)" : "Staff decision pending (simulated)",
        }, event);
        mergeWriteTickets(ticketsNow);
        if (existing.id === callId) {
          /* The late ticket IS the call ticket: mirror the patch
             through persist so its re-file cannot resurrect the
             early-beat caller "—" or the staff-decision status. */
          finish(within ? "within" : "beyond", {
            lifecycleKind: "late", appointmentLabel: overlay.slotLabel ?? undefined,
            lifecycleState: within ? "Within grace (simulated)" : "Staff decision pending (simulated)",
            lateMinutes: minutes, needsHuman: !within,
            ...(within ? { clearStaffStatus: true }
              : { staffStatus: "Open — late arrival, staff decision",
                  routeTo: { routedTo: "Priya — Reception",
                    reason: "Late arrival — front desk decides (simulated)", rule: "R4" } }),
            events: [event],
          }, { ...identityRows, caller: d.scenario.caller, status, callback, outcome });
        } else {
          finish(within ? "within" : "beyond", { events: [event] }, identityRows);
        }
        return;
      }
      if (unresolvedOnCall) {
        /* Confirm/change already on the call ticket: the late
           report gets its own ticket; neither overwrites the other. */
        fileSeparate({
          caller: d.scenario.caller, need: "Late arrival", status,
          slot: label || "—", preferred: label || "—", callback, outcome,
          kind: "late", appointmentLabel: label,
          lifecycleState: within ? "Within grace (simulated)" : "Staff decision pending (simulated)",
          needsHuman: !within, lateMinutes: minutes, event,
          pipText: within ? LATE_WITHIN_LINE : LATE_BEYOND_LINE,
        });
        finish(within ? "within" : "beyond", { events: [event] }, identityRows);
        return;
      }
      finish(within ? "within" : "beyond", {
        lifecycleKind: "late", appointmentLabel: overlay.slotLabel ?? undefined,
        lifecycleState: within ? "Within grace (simulated)" : "Staff decision pending (simulated)",
        lateMinutes: minutes, needsHuman: !within,
        ...(within ? {} : { staffStatus: "Open — late arrival, staff decision",
          routeTo: { routedTo: "Priya — Reception",
            reason: "Late arrival — front desk decides (simulated)", rule: "R4" } }),
        events: [event],
      }, within ? { ...base, caller: d.scenario.caller }
        : { ...base, status, caller: d.scenario.caller, callback });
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
      d.onUrgent(intent.branch ?? null, [...d.transcript, {
        who: d.scenario.caller, text: f.text, heard: f.text,
        talkSecs: f.talkSecs, matched: true, matchedLabel: "This is urgent",
      }]);
      return true;
    }
    const m = matchSpeechToChoice(f.text, overlayChoices(overlay));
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
  return { overlay, setOverlay, open, choose, handleVoice, bind, reset: () => setOverlay(null) };
}
