"use client";

/* ---------- Rebrand hero (docs/REBRAND.md §1, §3, §4, §6) ----------
   Premium layered SVG mascot (zero bundle cost — the §3 decision and
   its measurements are in docs/QA-REPORT-REBRAND.md), floating live
   activity cards derived from the ticket store, industries strip and
   feature row. Honesty rules: industries are labelled examples, the
   activity stack is labelled sample until real demo events exist,
   and nothing here claims pricing, trial or login; phone capture is
   implemented in Phase 9 intake (simulated, synthetic numbers). */

import { torontoTime, type SavedTicket } from "./business";

export const STATE_NAMES_HERO = [
  "Warm",
  "Empathetic",
  "Curious",
  "Calm",
  "Reassuring",
  "Delighted",
] as const;

export function PipMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 12h2l2-6 3 12 3-9 2 3h6"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ActivityIcon({ kind }: { kind: ActivityKind }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    "aria-hidden": true,
  } as const;
  const stroke = {
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  switch (kind) {
    case "call":
      return (
        <svg {...common}><path {...stroke} d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></svg>
      );
    case "booked":
      return (
        <svg {...common}><rect {...stroke} x="3" y="5" width="18" height="16" rx="3" /><path {...stroke} d="M3 10h18M8 3v4M16 3v4M9 16l2 2 4-4" /></svg>
      );
    case "request":
      return (
        <svg {...common}><path {...stroke} d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 1 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 1 0 0-4z" /><path {...stroke} d="M13 6v2M13 11v2M13 16v2" /></svg>
      );
    case "transfer":
      return (
        <svg {...common}><circle {...stroke} cx="9" cy="8" r="3.5" /><path {...stroke} d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.5a3.5 3.5 0 0 1 0 6M18.5 14.8c1.7.8 2.8 2.6 2.8 5.2" /></svg>
      );
    case "callback":
      return (
        <svg {...common}><path {...stroke} d="M21 12a9 9 0 1 1-2.6-6.4M21 4v5h-5" /><path {...stroke} d="M12 8v4l3 2" /></svg>
      );
    case "approved":
      return (
        <svg {...common}><path {...stroke} d="M12 3l7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z" /><path {...stroke} d="M9 12l2 2 4-4" /></svg>
      );
  }
}

/* ---------- floating activity cards (§4) ----------
   Derived from the ticket store only — the single source of truth.
   Seeded samples below are display-only and are never written into
   the store; the first real event replaces them and drops the label.
   Clearing tickets (or ?fresh=1) empties the store, so the stack
   falls back to the labelled sample on its own. */
export type ActivityKind =
  | "call"
  | "booked"
  | "request"
  | "transfer"
  | "callback"
  | "approved";

export type ActivityCard = {
  key: string;
  kind: ActivityKind;
  title: string;
  detail: string;
};

const SAMPLE_CARDS: ActivityCard[] = [
  { key: "sample-call", kind: "call", title: "Call Answered", detail: "New customer inquiry" },
  { key: "sample-booked", kind: "booked", title: "Appointment Booked", detail: "Mon at 10:00 a.m." },
  { key: "sample-request", kind: "request", title: "Service Request Created", detail: "Example ticket · Service request" },
  { key: "sample-transfer", kind: "transfer", title: "Call Transferred", detail: "To human agent (with context)" },
];

/* Newest event first, by when each event actually happened — a late
   approval or callback completion on an older ticket must surface
   above newer tickets' earlier events (independent QA D1). Event
   times come from the ticket timeline and the stamped fields
   (createdAt / reviewUpdatedAt / callbackCompletedAt); the old
   ticket-index + stage order survives only as the tiebreak for
   same-moment events (one filing stamps several cards at once) and
   for legacy tickets that carry no timestamp at all. */
function eventTime(...candidates: (string | undefined)[]): number | null {
  let best: number | null = null;
  for (const c of candidates) {
    if (!c) continue;
    const ms = Date.parse(c);
    if (Number.isFinite(ms) && (best === null || ms > best)) best = ms;
  }
  return best;
}

function timelineTime(t: SavedTicket, ...types: string[]): string | undefined {
  let best: string | undefined;
  for (const e of t.timeline ?? []) {
    if (!types.includes(e.type) || !e.at) continue;
    if (!best || Date.parse(e.at) > Date.parse(best)) best = e.at;
  }
  return best;
}

