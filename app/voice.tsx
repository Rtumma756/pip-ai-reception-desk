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

/* D-9: negation scoping over explicit values/actions.
   The D-8 scoped patterns only recognised a negation immediately
   before a day/time ("not today", "not Thursday morning"). Natural
   phrasings put verbs/fillers between the cue and the value
   ("don't book Thursday morning", "not in the morning", "can't make
   it today at three"), put the cue after the value ("today at three
   doesn't work", "ten is no good"), or use a bare "no <value>"
   ("no ten"). In every case the explicit value must be removed from
   the positive reading before any explicit-value rule fires, while a
   distinct explicit alternative can still match ("not Thursday
   morning, Thursday afternoon instead"; "no cancel, Thursday
   afternoon"). Re-asserting the negated value is contradictory and
   clarifies. Anything the stripper cannot scope is caught by the
   callers' unscoped-negation guards: clarify, never guess. */
type NegatedCombo = {
  day?: string;
  part?: string;
  hour?: number;
  slot?: string;
  actions: string[];
};
type NegationStrip = {
  positive: string;
  negated: NegatedCombo[];
  removed: boolean;
  hasNegation: boolean;
};
const NEG_CUE_SRC =
  "(?:not|dont|do not|doesnt|does not|cant|cannot|can not|wont|will not|isnt|is not|didnt|did not|never)";
const NEG_VALUE_SRC =
  "(?:half past ten|quarter past nine|half ten|(?:today|tomorrow|thursday|wednesday|monday|tuesday|friday|saturday|sunday)(?: (?:morning|afternoon))?(?: at (?:ten|three|four|10|3|4)(?: (?:am|pm|oclock))?)?|(?:morning|afternoon)|ten thirty|10 30|nine fifteen|9 15|(?:at )?(?:ten|three|four|10|3|4|two|2 00)(?: (?:am|pm|oclock))?|sooner|earlier)";
const NEG_ACTION_SRC =
  "(?:cancel|book|move|rebook|change|reschedule|confirm|add|call|help|choose|pick|reserve|grab|claim|missed|miss|perfect|right|correct|great|yes|yeah|yep|okay|ok|fine|new patient|first visit|check up|maya patel|maya|jordan lee|jordan|sam rivera|sam|person|human|someone|callback)";
const NEG_FILLER_SRC =
  "(?:please|really|actually|just|in|on|at|the|a|an|to|for|it|that|this|do|make|want|need|like|go|come|have|take|pick|choose|select|set|put|be|available|fit|fits|suit|suits|manage|get|keep|use|try|going|gonna|able|think|know|sure|ever|way|chance|all|any|anything|me|my|us|again|back|about|with|from|into|onto|i|we|you|can|could|will|would|am|is|are|was|were|see|myself|making|doing|getting|coming|attending|seem|seems|reserve|save|secure|grab|claim|fix|plan|organize|organise|opt|choosing|picking|opting|reserving|grabbing|claiming)";
/* D-13 noun mediation: the negated action's object may be a full noun
   phrase — determiner/possessive + adjective + appointment-class OR
   person-class noun ("my daughter", "the appointment") — optionally
   carrying a relative clause ("the appointment I have / that I made",
   "the visit we booked"), a participial ("scheduled/booked for …"),
   or a with/for phrase ("my visit with the doctor", "an appointment
   for my son"), before the preposition + value. Negation scopes over
   the whole object phrase to the value, however it is mediated. */
const PERSON_NOUN_SRC =
  "(?:daughter|son|wife|husband|spouse|partner|fiance|fiancee|boyfriend|girlfriend|mother|father|mum|mom|dad|brother|sister|friend|colleague|boss|manager|supervisor|assistant|secretary|receptionist|employee|teammate|roommate|housemate|landlord|tenant|client|patient|student|teacher|doctor|dentist|nurse|therapist|lawyer|accountant|child|kid|baby|grandmother|grandfather|grandma|grandpa|aunt|uncle|cousin|neighbour|neighbor|carer|caregiver)s?";
const OBJECT_NOUN_SRC =
  `(?:appointment|check up|checkup|callback|call|visit|slot|booking|meeting|session|${PERSON_NOUN_SRC})`;
const RELATIVE_CLAUSE_SRC =
  "(?:(?:that|which|who) )?(?:i|we|you|he|she|they)(?: have| has| had| ve)? (?:booked|made|got|scheduled|arranged|need|want|have|has|had|asked for)";
const OBJECT_NP_SRC =
  `(?:me|us|him|her|them|it|that|this|my|your|his|their|our)? ?(?:in|for|to|on|at)? ?(?:in|for|to|on|at)? ?(?:a|an|the|any|my|your|his|her|their|our|this|that)? ?(?:early|late|new|next|first|follow up|regular|routine|other|same|existing|current|upcoming)? ?${OBJECT_NOUN_SRC}? ?(?:${RELATIVE_CLAUSE_SRC} )? ?(?:(?:scheduled|booked|arranged|set|planned) (?:for|on|at) )? ?(?:(?:with|for) (?:the|a|an|my|your|his|her|their|our)? ?(?:doctor|dentist|nurse|clinic|${PERSON_NOUN_SRC}) )? ?(?:from (?:(?:today|tomorrow|thursday|wednesday|monday|tuesday|friday|saturday|sunday)(?: (?:morning|afternoon))?|(?:ten|three|four|two|10|3|4)(?: (?:am|pm|oclock))?) )? ?(?:in|for|to|on|at)? ?(?:for|to|on|at)? ?`;
const NEG_TARGET_SRC =
  `(?:${NEG_ACTION_SRC} ${OBJECT_NP_SRC}${NEG_VALUE_SRC}|${NEG_VALUE_SRC}|${NEG_ACTION_SRC})`;
const NEG_OR_SRC = `(?: (?:or|nor) ${NEG_TARGET_SRC})*`;

function parseNegatedSpan(span: string): NegatedCombo[] {
  return span
    .split(/\b(?:or|nor)\b/)
    .map((seg) => {
      const combo: NegatedCombo = { actions: [] };
      const day = seg.match(/\b(today|tomorrow|thursday|wednesday)\b/)?.[1];
      const part = seg.match(/\b(morning|afternoon)\b/)?.[1];
      if (day) combo.day = day;
      if (part) combo.part = part;
      if (/\bten thirty\b|\b10 30\b|\bhalf past ten\b|\bhalf ten\b/.test(seg)) {
        combo.day = "thursday"; combo.part = "morning"; combo.hour = 10; combo.slot = "thu-am";
      } else if (/\bnine fifteen\b|\b9 15\b|\bquarter past nine\b|\bsooner\b|\bearlier\b/.test(seg)) {
        combo.day = "wednesday"; combo.part = "morning"; combo.slot = "wed-am";
      } else if (/\btwo\b|\b2 00\b/.test(seg)) {
        combo.day = "thursday"; combo.part = "afternoon"; combo.slot = "thu-pm";
      } else {
        const hour = seg.match(/\b(ten|three|four|10|3|4)\b/)?.[1];
        if (hour) combo.hour = hour === "ten" || hour === "10" ? 10 : hour === "four" || hour === "4" ? 16 : 15;
      }
      if (combo.day === "thursday" && combo.part === "morning") combo.slot = "thu-am";
      if (combo.day === "thursday" && combo.part === "afternoon") combo.slot = "thu-pm";
      if (combo.day === "wednesday") combo.slot = "wed-am";
      for (const a of [
        "cancel", "book", "move", "rebook", "change", "reschedule", "confirm",
        "add", "call", "help", "missed", "miss", "perfect", "right", "correct",
        "great", "yes", "yeah", "yep", "okay", "ok", "fine", "person", "human",
        "someone", "callback", "maya", "jordan", "sam",
      ]) {
        if (new RegExp(`\\b${a}\\b`).test(seg)) combo.actions.push(a);
      }
      if (/\bnew patient\b/.test(seg)) combo.actions.push("new patient");
      if (/\bfirst visit\b/.test(seg)) combo.actions.push("first visit");
      if (/\bcheck up\b/.test(seg)) combo.actions.push("check up");
      return combo;
    })
    .filter((c) => c.day || c.part || c.hour !== undefined || c.slot || c.actions.length > 0);
}

