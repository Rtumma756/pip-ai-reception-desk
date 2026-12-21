"use client";

/* ---------- Phase 7: completing the original concept flow ----------
   The depicted Callback step: PIP calls back at the agreed time.
   This module owns the callback scheduler (moved from app/demo.tsx,
   now capturing a purpose), the simulated outbound callback scene,
   the ticket timeline view, and the per-scenario purpose defaults.
   app/demo.tsx keeps the ticket store and decides what a completed
   callback means for the ticket — the same division as Phase 6
   (app/voice.tsx). See docs/PHASE7.md.

   Honest labelling throughout: every scene says "Simulated callback —
   no real call is placed". The spoken lines are fixed text, identical
   to the on-screen line (pre-recorded Kokoro audio, browser-TTS
   fallback on load failure only — demo.tsx speakLine); the dynamic
   ticket / purpose / slot details live on the scene card, because a
   recording cannot say an editable purpose exactly. */

import { useEffect, useRef, useState } from "react";

import {
  appendTimeline,
  deriveTimeline,
  fmtTicketTime,
  ticketBucket,
  torontoParts,
  torontoSlotLabel,
  torontoTime,
  type SavedTicket,
} from "./business";
import type { Choice, Turn } from "./demo";
import { TranscriptTurn, Waveform, type VoiceId } from "./panels";
import {
  fmtTalkSecs,
  isIOSDevice,
  matchSpeechToChoice,
  useVoiceCapture,
  type VoiceFinal,
} from "./voice";

/* ---------- callback scheduling (Phase 3, moved; purpose Phase 7) ----
   Today / tomorrow slots, generated from the real clock so the labels
   are always true dates (never a hard-coded weekday). Past slots for
   today are dropped; tomorrow's three always remain, so there is
   always something to pick. A scheduled ticket keeps its booked slot
   and moves to the Scheduled bucket. Times are Toronto time and say
   so (Phase 7, audit item 11). */
export type CallbackSlot = { id: string; label: string };

export function callbackSlots(now = new Date()): CallbackSlot[] {
  /* D-2: today/tomorrow and past-slot dropping are Toronto wall-clock
     decisions (America/Toronto via torontoParts), identical on a
     device set to any timezone. Slot wall times (10/14/16) never fall
     in a DST gap/overlap, so wall-clock comparison is exact. */
  const toronto = torontoParts(now);
  const torontoMinutes = toronto.hour * 60 + toronto.minute;
  const hours: { h: number; part: string }[] = [
    { h: 10, part: "morning" },
    { h: 14, part: "afternoon" },
    { h: 16, part: "afternoon" },
  ];
  const out: CallbackSlot[] = [];
  for (const offset of [0, 1]) {
    for (const { h, part } of hours) {
      if (offset === 0 && h * 60 <= torontoMinutes + 30) continue; // past / too soon (Toronto)
      out.push({
        id: `${offset === 0 ? "today" : "tomorrow"}-${h}`,
        label: torontoSlotLabel(now, offset, h, part),
      });
    }
  }
  return out;
}

/* Phase 7: a sensible purpose default per scenario (the GIF's
   "Purpose: confirm the approved slot"), editable before a time is
   picked. Message-taken tickets follow up on the message instead. */
export function defaultPurposeFor(scenarioName: string, outcome?: string): string {
  const message = outcome === "Message taken";
  if (scenarioName === "New-patient booking")
    return message ? "Follow up — book the first visit" : "Confirm the first visit";
  if (scenarioName === "Reschedule / cancel")
    return message
      ? "Follow up — change the appointment"
      : "Confirm the appointment change";
  return message
    ? "Follow up — rebook the missed appointment"
    : "Confirm the rebooked appointment";
}

/* Phase 3 scheduler + Phase 7 purpose field. Picking a time schedules
   the callback with the purpose as typed (blank falls back to the
   default — a purpose is always recorded, never invented later). */
