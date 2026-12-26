"use client";

import { useEffect, useRef, useState } from "react";

import type { Turn } from "./demo";
import { cleanList, cleanRecord, noteIgnored } from "./store-guard";
import { storageGet, storageSet } from "../lib/data-env.mjs";

/* ---------- Phase 6: caller voice capture (split from app/demo.tsx) ----------
   Everything about the caller's voice input lives here — the recognition
   lifecycle as a useVoiceCapture hook, the fuzzy matcher, the on-device
   diagnostics, and the talk-time helpers. app/demo.tsx keeps the call
   flow and decides what a final result means (match -> choose,
   no-match -> save + invite a retry, capped -> save); this module only
   runs recognition and reports what it heard. The split is
   behaviour-neutral: the matcher, iOS push-to-talk, desktop
   auto-restart, watchdog, priming, and error wording are the same code
   moved, not rewritten (see docs/PHASE6.md).

   iOS Safari rules (see ~/AGENTS.md, Dec 1 voice findings — they govern
   every voice build): iOS ignores `continuous` and only allows
   recognition.start() from a user gesture, so iOS is push-to-talk (one
   tap = one utterance, results accumulate); a timer auto-restart is
   refused with `not-allowed` and must NEVER be reported as a blocked
   mic. Desktop keeps continuous + auto-restart. The mic is primed with
   getUserMedia before start() (iOS 18 grant-abort), and a 15 s watchdog
   covers the silent hang after audio playback (WebKit bug 321436):
   recognition that hears nothing for 15 s is aborted with a plain
   timeout message, never a silent stuck button. The button is never
   silently reset — its label always says what it will do next.

   Phase 6 adds, on top of that lifecycle: a live per-utterance timer
   (talkSecs, ticking while listening, reset per utterance), a
   per-utterance duration measured from recognition start to the final
   result, and a 60 s auto-stop cap — the captured text is still saved,
   never eaten by the cap. */

export const VOICE_CAP_SECS = 60;

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult:
    | ((e: {
        results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }>;
      }) => void)
    | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

export const isIOSDevice = (): boolean => {
  if (typeof navigator === "undefined") return false;
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
};

export { matchSpeechToChoice } from "./matcher";

/* ---------- On-device voice diagnostics ----------
   Every recognition event is appended to localStorage
   (`pip-voice-diag-v1`, last 100 events) so a failure on a real phone
   leaves evidence even though nothing is sent anywhere. Shown in the
   call panel under "Voice diagnostics". Phase 6: `result-final` records
   the utterance duration, and `cap-60s` records the auto-stop. */
export const DIAG_KEY = "pip-voice-diag-v1";
export type DiagEvent = { t: string; event: string; detail: string };

