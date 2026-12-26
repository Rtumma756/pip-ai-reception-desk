"use client";

import { storageGet, storageRemove, storageSet } from "../lib/data-env.mjs";
import { useEffect, useRef, useState } from "react";

import {
  Dashboard,
  DEFAULT_PROFILE,
  TICKET_STORE_KEY,
  TicketActions,
  allocTicketNumber,
  clearTicketStore,
  loadTickets,
  mergeWriteTickets,
  peekTicketNumber,
  appendTimeline,
  loadProfile,
  saveProfile,
  ticketBucket,
  ticketMatches,
  ticketsToCsv,
  ticketsToJson,
  torontoTime,
  type AdminSummary,
  type BusinessProfile,
  type ClinicalSummary,
  type LifecycleSummary,
  type FrontDeskSummary,
  type OperationsSummary,
  type SavedTicket,
  type TicketEvent,
} from "./business";
import {
  CallbackScene,
  CallbackScheduler,
  TicketTimeline,
  applyCallbackAbandon,
  applyCallbackResult,
  callbackIntroFor,
  callbackSlots,
  canSimulateCallback,
  defaultPurposeFor,
  type CallbackResultKind,
  type CallbackSlot,
} from "./callback";
import {
  TicketPanel,
  liveTicketExtras,
  TicketSearchBar,
  TranscriptTurn,
  VoicePicker,
  Waveform,
  type VoiceId,
} from "./panels";
import {
  HANDOFF_CHOICES,
  HANDOFF_DONE,
  HANDOFF_OFFER,
  NEG_AGREED,
  NEG_DECLINED,
  SCENARIOS,
  STATE_NAMES,
  SLOTS,
  declinedRowsFor,
  lineIdFor,
  negotiationChoices,
  negotiationFor,
  outcomeCopy,
  ticketRowsFor,
  type Action,
  type Choice,
  type Ctx,
  type Scenario,
  type Negotiation,
  type ScenarioId,
  type Slot,
  type TicketRows,
} from "./scenarios";
export type { Choice, TicketRows } from "./scenarios";
import {
  AfterHoursToggle, PHONE_ASK_LINE, PRIVACY_LINE, PRIVACY_SEEN_KEY,
  PROMISED_WINDOW, PhoneCapture, PrivacyNotice, SafetyExtra,
  URGENT_BRANCHES, matchSafetyChoice, safetyChoices, safetyIntentForVoice,
  safetyLine, simulatedAfterHours, verifyIdentity,
  type SafetyState, type UrgentBranchId,
} from "./safety";
import {
  LifecycleSection, clearLifecycleStore, overlayChoices, overlayLine,
  useLifecycleOverlay,
} from "./lifecycle";
import {
  ClinicalSection, clearClinicalStore, clinicalChoices, clinicalLine,
  useClinicalOverlay,
} from "./clinical";
import {
  AdminInboxLine, AdminSection, EntryChips, adminChoices,
  adminLine, clearAdminStore, preserveAdmin, useAdminOverlay,
} from "./admin";
import {
  OpsInboxLine, clearOpsStore, opsChoices, opsLine,
  preserveOps, useOpsOverlay,
} from "./operations";
import { OperationsSection } from "./operations-board";
import {
  clearFrontStore, frontChoices, frontLine, useFrontOverlay,
} from "./recalls";
import { FrontDeskSection } from "./recalls-board";
import { useSpeech } from "./speech";
import { ReviewPanel, ReviewQueue, reviewStateFor, routeFor, useTicketActions } from "./review";
import { ShareDemoButton } from "./share";
import { TOUR_SEEN_KEY } from "./tour";
import {
  hasVoiceTurns,
  isIOSDevice,
  VoiceInputPanel,
  matchSpeechToChoice,
  talkTimeSecs,
  useVoiceCapture,
  type VoiceFinal,
} from "./voice";

/* Interactive demo — SIMULATED incoming calls. No real calls, no mic
   unless the caller taps it. PIP's lines are pre-recorded Kokoro-82M
   audio (offline, free, no keys); browser TTS is the load-failure
   fallback, then text + waveform. Caller voice input maps speech onto
   the reply chips (app/voice.tsx). Maya Patel, Jordan Lee and Sam
   Rivera are synthetic demo data. See docs/PHASE2.md–PHASE7.md. */

/* Caller voice input + iOS rules live in app/voice.tsx (Phase 6 split). */

declare global {
  interface Window {
    __pipMatchSpeech?: (spoken: string) => string | null;
    __pipCallbackSlots?: () => { id: string; label: string }[];
    /* Phase 4 test hooks (headless probing only, read-only views of the
       ticket list): the export generators and the stored tickets, so QA
       can verify export content without driving a browser download. */
    __pipExportCsv?: () => string;
    __pipExportJson?: () => string;
    __pipTickets?: () => SavedTicket[];
  }
}

/* Phase 6: a caller turn captured by voice keeps the raw heard words
   (`heard`), the chip they matched to (`matchedLabel`), the talk
   duration in seconds (`talkSecs`), whether the matcher matched
   (`matched` — false = saved but not matched, never silently dropped),
   and whether the 60 s cap stopped the utterance (`capped`). Turns from
   tapped replies and PIP lines carry none of these fields. */
export type Turn = {
  who: string;
  text: string;
  heard?: string;
  matchedLabel?: string;
  talkSecs?: number;
  matched?: boolean;
  capped?: boolean;
};