/* D8 honesty: lifecycle-only tickets (board/reminder/waitlist/
   backfill/late/no-show actions with no call behind them) are
   labelled by their actual event — never "Call Answered",
   "Call Transferred" or a fabricated "Appointment Booked".
   In-call confirm/late tickets carry a call scenario and keep
   the call cards. */
function lifecycleTitle(t: SavedTicket): string {
  const state = t.lifecycleState ?? "";
  if (/Offer pending/.test(state)) return "Backfill Offer Pending";
  if (/Backfill accepted/.test(state)) return "Backfill Accepted";
  if (/Offer declined/.test(state)) return "Backfill Offer Declined";
  if (/Offer (expired|withdrawn)/.test(state)) return "Backfill Offer Closed";
  if (/Staff decision pending/.test(state)) return "Late Arrival — Staff Decision";
  if (/Within grace/.test(state)) return "Running Late — Within Grace";
  if (/Staff override/.test(state)) return "Late Arrival — Seen Anyway";
  if (/Rebooked/.test(state)) return "Appointment Rebooked";
  if (/Fee review/.test(state)) return "Fee Review Requested";
  if (/Barrier captured/.test(state)) return "No-Show Barrier Captured";
  if (/Already on waitlist|On waitlist|Added to waitlist/.test(state)) return "On the Waitlist";
  if (/Left waitlist/.test(state)) return "Left the Waitlist";
  if (/Reminder confirmed/.test(state)) return "Reminder Confirmed";
  if (/Reminder cancelled|Cancelled by staff/.test(state)) return "Appointment Cancelled";
  if (/Reminder rescheduled/.test(state)) return "Appointment Rescheduled";
  if (/Follow-up declined/.test(state)) return "Follow-Up Declined";
  if (/No-show/.test(state)) return "No-Show Follow-Up";
  if (/Waiting/.test(state)) return "Joined the Waitlist";
  return t.need;
}

/* Phase 11: clinical tickets labelled by their actual event —
   PIP routes, humans decide; never a fabricated approval. */
function clinicalTitle(t: SavedTicket): string {
  switch (t.clinicalKind) {
    case "refill": return "Refill — Clinician Review";
    case "results": return "Results — Nurse Callback";
    case "referral-out": return "Referral Status";
    case "referral-in": return "Inbound Referral Check";
    case "message": return "Clinician Message Queued";
    case "pharmacy": return "Pharmacy Clarification";
    default: return t.need;
  }
}

/* Phase 12: admin tickets labelled by their actual event — PIP
   routes, staff decide; never a fabricated waiver/release/payment. */
function adminTitle(t: SavedTicket): string {
  switch (t.adminKind) {
    case "intake": return "New-Patient Intake";
    case "billing": return "Coverage & Billing";
    case "waiver": return "Waiver Review";
    case "records": return "Records Request";
    case "contact": return "Contact Update";
    default: return t.need;
  }
}

/* Phase 13: operations tickets labelled by their actual event —
   simulated queue/voicemail/offers, never a real call claim. */
function opsTitle(t: SavedTicket): string {
  switch (t.opsKind) {
    case "hold": return "Virtual Hold";
    case "voicemail": return "Voicemail Callback";
    case "mass-reschedule": return "Schedule-Change Offer";
    case "complaint": return "Complaint — Manager Queue";
    case "non-patient": return "Non-Patient Message";
    case "proxy": return "Caregiver Message";
    case "language": return "Interpreter Booking";
    case "accessibility": return "Accessibility Preference";
    case "recall": return "Recall Campaign";
    case "check-in": return "Check-In";
    case "check-out": return "Check-Out";
    default: return t.need;
  }
}