/* D-13/D-14 trailing predicative negation class: a copula (or, for
   the strongest predicates, no copula) + rejection predicate negates
   the value/action before it ("ten is out", "Thursday morning is
   ruled out / crossed off / a write-off", "three ruled out"). The
   class is rejection predicates generally, not a phrase list for
   one round: ruled/crossed/struck/vetoed/rejected/excluded/scrapped/
   shelved, off-limits/out-of-the-question/non-starter/write-off,
   impossible/unavailable/unworkable/impractical/inconvenient. */
const REJECTION_PRED_SRC =
  "(?:out|off|impossible|not possible|unavailable|not available|not an option|off the table|off limits|out of the question|a no go|a non starter|non starter|not happening|not going to happen|not on|a no|dead in the water|ruled out|crossed off|crossed out|struck off|a write off|write off|vetoed|rejected|excluded|eliminated|discounted|dismissed|scrapped|shelved|binned|canned|unworkable|infeasible|not feasible|not viable|not doable|impractical|inconvenient|unsuitable|bad|terrible|awful|dead|over|done|gone|finished|past|history|toast|kaput|a goner|off the cards|not on the cards|a non runner|non runner|not a runner|a dud|dud|bust|a bust|washout|hopeless|pointless|useless|no use)";
const PREDICATIVE_NEG_SRC =
  `(?:(?:is|are|was|were) ${REJECTION_PRED_SRC}|(?:ruled out|crossed off|crossed out|struck off|a write off|off limits|out of the question|dead in the water|toast|kaput|off the cards))`;

/* Source phrases name where a move/counter-offer comes FROM, not
   the target ("move it from Friday to Thursday morning", "Thursday
   morning instead of Thursday afternoon", "call me from three to
   ten"): explained material, removed before value/residue analysis
   when a target value remains. */
const SOURCE_PHRASE_RE =
  /\b(?:from|instead of|rather than) (?:the )?(?:(?:today|tomorrow|thursday|wednesday|monday|tuesday|friday|saturday|sunday)(?: (?:morning|afternoon))?(?: at (?:ten|three|four|two|10|3|4)(?: (?:am|pm|oclock))?)?|(?:ten|three|four|two|10|3|4)(?: (?:am|pm|oclock))?)\b/g;
const stripSourcePhrases = (text: string): string =>
  text.replace(SOURCE_PHRASE_RE, " ").replace(/\s+/g, " ").trim();

function stripNegatedExplicit(text: string): NegationStrip {
  let positive = ` ${text.trim()} `;
  const negated: NegatedCombo[] = [];
  let removed = false;
  const record = (span: string): string => {
    removed = true;
    negated.push(...parseNegatedSpan(span));
    return " ";
  };
  const trailingVerb =
    "(?:work|works|good|perfect|ok|okay|fine|suit|suits|fit|fits|right|possible|available|help|do|fly|cut it)?";
  /* D-13 trailing predicative negation: "ten is out", "Thursday
     afternoon is off", "Thursday morning move is impossible", "a
     different time is not an option" — a copula + rejection
     predicate (out/off/impossible/not possible/unavailable/no go/
     not happening/…) negates the value/action before it, exactly as
     "doesn't work" does. */
  const predicativeNeg = PREDICATIVE_NEG_SRC;
  /* Trailing negation first, so its cue cannot scope over a following
     alternative ("today at three doesn't work, tomorrow at ten"). */
  positive = positive.replace(
    new RegExp(
      `\\b(?:${NEG_ACTION_SRC} ${OBJECT_NP_SRC})?${NEG_VALUE_SRC} ?(?:(?:move|appointment|slot|booking|callback|call|visit|check up|checkup|meeting|session) ?){0,3}(?:(?:is|are|was|were)? ?(?:(?:doesnt|does not|wont|will not|isnt|is not|cant|cannot|can not) ?${trailingVerb}|(?:not|no) (?:work|works|good|perfect|ok|okay|fine|suit|suits|fit|fits|right|possible|available|help|do))|${predicativeNeg})\\b${NEG_OR_SRC}`,
      "g",
    ),
    record,
  );
  positive = positive.replace(
    new RegExp(
      `\\b${NEG_ACTION_SRC} (?:it|that|this)? ?(?:(?:is|are|was|were)? ?(?:(?:doesnt|does not|wont|will not|isnt|is not|cant|cannot|can not) ?${trailingVerb}|(?:not|no) (?:work|works|good|perfect|ok|okay|fine|suit|suits|fit|fits|right|possible|available|help|do))|${predicativeNeg})\\b`,
      "g",
    ),
    record,
  );
  positive = positive.replace(/\s+/g, " ");
  /* Negated cancel/change is a rejected action; a following slot is
     the alternative ("don't cancel, Thursday morning"; "no cancel,
     Thursday afternoon"). Only the cue+action span is removed. */
  positive = positive.replace(/\b(?:not|dont|do not|no) (cancel|change)\b/g, record);
  positive = positive.replace(/\s+/g, " ");
  /* D-15 rejection verbs: "scratch/scrap/forget/ditch/skip <value>"
     negates that value exactly as a cue does, so a distinct stated
     alternative after it is picked ("scratch Thursday morning,
     Thursday afternoon instead") and the rejected value alone
     clarifies. "Scratch that, Thursday afternoon" is a correction
     (pronoun object), not a negation of the alternative. */
  positive = positive.replace(
    new RegExp(`\\b(?:scratch|scrap|forget|ditch|nix|bin|drop|skip) (?:the )?${NEG_TARGET_SRC}\\b${NEG_OR_SRC}`, "g"),
    record,
  );
  positive = positive.replace(/\s+/g, " ");
  /* Pre-negation with verb/filler mediation. */
  positive = positive.replace(
    new RegExp(
      `\\b${NEG_CUE_SRC}(?: ${NEG_FILLER_SRC}){0,8}? ${NEG_TARGET_SRC}\\b${NEG_OR_SRC}`,
      "g",
    ),
    record,
  );
  positive = positive.replace(/\s+/g, " ");
  /* Bare "no <value/action>" ("no ten", "no Thursday morning"),
     except a counter-offer marked with instead/but ("no, tomorrow
     morning instead" is the alternative, not a negated value). */
  /* A bare-"no" counter-offer marked with instead is positive, so
     the no-pattern does not run at all there — otherwise regex
     backtracking would strip a shorter prefix of the value phrase
     ("no Thursday" out of "no Thursday morning instead"). */
  if (!/\bno\b.*\binstead\b/.test(text.trim())) {
    positive = positive.replace(
      new RegExp(
        `\\bno(?: (?:way|chance))?(?: ${NEG_FILLER_SRC}){0,4}? ${NEG_TARGET_SRC}\\b${NEG_OR_SRC}(?! (?:instead|but)\\b)`,
        "g",
      ),
      record,
    );
  }
  /* Predicative negation ("ten is out") carries no cue word, so it
     must still register as a negation — otherwise the token-overlap
     fallback would guess the ruled-out chip from the raw words. */
  const hasNegation =
    new RegExp(`\\b(?:${NEG_CUE_SRC}|no|nope|nah)\\b`).test(` ${text.trim()} `) ||
    new RegExp(`\\b${PREDICATIVE_NEG_SRC}\\b`).test(text.trim());
  return {
    positive: positive.replace(/\s+/g, " ").trim(),
    negated,
    removed,
    hasNegation,
  };
}

const NEGATION_IDIOM =
  /\b(no problem|not a problem|no worries|not bad|no doubt|cant wait|no complaints|no matter what|why not|no question|without question|without fail|no ifs or buts|come what may)\b/;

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
/* D-12/D-13 structural hedge guard: a hedged, conditional, or
   otherwise non-committal utterance clarifies at every beat instead
   of committing — the matcher never guesses. Synonym lists kept
   leaking (-ly hedges in D-12, non-ly hedges/conditionals in D-13),
   so the guard is built from grammatical classes, anywhere in the
   utterance, leading or trailing:
   - any unrecognised -ly adverbial (tentatively, provisionally,
     hypothetically, conceivably, presumably, apparently, ...);
     clear/emphatic -ly words are whitelisted;
   - conditional/dependency clauses (if/unless/provided/assuming/
     depending on/subject to/contingent/pending/in case/as long as/
     barring/permitting/when-or-once-I-…/should-my-shift-…);
   - epistemic-verb frames (I suspect/assume/imagine/believe/feel/
     fear/hope/expect/wonder/bet …), evidential frames (as far as I
     know, for all I know, from what I hear, it seems/appears);
   - uncertainty nouns/adjectives in construction (at a guess,
     chances/odds are, in all likelihood, tentative/provisional/
     unsure/undecided, my hunch/feeling is …);
   - partial-commitment frames (in a way, on balance, to some
     extent, for the most part, leaning towards, aiming/hoping for,
     pencil me in, or so / give or take, -ish approximators);
   - fortune/wish frames (with luck, fingers crossed, god willing,
     all being well, touch wood).
   Polite-request conditionals addressed to PIP ("Thursday morning
   if possible / if you have it", "as soon as possible", "how about
   Thursday") and positive idioms ("no doubt", "can't wait") are
   commitments, not hedges, and are stripped before the test. */