export function loadDiag(): DiagEvent[] {
  try {
    const raw = storageGet(DIAG_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    /* D-C1: drop incomplete diagnostic entries, keep valid ones. */
    const list = cleanList<DiagEvent>(parsed, (x) =>
      cleanRecord<DiagEvent>(x, ["t", "event", "detail"]));
    noteIgnored("the voice diagnostics store", parsed.length - list.length);
    return list;
  } catch {
    return [];
  }
}

export function logVoiceDiag(event: string, detail = ""): DiagEvent[] {
  try {
    const list = loadDiag();
    list.push({ t: new Date().toISOString(), event, detail: detail.slice(0, 200) });
    while (list.length > 100) list.shift();
    storageSet(DIAG_KEY, JSON.stringify(list));
    return list;
  } catch {
    return [];
  }
}

/* ---------- Phase 6: talk time ----------
   A "voice turn" is a transcript turn with a `heard` field — one per
   captured utterance (matched or not). Talk time is derived from the
   transcript, never a second ledger, so the live panel, the inbox
   detail, the dashboard history, and the export all read the same
   record. */
export function fmtTalkSecs(secs: number): string {
  const s = Math.max(0, Math.round(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export type CallerUtterance = {
  text: string;
  talkSecs: number;
  matched: boolean;
  matchedLabel?: string;
  capped?: boolean;
};

export function callerUtterances(turns: Turn[]): CallerUtterance[] {
  return turns
    .filter((t) => t.heard !== undefined)
    .map((t) => ({
      text: t.heard ?? t.text,
      talkSecs: t.talkSecs ?? 0,
      matched: t.matched ?? false,
      matchedLabel: t.matchedLabel,
      capped: t.capped,
    }));
}

export function hasVoiceTurns(turns: Turn[]): boolean {
  return turns.some((t) => t.heard !== undefined);
}

export function talkTimeSecs(turns: Turn[]): number {
  return callerUtterances(turns).reduce((sum, u) => sum + (u.talkSecs ?? 0), 0);
}

/* ---------- Recognition lifecycle ----------
   One final result reported to the demo. `capped` means the 60 s
   auto-stop fired: the text is what was heard so far and must be saved,
   never matched — a long monologue is confirmed, not guessed at. */
export type VoiceFinal = { text: string; talkSecs: number; capped?: boolean };

export function useVoiceCapture(opts: {
  onFinal: (f: VoiceFinal) => void;
  /* Desktop auto-restart guard: the call must still be live. Read at
     the moment onend fires, so it always sees the current call state. */
  canRestart: () => boolean;
  /* Recognition language for the current PIP voice pack. */
  lang: string;
}) {
  /* The latest opts, after every render — recognition callbacks fire
     long after the render that created them, so they must never close
     over a stale call state. Assigned in an effect, not during render
     (react-hooks/refs forbids ref writes in the render body). */
  const cbRef = useRef(opts);
  useEffect(() => {
    cbRef.current = opts;
  });

  /* voiceSupported / diag are initialised lazily (not set in an effect):
     the support check reads window only, and loadDiag() is guarded by
     its own try/catch, so server prerender safely yields null / []. */
  const [voiceSupported] = useState<boolean | null>(
    () =>
      typeof window !== "undefined" &&
      !!(window.SpeechRecognition || window.webkitSpeechRecognition),
  );
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [diag, setDiag] = useState<DiagEvent[]>(() => loadDiag());
  /* Phase 6: live per-utterance timer — seconds since this utterance's
     recognition started, ticking while listening, reset per utterance. */
  const [talkSecs, setTalkSecs] = useState(0);

  const recogRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);
  /* wantListening = the desktop auto-restart intent. iOS never sets it:
     push-to-talk ends on result/end and only a fresh user tap restarts. */
  const wantListeningRef = useRef(false);
  const heardAnyRef = useRef(false);
  const heardRef = useRef("");
  const watchdogRef = useRef<number | null>(null);
  const capRef = useRef<number | null>(null);
  const talkTimerRef = useRef<number | null>(null);
  const sessionStartRef = useRef<number | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  const logDiag = (event: string, detail = "") => {
    setDiag(logVoiceDiag(event, detail));
  };

  const clearWatchdog = () => {
    if (watchdogRef.current !== null) {
      window.clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
  };

  const clearCap = () => {
    if (capRef.current !== null) {
      window.clearTimeout(capRef.current);
      capRef.current = null;
    }
  };

  const stopTalkTimer = () => {
    if (talkTimerRef.current !== null) {
      window.clearInterval(talkTimerRef.current);
      talkTimerRef.current = null;
    }
  };

  /* All three utterance timers at once, plus the displayed count back
     to zero — used whenever a session ends for any reason. */
  const clearAllTimers = () => {
    clearWatchdog();
    clearCap();
    stopTalkTimer();
    setTalkSecs(0);
  };

  const stopMicStream = () => {
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
  };

  /* Stop recognition and leave the button in an explicit, honest state:
     the label returns to "Tap to speak" and any error message stays
     visible until the next attempt — never a silent reset. */
  const stopListening = (reason: string) => {
    wantListeningRef.current = false;
    clearAllTimers();
    const recog = recogRef.current;
    recogRef.current = null;
    if (recog) {
      try {
        recog.onresult = null;
        recog.onend = null;
        recog.onerror = null;
        recog.abort();
      } catch {
        /* Already ended — nothing to stop. */
      }
    }
    stopMicStream();
    setListening(false);
    logDiag("stop", reason);
  };

  /* Per-utterance clock: the live timer, the wall-clock start for the
     duration, and the 60 s cap — all reset together per utterance, so a
     long desktop session never carries one utterance's clock into the
     next. The cap saves what was heard so far (via onFinal with
     capped: true) instead of dropping it. */
  const armUtteranceClock = (recog: InstanceType<SpeechRecognitionCtor>) => {
    sessionStartRef.current = Date.now();
    setTalkSecs(0);
    stopTalkTimer();
    talkTimerRef.current = window.setInterval(() => setTalkSecs((s) => s + 1), 1000);
    clearCap();
    capRef.current = window.setTimeout(() => {
      if (recogRef.current !== recog) return;
      const text = heardRef.current.trim();
      stopListening("cap-60s");
      logDiag("cap-60s", text ? `saved "${text.slice(0, 80)}"` : "no text captured");
      setVoiceError("That's a long message — I've got it, let me confirm what I heard.");
      if (text) cbRef.current.onFinal({ text, talkSecs: VOICE_CAP_SECS, capped: true });
    }, VOICE_CAP_SECS * 1000);
  };

  const mapVoiceError = (code: string): string => {
    switch (code) {
      case "not-allowed":
      case "service-not-allowed":
        return "Microphone is blocked — allow microphone access in your browser's site settings, then tap the mic again.";
      case "network":
        return "No connection — check Wi-Fi or mobile data, then try again.";
      case "no-speech":
        return "Didn't catch that — try again, or tap a reply.";
      case "audio-capture":
        return "No microphone found on this device — tap a reply instead.";
      case "aborted":
        return "";
      default:
        return "Voice input didn't work — tap a reply instead, or tap the mic to try again.";
    }
  };

  /* One recognition session. Runs only from the mic button's user
     gesture (toggleMic) or from the DESKTOP auto-restart in onend —
     never from a timer on iOS, where a timer-started recognition is
     refused with not-allowed. Split from the toggle so the restart
     can't trip over the toggle's "already listening → stop" check
     (that bug used to stop desktop listening after the first
     utterance instead of restarting it). */
  const startSession = async () => {
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceError("Voice input isn't available in this browser — tap a reply instead.");
      logDiag("unsupported", navigator.userAgent);
      return;
    }
    if (recogRef.current) return; // a session is already live
    setVoiceError(null);
    setHeard("");
    heardRef.current = "";
    logDiag("start-attempt", isIOSDevice() ? "ios-push-to-talk" : "desktop-continuous");
    /* Prime the mic with getUserMedia before start() (iOS 18
       grant-abort): the permission grant must exist before
       recognition starts. The stream itself is stopped right away —
       recognition opens the mic itself; the prime is only the grant. */
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch (e) {
      const name = e instanceof Error ? e.name : "NotAllowedError";
      const msg =
        name === "NotAllowedError" || name === "SecurityError"
          ? "Microphone is blocked — allow microphone access in your browser's site settings, then tap the mic again."
          : name === "NotFoundError"
            ? "No microphone found on this device — tap a reply instead."
            : "Couldn't open the microphone — tap a reply instead, or tap the mic to try again.";
      setVoiceError(msg);
      logDiag("mic-prime-failed", name);
      return;
    }
    const recog = new Ctor();
    recogRef.current = recog;
    recog.lang = cbRef.current.lang;
    recog.interimResults = true;
    recog.continuous = !isIOSDevice(); // iOS ignores continuous anyway
    recog.maxAlternatives = 1;
    heardAnyRef.current = false;
    wantListeningRef.current = !isIOSDevice();
    setListening(true);
    /* 15 s watchdog (WebKit bug 321436 silent hang after audio
       playback): recognition that hears nothing for 15 s is aborted
       with a plain timeout message — never a stuck Listening button. */
    clearWatchdog();
    watchdogRef.current = window.setTimeout(() => {
      if (!heardAnyRef.current && recogRef.current === recog) {
        stopListening("watchdog-15s");
        setVoiceError("Voice input timed out — no speech heard. Tap the mic to try again, or tap a reply.");
        logDiag("watchdog-15s", "no result in 15s");
      }
    }, 15000);
    armUtteranceClock(recog);
    recog.onresult = (e) => {
      heardAnyRef.current = true;
      clearWatchdog();
      let interim = "";
      let finalText = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      const text = (finalText || interim).trim();
      if (text) {
        setHeard(text);
        heardRef.current = text;
      }
      if (!finalText.trim()) return; // interim only — keep listening
      /* Duration is wall-clock from recognition start to this final
         result, not the displayed tick count. */
      const secs =
        sessionStartRef.current !== null
          ? Math.max(0, Math.round((Date.now() - sessionStartRef.current) / 1000))
          : 0;
      logDiag("result-final", `${finalText.trim()} · ${fmtTalkSecs(secs)}`);
      cbRef.current.onFinal({ text: finalText.trim(), talkSecs: secs });
      /* If the session is still live (desktop no-match: the demo did
         not stop it), the next utterance starts a fresh clock and a
         fresh 60 s cap. If the demo stopped it (matched, iOS
         no-match), recogRef is already null and nothing re-arms. */
      if (recogRef.current === recog) armUtteranceClock(recog);
    };
    recog.onerror = (e) => {
      /* A timer auto-restart refusal surfaces as not-allowed too — but
         this path only ever starts from a user tap, so a not-allowed
         here genuinely means the mic is blocked. */
      const msg = mapVoiceError(e.error);
      logDiag("error", e.error);
      if (e.error === "aborted") return;
      wantListeningRef.current = false;
      setListening(false);
      /* Q4-2: clear the stale recognition ref (and disarm the timers)
         so the next mic tap starts a fresh session instead of hitting
         startSession's "a session is already live" early-return — and
         so the watchdog can't later swap this error for a misleading
         timeout message (O-2). The plain-language error stays visible
         until the next attempt. */
      clearAllTimers();
      recogRef.current = null;
      if (msg) setVoiceError(msg);
    };
    recog.onend = () => {
      logDiag("end", wantListeningRef.current ? "auto-restart-desktop" : "ended");
      if (wantListeningRef.current && !isIOSDevice() && cbRef.current.canRestart()) {
        /* Desktop continuous + auto-restart: a fresh session from the
           end event (not a timer) keeps listening across the pauses
           iOS-style browsers insert. Guarded by wantListening, so a
           user stop or an error never restarts. Calls startSession
           directly — the toggle would see listening===true and stop. */
        window.setTimeout(() => {
          if (wantListeningRef.current) void startSession();
        }, 300);
      } else {
        setListening(false);
      }
    };
    try {
      recog.start();
    } catch (e) {
      logDiag("start-failed", e instanceof Error ? e.message : "unknown");
      /* Same stale-ref trap as onerror (Q4-2): a failed start must not
         leave a dead session behind that blocks the next tap. */
      clearAllTimers();
      recogRef.current = null;
      setListening(false);
      setVoiceError("Voice input didn't start — tap a reply instead, or tap the mic to try again.");
    }
  };

  /* Mic button toggle — the ONLY user-gesture entry to recognition.
     Tapping while listening stops; tapping while idle starts a session. */
  const toggleMic = async () => {
    if (listening) {
      stopListening("user-tap-stop");
      return;
    }
    await startSession();
  };

  /* Reset the heard text + error for a fresh call (Answer / Run it
     again). The session itself is stopped separately by the caller. */
  const resetVoice = () => {
    setHeard("");
    heardRef.current = "";
    setVoiceError(null);
  };

  const clearHeard = () => {
    setHeard("");
    heardRef.current = "";
  };

  /* Stop any in-flight recognition when the demo unmounts. */
  useEffect(() => {
    return () => {
      try {
        recogRef.current?.abort();
      } catch {
        /* Recognition already ended. */
      }
      if (watchdogRef.current !== null) window.clearTimeout(watchdogRef.current);
      if (capRef.current !== null) window.clearTimeout(capRef.current);
      if (talkTimerRef.current !== null) window.clearInterval(talkTimerRef.current);
    };
  }, []);

  return {
    listening,
    heard,
    voiceError,
    diag,
    talkSecs,
    voiceSupported,
    toggleMic,
    stopListening,
    resetVoice,
    clearHeard,
    setVoiceError,
    logDiag,
  };
}

/* Phase 11 split: the voice-input panel JSX moved verbatim from
   app/demo.tsx (per-file cap) — same mic, talk timer, heard line,
   error and diagnostics rendering. */
export function VoiceInputPanel({ voice }: { voice: ReturnType<typeof useVoiceCapture> }) {
  return (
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
          /* Phase 6: live recording timer — elapsed talk
             time for this utterance, resetting per
             utterance (see useVoiceCapture). */
          <span
            role="timer"
            aria-label={`Listening, ${fmtTalkSecs(voice.talkSecs)} elapsed`}
          >
            Listening… {fmtTalkSecs(voice.talkSecs)}
          </span>
        ) : isIOSDevice() ? (
          "Push-to-talk: one tap, one reply — say it like you'd tap it."
        ) : (
          "Speak a reply — e.g. “Thursday morning” or “Yes, that's perfect.”"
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
  );
}
