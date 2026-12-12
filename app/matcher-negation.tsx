"use client";

import type { Choice } from "./scenarios";

/* Negation scoping for the speech matcher (split from
   app/matcher.tsx in the D-20 round, which had 46 B of headroom
   under the 92,160 B per-file cap; behaviour-neutral move, same
   code, verified by the D-18/D-19 probes on the split build
   before the D-20 fix). */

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
export const PERSON_NOUN_SRC =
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
export const PREDICATIVE_NEG_SRC =
  `(?:(?:is|are|was|were) ${REJECTION_PRED_SRC}|(?:ruled out|crossed off|crossed out|struck off|a write off|off limits|out of the question|dead in the water|toast|kaput|off the cards|off the table|not an option|a no go|a non starter|non starter|not happening|not on the cards|a dud|washout))`;

/* Source phrases name where a move/counter-offer comes FROM, not
   the target ("move it from Friday to Thursday morning", "Thursday
   morning instead of Thursday afternoon", "call me from three to
   ten"): explained material, removed before value/residue analysis
   when a target value remains. */
const SOURCE_PHRASE_RE =
  /\b(?:from|instead of|rather than) (?:the )?(?:(?:today|tomorrow|thursday|wednesday|monday|tuesday|friday|saturday|sunday)(?: (?:morning|afternoon))?(?: at (?:ten|three|four|two|10|3|4)(?: (?:am|pm|oclock))?)?|(?:ten|three|four|two|10|3|4)(?: (?:am|pm|oclock))?)\b/g;
export const stripSourcePhrases = (text: string): string =>
  text.replace(SOURCE_PHRASE_RE, " ").replace(/\s+/g, " ").trim();

