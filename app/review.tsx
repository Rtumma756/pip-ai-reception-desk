"use client";

/* ---------- Phase 8: staff review queue + intake routing ----------
   The depicted staff step ("Staff review the notes and schedule a
   callback" / "confirm the approved slot") and intake routing to the
   right team, made real at demo scale. Simulated, localStorage, free,
   honestly labelled. See docs/PHASE8.md §§1,3.

   Layout: P4 filter chips over a P5 list for the queue (count line,
   compact rows carrying the data needed to compare, review state as
   labelled text, never colour alone); P6 detail for the review panel
   (labelled intake rows, then the actions). */

import { useState } from "react";

import {
  fmtTicketTime,
  ticketBucket,
  torontoTime,
  type SavedTicket,
} from "./business";
import { callbackSlots, type CallbackSlot } from "./callback";

export type ReviewState = "New" | "Reviewed" | "Approved";

/* Pre-Phase-8 tickets have no reviewState: a non-cancelled one has
   simply never been reviewed, so it derives "New" and enters the
   queue — no approval or timestamp is fabricated. Cancelled is
   terminal and never queued (null). */
export function reviewStateFor(t: SavedTicket): ReviewState | null {
  if (ticketBucket(t.status) === "Cancelled") return null;
  return t.reviewState ?? "New";
}

export type Routing = { routedTo: string; reason: string; rule: string };

/* The routing rules, visible in the UI — no black box. Evaluated in
   order at first filing (and on handoff, R1). */
export const ROUTING_RULES: { rule: string; when: string; to: string; reason: string }[] = [
  {
    rule: "R1",
    when: "Caller asked for a person (human handoff)",
    to: "Nurse Alex",
    reason: "Needs a person — clinical team member picks it up",
  },
  {
    rule: "R2",
    when: "Need or caller words mention prescription, medication, results, pain, or symptoms",
    to: "Nurse Alex",
    reason: "Clinical question — nurse follow-up",
  },
  {
    rule: "R3",
    when: "New-patient booking",
    to: "Dr. Lee",
    reason: "First visit — doctor's list",
  },
  {
    rule: "R4",
    when: "Missed-appointment rebook, reschedule / cancel, or message taken",
    to: "Priya — Reception",
    reason: "Scheduling — reception desk",
  },
];

const CLINICAL = /\b(prescription|medication|medicine|results?|pain|symptoms?|fever|refill)\b/i;

export function routeFor(input: {
  scenario: string;
  need: string;
  callerWords?: string;
  needsHuman?: boolean;
}): Routing {
  const pick = (i: number): Routing => ({
    routedTo: ROUTING_RULES[i].to,
    reason: ROUTING_RULES[i].reason,
    rule: ROUTING_RULES[i].rule,
  });
  if (input.needsHuman) return pick(0);
  if (CLINICAL.test(`${input.need} ${input.callerWords ?? ""}`)) return pick(1);
  if (input.scenario === "New-patient booking") return pick(2);
  return pick(3);
}

/* The three demo appointment slots staff can adjust a booking to. */
export const ADJUST_SLOTS = [
  "Thursday at 10:30 a.m.",
  "Thursday at 2:00 p.m.",
  "Wednesday at 9:15 a.m.",
] as const;