function fmtElapsed(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function DemoCall({
  onStateChange,
  onFlowStep,
  onProfileName,
  onTicketsChange,
  onSpeakingChange,
}: {
  onStateChange: (i: number) => void;
  onFlowStep: (i: number) => void;
  /* Phase 4: the business name, for the hero note in page.tsx. */
  onProfileName?: (name: string) => void;
  /* Rebrand §4: the ticket store, mirrored to the hero activity cards. */
  onTicketsChange?: (tickets: SavedTicket[]) => void;
  /* Rebrand §3: PIP speaking state, for the mascot voice-wave badge. */
  onSpeakingChange?: (speaking: boolean) => void;
}) {
  const [started, setStarted] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [scenarioId, setScenarioId] = useState<ScenarioId>("maya");
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const [beat, setBeat] = useState(0);
  const [slot, setSlot] = useState<Slot>(SLOTS[0]);
  const [action, setAction] = useState<Action>(null);
  const [preferred, setPreferred] = useState<string | null>(null);
  /* Phase 7: Maya's confirmed case reference, once she confirms it. */
  const [caseReference, setCaseReference] = useState<string | null>(null);
  /* Phase 7: human handoff — null (intake), "offer" (Calm line shown,
     awaiting the caller's choice), "done" (simulated handoff run). */
  const [handoff, setHandoff] = useState<null | "offer" | "done">(null);
  /* Phase 8: in-call callback negotiation — offer shown, the agreed
     callback (label + purpose), and the resolution line that stays on
     screen (matching the recording) until the thank-you beat. */
  const [negotiation, setNegotiation] = useState<Negotiation | null>(null);
  const [negotiated, setNegotiated] = useState(false);
  const [agreedCallback, setAgreedCallback] = useState<
    { label: string; purpose: string } | null
  >(null);
  const [negResolved, setNegResolved] = useState<
    { line: string; lineId: string } | null
  >(null);
  /* Phase 8: another tab wrote the ticket store. */
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  /* Phase 9: safety overlay scene, simulated after-hours clock,
     privacy-notice seen flag, captured callback phone. */
  const [safety, setSafety] = useState<SafetyState | null>(null);
  const [afterHoursToggle, setAfterHoursToggle] = useState(false);
  const [privacySeen, setPrivacySeen] = useState(true);
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null);
  /* Phase 10: confirm/late overlay + lifecycle board sync. */
  const [lifecycleTick, setLifecycleTick] = useState(0);
  const lc = useLifecycleOverlay();
  const overlay = lc.overlay;
  /* Phase 11: clinical-adjacent overlay + queue summary. */
  const cl = useClinicalOverlay();
  const clinical = cl.overlay;
  const [clinicalSummary, setClinicalSummary] = useState<ClinicalSummary | null>(null);
  /* Phase 12: admin overlay + queue summary. */
  const ad = useAdminOverlay();
  const admin = ad.overlay;
  const [adminSummary, setAdminSummary] = useState<AdminSummary | null>(null);
  /* Phase 13: operations overlay + queue summary. */
  const op = useOpsOverlay();
  const ops = op.overlay;
  const [opsSummary, setOpsSummary] = useState<OperationsSummary | null>(null);
  /* Phase 14: recalls/check-in/out overlay + queue summary. */
  const fd = useFrontOverlay();
  const front = fd.overlay;
  const [frontSummary, setFrontSummary] = useState<FrontDeskSummary | null>(null);
  const [lifecycleSummary, setLifecycleSummary] = useState<LifecycleSummary | null>(null);
  useEffect(() => {
    queueMicrotask(() => {
      try { setPrivacySeen(storageGet(PRIVACY_SEEN_KEY) === "1"); }
      catch { setPrivacySeen(false); }
    });
  }, []);
  /* Phase 7: the ticket whose simulated callback scene is open, and a
     launch counter so re-launching remounts the scene fresh. */
  const [callbackSceneId, setCallbackSceneId] = useState<string | null>(null);
  const [callbackSceneKey, setCallbackSceneKey] = useState(0);
  const [transcript, setTranscript] = useState<Turn[]>([]);
  const [voiceOn, setVoiceOn] = useState(true);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [voiceId, setVoiceId] = useState<VoiceId>("warm-us");
  /* Phase 8 split: PIP speech engine lives in app/speech.tsx. */
  const { speaking, voiceUnavailable, speakLine, stopSpeech } =
    useSpeech(voiceId);
  /* ---------- Phase 3/6: caller voice input ----------
     Recognition lives in app/voice.tsx (useVoiceCapture); this component
     only decides what a final result means (handleVoiceFinal, below —
     it needs choose(), defined later, so the hook reads it through its
     options ref and always sees the current call state). */
  const voice = useVoiceCapture({
    onFinal: (f) => handleVoiceFinal(f),
    canRestart: () =>
      started && handoff !== "done" && (overlay !== null || clinical !== null || admin !== null || ops !== null || front !== null || safety !== null || handoff === "offer" || negotiation !== null || beat < scenario.beats.length - 1),
    lang: voiceId === "warm-uk" ? "en-GB" : "en-US",
  });
  /* ---------- Phase 3: callback scheduling state ---------- */
  /* Callback time scheduled for the CURRENT call's ticket (live panel). */
  const [callbackScheduled, setCallbackScheduled] = useState<string | null>(null);
  /* Callback time scheduled from the inbox detail view, per ticket. */
  const [inboxScheduled, setInboxScheduled] = useState<Record<string, string>>({});
  /* Current call's ticket number (PIP-1001 first, then PIP-1002, …).
     Provisional until the call files its ticket (first choice, or
     Decline): Answering alone must not file a blank ticket — otherwise
     every Replay would litter the inbox with "Call in progress — —"
     tickets. filedIdRef is the number this call actually filed under. */
  const [ticketId, setTicketId] = useState<string>("PIP-1001");
  const filedIdRef = useRef<string | null>(null);
  /* Tickets inbox: every ticket filed in this browser. */
  const [tickets, setTickets] = useState<SavedTicket[]>([]);
  const [filter, setFilter] = useState<"All" | "Open" | "Scheduled" | "Resolved" | "Cancelled">("All");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  /* ---------- Phase 4: ticket search + business profile ---------- */
  const [ticketQuery, setTicketQuery] = useState("");
  /* Phase 5: increments every time saved tickets are cleared, so the
     dashboard search clears with them (see Dashboard searchResetKey). */
  const [clearCount, setClearCount] = useState(0);
  /* The profile starts as the default and is replaced from storage
     after mount (same deferred-load pattern as the inbox, so the
     server-rendered default and the first client render agree). */
  const [profile, setProfile] = useState<BusinessProfile>(DEFAULT_PROFILE);
  useEffect(() => {
    /* Deferred a microtask so the state update is a callback, not a
       synchronous setState in the effect body (same pattern as the
       inbox load below). */
    queueMicrotask(() => {
      const p = loadProfile();
      setProfile(p);
      onProfileName?.(p.name);
    });
  }, [onProfileName]);
  const handleProfileSave = (p: BusinessProfile) => {
    saveProfile(p);
    setProfile(p);
    onProfileName?.(p.name);
  };

  const ctx: Ctx = { slot, action };
  const afterHoursNow = simulatedAfterHours(profile, afterHoursToggle);
  /* Phase 7: Maya has seven beats; the final beat differs per scenario. */
  const finalBeat = scenario.beats.length - 1;
  const moodIndex =
    safety !== null
      ? safety.view === "urgent" || safety.view === "afterhours" ? 3 : 2
      : handoff !== null
        ? 3
        : negotiation !== null || negResolved !== null
          ? 4
          : (scenario.beats[beat].mood ?? beat);
  const pipLine = !started
    ? ""
    : front !== null
      ? frontLine(front, profile).text
    : ops !== null
      ? opsLine(ops).text
    : admin !== null
      ? adminLine(admin, profile).text
    : clinical !== null
      ? clinicalLine(clinical).text
    : overlay !== null
      ? overlayLine(overlay, profile).text
    : safety !== null
      ? safetyLine(safety, profile, afterHoursNow).text
      : handoff === "offer"
      ? HANDOFF_OFFER
      : handoff === "done"
        ? HANDOFF_DONE
        : negotiation !== null
          ? negotiation.line
          : negResolved !== null && beat < finalBeat
            ? negResolved.line
            : scenario.beats[beat].pip(ctx);

  /* Load the inbox once (browser storage only), deferred a microtask
     so the set is a callback, not a synchronous setState in the effect
     body. Phase 5 fix: ?fresh=1 must start with an empty inbox — the
     flag is read synchronously here, BEFORE the param is stripped
     below, and the store is cleared before the deferred load runs.
     Plain loads keep tickets; a fresh load lands on the picker. */
  useEffect(() => {
    const fresh =
      new URL(window.location.href).searchParams.get("fresh") === "1";
    /* Phase 8: ?fresh=1 also resets the tour-seen flag, synchronously
       before the param is stripped, so a shared link shows the tour
       even to a returning visitor (page.tsx reads the flag after
       child effects run). */
    if (fresh) {
      try {
        storageRemove(TOUR_SEEN_KEY);
      } catch {
        /* Storage unavailable — the tour just follows the flag. */
      }
    }
    queueMicrotask(() => {
      if (fresh) {
        clearTicketStore();
        clearLifecycleStore();
        clearClinicalStore(); clearAdminStore(); clearOpsStore(); clearFrontStore();
        setLifecycleTick((n) => n + 1);
        setTickets([]);
      } else {
        setTickets(loadTickets());
      }
    });
    if (fresh) {
      const url = new URL(window.location.href);
      url.searchParams.delete("fresh");
      window.history.replaceState(null, "", url.toString());
    }
  }, []);

  /* Phase 8: two-tab sync — when another tab writes the ticket
     store, refresh the inbox and say so, instead of showing a stale
     list that the next write would silently clobber. */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== TICKET_STORE_KEY) return;
      setTickets(loadTickets());
      setSyncNotice(
        "Tickets updated in another tab — this inbox has been refreshed so nothing is overwritten.",
      );
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  /* ---------- Phase 3: caller voice input ----------
     Test hooks for headless probing (no mic exists there): the matcher
     and the slot list are exposed on window so QA can verify the
     fuzzy-match rules and the callback slots without a microphone.
     Recognition itself can only be probed by measurement/stub — never
     claimed as heard (see docs/PHASE3.md). */
  useEffect(() => {
    window.__pipCallbackSlots = () => callbackSlots();
  }, []);
  useEffect(() => {
    /* Test hook for headless QA: exposes the pure matcher so the
       fuzzy-match rules can be probed without a microphone (recognition
       itself is never claimed as heard; see docs/PHASE3.md). */
    // eslint-disable-next-line react-hooks/immutability
    window.__pipMatchSpeech = (spoken: string) => {
      const m = matchSpeechToChoice(
        spoken,
        front
          ? frontChoices(front)
          : ops
          ? opsChoices(ops)
          : admin
          ? adminChoices(admin)
          : clinical
          ? clinicalChoices(clinical)
          : overlay
          ? overlayChoices(overlay)
          : safety
          ? safetyChoices(safety)
          : handoff === "offer"
          ? HANDOFF_CHOICES
          : negotiation
            ? negotiationChoices(negotiation)
            : scenario.beats[beat].maya(ctx),
      );
      return m ? m.label : null;
    };
  }, [scenario, beat, ctx, handoff, negotiation, safety, overlay, clinical, admin, ops, front]);

  /* ---------- Phase 4: export test hooks ----------
     Read-only views of the ticket list for headless probing: the same
     generators the Download CSV / JSON buttons use, so the export
     content can be verified without driving a browser download. */
  useEffect(() => {
    window.__pipExportCsv = () => ticketsToCsv(tickets);
    window.__pipExportJson = () => ticketsToJson(tickets);
    window.__pipTickets = () => tickets;
  }, [tickets]);
  /* Rebrand: mirror store + speaking state to the hero (page.tsx). */
  useEffect(() => {
    onTicketsChange?.(tickets);
  }, [tickets, onTicketsChange]);
  useEffect(() => {
    onSpeakingChange?.(speaking);
  }, [speaking, onSpeakingChange]);



  /* ---------- Phase 3: callback scheduling ----------
     Moves the ticket to Scheduled with the picked callback time, in the
     same localStorage store as the inbox. Works for a resolved call,
     an Open (message-taken) ticket, or any ticket from its inbox detail
     view. Cancelled tickets never offer scheduling (no scheduler is
     rendered for them). */
  const scheduleCallback = (id: string, slot: CallbackSlot, purpose: string) => {
    const list = loadTickets();
    const idx = list.findIndex((t) => t.id === id);
    if (idx < 0) return;
    /* Cancelled is terminal — refuse even if invoked from anywhere. */
    if (ticketBucket(list[idx].status) === "Cancelled") return;
    const updated: SavedTicket = {
      ...list[idx],
      status: "Scheduled",
      callback: `Callback scheduled — ${torontoTime(slot.label)}`,
      callbackAt: slot.label,
      /* Phase 7: the purpose, captured at scheduling (editable,
         per-scenario default), and the timeline event. */
      callbackPurpose: purpose,
      /* Phase 8: post-call scheduling; staff status wins over a live
         re-file while the call is still going. */
      callbackSource: "post-call" as const,
      staffStatus: "Scheduled",
      updatedAt: new Date().toISOString(),
      timeline: appendTimeline(list[idx].timeline, [
        {
          type: "callback-scheduled",
          label: "Callback scheduled",
          detail: `${torontoTime(slot.label)} · Purpose: ${purpose}`,
          at: new Date().toISOString(),
        },
      ]),
    };
    list[idx] = updated;
    setTickets(mergeWriteTickets(list));
    if (filedIdRef.current === id) setCallbackScheduled(slot.label);
    setInboxScheduled((prev) => ({ ...prev, [id]: slot.label }));
  };

  /* ---------- Phase 6: what a final result means ----------
     Matched -> the same choose() path as a tap, with the raw heard words
     and the talk duration kept on the caller line. Not matched -> the
     heard words are saved as a caller line (marked, never dropped) and
     the beat does not advance. Capped (60 s auto-stop) -> saved as
     not-matched: a long monologue is confirmed, never guessed at. */
  const appendCallerUtterance = (text: string, secs: number, capped: boolean) => {
    const turn: Turn = {
      who: scenario.caller,
      text,
      heard: text,
      talkSecs: secs,
      matched: false,
      ...(capped ? { capped: true } : {}),
    };
    const newTranscript = [...transcript, turn];
    setTranscript(newTranscript);
    /* File it now when this call already has a ticket; before the first
       choice there is no ticket yet, and the live transcript carries it
       until the first choice files. */
    if (filedIdRef.current)
      persistTicket(scenario, beat, slot, action, preferred, newTranscript);
  };

  const handleVoiceFinal = (f: VoiceFinal) => {
    if (f.capped) {
      appendCallerUtterance(f.text, f.talkSecs, true);
      return;
    }
    if (front && !safety && fd.handleVoice(f)) return;
    if (ops && !safety && op.handleVoice(f)) return;
    if (admin && !safety && ad.handleVoice(f)) return;
    if (clinical && !safety && cl.handleVoice(f)) return;
    if (overlay && !safety && lc.handleVoice(f)) return;
    /* Phase 9: safety keywords interrupt any beat (explicit lists,
       never a guess); inside a safety scene they pick its chips. */
    if (safety) {
      if (safety.view === "identity" && !safety.identity) {
        const n = f.text.toLowerCase();
        if (/maya|1042/.test(n)) { voice.clearHeard(); voice.stopListening("matched"); submitIdentity("Maya Patel", "1042"); return; }
        if (/sam|2077/.test(n)) { voice.clearHeard(); voice.stopListening("matched"); submitIdentity("Sam Rivera", "2077"); return; }
        if (/don'?t know|do not know/.test(n)) { voice.clearHeard(); voice.stopListening("matched"); submitIdentity(scenario.caller, ""); return; }
      }
      const sm = matchSafetyChoice(f.text, safetyChoices(safety));
      if (sm) {
        voice.clearHeard();
        voice.stopListening("matched");
        chooseSafety(sm, { heard: f.text, talkSecs: f.talkSecs });
        return;
      }
    } else if (handoff === null && beat < finalBeat) {
      const intent = safetyIntentForVoice(f.text);
      if (intent) {
        voice.clearHeard();
        voice.stopListening("matched");
        const label =
          intent.kind === "urgent" ? "This is urgent"
          : intent.kind === "faq" ? "Clinic questions" : "My appointment details";
        const turns = [...transcript, {
          who: scenario.caller, text: f.text, heard: f.text,
          talkSecs: f.talkSecs, matched: true, matchedLabel: label,
        }];
        if (intent.kind === "urgent" && intent.branch) {
          fileUrgent(intent.branch, turns);
        } else {
          openSafety(
            intent.kind === "urgent" ? { view: "urgent" }
            : intent.kind === "faq" ? { view: "faq", faqTopic: intent.topic }
            : { view: "identity" },
            turns,
          );
        }
        return;
      }
    }
    const choices =
      handoff === "offer"
        ? HANDOFF_CHOICES
        : negotiation
          ? negotiationChoices(negotiation)
          : scenario.beats[beat].maya(ctx);
    const match = matchSpeechToChoice(f.text, choices);
    if (match) {
      voice.logDiag("match", `${f.text} -> ${match.label}`);
      voice.clearHeard();
      voice.stopListening("matched");
      choose(match, { heard: f.text, talkSecs: f.talkSecs });
    } else {
      /* Never guess a wrong option: save what was heard and invite a
         retry or a tap. On iOS push-to-talk the session ends here
         anyway; on desktop it keeps listening for the retry. */
      voice.setVoiceError(
        `Heard "${f.text}" — that didn't match any reply. Try again, or tap a reply.`,
      );
      voice.logDiag("no-match", f.text);
      appendCallerUtterance(f.text, f.talkSecs, false);
      if (isIOSDevice()) voice.stopListening("no-match-ios-end");
    }
  };

  const {
    assignTicket, resolveTicket, reviewTicket, approveTicket,
    adjustSlot, adjustCallback, applyRouting, addTicketNote,
  } = useTicketActions({ setTickets, setInboxScheduled });

  /* Drive the hero mascot pill, the states strip and the flow strip live. */
  useEffect(() => {
    onStateChange(moodIndex);
    onFlowStep(scenario.beats[beat].flow);
  }, [beat, moodIndex, onStateChange, onFlowStep, scenario]);

  /* Call timer — runs while the call is live. */
  useEffect(() => {
    if (!started || beat >= finalBeat || handoff === "done") return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, beat, finalBeat, handoff]);

  /* File (or update) the current call's ticket in the inbox store, then
     refresh the inbox list. Called on every choice and on Decline — never
     on Answer alone, so a call that never gets past the greeting files
     nothing. The number is claimed on first file and then stays fixed
     for the rest of the call. */
  const persistTicket = (
    sc: Scenario,
    b: number,
    s: Slot,
    a: Action,
    pref: string | null,
    turns: Turn[],
    rowsOverride?: TicketRows,
    /* Phase 7: fields only some filings carry — Maya's case reference,
       the needs-human flag, extra timeline events (handoff). */
    extra?: {
      caseReference?: string;
      needsHuman?: boolean;
      events?: TicketEvent[];
      /* Phase 8: callback agreed in-call. */
      callbackAt?: string;
      callbackPurpose?: string;
      /* Phase 9: safety fields + explicit routing override. */
      priority?: "Urgent" | "Normal";
      phoneNumber?: string;
      identityState?: "verified" | "failed";
      urgentBranch?: string;
      /* Phase 10 */
      lifecycleKind?: SavedTicket["lifecycleKind"];
      appointmentLabel?: string;
      lifecycleState?: string;
      lateMinutes?: number;
      staffStatus?: string;
      /* F1: a within-grace late re-report clears the staff-decision
         staffStatus so status/state stop contradicting each other. */
      clearStaffStatus?: boolean;
      routeTo?: { routedTo: string; reason: string; rule: string };
    },
  ) => {
    let id = filedIdRef.current ?? `PIP-${allocTicketNumber()}`;
    if (!filedIdRef.current) {
      filedIdRef.current = id;
      setTicketId(id);
    }
    const rows = rowsOverride ?? ticketRowsFor(sc, b, s, a, pref);
    const list = loadTickets();
    let idx = list.findIndex((t) => t.id === id);
    if (idx >= 0) {
      /* Fix round (Defect 1): the write site used to trust filedIdRef
         blindly — if the ref ever still pointed at a finished ticket
         from ANOTHER scenario (stale after leaving a call, a second
         tab, a restored page), the next call overwrote that ticket in
         place: renumbered in effect, reset to the new call's early
         rows, transcript truncated, timestamp bumped. A live call
         always files under its own scenario, so a stored record whose
         scenario differs can never be this call's ticket — claim a
         fresh number for this call and leave the old record alone.
         (A missing scenario on an old record is not a mismatch.) */
      const prev = list[idx];
      if (prev.scenario && prev.scenario !== sc.name) {
        id = `PIP-${allocTicketNumber()}`;
        filedIdRef.current = id;
        setTicketId(id);
        idx = -1;
      }
    }
    /* Phase 7: timeline events for this filing. A new ticket logs the
       inbound call + its creation; a booked slot, a confirmed case
       reference, and a final outcome log as they first appear
       (appendTimeline dedupes the re-files on later beats). */
    const now = new Date().toISOString();
    const events: TicketEvent[] = [...(extra?.events ?? [])];
    if (idx < 0) {
      events.unshift(
        { type: "inbound", label: "Inbound call captured", at: now },
        { type: "ticket-created", label: "Ticket created", at: now },
      );
      if (afterHoursNow)
        events.push({
          type: "after-hours",
          label: "After-hours request — morning queue",
          detail: `Promised follow-up: ${PROMISED_WINDOW} (simulated)`,
          at: now,
        });
    }
    if (extra?.caseReference)
      events.push({
        type: "case-reference",
        label: "Case reference confirmed",
        detail: extra.caseReference,
        at: now,
      });
    if (rows.slot !== "—" && !rows.slot.startsWith("Cancelled"))
      events.push({ type: "slot-booked", label: "Slot booked", detail: rows.slot, at: now });
    if (rows.outcome !== "—")
      events.push({
        type: "outcome",
        label: "Outcome logged",
        detail: rows.outcome,
        at: now,
      });
    const record: SavedTicket = {
      ...rows,
      id,
      scenario: sc.name,
      transcript: turns,
      updatedAt: now,
      ...(extra?.caseReference ? { caseReference: extra.caseReference } : {}),
      ...(extra?.needsHuman !== undefined ? { needsHuman: extra.needsHuman } : {}),
      ...(extra?.callbackAt
        ? {
            callbackAt: extra.callbackAt,
            callbackPurpose: extra.callbackPurpose,
            callbackSource: "in-call" as const,
            callbackAgreedInCall: true,
          }
        : {}),
      ...(extra?.priority ? { priority: extra.priority } : {}),
      ...(extra?.phoneNumber ? { phoneNumber: extra.phoneNumber } : {}),
      ...(extra?.identityState ? { identityState: extra.identityState } : {}),
      ...(extra?.urgentBranch ? { urgentBranch: extra.urgentBranch } : {}),
      ...(extra?.lifecycleKind ? { lifecycleKind: extra.lifecycleKind } : {}),
      ...(extra?.appointmentLabel ? { appointmentLabel: extra.appointmentLabel } : {}),
      ...(extra?.lifecycleState ? { lifecycleState: extra.lifecycleState } : {}),
      ...(extra?.lateMinutes !== undefined ? { lateMinutes: extra.lateMinutes } : {}),
      ...(extra?.staffStatus ? { staffStatus: extra.staffStatus } : {}),
      ...(afterHoursNow
        ? { afterHours: true, promisedWindow: PROMISED_WINDOW }
        : {}),
    };
    if (idx >= 0) {
      /* Update in place, so a ticket keeps its position in the list —
         and keep the fields a later step may have set (assignee, notes,
         filed time, callback time/purpose, case reference, needs-human
         flag, timeline): the live call re-filing must never wipe work
         done on the ticket from the inbox. */
      const prev = list[idx];
      /* Phase 8 routing: handoff re-routes to Nurse Alex (R1) unless
         staff manually assigned — then the assignment is kept and the
         suggestion logged. Otherwise routing/assignee are preserved:
         a re-file never silently re-assigns. */
      let routingFields: Partial<SavedTicket> = {
        assignee: prev.assignee,
        routedTo: prev.routedTo,
        routingReason: prev.routingReason,
        routingRule: prev.routingRule,
        assigneeSource: prev.assigneeSource,
      };
      if (extra?.routeTo && prev.assigneeSource !== "manual") {
        routingFields = {
          assignee: extra.routeTo.routedTo,
          routedTo: extra.routeTo.routedTo,
          routingReason: extra.routeTo.reason,
          routingRule: extra.routeTo.rule,
          assigneeSource: "routing",
        };
        events.push({
          type: "routed",
          label: `Routed to ${extra.routeTo.routedTo}`,
          detail: `${extra.routeTo.reason} (${extra.routeTo.rule})`,
          at: now,
        });
      } else if (extra?.needsHuman && prev.routingRule !== "R1") {
        const r = routeFor({ scenario: sc.name, need: rows.need, needsHuman: true });
        if (prev.assigneeSource === "manual") {
          events.push({
            type: "routed",
            label: `Routing suggests ${r.routedTo}`,
            detail: `${r.reason} (${r.rule}) — manual assignment kept`,
            at: now,
          });
        } else {
          routingFields = {
            assignee: r.routedTo,
            routedTo: r.routedTo,
            routingReason: r.reason,
            routingRule: r.rule,
            assigneeSource: "routing",
          };
          events.push({
            type: "routed",
            label: `Routed to ${r.routedTo}`,
            detail: `${r.reason} (${r.rule})`,
            at: now,
          });
        }
      }
      list[idx] = {
        ...record,
        ...routingFields,
        /* Phase 8 staff-status rule: an inbox resolve/schedule during
           the live call wins over the re-file; only a final cancel
           branch overrides it. Transcript/rows still file. */
        status:
          record.staffStatus ??
          (extra?.clearStaffStatus
            ? rows.status
            : prev.staffStatus && rows.status !== "Cancelled"
              ? prev.staffStatus
              : rows.status),
        staffStatus: extra?.clearStaffStatus
          ? undefined
          : record.staffStatus ?? prev.staffStatus,
        notes: prev.notes,
        createdAt: prev.createdAt ?? now,
        callbackAt: record.callbackAt ?? prev.callbackAt,
        callbackPurpose: record.callbackPurpose ?? prev.callbackPurpose,
        callbackSource: record.callbackSource ?? prev.callbackSource,
        callbackAgreedInCall:
          record.callbackAgreedInCall ?? prev.callbackAgreedInCall,
        callbackCompletedAt: prev.callbackCompletedAt,
        reviewState: prev.reviewState,
        reviewUpdatedAt: prev.reviewUpdatedAt,
        reviewedBy: prev.reviewedBy,
        caseReference: record.caseReference ?? prev.caseReference,
        needsHuman: record.needsHuman ?? prev.needsHuman,
        priority: record.priority ?? prev.priority,
        phoneNumber: record.phoneNumber ?? prev.phoneNumber,
        afterHours: record.afterHours ?? prev.afterHours,
        promisedWindow: record.promisedWindow ?? prev.promisedWindow,
        identityState: record.identityState ?? prev.identityState,
        urgentBranch: record.urgentBranch ?? prev.urgentBranch,
        clinicalKind: prev.clinicalKind,
        clinicalState: prev.clinicalState,
        clinicalQueue: prev.clinicalQueue,
        clinicalDetail: prev.clinicalDetail,
        clinicalTurnaround: prev.clinicalTurnaround,
        ...preserveAdmin(prev),
        ...preserveOps(prev),
        lifecycleKind: record.lifecycleKind ?? prev.lifecycleKind,
        appointmentLabel: record.appointmentLabel ?? prev.appointmentLabel,
        lifecycleState: record.lifecycleState ?? prev.lifecycleState,
        barrier: prev.barrier,
        lateMinutes: record.lateMinutes ?? prev.lateMinutes,
        timeline: appendTimeline(prev.timeline, events),
      };
    } else {
      /* Phase 8: route once, at first filing, by the visible rules. */
      const r = extra?.routeTo ?? routeFor({
        scenario: sc.name,
        need: rows.need,
        callerWords: turns
          .filter((t) => t.who !== "PIP")
          .map((t) => t.heard ?? t.text)
          .join(" "),
        needsHuman: extra?.needsHuman,
      });
      events.push({
        type: "routed",
        label: `Routed to ${r.routedTo}`,
        detail: `${r.reason} (${r.rule})`,
        at: now,
      });
      list.push({
        ...record,
        createdAt: now,
        assignee: r.routedTo,
        routedTo: r.routedTo,
        routingReason: r.reason,
        routingRule: r.rule,
        assigneeSource: "routing",
        reviewState: "New",
        timeline: appendTimeline(undefined, events),
      });
    }
    setTickets(mergeWriteTickets(list));
  };

  /* ---------- Phase 9: safety front door actions ----------
     Overlay scenes beside the beats (docs/PHASE9.md §0): opening one
     never moves the beat; closing returns to it. Ticket effects file
     on the SAME ticket (or file it, if intake never started). */
  const speakSafety = (st: SafetyState) => {
    if (voiceOn && !paused) {
      const l = safetyLine(st, profile, afterHoursNow);
      speakLine(l.text, l.lineId);
    }
  };
  const callerTurnFor = (c: Choice, v?: { heard: string; talkSecs: number }): Turn => ({
    who: scenario.caller,
    text: c.reply,
    ...(v ? { heard: v.heard, talkSecs: v.talkSecs, matched: true, matchedLabel: c.label } : {}),
  });
  const openSafety = (st: SafetyState, turns: Turn[] = transcript) => {
    if (voice.listening) voice.stopListening("safety-opened");
    const l = safetyLine(st, profile, afterHoursNow);
    setTranscript([...turns, { who: "PIP", text: l.text }]);
    setSafety(st);
    speakSafety(st);
  };
  const fileSafetyTicket = (
    rows: TicketRows,
    turns: Turn[],
    extra: Parameters<typeof persistTicket>[6] extends never ? never : {
      needsHuman?: boolean; priority?: "Urgent" | "Normal";
      identityState?: "verified" | "failed"; urgentBranch?: string;
      routeTo?: { routedTo: string; reason: string; rule: string };
      events?: TicketEvent[];
    },
  ) =>
    persistTicket(scenario, beat, slot, action, preferred, turns, rows, {
      caseReference: caseReference ?? undefined,
      phoneNumber: phoneNumber ?? undefined,
      ...extra,
    });

  const fileUrgent = (branch: UrgentBranchId, withCaller: Turn[]) => {
    const b = URGENT_BRANCHES[branch];
    const st: SafetyState = { view: "urgent", branch };
    const turns = [...withCaller, { who: "PIP", text: b.line }];
    const base = ticketRowsFor(scenario, beat, slot, action, preferred);
    fileSafetyTicket(
      {
        ...base,
        status: "Open — URGENT, needs human",
        caller: scenario.caller,
        need: beat >= 1 && base.need !== "—" ? base.need : `Urgent escalation — ${b.label}`,
        callback: "Needs human — urgent follow-up (simulated)",
        outcome: `Urgent guidance given — ${b.guidance}`,
      },
      turns,
      {
        needsHuman: true,
        priority: "Urgent",
        urgentBranch: branch,
        routeTo: {
          routedTo: "Nurse Alex",
          reason: "Urgent escalation — human follow-up (simulated)",
          rule: "R1",
        },
        events: [{
          type: "urgent-escalation",
          label: "Urgent escalation (simulated)",
          detail: `${b.label} — ${b.guidance}`,
          at: new Date().toISOString(),
        }],
      },
    );
    setTranscript(turns);
    setSafety(st);
    speakSafety(st);
  };

  const chooseSafety = (c: Choice, v?: { heard: string; talkSecs: number }) => {
    if (voice.listening) voice.stopListening("safety-choice");
    const withCaller = [...transcript, callerTurnFor(c, v)];
    const tag = c.tag ?? "";
    if (tag.startsWith("urgent-")) {
      fileUrgent(tag.slice("urgent-".length) as UrgentBranchId, withCaller);
      return;
    }
    if (tag.startsWith("faq-")) {
      const st: SafetyState = { view: "faq", faqTopic: tag.slice(4) as SafetyState["faqTopic"] };
      openSafety(st, withCaller);
      return;
    }
    switch (tag) {
      case "safety-urgent":
        openSafety({ view: "urgent" }, withCaller);
        return;
      case "safety-faq":
        openSafety({ view: "faq" }, withCaller);
        return;
      case "safety-queue": {
        const st: SafetyState = { view: "afterhours", queued: true };
        const turns = [...withCaller, { who: "PIP", text: safetyLine(st, profile, afterHoursNow).text }];
        const base = ticketRowsFor(scenario, beat, slot, action, preferred);
        fileSafetyTicket(
          {
            ...base,
            status: beat >= 1 ? base.status : "Open — after-hours morning queue",
            caller: scenario.caller,
            need: base.need === "—" ? declinedRowsFor(scenario).need : base.need,
            callback: `Morning queue — promised ${PROMISED_WINDOW}`,
          },
          turns,
          {},
        );
        setTranscript(turns);
        setSafety(st);
        speakSafety(st);
        return;
      }
      case "safety-continue": {
        const greeting = scenario.beats[0].pip({ slot: SLOTS[0], action: null });
        setTranscript([...withCaller, { who: "PIP", text: greeting }]);
        setSafety(null);
        if (voiceOn && !paused) speakLine(greeting, "b0");
        return;
      }
      case "safety-end":
        setTranscript(withCaller);
        backToPicker();
        return;
      default: // safety-back
        setTranscript(withCaller);
        setSafety(null);
        return;
    }
  };

  const submitIdentity = (name: string, second: string) => {
    const rec = verifyIdentity(name, second, caseReference);
    const caller: Turn = {
      who: scenario.caller,
      text: second.trim()
        ? `My name is ${name.trim()}, and my reference is ${second.trim()}.`
        : `My name is ${name.trim()}.`,
    };
    if (rec) {
      const existing = tickets.find((t) => t.id === filedIdRef.current);
      const disclosure = `${rec.summary}${
        existing && existing.slot !== "—"
          ? ` On this call's ticket ${existing.id}: ${existing.status}, slot ${existing.slot}.`
          : ""
      }`;
      const st: SafetyState = { view: "identity", identity: "verified", disclosure };
      const turns = [...transcript, caller, { who: "PIP", text: safetyLine(st, profile, afterHoursNow).text }];
      const base = ticketRowsFor(scenario, beat, slot, action, preferred);
      fileSafetyTicket(
        beat >= 1
          ? base
          : { ...base, status: "Open — identity verified (simulated)", caller: scenario.caller, need: "Appointment details — identity verified (simulated)" },
        turns,
        {
          identityState: "verified",
          events: [{
            type: "identity-verified",
            label: "Identity verified (simulated)",
            detail: "Two identifiers stated and matched — details shared",
            at: new Date().toISOString(),
          }],
        },
      );
      setTranscript(turns);
      setSafety(st);
      speakSafety(st);
      return;
    }
    const st: SafetyState = { view: "identity", identity: "failed" };
    const turns = [...transcript, caller, { who: "PIP", text: safetyLine(st, profile, afterHoursNow).text }];
    const base = ticketRowsFor(scenario, beat, slot, action, preferred);
    fileSafetyTicket(
      {
        ...base,
        status: "Open — identity not verified",
        caller: scenario.caller,
        need: "Appointment details — identity not verified; callback to number on file",
        callback: "Callback to the number on file (simulated)",
        outcome: "No details shared — identity not verified",
      },
      turns,
      {
        needsHuman: true,
        identityState: "failed",
        routeTo: {
          routedTo: "Priya — Reception",
          reason: "Identity callback — front desk owns number-on-file callbacks",
          rule: "R4",
        },
        events: [{
          type: "identity-failed",
          label: "Identity not verified (simulated)",
          detail: "No details shared — callback to number on file ticketed",
          at: new Date().toISOString(),
        }],
      },
    );
    setTranscript(turns);
    setSafety(st);
    speakSafety(st);
  };

  const savePhone = (formatted: string) => {
    setPhoneNumber(formatted);
    if (!filedIdRef.current) return;
    persistTicket(scenario, beat, slot, action, preferred, transcript, undefined, {
      caseReference: caseReference ?? undefined,
      phoneNumber: formatted,
      events: [{
        type: "phone-captured",
        label: "Callback phone captured (simulated)",
        detail: formatted,
        at: new Date().toISOString(),
      }],
    });
  };


  const start = (vid: VoiceId = voiceId) => {
    const ahState: SafetyState | null = afterHoursNow ? { view: "afterhours" } : null;
    const firstTurn: Turn[] = [
      {
        who: "PIP",
        text: ahState
          ? safetyLine(ahState, profile, true).text
          : scenario.beats[0].pip({ slot: SLOTS[0], action: null }),
      },
    ];
    /* Provisional number: the live panel shows the number this call will
       file under, but nothing is filed (and the counter not advanced)
       until the caller says something or the call is declined. */
    filedIdRef.current = null;
    setTicketId(`PIP-${peekTicketNumber()}`);
    setTranscript(firstTurn);
    setBeat(0);
    /* D-2: setBeat(0) is a no-op when beat is already 0, so the effect
       above would not re-fire and the hero pill / states strip would keep
       a previously clicked mood at call start. Sync them explicitly. */
    onStateChange(0);
    onFlowStep(scenario.beats[0].flow);
    setSlot(SLOTS[0]);
    setAction(null);
    setPreferred(null);
    setCaseReference(null);
    setSafety(ahState);
    lc.reset();
    cl.reset();
    ad.reset();
    op.reset();
    fd.reset();
    setPhoneNumber(null);
    setHandoff(null);
    setNegotiation(null);
    setNegotiated(false);
    setAgreedCallback(null);
    setNegResolved(null);
    setPaused(false);
    setDeclined(false);
    setElapsed(0);
    setCallbackScheduled(null);
    voice.resetVoice();
    if (voice.listening) voice.stopListening("call-started");
    setStarted(true);
    if (voiceOn)
      speakLine(firstTurn[0].text, ahState ? "afterhours-preamble" : "b0", vid);
  };

  /* Phase 8 nit: Replay resets the voice picker to the default
     (Warm US). Answering from the incoming screen keeps the picked
     voice — only Replay resets. */
  const replay = () => {
    setVoiceId("warm-us");
    start("warm-us");
  };

  const decline = () => {
    if (voice.listening) voice.stopListening("call-declined");
    setDeclined(true);
    /* Fix round: a decline must file its own ticket. filedIdRef still
       holds the previous call's number when Decline is reached from
       the picker after a completed call — reusing it overwrote that
       ticket (a Decline after Sam's cancel re-filed PIP-1003 as an
       Open message-taken ticket, destroying the Cancelled record).
       Claim a fresh number, mirroring start(). */
    filedIdRef.current = null;
    setCaseReference(null);
    setSafety(null);
    setPhoneNumber(null);
    setHandoff(null);
    setNegotiation(null);
    setNegotiated(false);
    setAgreedCallback(null);
    setNegResolved(null);
    setTicketId(`PIP-${peekTicketNumber()}`);
    persistTicket(scenario, 0, SLOTS[0], null, null, [], declinedRowsFor(scenario));
  };

  /* Phase 7: "Speak to a person" — PIP's Calm line offers the handoff.
     The offer goes in the transcript; the beat does not move. */
  const requestHandoff = () => {
    if (voice.listening) voice.stopListening("handoff-requested");
    setHandoff("offer");
    setTranscript((prev) => [...prev, { who: "PIP", text: HANDOFF_OFFER }]);
    if (voiceOn && !paused) speakLine(HANDOFF_OFFER, "handoff-offer");
  };

  const choose = (c: Choice, voiceInput?: { heard: string; talkSecs: number }) => {
    /* A tap answers the call — stop any live recognition first so PIP's
       next line is never picked up as the caller's reply. */
    if (voice.listening) voice.stopListening("choice-tapped");
    /* Phase 7: the handoff offer's own choices. Declining continues
       intake at the same beat; accepting runs the simulated handoff
       and flags the ticket "Needs human". */
    if (handoff === "offer") {
      const callerTurn: Turn = {
        who: scenario.caller,
        text: c.reply,
        ...(voiceInput
          ? {
              heard: voiceInput.heard,
              talkSecs: voiceInput.talkSecs,
              matched: true,
              matchedLabel: c.label,
            }
          : {}),
      };
      if (c.tag === "handoff-decline") {
        const beatLine = scenario.beats[beat].pip(ctx);
        const newTranscript = [
          ...transcript,
          callerTurn,
          { who: "PIP", text: beatLine },
        ];
        setTranscript(newTranscript);
        setHandoff(null);
        /* File only if this call already has a ticket — declining a
           handoff before the first reply files nothing (the transcript
           carries it until the first choice, as with voice capture). */
        if (filedIdRef.current)
          persistTicket(scenario, beat, slot, action, preferred, newTranscript, undefined, {
            caseReference: caseReference ?? undefined,
          });
        if (voiceOn && !paused)
          speakLine(beatLine, lineIdFor(scenario.id, beat, slot, action));
        return;
      }
      const newTranscript = [
        ...transcript,
        callerTurn,
        { who: "PIP", text: HANDOFF_DONE },
      ];
      setTranscript(newTranscript);
      setHandoff("done");
      const base = ticketRowsFor(scenario, beat, slot, action, preferred);
      persistTicket(
        scenario,
        beat,
        slot,
        action,
        preferred,
        newTranscript,
        {
          ...base,
          status: "Open — needs human",
          caller: scenario.caller,
          need: base.need === "—" ? declinedRowsFor(scenario).need : base.need,
          callback: "Needs human — team to follow up",
          outcome: "Handed off to a person (simulated) — needs human follow-up",
        },
        {
          caseReference: caseReference ?? undefined,
          needsHuman: true,
          events: [
            {
              type: "human-handoff",
              label: "Human handoff (simulated)",
              detail: "Caller asked to speak to a person — ticket flagged Needs human",
              at: new Date().toISOString(),
            },
          ],
        },
      );
      if (voiceOn && !paused) speakLine(HANDOFF_DONE, "handoff-done");
      return;
    }
    /* Phase 8: negotiation choices. Agreeing adds the callback to
       this same ticket; declining leaves post-call scheduling as the
       path. Either way the call proceeds to the thank-you beat. */
    if (negotiation) {
      const callerTurn: Turn = {
        who: scenario.caller,
        text: c.reply,
        ...(voiceInput
          ? {
              heard: voiceInput.heard,
              talkSecs: voiceInput.talkSecs,
              matched: true,
              matchedLabel: c.label,
            }
          : {}),
      };
      const nextBeat = finalBeat - 1;
      const beatLine = scenario.beats[nextBeat].pip(ctx);
      const agreed =
        c.tag === "callback-agree"
          ? negotiation.offerLabel
          : c.tag === "callback-alt"
            ? negotiation.altLabel
            : null;
      const resolved = agreed
        ? { line: NEG_AGREED, lineId: "neg-agreed" }
        : { line: NEG_DECLINED, lineId: "neg-declined" };
      const purpose = defaultPurposeFor(scenario.name);
      const newTranscript = [
        ...transcript,
        callerTurn,
        { who: "PIP", text: resolved.line },
        { who: "PIP", text: beatLine },
      ];
      setTranscript(newTranscript);
      setNegotiation(null);
      setNegotiated(true);
      setNegResolved(resolved);
      if (agreed) {
        setAgreedCallback({ label: agreed, purpose });
        setCallbackScheduled(agreed);
      }
      setBeat(nextBeat);
      persistTicket(
        scenario, nextBeat, slot, action, preferred, newTranscript,
        agreed
          ? {
              ...ticketRowsFor(scenario, nextBeat, slot, action, preferred),
              status: "Scheduled",
              callback: `Callback scheduled — ${torontoTime(agreed)}`,
            }
          : undefined,
        {
          caseReference: caseReference ?? undefined,
          ...(agreed
            ? {
                callbackAt: agreed,
                callbackPurpose: purpose,
                events: [
                  {
                    type: "callback-agreed-in-call",
                    label: "Callback agreed on the call",
                    detail: `${torontoTime(agreed)} · Purpose: ${purpose}`,
                    at: new Date().toISOString(),
                  },
                ],
              }
            : {}),
        },
      );
      if (voiceOn && !paused) speakLine(resolved.line, resolved.lineId);
      return;
    }
    const nextSlot = c.slotId ? SLOTS.find((s) => s.id === c.slotId) ?? slot : slot;
    const nextAction: Action = c.action ?? action;
    if (c.slotId) {
      setSlot(nextSlot);
      setPreferred(c.label);
    }
    if (c.action) setAction(nextAction);
    /* Phase 7: Maya confirms her case reference on the Curious beat. */
    if (c.caseRef) setCaseReference(c.caseRef);
    const next = Math.min(beat + 1, scenario.beats.length - 1);
    const nextCtx: Ctx = { slot: nextSlot, action: nextAction };
    const pipTurn: Turn | null =
      next > beat ? { who: "PIP", text: scenario.beats[next].pip(nextCtx) } : null;
    const newTranscript: Turn[] = [
      ...transcript,
      {
        who: scenario.caller,
        text: c.reply,
        /* Phase 6: a voice-matched choice keeps the raw heard words, the
           matched chip label, and the talk duration on the caller line. */
        ...(voiceInput
          ? {
              heard: voiceInput.heard,
              talkSecs: voiceInput.talkSecs,
              matched: true,
              matchedLabel: c.label,
            }
          : {}),
      },
      ...(pipTurn ? [pipTurn] : []),
    ];
    /* Phase 8: slot just confirmed — negotiate the callback in-call
       before "You're all set" (never on the cancel branch). The beat
       does not move until the caller answers the offer. */
    if (
      next === finalBeat - 1 &&
      nextAction !== "cancel" &&
      !negotiated &&
      handoff === null
    ) {
      const offer = negotiationFor();
      const withOffer: Turn[] = [
        ...transcript,
        newTranscript[transcript.length],
        { who: "PIP", text: offer.line },
      ];
      setTranscript(withOffer);
      setNegotiation(offer);
      persistTicket(
        scenario, beat, nextSlot, nextAction,
        c.slotId ? c.label : preferred, withOffer, undefined,
        { caseReference: c.caseRef ?? caseReference ?? undefined },
      );
      if (voiceOn && !paused) speakLine(offer.line, offer.lineId);
      return;
    }
    setTranscript(newTranscript);
    setBeat(next);
    persistTicket(
      scenario,
      next,
      nextSlot,
      nextAction,
      c.slotId ? c.label : preferred,
      newTranscript,
      /* Phase 8: an in-call agreed callback keeps the finished ticket
         Scheduled so the simulated outbound callback can run. */
      next === finalBeat && agreedCallback
        ? {
            ...ticketRowsFor(scenario, next, nextSlot, nextAction, preferred),
            status: "Scheduled",
            callback: `Callback scheduled — ${torontoTime(agreedCallback.label)}`,
          }
        : undefined,
      { caseReference: c.caseRef ?? caseReference ?? undefined },
    );
    if (pipTurn && voiceOn && !paused)
      speakLine(pipTurn.text, lineIdFor(scenario.id, next, nextSlot, nextAction));
  };

  const currentLineId =
    front !== null
      ? frontLine(front, profile).lineId
    : ops !== null
      ? opsLine(ops).lineId
    : admin !== null
      ? adminLine(admin, profile).lineId
    : clinical !== null
      ? clinicalLine(clinical).lineId
      : overlay !== null
      ? overlayLine(overlay, profile).lineId
      : safety !== null
      ? safetyLine(safety, profile, afterHoursNow).lineId
      : handoff === "offer"
      ? "handoff-offer"
      : handoff === "done"
        ? "handoff-done"
        : negotiation
          ? negotiation.lineId
          : negResolved && beat < finalBeat
            ? negResolved.lineId
            : lineIdFor(scenario.id, beat, slot, action);

  const togglePause = () => {
    if (paused) {
      setPaused(false);
      if (voiceOn) speakLine(pipLine, currentLineId);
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
      if (!paused) speakLine(pipLine, currentLineId);
    }
  };

  /* Switching voice re-speaks the current line in the new voice when the
     call is live and voice is on — the picker is a mode control, and the
     new voice should be heard immediately, not on the next beat. The new
     id is passed explicitly: setVoiceId hasn't re-rendered yet inside
     this handler, so speakLine's default would still be the old voice. */
  const changeVoice = (id: VoiceId) => {
    setVoiceId(id);
    if (started && voiceOn && !paused) speakLine(pipLine, currentLineId, id);
  };

  /* Fix round: return to the scenario picker (incoming screen) without
     starting a call. The picker is the hub for trying another scenario,
     and Decline lives on the incoming screen — so after a call ends
     (or the saved tickets are cleared) this is how the next scenario
     is reached, with no storage-clearing by hand. Resetting beat to 0
     re-fires the hero-pill / flow-strip effect for the picked scenario. */
  const backToPicker = () => {
    if (voice.listening) voice.stopListening("back-to-picker");
    stopSpeech();
    setStarted(false);
    setDeclined(false);
    setSafety(null);
    lc.reset();
    cl.reset();
    fd.reset();
    setPhoneNumber(null);
    setHandoff(null);
    setNegotiation(null);
    setNegotiated(false);
    setAgreedCallback(null);
    setNegResolved(null);
    setCaseReference(null);
    setBeat(0);
    setElapsed(0);
    setCallbackScheduled(null);
    setSelectedTicketId(null);
    /* Fix round (Defect 1): leaving the call screen must release the
       filed id, the same hole the Decline fix closed for Decline —
       backToPicker used not to reset filedIdRef, so the previous
       call's number stayed live after the call was left and any later
       file that skipped a fresh start() would reuse it and overwrite
       that finished ticket. No live call => no filed id; start() (or
       Decline) claims a fresh one. */
    filedIdRef.current = null;
    setTicketId(`PIP-${peekTicketNumber()}`);
  };

  const clearTickets = () => {
    clearTicketStore();
    clearLifecycleStore();
    clearClinicalStore(); clearAdminStore(); clearOpsStore(); clearFrontStore();
    setLifecycleTick((n) => n + 1);
    setTickets([]);
    setSelectedTicketId(null);
    /* Phase 5: clearing also clears the search boxes (inbox + dashboard
       via clearCount) — a stale query must never filter an empty list. */
    setTicketQuery("");
    setClearCount((c) => c + 1);
    /* Clearing also resets the demo / call state, so the scenario
       picker returns immediately — clearing + reload used to leave the
       call view in place with no way back to the picker. */
    backToPicker();
    setTicketId(`PIP-${peekTicketNumber()}`);
  };

  /* ---------- Phase 7: simulated outbound callback ----------
     Launch from the inbox detail, the dashboard row, or the ended-call
     screen after scheduling. The intro line is spoken from the launch
     click (a user gesture). Completing logs the outcome on the SAME
     ticket — exactly one ticket per call, earlier tickets untouched. */
  const launchCallback = (id: string) => {
    const t = loadTickets().find((x) => x.id === id);
    if (!t || !canSimulateCallback(t)) return;
    if (voice.listening) voice.stopListening("callback-launched");
    setCallbackSceneId(id);
    setCallbackSceneKey((k) => k + 1);
    const intro = callbackIntroFor(t);
    if (voiceOn && !paused) speakLine(intro.text, intro.lineId);
    window.setTimeout(() => {
      document
        .getElementById("callback-scene")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const writeCallbackTicket = (fn: (t: SavedTicket) => SavedTicket) => {
    if (!callbackSceneId) return;
    const list = loadTickets();
    const idx = list.findIndex((t) => t.id === callbackSceneId);
    if (idx < 0 || ticketBucket(list[idx].status) === "Cancelled") return;
    list[idx] = {
      ...fn(list[idx]),
      staffStatus: undefined,
      updatedAt: new Date().toISOString(),
    };
    setTickets(mergeWriteTickets(list));
  };
  const completeCallback = (kind: CallbackResultKind, turns: Turn[]) =>
    writeCallbackTicket((t) => applyCallbackResult(t, kind, turns));
  const abandonCallback = (turns: Turn[]) =>
    writeCallbackTicket((t) => applyCallbackAbandon(t, turns));

  /* Phase 4: the filed record for the current call's ticket — the same
     store the inbox, dashboard, and export read. */
  const liveTicketRecord = tickets.find((t) => t.id === ticketId) ?? null;
  const ticketBase = ticketRowsFor(scenario, beat, slot, action, preferred);
  /* The live panel reads status / callback from the filed record, not
     from the beat-derived rows alone: a change made from the inbox
     (Mark resolved, schedule a callback) must show here too. The
     beat-derived rows went stale — the panel kept "Scheduled" after the
     inbox said Resolved. While the call is still live each choice
     re-files the beat-derived status, so the stored status agrees with
     the live call; only after the call ends can the inbox and the panel
     diverge, and the store is the tie-breaker. The callbackScheduled
     override survives only as a fallback for a filed record storage
     failed to persist. */
  const liveExtras = liveTicketExtras(
    liveTicketRecord, phoneNumber,
    liveTicketRecord ? (reviewStateFor(liveTicketRecord) ?? undefined) : undefined,
    caseReference, afterHoursNow,
  );
  const ticket = liveTicketRecord
    ? {
        ...ticketBase,
        status: liveTicketRecord.status,
        callback: liveTicketRecord.callback,
        ...liveExtras,
      }
    : callbackScheduled
      ? {
          ...ticketBase,
          status: "Scheduled",
          callback: `Callback scheduled — ${torontoTime(callbackScheduled)}`,
          callbackAt: callbackScheduled,
          caseReference: caseReference ?? undefined,
        }
      : { ...ticketBase, caseReference: caseReference ?? undefined };
  const declinedBase = declinedRowsFor(scenario);
  const declinedTicket = liveTicketRecord
    ? {
        ...declinedBase,
        status: liveTicketRecord.status,
        callback: liveTicketRecord.callback,
        ...liveExtras,
      }
    : callbackScheduled
      ? {
          ...declinedBase,
          status: "Scheduled",
          callback: `Callback scheduled — ${torontoTime(callbackScheduled)}`,
          callbackAt: callbackScheduled,
        }
      : declinedBase;

  /* Phase 5 (O-1, Phase 4 QA): a ticket marked Resolved from the inbox
     while its call is still live is re-filed with the call's status on
     the next reply. The re-file rule is UNCHANGED — this only makes the
     behaviour visible while it can still happen, so staff don't think
     the app lost their work. After the call ends nothing re-files, so
     the hint shows only while the call is live and the filed status
     differs from the beat-derived status. */
  const liveStatusHint =
    started && beat < finalBeat && handoff === null && liveTicketRecord && liveTicketRecord.status !== ticketBase.status
      ? "Changed from the inbox — staff action wins: this live call will not overwrite that status. The transcript still files on the ticket."
      : null;

  /* Phase 6: total caller talk time for this call, from the transcript —
     undefined when nothing was captured, so no "0:00" noise. */
  const liveTalkSecs = hasVoiceTurns(transcript) ? talkTimeSecs(transcript) : undefined;

  const { heading: outcomeHeading, body: outcomeBody } =
    outcomeCopy(scenario.id, action, slot, agreedCallback, ticketId, torontoTime);

  /* Phase 4: the status filter and the search query combine — the
     search matches caller, ticket number, need, and keywords. */
  const filteredTickets = tickets
    .filter((t) => filter === "All" || ticketBucket(t.status) === filter)
    .filter((t) => ticketMatches(t, ticketQuery));
  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) ?? null;
  const callbackSceneTicket =
    tickets.find((t) => t.id === callbackSceneId) ?? null;
  /* Phase 7 fold: an open detail closes when filter/search excludes
     its ticket, instead of persisting under a filter that hides it. */
  useEffect(() => {
    if (
      selectedTicketId &&
      !filteredTickets.some((t) => t.id === selectedTicketId)
    )
      queueMicrotask(() => setSelectedTicketId(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, ticketQuery, tickets]);
  const countFor = (f: "All" | "Open" | "Scheduled" | "Resolved" | "Cancelled") =>
    f === "All" ? tickets.length : tickets.filter((t) => ticketBucket(t.status) === f).length;
  /* Phase 7: the outbound-callback action, wherever a Scheduled
     ticket is shown (ended call, declined view, inbox detail). */
  const simulateBtn = (t: SavedTicket | null) =>
    t && canSimulateCallback(t) ? (
      <button
        type="button"
        className="btn btn-primary simulate-callback-btn"
        onClick={() => launchCallback(t.id)}
        aria-label={`Simulate callback call for ticket ${t.id}`}
      >
        Simulate callback call
      </button>
    ) : null;

  /* Phase 10: overlay deps, refreshed every render by design. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    lc.bind({
      scenario, beat, slot, action, preferred, profile, transcript,
      filedTicketId: () => filedIdRef.current,
      setTranscript, voiceOn, paused, speakLine,
      stopListening: voice.stopListening, clearHeard: voice.clearHeard,
      setVoiceError: voice.setVoiceError,
      appendUtterance: (text, secs) => appendCallerUtterance(text, secs, false),
      isIOS: isIOSDevice,
      persist: (rows, turns, extra) =>
        persistTicket(scenario, beat, slot, action, preferred, turns, rows,
          { caseReference: caseReference ?? undefined,
            phoneNumber: phoneNumber ?? undefined, ...extra } as never),
      requestHandoff,
      onUrgent: (branch, turns) =>
        branch ? fileUrgent(branch as UrgentBranchId, turns) : openSafety({ view: "urgent" }, turns),
      bumpTick: () => setLifecycleTick((n) => n + 1),
    });
  });

  /* Phase 11/12: clinical + admin overlay deps, refreshed every
     render. Filing writes the ticket store directly — refresh the
     inbox state so panel/inbox/CC agree immediately. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const deps = {
      scenario, transcript, setTranscript, voiceOn, paused, speakLine,
      stopListening: voice.stopListening, clearHeard: voice.clearHeard,
      setVoiceError: voice.setVoiceError,
      appendUtterance: (text: string, secs: number) => appendCallerUtterance(text, secs, false),
      isIOS: isIOSDevice,
      onUrgent: (turns: Turn[]) => openSafety({ view: "urgent" }, turns),
      bumpTick: () => { setTickets(loadTickets()); setLifecycleTick((n) => n + 1); },
    };
    cl.bind(deps);
    ad.bind({ ...deps, profile });
    op.bind(deps);
    fd.bind({ ...deps, profile });
  });

  /* Opening a ticket from any queue clears any excluding filter /
     search first (Phase 7 detail-close fold). */
  const selectTicket = (id: string) => {
    setFilter("All");
    setTicketQuery("");
    setSelectedTicketId(id);
    document.getElementById("tickets")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <div className="demo-frame" aria-label="Interactive demo: simulated incoming call">
        <div className="demo-bar">
          <span className="demo-live">
            <i aria-hidden="true" /> INTERACTIVE DEMO
          </span>
          <ShareDemoButton />
          <span className="demo-note">
            {profile.name} · Simulated — no real calls, synthetic data only
          </span>
        </div>

        {!started ? (
          declined ? (
            <div className="demo-grid">
              <div className="call-panel">
                <div className="outcome">
                  <h3>Message taken — ticket {ticketId} is open</h3>
                  <p>
                    PIP took a message — {scenario.caller} called about{" "}
                    {scenario.id === "new-patient"
                      ? "booking a first visit"
                      : scenario.id === "reschedule"
                        ? "changing an appointment"
                        : "a missed appointment"}{" "}
                    and wants us to call back.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setDeclined(false)}
                  >
                    Back to incoming call
                  </button>
                  {/* Phase 7 fold: the declined view was a dead end. */}
                  <button type="button" className="btn btn-ghost" onClick={backToPicker}>
                    Try another scenario
                  </button>
                </div>
                {/* Phase 3: a declined (message-taken) ticket can be
                    scheduled for callback too. */}
                <CallbackScheduler
                  key={ticketId}
                  ticketId={ticketId}
                  onScheduled={scheduleCallback}
                  scheduledLabel={callbackScheduled}
                  scheduledPurpose={liveTicketRecord?.callbackPurpose ?? null}
                  defaultPurpose={defaultPurposeFor(scenario.name, "Message taken")}
                />
                {simulateBtn(liveTicketRecord)}
                <p className="demo-fineprint">
                  Simulated demo — no real calls, synthetic data only.
                </p>
              </div>
              <TicketPanel
                id={ticketId}
                rows={declinedTicket}
                assignee={liveTicketRecord?.assignee ?? null}
              />
            </div>
          ) : (
            <div className="incoming">
              <div
                className="scenario-picker"
                role="group"
                aria-label="Choose a call scenario"
              >
                <p className="scenario-label">Choose a scenario — simulated</p>
                {SCENARIOS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="scenario-card"
                    aria-pressed={scenarioId === s.id}
                    onClick={() => setScenarioId(s.id)}
                  >
                    <span className="scenario-tag">{s.tag}</span>
                    <b>{s.name}</b>
                    <small>
                      {s.caller} · {s.incomingSub}
                    </small>
                  </button>
                ))}
              </div>
              <div className="incoming-avatar" aria-hidden="true">
                {scenario.initials}
              </div>
              <p className="incoming-label">Incoming call</p>
              <h3>{scenario.caller}</h3>
              <p className="incoming-sub">{scenario.incomingSub}</p>
              <p className="incoming-practice">Answering for {profile.name}</p>
              <AfterHoursToggle on={afterHoursToggle} profile={profile} onChange={setAfterHoursToggle} />
              <VoicePicker voiceId={voiceId} onChange={changeVoice} centered />
              <div className="incoming-actions">
                <button type="button" className="btn btn-primary" onClick={() => start()}>
                  Answer the call
                </button>
                <button type="button" className="btn btn-ghost" onClick={decline}>
                  Decline
                </button>
              </div>
              <p className="demo-fineprint">
                Simulated demo — no real calls, synthetic data only. This
                simulated call may be recorded for the demo — please
                don&rsquo;t share real health information. PIP speaks
                with a natural pre-recorded voice; no microphone is used unless
                you tap the mic on the call screen — then your browser listens
                so you can speak a reply instead of tapping one. If the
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
                    {scenario.initials}
                  </span>
                  <div>
                    <strong>{scenario.caller}</strong>
                    <span>
                      {beat >= finalBeat || handoff === "done" ? "Call ended" : "On the call"} · {fmtElapsed(elapsed)}
                    </span>
                  </div>
                </div>
                <span className="state-pill">{STATE_NAMES[moodIndex]}</span>
              </div>

              <Waveform speaking={speaking} />

              <p className="pip-line" aria-live="polite">
                <span className="pip-who">PIP · {STATE_NAMES[moodIndex]}</span>
                {pipLine}
              </p>

              {voiceUnavailable && (
                <p className="voice-note" role="status">
                  Voice unavailable in this browser — showing text + waveform.
                </p>
              )}

              <PrivacyNotice
                seen={privacySeen}
                onGotIt={() => {
                  setPrivacySeen(true);
                  try { storageSet(PRIVACY_SEEN_KEY, "1"); } catch { /* in-memory only */ }
                }}
                onHear={() => { if (voiceOn && !paused) speakLine(PRIVACY_LINE, "privacy-notice"); }}
              />
              {safety ? (
                <SafetyExtra
                  safety={safety}
                  profile={profile}
                  afterHours={afterHoursNow}
                  presetRef={caseReference}
                  onIdentitySubmit={submitIdentity}
                />
              ) : null}

              <VoicePicker voiceId={voiceId} onChange={changeVoice} />

              {handoff === "done" ? (
                <div className="outcome">
                  <h3>Handed off — ticket {ticketId} needs a human</h3>
                  <p>
                    Simulated handoff — no real person was connected. Ticket{" "}
                    {ticketId} is flagged &ldquo;Needs human&rdquo; and is
                    assignable from the inbox below.
                  </p>
                  <button type="button" className="btn btn-primary" onClick={() => start()}>
                    Run it again
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={backToPicker}>
                    Try another scenario
                  </button>
                </div>
              ) : beat < finalBeat ? (
                <>
                  <VoiceInputPanel voice={voice} />
                  <div className="choices" role="group" aria-label={`Choose ${scenario.caller.split(" ")[0]}'s reply`}>
                    <p className="choices-label">
                      {overlay?.view === "late" && overlay.stage === "ask"
                        ? `Grace period: ${profile.lateGraceMinutes} minutes — later than that, the front desk decides (simulated).`
                        : `${scenario.caller.split(" ")[0]} replies — tap one to continue the call:`}
                    </p>
                    {(front
                      ? frontChoices(front)
                      : ops
                      ? opsChoices(ops)
                      : admin
                      ? adminChoices(admin)
                      : clinical
                      ? clinicalChoices(clinical)
                      : overlay
                      ? overlayChoices(overlay)
                      : safety
                      ? safetyChoices(safety)
                      : handoff === "offer"
                        ? HANDOFF_CHOICES
                        : negotiation
                          ? negotiationChoices(negotiation)
                          : scenario.beats[beat].maya(ctx)
                    ).map((c) => (
                      <button
                        key={c.label}
                        type="button"
                        className="chip"
                        onClick={() => (front ? fd.choose(c) : ops ? op.choose(c) : admin ? ad.choose(c) : clinical ? cl.choose(c) : overlay ? lc.choose(c) : safety ? chooseSafety(c) : choose(c))}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  {/* Phase 9–12 entry chips (app/admin.tsx EntryChips). */}
                  {safety === null && overlay === null && clinical === null && admin === null && ops === null && front === null && handoff === null && negotiation === null ? (
                    <EntryChips
                      onUrgent={() => openSafety({ view: "urgent" })}
                      onFaq={() => openSafety({ view: "faq" })}
                      onIdentity={() => openSafety({ view: "identity" })}
                      onConfirm={() => lc.open("confirm")}
                      onLate={() => lc.open("late")}
                      onClinical={() => cl.open()}
                      onAdmin={() => ad.open()}
                      onOperations={() => op.open()}
                      onFrontDesk={() => fd.open()}
                      onHandoff={requestHandoff}
                    />
                  ) : null}
                  {safety === null && overlay === null && clinical === null && admin === null && ops === null && front === null && beat >= 1 ? (
                    <PhoneCapture
                      current={liveTicketRecord?.phoneNumber ?? phoneNumber}
                      onSave={savePhone}
                      onHear={() => { if (voiceOn && !paused) speakLine(PHONE_ASK_LINE, "phone-ask"); }}
                    />
                  ) : null}
                </>
              ) : (
                <div className="outcome">
                  <h3>{outcomeHeading}</h3>
                  <p>{outcomeBody}</p>
                  {/* Phase 3: schedule a callback for this ticket — never
                      for a cancelled appointment (same rule as the inbox
                      detail view: a cancelled ticket is done). */}
                  {ticket.status !== "Cancelled" && (
                    <CallbackScheduler
                      key={ticketId}
                      ticketId={ticketId}
                      onScheduled={scheduleCallback}
                      scheduledLabel={callbackScheduled}
                      scheduledPurpose={liveTicketRecord?.callbackPurpose ?? null}
                      defaultPurpose={defaultPurposeFor(scenario.name)}
                    />
                  )}
                  {simulateBtn(liveTicketRecord)}
                  {ticket.status !== "Cancelled" && !liveTicketRecord?.phoneNumber ? (
                    <PhoneCapture
                      current={phoneNumber}
                      onSave={savePhone}
                      onHear={() => { if (voiceOn && !paused) speakLine(PHONE_ASK_LINE, "phone-ask"); }}
                    />
                  ) : null}
                  <button type="button" className="btn btn-primary" onClick={() => start()}>
                    Run it again
                  </button>
                  {/* Fix round: the picker used to be one-shot — after a
                      call only "Run it again" / "Replay call" existed,
                      both re-answering the same scenario, so a second
                      scenario (or Decline) needed a fresh browser
                      profile. This returns to the scenario picker, where
                      any scenario — and Decline — is reachable again. */}
                  <button type="button" className="btn btn-ghost" onClick={backToPicker}>
                    Try another scenario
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
                <button type="button" className="ctl" onClick={replay}>
                  Replay call
                </button>
                {/* Fix round: picker escape mid-call too — a restart
                    ("Run it again" / "Replay call") must never strand
                    the user in the same scenario with no way out until
                    the call ends. */}
                <button type="button" className="ctl" onClick={backToPicker}>
                  Try another scenario
                </button>
              </div>

              <div className="transcript" role="log" aria-label="Call transcript so far">
                {transcript.map((t, i) => (
                  <TranscriptTurn key={i} turn={t} />
                ))}
              </div>
            </div>

            {/* ---------- live ticket panel ---------- */}
            <TicketPanel
              id={ticketId}
              rows={ticket}
              assignee={liveTicketRecord?.assignee ?? null}
              hint={liveStatusHint}
              talkSecs={liveTalkSecs}
            />
          </div>
        )}
      </div>

      {/* Phase 7: the simulated outbound callback scene. */}
      {callbackSceneTicket && (
        <CallbackScene
          key={callbackSceneKey}
          ticket={callbackSceneTicket}
          speaking={speaking}
          voiceId={voiceId}
          onSpeak={(text, lineId) => {
            if (voiceOn && !paused) speakLine(text, lineId);
          }}
          onComplete={completeCallback}
          onAbandon={abandonCallback}
          onClose={() => {
            stopSpeech();
            setCallbackSceneId(null);
          }}
        />
      )}

      {/* ---------- Tickets inbox ---------- */}
      <section
        className="tickets"
        id="tickets"
        aria-label="Tickets inbox — every ticket filed in this browser"
      >
        <div className="tickets-head">
          <div>
            <p className="eyebrow">Tickets inbox</p>
            <h3>Every call, filed on a ticket.</h3>
            <p className="tickets-sub">
              Tickets from this browser&rsquo;s demo calls — Maya Patel, Jordan Lee
              and Sam Rivera — in the order they were filed. Saved in this browser
              only; simulated demo data, no real calls.
            </p>
          </div>
          {syncNotice ? (
            <p className="ticket-hint" role="status">{syncNotice}</p>
          ) : null}
          {tickets.length > 0 && (
            <button type="button" className="ctl" onClick={clearTickets}>
              Clear saved tickets
            </button>
          )}
        </div>

        <TicketSearchBar query={ticketQuery} onQuery={setTicketQuery}
          filter={filter} onFilter={setFilter} countFor={countFor} />

        {filteredTickets.length === 0 ? (
          <p className="ticket-empty">
            {tickets.length === 0
              ? "No tickets yet — answer a call above and PIP will file the ticket here."
              : ticketQuery.trim()
                ? `No tickets match “${ticketQuery.trim()}” — try another search, or clear the search.`
                : `No ${filter.toLowerCase()} tickets — try another filter.`}
          </p>
        ) : (
          <ul className="ticket-list">
            {filteredTickets.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className="ticket-item"
                  aria-pressed={selectedTicketId === t.id}
                  onClick={() => setSelectedTicketId(selectedTicketId === t.id ? null : t.id)}
                >
                  <span className="ticket-item-id">{t.id}</span>
                  <span className="ticket-item-caller">
                    {t.caller}
                    {/* Phase 7: callback time/purpose on the row. */}
                    {t.callbackAt ? (
                      <small className="row-callback">
                        Callback: {torontoTime(t.callbackAt)}
                        {t.callbackPurpose ? ` · ${t.callbackPurpose}` : ""}
                      </small>
                    ) : null}
                    {t.needsHuman ? (
                      <small className="row-callback">Needs human</small>
                    ) : null}
                    {t.lifecycleKind ? (
                      <small className="row-callback">
                        Lifecycle ({t.lifecycleKind}): {t.lifecycleState ?? t.appointmentLabel ?? ""}
                      </small>
                    ) : null}
                    {t.clinicalKind ? (
                      <small className="row-callback">
                        Clinical ({t.clinicalKind}): {t.clinicalState ?? ""} · {t.clinicalQueue ?? ""}
                      </small>
                    ) : null}
                    <AdminInboxLine t={t} />
                    <OpsInboxLine t={t} />
                    {t.priority === "Urgent" || t.afterHours || t.phoneNumber ? (
                      <small className="row-callback">
                        {t.priority === "Urgent" ? "Priority: Urgent" : ""}
                        {t.afterHours ? `${t.priority === "Urgent" ? " · " : ""}After hours · morning queue` : ""}
                        {t.phoneNumber ? ` · Phone (simulated): ${t.phoneNumber}` : ""}
                      </small>
                    ) : null}
                    <small className="row-callback">
                      {reviewStateFor(t)
                        ? `Review: ${reviewStateFor(t)}`
                        : "Cancelled"}
                      {t.assignee ? ` · ${t.assignee}` : ""}
                      {t.routedTo ? ` · Routed: ${t.routedTo}` : ""}
                    </small>
                  </span>
                  <span className="ticket-item-need">{t.need}</span>
                  <span className="ticket-status">{t.status}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {selectedTicket && (
          <div className="ticket-detail">
            <div className="ticket-detail-head">
              <h4>
                Ticket {selectedTicket.id} — {selectedTicket.caller}
              </h4>
              <button
                type="button"
                className="ctl"
                onClick={() => setSelectedTicketId(null)}
              >
                Close detail
              </button>
            </div>
            <TicketPanel
              id={selectedTicket.id}
              rows={{
                ...selectedTicket,
                reviewState: reviewStateFor(selectedTicket) ?? undefined,
              }}
              assignee={selectedTicket.assignee ?? null}
              talkSecs={
                hasVoiceTurns(selectedTicket.transcript)
                  ? talkTimeSecs(selectedTicket.transcript)
                  : undefined
              }
            />
            {/* Phase 4: assign, mark resolved, add a note. Cancelled
                tickets get no actions (see TicketActions). */}
            <TicketActions
              ticket={selectedTicket}
              onAssign={assignTicket}
              onResolve={resolveTicket}
              onAddNote={addTicketNote}
            />
            {/* Phase 3: schedule a callback for this ticket from the inbox.
                Cancelled tickets are never scheduled. */}
            {selectedTicket.status !== "Cancelled" && (
              <CallbackScheduler
                key={selectedTicket.id}
                ticketId={selectedTicket.id}
                onScheduled={scheduleCallback}
                scheduledLabel={
                  inboxScheduled[selectedTicket.id] ?? selectedTicket.callbackAt ?? null
                }
                scheduledPurpose={selectedTicket.callbackPurpose ?? null}
                defaultPurpose={
                  selectedTicket.callbackPurpose ??
                  defaultPurposeFor(selectedTicket.scenario, selectedTicket.outcome)
                }
              />
            )}
            {simulateBtn(selectedTicket)}
            <ReviewPanel
              ticket={selectedTicket}
              onReview={reviewTicket}
              onApprove={approveTicket}
              onAdjustSlot={adjustSlot}
              onAdjustCallback={adjustCallback}
              onApplyRouting={applyRouting}
            />
            <TicketTimeline ticket={selectedTicket} />
            <h5>Call transcript</h5>
            {selectedTicket.transcript.length === 0 ? (
              <p className="ticket-empty">No transcript — the call was declined, so PIP took a message instead.</p>
            ) : (
              <div className="transcript" role="log" aria-label={`Transcript for ticket ${selectedTicket.id}`}>
                {selectedTicket.transcript.map((turn, i) => (
                  <TranscriptTurn key={i} turn={turn} />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ---------- Phase 8: staff review queue ---------- */}
      <ReviewQueue tickets={tickets} onSelectTicket={selectTicket} />

      {/* ---------- Phase 10: appointment lifecycle ---------- */}
      <LifecycleSection
        tickets={tickets}
        setTickets={setTickets}
        profile={profile}
        tick={lifecycleTick}
        onSummary={setLifecycleSummary}
        onSelectTicket={selectTicket}
      />

      {/* ---------- Phase 11: clinical-adjacent queues ---------- */}
      <ClinicalSection
        tickets={tickets}
        setTickets={setTickets}
        tick={lifecycleTick}
        onSummary={setClinicalSummary}
        onSelectTicket={selectTicket}
      />

      {/* ---------- Phase 12: admin, coverage & money queues ---------- */}
      <AdminSection tickets={tickets} setTickets={setTickets} tick={lifecycleTick}
        onSummary={setAdminSummary} onSelectTicket={selectTicket} profile={profile} />

      {/* ---------- Phase 13: call-center operations queues ---------- */}
      <OperationsSection tickets={tickets} setTickets={setTickets} tick={lifecycleTick}
        onSummary={setOpsSummary} onSelectTicket={selectTicket} />

      {/* ---------- Phase 14: recalls & check-in/out queues ---------- */}
      <FrontDeskSection tickets={tickets} setTickets={setTickets} tick={lifecycleTick}
        onSummary={setFrontSummary} onSelectTicket={selectTicket} profile={profile} />

      {/* ---------- Phase 4: business dashboard ----------
          Call history, ticket counts, export, and the business profile —
          all from the same ticket list as the inbox above. */}
      <Dashboard
        liveCall={
          started && beat < scenario.beats.length - 1 && handoff !== "done"
            ? {
                caller: scenario.caller,
                need: liveTicketRecord?.need ?? scenario.name,
                elapsedSecs: elapsed,
                ticketId,
              }
            : null
        }
        tickets={tickets}
        profile={profile}
        onProfileSave={handleProfileSave}
        searchResetKey={clearCount}
        onSimulateCallback={launchCallback}
        lifecycleSummary={lifecycleSummary}
        clinicalSummary={clinicalSummary}
        adminSummary={adminSummary}
        operationsSummary={opsSummary}
        frontDeskSummary={frontSummary}
        onSelectTicket={selectTicket}
      />
    </>
  );
}
