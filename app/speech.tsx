"use client";

/* PIP speech engine, split out of app/demo.tsx in Phase 8 (upload
   cap; see docs/PHASE8.md §0). Behaviour is the Phase 1-7 code moved,
   not rewritten: pre-recorded Kokoro lines first, browser TTS as the
   load-failure fallback, timed waveform + honest "voice unavailable"
   state when neither works. */

import { useEffect, useRef, useState } from "react";

import type { VoiceId } from "./panels";

export function useSpeech(voiceId: VoiceId) {
  const [speaking, setSpeaking] = useState(false);
  /* Honest voice state: true only when a speak was attempted but the
     browser could not actually produce speech. */
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  /* Generation of the audio line currently owned by the shared
     element — a stale load-timeout must never fire into a new line. */
  const audioGenRef = useRef(0);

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
    /* Invalidate any still-armed load-timeout from the stopped line, so
       it can never fire into a later line (see tryAudioLine). */
    audioGenRef.current += 1;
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
      /* This attempt's generation: the 5 s timeout below must be a no-op
         once a newer line has taken over the shared element. */
      const gen = ++audioGenRef.current;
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
        /* Stale timeout: a newer line (voice switch, next beat, pause)
           has taken over the shared element since this load started.
           Do nothing — stopping here would pause the new line mid-play
           and resolve false, triggering a TTS re-speak of the old line. */
        if (gen !== audioGenRef.current) return;
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        done(false);
      }, 5000);
      audio.onended = () => setSpeaking(false);
      /* Same generation rule as the timeout below: a stale attempt (a
         newer line took over the shared element) must not resolve false
         — that would send the superseded speakLine down the TTS fallback
         and re-speak the old line while the new line plays. */
      audio.onerror = () => {
        if (gen === audioGenRef.current) done(false);
      };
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
      /* Stale rejection: stopAudio() pauses + unloads the element when a
         newer line takes over mid-load, so this attempt's play() rejects
         with AbortError. Resolving false here would send the superseded
         speakLine down the TTS fallback — the old line re-spoken in the
         old voice while the new line plays (heard twice in full on a
         mid-load voice switch). Same rule as the stale 5s timeout: a
         superseded attempt stays silent and never settles. */
      if (p) p.catch(() => {
        if (gen === audioGenRef.current) done(false);
      });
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
    /* stopSpeech, not just stopAudio: a previous line's TTS fallback may
       still be speaking, and the new line must cut it — otherwise the old
       line's voice would overlap the new line's recording. */
    stopSpeech();
    const est = Math.max(1800, text.split(/\s+/).length * 420);
    const timedFallback = () => {
      setSpeaking(true);
      timerRef.current = window.setTimeout(() => setSpeaking(false), est);
    };
    setSpeaking(true);
    /* Phase 9: dynamic lines (FAQ answers from settings, identity
       disclosure) carry a tts: id — no recording exists, because a
       recording would lie after a settings edit. Browser TTS reads
       the exact on-screen text. */
    const audioOk = lineId.startsWith("tts:")
      ? false
      : await tryAudioLine(lineId, vid);
    if (audioOk) {
      // Safety net: if onended never fires, stop the waveform anyway.
      timerRef.current = window.setTimeout(() => setSpeaking(false), est + 8000);
      return;
    }
    /* Generation of this speakLine's attempt: a voice switch / next beat
       during the fallback wait below starts a newer line (and bumps the
       generation). If that happened, this line is superseded and must
       never speak — checked again right before synth.speak. */
    const genAtFallback = audioGenRef.current;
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
    /* Superseded while waiting for voices (voice switch / next beat
       during the 1.5 s wait): a newer line owns the speech now. Stay
       silent — speaking here would double up with the new line. */
    if (genAtFallback !== audioGenRef.current) return;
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
      /* Recognition cleanup (abort + timers) lives in useVoiceCapture. */
    };
  }, []);

  return { speaking, voiceUnavailable, speakLine, stopSpeech };
}
