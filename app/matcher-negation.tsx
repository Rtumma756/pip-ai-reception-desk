"use client";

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

