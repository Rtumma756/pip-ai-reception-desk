"use client";

/* ---------- Speech matcher (split from app/voice.tsx, D-16) ----------
   The pure fuzzy matcher: maps a caller utterance onto the reply
   chips on offer, or clarifies (null) — it never guesses and never
   commits a rejected value. Split out of app/voice.tsx because that
   file reached 91,853 B against the 92,160 B per-file cap; the split
   is behaviour-neutral (same code moved, not rewritten — verified by
   the D-14/D-15 probes on the split build before the D-16 fix).
   app/voice.tsx keeps recognition capture/diagnostics and re-exports
   matchSpeechToChoice so callers are unchanged. */

import type { Choice } from "./scenarios";
import { BENIGN_TOKENS, D19_DOUBT_RE, D19_TRAILING_SRC, D19_WITHDRAWAL_RE, HEDGE_EXEMPT, hasHedge } from "./matcher-lexicon";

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
  "(?:cancel|book|move|rebook|change|reschedule|confirm|add|call|help|choose|pick|reserve|grab|claim|accept|enrol|enroll|missed|miss|perfect|right|correct|great|yes|yeah|yep|okay|ok|fine|new patient|first visit|check up|maya patel|maya|jordan lee|jordan|sam rivera|sam|person|human|someone|callback)";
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
  `(?:(?:is|are|was|were) ${REJECTION_PRED_SRC}|(?:ruled out|crossed off|crossed out|struck off|a write off|off limits|out of the question|dead in the water|toast|kaput|off the cards|off the table|not an option|a no go|a non starter|non starter|not happening|not on the cards|a dud|washout))`;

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
  /* D-16 bare unavailability: "I am unavailable Thursday morning" /
     "unavailable Thursday morning" negates that slot (the speaker is
     unavailable AT it) — it must never commit the unavailable slot.
     Scoped as a negation so a distinct alternative still picks
     ("unavailable Thursday morning, Thursday afternoon"). A value
     that "is unavailable" is predicative negation, handled above. */
  positive = positive.replace(
    new RegExp(
      `\\b(?:i am|im|we are|i|we)? ?unavailable (?:on |at |for )?${NEG_VALUE_SRC}\\b${NEG_OR_SRC}`,
      "g",
    ),
    record,
  );
  positive = positive.replace(/\s+/g, " ");
  /* D-16 copula-less rejection predicate BEFORE the value: "off the
     table Thursday morning", "ruled out Thursday afternoon" negate
     the following value exactly as the trailing form does, so the
     rejected value alone clarifies and a distinct alternative picks. */
  positive = positive.replace(
    new RegExp(
      `\\b(?:off the table|ruled out|crossed off|crossed out|struck off|off limits|out of the question|not an option|a no go|a non starter|non starter|dead in the water) (?:is )?${NEG_TARGET_SRC}\\b${NEG_OR_SRC}`,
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
    new RegExp(`\\b(?:scratch|scrap|forget|ditch|nix|bin|drop|skip|hold off on|hold off|pause|shelve|abandon|withdraw|undo|retract|strike|call off|table|park) (?:the )?${NEG_TARGET_SRC}\\b${NEG_OR_SRC}`, "g"),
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
    /\b(book|move|reschedule|rebook|schedule|arrange|call|ring|phone|help|reserve|save|grab|claim|snag|register|shift|push|sort|add|confirm|cancel|enrol|enroll|accept|carry|seal|tee|chalk|pop|squeeze) (him|her|them)\b/.test(t) ||
    /* D-16 third-party pronoun beneficiary: "book Thursday morning
       for her/them", "Thursday morning for her please", "reserve
       Thursday afternoon for her" — the slot is someone else's,
       whoever the verb is. "For me/us" is the caller and stays clear. */
    /\bfor (her|them|him)\b/.test(t) ||
    /\b(her|his|their) (appointment|visit|booking|slot|callback|check up)\b/.test(t) ||
    /* D-17 possessive + any noun: "Thursday morning for his
       course", "her course means Thursday morning", "proceed with
       her Thursday morning", "her shift means tomorrow at three"
       mediate through a third party whatever the noun is — a
       first-person caller never needs her/his/their + noun. My/our
       possessives stay clear ("my course means Thursday morning"). */
    /\b(her|his|their) \w+\b/.test(t) ||
    /\b(she|he|they) (registered|enrolled|enroled|signed|listed|booked|called|asked|said|says|told|chose|picked|selected|confirmed|changed|moved|rescheduled|rebooked|named|wants|needs|missed|cancelled|canceled|prefers|likes|has|had|is|was|would)\b/.test(t) ||
    /\bname on (the|her|his|their) \w+ is (maya|jordan|sam)\b/.test(t) ||
    /* D-16 third-person name mediation: "her/his name is Maya
       Patel", "she/he is Maya Patel", "this is about Maya Patel"
       name someone other than the caller. "My/the name is Maya" and
       "it's Maya" are the caller and stay clear. */
    /\b(her|his|their) name\b/.test(t) ||
    /\b(she|he|they) (is|are|was) (called )?(maya|jordan|sam)\b/.test(t) ||
    /\b(maya|jordan|sam)( patel| lee| rivera)? is (her|his|their) name\b/.test(t) ||
    /\b(this|it) is about (maya|jordan|sam|my|her|his|their)\b/.test(t) ||
    /\babout (maya patel|jordan lee|sam rivera)\b/.test(t) ||
    /* third party as subject of the need/preference ("my husband
       needs Thursday morning", "my wife would like Thursday
       afternoon", "she wants Thursday") — the demo books the
       caller, never a mediated third party */
    new RegExp(
      `\\b(my|his|her|their|our) ${PERSON_NOUN_SRC}\\b( \\w+){0,3} \\b(needs|need|wants|want|would|likes|like|prefers|prefer|is|has|missed|cancelled|canceled)\\b`,
    ).test(t) ||
    /\b(he|she|they) (needs|need|wants|want|would like|likes|prefers|missed|is|has|would|cancelled|canceled)\b/.test(t) ||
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
  /* D-16: a third party's reference ("her reference ends in two")
     is not the caller's confirmation. */
  if (/\b(her|his|their) (reference|name|case|number)\b/.test(text) || hasThirdPartyBooking(text))
    return null;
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
    const before = text.slice(Math.max(0, m.index - 28), m.index);
    /* D-17: a withdrawal/negated-write verb before a reference
       negates it ("scratch 1042", "do not put/write 1043"). */
    mentions.push({
      ref,
      negated:
        /\b(not|no|never|dont|isnt|doesnt|scratch|scrap|drop|ditch|forget|skip|strike|undo)\s+$/.test(before) ||
        /\b(do not|dont|never|not) (put|write|use|add|book|confirm|enter|record)\s+$/.test(before),
    });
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
  "(?:(?:today|tomorrow|thursday|wednesday|monday|tuesday|friday|saturday|sunday)(?: (?:morning|afternoon|evening))?(?: at (?:ten thirty|nine fifteen|ten|three|four|two|nine|eleven|twelve|10|3|4|2|9)(?: (?:am|pm|oclock))?)?|ten thirty|10 30|nine fifteen|9 15|half past ten|quarter past nine|1042|1043|maya patel|jordan lee|sam rivera|change my appointment|missed my appointment|book it|move it|cancel it|get someone|keep going|new patient|first visit|check up|sooner|earlier|earliest|soonest|first available|next available|morning|afternoon|evening|(?:ten|three|four|two) o clock(?: thursday| wednesday)?|thursday (?:ten|three|four|two) o clock|ten|three|four|two|nine|eleven|twelve|10|3|4|2|9|maya|jordan|sam|rebook|reschedule|change|missed|cancel|book|move|confirm|yes|yeah|yep)";
const CORRECTION_MARKER_SRC =
  "(?:no wait|wait no|no actually|actually no|no sorry|sorry no|i mean|i meant|hang on|hold on|scratch that|strike that|park that|table that|let me rephrase|correction|or rather|actually|sorry|wait|no)";
function applySelfCorrection(text: string, choices: Choice[] = []): string | null {
  let t = text.trim();
  /* D-17 HIGH: final segment wins, vocabulary-independent. D-16's
     negation-final guard keyed on the earlier affirmation's words,
     so newly-benign affirmations ("by all means / of course /
     absolutely, wait, do not book it") and withdrawal verbs
     ("actually hold off / scrap that booking / keep the
     appointment" at cancel-confirm) committed the rejected value.
     Now ANY substantive prefix followed by a correction marker, a
     trailing negated clause, or a trailing withdrawal clause is
     judged by the FINAL segment alone: if it negates, withdraws,
     keeps (where cancel is on offer), or questions the action, the
     matcher clarifies — whatever words affirmed it before. A final
     segment naming a distinct positive value/action still resolves
     to it ("actually Thursday afternoon", "actually cancel it"
     where cancel is on offer, "book Thursday afternoon, do not
     book Thursday morning", "rebook, I did not miss it"). */
  const cancelOnOffer = choices.some((c) => /cancel/i.test(c.label));
  const keepRejects = choices.some((c) => /cancel|move it/i.test(c.label));
  const fillerOnly = (s: string) =>
    !s.replace(/\b(please|thanks|thank you|hello|hi|hey|sorry|actually|wait|no|well|um|uh|erm|pip)\b/g, " ").trim();
  const slotIds = (s: string): string[] => {
    const ids: string[] = [];
    if (/thursday morning|ten thirty/.test(s)) ids.push("thu-am", "am");
    if (/thursday afternoon/.test(s)) ids.push("thu-pm", "pm");
    if (/\bwednesday\b|\bsooner\b|\bearliest\b|\bsoonest\b|\basap\b|\bquickest\b|\bfastest\b|\bfirst available\b|\bnext available\b|\basap\b|\bas soon as you can\b|\bquickest\b|\bfastest\b|\b(first|next|earliest|soonest) opening\b|\bany sooner\b|\bfirst you have\b/.test(s)) ids.push("wed");
    if (/\btoday\b/.test(s)) ids.push("today");
    if (/\btomorrow\b/.test(s)) ids.push("tomorrow");
    if (/\bmorning\b/.test(s) && !/thursday morning/.test(s)) ids.push("am");
    if (/\bafternoon\b/.test(s) && !/thursday afternoon/.test(s)) ids.push("pm");
    if (/\bten\b|\b10\b/.test(s)) ids.push("ten");
    if (/\bfour\b|\b4\b/.test(s)) ids.push("four");
    if (/\b1042\b|\btwo\b|\b2\b/.test(s)) ids.push("1042", "thu-pm", "pm");
    if (/\b1043\b|\bthree\b|\b3\b/.test(s)) ids.push("1043");
    if (/\bmaya\b/.test(s)) ids.push("maya");
    if (/\bjordan\b/.test(s)) ids.push("jordan");
    if (/\bsam\b/.test(s)) ids.push("sam");
    return ids;
  };
  const distinctValue = (prefix: string, seg: string): boolean => {
    const pv = new Set(slotIds(prefix));
    const sv = slotIds(seg);
    return pv.size > 0 && sv.length > 0 && sv.every((v) => !pv.has(v));
  };

  /* D-18 HIGH: doubt/question-form finals. A trailing interrogative
     segment (auxiliary inversion, question word, tag, elliptical
     doubt — "are we sure", "is that right", "do we want that",
     "shall we", "you sure", "really") after an affirmation/value is
     doubt about the decision, whatever its words, and clarifies —
     the doubted value is never committed. A lone question-form
     request clarifies too, unless it is a clearly polite request
     addressed to PIP ("could we do Thursday?", "would you book…",
     "what/how about…", "do you have…"), which stays clear. */
  const politeRequest = (f: string): boolean =>
    (/^(could|can|would|will) (you|i|we) (please )?(book|move|cancel|confirm|add|call|help|get|have|take|do|reserve|schedule|arrange|put|enrol|enroll|register|snag|sort|jot|diarise|accept|proceed|choose|pick|grab|claim|secure|save|fix|plan|organise|organize|settle|keep|go|come|see|speak|talk|change|reschedule|rebook|tee|chalk|pop|squeeze|carry)\b/.test(f) &&
      !/\b(not|never|dont|do not)\b/.test(f)) ||
    /^(may|might) i (have|book|take|get|reserve|choose|pick|grab|claim|secure|save|fix|plan|organise|organize)\b/.test(f) ||
    /^(what|how) about\b/.test(f) ||
    /^do you have\b/.test(f);
  const interrogative = (f: string): boolean =>
    !politeRequest(f) &&
    !/^do (it|that)( please| then| now)?$/.test(f) &&
    (/^(am|is|are|was|were|do|does|did|have|has|had|can|could|will|would|shall|should|may|might|must) (i|we|you|it|that|this|they|he|she|there)\b/.test(f) ||
      /^(what|why|when|where|who|whom|which|how)\b/.test(f) ||
      /^(is|are|was|were) ((thursday|wednesday|today|tomorrow)( morning| afternoon)?|morning|afternoon|the \w+|my \w+) (ok|okay|alright|right|good|wise|better|best|available|possible|suitable|convenient|fine|perfect|great|correct|sure|ready|a good idea)\b/.test(f) ||
      /^(you|we) (sure|good|ok|okay|alright|ready|certain|reckon|think)\b/.test(f) ||
      /^sure about (that|it|this)\b/.test(f) ||
      /^that (ok|okay|alright|wise)\b/.test(f) ||
      /^(really|honestly|seriously)( please)?$/.test(f) ||
      /^(dont|isnt|arent|wont|wouldnt|couldnt|shouldnt|doesnt|didnt|havent) (we|i|you|it|that)\b/.test(f) ||
      /\bor (not|no|what)$/.test(f));
  /* D-18 withdrawal idioms made of benign words ("table it", "as you
     were", "come back to it", "take it back", "keep things as they
     are", "leave it as is") withdraw the earlier affirmation/value
     exactly as "hold off / scrap that" does. Keep/stay/as-is finals
     reject where move/cancel is on offer; as-is forms reject at
     every beat (they assert no change). */
  const asIs = (f: string): boolean =>
    /^(keep|leave|let|stay|remain)( (it|that|this|things|everything|them|us|we))? (as (they are|it is|is|we are)|alone|be|unchanged|the same)\b/.test(f) ||
    /^(keep|leave) (things|everything|it|that) (as they are|as it is|as is|alone|unchanged)\b/.test(f) ||
    /^(no change|same as before|same as it was|unchanged|stay put|stand pat|hold steady|no move)\b/.test(f);
  const withdrawal = (f: string): boolean =>
    asIs(f) || D19_WITHDRAWAL_RE.test(f.replace(/ (please|thanks|thank you)$/, "")) ||
    /^(hold off|scrap|drop|ditch|shelve|pause|abandon|forget|leave|skip|scratch|strike|bin|nix|undo|withdraw|retract|stop|wait|never mind|not now|later|another time|some other time|next time|stay|remain|back out|pull out|call it off|call off|take it back|take that back|take this back|take back|table|park|postpone|defer|delay|freeze|reverse|revert|rethink|reconsider|decline|kill|as you were|come back to (it|that|this)|circle back|revisit|hold your horses|hang fire|second thoughts|(?:i )?(?:change|changed) my mind|hold on|hang on)\b/.test(f) ||
    /^(put|leave) (it|that|this) on (hold|ice)\b/.test(f) ||
    /^(as (you|we) were|not today|another day|some other day|another week|next week|on another day|push (it|that|this) back|hold (it|that|this)|a second|a moment|a minute|one second|one moment|one minute|just a second|just a moment|wait a second|wait a moment|wait a minute|let me think|think about it|sleep on it|rain check|take a rain check|back burner|put a pin in it|hold that thought|bear with me|give me a (minute|moment|second)|start over|back to square one|wipe it|erase it|delete it|remove it|cross it out|tear (it|that) up)\b/.test(f) ||
    /^i (will|ll) pass\b/.test(f);
  const finalRejects = (prefix: string, seg: string): boolean => {
    const f = seg
      .replace(/^(please|thanks|thank you) /, "")
      .replace(/ (please|thanks|thank you)$/, "")
      .replace(/^(lets|let us|i will|we will|ill) /, "")
      .trim();
    if (!f || fillerOnly(prefix)) return false;
    if (asIs(f)) return true;
    /* D-19 keep/antonym finals reject (status quo / withdrawal). */
    if (/^(change nothing|nothing changes|no changes|keep everything|leave everything|everything stays)\b/.test(f)) return true;
    if (keepRejects && /\b(do not|dont|not|never) (change|move|reschedule)\b/.test(f)) return true;
    if (D19_WITHDRAWAL_RE.test(f)) return true;
    if (/^keep\b/.test(f) && keepRejects && !/^keep going\b/.test(f)) return true;
    if (/^hold (my|the|that|this) (slot|appointment|booking|visit)\b/.test(f) && keepRejects) return true;
    /* A different-day final ("yes, tomorrow instead", "yes, next
       week") rejects the offered slot where no such chip is on
       offer; where a tomorrow chip is on offer it is the alt. */
    if (/^(tomorrow instead|next week|another day|another week|on another day)( please)?$/.test(f) &&
        !choices.some((c) => /tomorrow/i.test(c.label))) return true;
    if (/^(stay|remain)\b/.test(f) && keepRejects) return true;
    if (withdrawal(f)) {
      if (new Set(slotIds(f)).size >= 2 && distinctValue(prefix, f)) return false;
      if (distinctValue(prefix, f) && /\b(thursday|wednesday|morning|afternoon|today|tomorrow)\b/.test(f)) return false;
      return true;
    }
    if (/^cancel\b/.test(f) && !cancelOnOffer) return true;
    /* D-18 question-form final, vocabulary-independent: any
       interrogative/doubt segment after an affirmation/value
       clarifies ("are we sure", "is that right", "shall we",
       "do we want that", "you sure", "really"). Polite requests
       ("can you book it", "what about Thursday afternoon") pass,
       and a polite request naming a distinct value resolves to it. */
    if (interrogative(f)) return true;
    if (
      !/\b(do not|dont|did not|didnt|does not|doesnt|is not|isnt|are not|arent|was not|wasnt|never|not|wont|will not|cant|cannot|can not|no longer)\b/.test(f)
    ) {
      if (/^(i )?(did|do) (show up|attend|come|turn up|arrive)\b/.test(f) && /\b(missed|did not show|failed to show|didnt show|never turned|never showed|did not turn|didnt turn|absent)\b/.test(prefix))
        return true;
      return false;
    }
    if (/^(not|never) (thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|1042|1043)( please)?$/.test(f))
      return false;
    if (/\b(no problem|not a problem|no worries|no doubt|cant wait|not bad)\b/.test(f)) return false;
    if (
      /\b(did not|didnt|do not|dont) (miss|show)\b/.test(f) &&
      /\b(rebook|change|reschedule|new patient|first visit)\b/.test(prefix) &&
      !/\bmissed\b/.test(prefix)
    )
      return false;
    if (/\b(did not|didnt|never) (show up|turn up|attend|attended|come in|turned up|showed up|arrived)\b/.test(f)) return false;
    if (/\bnever been (before|here)\b/.test(f)) return false;
    if (/^(not there)$/.test(f) || /\b(was not there|never came in|never made it|forgot my appointment)\b/.test(f)) return false;
    if (distinctValue(prefix, f)) return false;
    const negAction = f.match(/\b(?:do not|dont|not|never) (cancel|change|reschedule)\b/)?.[1];
    if (
      negAction &&
      !new RegExp(`\\b${negAction}\\b`).test(prefix) &&
      /\b(book|move|thursday|wednesday|morning|afternoon|yes|perfect)\b/.test(prefix)
    )
      return false;
    return true;
  };
  {
    /* D-19: doubt + marker + clear final -> final segment. */
    const sup = t.match(/^(.*?)\b(?:actually|wait|sorry|i mean|or rather|no wait) (.+)$/);
    if (sup && D19_DOUBT_RE.test(sup[1]) && !D19_DOUBT_RE.test(sup[2]) &&
        !/\b(do not|dont|never|not|no)\b/.test(sup[2]) &&
        /\b(yes|yeah|yep|book|move|cancel|thursday|wednesday|morning|afternoon|today|tomorrow|ten|three|four|two|1042|1043|maya|jordan|sam|someone|person|callback|sooner|earliest|soonest|count me in|sign me up|agreed|seal the deal|copy that)\b/.test(sup[2]))
      t = sup[2];
    /* D-18 lone question-form / withdrawal idiom: "shall we book
       it", "are we sure", "table it", "as you were", "keep things
       as they are" clarify at every beat. Polite requests and a
       leading marker naming the final value ("actually Thursday
       afternoon", "wait, book it") are not lone doubt. */
    const lone = t.replace(/^(please|thanks|thank you|hello|hi|hey) /, "");
    /* A leading withdrawal naming a rejected value plus a distinct
       stated alternative is a correction, not lone withdrawal
       ("scrap Thursday morning, Thursday afternoon", "scratch
       1043, ends in two", "table that Thursday afternoon"). */
    const loneCorrection =
      new Set(slotIds(lone).map((v) => (v === "am" ? "thu-am" : v === "pm" ? "thu-pm" : v))).size >= 2 ||
      /^(park|table|scrap|scratch|forget|drop|hold off|leave|skip) (it|that|this) (thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|1042|1043|yes|book)\b/.test(lone);
    if (
      !loneCorrection &&
      !/^(actually|wait|sorry|no wait|hang on|hold on|i mean|or rather)\b/.test(lone) &&
      !/\b(actually|wait|sorry|i mean|or rather) \w/.test(lone) &&
      (interrogative(lone) ||
        withdrawal(lone.replace(/^(lets|let us|i will|we will|ill) /, "")) ||
        (asIs(lone) && !/\b(actually|wait|sorry)\b/.test(lone)))
    )
      return null;
    /* D-18 marker-less interrogative final: "yes please book it
       are we sure", "earliest please is that right", "move it to
       Thursday morning shall we" — a substantive prefix followed by
       an interrogative/doubt segment to the end clarifies, whatever
       affirmed before it. A polite-request final passes, as does a
       doubt segment superseded by a correction marker + final
       affirmation/value ("are we sure, actually yes book it"). */
    const qRe =
      /\b(am|is|are|was|were|do|does|did|have|has|had|can|could|will|would|shall|should|may|might|must) (i|we|you|it|that|this|they|he|she|there)\b|\b(what|why|when|where|who|which|how) (is|are|was|were|do|does|did|about|if|else|now|then|so|though|come)\b|\b(you sure|sure about that|sure about it|sure about this|we good|you reckon|dont we|isnt it|arent we|wont we|wouldnt we|couldnt we|shouldnt we|doesnt it|that ok|that okay|that alright|that right|that good|that wise)\b/g;
    for (let m = qRe.exec(t); m; m = qRe.exec(t)) {
      if (m.index === 0) continue;
      const prefix = t.slice(0, m.index).trim();
      const seg = t.slice(m.index).trim();
      if (!prefix || fillerOnly(prefix)) continue;
      if (/^(i|we|you|it|that|this|they|he|she)$/.test(prefix)) continue;
      /* A polite-request final naming a distinct value is a
         correction to that value ("Thursday morning, could we do
         Thursday afternoon"). */
      if (politeRequest(seg) && distinctValue(prefix, seg)) { t = seg; break; }
      if (!interrogative(seg)) continue;
      if (/\b(actually|wait|sorry|i mean|or rather)\b.*\b(yes|book|move|cancel|thursday|wednesday|morning|afternoon|today|tomorrow|ten|three|four|two|1042|1043|maya|jordan|sam|someone|person|callback|sooner|earliest|soonest)\b/.test(seg) &&
          !interrogative(seg.replace(/^.*\b(actually|wait|sorry|i mean|or rather)\b ?/, "")))
        continue;
      return null;
    }
    /* Elliptical doubt finals with no auxiliary: "book it really",
       "yes please honestly", "Thursday morning or not". */
    const ell = t.match(/\b(really|honestly|seriously|huh|eh)( please)?$/) ??
      t.match(/\bor(?: (not|no|what))?( please)?$/);
    if (ell && ell.index !== undefined && ell.index > 0 &&
        !fillerOnly(t.slice(0, ell.index)))
      return null;
    const markerRe =
      /\b(no wait|wait no|but wait|oh wait|hold on|hang on|actually|sorry|wait|i mean|i meant|or rather|on second thought|second thoughts|scratch that|strike that)\b/g;
    let last: RegExpExecArray | null = null;
    for (let m = markerRe.exec(t); m; m = markerRe.exec(t)) last = m;
    if (last && last.index > 0) {
      const prefix = t.slice(0, last.index);
      const seg = t.slice(last.index + last[0].length).trim();
      if (seg && finalRejects(prefix, seg)) return null;
      if (
        !seg &&
        !fillerOnly(prefix) &&
        /\b(wait|hold on|hang on|scratch that|strike that)\b/.test(last[0])
      )
        return null;
    }
    const negCueRe =
      /\b(do not|dont|did not|didnt|does not|doesnt|is not|isnt|never|not|wont|will not|cant|cannot|can not|no longer)\b/g;
    let lastNeg: RegExpExecArray | null = null;
    for (let m = negCueRe.exec(t); m; m = negCueRe.exec(t)) lastNeg = m;
    if (lastNeg && lastNeg.index > 0) {
      const seg = t.slice(lastNeg.index);
      if (seg.split(" ").length <= 8 && finalRejects(t.slice(0, lastNeg.index), seg))
        return null;
    }
    if (/^keep (it|that|this|the|my)\b/.test(t) && keepRejects && !/\b(actually|wait|no wait|hold on|hang on|sorry)\b/.test(t))
      return null;
    const wdRe = new RegExp(
      `\\b(hold off|scrap|drop|ditch|shelve|pause|abandon|forget|leave|skip|scratch|strike|bin|nix|undo|withdraw|retract|never mind|call it off|back out|pull out|cancel|changed my mind|later|another time|stay|remain|table|park|postpone|defer|delay|freeze|reverse|revert|rethink|reconsider|decline|as you were|come back to (?:it|that|this)|circle back|revisit|take (?:it|that|this) back|keep (?:it|that|this|things|everything|the \\w+|my \\w+|\\w+)|leave (?:it|that|this|things|everything)|let (?:it|that|this|things) be|lets (?:table|park|come back|leave|keep)|let us (?:table|park|come back|leave|keep)|as (?:you|we) were|not today|another day|some other day|another week|next week|on another day|push (?:it|that|this) back|hold (?:it|that|this)|hold (?:my|the|that|this) (?:slot|appointment|booking|visit)|wait a (?:second|moment|minute)|same as before|same as it was|tomorrow instead|${D19_TRAILING_SRC})(?: \\w+){0,5}$`,
      "g",
    );
    const wdCands: RegExpExecArray[] = [];
    for (let m = wdRe.exec(t); m; m = wdRe.exec(t)) {
      wdCands.push(m);
      wdRe.lastIndex = m.index + 1;
    }
    for (const wd of wdCands.reverse()) {
      if (
        wd.index > 0 &&
        !/\boff the\s*$/.test(t.slice(0, wd.index)) &&
        !/\b(do not|dont|not|never)\s*$/.test(t.slice(0, wd.index)) &&
        finalRejects(t.slice(0, wd.index), wd[0])
      )
        return null;
    }
  }
  /* D-16 HIGH: negation-final correction. A trailing negated
     imperative / negation-final segment overrides any earlier
     affirmation or value — the final segment wins, and if it negates
     the action the matcher clarifies, never commits the rejected
     value ("yes perfect, no, do not book it", "yes, actually do not
     book it", "yes cancel it, no, do not cancel it", "Thursday
     morning, actually do not book it"). A lone negated imperative
     with no earlier affirmation/value ("do not book it", "no, don't
     add it") keeps its existing decline/clarify handling, and a
     distinct positive value after the negation ("do not book
     Thursday morning, book Thursday afternoon") is not final, so it
     still picks the stated alternative. */
  const negFinal = t.match(
    /\b(?:actually|wait|sorry|hang on|hold on|i mean|or rather|no|but)? ?(?:i )?(?:do not|dont|never|not) (?:want (?:to )?(?:book|move|cancel|change|reschedule|rebook|confirm|add|call|reserve|schedule|get|do)? ?|need (?:to )?(?:book|move|cancel|change|reschedule|rebook|confirm|add|call)? ?)?(?:please )?(?:book|move|cancel|change|reschedule|rebook|confirm|add|call|reserve|schedule|arrange|get|keep|do|proceed|go ahead)? ?(?:it|that|this|me|us|him|her|them|someone|a person|the person|my appointment|the appointment|your appointment|my visit|the visit|my booking|the booking|the callback|a callback|going|to (?:thursday|wednesday|today|tomorrow)(?: (?:morning|afternoon))?|(?:thursday|wednesday|today|tomorrow)(?: (?:morning|afternoon))?|morning|afternoon|ten|three|four|two|10|3|4|2)? ?(?:please|thanks|thank you)?$/,
  );
  const negFinalBare = t.match(
    /\b(?:actually|wait|sorry|hang on|hold on|i mean|or rather|no|but) (?:never mind|forget it|leave it|skip it|drop it|do not|dont|never)( please)?$/,
  );
  const negMatch = negFinal ?? negFinalBare;
  /* "Thursday morning, not afternoon" negates the ALTERNATIVE, not
     the asserted value — a bare "not <value>" with no negated verb
     is not a negation-final correction and keeps its D-15 handling. */
  const negatedAlternative =
    negMatch !== null &&
    /^ ?(?:actually|wait|sorry|hang on|hold on|i mean|or rather|no|but)? ?not (?:thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|10|3|4|2)\b/.test(negMatch[0]) &&
    !/\b(book|move|cancel|change|reschedule|rebook|confirm|add|call|reserve|schedule|want|need)\b/.test(negMatch[0]);
  if (negMatch && negMatch.index !== undefined && !negatedAlternative) {
    const prefix = t.slice(0, negMatch.index).trim();
    const distinctAction =
      /\b(?:do not|dont|not|never) (cancel|change|reschedule)\b/.test(negMatch[0]) &&
      /\b(book|move|thursday|wednesday|morning|afternoon)\b/.test(prefix) &&
      !/\b(cancel|change|reschedule)\b/.test(prefix);
    if (distinctValue(prefix, negMatch[0]) || distinctAction) {
      /* distinct stated alternative stands; fall through */
    } else
    if (
      /\b(yes|yeah|yep|yup|sure|perfect|great|ok|okay|fine|correct|right|book|move|cancel|change|reschedule|rebook|confirm|confirmed|proceed|go|keep|going|missed|thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|1042|1043|maya|jordan|sam|someone|person|callback|sooner|earlier|new patient|first visit)\b/.test(prefix)
    )
      return null;
  }
  t = t.replace(
    /^(no wait|wait no|hang on|hold on|scratch that|strike that|actually no|no actually) /,
    "",
  );
  t = t.replace(
    /^(?:do not|dont|never) (?:add|book|cancel|move|confirm|call)(?: it| that| this)? (?:actually|wait|no wait|sorry|hold on|hang on) /,
    "",
  );
  /* A leading withdrawal superseded by a marker + final value
     resolves to the final value ("park it, actually yes book it",
     "table that, actually Thursday afternoon"). */
  t = t.replace(
    /^(?:park|table|scrap|scratch|forget|drop|hold off on|hold off|leave|skip) (?:it|that|this) (?:(?:actually|wait|no wait|sorry|hold on|hang on) )?(?=(?:thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|1042|1043|yes|book)\b)/,
    "",
  );
  t = t.replace(
    /^(?:park|table|scrap|scratch|forget|drop|hold off on|hold off|leave|skip) (?:it|that|this) (?:actually|wait|no wait|sorry|hold on|hang on) /,
    "",
  );
  const re = new RegExp(
    `\\b(${CORRECTION_VALUE_SRC})(?: please| thanks| (?:my|the|your) (?:appointment|visit|booking|slot)| (?:appointment|visit|booking|slot))? ${CORRECTION_MARKER_SRC}(?: (?:make it|lets do|let us do|do|book|it is|its|i meant|meant|please|i need to|i want to|need to|want to|i have|i had|i am|im|i|we|have|had))* (${CORRECTION_VALUE_SRC}|no callback|dont add it|dont call me|no(?= please|$))\\b`,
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
  const n = ` ${normSpeech(spoken)
    .replace(
      /\b(why not|no matter what|no question|without question|without fail|no ifs or buts|come what may)\b/g,
      "yes",
    )
    /* D-17: not showing up IS the missed-appointment intent
       ("I did not show up today", "I failed to attend"). The
       negation-final guard runs first, so a correction away from
       it still clarifies. */
    .replace(
      /\b(did not|didnt|failed to|forgot to|unable to|never) (show up|turn up|attend|come in|make it in|arrive)\b/g,
      "missed my appointment",
    )
    /* D-18: "I never turned up / never showed up / was absent" is
       the same missed-appointment intent. */
    .replace(
      /\b(never|did not|didnt) (turned up|showed up|attended|arrived)\b/g,
      "missed my appointment",
    )
    .replace(/\b(was|were|am|is) absent\b/g, "missed my appointment")
    .replace(/\bnever been (before|here)\b/g, "new patient")
    .replace(/\bnever visited before\b/g, "new patient")
    .replace(/\b(did not|didnt|never|failed to) make it( today| yesterday)?\b/g, "missed my appointment")
    .replace(/\bforgot (my appointment|to come|to attend)\b/g, "missed my appointment")
    .replace(/\bwas not there\b/g, "missed my appointment")
    .replace(/\bnever (came in|made it)\b/g, "missed my appointment")
    .replace(/\bno show\b/g, "missed my appointment")} `;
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
    const yesWord = /\b(count me in|sign me up|no problem|not a problem|no worries|go ahead|go for it|do it|proceed|of course|by all means|lock it in|done deal|put me through|fire away|make it so|make it happen|seal it|i accept|undoubtedly|indeed|seal the deal|copy that|agreed|i agree|i am in|im in|book me in|get me booked|make the booking|finalise it|finalize it|wrap it up|perfecto|spot on|bang on|dead on|right on|brill|fab|lets roll|let us roll|crack on|full steam ahead|full speed ahead|green light|thumbs up|champion|wizard|mint|righto|okey dokey|roger|affirmative|proper job|job done|all sorted|lovely stuff|great stuff|good stuff|nice one|happy days|bob on|lets get cracking|get cracking|cracking on|roll on|full steam|steam ahead|onwards and upwards|lets go|sorted|cool|amazing|sweet|neat|handy|ideal|marvellous|splendid|smashing|fabulous|terrific|superb|delightful|pleasant|cracking|ace|magic|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|sorted|alright)\b/.test(n) || /\b(yes|yeah|yep)\b/.test(n) ||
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
      h === 10 ? /\b(10|ten)\b|\b10 ?am\b|\b10 a m\b/.test(positive)
      : h === 16 ? /\b(4|four)\b|\b4 ?pm\b|\b4 p m\b/.test(positive)
      : /\b(3|three)\b|\b3 ?pm\b|\b3 p m\b/.test(positive));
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
      /\b(yes|yeah|yep|sure|works|perfect|ok|okay|fine|great|good|cool|amazing|sweet|neat|handy|ideal|marvellous|splendid|smashing|fabulous|terrific|superb|delightful|pleasant|cracking|ace|magic|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|sorted|alright|add it|add that|that works|sounds good|lock it in|done deal|sign me up|go ahead|go for it|do it|proceed|of course|by all means|confirmed|that is correct|that is right|carry on|fire away|make it so|make it happen|seal it|i accept|accepted|undoubtedly|indeed|seal the deal|copy that|agreed|i agree|i am in|im in|book me in|get me booked|make the booking|finalise it|finalize it|wrap it up|perfecto|spot on|bang on|dead on|right on|brill|fab|lets roll|let us roll|crack on|full steam ahead|full speed ahead|green light|thumbs up|champion|wizard|mint|righto|okey dokey|roger|affirmative|proper job|job done|all sorted|lovely stuff|great stuff|good stuff|nice one|happy days|bob on|lets get cracking|get cracking|cracking on|roll on|full steam|steam ahead|onwards and upwards|lets go|sorted)\b/.test(positive);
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
    const confirmWords = /\b(yes|yeah|yep|sure|works|confirm|confirmed|still|perfect|ok|okay|fine|go for it|do it|proceed|of course|by all means|that is correct|that is right|cool|amazing|sweet|neat|handy|ideal|marvellous|splendid|smashing|fabulous|terrific|superb|delightful|pleasant|cracking|ace|magic|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|sorted|alright|no problem|lock it in|done deal|go ahead|carry on|fire away|make it so|make it happen|seal it|i accept|accepted|undoubtedly|indeed|seal the deal|copy that|agreed|i agree|i am in|im in|book me in|get me booked|make the booking|finalise it|finalize it|wrap it up|perfecto|spot on|bang on|dead on|right on|brill|fab|lets roll|let us roll|crack on|full steam ahead|full speed ahead|green light|thumbs up|champion|wizard|mint|righto|okey dokey|roger|affirmative|proper job|job done|all sorted|lovely stuff|great stuff|good stuff|nice one|happy days|bob on|lets get cracking|get cracking|cracking on|roll on|full steam|steam ahead|onwards and upwards|lets go|sorted)\b/;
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
    /\bwednesday\b|\bsooner\b|\bearlier\b|\bearliest\b|\bsoonest\b|\bfirst available\b|\bnext available\b|\basap\b|\bas soon as you can\b|\bquickest\b|\bfastest\b|\b(first|next|earliest|soonest) opening\b|\bany sooner\b|\bfirst you have\b|\bearliest available\b|whatever (is )?earliest|as soon as possible|\b9:?\s*15\b|\bnine fifteen\b|\bquarter past nine\b/.test(p) &&
    !(/\bthursday (morning|afternoon)\b/.test(p) && !/\bor\b/.test(p)) ? "wed-am" : null,
    (/\bthursday\b/.test(p) && /\bmorning\b/.test(p)) || /\b10:?\s*30\b/.test(p) || /\bten thirty\b/.test(p) || /\bhalf past ten\b/.test(p) || /\bhalf ten\b/.test(p) ? "thu-am" : null,
    (/\bthursday\b/.test(p) && /\bafternoon\b/.test(p)) || /\btwo\b/.test(p) || /\b2:?\s*00\b/.test(p) || /\b2 ?pm\b|\b2 p m\b/.test(p) ? "thu-pm" : null,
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
    (/\bwednesday\b|\bsooner\b|\bearlier\b|\bearliest\b|\bsoonest\b|\bfirst available\b|\bnext available\b|\basap\b|\bas soon as you can\b|\bquickest\b|\bfastest\b|\b(first|next|earliest|soonest) opening\b|\bany sooner\b|\bfirst you have\b|\bearliest available\b|whatever (is )?earliest|as soon as possible|\b9:?\s*15\b|\bnine fifteen\b|\bquarter past nine\b/.test(p) &&
      !(/\bthursday (morning|afternoon)\b/.test(p) && !/\bor\b/.test(p))),
    (/\bthursday\b/.test(p) && /\bmorning\b/.test(p)) || /\b10:?\s*30\b/.test(p) || /\bten thirty\b/.test(p) || /\bhalf past ten\b/.test(p) || /\bhalf ten\b/.test(p),
    (/\bthursday\b/.test(p) && /\bafternoon\b/.test(p)) || /\btwo\b/.test(p) || /\b2:?\s*00\b/.test(p) || /\b2 ?pm\b|\b2 p m\b/.test(p),
  ].filter(Boolean).length;
  if (slotSignals > 1) return null;
  /* D-16 exact clock: a stated clock time that is not a chip time
     ("Thursday at 2:30 p.m.", "3pm Thursday", "Thursday at 11am")
     is a different time from every chip — clarify, never round it
     to the nearest slot. Chip times are 9:15 / 10:30 / 2:00. */
  if (bySlot("thu-am") || bySlot("thu-pm") || bySlot("wed-am")) {
    const clock = p.match(/\b(\d{1,2}) (\d{2})\b/);
    if (clock && !["9 15", "10 30", "2 00"].includes(`${clock[1]} ${clock[2]}`))
      return null;
    const meridiem = p
      .replace(/\b(10 30|9 15|2 00) ?(am|pm|a m|p m)?\b/g, " ")
      .match(/\b(\d{1,2}) ?(am|pm)\b|\b(\d{1,2}) (a|p) m\b/);
    if (meridiem) {
      const h = meridiem[1] ?? meridiem[3];
      const mer = meridiem[2] ?? `${meridiem[4]}m`;
      if (!((h === "10" && mer === "am") || (h === "9" && mer === "am") || (h === "2" && mer === "pm")))
        return null;
    }
  }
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
    (/\bwednesday\b/.test(p) ||
    /\bsooner\b/.test(p) ||
    /\bearlier\b/.test(p) ||
    /\bearliest\b/.test(p) ||
    /\bsoonest\b/.test(p) || /\basap\b/.test(p) || /as soon as you can/.test(p) || /\bquickest\b/.test(p) || /\bfastest\b/.test(p) || /\b(first|next|earliest|soonest) opening\b/.test(p) || /\bany sooner\b/.test(p) || /\bfirst you have\b/.test(p) ||
    /\bfirst available\b/.test(p) ||
    /\bnext available\b/.test(p) ||
    /whatever (is )?earliest/.test(p) ||
    /as soon as possible/.test(p)) &&
    !(/\bthursday (morning|afternoon)\b/.test(p) && !/\bor\b/.test(p)) ||
    /\b9:?\s*15\b/.test(p) ||
    /\bnine fifteen\b/.test(p) ||
    /\bquarter past nine\b/.test(p)
  )
    return bySlot("wed-am");
  if (/\bthursday\b/.test(p) && /\bmorning\b/.test(p)) return bySlot("thu-am");
  if (/\bthursday\b/.test(p) && /\bafternoon\b/.test(p)) return bySlot("thu-pm");
  if (/\b10:?\s*30\b/.test(p) || /\bten thirty\b/.test(p) || /\bhalf past ten\b/.test(p) || /\bhalf ten\b/.test(p)) return bySlot("thu-am");
  if (/\b2:?\s*00\b/.test(p) || /\btwo (o'clock|pm)\b/.test(p) || /\btwo\b/.test(p) || /\b2 ?pm\b|\b2 p m\b/.test(p))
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
  /* Leading yes confirms only where a yes chip is on offer; at the
     name/intent beats it is a filler before the value ("yes Maya
     Patel") and must fall through to those rules. */
  if (/^(yes|yeah|yep|yup|sure|correct|absolutely)\b/.test(p.trim()) && byLabel(/^yes/))
    return byLabel(/^yes/);
  /* D-16 confirm affirmations without "yes": "go for it", "do it
     please", "proceed please", "confirmed, thank you", "that is
     correct/right", "exactly right", "book away please", "of
     course / by all means" confirm where a yes chip is on offer.
     At beats with no yes chip they carry no value. */
  if (
    (/\b(go for it|do it|proceed|book away|of course|by all means|that is correct|that is right|that is perfect|it is perfect|it is right|it is correct|thats correct|thats right|exactly right|exactly correct|confirmed|confirm it|confirm that|please confirm|please do|do please|carry on|fire away|make it so|make it happen|seal it|i accept|accepted|accept|undoubtedly|indeed|seal the deal|copy that|agreed|i agree|i am in|im in|book me in|get me booked|make the booking|finalise it|finalize it|wrap it up|perfecto|spot on|bang on|dead on|right on|brill|fab|lets roll|let us roll|crack on|full steam ahead|full speed ahead|green light|thumbs up|champion|wizard|mint|righto|okey dokey|roger|affirmative|proper job|job done|all sorted|lovely stuff|great stuff|good stuff|nice one|happy days|bob on|lets get cracking|get cracking|cracking on|roll on|full steam|steam ahead|onwards and upwards|lets go|sorted)\b/.test(p) ||
      (/\bkeep it\b/.test(p) && !choices.some((c) => /cancel/i.test(c.label)))) &&
    !/\b(do not|dont|not|never)\b/.test(p) &&
    byLabel(/^yes/)
  )
    return byLabel(/book it|move it/) && /\b(book away|do it|go for it)\b/.test(p)
      ? byLabel(/book it|move it/)
      : byLabel(/^yes/);
  /* D-15 clear affirmation alone ("cool", "sounds amazing",
     "alright thanks") confirms where a yes chip is on offer, and
     thanks where only thank-you chips are; at beats with neither
     it carries no value and clarifies. */
  if (
    /^(?:(spot on|bang on|dead on|right on|crack on|lets roll|full steam ahead|green light|thumbs up|brill|fab|mint|wizard|champion|righto|proper job|job done|all sorted|sorted|nice one|happy days|bob on|lets go)( please| thanks| thank you| then)?|(alright|okay|ok|alrighty)( please| thanks| thank you)?|((alright|okay|ok|alrighty|yeah|yes|basically|obviously|simply|actually|literally|honestly|frankly|of course|by all means) )?(that |thats )?(sounds |will do )?(cool|amazing|sweet|neat|handy|ideal|marvellous|marvelous|splendid|smashing|fabulous|terrific|superb|delightful|pleasant|cracking|ace|magic|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|great|perfect|fine|good|sound|sorted|glad|happy|pleased|delighted|thrilled|chuffed|nicely|certainly|definitely|absolutely|surely|yes|yeah|yep)( yes| yeah)?( please| thanks| thank you)?)$/.test(p.trim())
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
  /* D-18 intent vocabulary: "book me again / another appointment"
     is a rebook; "I am new here / brand new / first time here" is
     the new-patient intent. Each only picks its chip where that
     chip is on offer. */
  if (/\b(book me again|book again|book me in again|another appointment|another visit|book another|get me booked again)\b/.test(p) && byLabel(/rebook/))
    return byLabel(/rebook/);
  if (/\b(another appointment|another visit)\b/.test(p) && byLabel(/first visit|new patient/))
    return byLabel(/first visit|new patient/);
  if (/\b(new here|brand new|new to (the|this)|first time here|never been before|new caller|am new|im new|first timer)\b/.test(p) && byLabel(/first visit|new patient/))
    return byLabel(/first visit|new patient/);
  if (/\bcheck-?up\b/.test(p) && /\bthursday\b/.test(p)) return byLabel(/check-up/);
  /* D-16: reschedule and change are distinct chips where both are on
     offer — the final stated intent picks its own chip. */
  if (/\breschedule\b/.test(p)) return byLabel(/reschedule/) ?? byLabel(/change/);
  if (/\bchange\b/.test(p)) return byLabel(/change/) ?? byLabel(/reschedule/);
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
        !/^(\d+|\d+(am|pm)|m|p)$/.test(t) &&
        !BENIGN_TOKENS.has(t) &&
        !choiceWords.has(t),
    );
}

export function matchSpeechToChoice(spoken: string, choices: Choice[]): Choice | null {
  /* D-15: self-corrections resolve to the final value before any
     rule or residue check runs; an ambiguous correction clarifies. */
  const corrected = applySelfCorrection(normSpeech(spoken), choices);
  if (corrected === null) return null;
  const match = matchSpeechInner(corrected, choices);
  if (!match) return null;
  return residueTokens(corrected, choices).length === 0 ? match : null;
}