export function deriveActivity(tickets: SavedTicket[]): ActivityCard[] {
  const events: (ActivityCard & { seq: number; at: number | null })[] = [];
  tickets.forEach((t, i) => {
    const base = i * 10;
    const lifecycleOnly = t.scenario === "Appointment lifecycle (simulated)" ||
      t.scenario === "Clinical requests (simulated)" ||
      t.scenario === "Admin, coverage & money (simulated)" ||
      t.scenario === "Call-center operations (simulated)" ||
      t.scenario === "Recalls & check-in/out (simulated)";
    if (!lifecycleOnly) events.push({
      key: `${t.id}-answered`, kind: "call", seq: base,
      at: eventTime(timelineTime(t, "inbound") ?? t.createdAt),
      title: "Call Answered", detail: `${t.caller} · ${t.id}`,
    });
    events.push({
      key: `${t.id}-request`, kind: "request", seq: base + 1,
      at: eventTime(timelineTime(t, "ticket-created") ?? t.createdAt),
      title: t.opsKind ? opsTitle(t)
        : t.adminKind ? adminTitle(t)
        : t.clinicalKind ? clinicalTitle(t)
        : lifecycleOnly ? lifecycleTitle(t) : "Service Request Created",
      detail: lifecycleOnly
        ? `${t.caller} · ${t.opsState ?? t.adminState ?? t.clinicalState ?? t.appointmentLabel ?? t.id}`
        : `${t.id} · ${t.need}`,
    });
    const booked = !lifecycleOnly &&
      t.slot && t.slot !== "—" && !t.slot.startsWith("Cancelled") &&
      t.status !== "Cancelled";
    if (booked) {
      events.push({
        key: `${t.id}-booked`, kind: "booked", seq: base + 2,
        at: eventTime(
          timelineTime(t, "slot-booked", "slot-adjusted") ?? t.createdAt,
        ),
        title: "Appointment Booked", detail: t.slot,
      });
    }
    if (t.callbackAt) {
      events.push({
        key: `${t.id}-callback`, kind: "callback", seq: base + 3,
        /* callbackAt is a slot label ("Tomorrow at …"), not a stamp —
           the scheduling moment lives on the timeline. */
        at: eventTime(
          timelineTime(
            t,
            "callback-scheduled",
            "callback-agreed-in-call",
            "callback-adjusted",
          ) ?? t.createdAt,
        ),
        title: "Callback Scheduled", detail: torontoTime(t.callbackAt),
      });
    }
    if (t.needsHuman || (t.timeline ?? []).some((e) => e.type === "human-handoff")) {
      events.push({
        key: `${t.id}-transfer`, kind: "transfer", seq: base + 4,
        /* The handoff event is stamped in choose(), a few ms before
           the filing that stamps createdAt — floor it at createdAt so
           a first-filing handoff still leads its own ticket's cards
           (stage tiebreak) instead of trailing them by milliseconds. */
        at: eventTime(
          timelineTime(t, "human-handoff", "needs-human"),
          t.createdAt,
        ),
        title: lifecycleOnly ? "Needs Human Review" : "Call Transferred",
        detail: lifecycleOnly
          ? `${t.caller} · ${t.assignee ?? "front desk"}`
          : "To human agent (with context)",
      });
    }
    if (t.callbackCompletedAt) {
      events.push({
        key: `${t.id}-callback-done`, kind: "callback", seq: base + 5,
        at: eventTime(t.callbackCompletedAt, timelineTime(t, "callback-completed")),
        title: "Callback Completed", detail: `${t.caller} · ${t.id}`,
      });
    }
    if (t.reviewState === "Approved") {
      events.push({
        key: `${t.id}-approved`, kind: "approved", seq: base + 6,
        /* reviewUpdatedAt is stamped on every approval (a re-approval
           after an adjust may not add a timeline event — appendTimeline
           dedupes by detail — so take the later of the two). */
        at: eventTime(
          t.reviewUpdatedAt,
          timelineTime(t, "slot-approved"),
          t.reviewUpdatedAt || timelineTime(t, "slot-approved")
            ? undefined
            : t.updatedAt,
        ),
        title: "Review Approved", detail: `${t.id} · slot approved by staff`,
      });
    }
  });
  return events
    .sort((a, b) => {
      if (a.at !== null && b.at !== null && a.at !== b.at) return b.at - a.at;
      if ((a.at === null) !== (b.at === null)) return a.at === null ? 1 : -1;
      return b.seq - a.seq;
    })
    .slice(0, 4)
    .map(({ key, kind, title, detail }) => ({ key, kind, title, detail }));
}