/* ---------- staff review queue (P4 filters + P5 list) ---------- */
export function ReviewQueue({
  tickets,
  onSelectTicket,
}: {
  tickets: SavedTicket[];
  onSelectTicket: (id: string) => void;
}) {
  const [filter, setFilter] = useState<"All" | ReviewState>("All");
  const queued = tickets.filter((t) => reviewStateFor(t) !== null);
  const countFor = (f: "All" | ReviewState) =>
    f === "All"
      ? queued.length
      : queued.filter((t) => reviewStateFor(t) === f).length;
  const shown = queued.filter(
    (t) => filter === "All" || reviewStateFor(t) === filter,
  );
  return (
    <section
      className="tickets review-queue"
      id="review-queue"
      aria-label="Staff review queue — simulated"
    >
      <div className="tickets-head">
        <div>
          <p className="eyebrow">Staff review queue</p>
          <h3>Review the notes. Approve the slot.</h3>
          <p className="tickets-sub">
            Simulated staff workflow — every non-cancelled ticket waits here
            as New, is Reviewed against its intake notes and transcript,
            then Approved before the callback. Saved in this browser only;
            simulated demo data, no real calls.
          </p>
        </div>
      </div>
      <details className="routing-rules">
        <summary>How routing works — intake auto-assign rules</summary>
        <ul>
          {ROUTING_RULES.map((r) => (
            <li key={r.rule}>
              <b>{r.rule}:</b> {r.when} → <b>{r.to}</b> ({r.reason}).
            </li>
          ))}
        </ul>
        <p className="tickets-sub">
          Routing runs once when a ticket is first filed. Manual re-assign
          always wins afterwards and is never overwritten. Tickets filed
          before Phase 8 keep their assignee and show a suggested route
          instead of being changed silently.
        </p>
      </details>
      <div className="ticket-filters" role="group" aria-label="Filter review queue by review state">
        {(["All", "New", "Reviewed", "Approved"] as const).map((f) => (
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
      {shown.length === 0 ? (
        <p className="ticket-empty">
          {queued.length === 0
            ? "Nothing to review yet — answer a call above and its ticket will wait here for staff review."
            : `No ${filter.toLowerCase()} tickets in the queue — try another filter.`}
        </p>
      ) : (
        <ul className="ticket-list">
          {shown.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                className="ticket-item"
                onClick={() => onSelectTicket(t.id)}
                aria-label={`Review ticket ${t.id} for ${t.caller}`}
              >
                <span className="ticket-item-id">{t.id}</span>
                <span className="ticket-item-caller">
                  {t.caller}
                  <small className="row-callback">
                    {t.slot && t.slot !== "—" ? `Slot: ${t.slot}` : "No slot booked"}
                    {t.callbackAt
                      ? ` · Callback: ${torontoTime(t.callbackAt)}`
                      : " · No callback agreed"}
                    {t.assignee ? ` · ${t.assignee}` : " · Unassigned"}
                  </small>
                </span>
                <span className="ticket-item-need">{t.need}</span>
                <span className="ticket-status">
                  Review: {reviewStateFor(t)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- staff review panel (in ticket detail, P6) ---------- */
export function ReviewPanel({
  ticket,
  onReview,
  onApprove,
  onAdjustSlot,
  onAdjustCallback,
  onApplyRouting,
}: {
  ticket: SavedTicket;
  onReview: (id: string) => void;
  onApprove: (id: string) => void;
  onAdjustSlot: (id: string, slotLabel: string) => void;
  onAdjustCallback: (id: string, slot: CallbackSlot) => void;
  onApplyRouting: (id: string) => void;
}) {
  const state = reviewStateFor(ticket);
  if (state === null)
    return (
      <div className="review-panel" aria-label={`Staff review for ticket ${ticket.id}`}>
        <h5>Staff review (simulated)</h5>
        <p className="action-state">Cancelled — no review, no further action</p>
      </div>
    );
  const suggestion = ticket.routedTo
    ? null
    : routeFor({
        scenario: ticket.scenario,
        need: ticket.need,
        needsHuman: ticket.needsHuman,
      });
  const booked = ticket.slot && ticket.slot !== "—" && !ticket.slot.startsWith("Cancelled");
  return (
    <div className="review-panel" aria-label={`Staff review for ticket ${ticket.id}`}>
      <h5>Staff review (simulated)</h5>
      <p className="review-state" role="status">
        Review state: <b>{state}</b>
        {ticket.reviewUpdatedAt
          ? ` · ${state === "Approved" ? "Approved" : "Reviewed"} by ${
              ticket.reviewedBy ?? "Staff (simulated)"
            } · ${fmtTicketTime(ticket.reviewUpdatedAt)}`
          : ticket.reviewState
            ? ""
            : " · not yet reviewed"}
      </p>
      {/* Intake summary staff review against — full transcript below. */}
      <dl className="review-intake">
        <div className="ticket-row"><dt>Need</dt><dd>{ticket.need}</dd></div>
        <div className="ticket-row"><dt>Preferred</dt><dd>{ticket.preferred}</dd></div>
        <div className="ticket-row"><dt>Slot proposed</dt><dd>{ticket.slot}</dd></div>
        <div className="ticket-row">
          <dt>Case reference</dt>
          <dd>{ticket.caseReference ?? "None on this ticket"}</dd>
        </div>
        <div className="ticket-row">
          <dt>Callback</dt>
          <dd>
            {ticket.callbackAt
              ? `${torontoTime(ticket.callbackAt)}${ticket.callbackPurpose ? ` · Purpose: ${ticket.callbackPurpose}` : ""}${ticket.callbackAgreedInCall ? " · agreed on the call" : ""}`
              : "None agreed yet"}
          </dd>
        </div>
        <div className="ticket-row">
          <dt>Intake notes</dt>
          <dd>
            {(ticket.notes ?? []).length} staff note
            {(ticket.notes ?? []).length === 1 ? "" : "s"} ·{" "}
            {(ticket.transcript ?? []).length} transcript turn
            {(ticket.transcript ?? []).length === 1 ? "" : "s"} (below)
          </dd>
        </div>
        <div className="ticket-row">
          <dt>Routing</dt>
          <dd>
            {ticket.routedTo
              ? `Routed to ${ticket.routedTo} — ${ticket.routingReason ?? ""} (${ticket.routingRule ?? ""})${
                  ticket.assigneeSource === "manual" && ticket.assignee !== ticket.routedTo
                    ? ` · manually re-assigned to ${ticket.assignee ?? "Unassigned"}`
                    : ""
                }`
              : `Not routed (filed before Phase 8) — suggested: ${suggestion?.routedTo} (${suggestion?.reason}, ${suggestion?.rule}). Existing assignee kept until staff apply it.`}
          </dd>
        </div>
      </dl>
      {suggestion ? (
        <button
          type="button"
          className="ctl"
          onClick={() => onApplyRouting(ticket.id)}
        >
          Apply suggested routing — {suggestion.routedTo}
        </button>
      ) : null}
      <div className="action-row review-actions">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onReview(ticket.id)}
          disabled={state !== "New"}
          title={state !== "New" ? "Already reviewed" : undefined}
        >
          Mark reviewed
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => onApprove(ticket.id)}
          disabled={state !== "Reviewed"}
          title={
            state === "New"
              ? "Review the intake notes first, then approve"
              : state === "Approved"
                ? "Already approved — adjusting returns it to Reviewed"
                : undefined
          }
        >
          Approve slot / callback
        </button>
        {state === "New" ? (
          <span className="save-note">Review first, then approve.</span>
        ) : state === "Approved" ? (
          <span className="save-note">
            Approved — adjusting the slot or callback returns it to Reviewed
            for re-approval.
          </span>
        ) : null}
      </div>
      {booked ? (
        <div className="review-adjust">
          <p className="callback-label">Adjust proposed slot</p>
          <div className="callback-slots" role="group" aria-label="Adjust proposed appointment slot">
            {ADJUST_SLOTS.map((label) => (
              <button
                key={label}
                type="button"
                className="chip callback-chip"
                aria-pressed={ticket.slot === label}
                onClick={() => onAdjustSlot(ticket.id, label)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="review-adjust">
        <p className="callback-label">Adjust callback time (Toronto time)</p>
        <div className="callback-slots" role="group" aria-label="Adjust callback time">
          {callbackSlots().map((s) => (
            <button
              key={s.id}
              type="button"
              className="chip callback-chip"
              aria-pressed={ticket.callbackAt === s.label}
              onClick={() => onAdjustCallback(ticket.id, s)}
            >
              {s.label} · Toronto time
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