export function CallbackScheduler({
  ticketId,
  onScheduled,
  scheduledLabel,
  scheduledPurpose,
  defaultPurpose,
}: {
  ticketId: string;
  onScheduled: (ticketId: string, slot: CallbackSlot, purpose: string) => void;
  scheduledLabel?: string | null;
  scheduledPurpose?: string | null;
  defaultPurpose: string;
}) {
  const slots = callbackSlots();
  const [purpose, setPurpose] = useState(scheduledPurpose ?? defaultPurpose);
  /* D-5: when staff approval writes the approved-slot purpose onto the
     ticket, the scheduler must pre-fill with it. Sync only while the
     field still shows the previous prop value — a purpose staff typed
     themselves is never overwritten. */
  const effectivePurpose = scheduledPurpose ?? defaultPurpose;
  const [prevEffective, setPrevEffective] = useState(effectivePurpose);
  if (effectivePurpose !== prevEffective) {
    setPrevEffective(effectivePurpose);
    if (purpose === prevEffective) setPurpose(effectivePurpose);
  }
  return (
    <div className="callback-scheduler" aria-label={`Schedule a callback for ticket ${ticketId}`}>
      <p className="callback-label">Schedule a callback</p>
      {scheduledLabel ? (
        <p className="callback-done" role="status">
          Callback scheduled — {torontoTime(scheduledLabel)}
          {scheduledPurpose ? ` · Purpose: ${scheduledPurpose}` : ""}
        </p>
      ) : null}
      <label className="field callback-purpose">
        <span>Callback purpose</span>
        <input
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          aria-label={`Callback purpose for ticket ${ticketId}`}
          placeholder={defaultPurpose}
          maxLength={300}
        />
      </label>
      <div className="callback-slots" role="group" aria-label="Choose a callback time">
        {slots.map((s) => (
          <button
            key={s.id}
            type="button"
            className="chip callback-chip"
            aria-pressed={scheduledLabel === s.label}
            onClick={() =>
              onScheduled(ticketId, s, purpose.trim() || defaultPurpose)
            }
          >
            {s.label} · Toronto time
          </button>
        ))}
      </div>
      <p className="callback-note">
        The ticket moves to Scheduled and shows the callback time (Toronto
        time) and purpose in the inbox. Then &ldquo;Simulate callback
        call&rdquo; runs PIP calling back — simulated, no real call.
      </p>
    </div>
  );
}

