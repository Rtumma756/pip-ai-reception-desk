"use client";

import { useEffect, useRef, useState } from "react";

/* Interactive demo — a SIMULATED incoming call. No real calls, no mic:
   PIP's lines are spoken with the browser's built-in text-to-speech
   (window.speechSynthesis — free, no keys) and the waveform is a visual of
   the spoken reply driven by utterance timing, never microphone input.
   If speechSynthesis is unavailable, the demo still works with text +
   waveform only. Maya Patel is synthetic demo data. */

const TICKET_ID = "PIP-1001";

const STATE_NAMES = ["Warm", "Empathetic", "Curious", "Calm", "Reassuring", "Delighted"] as const;

const SLOTS = [
  { id: "thu-am", label: "Thursday at 10:30 a.m.", day: "Thursday" },
  { id: "thu-pm", label: "Thursday at 2:00 p.m.", day: "Thursday" },
  { id: "wed-am", label: "Wednesday at 9:15 a.m.", day: "Wednesday" },
] as const;

type Slot = (typeof SLOTS)[number];

type Choice = { label: string; reply: string; slotId?: Slot["id"] };

type Beat = {
  flow: number; // index into the six-step flow strip
  pip: (slot: Slot) => string;
  maya: Choice[];
};

/* The six beats move PIP through its six states in order. */
const BEATS: Beat[] = [
  {
    flow: 0,
    pip: () => "Hi, this is Pip, your AI receptionist. How can I help today?",
    maya: [
      { label: "I missed my appointment", reply: "Hi — I missed my appointment today." },
      { label: "I need to rebook", reply: "Hello, I need to rebook my appointment." },
    ],
  },
  {
    flow: 1,
    pip: () =>
      "I'm so sorry you missed your appointment — let's get you rebooked. Can I take your name?",
    maya: [
      { label: "Maya Patel", reply: "Maya Patel." },
      { label: "It's Maya Patel", reply: "It's Maya Patel — M-A-Y-A." },
    ],
  },
  {
    flow: 2,
    pip: () => "Thanks, Maya. What time works best for you this week — morning or afternoon?",
    maya: [
      { label: "Thursday morning works", reply: "Thursday morning works for me.", slotId: "thu-am" },
      { label: "Thursday afternoon", reply: "Thursday afternoon would be good.", slotId: "thu-pm" },
      { label: "I need something sooner", reply: "I need something sooner, if you have it.", slotId: "wed-am" },
    ],
  },
  {
    flow: 3,
    pip: (slot) => `Let me confirm that for you — ${slot.label} — does that work?`,
    maya: [
      { label: "Yes, that's perfect", reply: "Yes, that's perfect." },
      { label: "Yes — please book it", reply: "Yes — please book it." },
    ],
  },
  {
    flow: 4,
    pip: (slot) =>
      `You're all set. I'll send a confirmation and a reminder the day before your ${slot.day} appointment.`,
    maya: [
      { label: "Thank you!", reply: "Thank you!" },
      { label: "Great, thanks so much", reply: "Great, thanks so much." },
    ],
  },
  {
    flow: 5,
    pip: (slot) => `Wonderful — see you ${slot.day}!`,
    maya: [],
  },
];

/* Fixed bar heights for the waveform — a visual of PIP's spoken reply. */
const BARS = [
  0.5, 0.9, 0.35, 1, 0.6, 0.8, 0.4, 0.95, 0.55, 0.75, 0.3, 1, 0.65, 0.85, 0.45, 0.7, 0.95,
  0.5, 0.8, 0.35, 0.9, 0.6, 1, 0.4,
];

type Turn = { who: "PIP" | "Maya"; text: string };