const HEDGE_EXEMPT =
  /\b(as soon as possible|if possible|if available|if you have it|if you can|if you could|if you dont mind|if you would|when you can|how about|no doubt|without doubt|no question|without question|without fail|come what may|why not|one hundred percent|a hundred percent|hundred percent|sounds like a plan|changed my mind|trust me|believe me|hand on heart|cross my heart|mark my words|final answer|end of story|no ifs or buts|rain or shine|come rain or shine|hell or high water|no matter what|whatever happens|sure thing|you bet|crystal clear|lock it in|sign me up|count me in|put me down|done deal|full stop|bottom line|truth be told|no two ways about it|signed sealed delivered|signed sealed and delivered|done and dusted|you have my word|no problem|not a problem|no worries|cant wait|no complaints|sounds good|sounds great|sounds perfect|sounds fine|without a doubt|hands down|beyond doubt|beyond a doubt|for certain|for definite|dead certain|in no uncertain terms|make no mistake|rest assured|take my word|top notch|first class|first rate|no rush|if you please|may i (?:have|book|take|get|reserve|choose|pick|grab|claim|secure|save|fix|plan|organise|organize)|might i (?:have|book|take)|(?:could|can) i (?:have|book|take|get|reserve|choose|pick|grab|claim|secure|save|fix)|(?:would|could|can) you (?:please )?(?:book|put|add|confirm|reserve|schedule|arrange|move))\b/g;
const HEDGE_CLASS: RegExp[] = [
  /* hedge adverbs / modals / approximators */
  /\b(maybe|perhaps|possibly|probably|likely|might|may|perchance|sort of|kind of|more or less|not sure|dont know|not really|or so|give or take)\b/,
  /\b\w+ish\b/,
  /\b(around|about) (ten|three|four|two|thursday|wednesday|today|tomorrow|morning|afternoon|10|3|4|2)\b/,
  /* conditional / dependency clauses, anywhere */
  /\b(if|unless|provided|providing|assuming|supposing|depending|depends|depend|contingent|conditional|pending|barring|permitting|allowing|cooperating|in case|as long as|so long as|on condition|subject to|in the event|short of a|failing that|up to (my|the|you|him|her|them))\b/,
  /\b(when|once|until|before) (i|we)\b/,
  /\bshould (my|the|things|work|that) \w+ (change|fall through|not work|go wrong)\b/,
  /\b(were|had) (i|it|that) to\b/,
  /\b(hinges|hinging|rests|resting|reliant|relies|relying) on\b/,
  /\b(awaiting|waiting on|waiting for) (confirmation|approval|my|the|a|an)\b/,
  /\b(need|have|got) to check\b|\bcheck with (?!you\b|pip\b)|\bask (my|the) (boss|wife|husband|partner|manager|team|daughter|son|mother|father)\b/,
  /* epistemic-verb frames */
  /\b(i|we)( would| d| will)? (say|guess|suppose|reckon|think|believe|suspect|assume|imagine|feel|fear|hope|expect|wonder|bet|dare say)\b/,
  /\b(id|wed) (say|guess|reckon|think|suppose|imagine)\b/,
  /^(guess|suppose|suspect|assume|imagine|believe|hope|bet|reckon) \b/,
  /\b(i|we) (am|m|are) (not sure|unsure|uncertain|undecided|torn|hesitant|not certain|not convinced|not committed)\b/,
  /\bnot (fully|entirely|completely) (sure|certain|convinced|committed)\b/,
  /\b(unsure|uncertain|undecided|unconfirmed|tentative|provisional|hypothetical|hesitant)\b/,
  /\bi doubt\b|\bdoubt (it|that)\b/,
  /* evidential / hearsay frames */
  /\b(as far as i (know|recall|remember|can tell)|for all i know|to my knowledge|from what i (hear|heard|know|gather|understand)|by all accounts|word is|i hear|ive heard|they say|people say|in theory|in principle)\b/,
  /\b(seems|appears)\b|\b(looks|sounds|feels) like\b/,
  /* uncertainty nouns in construction */
  /\b(at a guess|a guess|best guess|my guess|chances are|odds are|in all likelihood|likelihood|probability|possibility)\b/,
  /\bmy (hunch|feeling|impression|suspicion|assumption|bet) (is|was)?\b/,
  /\b(hunch|guess) is\b/,
  /* partial-commitment frames */
  /\b(in a way|in some way|in some sense|in a sense|to some extent|to a degree|in part|for the most part|by and large|all things considered|on balance|in general|as a rule|leaning|inclined|tend to|tending|aiming|hoping|trying to|pencil)\b/,
  /\b(best case|worst case|at best|at worst|in an ideal world|wait and see|see how (it|things) go|play it by ear|up in the air|not set in stone)\b/,
  /* fortune / wish frames */
  /\b(with (any |a bit of |some )?luck|fingers crossed|god willing|all being well|all going well|everything being well|going to plan|touch wood|knock on wood|hopefully)\b/,
  /* tentative modals in construction ("could we do …" is a request) */
  /\b(could be|could possibly|should be|should work|would have thought)\b/,
  /* D-14 provisional-time frames: a value held only for now / at this
     stage / as things stand is not a commitment, wherever it sits */
  /\b(for now|for the moment|for the time being|at this stage|at this point|at the moment|as things stand|as it stands|as of now|to be confirmed|to be decided|to be arranged|to be sorted|to be finalised|to be finalized|to be agreed|to be checked|to be verified|yet to confirm|in my book|still to confirm|not yet confirmed|until further notice|in the meantime|meanwhile|interim|temporary|provisional arrangement)\b/,
  /\b(plan [ab]|backup plan|back up plan|the idea is|idea is|intention is|in mind|on my mind|working assumption|working hypothesis|on the assumption|on the basis|on the understanding|assumption is)\b/,
  /* D-14 epistemic frames: gut/instinct/figure/say-so constructions,
     off-record and top-of-head framings, memory framings */
  /\b(my gut|gut says|gut feeling|instinct|intuition|something tells me|off the top of my head|top of my head|dont quote me|off the record|at first glance|at first blush|on paper|in my head|from memory|if memory serves|my read is|my take is|educated guess|rough guess|rough estimate|i estimate|i figure|we figure|i want to say|lets say|let us say|shall we say|call it|gun to my head|forced to (pick|choose|guess)|hard to say|hard to tell|who knows)\b/,
  /^\s*say\b/,
  /* D-14 odds / chance constructions (hundred percent is exempt) */
  /\b(ten to one|nine times out of ten|times out of ten|in most cases|most cases|fifty fifty|50 50|coin toss|coin flip|on the fence|fence sitting|good chance|fair chance|strong chance|chance of|chances of|percent|per cent)\b/,
  /* D-14 dependency / approval-pending frames */
  /\b(run it by|run it past|run that by|run that past|clear it with|clear that with|check it with|talk to my|talk to the|speak to my|speak to the|confirm with my|confirm with the|get approval|need approval|approval from|permission from|need permission|sign off|signed off|green light|blessing from|all else equal|everything else equal|other things equal|absent any|no hiccups|weather holding|traffic holding|babysitter willing|shift willing|work willing|willing)\b/,
  /* D-14 aiming / wishing / approximator frames */
  /\b(shooting for|gunning for|cross my fingers|crossing my fingers|crossed fingers|i wish|we wish|praying|i pray|ish|approx|approximately|roughly|ballpark|in the region of|second thoughts|cold feet|rethinking|reconsidering|wavering|dithering|flip flopping|not certain|not convinced|an option|is an option|confirmation|dependent|preference only|just a preference|only a preference|not my call|not up to me|on hold|around then|about then|let you know|get back to you|check back)\b/,
  /\bnot (yet )?(confirmed|agreed|sorted|decided|finalised|finalized)\b/,
  /\b(will|ill) confirm\b|\bconfirm (later|soon|shortly)\b/,
  /* D-15 dependency frames: a dependency verb + with + any party
     ("confirm with work", "verify with my boss", "discuss with my
     partner") is pending someone else, whoever the party is —
     confirming/checking WITH PIP ("with you") is the commitment
     itself and stays clear. "Let me confirm/check/see…" and
     "ask <party>" are the same pending-dependency class. */
  /\b(confirm|verify|check|consult|discuss|clear) (it |that |this )?with (?!you\b|pip\b)/,
  /\b(speak|talk) (to|with) (my|the|a|an|work|him|her|them|someone|anyone)\b/,
  /\blet (me|us) (confirm|verify|check|ask|consult|see|look|think|discuss)\b/,
  /\bask (my|the|a|an|work|him|her|them|someone|anyone|around)\b/,
  /\bcheck (my|the) (diary|calendar|schedule|rota|roster)\b|\blook (at|in) (my|the) (diary|calendar|schedule)\b|\b(see|check|verify) if\b/,
  /\bget back\b|\btouch base\b|\bcheck in with\b/,
  /* D-15 qualifier frames: the value is offered only loosely */
  /\b(so to speak|as it were|in a manner of speaking|loosely speaking|broadly speaking|strictly speaking|generally speaking|in quotes|quote unquote|so called)\b/,
  /* D-15 hypothetical frames: were-inversion, up-to-me, given the
     choice — the caller describes a preference they do not control */
  /\bup to (me|us|mine|my|the|you|him|her|them|work|fate|chance)\b/,
  /\bwere (it|that|this|the choice|i|we)\b|\b(choice|pick|preference) (were|was) mine\b|\b(choice|pick|preference) would be\b|\bgiven (the|a) choice\b|\bin a perfect world\b|\bmine to (choose|decide|pick)\b/,
  /* D-15 epistemic frames built from benign verbs: "I take it…",
     leading "take it…", "I make it…" estimate rather than commit
     ("I'll take it" / "make it Thursday" accept and stay clear) */
  /\bi take it\b|^\s*take it\b|\bi make it\b|\b(i|we) (gather|presume|understand that|trust that)\b|\bfrom what i (see|tell)\b|\bas i (see|understand) it\b/,
  /* D-15 modal suitability: could/would/might/should + suit/work/
     fit is tentative ("Thursday morning could suit"); present
     "works/suits/fits" commits, and "would be perfect" accepts */
  /\b(could|would|might|may|should|ought to) (suit|work|fit)\b|\b(could|might) be (ok|okay|fine|good|perfect|great|suitable|convenient)\b/,
  /* D-15 partial-commitment frames */
  /\b(on the whole|all in all|in the main|more often than not|as often as not|in large part|to a large extent)\b/,
  /\bopt(ing|ed)? out\b|\b(plan|intention) is\b/,
];
const LY_OK = new Set([
  "really", "actually", "definitely", "certainly", "absolutely",
  "exactly", "finally", "clearly", "only", "early", "family",
  "apply", "reply", "daily", "weekly", "monthly", "friendly",
  "surely", "gladly", "happily", "positively", "naturally",
  "readily", "kindly", "eagerly", "firmly", "warmly", "fully",
  "completely", "entirely", "totally", "truly", "please",
  "literally", "honestly", "frankly", "perfectly", "lovely",
   "shortly", "immediately", "instantly", "wonderfully", "precisely",
  "basically", "obviously", "simply", "firstly", "secondly",
  "thirdly", "lastly", "undoubtedly", "unquestionably",
  "indubitably", "assuredly", "marvellously", "splendidly",
  "amazingly", "fabulously", "terrifically", "superbly",
  "delightfully", "pleasantly", "sweetly", "neatly", "handily", "fly",
]);
function hasHedge(text: string): boolean {
  const t = ` ${text.trim().replace(HEDGE_EXEMPT, " ").replace(/\s+/g, " ").trim()} `;
  if (HEDGE_CLASS.some((re) => re.test(t))) return true;
  return t.split(/\s+/).some((w) => /^[a-z]+ly$/.test(w) && !LY_OK.has(w));
}

