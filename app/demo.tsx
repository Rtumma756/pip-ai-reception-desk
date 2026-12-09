"use client";

import { useEffect, useRef, useState } from "react";

/* Interactive demo — a SIMULATED incoming call. No real calls, no mic:
   PIP's lines are spoken from pre-recorded neural-voice audio files
   (Kokoro-82M, generated offline — free, Apache-2.0, no keys, no runtime
   model download; each line is a small MP3 fetched on demand). If a
   recording can't play, the browser's built-in text-to-speech
   (window.speechSynthesis — free, no keys) reads the line instead, and if
   that fails too the demo still works with text + waveform only. The
   waveform is a visual of the spoken reply, never microphone input.
   Maya Patel is synthetic demo data. See docs/VOICE-SMOOTHING.md for the
   voice comparison that picked this design. */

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

/* PIP's voice — three pre-recorded Kokoro-82M voice packs (see
   docs/VOICE-SMOOTHING.md for the comparison that picked them). The picker
   switches packs; the browser-voice fallback below matches the same
   accent (en-US / en-GB) and pace. */
type VoiceId = "warm-us" | "warm-uk" | "calm";

const VOICE_CHOICES: { id: VoiceId; label: string; hint: string }[] = [
  { id: "warm-us", label: "Warm US", hint: "Warm American voice" },
  { id: "warm-uk", label: "Warm UK", hint: "Warm British voice" },
  { id: "calm", label: "Calm", hint: "Soft, unhurried voice" },
];

/* Which recording plays for a beat. Beats 3–5 depend on the booked slot:
   b3-<slot id>, b4/b5-<wed|thu by day>. The spoken words are identical to
   the on-screen line; only pause punctuation differs (see the generator
   note in docs/VOICE-SMOOTHING.md). */
const lineIdFor = (beat: number, slot: Slot): string => {
  if (beat === 0) return "b0";
  if (beat === 1) return "b1";
  if (beat === 2) return "b2";
  if (beat === 3) return `b3-${slot.id}`;
  const day = slot.day === "Wednesday" ? "wed" : "thu";
  return beat === 4 ? `b4-${day}` : `b5-${day}`;
};

/* Voice picker — P8 mode control: names the selected voice, thumb-reach
   chips, same navy/teal treatment as the states strip. */
