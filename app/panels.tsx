"use client";

/* Shared call-screen panels, split out of app/demo.tsx in Phase 7
   (demo.tsx was ~9 KB under the single-file deploy upload cap; see
   docs/PHASE7.md §0). Behaviour is the Phase 1–6 code moved, not
   rewritten: the voice picker, the live ticket panel, one transcript
   turn, and the waveform bars. Phase 7 additions here are display
   only: the case-reference / callback-purpose / needs-human rows on
   the ticket panel, and the Toronto-time label on the callback time. */

import { torontoTime, type SavedTicket } from "./business";
import { adminExtras } from "./admin";
import { opsExtras } from "./operations";
import type { TicketRows, Turn } from "./demo";
import { fmtTalkSecs } from "./voice";

/* PIP's voice — three pre-recorded Kokoro-82M voice packs (see
   docs/VOICE-SMOOTHING.md for the comparison that picked them). The
   picker switches packs; the browser-voice fallback in demo.tsx
   matches the same accent (en-US / en-GB) and pace. */
export type VoiceId = "warm-us" | "warm-uk" | "calm";

export const VOICE_CHOICES: { id: VoiceId; label: string; hint: string }[] = [
  { id: "warm-us", label: "Warm US", hint: "Warm American voice" },
  { id: "warm-uk", label: "Warm UK", hint: "Warm British voice" },
  { id: "calm", label: "Calm", hint: "Soft, unhurried voice" },
];

/* Voice picker — P8 mode control: names the selected voice, thumb-reach
   chips, same navy/teal treatment as the states strip. */