function fmtElapsed(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

type TicketRows = {
  status: string;
  caller: string;
  need: string;
  preferred: string;
  slot: string;
  callback: string;
  outcome: string;
};

/* Live ticket panel — every step references PIP-1001. Shared by the live
   call view and the declined-call (message taken) view. */
function TicketPanel({ rows }: { rows: TicketRows }) {
  return (
    <aside className="ticket-panel" aria-label={`Ticket ${TICKET_ID}`}>
      <div className="ticket-head">
        <strong>Ticket {TICKET_ID}</strong>
        <span className="ticket-status">{rows.status}</span>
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
        <div className="ticket-row">
          <dt>Outcome</dt>
          <dd>{rows.outcome}</dd>
        </div>
      </dl>
      <p className="ticket-note">
        Intake, schedule, callback and outcome — all filed on the same ticket. Nothing
        falls through the cracks.
      </p>
    </aside>
  );
}

export default function DemoCall({
  onStateChange,
  onFlowStep,
}: {
  onStateChange: (i: number) => void;
  onFlowStep: (i: number) => void;
}) {
  const [started, setStarted] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [beat, setBeat] = useState(0);
  const [slot, setSlot] = useState<Slot>(SLOTS[0]);
  const [preferred, setPreferred] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<Turn[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  /* Honest voice state: true only when a speak was attempted but the browser
     could not actually produce speech (no voices, utterance error, or the
     utterance never started). Shown in the demo so a silent waveform is
     never mistaken for audible speech. */
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const timerRef = useRef<number | null>(null);
  /* Voices load ASYNCHRONOUSLY in Chrome: getVoices() returns [] on first
     call and the list only arrives via the voiceschanged event. Priming at
     mount (below) keeps the loaded list here so speakLine never decides
     "no voices" on a first-call empty list. */
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  const pipLine = started ? BEATS[beat].pip(slot) : "";

  /* Drive the hero mascot pill, the states strip and the flow strip live. */
  useEffect(() => {
    onStateChange(beat);
    onFlowStep(BEATS[beat].flow);
  }, [beat, onStateChange, onFlowStep]);

  /* Prime voices at mount: Chrome loads them asynchronously, so
     getVoices() is empty until voiceschanged fires. Listen for it and keep
     the loaded list in voicesRef for speakLine to use. */
  useEffect(() => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    if (!synth) return;
    const load = () => {
      const v = synth.getVoices();
      if (v.length > 0) voicesRef.current = v;
    };
    load();
    synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, []);

  /* Wait (bounded) for voices to arrive, for the case where speakLine runs
     before the primed list is ready. Resolves true when voices are present. */
  const waitForVoices = (synth: SpeechSynthesis, ms = 1500): Promise<boolean> => {
    if (synth.getVoices().length > 0) return Promise.resolve(true);
    return new Promise((resolve) => {
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        synth.removeEventListener("voiceschanged", onChange);
        resolve(ok);
      };
      const timer = window.setTimeout(() => finish(synth.getVoices().length > 0), ms);
      const onChange = () => {
        if (synth.getVoices().length > 0) finish(true);
      };
      synth.addEventListener("voiceschanged", onChange);
    });
  };

  /* Speak PIP's line with browser TTS. Called from user gestures (Answer,
     choice taps, Play) so mobile browsers allow it. Falls back to a timed
     waveform when speechSynthesis is unavailable — and says so on screen,
     so the waveform is never silently fake. */
  const speakLine = async (text: string) => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const est = Math.max(1800, text.split(/\s+/).length * 420);
    const timedFallback = () => {
      setSpeaking(true);
      timerRef.current = window.setTimeout(() => setSpeaking(false), est);
    };
    if (!synth) {
      setVoiceUnavailable(true);
      timedFallback();
      return;
    }
    /* Avoid the Chrome cancel-then-speak race: only cancel when something
       is actually speaking or pending, and yield a tick before speaking so
       the cancel settles instead of swallowing the new utterance. */
    if (synth.speaking || synth.pending) {
      synth.cancel();
      await new Promise((r) => window.setTimeout(r, 50));
    }
    /* Voices may still be loading on first speak — wait for them (bounded)
       instead of deciding "no voices" on an empty first call. */
    const haveVoices = await waitForVoices(synth);
    if (!haveVoices) {
      console.warn("[PIP demo] speechSynthesis: no voices available — text + waveform only");
      setVoiceUnavailable(true);
      timedFallback();
      return;
    }
    const voices = synth.getVoices();
    voicesRef.current = voices;
    /* Pick an explicit English voice instead of relying on the default. */
    const voice =
      voices.find((v) => v.lang === "en-US") ??
      voices.find((v) => v.lang?.startsWith("en")) ??
      voices[0];
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    /* Setting .voice validates the object in some browsers — never let a
       rejected voice kill the utterance; fall back to the default voice. */
    try {
      if (voice) u.voice = voice;
    } catch (e) {
      console.warn("[PIP demo] could not set voice, using default:", e);
    }
    let started = false;
    let startTimer: number | null = null;
    u.onstart = () => {
      started = true;
      setVoiceUnavailable(false);
      if (startTimer !== null) {
        window.clearTimeout(startTimer);
        startTimer = null;
      }
    };
    u.onend = () => setSpeaking(false);
    u.onerror = (e) => {
      console.error("[PIP demo] speechSynthesis error:", e.error);
      setVoiceUnavailable(true);
      setSpeaking(false);
      timedFallback();
    };
    setSpeaking(true);
    synth.speak(u);
    /* If the utterance never starts (Chrome sometimes swallows it), fall
       back to the timed waveform and say so — never a silent waveform. */
    startTimer = window.setTimeout(() => {
      if (!started) {
        console.warn("[PIP demo] speechSynthesis: utterance never started — text + waveform only");
        setVoiceUnavailable(true);
        setSpeaking(false);
        timedFallback();
      }
    }, 2500);
    // Safety net: if onend never fires, stop the waveform anyway.
    timerRef.current = window.setTimeout(() => setSpeaking(false), est + 4000);
  };

  const stopSpeech = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (typeof window !== "undefined") {
      const synth = window.speechSynthesis;
      if (synth && (synth.speaking || synth.pending)) synth.cancel();
    }
    setSpeaking(false);
  };

  /* Stop any in-flight speech when the demo unmounts. */
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  /* Call timer — runs while the call is live. */
  useEffect(() => {
    if (!started || beat >= 5) return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, beat]);

  const start = () => {
    setTranscript([{ who: "PIP", text: BEATS[0].pip(SLOTS[0]) }]);
    setBeat(0);
    /* D-2: setBeat(0) is a no-op when beat is already 0, so the effect
       above would not re-fire and the hero pill / states strip would keep
       a previously clicked mood at call start. Sync them explicitly. */
    onStateChange(0);
    onFlowStep(BEATS[0].flow);
    setSlot(SLOTS[0]);
    setPreferred(null);
    setPaused(false);
    setDeclined(false);
    setElapsed(0);
    setStarted(true);
    if (voiceOn) speakLine(BEATS[0].pip(SLOTS[0]));
  };

  const choose = (c: Choice) => {
    const nextSlot = c.slotId ? SLOTS.find((s) => s.id === c.slotId) ?? slot : slot;
    if (c.slotId) {
      setSlot(nextSlot);
      setPreferred(c.label);
    }
    const next = Math.min(beat + 1, BEATS.length - 1);
    const pipTurn: Turn | null =
      next > beat ? { who: "PIP", text: BEATS[next].pip(nextSlot) } : null;
    setTranscript((t) => [...t, { who: "Maya", text: c.reply }, ...(pipTurn ? [pipTurn] : [])]);
    setBeat(next);
    if (pipTurn && voiceOn && !paused) speakLine(pipTurn.text);
  };

  const togglePause = () => {
    if (paused) {
      setPaused(false);
      if (voiceOn) speakLine(pipLine);
    } else {
      setPaused(true);
      stopSpeech();
    }
  };

  const toggleVoice = () => {
    if (voiceOn) {
      setVoiceOn(false);
      stopSpeech();
    } else {
      setVoiceOn(true);
      if (!paused) speakLine(pipLine);
    }
  };

  const ticket: TicketRows = {
    status: !started
      ? "Waiting for call"
      : beat === 0
        ? "Call in progress"
        : beat === 1
          ? "Call in progress — intake"
          : beat === 2
            ? "Open — ticket created"
            : beat === 3
              ? "Scheduled"
              : beat === 4
                ? "Callback logged"
                : "Resolved",
    caller: beat >= 2 ? "Maya Patel" : "—",
    need: beat >= 1 ? "Rebook missed appointment" : "—",
    preferred: preferred ?? "—",
    slot: beat >= 3 ? slot.label : "—",
    callback: beat >= 4 ? "Confirmation sent · Reminder day before" : "—",
    outcome: beat >= 5 ? `Confirmed — see you ${slot.day}` : "—",
  };

  /* Decline takes a message and opens the ticket: the caller is not lost,
     PIP files the message on PIP-1001 and a callback is pending. */
  const declinedTicket: TicketRows = {
    status: "Open — message taken",
    caller: "Maya Patel",
    need: "Rebook missed appointment",
    preferred: "—",
    slot: "—",
    callback: "Message taken — callback pending",
    outcome: "Message taken",
  };

  return (
    <div className="demo-frame" aria-label="Interactive demo: simulated incoming call">
      <div className="demo-bar">
        <span className="demo-live">
          <i aria-hidden="true" /> INTERACTIVE DEMO
        </span>
        <span>Simulated — no real calls, synthetic data only</span>
      </div>

      {!started ? (
        declined ? (
          <div className="demo-grid">
            <div className="call-panel">
              <div className="outcome">
                <h3>Message taken — ticket {TICKET_ID} is open</h3>
                <p>
                  PIP took a message — Maya Patel called about a missed appointment and
                  wants to rebook. PIP will call back.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setDeclined(false)}
                >
                  Back to incoming call
                </button>
              </div>
              <p className="demo-fineprint">
                Simulated demo — no real calls, synthetic data only.
              </p>
            </div>
            <TicketPanel rows={declinedTicket} />
          </div>
        ) : (
          <div className="incoming">
            <div className="incoming-avatar" aria-hidden="true">
              MP
            </div>
            <p className="incoming-label">Incoming call</p>
            <h3>Maya Patel</h3>
            <p className="incoming-sub">Missed appointment · Wants to rebook</p>
            <div className="incoming-actions">
              <button type="button" className="btn btn-primary" onClick={start}>
                Answer the call
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setDeclined(true)}>
                Decline
              </button>
            </div>
            <p className="demo-fineprint">
              Simulated demo — no real calls, synthetic data only. PIP speaks with your
              browser’s built-in voice; no microphone is used.
            </p>
          </div>
        )
      ) : (
        <div className="demo-grid">
          {/* ---------- call panel ---------- */}
          <div className="call-panel">
            <div className="call-head">
              <div className="caller">
                <span className="caller-avatar" aria-hidden="true">
                  MP
                </span>
                <div>
                  <strong>Maya Patel</strong>
                  <span>
                    {beat >= 5 ? "Call ended" : "On the call"} · {fmtElapsed(elapsed)}
                  </span>
                </div>
              </div>
              <span className="state-pill">{STATE_NAMES[beat]}</span>
            </div>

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

            <p className="pip-line" aria-live="polite">
              <span className="pip-who">PIP · {STATE_NAMES[beat]}</span>
              {pipLine}
            </p>

            {voiceUnavailable && (
              <p className="voice-note" role="status">
                Voice unavailable in this browser — showing text + waveform.
              </p>
            )}

            {beat < 5 ? (
              <div className="choices" role="group" aria-label="Choose Maya's reply">
                <p className="choices-label">Maya replies — tap one to continue the call:</p>
                {BEATS[beat].maya.map((c) => (
                  <button key={c.label} type="button" className="chip" onClick={() => choose(c)}>
                    {c.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="outcome">
                <h3>You’re all set — see you {slot.day}!</h3>
                <p>
                  Confirmation sent · Reminder scheduled for the day before · Ticket {TICKET_ID}{" "}
                  resolved. Every step of this call is filed on the same ticket.
                </p>
                <button type="button" className="btn btn-primary" onClick={start}>
                  Run it again
                </button>
              </div>
            )}

            <div className="call-controls">
              <button
                type="button"
                className="ctl"
                onClick={togglePause}
                aria-pressed={paused}
              >
                {paused ? "Play voice" : "Pause voice"}
              </button>
              <button
                type="button"
                className="ctl"
                onClick={toggleVoice}
                aria-pressed={voiceOn}
              >
                {voiceOn ? "Voice on" : "Voice muted"}
              </button>
              <button type="button" className="ctl" onClick={start}>
                Replay call
              </button>
            </div>

            <div className="transcript" role="log" aria-label="Call transcript so far">
              {transcript.map((t, i) => (
                <p key={i} className={t.who === "PIP" ? "t-pip" : "t-maya"}>
                  <b>{t.who}:</b> {t.text}
                </p>
              ))}
            </div>
          </div>

          {/* ---------- live ticket panel ---------- */}
          <TicketPanel rows={ticket} />
        </div>
      )}
    </div>
  );
}