export function stripNegatedExplicit(text: string): NegationStrip {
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
  /* D-26 removal verbs generally (dump/axe/trash/… <value>)
     join the D-15 rejection verbs: "scratch/scrap/forget/ditch/skip <value>"
     negates that value exactly as a cue does, so a distinct stated
     alternative after it is picked ("scratch Thursday morning,
     Thursday afternoon instead") and the rejected value alone
     clarifies. "Scratch that, Thursday afternoon" is a correction
     (pronoun object), not a negation of the alternative. */
  positive = positive.replace(
    new RegExp(`\\b(?:scratch|scrap|forget|ditch|nix|bin|drop|skip|hold off on|hold off|pause|shelve|abandon|withdraw|undo|retract|strike|call off|table|park|dump|axe|bench|veto|quash|spike|trash|junk|discard|kill|bury|blackball|kibosh|mothball|scuttle|torpedo|jettison|redline|void|annul|rescind|revoke|delete|erase|remove|exclude|omit|slash|chop|cut|trim|unbook|unschedule|get rid of) (?:the )?${NEG_TARGET_SRC}\\b${NEG_OR_SRC}`, "g"),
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

export const NEGATION_IDIOM =
  /\b(no problem|not a problem|no worries|not bad|no doubt|cant wait|no complaints|no matter what|why not|no question|without question|without fail|no ifs or buts|come what may)\b/;


/* ---- Default-clarify fix round 2 (independent verification
   Dec 12, 2026): two defect kinds only. (1) Rejection /
   conflict finals built from benign tokens must clarify at
   every value beat; a stated exact clock must match the
   offered clock. (2) Clear natural frames that clarified
   must commit: soft/evaluative head + "please <action> it",
   "i can do/make <matching value>", "i would like/want
   <matching value>", alright/all right, bare matching
   clock, suits/fine-by-me, slot sooner/first/later/prefer,
   handoff person requests. Clear frames are anchored to
   the whole utterance and value-checked against the beat,
   so a mismatched value or a rejecting tail never rewrites
   and clarifies through the normal guards. ---- */
/* Fix round 3: rejection/conflict finals generalised by
   FAMILY grammar, not enumerated strings (re-verification
   Dec 12: pass/but-no/unavailable/no-go/keep variants of
   the round-2 finals escaped). Two classes:
   - UNIVERSAL rejection: pass-family morphology, any
     positive head + "but no", no-go/no-good predicative,
     keep/dont-change finals, state-unavailable finals.
     Clarifies at every value beat, cancel included.
   - CONFLICT finals: place/activity commitment at the
     offered time ("at work then", "meeting then", "on
     shift", "in meetings all morning", "hospital then").
     Clarifies everywhere EXCEPT cancel-confirm, where it
     is the caller's reason to cancel (re-verification
     adjudication). State finals ("working then", "diary
     full") stay universal per the round-2 probe. */
const PASS_TAIL = String.raw`(?: on (?:it|that|this|the \w+)(?: one| time| round)?| this (?:one|time|round)| that(?: one| time)?| for now)?(?: thanks| thank you| please)?$`;
const REJECTION_UNIVERSAL_RE = new RegExp(
  [
    /* pass family, morphological: pass/passing with any
       subject/aux, give/take a miss/pass, let it pass,
       sit/count/leave out, skip/miss/decline it */
    String.raw`\b(?:i |we )?(?:will |ll |am |are |is |was |were |gonna |going to |have to |had to |must )?(?:pass|passing)${PASS_TAIL}`,
    String.raw`\b(?:give|giving|gave|take|taking|took) (?:it|that|this)(?: one)? a (?:miss|pass|swerve|skip|bye)\b`,
    String.raw`\b(?:take|taking|took) a (?:pass|miss)\b`,
    String.raw`\b(?:let|letting) (?:it|that|this|things) (?:pass|slide|go)\b`,
    String.raw`\b(?:sit|sitting|sat) (?:this|it|that) ?out\b`,
    String.raw`\b(?:count|leave) (?:me|us) out\b`,
    String.raw`\b(?:skip|skipping|miss|missing|dodge|dodging|swerve|swerving|decline|declining|refuse|refusing) (?:it|that|this)(?: one| round| time)?(?: thanks| thank you| please)?$`,
    String.raw`\b(?:i|we) (?:decline|refuse)\b`,
    /* but-no family: any head, the final decides */
    String.raw`\bbut (?:no|nope|nah)(?: thanks| thank you| please)?$`,
    String.raw`\bbut not (?:that|it|this|thursday|friday|wednesday|today|tomorrow)(?: thanks| thank you)?$`,
    String.raw`\bbut (?:i |we )?(?:cant|cannot|can not|wont|will not)(?: make it| do it| attend| come| be there)?$`,
    /* thanks-but-no / no-thanks finals */
    String.raw`\b(?:thanks|thank you) but no(?: thanks| thank you)?$`,
    String.raw`\bno (?:thanks|thank you)$`,
    /* without-me finals */
    String.raw`\bwithout (?:me|us)\b`,
    /* conflicted affirmation: "yes but no" */
    String.raw`\b(?:yes|yeah|yep|sure) (?:but|and) no(?: thanks| thank you)?$`,
    /* sarcasm idiom rejection */
    String.raw`\bthat(?:ll| will| would) be the day\b`,
    /* no-go / no-good / no-joy predicative family */
    String.raw`\bno go\b`,
    String.raw`\b(?:is|are|was|were|sounds|looks|feels) no (?:good|joy|use)\b`,
    String.raw`\bno (?:good|joy)(?: for (?:me|us)| thursday| friday| wednesday| today| tomorrow| then)?$`,
    String.raw`\bnon starter\b`,
    /* keep finals: dont change/move/cancel/touch it,
       keep/leave it unchanged, no change */
    String.raw`\b(?:dont|do not|never) (?:change|move|touch|alter|shift|reschedule|swap|push|book) (?:it|that|this|anything|the appointment|my appointment)\b`,
    String.raw`\b(?:keep|leave) (?:it|that|this|the appointment|my appointment) (?:unchanged|as is|the same|alone)\b`,
    String.raw`\bno changes?(?: please| thanks| thank you)?$`,
    /* state-unavailable finals: diary full / fully booked /
       booked up / working then / away then / absent /
       impossible */
    String.raw`\b(?:diary|calendar|schedule|agenda) (?:is )?full\b`,
    String.raw`\bfully booked\b`,
    String.raw`\bbooked (?:up|solid)\b`,
    String.raw`\b(?:working|away|busy|travelling|traveling|absent|unavailable|occupied|committed) then\b`,
    String.raw`\bmark (?:me|us) absent\b`,
    String.raw`\babsent(?=$| (?:then|that|on|thursday|friday|wednesday|tomorrow)\b)`,
    String.raw`\b(?:impossible|not possible)\b`,
    /* callback-request final is not an affirmation:
       "yes book it, call me back about it" */
    String.raw`\b(?:call|ring|phone) (?:me|us) back about (?:it|that|this)\b`,
  ].join("|"),
);
/* Place/activity commitment grammar: (subject + be) +
   at/in/on + place-or-activity noun, bare activity noun +
   then, activity -ing + then, in-meetings-all-part,
   no-<resource> then, clash/commitment finals. The noun
   class is places/commitments generally, so unseen
   members ("at the office then", "in surgery then",
   "on call then", "school then") clarify too. */
const ACTIVITY_NOUN =
  "(?:work|the office|office|a meeting|meeting|meetings|a shift|shift|night shift|hospital|the hospital|surgery|the dentist|dentist|the doctor|doctor|school|the school|class|a class|childcare|a funeral|funeral|a wedding|wedding|a flight|flight|holiday|vacation|leave|duty|call|a call|training|a course|course|college|university|the gym|gym|church|court|an appointment|another appointment|a conference|conference|a seminar|seminar|a workshop|workshop|an exam|exam|a test|test|an interview|interview|a rehearsal|rehearsal|a match|match|a game|game|practice|a lesson|lesson|therapy|a session|session|a clinic|clinic|a ward|ward|the ward|a site|site|a job|job|a shift pattern|rota|roster)";
const CONFLICT_FINAL_RE = new RegExp(
  [
    String.raw`\b(?:i am|im|i will be|ill be|i was|we are|we will be|we ll be|i have|ive got|i got) (?:at|in|on) ${ACTIVITY_NOUN}(?: then| thursday| friday| wednesday| tomorrow| today| that (?:day|morning|afternoon)| all (?:morning|afternoon|day))?\b`,
    String.raw`\b(?:at|in|on) ${ACTIVITY_NOUN} then\b`,
    String.raw`\b(?:${ACTIVITY_NOUN}|school run|double booked|double-booked) then\b`,
    String.raw`\bin meetings? all (?:morning|afternoon|day)\b`,
    String.raw`\bmeetings? all (?:morning|afternoon|day)\b`,
    String.raw`\b(?:working|flying|travelling|traveling|commuting|driving|teaching|studying|training|operating|on duty|on call|on shift|on holiday|on leave|out of town|abroad|overseas|away from home) (?:a shift |the night shift |then|thursday|friday|tomorrow)\b`,
    String.raw`\bworking (?:a|the|night|day|late|early) shift\b`,
    String.raw`\bno (?:childcare|transport|cover|babysitter|car|lift|way (?:there|to get there)) then\b`,
    String.raw`\b(?:a clash|clashes|clashing|double booked|prior commitment|another commitment|already committed|fully committed)(?: then| thursday| friday| tomorrow)?\b`,
    String.raw`\b(?:diary|calendar|schedule) says no\b`,
    String.raw`\bno room in (?:my|the) (?:diary|calendar|schedule)\b`,
    String.raw`\b(?:cant|cannot|can not) fit (?:it|that|this) in\b`,
  ].join("|"),
);
/* Chant final: the same day/part token repeated 3+ at the
   end picks nothing at slot/negotiation/cancel/handoff
   (the caller never chose a part/value); at a confirm/
   move beat the offered value is already fixed and the
   matching-day chant is clear affirmation there. */
const CHANT_FINAL_RE =
  /\b(thursday|wednesday|friday|today|tomorrow|morning|afternoon)(?: \1){2,}$/;
export function hasRejectionFinal(text: string, choices?: Choice[]): boolean {
  const t = text.trim();
  if (REJECTION_UNIVERSAL_RE.test(t)) return true;
  const cancelBeat = !!choices?.some((c) => /^yes, cancel it/i.test(c.label));
  /* "dont cancel it" affirms a booking, rejects a cancel:
     clarify everywhere except the book-confirm beat. */
  const bookBeat = !!choices?.some((c) => c.offeredSlotId && /book it/i.test(c.label));
  if (!bookBeat && /\b(?:dont|do not|never) cancel (?:it|that|this)\b/.test(t)) return true;
  if (!cancelBeat && CONFLICT_FINAL_RE.test(t)) return true;
  const offeredBeat = !!choices?.some((c) => c.offeredSlotId);
  /* "but not <part>" rejects only the offered part;
     "thursday morning but not afternoon" picks morning. */
  const offeredPart = choices?.find((c) => c.offeredSlotId)?.offeredSlotId;
  if (offeredPart && new RegExp(`\\bbut not ${offeredPart.endsWith("am") ? "morning" : "afternoon"}\\b`).test(t)) return true;
  if (!offeredBeat && CHANT_FINAL_RE.test(t)) return true;
  return false;
}

const HOUR_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};
const SLOT_CLOCK: Record<string, number> = {
  "thu-am": 10 * 60 + 30, "thu-pm": 14 * 60, "wed-am": 9 * 60 + 15,
};
function offeredClocks(choices: Choice[]): number[] | null {
  const offered = choices.find((c) => c.offeredSlotId)?.offeredSlotId;
  if (offered) return [SLOT_CLOCK[offered]];
  if (choices.length && choices.every((c) => c.slotId && !c.action))
    return choices.map((c) => SLOT_CLOCK[c.slotId as string]);
  if (choices.some((c) => c.tag === "callback-agree")) return [15 * 60, 10 * 60];
  if (choices.some((c) => /^yes, cancel it/i.test(c.label))) return [11 * 60];
  return null;
}
/* Exact stated clock must match an offered clock:
   "book thursday at ten" clarifies against offered 10:30,
   while "see you thursday at two" matches offered 2:00. */
export function statedClockMismatch(text: string, choices: Choice[]): boolean {
  const offered = offeredClocks(choices);
  if (!offered) return false;
  const hours = Object.keys(HOUR_WORDS).join("|");
  const t = text
    .replace(new RegExp(String.raw`\b(?:not|no|never) (?:at )?(?:half past (?:${hours})|(?:${hours}) (?:thirty|fifteen|oclock)|${hours})\b`, "g"), " ")
    .replace(/\s+/g, " ");
  const stated: number[] = [];
  const push = (h: number, m: number) => stated.push((h * 60 + m) % 720);
  for (const m of t.matchAll(new RegExp(String.raw`\bhalf past (${hours})\b`, "g")))
    push(HOUR_WORDS[m[1]], 30);
  for (const m of t.matchAll(new RegExp(String.raw`\bquarter past (${hours})\b`, "g")))
    push(HOUR_WORDS[m[1]], 15);
  for (const m of t.matchAll(new RegExp(String.raw`\b(${hours}) (thirty|fifteen|forty five|oh five|oclock)\b`, "g")))
    push(HOUR_WORDS[m[1]], m[2] === "thirty" ? 30 : m[2] === "fifteen" ? 15 : m[2] === "forty five" ? 45 : m[2] === "oh five" ? 5 : 0);
  for (const m of t.matchAll(new RegExp(String.raw`\bat (${hours})\b(?!\s+(?:thirty|fifteen|oclock)\b)`, "g")))
    push(HOUR_WORDS[m[1]], 0);
  /* day + bare hour ("thursday two", "friday eleven"); "one"
     after a day is the pronoun ("cancel the friday one"),
     never a 1:00 clock. */
  for (const m of t.matchAll(new RegExp(String.raw`\b(?:thursday|wednesday|friday|monday|tuesday|today|tomorrow) (${hours})\b(?!\s+(?:thirty|fifteen|oclock|people|person)\b)`, "g")))
    if (m[1] !== "one") push(HOUR_WORDS[m[1]], 0);
  for (const m of t.matchAll(new RegExp(String.raw`\b(${hours}) (?:today|tomorrow)\b`, "g")))
    push(HOUR_WORDS[m[1]], 0);
  for (const m of t.matchAll(/\b(\d{1,2}) (30|15|45|00)\b/g))
    push(Number(m[1]), Number(m[2]));
  /* digit am/pm ("3pm", "3 pm"); the minutes of "10 30am"
     are not an hour, so a digit+space before blocks it. */
  for (const m of t.matchAll(/(?<!\d\s)\b(\d{1,2})\s?(?:am|pm)\b/g))
    if (Number(m[1]) >= 1 && Number(m[1]) <= 12) push(Number(m[1]), 0);
  return stated.some((s) => !offered.some((o) => o % 720 === s));
}

/* Fix round 3 clear widening, by frame FAMILY: affirmation
   idiom heads (done deal / youve got it / consider it
   done / slang evaluatives), availability frames, take/
   give-me, reserve-verb class, slot-is-perfect, move-verb
   class (shift/push/swap/change/reschedule), cancel-verb
   class + modal cancel + confirming-cancellation, slot
   give-me/later, negotiation clock-in-part forms, handoff
   person-synonym class. Every frame stays anchored to
   the whole utterance and value-checked, so a mismatched
   value or rejecting tail never rewrites. */
const HEAD_SRC =
  "(?:done deal|youve got it|you got it|consider it done|thatll do nicely|works a treat|happy days|by all means|yes indeed|nice one|spot on|please proceed|proceed please|sounds good|sounds great|sounds perfect|sounds fine|all right|of course|yes|yeah|yep|yup|sure|okay|ok|alright|absolutely|definitely|certainly|perfect|great|lovely|fine|good|wonderful|excellent|brilliant|fantastic|awesome|superb|splendid|terrific|fabulous|marvellous|marvelous|delightful|pleasant|ideal|neat|sweet|cool|amazing|tremendous|grand|nice|best|correct|super|smashing|ace|fab|righto|deal|proceed|cracking|magic)";
const SLOT_VALUE: Record<string, { day: string; part: string; clock: string; alt: string; half?: string }> = {
  "thu-am": { day: "thursday", part: "morning", clock: "ten thirty", alt: "half past ten", half: "half ten" },
  "thu-pm": { day: "thursday", part: "afternoon", clock: "two", alt: "two oclock" },
  "wed-am": { day: "wednesday", part: "morning", clock: "nine fifteen", alt: "quarter past nine" },
};
/* Matching-value expression for one offered slot. `bare`
   adds the bare day/part (unambiguous only when a single
   value is on offer, i.e. a confirm/move beat). */
function valueSrc(slotId: string, bare: boolean): string {
  const v = SLOT_VALUE[slotId];
  const clocks = [v.clock, v.alt, ...(v.half ? [v.half] : [])];
  const forms = [
    `${v.day} ${v.part} at ${v.clock}(?: in the ${v.part})?`,
    `${v.day} at ${v.clock}(?: in the ${v.part})?`,
    `${v.day} ${v.part}`,
    ...clocks.map((c) => `${v.day} ${c}`),
    ...clocks.map((c) => `${c} on ${v.day}`),
    ...clocks.map((c) => `${c} ${v.day}`),
    ...clocks.map((c) => `at ${c} on ${v.day}`),
    ...clocks.map((c) => `at ${c} ${v.day}`),
    `${v.clock} in the ${v.part} on ${v.day}`,
    `${v.day} ${v.clock} in the ${v.part}`,
    `the ${v.day} ${v.part} one`,
    `the ${v.part} one`,
    ...clocks.map((c) => `the ${c}`),
    ...clocks,
  ];
  if (bare) forms.push(v.part, v.day);
  return `(?:${forms.join("|")})`;
}
const OTHER_DAYS = (day: string) =>
  ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    .filter((d) => d !== day).join("|");
/* Verb classes: reserve/book verbs, move verbs, cancel
   verbs, handoff person synonyms — classes, not strings,
   so unseen members of the same family commit too. */
const BOOK_VERB = "(?:book|reserve|save|hold|grab|secure|schedule|arrange|fix|pencil in|set up|sort out|sort)";
const MOVE_VERB = "(?:move|shift|push|swap|change|reschedule|rebook|bring forward|transfer|switch)";
const CANCEL_VERB = "(?:cancel|scrap|ditch|bin|wipe|remove|delete|erase|drop|unbook|axe|dump|trash|kill|call off|strike off|take off)";
const PERSON_SRC =
  "(?:live person|real person|real human|human being|staff member|member of staff|team member|one of your team|customer service|front desk|person|human|agent|representative|operator|receptionist|someone|somebody|staff|advisor|adviser|consultant|support|somebody real|someone real)";

/* Anchored clear-frame rewrite to a canonical form the
   existing pipeline already commits, or null to leave the
   utterance to the normal guards. */
export function clearFrameRewrite(text: string, choices: Choice[]): string | null {
  const t = text.trim();
  const offered = choices.find((c) => c.offeredSlotId)?.offeredSlotId;
  const bookBeat = !!offered && choices.some((c) => /book it/i.test(c.label));
  const moveBeat = !!offered && choices.some((c) => /move it/i.test(c.label));
  const cancelBeat = !offered && choices.some((c) => /^yes, cancel it/i.test(c.label));
  const slotBeat = choices.length > 0 && choices.every((c) => c.slotId && !c.action);
  const handoffBeat = choices.some((c) => c.tag === "handoff-accept");
  const negBeat = choices.some((c) => c.tag === "callback-agree");
  const alright = /^(?:alright|all right)(?: please| thank you| thanks)?$/.test(t);

  if (bookBeat || moveBeat) {
    const action = bookBeat ? "book" : "move";
    const canon = `yes ${action} it`;
    const v = valueSrc(offered as string, true);
    const day = SLOT_VALUE[offered as string].day;
    const part = SLOT_VALUE[offered as string].part;
    const frames = [
      new RegExp(`^${HEAD_SRC} (?:please )?${action} it(?: please)?$`),
      new RegExp(`^${HEAD_SRC} (?:please )?${action} it (?:to|for) ${v}(?: please)?$`),
      new RegExp(`^${HEAD_SRC} go ahead(?: and)? ${action} it(?: please)?$`),
      new RegExp(`^${HEAD_SRC}(?: please)?$`),
      new RegExp(`^(?:${HEAD_SRC} )?i can (?:do|make)(?: it)? ${v}(?: please)?$`),
      new RegExp(`^${v} i can (?:do|make)(?: it)?$`),
      new RegExp(`^${HEAD_SRC} ${v}(?: please)?$`),
      new RegExp(`^(?:i would like|i want|i would love|can i have|may i have|could i have) ${v}(?: please)?$`),
      new RegExp(`^(?:actually|sorry|i meant|i mean) ${v}(?: please)?$`),
      new RegExp(`^(?:make it|go with|lets go with) ${v}(?: please)?$`),
      new RegExp(`^not (?:${OTHER_DAYS(day)}) ${v}$`),
      new RegExp(`^${v} not (?:${OTHER_DAYS(day)})$`),
      new RegExp(`^see you ${v}$`),
      new RegExp(`^(?:add|put) me (?:in|for) ${v}(?: please)?$`),
      new RegExp(`^(?:add|put) ${v} (?:in|to) (?:the|my) diary(?: please)?$`),
      new RegExp(`^${v} works(?: well)?(?: for me)?$`),
      new RegExp(`^i am (?:free|available) ${v}(?: ${action} it)?(?: please)?$`),
      new RegExp(`^i prefer (?:the )?${v}(?: please)?$`),
      new RegExp(`^${v}(?: please)?$`),
      /^(?:that|it) (?:suits|fits) me(?: fine)?$/,
      /^(?:that is|its|it is) fine with me$/,
      /^fine by me$/,
      /^all confirmed(?: thank you| thanks)?$/,
      /^(?:that one|the one)(?: please)?$/,
      /* availability family: im available/free/good (for)
         <value|then>, optional action tail */
      new RegExp(`^(?:i am|im|we are|we re)? ?(?:available|free|good|all good|okay|ok|fine)(?: for| at| on)? (?:${v}|then|that time)(?: please)?(?: ${action} it)?(?: please)?$`),
      new RegExp(`^(?:i am|im|we are) (?:available|free|good|all good)(?: please)? ${action} it(?: please)?$`),
      /* take / give-me family */
      new RegExp(`^(?:i will|ill|we will|we ll) take (?:the )?${v}(?: please)?$`),
      new RegExp(`^give (?:me|us) ${v}(?: please)?$`),
      /* reserve-verb class (book beat) / move-verb class
         (move beat), object and value in either order */
      ...(bookBeat ? [
        new RegExp(`^(?:please |${HEAD_SRC} )?${BOOK_VERB} (?:me |us )?(?:in |for )?${v}(?: for (?:me|us))?(?: please)?$`),
        new RegExp(`^(?:please )?${BOOK_VERB} ${v} for (?:me|us)(?: please)?$`),
        new RegExp(`^(?:please |${HEAD_SRC} )?book (?:that|the|this) (?:slot|appointment|time)(?: for (?:me|us))?(?: please)?$`),
        new RegExp(`^(?:please )?book the ${part} appointment(?: please)?$`),
        new RegExp(`^book it for ${v}(?: please)?$`),
        /^(?:take|grab) that slot for (?:me|us)(?: please)?$/,
      ] : [
        new RegExp(`^(?:please |${HEAD_SRC} |go ahead and )?${MOVE_VERB} (?:it |that |this |me |us |my appointment |the appointment )?(?:to |for )?${v}(?: please)?$`),
        new RegExp(`^bring (?:it|that|this|my appointment) forward to ${v}(?: please)?$`),
        new RegExp(`^${v} instead(?: please)?(?: move it)?(?: please)?$`),
      ]),
      /* name-down family */
      new RegExp(`^(?:put|add) (?:my|our) name (?:down )?(?:for|to) ${v}(?: please)?$`),
      new RegExp(`^(?:put|add) (?:me|us) down for ${v}(?: please)?$`),
      /* slot/value-is-perfect + suits + will-do family */
      new RegExp(`^(?:that|the|this) (?:slot|time|appointment|one) is (?:perfect|ideal|great|fine|good|lovely)(?: for (?:me|us))?(?: please)?(?: ${action} it)?(?: please)?$`),
      new RegExp(`^${v} is (?:perfect|ideal|great|fine|good|lovely)(?: for (?:me|us))?(?: please)?(?: ${action} it)?(?: please)?$`),
      new RegExp(`^perfect timing (?:please )?${action} ${v}(?: please)?$`),
      new RegExp(`^${v} (?:suits|fits) (?:me|us)(?: down to the ground| fine| well)?(?: please)?(?: ${action} it)?(?: please)?$`),
      new RegExp(`^${v} will do(?: nicely)?(?: please)?(?: ${action} it)?(?: please)?$`),
      /* value + action tail, value works + action tail */
      new RegExp(`^${v}(?: please)? ${action} it(?: please)?$`),
      new RegExp(`^(?:${HEAD_SRC} )?${v} works(?: well)?(?: for (?:me|us))?(?: please)?(?: ${action} it)?(?: please)?$`),
      /* attend family */
      new RegExp(`^i (?:can|will) attend ${v}(?: please)?(?: ${action} it)?(?: please)?$`),
      /* go-ahead-with-value family */
      new RegExp(`^(?:yes |please )?go ahead (?:with )?${v}(?: please)?$`),
      new RegExp(`^please go ahead with ${v}(?: please)?$`),
      /* negated other day + matching value */
      new RegExp(`^(?:i cant do|i cannot do|not) (?:${OTHER_DAYS(day)})(?: at all)? ${v}(?: works)?(?: please)?(?: ${action} it)?(?: please)?$`),
      /* that slot/appointment please */
      new RegExp(`^(?:yes )?(?:that|the|this) (?:slot|appointment|time)(?: please)?(?: ${action} it)?(?: please)?$`),
      new RegExp(`^${part} appointment works(?: please)? ${action} it(?: please)?$`),
      new RegExp(`^${v} for (?:me|us)(?: please)?$`),
    ];
    if (alright || frames.some((re) => re.test(t))) return canon;
    return null;
  }
  if (cancelBeat) {
    /* Cancel object grammar: friday / friday eleven /
       eleven oclock on friday / fridays appointment / it.
       A thursday/monday object or a non-eleven clock never
       matches, so mismatched cancels clarify. */
    const obj =
      "(?:it|that|this|friday|fridays (?:appointment|visit|booking|slot|eleven)|friday (?:eleven|appointment|visit|booking|slot)|friday eleven oclock|friday at eleven(?: oclock)?|eleven oclock on friday|eleven oclock friday|the eleven oclock on friday|the friday (?:appointment|visit|booking|slot|eleven(?: oclock)?|one)|my friday (?:appointment|visit|booking|slot)|my (?:appointment|visit|booking|slot)|the (?:appointment|visit|booking|slot)|my booking friday)";
    const frames = [
      new RegExp(`^${HEAD_SRC} (?:please )?cancel it(?: please)?$`),
      new RegExp(`^${HEAD_SRC} go ahead(?: and)? cancel it(?: please)?$`),
      new RegExp(`^${HEAD_SRC}(?: please)?$`),
      /^(?:remove|delete|erase) my (?:friday )?(?:appointment|visit|booking|slot)(?: please)?$/,
      /^take me out of (?:friday|the friday appointment|my friday appointment)(?: please)?$/,
      /^(?:yes )?(?:the friday one|friday at eleven|eleven oclock friday|friday eleven) cancel it(?: please)?$/,
      /^friday cancel it please$/,
      /^cancel (?:eleven oclock friday|friday at eleven|friday eleven)(?: please)?$/,
      /^(?:not|dont|do not|never) keep it cancel it(?: please)?$/,
      /^make it cancell?ed(?: please)?$/,
      /^confirmed cancel (?:friday|it)(?: please)?$/,
      /^i (?:cannot|cant|can not|wont be able to|will not be able to|am unable to) (?:make|come|attend|be there)(?: friday| it| on friday)?(?: please)? cancel it(?: please)?$/,
      /^cancel it(?: please)? i (?:cannot|cant|can not) (?:attend|make it|come)(?: friday)?$/,
      /* cancel-verb class + friday object, either order */
      new RegExp(`^(?:please |yes |go ahead )?(?:please )?cancel (?:my |the )?${obj}(?: please)?$`),
      new RegExp(`^(?:please |yes |go ahead )?(?:please )?(?:scrap|ditch|bin|wipe|remove|delete|erase|drop|unbook|axe|dump|trash|kill|call off|strike off) (?:my |the )?(?:friday|fridays (?:appointment|visit|booking|slot|eleven)|friday (?:eleven|appointment|visit|booking|slot)|friday eleven oclock|the friday (?:appointment|visit|booking|slot|eleven(?: oclock)?|one)|my friday (?:appointment|visit|booking|slot)|my booking friday)(?: please)?$`),
      new RegExp(`^(?:please )?${CANCEL_VERB} (?:friday|friday eleven) (?:from|off) (?:the|my) (?:diary|schedule|list)(?: please)?$`),
      /^take friday off (?:my|the) (?:schedule|diary|list)(?: please)?$/,
      /^(?:please )?take (?:me|us) off the friday list(?: please)?$/,
      /^(?:please )?remove (?:me|us) from friday(?: eleven)?(?: please)?$/,
      /^(?:please )?cancel (?:me|us) out of friday(?: please)?$/,
      /* modal / need / calling-to cancel family */
      new RegExp(`^(?:sorry )?(?:i|we) (?:have to|must|need to|want to|would like to|got to|gotta) cancel ${obj}(?: sorry)?(?: please)?$`),
      new RegExp(`^sorry (?:i|we) (?:have to|must|need to) cancel ${obj}(?: please)?$`),
      new RegExp(`^(?:calling|ringing|phoning) to cancel ${obj}(?: please)?$`),
      /^friday(?: eleven)? needs cancelling(?: please)?$/,
      /* confirming-cancellation family */
      /^(?:please )?confirm(?:ing)? (?:the )?cancellation (?:of|for) friday(?: please)?$/,
      /^confirming cancellation(?: please)?$/,
      /* cannot-attend + cancel tail family */
      /^(?:i wont be coming|i will not be coming|i cant attend|i cannot attend|i cant make it|i cannot make it)(?: friday| on friday)?(?: please)? cancel(?: it)?(?: please)?$/,
      /^(?:please )?cancel(?: it)?(?: please)? (?:i cant attend|i cannot attend)(?: friday)?$/,
    ];
    if (alright || frames.some((re) => re.test(t))) return "yes cancel it";
    return null;
  }
  if (slotBeat) {
    const bySlot = (id: string) =>
      choices.some((c) => c.slotId === id)
        ? `${SLOT_VALUE[id].day} ${SLOT_VALUE[id].part} please` : null;
    if (/^(?:as soon as possible|asap|soonest possible|earliest possible)(?: please)?$/.test(t))
      return choices.some((c) => c.slotId === "wed-am") ? "something sooner please" : null;
    if (/^(?:the )?first one(?: please)?$/.test(t))
      return bySlot(choices[0].slotId as string);
    if (/^(?:the )?later one(?: please)?$/.test(t)) return bySlot("thu-pm");
    /* give-me / take / want + part-or-relative slot family */
    const rel = t.match(
      /^(?:give (?:me|us)|i will take|ill take|i want|i would like|can i have|may i have|i prefer)? ?(?:the )?(morning|afternoon|later|earlier|first available|soonest|earliest|first|later slot|earlier slot)(?: slot| appointment| one)?(?: please)?$/,
    );
    if (rel && /^(?:give|i |ill|can|may|the|morning|afternoon|later|earlier|first|soonest|earliest)/.test(t)) {
      const k = rel[1];
      if (k === "morning" || k === "earlier" || k === "earlier slot") return bySlot("thu-am");
      if (k === "afternoon" || k === "later" || k === "later slot") return bySlot("thu-pm");
      return choices.some((c) => c.slotId === "wed-am") ? "something sooner please" : bySlot("thu-am");
    }
    if (/^earliest you have(?: please)?$/.test(t))
      return choices.some((c) => c.slotId === "wed-am") ? "something sooner please" : null;
    const prefer = t.match(/^i prefer the (morning|afternoon)(?: please)?$/);
    if (prefer) return bySlot(prefer[1] === "morning" ? "thu-am" : "thu-pm");
    const notPart = t.match(/^not the (morning|afternoon) the (morning|afternoon)(?: please)?$/);
    if (notPart && notPart[1] !== notPart[2])
      return bySlot(notPart[2] === "morning" ? "thu-am" : "thu-pm");
    for (const c of choices) {
      const v = valueSrc(c.slotId as string, false);
      const frames = [
        new RegExp(`^(?:${HEAD_SRC} )?i can (?:do|make)(?: it)? ${v}(?: please)?$`),
        new RegExp(`^(?:i would like|i want|can i have|may i have|could i have) ${v}(?: please)?$`),
        new RegExp(`^(?:actually|sorry|i meant|i mean|make it|go with|lets go with) ${v}(?: please)?$`),
        new RegExp(`^${HEAD_SRC} ${v}(?: please)?$`),
        new RegExp(`^(?:add|put) me (?:in|for) ${v}(?: please)?$`),
        new RegExp(`^i prefer (?:the )?${v}(?: please)?$`),
        new RegExp(`^${v} works(?: well)?(?: for me)?$`),
        new RegExp(`^${v}(?: please)?$`),
        new RegExp(`^(?:give (?:me|us)|i will take|ill take) (?:the )?${v}(?: please)?$`),
        new RegExp(`^${v} (?:slot|appointment)(?: please)?$`),
        new RegExp(`^(?:the )?${SLOT_VALUE[c.slotId as string].part} (?:slot|appointment)(?: please)?$`),
      ];
      if (frames.some((re) => re.test(t))) return bySlot(c.slotId as string);
    }
    return null;
  }
  if (negBeat) {
    /* Callback clock-in-part family: today-at-three and
       tomorrow-at-ten in any natural order, optional
       call/ring/phone-me-back carrier. Other clocks never
       match and clarify through the clock guard. */
    const today3 =
      "(?:today at three(?: in the afternoon)?|three today|three pm today|today three pm|three this afternoon|three in the afternoon today|today at 3 ?pm|3 ?pm today|call me back at 3 ?pm today)";
    const tom10 =
      "(?:tomorrow at ten(?: in the morning)?|ten tomorrow|tomorrow ten am|ten in the morning tomorrow|tomorrow at 10 ?am|10 ?am tomorrow|tomorrow morning at ten|ten tomorrow morning)";
    const carrier = "(?:(?:please )?(?:call|ring|phone) (?:me|us)(?: back)? (?:at )?)?";
    if (new RegExp(`^${carrier}${today3}(?: works(?: for (?:me|us))?)?(?: please)?$`).test(t) ||
        new RegExp(`^${today3} works(?: for (?:me|us))?(?: please)?$`).test(t))
      return "today at three";
    if (new RegExp(`^${carrier}${tom10}(?: works(?: for (?:me|us))?)?(?: please)?$`).test(t) ||
        new RegExp(`^${tom10} works(?: for (?:me|us))?(?: please)?$`).test(t))
      return "tomorrow at ten instead";
    return null;
  }
  if (handoffBeat) {
    const frames = [
      new RegExp(`^(?:i want|i would like|i need|may i|can i|could i) (?:to )?(?:speak|talk) (?:to|with) (?:a |an )?${PERSON_SRC}(?: please)?$`),
      new RegExp(`^(?:speak|talk) (?:to|with) (?:a |an )?${PERSON_SRC}(?: please)?$`),
      new RegExp(`^(?:a |an |the )?${PERSON_SRC}(?: please)?$`),
      new RegExp(`^(?:please )?(?:get|hand|put|connect|transfer) (?:me|us) (?:through to|over to|on to|to) (?:a |an |the )?${PERSON_SRC}(?: please)?$`),
      new RegExp(`^(?:please )?(?:hand|put) (?:me|us) over to (?:a |an )?${PERSON_SRC}(?: please)?$`),
      new RegExp(`^(?:i want|i would like|i need|can i have|may i have) (?:a |an )?${PERSON_SRC}(?: please)?$`),
      new RegExp(`^can (?:somebody|someone) real help (?:me|us)(?: please)?$`),
      /^(?:please )?get someone on the line(?: please)?$/,
      new RegExp(`^${HEAD_SRC} (?:please )?get someone(?: on the line)?(?: please)?$`),
      new RegExp(`^(?:please )?connect (?:me|us) to (?:a |an )?${PERSON_SRC}(?: please)?$`),
    ];
    if (alright || frames.some((re) => re.test(t))) return "get someone please";
    return null;
  }
  return null;
}