/* D-13 third-party booking: a booking/move/callback for someone
   other than the caller ("book my daughter in for Thursday",
   "call my wife at ten", "book her in Thursday morning") clarifies —
   the demo books the caller, and guessing a third party's slot is
   exactly the guess the matcher must never make. */
function hasThirdPartyBooking(text: string): boolean {
  const t = ` ${text.trim()} `;
  return (
    /* action on/for a third party, possessive included ("move my
       brother's appointment…", "cancel my mother's appointment",
       "call my assistant at three", "help my son…") */
    new RegExp(
      `\\b(book|move|reschedule|rebook|change|schedule|arrange|add|call|ring|phone|confirm|cancel|help)\\b( \\w+){0,4} \\b(my|his|her|their|our) ${PERSON_NOUN_SRC}\\b`,
    ).test(t) ||
    new RegExp(`\\bfor (my|his|her|their|our) ${PERSON_NOUN_SRC}\\b`).test(t) ||
    /\b(book|move|reschedule|rebook|schedule|arrange|call|ring|phone|help) (him|her|them)\b/.test(t) ||
    /* third party as subject of the need/preference ("my husband
       needs Thursday morning", "my wife would like Thursday
       afternoon", "she wants Thursday") — the demo books the
       caller, never a mediated third party */
    new RegExp(
      `\\b(my|his|her|their|our) ${PERSON_NOUN_SRC}\\b( \\w+){0,3} \\b(needs|need|wants|want|would|likes|like|prefers|prefer|is|has|missed|cancelled|canceled)\\b`,
    ).test(t) ||
    /\b(he|she|they) (needs|need|wants|want|would like|likes|prefers|missed)\b/.test(t) ||
    /* any possessive person mediated with a value/action in the
       same utterance clarifies rather than guessing whose it is */
    /* D-15 name-beat mediation: calling FOR / on behalf of / in
       place of a named or possessive person is a third-party
       caller, never the named caller ("I'm calling for Maya
       Patel"); a slot/name FOR a named person is theirs, not the
       caller's; a named person's possessive appointment likewise */
    /\bon behalf of\b/.test(t) ||
    /\b(calling|ringing|phoning|speaking|booking|here|asking) (for|in place of|instead of) (maya|jordan|sam|my|his|her|their|our|him|them)\b/.test(t) ||
    /\b(calling|ringing|speaking) about (maya|jordan|sam|my|his|her|their)\b/.test(t) ||
    /\bfor (maya patel|jordan lee|sam rivera|maya|jordan|sam)\b/.test(t) ||
    /\b(maya|patel|jordan|lee|sam|rivera)s (appointment|visit|booking|slot|callback|check up)\b/.test(t) ||
    (new RegExp(`\\b(my|his|her|their|our) ${PERSON_NOUN_SRC}\\b`).test(t) &&
      /\b(thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|book|move|cancel|reschedule|rebook|change|call|ring|phone|help|confirm|missed|1042|1043)\b/.test(t))
  );
}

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
  const text = tokens.join(" ").replace(HEDGE_EXEMPT, " ");
  if (hasHedge(text)) return null;
  /* D-15: mention-level negation. Each reference mention is negated
     only when a cue directly precedes it ("not 1042"), so a distinct
     positively-asserted reference commits however it is phrased —
     "not 1042, 1043", "1042 not 1043", "not 1042, it ends in
     three" all pick the asserted reference, never the rejected
     one. Two positive references, a reference both asserted and
     negated, or only a negated reference clarifies. */
  const mentions: { ref: string; negated: boolean }[] = [];
  const mentionRe =
    /(1042|1043)|ends in (two|three|2|3)|last digit(?: is)? (two|three|2|3)|digit is (two|three|2|3)|\b(two|three|2|3)\b/g;
  for (let m = mentionRe.exec(text); m; m = mentionRe.exec(text)) {
    const raw = m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5];
    const ref = raw === "1042" || raw === "two" || raw === "2" ? "1042" : "1043";
    const before = text.slice(Math.max(0, m.index - 16), m.index);
    mentions.push({ ref, negated: /\b(not|no|never|dont|isnt|doesnt)\s+$/.test(before) });
  }
  if (mentions.length > 0) {
    const positive = [...new Set(mentions.filter((x) => !x.negated).map((x) => x.ref))];
    const negated = new Set(mentions.filter((x) => x.negated).map((x) => x.ref));
    if (positive.length === 1 && !negated.has(positive[0]))
      return refChoices.find((c) => c.caseRef === positive[0]) ?? null;
    return null;
  }
  return mentioned.length === 1 ? mentioned[0] : null;
}