function VoicePicker({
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
  const [voiceId, setVoiceId] = useState<VoiceId>("warm-us");
  const timerRef = useRef<number | null>(null);
  /* One shared audio element for the pre-recorded lines. */
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const pipLine = started ? BEATS[beat].pip(slot) : "";

  /* Drive the hero mascot pill, the states strip and the flow strip live. */
  useEffect(() => {
    onStateChange(beat);
    onFlowStep(BEATS[beat].flow);
  }, [beat, onStateChange, onFlowStep]);

  /* Browser voices load ASYNCHRONOUSLY in Chrome: getVoices() returns []
     on first call and the list only arrives via the voiceschanged event.
     waitForVoices (below) handles that wait at speak time. */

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

  /* Stop the pre-recorded line, if one is playing. Detaches handlers
     first so a stopped line can't fire onended/onerror into a later one. */
  const stopAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.onended = null;
    audio.onerror = null;
    audio.onplaying = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  };

  /* Play one pre-recorded line. Resolves true once playback has actually
     started; false on any failure (missing file, decode error, play()
     rejected, or nothing playing after 3 s) so the caller can fall back
     to the browser voice. On timeout the element is stopped and unloaded
     first, so a late start can never double up with the fallback voice. */
  const tryAudioLine = (lineId: string, vid: VoiceId): Promise<boolean> => {
    return new Promise((resolve) => {
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        console.log(`[PIP demo] audio line ${lineId} (${vid}): ${ok ? "playing" : "failed — falling back"}`);
        resolve(ok);
      };
      /* 5 s to first audio is generous for a ~30 KB file on a real
         network, but a shorter window falsely declares the recording dead
         on a slow/flaky connection (seen live through a proxy: a line
         that simply started late). The waveform animates while waiting,
         and the honest fallback still engages right after. */
      const timer = window.setTimeout(() => {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        done(false);
      }, 5000);
      audio.onended = () => setSpeaking(false);
      audio.onerror = () => done(false);
      /* NOTE: 'playing', not 'play'. The 'play' event fires the moment
         play() un-pauses the element — even when the file then fails to
         load and nothing is ever heard. 'playing' fires only once audio
         is actually rendering, so it is the honest signal. (Caught by
         the fallback probe: with 'play', a blocked MP3 reported
         "playing" and the honest fallback never engaged.) */
      audio.onplaying = () => {
        setVoiceUnavailable(false);
        done(true);
      };
      audio.src = `/voices/${vid}/${lineId}.mp3`;
      audio.load();
      const p = audio.play();
      if (p) p.catch(() => done(false));
    });
  };

  /* Best browser voice for the chosen accent (fallback path only).
     Prefers the premium / enhanced / natural system voices — on iOS
     Safari these are the "(Enhanced)" / "(Premium)" variants, which
     sound far less robotic than the compact defaults — in the matching
     locale, then any voice in that locale, then any English voice. */
  const pickSynthVoice = (
    voices: SpeechSynthesisVoice[],
    vid: VoiceId,
  ): SpeechSynthesisVoice | undefined => {
    const wantGb = vid === "warm-uk";
    const lang = wantGb ? "en-GB" : "en-US";
    const natural = /premium|enhanced|natural|neural/i;
    const score = (v: SpeechSynthesisVoice) => {
      let s = 0;
      if (v.lang === lang) s += 4;
      else if (v.lang?.startsWith("en")) s += 2;
      if (natural.test(v.name)) s += 3;
      return s;
    };
    return [...voices].sort((a, b) => score(b) - score(a))[0];
  };

  /* Speak PIP's line: pre-recorded neural audio first, browser TTS as the
     fallback. Called from user gestures (Answer, choice taps, Play, voice
     change) so mobile browsers allow playback. Falls back to a timed
     waveform when neither voice works — and says so on screen, so the
     waveform is never silently fake. vid defaults to the current picker
     choice; changeVoice passes the new one explicitly because state
     hasn't re-rendered yet inside its click handler. */
  const speakLine = async (text: string, lineId: string, vid: VoiceId = voiceId) => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    stopAudio();
    const est = Math.max(1800, text.split(/\s+/).length * 420);
    const timedFallback = () => {
      setSpeaking(true);
      timerRef.current = window.setTimeout(() => setSpeaking(false), est);
    };
    setSpeaking(true);
    /* Primary voice: the pre-recorded line for this voice pack. */
    const audioOk = await tryAudioLine(lineId, vid);
    if (audioOk) {
      // Safety net: if onended never fires, stop the waveform anyway.
      timerRef.current = window.setTimeout(() => setSpeaking(false), est + 8000);
      return;
    }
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
    /* Pick the most natural voice for the chosen accent instead of the
       first en-US voice (which is usually a compact, robotic default). */
    const voice = pickSynthVoice(voices, vid);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = vid === "warm-uk" ? "en-GB" : "en-US";
    /* Per-voice pace for the fallback: Calm is slower and lower, Warm is
       near-natural pace with a slight lift. */
    u.rate = vid === "calm" ? 0.92 : 0.98;
    u.pitch = vid === "calm" ? 0.95 : 1.05;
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
    stopAudio();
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
      audioRef.current?.pause();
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
    if (voiceOn) speakLine(BEATS[0].pip(SLOTS[0]), "b0");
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
    if (pipTurn && voiceOn && !paused) speakLine(pipTurn.text, lineIdFor(next, nextSlot));
  };

  const togglePause = () => {
    if (paused) {
      setPaused(false);
      if (voiceOn) speakLine(pipLine, lineIdFor(beat, slot));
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
      if (!paused) speakLine(pipLine, lineIdFor(beat, slot));
    }
  };

  /* Switching voice re-speaks the current line in the new voice when the
     call is live and voice is on — the picker is a mode control, and the
     new voice should be heard immediately, not on the next beat. The new
     id is passed explicitly: setVoiceId hasn't re-rendered yet inside
     this handler, so speakLine's default would still be the old voice. */
  const changeVoice = (id: VoiceId) => {
    setVoiceId(id);
    if (started && voiceOn && !paused) speakLine(pipLine, lineIdFor(beat, slot), id);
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
            <VoicePicker voiceId={voiceId} onChange={changeVoice} centered />
            <div className="incoming-actions">
              <button type="button" className="btn btn-primary" onClick={start}>
                Answer the call
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setDeclined(true)}>
                Decline
              </button>
            </div>
            <p className="demo-fineprint">
              Simulated demo — no real calls, synthetic data only. PIP speaks
              with a natural pre-recorded voice; no microphone is used. If the
              recording can&rsquo;t play, your browser&rsquo;s built-in voice
              reads the line instead.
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

            <VoicePicker voiceId={voiceId} onChange={changeVoice} />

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