export function VoicePicker({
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
export const BARS = [
  0.5, 0.9, 0.35, 1, 0.6, 0.8, 0.4, 0.95, 0.55, 0.75, 0.3, 1, 0.65, 0.85, 0.45, 0.7, 0.95,
  0.5, 0.8, 0.35, 0.9, 0.6, 1, 0.4,
];

/* The waveform itself — shared by the live call and the Phase 7
   simulated callback scene. A visual of PIP's spoken reply, never a
   microphone. */
export function Waveform({ speaking }: { speaking: boolean }) {
  return (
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
  );
}

/* The Phase 7 fields the ticket panel can show, when the filed record
   (or the live call) has them. */
export type TicketPanelExtras = {
  callbackAt?: string;
  callbackPurpose?: string;
  caseReference?: string;
  needsHuman?: boolean;
  /* Phase 8: review state + routing, when the record has them. */
  reviewState?: string;
  routedTo?: string;
  routingReason?: string;
  callbackAgreedInCall?: boolean;
  /* Phase 9 */
  priority?: string;
  phoneNumber?: string;
  afterHours?: boolean;
  promisedWindow?: string;
  identityState?: string;
  /* Phase 10 */
  lifecycleKind?: string;
  appointmentLabel?: string;
  lifecycleState?: string;
  barrier?: string;
  lateMinutes?: number;
  /* Phase 11 */
  clinicalKind?: string;
  clinicalState?: string;
  clinicalQueue?: string;
  clinicalDetail?: string;
  clinicalTurnaround?: string;
  /* Phase 12 */
  adminKind?: string;
  adminState?: string;
  adminQueue?: string;
  adminDetail?: string;
  adminTurnaround?: string;
  adminFee?: string;
  /* Phase 13 */
  opsKind?: string;
  opsState?: string;
  opsQueue?: string;
  opsDetail?: string;
  opsTurnaround?: string;
};

/* Live ticket panel — shows the current call's ticket. Shared by the
   live call view, the declined-call (message taken) view, and the
   inbox detail view. */
export function TicketPanel({
  id,
  rows,
  assignee,
  hint,
  talkSecs,
}: {
  id: string;
  rows: TicketRows & TicketPanelExtras;
  /* Phase 4: who owns this ticket, when the filed record has one. */
  assignee?: string | null;
  /* Phase 5: a visible note when the filed record was changed from the
     inbox while this call is still live (see liveStatusHint in demo). */
  hint?: string | null;
  /* Phase 6: total caller talk time for this ticket, when anything was
     captured (undefined = no voice turns, so no "0:00" noise). */
  talkSecs?: number;
}) {
  return (
    <aside className="ticket-panel" aria-label={`Ticket ${id}`}>
      <div className="ticket-head">
        <strong>Ticket {id}</strong>
        <span className="ticket-status">{rows.status}</span>
        {rows.needsHuman ? (
          <span className="needs-human-flag">Needs human</span>
        ) : null}
        {rows.priority === "Urgent" ? (
          <span className="needs-human-flag">Priority: Urgent</span>
        ) : null}
        {rows.afterHours ? (
          <span className="needs-human-flag">After hours · morning queue</span>
        ) : null}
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
        {rows.caseReference ? (
          <div className="ticket-row">
            <dt>Case reference</dt>
            <dd>{rows.caseReference}</dd>
          </div>
        ) : null}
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
        {rows.callbackAt ? (
          <div className="ticket-row">
            <dt>Callback at</dt>
            <dd>{torontoTime(rows.callbackAt)}</dd>
          </div>
        ) : null}
        {rows.callbackPurpose ? (
          <div className="ticket-row">
            <dt>Callback purpose</dt>
            <dd>{rows.callbackPurpose}</dd>
          </div>
        ) : null}
        {rows.phoneNumber ? (
          <div className="ticket-row">
            <dt>Callback phone (simulated)</dt>
            <dd>{rows.phoneNumber}</dd>
          </div>
        ) : null}
        {rows.promisedWindow ? (
          <div className="ticket-row">
            <dt>Promised follow-up</dt>
            <dd>{rows.promisedWindow}</dd>
          </div>
        ) : null}
        {rows.identityState ? (
          <div className="ticket-row">
            <dt>Identity (simulated)</dt>
            <dd>{rows.identityState === "verified" ? "Verified — two identifiers" : "Not verified — callback to number on file"}</dd>
          </div>
        ) : null}
        {rows.lifecycleKind ? (
          <div className="ticket-row">
            <dt>Appointment lifecycle (simulated)</dt>
            <dd>
              {rows.lifecycleKind}
              {rows.appointmentLabel ? ` · ${rows.appointmentLabel}` : ""}
              {rows.lifecycleState ? ` · ${rows.lifecycleState}` : ""}
              {rows.barrier ? ` · Barrier: ${rows.barrier}` : ""}
              {rows.lateMinutes !== undefined ? ` · ${rows.lateMinutes} minutes late` : ""}
            </dd>
          </div>
        ) : null}
        {rows.clinicalKind ? (
          <div className="ticket-row">
            <dt>Clinical request (simulated)</dt>
            <dd>
              {rows.clinicalKind}
              {rows.clinicalState ? ` · ${rows.clinicalState}` : ""}
              {rows.clinicalQueue ? ` · Queue: ${rows.clinicalQueue}` : ""}
              {rows.clinicalDetail ? ` · ${rows.clinicalDetail}` : ""}
              {rows.clinicalTurnaround ? ` · ${rows.clinicalTurnaround}` : ""}
            </dd>
          </div>
        ) : null}
        {rows.adminKind ? (
          <div className="ticket-row">
            <dt>Admin request (simulated)</dt>
            <dd>
              {rows.adminKind}
              {rows.adminState ? ` · ${rows.adminState}` : ""}
              {rows.adminQueue ? ` · Queue: ${rows.adminQueue}` : ""}
              {rows.adminDetail ? ` · ${rows.adminDetail}` : ""}
              {rows.adminFee ? ` · ${rows.adminFee}` : ""}
              {rows.adminTurnaround ? ` · ${rows.adminTurnaround}` : ""}
            </dd>
          </div>
        ) : null}
        {rows.opsKind ? (
          <div className="ticket-row">
            <dt>{["recall", "check-in", "check-out"].includes(rows.opsKind)
              ? "Front desk — recalls & check-in/out (simulated)"
              : "Call-center operations (simulated)"}</dt>
            <dd>
              {rows.opsKind}
              {rows.opsState ? ` · ${rows.opsState}` : ""}
              {rows.opsQueue ? ` · Queue: ${rows.opsQueue}` : ""}
              {rows.opsDetail ? ` · ${rows.opsDetail}` : ""}
              {rows.opsTurnaround ? ` · ${rows.opsTurnaround}` : ""}
            </dd>
          </div>
        ) : null}
        <div className="ticket-row">
          <dt>Outcome</dt>
          <dd>{rows.outcome}</dd>
        </div>
        {talkSecs !== undefined ? (
          <div className="ticket-row">
            <dt>Caller talk time</dt>
            <dd>{fmtTalkSecs(talkSecs)}</dd>
          </div>
        ) : null}
        {assignee ? (
          <div className="ticket-row">
            <dt>Assigned to</dt>
            <dd>{assignee}</dd>
          </div>
        ) : null}
        {rows.routedTo ? (
          <div className="ticket-row">
            <dt>Routed to</dt>
            <dd>
              {rows.routedTo}
              {rows.routingReason ? ` — ${rows.routingReason}` : ""}
            </dd>
          </div>
        ) : null}
        {rows.reviewState ? (
          <div className="ticket-row">
            <dt>Staff review</dt>
            <dd>{rows.reviewState}</dd>
          </div>
        ) : null}
        {rows.callbackAgreedInCall ? (
          <div className="ticket-row">
            <dt>Callback agreed</dt>
            <dd>On the call — added to this ticket</dd>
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

/* Phase 6: one transcript line. A voice-captured caller turn shows
   what was heard vs. what PIP understood, plus its talk duration — so
   the raw words are never lost behind the matched chip. A not-matched
   turn shows the heard words themselves, marked as not matched. */
export function TranscriptTurn({ turn }: { turn: Turn }) {
  const voiceNote =
    turn.heard === undefined ? null : turn.matched ? (
      <>
        You said: &ldquo;{turn.heard}&rdquo; · matched &ldquo;{turn.matchedLabel}&rdquo; ·{" "}
        {fmtTalkSecs(turn.talkSecs ?? 0)}
      </>
    ) : (
      <>
        Not matched — tap a reply · {fmtTalkSecs(turn.talkSecs ?? 0)}
        {turn.capped ? " · stopped at 60 seconds" : ""}
      </>
    );
  return (
    <p className={turn.who === "PIP" ? "t-pip" : "t-maya"}>
      <b>{turn.who}:</b> {turn.text}
      {voiceNote ? <span className="turn-voice">{voiceNote}</span> : null}
    </p>
  );
}

/* Inbox search + status-filter toolbar, moved verbatim from
   app/demo.tsx in Phase 13 to fund the operations wiring under the
   per-file cap (split before growing; behaviour unchanged). */
export type TicketFilter = "All" | "Open" | "Scheduled" | "Resolved" | "Cancelled";
export function TicketSearchBar({ query, onQuery, filter, onFilter, countFor }: {
  query: string;
  onQuery: (q: string) => void;
  filter: TicketFilter;
  onFilter: (f: TicketFilter) => void;
  countFor: (f: TicketFilter) => number;
}) {
  return (
    <>
      {/* Phase 4: search across tickets — caller, ticket number,
          need, keyword. Combines with the status filter above. */}
      <div className="ticket-search">
        <input
          className="search-input"
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search tickets — caller, ticket number, or keyword"
          aria-label="Search tickets by caller, ticket number, or keyword"
          maxLength={200}
        />
        {query ? (
          <button type="button" className="ctl" onClick={() => onQuery("")}>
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
            onClick={() => onFilter(f)}
          >
            {f} ({countFor(f)})
          </button>
        ))}
      </div>
    </>
  );
}

/* Phase 14: live-ticket extras construction, moved verbatim from
   app/demo.tsx to fund the front-desk wiring under the per-file
   deploy cap (split before growing; behaviour unchanged). */
export function liveTicketExtras(
  t: SavedTicket | null,
  phoneNumber: string | null,
  reviewState: string | undefined,
  caseReference: string | null,
  afterHoursNow: boolean,
) {
  return {
    callbackAt: t?.callbackAt,
    callbackPurpose: t?.callbackPurpose,
    caseReference: t?.caseReference ?? caseReference ?? undefined,
    needsHuman: t?.needsHuman,
    reviewState,
    routedTo: t?.routedTo,
    routingReason: t?.routingReason,
    callbackAgreedInCall: t?.callbackAgreedInCall,
    priority: t?.priority,
    phoneNumber: t?.phoneNumber ?? phoneNumber ?? undefined,
    afterHours: t?.afterHours ?? (afterHoursNow || undefined),
    promisedWindow: t?.promisedWindow,
    identityState: t?.identityState,
    clinicalKind: t?.clinicalKind,
    clinicalState: t?.clinicalState,
    clinicalQueue: t?.clinicalQueue,
    clinicalDetail: t?.clinicalDetail,
    clinicalTurnaround: t?.clinicalTurnaround,
    ...adminExtras(t),
    ...opsExtras(t),
    lifecycleKind: t?.lifecycleKind,
    appointmentLabel: t?.appointmentLabel,
    lifecycleState: t?.lifecycleState,
    barrier: t?.barrier,
    lateMinutes: t?.lateMinutes,
  };
}
