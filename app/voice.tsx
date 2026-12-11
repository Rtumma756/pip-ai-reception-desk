"use client";

import { useEffect, useRef, useState } from "react";

import type { Choice, Turn } from "./demo";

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

const STOPWORDS = new Set(
  "a an the i id i'd i'll i'm ive it its it's this that please hi hello hey thanks thank you so much really very just can could would will want need like get me my for to of in on at and or but if then now".split(
    " ",
  ),
);

const normSpeech = (s: string): string =>
  s
    .toLowerCase()
    // Strip apostrophes first ("it's" -> "its"): replacing them with a
    // space would turn "it's maya" into "it s maya", which no `it'?s`
    // pattern matches. "that's perfect" still matches /that'?s perfect/.
    .replace(/'/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const contentTokens = (s: string): string[] =>
  normSpeech(s)
    .split(" ")
    .filter((t) => t && !STOPWORDS.has(t));

/* Fuzzy-match spoken words to one of the current reply chips. Returns
   the matched Choice, or null when nothing matches well enough.
   Explicit keyword rules run first (slot / yes / cancel / name /
   intent), then a token-overlap score — a choice needs at least two
   shared content words and a score of 0.4, so "Thursday" alone (one
   word, ambiguous between morning and afternoon) never picks a slot. */
const DIGIT_WORDS: Record<string, string> = {
  zero: "0", oh: "0", one: "1", two: "2", three: "3", four: "4",
  five: "5", six: "6", seven: "7", eight: "8", nine: "9",
};

/* Phase 7: Maya's case-reference beat. The caller confirms the last
   digit of 1042 / 1043 — by digit ("2", "1042"), by word ("two",
   "one zero four two"), or by ending ("it ends in three"). Hearing
   BOTH candidates, or neither, is a no-match: the matcher never
   guesses a reference. Returns undefined when these choices are not
   reference choices (the caller then runs the normal rules). */
function matchCaseReference(spoken: string, choices: Choice[]): Choice | null | undefined {
  const refChoices = choices.filter((c) => c.caseRef);
  if (refChoices.length === 0) return undefined;
  const tokens = normSpeech(spoken).split(" ").filter(Boolean);
  const digits = tokens.map((t) => DIGIT_WORDS[t] ?? t).join("");
  const mentioned = refChoices.filter((c) => {
    const ref = c.caseRef as string;
    const last = ref.slice(-1);
    if (digits.includes(ref)) return true;
    /* Suffix spoken as digits/words: "four two", "0 4 2", "ends in 2". */
    if (digits.length >= 2 && ref.endsWith(digits.slice(-2)) && digits.slice(-1) === last && /42|43|042|043/.test(digits)) return true;
    if (new RegExp(`\\b(ends in|last digit( is)?|digit is) ${last}\\b`).test(` ${tokens.map((t) => DIGIT_WORDS[t] ?? t).join(" ")} `)) return true;
    /* Bare last digit/word as the whole answer: "two", "3". */
    if (tokens.length === 1 && (DIGIT_WORDS[tokens[0]] ?? tokens[0]) === last) return true;
    return false;
  });
  /* D-8 audit: a negated reference is not a confirmation ("not 1042"
     must never pick 1042). With a negation present, only a positively
     asserted reference after it counts ("not 1042, it ends in three"
     -> 1043); anything else clarifies. */
  const text = tokens.join(" ");
  if (/\b(not|dont|do not|never|no)\b/.test(text)) {
    const asserted = refChoices.filter((c) => {
      const ref = c.caseRef as string;
      const last = ref.slice(-1);
      const word = Object.keys(DIGIT_WORDS).find((k) => DIGIT_WORDS[k] === last);
      return new RegExp(
        `\\b(ends in|last digit( is)?|digit is|its|it is) (${last}|${word}|${ref})\\b`,
      ).test(text);
    });
    return asserted.length === 1 && !new RegExp(`\\b(not|dont|do not|never|no) (its |it is )?(${asserted[0]?.caseRef})\\b`).test(text)
      ? asserted[0]
      : null;
  }
  return mentioned.length === 1 ? mentioned[0] : null;
}

export function matchSpeechToChoice(spoken: string, choices: Choice[]): Choice | null {
  const n = ` ${normSpeech(spoken)} `;
  if (!n.trim()) return null;
  /* Phase 7 tagged choices (case reference, human handoff, callback
     scene) match on their own rules first — before the slot rules,
     where a bare "two" would otherwise read as the 2:00 p.m. slot. */
  const refMatch = matchCaseReference(spoken, choices);
  if (refMatch !== undefined) return refMatch;
  const byTag = (tag: string) => choices.find((c) => c.tag === tag) ?? null;
  if (byTag("handoff-decline") || byTag("handoff-accept")) {
    /* D-8 audit: negation must not guess the opposite chip — "don't
       get someone" / "not a person" decline the handoff, "not sure"
       clarifies, and contradictory "no, get someone" clarifies. */
    const keepGoing = /\b(keep going|continue|carry on|stay)\b/.test(n) &&
      !/\b(dont|do not|not|never) (keep going|continue|carry on|stay)\b/.test(n);
    const negatedPerson =
      /\b(dont|do not|not|never)( \w+){0,2} \b(person|human|someone|anyone)\b/.test(n) ||
      /\bno (person|human|someone|anyone)\b/.test(n) ||
      /\b(dont|do not) (need|want|get)\b/.test(n);
    const wantsPerson = !negatedPerson &&
      /\b(person|human|someone|get someone|someone on the line)\b/.test(n);
    const bareNo = /^\s*(no|nope|nah)\b/.test(n) && !/\b(no problem|not a problem|no worries)\b/.test(n);
    const yesWord = /\b(no problem|not a problem|no worries)\b/.test(n) || /\b(yes|yeah|yep)\b/.test(n) ||
      (/\bsure\b/.test(n) && !/\bnot sure\b/.test(n)) ||
      (/\bplease\b/.test(n) && !/\bplease (dont|do not|not)\b/.test(n) && !/\b(dont|do not) please\b/.test(n));
    if (/\b(not sure|dont know|not really|maybe)\b/.test(n) && !keepGoing && !wantsPerson)
      return null;
    if (keepGoing || negatedPerson) {
      if (wantsPerson) return null; // contradictory: clarify
      return byTag("handoff-decline");
    }
    if (bareNo) return wantsPerson || yesWord ? null : byTag("handoff-decline");
    if (wantsPerson || yesWord) return byTag("handoff-accept");
    return null;
  }
  /* Phase 8: in-call callback negotiation — agree / alternative /
     decline. The matcher never guesses (D-1 day/time consistency,
     D-8 negation/counter-offer):
     - an explicit day/time counter-offer is evaluated before a bare
       "no" ("no, tomorrow morning instead" picks the alternative,
       it does not decline the callback entirely);
     - a negation guard runs before the yes rules ("don't add it"
       and "not perfect" must never agree);
     - clear declines ("don't add it", "no callback", "don't call
       me", "no thanks" — the decline chip's own words) decline;
     - ambiguous negations ("not perfect", "not really", "not
       today" with no explicit alternative) no-match and clarify,
       beat stays, no callback/status change. */
  if (byTag("callback-agree") || byTag("callback-alt") || byTag("callback-decline")) {
    const agree = byTag("callback-agree");
    const alt = byTag("callback-alt");
    const parse = (c: Choice | null) => {
      const label = (c?.label ?? "").toLowerCase();
      return {
        day: label.includes("tomorrow") ? "tomorrow" : label.includes("today") ? "today" : null,
        hour: /10:00/.test(label) ? 10 : /4:00/.test(label) ? 16 : /3:00/.test(label) ? 15 : null,
        part: /10:00 a\.m\./.test(label) ? "morning" : "afternoon",
      };
    };
    const text = n.trim();
    /* Scoped negation: remove negated day/time phrases ("not today",
       "not tomorrow morning", "today doesn't work") from the
       positive reading and remember what was negated, so a chip the
       caller just ruled out can never be picked, while an explicit
       alternative after it still can ("not today, tomorrow
       morning" -> the tomorrow-morning alternative). A bare leading
       "no" is NOT scoped negation of what follows — it rejects the
       offer, and what follows is the counter-offer. */
    const negated = new Set<string>();
    let positive = ` ${text} `;
    positive = positive.replace(
      /\b(?:not|dont|do not|never)\s+(?:on\s+|at\s+)?(today|tomorrow)(?:\s+(morning|afternoon))?(?:\s+at\s+(ten|three|four|10|3|4))?\b/g,
      (_m, day: string, part?: string, hour?: string) => {
        negated.add(day);
        if (part) negated.add(part);
        if (hour) negated.add(hour);
        return " ";
      },
    );
    positive = positive.replace(
      /\b(?:not|dont|do not|never)\s+(?:at\s+)?(morning|afternoon|ten|three|four|10|3|4)\b/g,
      (_m, v: string) => { negated.add(v); return " "; },
    );
    positive = positive.replace(
      /\b(today|tomorrow|morning|afternoon)\s+(?:doesnt|does not|wont|will not|isnt|is not)(?:\s+(?:work|good|perfect|ok|okay))?\b/g,
      (_m, v: string) => { negated.add(v); return " "; },
    );
    const days = ["today", "tomorrow"].filter((d) => new RegExp(`\\b${d}\\b`).test(positive));
    const hours = [10, 16, 15].filter((h) =>
      h === 10 ? /\b(10|ten)\b/.test(positive)
      : h === 16 ? /\b(4|four)\b/.test(positive)
      : /\b(3|three)\b/.test(positive));
    const parts = ["morning", "afternoon"].filter((p) => new RegExp(`\\b${p}\\b`).test(positive));
    /* Contradictory/ambiguous day-time combos never guess. */
    if (days.length > 1 || hours.length > 1 || parts.length > 1) return null;
    const saidDay = days[0] ?? null;
    const saidHour = hours[0] ?? null;
    const saidPart = parts[0] ?? null;
    const hourWord = (h: number | null) => h === 10 ? "ten" : h === 16 ? "four" : h === 15 ? "three" : null;
    const consistent = (c: Choice | null): boolean => {
      if (!c) return false;
      const p = parse(c);
      if (saidDay && p.day !== saidDay) return false;
      if (saidHour !== null && p.hour !== saidHour) return false;
      if (saidPart && p.part !== saidPart) return false;
      /* A chip matching a value the caller negated is ruled out,
         even if the same value is also asserted ("not tomorrow,
         tomorrow morning" is contradictory, not a counter-offer). */
      if (p.day && negated.has(p.day) && saidDay === p.day) return false;
      if (p.part && negated.has(p.part) && saidPart === p.part) return false;
      const hw = hourWord(p.hour);
      if (hw && (negated.has(hw) || negated.has(String(p.hour === 10 ? 10 : p.hour === 16 ? 4 : 3))) && saidHour === p.hour) return false;
      return true;
    };
    const clearDecline =
      /\b(no callback|no thanks|no thank you|not needed|not necessary|no need|dont need|do not need|dont want|do not want|dont add|do not add|never add|dont call|do not call|never call|dont bother|skip it|skip that|skip the callback|decline)\b/.test(n);
    const noProblem = /\b(no problem|not a problem|no worries|not bad)\b/.test(n);
    const ambiguousNegation = !noProblem &&
      /\b(not|dont|do not|doesnt|does not|wont|will not|isnt|never|nope|nah|cant|cannot)\b/.test(n);
    const yes = noProblem ||
      /\b(yes|yeah|yep|sure|works|perfect|ok|okay|fine|great|good|add it|add that|that works|sounds good)\b/.test(positive);
    /* Explicit time counter-offer / exact time answer first — before
       any bare-"no" decline and before the yes rules, so "yes but
       tomorrow morning" picks the alternative, not the offer. A
       clear decline alongside a time is contradictory: clarify. */
    if (saidHour !== null || saidPart) {
      if (clearDecline) return null;
      const hits = [agree, alt].filter((c) => consistent(c));
      return hits.length === 1 ? hits[0] : null;
    }
    if (clearDecline) return byTag("callback-decline");
    /* Bare "no" with nothing after it declines; "no" plus anything
       that is not an explicit counter-offer above clarifies ("no,
       tomorrow" / "no, not today" never guess a chip). */
    if (/^(no|nope|nah|skip)$/.test(text)) return byTag("callback-decline");
    if (/^no\b/.test(text) && !noProblem) return null;
    /* Negation guard before yes: "not perfect" / "not really" /
       "that doesn't work" / "not today" clarify, never agree. */
    if (ambiguousNegation) return null;
    if (yes) {
      if (/\bno\b/.test(text) && !noProblem) return null; // "yeah no": clarify
      return consistent(agree) ? agree : null;
    }
    return null; // bare day word / anything else: clarify, never guess
  }
  if (
    byTag("callback-confirm") || byTag("callback-change") ||
    byTag("callback-book") || byTag("callback-help")
  ) {
    /* D-8 audit: same negation-guessing class — "not perfect" must
       not confirm, "don't change it" must not change, "don't book
       Thursday" must not book, "no help needed" must not pick help.
       Booked scene is binary (confirm vs different time), so an
       explicit negated-other ("don't change it", "that doesn't
       work") resolves to the remaining chip; message scene
       (book vs help) is not exhaustive, so a bare negation there
       clarifies instead of guessing. */
    const text = n.trim();
    const bookedScene = !!(byTag("callback-confirm") || byTag("callback-change"));
    /* Scoped negation only: "don't/not/never" within two words of
       the keyword, or an immediate "no <keyword>" ("no change",
       "no help"). A bare leading "no" is a rejection of the offer,
       not negation of what follows ("no, I need a different time"
       is the change chip's own reply). */
    const neg = (re: RegExp) =>
      new RegExp(`\\b(dont|do not|not|never)( \\w+){0,2} ${re.source}`).test(n) ||
      new RegExp(`\\bno ${re.source}`).test(n);
    const changeWords = /\b(different|change|another time|reschedule)\b/;
    const helpWords = /\b(help|person|human|someone|something else)\b/;
    const bookWords = /\b(book|thursday|ten thirty|10\s*30)\b/;
    const confirmWords = /\b(yes|yeah|yep|sure|works|confirm|still|perfect|ok|okay|fine|no problem)\b/;
    const ambiguous = /\b(not sure|dont know|not really|maybe|not perfect|not ok|not okay|not fine)\b/.test(n);
    const changePos = changeWords.test(n) && !neg(changeWords);
    const helpPos = helpWords.test(n) && !neg(helpWords);
    const bookPos = bookWords.test(n) && !neg(bookWords);
    const confirmPos = confirmWords.test(n) && !ambiguous &&
      !/\b(dont|do not|not|never) (confirm|book)\b/.test(n) &&
      !/\b(doesnt|does not|wont|will not) work\b/.test(n);
    if (bookedScene) {
      const doesntWork = /\b(doesnt|does not|wont|will not) work\b/.test(n);
      const negatedChange = neg(changeWords);
      if (changePos && confirmPos) return null; // contradictory
      if (changePos || doesntWork) return byTag("callback-change");
      if (negatedChange && !ambiguous) return byTag("callback-confirm");
      if (/^(no|nope|nah)$/.test(text)) return byTag("callback-change");
      if (/^no\b/.test(text)) return /\bno problem\b/.test(text) ? byTag("callback-confirm") : confirmPos ? null : byTag("callback-change");
      if (ambiguous) return null;
      if (confirmPos) return byTag("callback-confirm");
      return null;
    }
    /* Message scene: book Thursday vs help with something else. */
    if (bookPos && helpPos) return null; // contradictory
    if (helpPos) return byTag("callback-help");
    if (bookPos) {
      /* "no, book Thursday" is an explicit counter, not a negation
         of booking; a negated booking was already excluded above. */
      return byTag("callback-book");
    }
    if (confirmPos && (!/\bno\b/.test(text) || /\bno problem\b/.test(text))) return byTag("callback-book");
    return null; // bare "no" / negations / ambiguous: clarify
  }
  const bySlot = (id: NonNullable<Choice["slotId"]>) =>
    choices.find((c) => c.slotId === id) ?? null;
  const byAction = (a: Exclude<Choice["action"], undefined>) =>
    choices.find((c) => c.action === a) ?? null;
  const byLabel = (re: RegExp) =>
    choices.find((c) => re.test(c.label.toLowerCase())) ?? null;

  /* D-8 audit (slot confirmation + slot pick + cancel): scoped
     negated phrases are removed before the keyword rules run, so
     "don't book it" / "don't cancel it" / "not Thursday morning" /
     "that's not perfect" can never pick the chip they negate, while
     an explicit alternative after the negation still can ("not
     Thursday morning, Thursday afternoon instead"). A bare leading
     "no" is not scoped negation ("no, Thursday morning instead"
     is a counter-offer). Token-overlap never runs under a negation
     — overlap is exactly how a negated phrase would guess. */
  const hasNegation = /\b(not|dont|do not|never|didnt|isnt|doesnt|wont)\b/.test(n);
  let p = n;
  p = p.replace(/\b(?:not|dont|do not|never)\s+(?:do\s+|want\s+)?(?:thursday|wednesday)(?:\s+(?:morning|afternoon))?\b/g, " ");
  p = p.replace(/\b(?:not|dont|do not|never)\s+(?:morning|afternoon|sooner|earlier|two|ten thirty|9\s*15|10\s*30|2\s*00)\b/g, " ");
  p = p.replace(/\b(?:not|dont|do not|never|didnt|isnt)\s+(?:please\s+)?(?:cancel|book|move|rebook|change|reschedule|miss|missed|perfect|right|sure|correct|great)\b/g, " ");
  p = p.replace(/\b(?:not|isnt)\s+(?:a\s+)?(?:new patient|first visit|check up|maya(?: patel)?|jordan(?: lee)?|sam(?: rivera)?)\b/g, " ");
  p = p.replace(/\b(?:not sure|dont know|not really)\b/g, " ");

  // Cancel is a destructive branch — only ever match it to the cancel
  // chip. At the cancel-confirm beat there is no action chip ("Yes,
  // cancel it" / "Yes, that's right"), so fall through to the
  // confirmation rules instead of returning a null action match.
  if (/\bcancel\b/.test(p) && byAction("cancel")) return byAction("cancel");
  /* Two different slot signals with neither negated is ambiguous
     ("Thursday morning or afternoon") — clarify, never guess. */
  const slotSignals = [
    /\bwednesday\b|\bsooner\b|\bearlier\b|as soon as possible|\b9:?\s*15\b|\bnine fifteen\b/.test(p),
    (/\bthursday\b/.test(p) && /\bmorning\b/.test(p)) || /\b10:?\s*30\b/.test(p) || /\bten thirty\b/.test(p),
    (/\bthursday\b/.test(p) && /\bafternoon\b/.test(p)) || /\btwo\b/.test(p) || /\b2:?\s*00\b/.test(p),
  ].filter(Boolean).length;
  if (slotSignals > 1) return null;
  // Slot picks: "Thursday morning" / "Thursday afternoon" / "Wednesday"
  // / "sooner". "Sooner" is the Wednesday slot in every scenario.
  if (
    /\bwednesday\b/.test(p) ||
    /\bsooner\b/.test(p) ||
    /\bearlier\b/.test(p) ||
    /as soon as possible/.test(p) ||
    /\b9:?\s*15\b/.test(p) ||
    /\bnine fifteen\b/.test(p)
  )
    return bySlot("wed-am");
  if (/\bthursday\b/.test(p) && /\bmorning\b/.test(p)) return bySlot("thu-am");
  if (/\bthursday\b/.test(p) && /\bafternoon\b/.test(p)) return bySlot("thu-pm");
  if (/\b10:?\s*30\b/.test(p) || /\bten thirty\b/.test(p)) return bySlot("thu-am");
  if (/\b2:?\s*00\b/.test(p) || /\btwo (o'clock|pm)\b/.test(p) || /\btwo\b/.test(p))
    return bySlot("thu-pm");
  // Confirmation: "yes" / "that's perfect" / "please book it" / "move it".
  // The specific phrasing picks its own chip first ("please book it" is
  // the book-it chip, not the first yes chip) — the chips are near
  // synonyms, but the caller's words should land on the chip that says
  // them.
  if (/please book/.test(p) || /book it/.test(p))
    return byLabel(/book it/) ?? byLabel(/^yes/);
  if (/please move/.test(p) || /move it/.test(p))
    return byLabel(/move it/) ?? byLabel(/^yes/);
  /* Specific confirmation phrasing picks its own chip ("yes, that's
     right" is not the "Yes, cancel it" chip just because both start
     with yes). */
  if (/that'?s perfect/.test(p)) return byLabel(/that'?s perfect/) ?? byLabel(/^yes/);
  if (/that'?s right/.test(p)) return byLabel(/that'?s right/) ?? byLabel(/^yes/);
  if (/\bcancel it\b/.test(p)) return byLabel(/cancel it/) ?? byLabel(/^yes/);
  if (/^(yes|yeah|yep|yup|sure|correct|absolutely)\b/.test(p.trim()))
    return byLabel(/^yes/);
  // Names. "It's Maya" picks the "It's Maya Patel" chip; a bare name
  // picks the bare-name chip.
  if (/\bit'?s maya\b/.test(p)) return byLabel(/^it'?s maya/) ?? byLabel(/maya patel/);
  if (/\bmaya patel\b/.test(p)) return byLabel(/maya patel/);
  if (/\bit'?s jordan\b/.test(p)) return byLabel(/^it'?s jordan/) ?? byLabel(/jordan lee/);
  if (/\bjordan lee\b/.test(p)) return byLabel(/jordan lee/);
  if (/\bit'?s sam\b/.test(p)) return byLabel(/^it'?s sam/) ?? byLabel(/sam rivera/);
  if (/\bsam rivera\b/.test(p)) return byLabel(/sam rivera/);
  // Intents at beat 0 / beat 2. Rebook is checked before "missed":
  // "I need to rebook" contains neither "missed" nor "rebook" in the
  // other chip, but the shared /missed|rebook/ pattern used to return
  // the missed chip first for a rebook utterance (wrong chip).
  if (/\brebook\b/.test(p)) return byLabel(/rebook/);
  if (/\bmissed\b/.test(p)) return byLabel(/missed/);
  if (/\bnew patient\b/.test(p) || /\bfirst visit\b/.test(p))
    return byLabel(/first visit|new patient/);
  if (/\bcheck-?up\b/.test(p) && /\bthursday\b/.test(p)) return byLabel(/check-up/);
  if (/\bchange\b/.test(p) || /\breschedule\b/.test(p)) return byLabel(/change|reschedule/);
  if (/\bno thanks?\b/.test(n)) return null;
  if (/\bthank/.test(p)) {
    // "Great, thanks so much" is its own chip, not the "Thank you!" chip.
    if (/\bgreat\b/.test(p)) return byLabel(/great/) ?? byLabel(/^thank/);
    return byLabel(/^thank/);
  }
  // Token-overlap fallback: at least 2 shared content words, score ≥ 0.4.
  // Never under a negation (D-8): overlap would guess the negated chip.
  if (hasNegation) return null;
  const spokenTokens = contentTokens(spoken);
  let best: Choice | null = null;
  let bestScore = 0;
  for (const c of choices) {
    const choiceTokens = new Set(contentTokens(`${c.label} ${c.reply}`));
    const shared = spokenTokens.filter((t) => choiceTokens.has(t)).length;
    const score = choiceTokens.size ? shared / Math.min(choiceTokens.size, 6) : 0;
    if (shared >= 2 && score > bestScore) {
      best = c;
      bestScore = score;
    }
  }
  return bestScore >= 0.4 ? best : null;
}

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
    const raw = localStorage.getItem(DIAG_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DiagEvent[]) : [];
  } catch {
    return [];
  }
}

export function logVoiceDiag(event: string, detail = ""): DiagEvent[] {
  try {
    const list = loadDiag();
    list.push({ t: new Date().toISOString(), event, detail: detail.slice(0, 200) });
    while (list.length > 100) list.shift();
    localStorage.setItem(DIAG_KEY, JSON.stringify(list));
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