/* ---------- ticket timeline (Phase 7, audit item 15) ---------- */
export function TicketTimeline({ ticket }: { ticket: SavedTicket }) {
  const events = deriveTimeline(ticket);
  if (events.length === 0) return null;
  return (
    <div className="ticket-timeline" aria-label={`Timeline for ticket ${ticket.id}`}>
      <h5>Ticket timeline</h5>
      <ol className="timeline-list">
        {events.map((e, i) => (
          <li key={`${e.type}-${i}`} className="timeline-item">
            <span className="timeline-dot" aria-hidden="true" />
            <span className="timeline-main">
              <b>{e.label}</b>
              {e.detail ? <small>{e.detail}</small> : null}
            </span>
            <span className="timeline-at">{e.at ? fmtTicketTime(e.at) : "—"}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ---------- the simulated outbound callback call ---------- */

/* Only a Scheduled ticket with an agreed callback time can be called
   back. Cancelled tickets never offer it (terminal, Q4-1); neither
   does a ticket with no callback agreed — the scene is the callback
   that was scheduled, tied to its ticket. */
export function canSimulateCallback(t: SavedTicket): boolean {
  return !!t.callbackAt && ticketBucket(t.status) === "Scheduled";
}

/* A booked-slot ticket confirms its slot; a message ticket (declined,
   nothing booked) gets the follow-up scene that offers to book/help. */
export function isBookedTicket(t: SavedTicket): boolean {
  return !!t.slot && t.slot !== "—" && !t.slot.startsWith("Cancelled");
}

export type CallbackResultKind = "confirm" | "change" | "book" | "help";

export const CALLBACK_LINES: Record<
  string,
  { text: string; lineId: string }
> = {
  booked: {
    text: "Hi, this is Pip calling back as agreed. I'm calling to confirm your booked appointment — does that time still work for you?",
    lineId: "cb-booked",
  },
  message: {
    text: "Hi, this is Pip calling back as agreed about your message. Would you like me to book you in, or help with something else?",
    lineId: "cb-message",
  },
  confirm: {
    text: "Wonderful — you're all set. Thanks for confirming, and we'll see you then!",
    lineId: "cb-done-confirm",
  },
  change: {
    text: "No problem at all — I'll leave a note for the team to follow up with a different time. Thanks for letting me know.",
    lineId: "cb-done-change",
  },
  book: {
    text: "Wonderful — you're booked in for Thursday at 10:30 a.m. Thanks, and we'll see you then!",
    lineId: "cb-done-booked",
  },
  help: {
    text: "Of course — I'll leave a note on your ticket so the team can follow up with you directly. Thanks for letting me know.",
    lineId: "cb-done-help",
  },
};

export function callbackIntroFor(t: SavedTicket): { text: string; lineId: string } {
  return isBookedTicket(t) ? CALLBACK_LINES.booked : CALLBACK_LINES.message;
}

function callbackChoices(t: SavedTicket): Choice[] {
  if (isBookedTicket(t))
    return [
      {
        label: "Yes, that time still works",
        reply: "Yes, that time still works for me.",
        tag: "callback-confirm",
      },
      {
        label: "No, I need a different time",
        reply: "No — I need a different time, please.",
        tag: "callback-change",
      },
    ];
  return [
    {
      label: "Yes, book Thursday at 10:30 a.m.",
      reply: "Yes, please book me in for Thursday at 10:30 a.m.",
      tag: "callback-book",
    },
    {
      label: "I need help with something else",
      reply: "I need help with something else, please.",
      tag: "callback-help",
    },
  ];
}

const RESULT_FOR_TAG: Record<string, CallbackResultKind> = {
  "callback-confirm": "confirm",
  "callback-change": "change",
  "callback-book": "book",
  "callback-help": "help",
};

/* The outbound-call scene. Rendered below the demo frame (reachable
   from the inbox detail, the dashboard row, and the ended-call
   screen); demo.tsx scrolls it into view on launch and speaks the
   intro line from the launch click (a user gesture, so mobile
   browsers allow playback). Reply chips + voice input reuse the
   Phase 6 capture exactly: "You said:" lines, listening timer, talk
   time, 60 s cap, iOS push-to-talk. Completing hands the scene's
   turns to demo.tsx, which logs the outcome on the SAME ticket. */
export function CallbackScene({
  ticket,
  speaking,
  voiceId,
  onSpeak,
  onComplete,
  onAbandon,
  onClose,
}: {
  ticket: SavedTicket;
  speaking: boolean;
  voiceId: VoiceId;
  onSpeak: (text: string, lineId: string) => void;
  onComplete: (kind: CallbackResultKind, turns: Turn[]) => void;
  /* Ended before the caller confirmed: turns spoken so far are still
     filed on the ticket (nothing spoken is lost), status unchanged. */
  onAbandon: (turns: Turn[]) => void;
  onClose: () => void;
}) {
  const intro = callbackIntroFor(ticket);
  const choices = callbackChoices(ticket);
  const [stage, setStage] = useState<"intro" | "done">("intro");
  const [result, setResult] = useState<CallbackResultKind | null>(null);
  const [turns, setTurns] = useState<Turn[]>([{ who: "PIP", text: intro.text }]);
  const [elapsed, setElapsed] = useState(0);
  const doneRef = useRef(false);

  const voice = useVoiceCapture({
    onFinal: (f) => handleVoiceFinal(f),
    canRestart: () => stage === "intro",
    lang: voiceId === "warm-uk" ? "en-GB" : "en-US",
  });

  /* Scene call timer — runs while the callback is live. */
  useEffect(() => {
    if (stage !== "intro") return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  const finish = (c: Choice, voiceInput?: { heard: string; talkSecs: number }) => {
    if (doneRef.current) return;
    const kind = RESULT_FOR_TAG[c.tag ?? ""];
    if (!kind) return;
    doneRef.current = true;
    if (voice.listening) voice.stopListening("callback-choice");
    const closing = CALLBACK_LINES[kind];
    const newTurns: Turn[] = [
      ...turns,
      {
        who: ticket.caller,
        text: c.reply,
        ...(voiceInput
          ? {
              heard: voiceInput.heard,
              talkSecs: voiceInput.talkSecs,
              matched: true,
              matchedLabel: c.label,
            }
          : {}),
      },
      { who: "PIP", text: closing.text },
    ];
    setTurns(newTurns);
    setResult(kind);
    setStage("done");
    onSpeak(closing.text, closing.lineId);
    onComplete(kind, newTurns);
  };

  const appendUtterance = (text: string, secs: number, capped: boolean) => {
    setTurns((prev) => [
      ...prev,
      {
        who: ticket.caller,
        text,
        heard: text,
        talkSecs: secs,
        matched: false,
        ...(capped ? { capped: true } : {}),
      },
    ]);
  };

  const handleVoiceFinal = (f: VoiceFinal) => {
    if (stage !== "intro") return;
    if (f.capped) {
      appendUtterance(f.text, f.talkSecs, true);
      return;
    }
    const match = matchSpeechToChoice(f.text, choices);
    if (match) {
      voice.logDiag("match", `${f.text} -> ${match.label}`);
      voice.clearHeard();
      voice.stopListening("matched");
      finish(match, { heard: f.text, talkSecs: f.talkSecs });
    } else {
      voice.setVoiceError(
        `Heard "${f.text}" — that didn't match any reply. Try again, or tap a reply.`,
      );
      voice.logDiag("no-match", f.text);
      appendUtterance(f.text, f.talkSecs, false);
      if (isIOSDevice()) voice.stopListening("no-match-ios-end");
    }
  };

  const close = () => {
    if (voice.listening) voice.stopListening("callback-closed");
    /* Abandoned mid-scene with words spoken: file them on the ticket
       rather than losing them. A scene closed before the caller said
       anything writes nothing. */
    if (stage === "intro" && turns.some((t) => t.who !== "PIP")) onAbandon(turns);
    onClose();
  };

  const booked = isBookedTicket(ticket);
  return (
    <section
      className="callback-scene"
      id="callback-scene"
      aria-label={`Simulated callback call for ticket ${ticket.id}`}
    >
      <div className="callback-scene-head">
        <div>
          <p className="eyebrow">Outbound callback</p>
          <h3>
            PIP calls {ticket.caller} back — ticket {ticket.id}
          </h3>
          <p className="tickets-sub">
            Simulated callback — no real call is placed. Synthetic data only.
          </p>
        </div>
        <span className="state-pill">
          {stage === "done" ? "Callback completed" : "Connected"} ·{" "}
          {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
        </span>
      </div>

      <dl className="callback-card">
        <div className="ticket-row">
          <dt>Ticket</dt>
          <dd>
            {ticket.id} — {ticket.caller}
          </dd>
        </div>
        <div className="ticket-row">
          <dt>Callback agreed</dt>
          <dd>{torontoTime(ticket.callbackAt)}</dd>
        </div>
        {ticket.callbackPurpose ? (
          <div className="ticket-row">
            <dt>Purpose</dt>
            <dd>{ticket.callbackPurpose}</dd>
          </div>
        ) : null}
        <div className="ticket-row">
          <dt>{booked ? "Slot to confirm" : "Message"}</dt>
          <dd>{booked ? ticket.slot : ticket.need}</dd>
        </div>
        {ticket.caseReference ? (
          <div className="ticket-row">
            <dt>Case reference</dt>
            <dd>{ticket.caseReference}</dd>
          </div>
        ) : null}
      </dl>

      <Waveform speaking={speaking} />

      <p className="pip-line" aria-live="polite">
        <span className="pip-who">PIP · Callback</span>
        {stage === "done" && result ? CALLBACK_LINES[result].text : intro.text}
      </p>

      {stage === "intro" ? (
        <>
          <div className="voice-input" aria-label="Voice input — speak your reply">
            {voice.voiceSupported === false ? (
              <p className="voice-note" role="status">
                Voice input isn&rsquo;t available in this browser — tap a reply instead.
              </p>
            ) : (
              <>
                <button
                  type="button"
                  className={`mic-btn${voice.listening ? " listening" : ""}`}
                  aria-pressed={voice.listening}
                  onClick={voice.toggleMic}
                >
                  {voice.listening ? "Listening… tap to stop" : "Tap to speak"}
                </button>
                <span className="mic-hint">
                  {voice.listening ? (
                    <span
                      role="timer"
                      aria-label={`Listening, ${fmtTalkSecs(voice.talkSecs)} elapsed`}
                    >
                      Listening… {fmtTalkSecs(voice.talkSecs)}
                    </span>
                  ) : isIOSDevice() ? (
                    "Push-to-talk: one tap, one reply — say it like you'd tap it."
                  ) : (
                    "Speak a reply — e.g. “Yes, that time still works.”"
                  )}
                </span>
              </>
            )}
            {voice.heard && (
              <p className="heard" aria-live="polite">
                Heard: &ldquo;{voice.heard}&rdquo;
              </p>
            )}
            {voice.voiceError && (
              <p className="voice-error" role="status">
                {voice.voiceError}
              </p>
            )}
            {voice.diag.length > 0 && (
              <details className="voice-diag">
                <summary>Voice diagnostics ({voice.diag.length})</summary>
                <ul>
                  {voice.diag.slice(-8).map((d, i) => (
                    <li key={`${d.t}-${i}`}>
                      {new Date(d.t).toLocaleTimeString()} — {d.event}
                      {d.detail ? `: ${d.detail}` : ""}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>

          <div
            className="choices"
            role="group"
            aria-label={`Choose ${ticket.caller.split(" ")[0]}'s reply`}
          >
            <p className="choices-label">
              {ticket.caller.split(" ")[0]} replies — tap one to continue the
              callback:
            </p>
            {choices.map((c) => (
              <button key={c.label} type="button" className="chip" onClick={() => finish(c)}>
                {c.label}
              </button>
            ))}
          </div>
          <button type="button" className="ctl" onClick={close}>
            End simulated callback
          </button>
        </>
      ) : (
        <div className="outcome">
          <h3>Callback completed — logged on ticket {ticket.id}</h3>
          <p>
            {result === "confirm"
              ? `Appointment confirmed on the callback · ${ticket.slot} · Ticket ${ticket.id} resolved. The outcome stays with the original ticket.`
              : result === "book"
                ? `Booked on the callback · Thursday at 10:30 a.m. · Ticket ${ticket.id} resolved. The outcome stays with the original ticket.`
                : result === "help"
                  ? `Caller needs help with something else · Ticket ${ticket.id} stays Scheduled for team follow-up. The outcome stays with the original ticket.`
                  : `Caller asked for a different time · Ticket ${ticket.id} stays Scheduled for follow-up. The outcome stays with the original ticket.`}
          </p>
          <button type="button" className="btn btn-primary" onClick={close}>
            Done
          </button>
        </div>
      )}

      <div className="transcript" role="log" aria-label="Callback transcript so far">
        {turns.map((t, i) => (
          <TranscriptTurn key={i} turn={t} />
        ))}
      </div>
      <p className="demo-fineprint">
        Simulated callback — no real call is placed, synthetic data only.
      </p>
    </section>
  );
}

/* ---------- what a completed callback does to its ticket ----------
   Pure transforms (demo.tsx owns the store): the outcome is logged on
   the SAME ticket, the conversation joins its transcript, and the
   timeline records Callback completed + Outcome logged. Confirm/book
   resolve the ticket; a different-time request and asking for help
   keep it Scheduled for follow-up (Phase 8 fix: help on a declined/
   message ticket must not flip it to "Open — needs human" — spec
   docs/PHASE7.md §1; completion is still recorded). */
export function applyCallbackResult(
  prev: SavedTicket,
  kind: CallbackResultKind,
  turns: Turn[],
): SavedTicket {
  const now = new Date().toISOString();
  const outcome =
    kind === "confirm"
      ? `Callback completed — appointment confirmed (${prev.slot})`
      : kind === "book"
        ? "Callback completed — booked Thursday at 10:30 a.m."
        : kind === "help"
          ? "Callback completed — caller needs help; team follow-up scheduled"
          : "Callback completed — caller asked for a different time";
  return {
    ...prev,
    status:
      kind === "confirm" || kind === "book" ? "Resolved" : "Scheduled",
    slot: kind === "book" ? "Thursday at 10:30 a.m." : prev.slot,
    preferred: kind === "book" ? "Thursday at 10:30 a.m." : prev.preferred,
    callback:
      kind === "confirm" || kind === "book"
        ? "Callback completed — confirmed"
        : kind === "help"
          ? "Callback completed — team follow-up scheduled"
          : "Callback completed — different time requested",
    outcome,
    needsHuman:
      kind === "help" || kind === "change" ? prev.needsHuman : false,
    callbackCompletedAt: now,
    transcript: [...(prev.transcript ?? []), ...turns],
    timeline: appendTimeline(prev.timeline, [
      ...(kind === "book"
        ? [
            {
              type: "slot-booked",
              label: "Slot booked",
              detail: "Thursday at 10:30 a.m. (on the callback)",
              at: now,
            },
          ]
        : []),
      {
        type: "callback-completed",
        label: "Callback completed",
        detail: `${torontoTime(prev.callbackAt)}${prev.callbackPurpose ? ` · Purpose: ${prev.callbackPurpose}` : ""}`,
        at: now,
      },
      { type: "outcome", label: "Outcome logged", detail: outcome, at: now },
    ]),
  };
}

/* Ended before confirming: spoken turns are filed, status stays
   Scheduled, and the timeline says the callback was attempted. */
export function applyCallbackAbandon(prev: SavedTicket, turns: Turn[]): SavedTicket {
  return {
    ...prev,
    transcript: [...(prev.transcript ?? []), ...turns],
    timeline: appendTimeline(prev.timeline, [
      {
        type: "callback-attempted",
        label: "Callback attempted",
        detail: "Ended before the caller confirmed — still Scheduled",
        at: new Date().toISOString(),
      },
    ]),
  };
}