/* D-15 self-correction: "Thursday morning no afternoon (please)"
   used to book the REJECTED first value — the bare-"no" stripper
   removed "no afternoon" as a negated value and the morning
   committed. A correction pattern (value + marker + value, where
   the marker is no / no wait / wait / actually / I mean / sorry /
   hang on / scratch that / or rather …) commits the FINAL value
   only: the utterance is rewritten to the final value in place,
   keeping day context for a bare part/hour ("Thursday morning no
   afternoon" -> "Thursday afternoon", "tomorrow at ten no three"
   -> "tomorrow at three") and dropping a negation that scoped the
   rejected value ("not Thursday morning, actually Thursday
   afternoon" -> "Thursday afternoon"). A strong trailing marker
   with no final value ("Thursday morning no wait", "book it
   scratch that") is ambiguous and clarifies — the rejected value
   is never committed. "Thursday morning, not afternoon" is NOT a
   correction (not negates the second value) and is untouched, as
   are leading fillers ("sorry/actually/wait Thursday morning")
   and "rather than" source phrases. Leading compound markers
   ("no wait Thursday morning") name the final value directly. */
const CORRECTION_VALUE_SRC =
  "(?:(?:today|tomorrow|thursday|wednesday|monday|tuesday|friday|saturday|sunday)(?: (?:morning|afternoon|evening))?(?: at (?:ten thirty|nine fifteen|ten|three|four|two|nine|eleven|twelve|10|3|4|2|9)(?: (?:am|pm|oclock))?)?|ten thirty|10 30|nine fifteen|9 15|half past ten|quarter past nine|1042|1043|maya patel|jordan lee|sam rivera|book it|move it|cancel it|get someone|keep going|new patient|first visit|sooner|earlier|morning|afternoon|evening|ten|three|four|two|nine|eleven|twelve|10|3|4|2|9|maya|jordan|sam|rebook|missed|cancel|yes|yeah|yep)";
const CORRECTION_MARKER_SRC =
  "(?:no wait|wait no|no actually|actually no|no sorry|sorry no|i mean|i meant|hang on|hold on|scratch that|strike that|let me rephrase|correction|or rather|actually|sorry|wait|no)";
function applySelfCorrection(text: string): string | null {
  let t = text.trim();
  t = t.replace(
    /^(no wait|wait no|hang on|hold on|scratch that|strike that|actually no|no actually) /,
    "",
  );
  const re = new RegExp(
    `\\b(${CORRECTION_VALUE_SRC})(?: please| thanks| (?:my|the|your) (?:appointment|visit|booking|slot)| (?:appointment|visit|booking|slot))? ${CORRECTION_MARKER_SRC}(?: (?:make it|lets do|let us do|do|book|it is|its|i meant|meant|please|i need to|i want to|need to|want to))? (${CORRECTION_VALUE_SRC}|no callback|dont add it|dont call me|no(?= please|$))\\b`,
  );
  for (let pass = 0; pass < 3; pass++) {
    const m = re.exec(t);
    if (!m) break;
    const [whole, first, final] = m;
    let prefix = t.slice(0, m.index);
    const suffix = t.slice(m.index + whole.length);
    /* A negation scoping the rejected value must not scope the
       final one ("don't book Thursday morning, actually Thursday
       afternoon" -> "Thursday afternoon"). */
    prefix = prefix.replace(
      /\b(not|no|dont|do not|never|cant|cannot|wont)( (?:book|move|cancel|do|make|want|need|like|get|take|pick|choose|reserve|grab|claim))?\s*$/,
      "",
    );
    const firstDay = first.match(
      /^(today|tomorrow|thursday|wednesday|monday|tuesday|friday|saturday|sunday)\b/,
    )?.[1];
    let replacement = final;
    if (firstDay && /^(morning|afternoon|evening)$/.test(final))
      replacement = `${firstDay} ${final}`;
    else if (
      firstDay &&
      / at /.test(first) &&
      /^(ten|three|four|two|nine|eleven|twelve|10|3|4|2|9)( (?:am|pm|oclock))?$/.test(final)
    )
      replacement = `${firstDay} at ${final}`;
    t = `${prefix}${replacement}${suffix}`.replace(/\s+/g, " ").trim();
  }
  if (
    new RegExp(`\\b${CORRECTION_VALUE_SRC}\\b.*\\b(no wait|wait no|scratch that|strike that|hang on|hold on|correction)( please)?$`).test(t)
  )
    return null;
  /* A bare trailing "no" rejects the value before it ("book it no",
     "Thursday morning no", "yes no") — resolve to the final "no",
     never commit the rejected value. "No problem/doubt/thanks"
     do not end in bare "no" and are untouched. */
  if (new RegExp(`\\b${CORRECTION_VALUE_SRC}( please)? no( please)?$`).test(t))
    return "no";
  if (new RegExp(`\\b${CORRECTION_VALUE_SRC}( please)? not$`).test(t))
    return null;
  return t;
}