export function ActivityStack({ tickets }: { tickets: SavedTicket[] }) {
  const real = deriveActivity(tickets);
  const sample = real.length === 0;
  const cards = sample ? SAMPLE_CARDS : real;
  return (
    <div className="activity-stack" aria-label="Live activity from the demo">
      <p className="activity-label">
        {sample ? "Sample activity — simulated" : "Live activity — simulated demo"}
      </p>
      {cards.map((c) => (
        <div className="activity-card" key={c.key}>
          <span className="activity-icon"><ActivityIcon kind={c.kind} /></span>
          <span className="activity-main">
            <b>{c.title}</b>
            <small>{c.detail}</small>
          </span>
          <span className="activity-check" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.16" />
              <path d="M8 12.5l2.6 2.6L16.5 9" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------- the receptionist (§3): premium layered SVG ----------
   White shell, dark visor, glowing crescent eyes, headset with mic,
   voice-wave chest badge (animates only while PIP is speaking — real
   state from the demo), idle float + blink, wave on Delighted. The
   six moods are distinct visor expressions driven by the same
   onStateChange index the demo already emits. */
function Eyes({ state }: { state: number }) {
  const eye = "#8fd0ff";
  const glow = { filter: "drop-shadow(0 0 5px rgba(96,180,255,0.95))" } as const;
  const arc = (cx: number, flip = false) => (
    <path
      d={flip ? `M ${cx - 17} 118 Q ${cx} 134 ${cx + 17} 118` : `M ${cx - 17} 122 Q ${cx} 104 ${cx + 17} 122`}
      fill="none" stroke={eye} strokeWidth="8" strokeLinecap="round" style={glow}
    />
  );
  switch (state) {
    case 1: /* Empathetic — soft, lowered, caring */
      return (
        <g className="mascot-eyes">
          <path d="M 96 112 Q 112 124 128 116" fill="none" stroke={eye} strokeWidth="8" strokeLinecap="round" style={glow} />
          <path d="M 172 116 Q 188 124 204 112" fill="none" stroke={eye} strokeWidth="8" strokeLinecap="round" style={glow} />
        </g>
      );
    case 2: /* Curious — one wide eye, one raised arc */
      return (
        <g className="mascot-eyes">
          <circle cx="112" cy="116" r="11" fill={eye} style={glow} />
          {arc(188)}
        </g>
      );
    case 3: /* Calm — serene closed arcs */
      return (
        <g className="mascot-eyes">
          {arc(112, true)}
          {arc(188, true)}
        </g>
      );
    case 4: /* Reassuring — confident wink */
      return (
        <g className="mascot-eyes">
          {arc(112)}
          <path d="M 171 118 Q 188 126 205 118" fill="none" stroke={eye} strokeWidth="8" strokeLinecap="round" style={glow} />
        </g>
      );
    case 5: /* Delighted — big happy crescents */
      return (
        <g className="mascot-eyes">
          <path d="M 92 124 Q 112 100 132 124" fill="none" stroke={eye} strokeWidth="9" strokeLinecap="round" style={glow} />
          <path d="M 168 124 Q 188 100 208 124" fill="none" stroke={eye} strokeWidth="9" strokeLinecap="round" style={glow} />
        </g>
      );
    default: /* Warm — welcoming crescents */
      return (
        <g className="mascot-eyes">
          {arc(112)}
          {arc(188)}
        </g>
      );
  }
}

function Mouth({ state }: { state: number }) {
  const c = "#8fd0ff";
  const glow = { filter: "drop-shadow(0 0 4px rgba(96,180,255,0.9))" } as const;
  if (state === 2)
    return <circle cx="150" cy="152" r="8" fill="none" stroke={c} strokeWidth="6" style={glow} />;
  if (state === 1)
    return <path d="M 134 154 Q 150 163 166 154" fill="none" stroke={c} strokeWidth="6" strokeLinecap="round" style={glow} />;
  if (state === 3)
    return <path d="M 136 152 Q 150 159 164 152" fill="none" stroke={c} strokeWidth="6" strokeLinecap="round" style={glow} />;
  if (state === 5)
    return (
      <path d="M 128 146 Q 150 172 172 146 Q 150 158 128 146 Z" fill={c} style={glow} />
    );
  return <path d="M 130 148 Q 150 166 170 148" fill="none" stroke={c} strokeWidth="7" strokeLinecap="round" style={glow} />;
}

export function Mascot({ state, speaking }: { state: number; speaking: boolean }) {
  const name = STATE_NAMES_HERO[state] ?? "Warm";
  return (
    <svg
      className="mascot-svg"
      viewBox="0 0 300 310"
      role="img"
      aria-label={`PIP, the AI receptionist robot, in its ${name} mood`}
    >
      <defs>
        <linearGradient id="pip-shell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dbe9fb" />
        </linearGradient>
        <linearGradient id="pip-visor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1b2f52" />
          <stop offset="100%" stopColor="#0b1b33" />
        </linearGradient>
        <linearGradient id="pip-accent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1668e3" />
          <stop offset="100%" stopColor="#6d4bd8" />
        </linearGradient>
        <radialGradient id="pip-cheek" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#f9a8c9" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#f9a8c9" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* sparkles */}
      <g fill="#6d4bd8" opacity="0.75" aria-hidden="true">
        <path d="M38 62l3.5 9 9 3.5-9 3.5L38 87l-3.5-9-9-3.5 9-3.5z" />
        <path d="M262 44l2.6 6.6 6.6 2.6-6.6 2.6L262 62.4l-2.6-6.6-6.6-2.6 6.6-2.6z" fill="#1668e3" />
        <circle cx="252" cy="96" r="4" fill="#1668e3" opacity="0.6" />
        <circle cx="46" cy="118" r="4" opacity="0.55" />
      </g>

      {/* left arm (resting) */}
      <path d="M84 226 Q 52 240 50 272" fill="none" stroke="url(#pip-shell)" strokeWidth="26" strokeLinecap="round" />
      <path d="M84 226 Q 52 240 50 272" fill="none" stroke="#bcd4f4" strokeWidth="26" strokeLinecap="round" opacity="0.75" />
      <circle cx="50" cy="276" r="14" fill="url(#pip-shell)" stroke="#c3d5ee" strokeWidth="2" />

      {/* right arm (raised; waves on Delighted) */}
      <g className={`mascot-arm-wave${state === 5 ? " waving" : ""}`}>
        <path d="M216 222 Q 252 206 260 168" fill="none" stroke="url(#pip-shell)" strokeWidth="26" strokeLinecap="round" />
        <path d="M216 222 Q 252 206 260 168" fill="none" stroke="#bcd4f4" strokeWidth="26" strokeLinecap="round" opacity="0.75" />
        <circle cx="262" cy="160" r="15" fill="url(#pip-shell)" stroke="#c3d5ee" strokeWidth="2" />
        <path d="M252 146 q-3-12 4-16 M264 144 q0-13 8-15 M274 150 q5-11 12-10" fill="none" stroke="#c3d5ee" strokeWidth="5" strokeLinecap="round" />
      </g>

      {/* torso */}
      <path d="M88 300 L96 232 Q 98 208 124 202 L176 202 Q 202 208 204 232 L212 300 Z" fill="url(#pip-shell)" stroke="#c3d5ee" strokeWidth="2" />
      <path d="M118 202 Q 150 222 182 202 L178 216 Q 150 232 122 216 Z" fill="url(#pip-accent)" opacity="0.9" />
      {/* voice-wave chest badge — animates only while speaking */}
      <g className={`mascot-badge${speaking ? " speaking" : ""}`}>
        <rect x="118" y="240" width="64" height="42" rx="14" fill="url(#pip-accent)" />
        <g className="mascot-badge-bars" fill="#ffffff">
          <rect x="130" y="254" width="5" height="14" rx="2.5" style={{ "--h": 0.6 } as React.CSSProperties} />
          <rect x="140" y="249" width="5" height="24" rx="2.5" style={{ "--h": 1 } as React.CSSProperties} />
          <rect x="150" y="252" width="5" height="18" rx="2.5" style={{ "--h": 0.8 } as React.CSSProperties} />
          <rect x="160" y="247" width="5" height="28" rx="2.5" style={{ "--h": 1 } as React.CSSProperties} />
          <rect x="170" y="255" width="5" height="12" rx="2.5" style={{ "--h": 0.55 } as React.CSSProperties} />
        </g>
      </g>

      {/* head shell */}
      <rect x="58" y="38" width="184" height="164" rx="76" fill="url(#pip-shell)" stroke="#c3d5ee" strokeWidth="2" />
      <ellipse cx="112" cy="66" rx="44" ry="16" fill="#ffffff" opacity="0.85" />
      {/* visor */}
      <rect x="76" y="72" width="148" height="104" rx="52" fill="url(#pip-visor)" />
      <ellipse cx="118" cy="92" rx="34" ry="12" fill="#ffffff" opacity="0.14" />
      <Eyes state={state} />
      <Mouth state={state} />
      <ellipse cx="94" cy="148" rx="14" ry="9" fill="url(#pip-cheek)" />
      <ellipse cx="206" cy="148" rx="14" ry="9" fill="url(#pip-cheek)" />

      {/* headset */}
      <path d="M62 116 Q 60 30 150 26 Q 240 30 238 116" fill="none" stroke="url(#pip-accent)" strokeWidth="13" strokeLinecap="round" />
      <rect x="44" y="104" width="30" height="56" rx="15" fill="url(#pip-accent)" />
      <rect x="226" y="104" width="30" height="56" rx="15" fill="url(#pip-accent)" />
      <circle cx="59" cy="132" r="7" fill="#ffffff" opacity="0.85" />
      <circle cx="241" cy="132" r="7" fill="#ffffff" opacity="0.85" />
      {/* mic boom */}
      <path d="M238 156 Q 232 190 196 194" fill="none" stroke="#33475f" strokeWidth="7" strokeLinecap="round" />
      <rect x="176" y="186" width="26" height="15" rx="7.5" fill="#33475f" transform="rotate(-8 189 193)" />
      <circle cx="183" cy="193" r="3" fill="#8fd0ff" />
    </svg>
  );
}

const CHECKS = [
  "24/7 call answering",
  "Bookings & scheduling",
  "Callback phone captured (simulated)",
  "Human handoff when needed",
  "Every callback tied to its ticket",
  "Built for any service business",
];

export function Hero({
  state,
  speaking,
  tickets,
  practiceName,
  onTour,
}: {
  state: number;
  speaking: boolean;
  tickets: SavedTicket[];
  practiceName: string;
  onTour: () => void;
}) {
  const stateName = STATE_NAMES_HERO[state] ?? "Warm";
  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="fade-in">
          <p className="eyebrow-pill">
            <span aria-hidden="true">✦</span> The AI Front Desk &amp; Contact
            Center Platform <span className="sim-tag">Beta</span>{" "}
            <span className="sim-tag">Simulated demo</span>
          </p>
          <h1>
            Your AI Receptionist. Your Complete{" "}
            <span className="accent">Business Operations.</span>
          </h1>
          <p className="lede">
            From the first hello to the final resolution, PIP answers calls,
            books appointments, helps customers, manages requests and keeps
            your business moving around the clock.
          </p>
          <ul className="hero-checks">
            {CHECKS.map((c) => (
              <li key={c}>
                <CheckIcon /> {c}
              </li>
            ))}
          </ul>
          <div className="hero-ctas">
            <a className="btn btn-primary" href="#demo">
              Try the live demo
            </a>
            <button type="button" className="btn btn-ghost" onClick={onTour}>
              See how it works
            </button>
          </div>
          <p className="hero-tagline">
            Every conversation. Every customer. Taken care of.
          </p>
          <p className="hero-note">
            Simulated demo for {practiceName} — no real calls, synthetic data
            only. Always free.
          </p>
        </div>

        {/* Premium Batch 1 (Dec 14, 2026): the real product UI — mascot
            state + activity cards derived from the ticket store — framed
            as a product window, per the premium reference bar. Chrome
            copy is honest: simulated demo, synthetic data. */}
        <div className="hero-window fade-in">
          <div className="hero-window-bar" aria-hidden="true">
            <i />
            <i />
            <i />
            <span className="hero-window-title">PIP · Front Desk</span>
            <span className="hero-window-sim">Simulated demo</span>
          </div>
          <div className="hero-stage">
          <div className="mascot-stage">
            <div className="mascot-halo" aria-hidden="true" />
            <div className="mascot-float">
              <Mascot state={state} speaking={speaking} />
            </div>
            <p className="speech-bubble">
              <b>Hi! I&rsquo;m PIP.</b> I answer calls, help your customers and
              keep your business running smoothly, 24/7.
            </p>
            <div className="mascot-state-row">
              <span className="who">
                <strong>PIP</strong> / Receptionist
              </span>
              <span className="state-pill" aria-live="polite">
                {stateName}
              </span>
            </div>
          </div>
          <ActivityStack tickets={tickets} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- honest trust strip (Premium Batch 1) ----------
   Icon-led strip under the hero, per the premium reference bar.
   Every point restates an existing honesty label — simulated,
   synthetic, no real telephony/SMS/email, clinical matters route
   to humans, always free. No new capability claim. */
const TRUST_POINTS = [
  {
    title: "Simulated demo",
    sub: "Synthetic data only",
    icon: "M12 3l7 3v6c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6zM9 12l2 2 4-4",
  },
  {
    title: "No real calls",
    sub: "No telephony, SMS or email",
    icon: "M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2zM4 4l16 16",
  },
  {
    title: "Humans decide",
    sub: "Clinical matters route to people",
    icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.5a3.5 3.5 0 0 1 0 6M18.5 14.8c1.7.8 2.8 2.6 2.8 5.2",
  },
  {
    title: "Always free",
    sub: "No keys, no paywall",
    icon: "M12 21s-7-4.6-9.5-9A5.5 5.5 0 0 1 12 6.5 5.5 5.5 0 0 1 21.5 12C19 16.4 12 21 12 21z",
  },
];

export function TrustStrip() {
  return (
    <section className="trust-strip" aria-label="What this demo is — and is not">
      <div className="wrap trust-row">
        {TRUST_POINTS.map((t) => (
          <div className="trust-point" key={t.title}>
            <span className="activity-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d={t.icon} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>
              <b>{t.title}</b>
              <small>{t.sub}</small>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- industries (§6): labelled examples, never customers ---------- */
const INDUSTRIES = [
  { name: "HealthPlus", sub: "Clinic", icon: "M12 4v16M4 12h16" },
  { name: "Rivermere", sub: "Law Group", icon: "M12 4v13M6 20h12M12 6L6 8m6-2l6 2M6 8l-2.5 5a3.6 3.6 0 0 0 5 0zM18 8l-2.5 5a3.6 3.6 0 0 0 5 0z" },
  { name: "Summit", sub: "Real Estate", icon: "M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5" },
  { name: "Oakwood", sub: "Hotel", icon: "M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 18h18M3 21v-3m18 3v-3M6 10V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" },
];

export function Industries() {
  return (
    <section className="industries" id="industries" aria-label="Example industries">
      <div className="wrap">
        <h2>Built for service businesses like</h2>
        <div className="industry-row">
          {INDUSTRIES.map((i) => (
            <div className="industry-card" key={i.name}>
              <span className="activity-icon" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path d={i.icon} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span>
                <b>{i.name}</b>
                <small>{i.sub}</small>
              </span>
            </div>
          ))}
        </div>
        <p className="industries-note">
          Example businesses — PIP adapts to yours in settings, in the Command
          Center below.
        </p>
      </div>
    </section>
  );
}

/* ---------- feature row (§6): every tile links to its proof ---------- */
const FEATURES = [
  {
    title: "Answer & Route Calls",
    body: "24/7 AI receptionist — warm on hello, empathetic when something went wrong.",
    href: "#demo",
    go: "Try the live demo",
    icon: "M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  },
  {
    title: "Book & Manage Appointments",
    body: "Slots, callbacks and reminders — every callback tied to its ticket.",
    href: "#demo",
    go: "See a booking",
    icon: "M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 11h18M8 4v4M16 4v4",
  },
  {
    title: "Support & Service",
    body: "Create, track and resolve requests in the tickets inbox.",
    href: "#tickets",
    go: "Open the inbox",
    icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 5.5a3.5 3.5 0 0 1 0 6M18.5 14.8c1.7.8 2.8 2.6 2.8 5.2",
  },
  {
    title: "Automate Workflows",
    body: "From inquiry to resolution — intake, ticket, schedule, callback, outcome.",
    href: "#how-it-works",
    go: "How it works",
    icon: "M13 2L4 14h6l-1 8 9-12h-6z",
  },
  {
    title: "Gain Real Insights",
    body: "Calls, customers and performance in the Command Center — real demo figures, honestly labelled.",
    href: "#dashboard",
    go: "Open Command Center",
    icon: "M5 20V10M12 20V4M19 20v-8",
  },
  {
    title: "Built for Your Industry",
    body: "Example businesses below — clinic-first, with settings that adapt PIP to your practice.",
    href: "#industries",
    go: "See examples",
    icon: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  },
];

export function Features() {
  return (
    <section className="features" id="features" aria-label="What PIP does">
      <div className="wrap">
        <div className="feature-row">
          {FEATURES.map((f) => (
            <a className="feature-tile" href={f.href} key={f.title}>
              <span className="activity-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d={f.icon} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
              <span className="feature-go">{f.go} →</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