function matchSpeechInner(spoken: string, choices: Choice[]): Choice | null {
  const n = ` ${normSpeech(spoken).replace(
    /\b(why not|no matter what|no question|without question|without fail|no ifs or buts|come what may)\b/g,
    "yes",
  )} `;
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
    /* D-10: a negated keep-going ("can't keep going", "won't keep
       going, get a person") accepts the handoff — it must never
       decline it. "Can't wait" is a positive idiom, stripped before
       the negated-person tests. Meta/comparative negations ("didn't
       say get someone", "isn't a person better") clarify. */
    const nNeg = n.replace(/\bcant wait\b/g, " ");
    const negatedKeepGoing =
      /\b(dont|do not|not|never|cant|cannot|can not|wont|will not|doesnt|does not|isnt|is not|didnt|did not)( \w+){0,2} \b(keep going|continue|carry on|stay)\b/.test(nNeg);
    const keepGoing = /\b(keep going|continue|carry on|stay)\b/.test(n) && !negatedKeepGoing;
    const negatedPerson =
      /\b(dont|do not|not|never|cant|cannot|can not|wont|will not|doesnt|does not|isnt|is not|didnt|did not)( \w+){0,3} \b(person|human|someone|anyone)\b/.test(nNeg) ||
      /\bno (person|human|someone|anyone)\b/.test(nNeg) ||
      /\b(dont|do not|cant|cannot|can not|wont|will not) (need|want|get)\b/.test(nNeg) ||
      new RegExp(`\\b(person|human|someone|anyone) (?:(?:is )?(?:doesnt|does not|wont|will not|isnt|is not|not|no) ?(?:help|work|good)?|${PREDICATIVE_NEG_SRC})\\b`).test(nNeg);
    const wantsPerson = !negatedPerson &&
      /\b(person|human|someone|get someone|someone on the line)\b/.test(n);
    const bareNo = /^\s*(no|nope|nah)\b/.test(n) && !/\b(no problem|not a problem|no worries|no doubt)\b/.test(n);
    const yesWord = /\b(no problem|not a problem|no worries|go ahead|lock it in|done deal|cool|amazing|sweet|neat|handy|ideal|marvellous|splendid|smashing|fabulous|terrific|superb|delightful|pleasant|cracking|ace|magic|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|sorted|alright)\b/.test(n) || /\b(yes|yeah|yep)\b/.test(n) ||
      (/\bsure\b/.test(n) && !/\bnot sure\b/.test(n)) ||
      (/\bplease\b/.test(n) && !/\bplease (dont|do not|not)\b/.test(n) && !/\b(dont|do not) please\b/.test(n));
    const clearNegatedPerson =
      /\b(dont|do not|cant|cannot|can not|wont|will not|never)( \w+){0,3} \b(person|human|someone|anyone)\b/.test(nNeg) ||
      /\bno (person|human|someone|anyone)\b/.test(nNeg) ||
      /\b(dont|do not|cant|cannot|can not|wont|will not) (need|want|get)\b/.test(nNeg);
    if (hasHedge(n) && !clearNegatedPerson)
      return null;
    if (hasThirdPartyBooking(n) && !clearNegatedPerson)
      return null;
    if (/\b(didnt|did not) say\b/.test(n) || /\b(isnt|is not) (a )?(person|human|someone) better\b/.test(n))
      return null;
    if (negatedKeepGoing) {
      if (/\b(dont|do not|never) (need|want|get)\b/.test(nNeg)) return null;
      if (clearNegatedPerson && !/\b(person|human|someone)\b/.test(n)) return null;
      return byTag("handoff-accept");
    }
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
    /* D-13: a hedged/conditional utterance clarifies at this beat
       too — including hedged agrees/declines ("at a guess yes",
       "maybe no callback") — and a callback for a third party
       ("call my wife at ten") is never guessed. */
    if (hasHedge(n) || hasThirdPartyBooking(n)) return null;
    /* D-15 exact clock: callback chips are on the hour, so a
       half/quarter/past time is a different time — clarify. */
    if (/\b(half|quarter|past)\b/.test(n)) return null;
    /* D-9 scoped negation: remove negated day/time phrases however
       the negation is phrased — verb/filler-mediated ("don't do
       tomorrow morning", "not in the morning", "can't make it today
       at three"), trailing ("today at three doesn't work", "ten is
       no good"), or bare "no <value>" ("no ten") — and remember the
       negated combination, so a chip the caller ruled out can never
       be picked while a distinct explicit alternative still can
       ("not today, tomorrow morning"; "not tomorrow morning,
       tomorrow at four"). A counter-offer marked instead/but after a
       bare "no" is positive ("no, tomorrow morning instead"). */
    const strip = stripNegatedExplicit(text);
    const srcStripped = stripSourcePhrases(strip.positive);
    const positive = ` ${/\b(today|tomorrow|morning|afternoon|ten|three|four|10|3|4)\b/.test(srcStripped) ? srcStripped : strip.positive} `;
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
    const consistent = (c: Choice | null): boolean => {
      if (!c) return false;
      const p = parse(c);
      if (saidDay && p.day !== saidDay) return false;
      if (saidHour !== null && p.hour !== saidHour) return false;
      if (saidPart && p.part !== saidPart) return false;
      /* A chip matching the full negated combination is ruled out,
         even if the same value is also asserted ("not tomorrow,
         tomorrow morning" is contradictory, not a counter-offer).
         A same-day different-time alternative is not ruled out by
         negating one time that day. */
      const ruledOut = strip.negated.some((combo) =>
        (combo.day || combo.part || combo.hour !== undefined) &&
        (!combo.day || combo.day === p.day) &&
        (!combo.part || combo.part === p.part) &&
        (combo.hour === undefined || combo.hour === p.hour));
      if (ruledOut) return false;
      return true;
    };
    const clearDecline =
      /\b(no callback|no thanks|no thank you|not needed|not necessary|no need|dont need|do not need|dont want|do not want|dont add|do not add|never add|dont call|do not call|never call|dont bother|skip it|skip that|skip the callback|decline)\b/.test(n);
    const noProblem = /\b(no problem|not a problem|no worries|not bad)\b/.test(n);
    const ambiguousNegation = !noProblem &&
      /\b(not|dont|do not|doesnt|does not|wont|will not|isnt|is not|didnt|did not|never|nope|nah|cant|cannot|can not|maybe)\b/.test(n);
    const yes = noProblem ||
      /\b(yes|yeah|yep|sure|works|perfect|ok|okay|fine|great|good|cool|amazing|sweet|neat|handy|ideal|marvellous|splendid|smashing|fabulous|terrific|superb|delightful|pleasant|cracking|ace|magic|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|sorted|alright|add it|add that|that works|sounds good|lock it in|done deal|sign me up|go ahead)\b/.test(positive);
    /* Explicit time counter-offer / exact time answer first — before
       any bare-"no" decline and before the yes rules, so "yes but
       tomorrow morning" picks the alternative, not the offer. A
       clear decline alongside a time is contradictory: clarify. */
    if (saidHour !== null || saidPart) {
      if (clearDecline) return null;
      /* D-9 safety guards: an ambiguous phrase or a negation the
         stripper could not scope must never let an explicit value
         guess a chip. A contrast-marked counter-offer and positive
         idioms ("no problem", "can't wait") are exempt. */
      const contrast = /\b(instead|but|rather)\b/.test(n);
      if (hasHedge(n)) return null;
      if (strip.hasNegation && !strip.removed && !contrast && !NEGATION_IDIOM.test(n)) return null;
      const hits = [agree, alt].filter((c) => consistent(c));
      return hits.length === 1 ? hits[0] : null;
    }
    /* A clear decline alongside any explicit time in the original
       utterance is contradictory, even when that time was itself
       negated ("don't add it tomorrow morning"): clarify. */
    if (clearDecline && /\b(today|tomorrow|morning|afternoon|ten|three|four|10|3|4)\b/.test(n)) return null;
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
    if (hasHedge(n) || hasThirdPartyBooking(n)) return null;
    if (/\b(half|quarter|past)\b/.test(n)) return null;
    if (/\b(didnt|did not) say\b/.test(n)) return null;
    const bookedScene = !!(byTag("callback-confirm") || byTag("callback-change"));
    /* D-9 scoped negation: a cue within three words before the
       keyword ("can't book Thursday"), an immediate "no <keyword>"
       ("no change", "no help", "no Thursday"), or a trailing
       negation after it ("Thursday doesn't work", "help is no
       good") all negate the keyword. A bare leading "no" is a
       rejection of the offer, not negation of what follows ("no, I
       need a different time" is the change chip's own reply). */
    /* D-13: trailing predicative negation ("a different time is
       out", "Thursday is impossible", "help is off") negates the
       keyword just as "doesn't work" does. */
    const trailingNegSrc =
      `(?:(?:is|are)? ?(?:doesnt|does not|wont|will not|isnt|is not|cant|cannot|can not|not|no) ?(?:work|works|good|perfect|ok|okay|fine|suit|suits|fit|fits|right|possible|available|help|do)?|${PREDICATIVE_NEG_SRC})`;
    const neg = (re: RegExp) =>
      new RegExp(`\\b(dont|do not|not|never|cant|cannot|can not|wont|will not|doesnt|does not|isnt|is not|didnt|did not)( \\w+){0,3} ${re.source}`).test(n) ||
      new RegExp(`\\bno ${re.source}`).test(n) ||
      new RegExp(`${re.source} ?(?:(?:move|appointment|slot|booking|callback|call|visit) ?){0,2}${trailingNegSrc}\\b`).test(n);
    const changeWords = /\b(different time|another time|different|change|reschedule)\b/;
    /* D-11: contradictory double negation ("don't change it, don't
       confirm it") clarifies instead of resolving to either chip. */
    const explicitNeg = (re: RegExp) =>
      new RegExp(`\\b(dont|do not|not|never|cant|cannot|can not|wont|will not|doesnt|does not|isnt|is not|didnt|did not) (?:need |want |get )?${re.source}`).test(n) ||
      new RegExp(`\\bno ${re.source}`).test(n) ||
      new RegExp(`${re.source} ?${trailingNegSrc}\\b`).test(n);
    if (explicitNeg(changeWords) && explicitNeg(/\b(confirm|confirmed)\b/)) return null;
    if (explicitNeg(/\b(book|thursday)\b/) && explicitNeg(/\b(help|person|human|someone|something else)\b/)) return null;
    const helpWords = /\b(help|person|human|someone|something else)\b/;
    const bookWords = /\b(book|thursday|ten thirty|10\s*30)\b/;
    const confirmWords = /\b(yes|yeah|yep|sure|works|confirm|still|perfect|ok|okay|fine|cool|amazing|sweet|neat|handy|ideal|marvellous|splendid|smashing|fabulous|terrific|superb|delightful|pleasant|cracking|ace|magic|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|sorted|alright|no problem|lock it in|done deal|go ahead)\b/;
    const ambiguous = hasHedge(n) || /\b(not perfect|not ok|not okay|not fine)\b/.test(n);
    const changePos = changeWords.test(n) && !neg(changeWords);
    const helpPos = helpWords.test(n) && !neg(helpWords);
    const bookPos = bookWords.test(n) && !neg(bookWords);
    const confirmPos = confirmWords.test(n) && !ambiguous &&
      !/\b(dont|do not|not|never|cant|cannot|can not|wont|will not) (confirm|book)\b/.test(n) &&
      !/\b(doesnt|does not|wont|will not|cant|cannot|can not) work\b/.test(n) &&
      !neg(confirmWords);
    if (bookedScene) {
      const doesntWork = /\b(doesnt|does not|wont|will not|cant|cannot|can not) work\b/.test(n) ||
        new RegExp(`\\b(thursday|ten thirty|10 30) ?(?:(?:move|appointment|slot|booking) ?){0,2}${trailingNegSrc}\\b`).test(n);
      const negatedChange = neg(changeWords);
      const changeTrailingNegated =
        new RegExp(`\\b(different time|another time|different|change|reschedule) ?${trailingNegSrc}\\b`).test(n);
      if (changePos && confirmPos) return null; // contradictory
      if (negatedChange && doesntWork && !changeTrailingNegated) return null; // contradictory
      if (changeTrailingNegated && !ambiguous) return byTag("callback-confirm");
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

  /* D-8/D-9 audit (slot confirmation + slot pick + cancel): negated
     phrases are removed before the keyword rules run, however the
     negation is phrased — verb/filler-mediated ("don't book
     Thursday morning", "can't make it Thursday", "not in the
     morning"), trailing ("Thursday morning doesn't work", "two is
     no good"), or bare "no <value>" ("no Thursday morning") — so a
     negated chip can never be picked, while a distinct explicit
     alternative still can ("not Thursday morning, Thursday
     afternoon instead"; "no cancel, Thursday afternoon"). A
     counter-offer marked instead/but after a bare "no" is positive
     ("no, Thursday morning instead"). Re-asserting a negated
     slot/action/name clarifies. A negation the stripper cannot
     scope also clarifies. Token-overlap never runs under a negation
     — overlap is exactly how a negated phrase would guess. */
  const strip = stripNegatedExplicit(n.trim());
  const hasNegation = strip.hasNegation;
  const srcStrippedMain = stripSourcePhrases(strip.positive);
  const p = ` ${/\b(thursday|wednesday|sooner|earlier|ten thirty|nine fifteen)\b/.test(srcStrippedMain) ? srcStrippedMain : strip.positive} `;
  const contrast = /\b(instead|but|rather)\b/.test(n);
  if (hasHedge(n) || hasThirdPartyBooking(n)) return null;
  if (hasNegation && !strip.removed && !contrast && !NEGATION_IDIOM.test(n)) return null;
  const negatedActions = new Set(strip.negated.flatMap((c) => c.actions));
  const slotRuledOut = (slot: string): boolean =>
    strip.negated.some((c) =>
      c.slot === slot ||
      (slot === "thu-am" && ((c.day === "thursday" && !c.part) || (c.part === "morning" && !c.day) || c.hour === 10)) ||
      (slot === "thu-pm" && ((c.day === "thursday" && !c.part) || (c.part === "afternoon" && !c.day))) ||
      (slot === "wed-am" && c.day === "wednesday"));
  const positiveSlots = [
    /\bwednesday\b|\bsooner\b|\bearlier\b|as soon as possible|\b9:?\s*15\b|\bnine fifteen\b|\bquarter past nine\b/.test(p) ? "wed-am" : null,
    (/\bthursday\b/.test(p) && /\bmorning\b/.test(p)) || /\b10:?\s*30\b/.test(p) || /\bten thirty\b/.test(p) || /\bhalf past ten\b/.test(p) || /\bhalf ten\b/.test(p) ? "thu-am" : null,
    (/\bthursday\b/.test(p) && /\bafternoon\b/.test(p)) || /\btwo\b/.test(p) || /\b2:?\s*00\b/.test(p) ? "thu-pm" : null,
  ].filter((x): x is string => x !== null);
  if (positiveSlots.some((slot) => slotRuledOut(slot))) return null;
  const distinctSlotAlternative =
    positiveSlots.length === 1 && !slotRuledOut(positiveSlots[0]);
  if (!distinctSlotAlternative) {
    for (const action of ["book", "move", "confirm", "cancel", "rebook", "change", "reschedule", "help", "person", "human", "someone", "maya", "jordan", "sam", "perfect", "right", "correct", "great", "yes", "yeah", "yep", "okay", "ok", "fine", "new patient", "first visit", "check up"]) {
      if (negatedActions.has(action) && new RegExp(`\\b${action}\\b`).test(p)) return null;
    }
    if (negatedActions.has("missed") && /\bmissed\b/.test(p)) return null;
    if (negatedActions.has("miss") && /\bmiss\b/.test(p)) return null;
  }

  // Cancel is a destructive branch — only ever match it to the cancel
  // chip. At the cancel-confirm beat there is no action chip ("Yes,
  // cancel it" / "Yes, that's right"), so fall through to the
  // confirmation rules instead of returning a null action match.
  if (/\bcancel\b/.test(p) && byAction("cancel")) return byAction("cancel");
  /* Two different slot signals with neither negated is ambiguous
     ("Thursday morning or afternoon") — clarify, never guess. */
  const slotSignals = [
    /\bwednesday\b|\bsooner\b|\bearlier\b|as soon as possible|\b9:?\s*15\b|\bnine fifteen\b|\bquarter past nine\b/.test(p),
    (/\bthursday\b/.test(p) && /\bmorning\b/.test(p)) || /\b10:?\s*30\b/.test(p) || /\bten thirty\b/.test(p) || /\bhalf past ten\b/.test(p) || /\bhalf ten\b/.test(p),
    (/\bthursday\b/.test(p) && /\bafternoon\b/.test(p)) || /\btwo\b/.test(p) || /\b2:?\s*00\b/.test(p),
  ].filter(Boolean).length;
  if (slotSignals > 1) return null;
  /* D-15 exact clock: "half past ten Thursday" is the 10:30 slot
     and "quarter past nine" the 9:15 slot; any other half/quarter/
     past time is a different time from every chip — clarify. */
  if (
    (bySlot("thu-am") || bySlot("wed-am")) &&
    /\b(half|quarter|past)\b/.test(
      p.replace(/\b(half past ten|quarter past nine|half ten)\b/g, " "),
    )
  )
    return null;
  // Slot picks: "Thursday morning" / "Thursday afternoon" / "Wednesday"
  // / "sooner". "Sooner" is the Wednesday slot in every scenario.
  if (
    /\bwednesday\b/.test(p) ||
    /\bsooner\b/.test(p) ||
    /\bearlier\b/.test(p) ||
    /as soon as possible/.test(p) ||
    /\b9:?\s*15\b/.test(p) ||
    /\bnine fifteen\b/.test(p) ||
    /\bquarter past nine\b/.test(p)
  )
    return bySlot("wed-am");
  if (/\bthursday\b/.test(p) && /\bmorning\b/.test(p)) return bySlot("thu-am");
  if (/\bthursday\b/.test(p) && /\bafternoon\b/.test(p)) return bySlot("thu-pm");
  if (/\b10:?\s*30\b/.test(p) || /\bten thirty\b/.test(p) || /\bhalf past ten\b/.test(p) || /\bhalf ten\b/.test(p)) return bySlot("thu-am");
  if (/\b2:?\s*00\b/.test(p) || /\btwo (o'clock|pm)\b/.test(p) || /\btwo\b/.test(p))
    return bySlot("thu-pm");
  // Confirmation: "yes" / "that's perfect" / "please book it" / "move it".
  // The specific phrasing picks its own chip first ("please book it" is
  // the book-it chip, not the first yes chip) — the chips are near
  // synonyms, but the caller's words should land on the chip that says
  // them.
  if (/\b(lock it in|sign me up|count me in|done deal|go ahead|put me down)\b/.test(p) && byLabel(/^yes/))
    return byLabel(/book it|move it/) ?? byLabel(/^yes/);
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
  /* D-15 clear affirmation alone ("cool", "sounds amazing",
     "alright thanks") confirms where a yes chip is on offer, and
     thanks where only thank-you chips are; at beats with neither
     it carries no value and clarifies. */
  if (
    /^(?:(alright|okay|ok)( please| thanks| thank you)?|((alright|okay|ok|yeah|yes|basically|obviously|simply|actually|literally|honestly|frankly) )?(that |thats )?(sounds )?(cool|amazing|sweet|neat|handy|ideal|marvellous|marvelous|splendid|smashing|fabulous|terrific|superb|delightful|pleasant|cracking|ace|magic|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|great|perfect|fine|good|sound|sorted|glad|happy|pleased|delighted|thrilled|chuffed|yes|yeah|yep)( please| thanks| thank you)?)$/.test(p.trim())
  ) {
    const affirm = byLabel(/^yes/) ??
      (choices.every((c) => /thank|great/i.test(c.label))
        ? byLabel(/great/) ?? byLabel(/^thank/)
        : null);
    if (affirm) return affirm;
  }
  // Names. "It's Maya" picks the "It's Maya Patel" chip; a bare name
  // picks the bare-name chip.
  if (/\bit'?s maya\b/.test(p)) return byLabel(/^it'?s maya/) ?? byLabel(/maya patel/);
  if (/\bmaya patel\b/.test(p)) return byLabel(/maya patel/);
  if (/\bit'?s jordan\b/.test(p)) return byLabel(/^it'?s jordan/) ?? byLabel(/jordan lee/);
  if (/\bjordan lee\b/.test(p)) return byLabel(/jordan lee/);
  if (/\bit'?s sam\b/.test(p)) return byLabel(/^it'?s sam/) ?? byLabel(/sam rivera/);
  if (/\bsam rivera\b/.test(p)) return byLabel(/sam rivera/);
  /* D-15 bare first name where that name is on offer ("Maya",
     "my name is Maya", "Jordan speaking") — guarded by the chip
     existing, so a name mentioned at other beats never blocks
     the slot/intent rules. */
  if (/\bmaya\b/.test(p) && byLabel(/maya/)) return byLabel(/maya/);
  if (/\bjordan\b/.test(p) && byLabel(/jordan/)) return byLabel(/jordan/);
  if (/\bsam\b/.test(p) && byLabel(/sam/)) return byLabel(/sam/);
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
  // Never under a negation (D-8/D-13): overlap would guess the negated
  // chip — including predicative negation with no cue word ("Thursday
  // morning is impossible"), which the stripper removed.
  if (hasNegation || strip.removed) return null;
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


/* ---------- D-14 residue backstop (structural, not phrase-list) ----------
   Rounds D-9–D-14 showed class guards alone keep leaking: each round
   invented fresh provisional/epistemic/dependency frames outside the
   classes and ~40% committed. The principled backstop: a commit is
   allowed only when the utterance is fully explained by (a) the
   choices on offer (label/reply words), (b) known benign frames —
   function words, greetings, fillers, polite requests, emphatic
   affirmations, direct request verbs, appointment/domain nouns,
   day/time/number words, negation and rejection-predicate
   vocabulary, source phrases ("from Friday"), negated spans, and
   known commitment idioms (HEDGE_EXEMPT) — and (c) nothing else.
   Any substantial unexplained clause material (an extra verb,
   noun, qualifier: "gut", "quote", "paper", "fence", "shooting",
   "weather holding", "run it by…") means the caller framed the
   value in a way the matcher does not understand, so it clarifies
   instead of guessing. Future rounds extend the benign-frame
   principle (a genuinely clear construction the residue wrongly
   blocks) or the guard classes — never a list of leaked phrases.
   Clear direct speech ("Thursday morning", "please book it",
   "could we do tomorrow at ten instead", "not ten, three",
   "three is out, ten works", "don't add it") has zero residue and
   still commits; over-clarification is measured in the D-14 probe. */
const BENIGN_TOKENS = new Set(
  (
    /* function words / pronouns / prepositions / conjunctions */
    "all a an the i me my mine we us our you your yours he she they them his her hers their theirs it its this that these those there here what when where who whom which why how is are was were be been being am do does did done have has had having will would can could shall let lets ill im ive id youre thats whats heres at in on for to from with without by about over under between through during before after since until upon per via against within along across behind beyond plus except but and or nor so as if instead rather then than too also even only just really very much many lot indeed truly ever again back still already now today tomorrow " +
    /* negation / rejection predicates (explained material) */
    "not no nope nah never dont doesnt didnt cant cannot wont isnt arent wasnt werent havent hasnt couldnt wouldnt shouldnt neither none nothing nobody nowhere out off impossible unavailable unworkable infeasible impractical inconvenient unsuitable vetoed rejected excluded eliminated discounted dismissed scrapped shelved binned canned ruled crossed struck write limits question dead water starter table option " +
    /* greetings / politeness / fillers / assurance */
    "please thanks thank hi hello hey good sorry apologies excuse pardon welcome bye goodbye pip um uh er oh well like know mean meant actually literally honestly frankly trust promise guarantee guaranteed period final " +
    /* affirmation / evaluation / commitment */
    "yes yeah yep yup sure certain definite precisely certainly definitely absolutely exactly finally clearly surely gladly happily positively naturally readily kindly eagerly firmly warmly fully completely entirely totally perfectly lovely wonderfully shortly immediately instantly great perfect fine right correct ok okay agreed deal done sorted grand brilliant wonderful excellent fantastic awesome super nice best better favourite favorite preferred preference choice chosen pick picked select selected ready set settled decided lock locked hold sign signed count counted put down up in out go ahead come coming keep keeping stay staying continue continuing carry on " +
    /* direct request / domain verbs */
    "book booking booked move moving moved cancel cancelled canceled cancelling canceling change changed changing reschedule rescheduled rebook rebooked confirm confirmed confirming add added call calling called ring ringing phone phoning help helping get getting got need needed needs want wanted wants like liked love prefer prefers take taking took give giving make making made work works worked working doing going gone see seeing look looking looks feel feels sound sounds putting setting schedule scheduled arrange arranged speak speaking talk talking chat skip skipped miss missed want " +
    /* domain nouns / values */
    "appointment appointments visit visits check checkup callback callbacks booking bookings slot slots meeting session person human someone anyone somebody anybody line name reference digit digits number case ending ends end last first second patient new other another different same next early late regular routine existing current upcoming follow usual own whole real true certain confident positive clear free open available possible suitable convenient suit suits suited fit fits time times day days week morning afternoon evening thursday wednesday sooner earlier later soon asap oclock am pm noon midday something anything everything else problem problems worries wait cant doctor dentist nurse clinic team staff reception dental medical " +
    /* names / number words (digits are always benign) */
    "maya patel jordan lee sam rivera zero oh one two three four five six seven eight nine ten eleven twelve fifteen thirty hundred " +
    /* D-15 benign expansion, by class — direct-choice verbs,
       affirmation adjectives/emotions, discourse fillers, polite
       words, exact-clock words, rejection verbs (explained, like
       ruled/crossed), and -ly affirmations whitelisted in LY_OK.
       None can carry uncertainty, negation, or dependency; hedge
       frames built from them (opt out, plan is, check my diary,
       ask <party>) are guarded in HEDGE_CLASS. */
    "choose choosing chose picking opt opting opts reserve reserved reserving save saved saving secure secured securing fix fixed fixing plan planned planning organize organised organized organise arranging grab grabbed grabbing claim claimed claiming elect elected settle settling finalize finalise finalized finalised locking holding sticking attend attending attends arrive arriving show turn stick mark marked note noted ink inked nail nailed snap snapped scoop bag bagged nab diary calendar cool amazing sweet neat handy ideal marvellous marvelous splendid smashing fabulous terrific superb delightful pleasant cracking ace magic glad happy pleased delighted thrilled chuffed alright cheers ta erm listen aha mhm hmm mm huh anyway anyhow besides righto okey dokey aye obliged appreciated appreciate grateful pleasure honest fair enough thing things ticket tickets spot voila job crack forward onward onwards thatll stuff half past quarter ask asked asking scratch scratched scrap scrapped forget forgot ditch ditched nix nixed bin binned drop dropped roger copy affirmative opening openings consultation reception reminder basically obviously simply firstly secondly thirdly lastly undoubtedly unquestionably indubitably assuredly marvellously splendidly amazingly fabulously terrifically superbly delightfully pleasantly sweetly neatly handily"
  ).split(" "),
);
function residueTokens(spoken: string, choices: Choice[]): string[] {
  const text = normSpeech(spoken);
  /* Negated spans and source phrases are explained; commitment
     idioms are explained. What remains must be benign/choice words. */
  const explained = stripSourcePhrases(stripNegatedExplicit(text).positive)
    .replace(HEDGE_EXEMPT, " ");
  const choiceWords = new Set(
    choices.flatMap((c) => normSpeech(`${c.label} ${c.reply}`).split(" ")),
  );
  return explained
    .split(" ")
    .filter(
      (t) =>
        t &&
        !/^\d+$/.test(t) &&
        !BENIGN_TOKENS.has(t) &&
        !choiceWords.has(t),
    );
}

export function matchSpeechToChoice(spoken: string, choices: Choice[]): Choice | null {
  /* D-15: self-corrections resolve to the final value before any
     rule or residue check runs; an ambiguous correction clarifies. */
  const corrected = applySelfCorrection(normSpeech(spoken));
  if (corrected === null) return null;
  const match = matchSpeechInner(corrected, choices);
  if (!match) return null;
  return residueTokens(corrected, choices).length === 0 ? match : null;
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
