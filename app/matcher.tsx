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
import { AFFIRM_RE, BENIGN_TOKENS, HEDGE_EXEMPT, hasHedge, stripIntensifiers } from "./matcher-lexicon";
import { applySelfCorrection } from "./matcher-correction";
import { NEGATION_IDIOM, PERSON_NOUN_SRC, PREDICATIVE_NEG_SRC, clearFrameRewrite, hasRejectionFinal, statedClockMismatch, stripNegatedExplicit, stripSourcePhrases } from "./matcher-negation";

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


function matchSpeechInner(spoken: string, choices: Choice[]): Choice | null {
  let n = ` ${normSpeech(spoken)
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
  /* D-31: a soft affirmation head naming THIS beat's action
     ("ready/glad/happy to cancel it" at cancel-confirm,
     "ready to move it" at move-confirm) is clear direct
     speech, not openness to a different action — the hedge
     class is beat-blind, so normalise it to the plain
     affirmation here where the chips on offer are known.
     Naming a different action is untouched and clarifies in
     the tail guard / hedge class. */
  n = n.replace(
    /\b(?:ready|glad|happy|willing|keen|prepared|pleased|content|eager|delighted|thrilled|satisfied|fine|okay|perfect|great|sure|certain|confident|set|good|all set|signed up|wrapped up|sealed|slotted in|inked in|in the diary) (?:to|with|about|for) (cancel|cancelling|scrap|scrapping|move|moving|shift|shifting|reschedule|rescheduling|change|changing|book|booking|keep|keeping|reserve|confirm) it\b/g,
    (whole, verb: string) => {
      const cls = /cancel|scrap/.test(verb) ? "cancel" : /move|shift|reschedule|change/.test(verb) ? "move" : "book";
      const onOffer =
        cls === "cancel" ? choices.some((c) => /cancel/i.test(c.label))
        : cls === "move" ? choices.some((c) => /move it/i.test(c.label))
        : choices.some((c) => /book it/i.test(c.label)) && !choices.some((c) => /cancel|move it/i.test(c.label));
      return onOffer ? `yes ${cls} it` : whole;
    },
  );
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
    /* D-29: negation scopes over the connect/transfer/pass/
       put-through frame however many words it carries ("do
       not connect me to a person" must never commit the
       handoff, and never guess the opposite chip either —
       it clarifies, as the QA battery expects; the shorter
       negated get/need/want-person forms keep their decline
       reading below). */
    const negatedConnect =
      /\b(dont|do not|never|not|cant|cannot|can not|wont|will not) (connect|transfer|pass|put|bring|fetch) (me|us|my call|the call|this call)( (to|with) (a|an|the) (person|human|agent|representative|operator|someone|anyone)| through)?\b/.test(nNeg) ||
      /\b(dont|do not|never) (connect|transfer) (me|us)\b/.test(nNeg);
    if (negatedConnect) return null;
    const wantsPerson = !negatedPerson &&
      /\b(person|human|someone|get someone|someone on the line|connect me|put me through)\b/.test(n);
    const bareNo = /^\s*(no|nope|nah)\b/.test(n) && !/\b(no problem|not a problem|no worries|no doubt)\b/.test(n);
    const nS = ` ${stripIntensifiers(n)} `;
    const yesWord = AFFIRM_RE.test(n) || AFFIRM_RE.test(nS) || /\b(count me in|sign me up|no problem|not a problem|no worries|go ahead|go for it|do it|proceed|of course|by all means|lock it in|done deal|all set|signed up|wrapped up|sealed|slotted in|inked in|in the diary|put me through|fire away|make it so|make it happen|seal it|i accept|undoubtedly|indeed|seal the deal|copy that|agreed|i agree|i am in|im in|book me in|get me booked|make the booking|finalise it|finalize it|wrap it up|perfecto|spot on|bang on|dead on|right on|brill|fab|lets roll|let us roll|crack on|full steam ahead|full speed ahead|green light|thumbs up|champion|wizard|mint|righto|okey dokey|roger|affirmative|proper job|job done|all sorted|lovely stuff|great stuff|good stuff|nice one|happy days|bob on|lets get cracking|get cracking|cracking on|roll on|full steam|steam ahead|onwards and upwards|lets go|sorted|cool|amazing|sweet|neat|handy|ideal|marvellous|splendid|smashing|fabulous|terrific|superb|delightful|pleasant|cracking|ace|magic|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|sorted|alright)\b/.test(n) || /\b(count me in|sign me up|no problem|go ahead|do it|proceed|lock it in|done deal|fire away|seal it|agreed|i am in|im in|book me in|spot on|bang on|dead on|right on|green light|thumbs up|lets go|sorted|cool|amazing|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|alright)\b/.test(nS) || /\b(yes|yeah|yep)\b/.test(n) ||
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
    const yes = noProblem || AFFIRM_RE.test(positive) || AFFIRM_RE.test(stripIntensifiers(positive)) ||
      /\b(count me in|sign me up|i am in|im in|thumbs up|game on|spot on|bang on|dead on|right on|locked in|all in|all set|signed up|wrapped up|sealed|in the diary|book me in|go ahead|do it|proceed|agreed|sorted)\b/.test(stripIntensifiers(positive)) ||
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
    const confirmPos = (confirmWords.test(n) || AFFIRM_RE.test(n) || AFFIRM_RE.test(stripIntensifiers(n)) ||
      /\b(count me in|sign me up|i am in|im in|thumbs up|game on|spot on|bang on|dead on|right on|locked in|all in|book me in|go ahead|do it|proceed|agreed|sorted)\b/.test(stripIntensifiers(n))) && !ambiguous &&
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
    { const c = bySlot("wed-am"); if (c) return c; }
  if (/\bthursday\b/.test(p) && /\bmorning\b/.test(p) && bySlot("thu-am")) return bySlot("thu-am");
  if (/\bthursday\b/.test(p) && /\bafternoon\b/.test(p) && bySlot("thu-pm")) return bySlot("thu-pm");
  if ((/\b10:?\s*30\b/.test(p) || /\bten thirty\b/.test(p) || /\bhalf past ten\b/.test(p) || /\bhalf ten\b/.test(p)) && bySlot("thu-am")) return bySlot("thu-am");
  if (/\b2:?\s*00\b/.test(p) || /\btwo (o'clock|pm)\b/.test(p) || /\btwo\b/.test(p) || /\b2 ?pm\b|\b2 p m\b/.test(p))
    { const c = bySlot("thu-pm"); if (c) return c; }
  // Confirmation: "yes" / "that's perfect" / "please book it" / "move it".
  // The specific phrasing picks its own chip first ("please book it" is
  // the book-it chip, not the first yes chip) — the chips are near
  // synonyms, but the caller's words should land on the chip that says
  // them.
  if (/\b(lock (?:it|me|us) in|bag it|grab it|sign (?:me|us) up|count (?:me|us) in|done deal|go ahead|put (?:me|us) down)\b/.test(p) && byLabel(/^yes/))
    return byLabel(/book it|move it/) ?? byLabel(/^yes/);
  if (/please book/.test(p) || /book it/.test(p))
    return byLabel(/book it/) ?? byLabel(/^yes/);
  if (/please move/.test(p) || /move it/.test(p))
    return byLabel(/move it/) ?? byLabel(/^yes/);
  /* Specific confirmation phrasing picks its own chip ("yes, that's
     right" is not the "Yes, cancel it" chip just because both start
     with yes). */
  if (/that'?s perfect|that is perfect/.test(p)) return byLabel(/that'?s perfect/) ?? byLabel(/^yes/);
  if (/that'?s right|that is right/.test(p)) return byLabel(/that'?s right/) ?? byLabel(/^yes/);
  /* D-23: "book/move Thursday morning please" at a confirm beat
     confirms the offered slot, as "book it" does. */
  if (/\b(book|bag|grab|claim|secure|reserve|take)\b/.test(p) && /\b(thursday|wednesday|morning|afternoon)\b/.test(p) && byLabel(/^yes/))
    return byLabel(/book it/) ?? byLabel(/^yes/);
  if (/\bmove\b/.test(p) && /\b(thursday|wednesday|morning|afternoon)\b/.test(p) && byLabel(/^yes/))
    return byLabel(/move it/) ?? byLabel(/^yes/);
  /* D-25: "confirm Thursday please" at a confirm beat confirms
     the offered slot, as "book Thursday morning please" does. */
  if (/\bconfirm\b/.test(p) && /\b(thursday|wednesday|morning|afternoon|it|that|this|slot|appointment|booking|visit|time|day)\b/.test(p) && byLabel(/^yes/))
    return byLabel(/book it|move it/) ?? byLabel(/^yes/);
  /* D-26: "confirm cancel/move/book please" at a confirm beat
     confirms the named action, as confirm-Thursday does. */
  if (/\bconfirm (cancel|move|book|change|reschedule)\b/.test(p) && byLabel(/^yes/))
    return byLabel(/cancel it|move it|book it/) ?? byLabel(/^yes/);
  /* D-26: bare part + suitability ("afternoon would be good",
     "morning works for me please thanks") picks that part's slot
     where on offer; repeated polite tail is still polite. */
  /* D-30: bare part + suitability verb ("afternoon works",
     "morning suits") picks that part, as part-works-for-me does. */
  if (/\bmorning\b/.test(p) && !/\bafternoon\b/.test(p) &&
      /\b(would be|works|suits|fits|is) (good|great|perfect|fine|ok|okay|alright|lovely|brilliant|ideal|better|best|for me|for us)\b|\bworks for (me|us)\b|\bsuits (me|us)\b|\bmorning (works|suits|fits)\b/.test(p) &&
      bySlot("thu-am"))
    return bySlot("thu-am");
  if (/\bafternoon\b/.test(p) && !/\bmorning\b/.test(p) &&
      /\b(would be|works|suits|fits|is) (good|great|perfect|fine|ok|okay|alright|lovely|brilliant|ideal|better|best|for me|for us)\b|\bworks for (me|us)\b|\bsuits (me|us)\b|\bafternoon (works|suits|fits)\b/.test(p) &&
      bySlot("thu-pm"))
    return bySlot("thu-pm");
  /* D-26 clear referent affirmations at a book-confirm beat
     ("keep/take that one", "that one confirmed/booked"): affirm
     only where no cancel/move chip makes keep ambiguous. */
  if (!choices.some((c) => /cancel|move/i.test(c.label)) && byLabel(/^yes/) &&
      (/\b(keep|take) that one\b/.test(p) ||
       /* D-27 clear-participle class generally (settled/included/
          listed/approved/decided/finalised/organised/planned/
          handled/completed…), sorted-out / taken-care-of, and
          that-one-works affirm like confirmed/booked do. */
       /\b(that one|this one|thursday|wednesday|it) (is )?(confirmed|booked|sorted( out)?|agreed|settled|included|listed|approved|decided|finalised|finalized|organised|organized|planned|handled|completed|fixed|arranged|scheduled|reserved|saved|secured|locked|pinned|noted|marked|added|registered|enrolled|accepted|wanted|needed|preferred|chosen|picked|selected|taken care of|works|suits|fits)(?! (against|instead|(already )?(through|by|via|on|to|with|in favour of|in favor of) \w+ing|already (cancelled|canceled|moved|shifted|changed|rescheduled|booked|kept|scrapped|dropped|ditched|binned|postponed)|for (someone|somebody|anyone|anybody)( else| different| other)?|for another|a different|another (day|time|slot|person))\b)\b/.test(p)))
    return byLabel(/book it/) ?? byLabel(/^yes/);
  /* D-27: "the morning/afternoon one please" picks that part. */
  if (/\bthe morning one\b/.test(p) && !/\bafternoon\b/.test(p) && bySlot("thu-am")) return bySlot("thu-am");
  if (/\bthe afternoon one\b/.test(p) && !/\bmorning\b/.test(p) && bySlot("thu-pm")) return bySlot("thu-pm");
  /* D-28 clear direct speech (safe-direction fixes): bare part
     pick ("not afternoon, morning" strips to "morning"),
     value-it-is, confirming-<value>, perfect-<value>, reserve-
     that-for-me, that-is-the-one-for-me, will-be-there, and
     cancel-action forms naming the appointment ("please cancel
     that appointment", "get rid of that appointment", "scrap my
     friday appointment", "i want it cancelled") — cancel forms
     only where a cancel chip is on offer, never a book confirm. */
  if (/^\s*(morning|afternoon)( please| thanks| thank you)*\s*$/.test(p) && bySlot(/morning/.test(p) ? "thu-am" : "thu-pm"))
    return bySlot(/morning/.test(p) ? "thu-am" : "thu-pm");
  if (/\b(thursday|wednesday)( morning| afternoon)? it is\b/.test(p) && byLabel(/^yes/))
    return byLabel(/book it|move it/) ?? byLabel(/^yes/);
  if (/\b(morning|afternoon) it is\b/.test(p) && bySlot(/morning it is/.test(p) ? "thu-am" : "thu-pm"))
    return bySlot(/morning it is/.test(p) ? "thu-am" : "thu-pm");
  if (/\bconfirming\b/.test(p) && /\b(thursday|wednesday|morning|afternoon|it|that|this)\b/.test(p) && byLabel(/^yes/))
    return byLabel(/book it|move it/) ?? byLabel(/^yes/);
  if (/\bperfect (thursday|wednesday)( morning| afternoon)?\b/.test(p) && byLabel(/^yes/))
    return byLabel(/that'?s perfect/) ?? byLabel(/^yes/);
  if (/\b(reserve|book|take|keep) (that|this|it)( one)? for (me|us)\b/.test(p) && byLabel(/^yes/) &&
      !choices.some((c) => /cancel|move/i.test(c.label)))
    return byLabel(/book it/) ?? byLabel(/^yes/);
  if (/\bthat is the one for (me|us)\b/.test(p) && byLabel(/^yes/))
    return byLabel(/book it|move it/) ?? byLabel(/^yes/);
  if (/\b(i will|ill|we will) be there\b/.test(p) && byLabel(/^yes/))
    return byLabel(/book it|move it/) ?? byLabel(/^yes/);
  if ((/\bcancel (that|this|the|my|your|friday|monday|tuesday|saturday|sunday)( \w+)?( appointment| visit| booking| slot)?\b/.test(p) ||
       /\b(get rid of|scrap|drop|ditch) (that|this|the|my|your)( \w+)?( appointment| visit| booking| slot)\b/.test(p) ||
       /\bwant it cancelled\b/.test(p) || /\bcancel away\b/.test(p)) &&
      byLabel(/cancel/))
    return byLabel(/cancel it/) ?? byLabel(/cancel/);
  if (/\b(put|stick|add|write) (thursday|wednesday)( morning| afternoon)? in (my|the|your) (diary|calendar|book|schedule)\b/.test(p) && byLabel(/^yes/))
    return byLabel(/book it|move it/) ?? byLabel(/^yes/);
  if (/\b(that one|this one|it) (is )?in (my|the|your) (diary|calendar|book|schedule)\b/.test(p) && byLabel(/^yes/) &&
      !choices.some((c) => /cancel|move/i.test(c.label)))
    return byLabel(/book it/) ?? byLabel(/^yes/);
  if (/^\s*(confident|certain|sure)( please| thanks)?\s*$/.test(p) && byLabel(/^yes/))
    return byLabel(/^yes/);
  /* D-29 clear direct speech: part-noun slot pick ("the
     morning slot please"), part-for-me ("morning for me
     please"), reserve-that-slot-for-me, cancellation/move/
     booking-is-right and go-ahead-with-the-cancellation
     affirmations naming this beat's action. Negated forms
     clarify in applySelfCorrection / the negation stripper
     before these rules; an explicit not/never here also
     blocks them. */
  if (!/\b(not|never|dont|do not)\b/.test(p)) {
    if (/\b(the )?(morning) (slot|appointment|visit|one|time)\b/.test(p) && !/\bafternoon\b/.test(p) && bySlot("thu-am")) return bySlot("thu-am");
    if (/\b(the )?(afternoon) (slot|appointment|visit|one|time)\b/.test(p) && !/\bmorning\b/.test(p) && bySlot("thu-pm")) return bySlot("thu-pm");
    if (/^\s*(morning|afternoon) for (me|us)( please| thanks| thank you)*\s*$/.test(p) && bySlot(/morning/.test(p) ? "thu-am" : "thu-pm"))
      return bySlot(/morning/.test(p) ? "thu-am" : "thu-pm");
    if (/\b(reserve|book|take|keep|save|secure) (that|this|the) (slot|appointment|visit|one|time)( for (me|us))?\b/.test(p) && byLabel(/^yes/) &&
        !choices.some((c) => /cancel|move/i.test(c.label)))
      return byLabel(/book it/) ?? byLabel(/^yes/);
    if (/\b(that|this|the) cancellation is (right|correct|perfect|fine|good)\b/.test(p) && byLabel(/cancel/))
      return byLabel(/cancel it/) ?? byLabel(/cancel/);
    if (/\b(go ahead|proceed|carry on) with the cancellation\b/.test(p) && byLabel(/cancel/))
      return byLabel(/cancel it/) ?? byLabel(/cancel/);
    if (/\b(that|this|the) (move|reschedule) is (right|correct|perfect|fine|good)\b/.test(p) && byLabel(/move it/))
      return byLabel(/move it/);
    if (/\b(go ahead|proceed|carry on) with the (move|reschedule)\b/.test(p) && byLabel(/move it/))
      return byLabel(/move it/);
    if (/\b(settled|decided|agreed|fixed|confirmed) (on|for) (thursday|wednesday|morning|afternoon)\b/.test(p) && byLabel(/^yes/) &&
        !choices.some((c) => /cancel|move/i.test(c.label)))
      return byLabel(/book it/) ?? byLabel(/^yes/);
    if (/\b(that|this|the) booking is (right|correct|perfect|fine|good)\b/.test(p) && byLabel(/^yes/) &&
        !choices.some((c) => /cancel|move/i.test(c.label)))
      return byLabel(/book it/) ?? byLabel(/^yes/);
    /* D-30 clear direct speech: wanting the offered appointment
       ("I would like that appointment") confirms it where no
       cancel/move chip makes it ambiguous; moving my/the
       appointment ("move my appointment please") affirms the
       move where a single move chip is on offer (at a two-move-
       chip beat with no stated slot it still clarifies). */
    if (/\b(i would like|i want|i need|id like) (that|this|the) (appointment|slot|visit|booking|one)\b/.test(p) && byLabel(/^yes/) &&
        !choices.some((c) => /cancel|move/i.test(c.label)))
      return byLabel(/book it/) ?? byLabel(/^yes/);
    if (/\bmove (my|the|your|this|that) (appointment|visit|booking|slot)\b/.test(p) && byLabel(/move it/) &&
        choices.filter((c) => /move it/i.test(c.label)).length === 1)
      return byLabel(/move it/);
  }
  /* D-29 affirming participle tail at the right beat: a tail
     naming this beat's action affirms it ("handled by
     scrapping it" at cancel-confirm, "settled in favour of
     moving" at move-confirm, "handled by booking it" at
     book-confirm). Wrong-action tails already clarified in
     applySelfCorrection, so these rules only see the right
     action (or a non-participle context naming it). A move
     tail with two move chips and no stated slot clarifies
     rather than guessing a slot. */
  /* D-30: affirming tails in every grammar form affirm their
     beat — infinitive (decided to cancel/shift/reserve it),
     after/once/following (sorted after cancelling it, decided
     once moved), already + participle. The correction guard has
     already clarified every wrong-action/other tail, so a
     participle head + this beat's action word here is the
     affirming tail and only that. */
  const partHead =
    /\b(confirmed|booked|sorted|agreed|settled|decided|organised|organized|planned|handled|completed|taken care of|resolved|finalised|finalized|arranged|scheduled|fixed|approved|listed|included)\b/.test(p);
  if (/\b(cancelling|canceling|cancelled|canceled|cancellation|scrapping|scrapped|binning|binned|ditching|ditched)\b/.test(p) &&
      !/\b(book|booking|moving|shifting|rescheduling)\b/.test(p) && byLabel(/cancel/))
    return byLabel(/cancel it/) ?? byLabel(/cancel/);
  if (partHead && /\b(to cancel|to scrap|to bin|to ditch|to drop|once cancelled|following cancellation|after cancelling|already cancelled)\b/.test(p) &&
      !/\b(book|booking|moving|shifting|rescheduling|move it)\b/.test(p) && byLabel(/cancel/))
    return byLabel(/cancel it/) ?? byLabel(/cancel/);
  if (/\b(moving|moved|shifting|shifted|rescheduling|rescheduled|postponing|postponed|pushing|pushed|changing|changed)\b/.test(p) &&
      !/\b(book|booking|cancel|cancelling)\b/.test(p) && byLabel(/move it/) &&
      (choices.filter((c) => /move it/i.test(c.label)).length === 1 ||
       /\b(thursday|wednesday|morning|afternoon)\b/.test(p)))
    return byLabel(/move it/);
  if (partHead && /\b(to move|to shift|to reschedule|to change|to postpone|to swap|once moved|once shifted|after moving|after shifting|already moved|already shifted)\b/.test(p) &&
      !/\b(book|booking|cancel|cancelling|cancel it)\b/.test(p) && byLabel(/move it/) &&
      (choices.filter((c) => /move it/i.test(c.label)).length === 1 ||
       /\b(thursday|wednesday|morning|afternoon)\b/.test(p)))
    return byLabel(/move it/);
  if (/\b(booking|booked|keeping|kept)\b/.test(p) &&
      partHead &&
      !/\b(cancel|cancelling|moving|shifting|rescheduling)\b/.test(p) && byLabel(/^yes/) &&
      !choices.some((c) => /cancel|move/i.test(c.label)))
    return byLabel(/book it/) ?? byLabel(/^yes/);
  if (partHead && /\b(to book|to keep|to reserve|to confirm|once booked|after booking|already booked)\b/.test(p) &&
      !/\b(cancel|cancelling|moving|shifting|rescheduling|move it|cancel it)\b/.test(p) && byLabel(/^yes/) &&
      !choices.some((c) => /cancel|move/i.test(c.label)))
    return byLabel(/book it/) ?? byLabel(/^yes/);
  /* D-31 clear benign-complement / soft affirmation speech:
     a participle or soft head with a benign complement
     ("confirmed at reception" — channel normalised in
     applySelfCorrection — "booked in for Thursday", "planned
     for Thursday morning", "sorted with the clinic", "signed
     up for Thursday", "all set for Thursday", "happy with
     Thursday"), a bare soft affirmation ("all set", "sealed",
     "in the diary", "ready"), a soft head naming this beat's
     action ("ready/glad/pleased to cancel/move/book it",
     "good to go"), and a stated value that is perfect
     ("Thursday morning is perfect") affirm this beat. Wrong-
     action / different-value tails already clarified in
     applySelfCorrection, so these rules only see the right
     action/value; at beats with no yes chip they carry no
     value and fall through to the slot rules. */
  if (byLabel(/^yes/) && !/\b(not|never|dont|do not|without)\b/.test(p)) {
    const beatChip = byLabel(/cancel it/) ?? byLabel(/move it/) ?? byLabel(/book it/) ?? byLabel(/^yes/);
    if (/\b(thursday|wednesday)( morning| afternoon)? is (perfect|great|good|fine|ideal|lovely|brilliant|excellent)\b/.test(p) ||
        /\b(morning|afternoon) is (perfect|great|good|fine|ideal|lovely|brilliant|excellent)\b/.test(p))
      return beatChip;
    if (/^\s*(all set|signed up|signed off|wrapped up|sealed|slotted in|inked in|in the diary|put in the diary|dealt with|seen to|ready|set|certain|confident|good to go|ready to go|all set to go)( please| thanks| thank you)?\s*$/.test(p))
      return beatChip;
    if (/\b(confirmed|booked|sorted|agreed|settled|decided|planned|scheduled|reserved|arranged|handled|completed|organised|organized|finalised|finalized|approved|registered|enrolled|accepted|listed|included|marked|noted|added|saved|secured|locked|pinned|fixed|resolved|all set|signed up|wrapped up|sealed|slotted in|inked in|in the diary|ready|willing|prepared|keen|glad|pleased|content|happy|delighted|thrilled|eager|satisfied|fine|okay|perfect|great|sure|certain|confident|set|good) (today|(?:in for|down for|up for|for|on|at|with|over|by|through|via|in) (?:thursday|wednesday|today|tomorrow|morning|afternoon|me|us|the clinic|the diary|my diary|reception|the phone|text))\b/.test(p))
      return beatChip;
    if (/\b(ready|willing|prepared|keen|glad|pleased|content|happy|delighted|thrilled|eager|satisfied|fine|okay|perfect|great|sure|certain|confident|set|good|all set|signed up|wrapped up|sealed|slotted in|inked in|in the diary) to (book|keep|reserve|confirm|cancel|scrap|move|shift|reschedule|change|go ahead|go)\b/.test(p))
      return beatChip;
  }
  if (/\b(cancelling|cancelled|canceled)\b/.test(p) && !/\bbook\b/.test(p) && byLabel(/cancel/))
    return byLabel(/cancel it/) ?? byLabel(/cancel/);
  if (/\b(moving|moved)\b/.test(p) && !/\b(book|cancel)\b/.test(p) && byLabel(/move it/))
    return byLabel(/move it/);
  if (/\bcancel it\b/.test(p)) return byLabel(/cancel it/) ?? byLabel(/^yes/);
  /* Leading yes confirms only where a yes chip is on offer; at the
     name/intent beats it is a filler before the value ("yes Maya
     Patel") and must fall through to those rules. */
  if ((/^(yes|yeah|yep|yup|sure|correct|absolutely)\b/.test(p.trim()) || /\b(yes|yeah|yep)\b/.test(p)) && byLabel(/^yes/))
    return byLabel(/^yes/);
  /* D-16 confirm affirmations without "yes": "go for it", "do it
     please", "proceed please", "confirmed, thank you", "that is
     correct/right", "exactly right", "book away please", "of
     course / by all means" confirm where a yes chip is on offer.
     At beats with no yes chip they carry no value. */
  const pS = ` ${stripIntensifiers(p)} `;
  if (
    (AFFIRM_RE.test(p) || AFFIRM_RE.test(pS) ||
      /\b(count me in|sign me up|i am in|im in|thumbs up|game on|spot on|bang on|dead on|right on|locked in|all in|book me in|go ahead|do it|proceed|agreed|sorted|sign it off|pin it down|lock it down|nail it down|run with it)\b/.test(pS) || /\b(go for it|do it|proceed|book away|of course|by all means|that is correct|that is right|that is perfect|it is perfect|it is right|it is correct|thats correct|thats right|exactly right|exactly correct|confirmed|confirm it|confirm that|please confirm|please do|do please|carry on|fire away|make it so|make it happen|seal it|i accept|accepted|accept|undoubtedly|indeed|seal the deal|copy that|agreed|i agree|i am in|im in|book me in|get me booked|make the booking|finalise it|finalize it|wrap it up|perfecto|spot on|bang on|dead on|right on|brill|fab|lets roll|let us roll|crack on|full steam ahead|full speed ahead|green light|thumbs up|champion|wizard|mint|righto|okey dokey|roger|affirmative|proper job|job done|all sorted|lovely stuff|great stuff|good stuff|nice one|happy days|bob on|lets get cracking|get cracking|cracking on|roll on|full steam|steam ahead|onwards and upwards|lets go|sorted)\b/.test(p) ||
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
    /^(?:(spot on|bang on|dead on|right on|crack on|lets roll|full steam ahead|green light|thumbs up|brill|fab|mint|wizard|champion|righto|proper job|job done|all sorted|sorted|nice one|happy days|bob on|lets go|tremendous|first class|top notch|top drawer|first rate|world class|all in)( please| thanks| thank you| then)*|(alright|okay|ok|alrighty)( please| thanks| thank you)?|((alright|okay|ok|alrighty|yeah|yes|basically|obviously|simply|actually|literally|honestly|frankly|of course|by all means) )?(that |thats )?(sounds |will do )?(cool|amazing|sweet|neat|handy|ideal|marvellous|marvelous|splendid|smashing|fabulous|terrific|superb|delightful|pleasant|cracking|ace|magic|lovely|brilliant|fantastic|awesome|wonderful|excellent|grand|great|perfect|fine|good|sound|sorted|glad|happy|pleased|delighted|thrilled|chuffed|nicely|certainly|definitely|absolutely|surely|yes|yeah|yep)( yes| yeah)?( please| thanks| thank you)*)$/.test(p.trim()) ||
    /^(spot on|bang on|dead on|right on|game on|thumbs up|locked in|all in|count me in|sign me up|i am in|im in|book me in)( please| thanks| thank you)*$/.test(pS.trim())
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
  /* D-23: the stated intent picks its own chip where both the
     first-visit and new-patient chips are on offer. */
  if (/\bnew patient\b/.test(p)) return byLabel(/new patient/) ?? byLabel(/first visit/);
  if (/\bfirst visit\b/.test(p)) return byLabel(/first visit/) ?? byLabel(/new patient/);
  /* D-18 intent vocabulary: "book me again / another appointment"
     is a rebook; "I am new here / brand new / first time here" is
     the new-patient intent. Each only picks its chip where that
     chip is on offer. */
  if (/\b(book me again|book again|book me in again|another appointment|another visit|book another|get me booked again)\b/.test(p) && byLabel(/rebook/))
    return byLabel(/rebook/);
  if (/\b(another appointment|another visit)\b/.test(p) && byLabel(/first visit|new patient/))
    return byLabel(/first visit|new patient/);
  if (/\b(new here|brand new|new to (the|this)|never been before|new caller|am new|im new)\b/.test(p) && byLabel(/new patient|first visit/))
    return byLabel(/new patient/) ?? byLabel(/first visit/);
  if (/\b(first time here|first timer)\b/.test(p) && byLabel(/first visit|new patient/))
    return byLabel(/first visit/) ?? byLabel(/new patient/);
  if (/\bcheck-?up\b/.test(p) && /\bthursday\b/.test(p)) return byLabel(/check-up/);
  /* D-16: reschedule and change are distinct chips where both are on
     offer — the final stated intent picks its own chip. */
  if (/\breschedule\b/.test(p)) return byLabel(/reschedule/) ?? byLabel(/change/);
  if (/\bchange\b/.test(p)) return byLabel(/change/) ?? byLabel(/reschedule/);
  if (/\bno thanks?\b/.test(n)) return null;
  if (/\bthank/.test(p)) {
    // "Great, thanks so much" is its own chip, not the "Thank you!" chip.
    if (/\b(great|so much|very much|a lot)\b/.test(p)) return byLabel(/great/) ?? byLabel(/^thank/);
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
    .replace(HEDGE_EXEMPT, " ")
    /* D-24: cancelling/moving the existing weekday appointment
       ("cancel Friday please") is explained material. */
    .replace(/\b(cancel|move|change|reschedule) (my |the )?(friday|monday|tuesday|saturday|sunday)( appointment| visit| booking| slot)?\b/g, "$1 appointment");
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


/* Default-clarify flip (user decision Dec 12, 2026: "Flip to
   default-clarify, freeze, move on"). The matcher commits
   ONLY on clear affirmation carrying the matching value for
   that beat. Burden inverted: instead of enumerating bad
   phrasings built from benign tokens, a value-beat commit
   must (a) carry a clear signal — affirmation head, action
   imperative, stated matching value, willingness idiom,
   handoff person, sooner pick — and (b) explain every
   dangerous-class token inside a recognised clear frame.
   Dangerous tokens are benign vocabulary that is only safe
   inside a specific frame (authority address, preference
   frame, relative-time phrase, same/next/first/last/end,
   regular/usual, possible/suitable, problem/worries, check,
   person/someone, moment/month/year/week, jam/wheel/ball/
   heart/vote/yours, decide/choose/pick, …): the guards
   above already null the bad frames and rewrite the clear
   ones, so any dangerous token still unexplained here is
   an unknown frame and clarifies — never guess. All
   D-1–D-39 guards stay; this gate only narrows commits. */
const DANGEROUS_TOKENS = new Set(
  ("true other another different jam wheel ball yours heart vote votes hands live long myself yourself sit sits says lean leaning toward towards hours moment instant second seconds minute minutes month months year years week weeks early late regular routine usual customary habitual existing current upcoming whole real free open available possible suitable convenient suit suits fits problem problems worries wait dental medical name reference digit digits number case patient patients new same next oclock something anything everything else check checkup person human someone anyone somebody anybody line end last first follow own boss chief captain manager king queen leader director supervisor governor president principal commander general colonel sergeant officer master lord lady dealer judge honcho decides decide decided chose choose choosing pick picking picked opt opts energy vibes vibe mood squad world only team").split(" "),
);
function defaultClarifyGate(text: string, choices: Choice[], original: string = text): boolean {
  const valueBeat = choices.some(
    (c) => /^yes/i.test(c.label) || c.slotId || /^(callback|handoff)-/.test(c.tag ?? ""),
  );
  if (!valueBeat) return true;
  const clearSignal =
    /\b(yes|yeah|yep|yup|sure|certain|perfect|great|lovely|brilliant|fantastic|awesome|wonderful|excellent|superb|splendid|terrific|fabulous|marvellous|marvelous|delightful|pleasant|ideal|neat|sweet|cool|amazing|tremendous|magic|ace|cracking|grand|fine|okay|ok|good|nice|best|correct|exactly|precisely|naturally|absolutely|definitely|certainly|agreed|deal|done|sorted|settled|decided|confirmed|booked|handled|planned|arranged|scheduled|reserved|approved|resolved|completed|finished|ready|willing|keen|eager|happy|glad|pleased|delighted|thrilled|content|satisfied|comfortable|book|booking|move|moving|cancel|cancelling|canceling|get someone|keep going|thursday|wednesday|friday|today|tomorrow|morning|afternoon|ten thirty|nine fifteen|half ten|half past ten|count (?:me|us) in|sign (?:me|us) up|lock (?:me|us|it) in|pencil (?:me|us) in|slot (?:me|us) in|put (?:me|us) down|i am in|all in|on board|green light|thumbs up|human|person|someone|callback|sooner|earliest|soonest|first available|next available|cheers|righto|roger|copy that|sounds good|sounds great|sounds perfect|fair enough|good job|do it|happy days|good stuff|sure thing|of course|by all means|go for it|lets do it|make it so|seal it|spot on|bang on|top notch|first class|all set|set|wrapped up|wrap it up|signed up|slotted in|inked in|pencilled in|penciled in|in the diary|works|earlier|connect me|transfer me|put me through|confident|included|listed|picked|finalised|finalized|organised|organized|taken care of|take that one|take it|confirm|free up|ten|three|four|two|eleven|nine|twelve|proceed|go ahead|carry on|continue|accept|approve|agree|seal|lock|pin|note|mark|add|register|enrol|enroll|reserve|save|secure|grab|claim|snag|tee|chalk|pop|squeeze|pencil|slot|count|sign|fit me in|book me in|concluded|determined|pinned|noted|marked|added|registered|enrolled|accepted|locked|saved|secured|sealed|that is the one|cancellation is right|right|put it aside|put that one|in my diary|diary|bag it|tie it down|run with it|end of story|keep that one|something sooner|would like|i would like)\b/.test(text);
  if (!clearSignal) return false;
  /* Benign-token idiom frames with no clear affirmation
     meaning clarify however they are carried. */
  const afterMarker = original.replace(/^.*\b(?:actually|wait|sorry|i mean|or rather|no wait)\b/, "");
  /* Fix round 2: rejection/conflict finals (pass, thanks
     but no, without me, that will be the day, diary full,
     absent, impossible, call-me-back-about-it) clarify at
     every value beat, and a stated exact clock must match
     the offered clock ("book thursday at ten" vs 10:30). */
  if (hasRejectionFinal(afterMarker, choices) || hasRejectionFinal(text, choices)) return false;
  if (statedClockMismatch(afterMarker, choices)) return false;
  if (/\b(six of one|yeah right|fat chance|in your dreams|dream on|as if|go figure|beats me|when pigs fly|over my dead body|flip a coin|toss a coin|ask my (?:mum|dad|wife|husband|mother|father)|check with|run it by|pending approval|in theory|on paper|more or less|sort of|kind of|blah blah|yada yada|hopefully|fingers crossed|touch wood|without \w+ing|instead of (?:thursday|wednesday|friday|today|tomorrow|morning|afternoon)(?: (?:morning|afternoon))?$|(?:before|after) (?:thursday|wednesday|friday|today|tomorrow|morning|afternoon)(?: (?:morning|afternoon))?$)/.test(afterMarker))
    return false;
  if (/(?<!to )\bkeep (?:the )?(?:appointment|it|this)\b/.test(afterMarker) && !/\bkeep that one\b/.test(afterMarker))
    return false;
  /* Recognised clear frames explain their dangerous tokens.
     Anything left over is an unknown frame: clarify. */
  const explainClearFrames = (text: string): string => text
    /* marker supersede: final segment already judged clear */
    .replace(/^.*\b(?:actually|wait|sorry|i mean|or rather|no wait)\b/, (m) =>
      /\b(yes|book|move|cancel|thursday|wednesday|today|tomorrow|get someone)\b/.test(text.slice(m.length)) ? " " : m)
    /* negated / excepted / source spans are explained */
    .replace(/\b(?:not|no|never|rather than|instead of|besides|without|except) (?:on |for |in |at )?(?:the )?(?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow|morning|afternoon|evening|tonight|yesterday|this (?:morning|afternoon|evening|week|weekend)|end of (?:the )?day|first thing|ten thirty|nine fifteen|ten|three|four|two|eleven|(?:other|another|different) (?:slot|time|day|appointment|one|option))(?: (?:morning|afternoon|evening))?\b/g, " ")
    /* relative-time phrases that survived the tail guard
       match the offered value or report a completed action */
    .replace(/\b(?:this (?:morning|afternoon|evening|week|weekend)|tonight|yesterday|end of (?:the )?(?:day|business|workday)|close of business|first thing|in (?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|fifty|sixty|\d+) (?:minutes?|hours?|seconds?)|within (?:ten|five|thirty|\d+) minutes?|(?:early|late|mid) (?:morning|afternoon|evening)|right this (?:second|moment)|this (?:second|moment)|already (?:moved|cancelled|canceled|booked|shifted|scrapped|rescheduled|changed)(?: it| that| this)?(?: (?:today|tomorrow|yesterday|tonight))?(?: (?:morning|afternoon|evening))?)\b/g, " ")
    /* preference frames that survived match the offered value */
    .replace(/\b(?:my heart says|heart says|my vote goes to|vote goes to|my vote is|vote is|i vote for|i vote|leaning|i lean toward|i lean towards|lean toward|lean towards|my favourite is|my favorite is|my money is on|money is on|my heart is set on|heart is set on|heart set on|my mind is set on|mind is set on|mind set on|go team|team|long live|nothing but|only|all day every day|all day|whole day|full day|entire day|all the way baby|all the way|every single time|every time|hands down|gets my vote|has my vote|is my day|is my jam|is my vibe|is my thing|is king|is queen|or bust|takes it|takes the day|carries the day|is my leaning|is my preference|is my favourite|is my favorite|is my first choice|is my choice|is my pick|through and through|through thick and thin|any day|is the one|for the win|gets my backing|has my backing|is the winner|all the time|day in day out|noon and night|forever|for life|happy days|good stuff|first class|top notch|first available|next available|first choice|my pick|my choice)\b/g, " ")
    .replace(/\b(?:naturally|exactly|precisely|willing|content|satisfied|comfortable|deal|settled|decided|handled|planned|arranged|scheduled|reserved|confirmed|booked|sorted|agreed|fair enough|good job|cheers|pencil me in|pencil us in)\b/g, " ")
    .replace(/\b(?:thursday|wednesday|friday|monday|tuesday|saturday|sunday|today|tomorrow|morning|afternoon)(?: (?:morning|afternoon|evening))?(?: at (?:ten thirty|nine fifteen|ten|three|four|two|eleven))? (?:vibes only|vibes|vibe|energy|mood|squad|world|everything|only)\b|\b(?:only|team|nothing but) (?:thursday|wednesday|friday|today|tomorrow|morning|afternoon)(?: (?:morning|afternoon))?\b/g, " ")
    /* authority address inside clear speech */
    .replace(/\b(?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge|head honcho|big cheese)\b(?= (?:yes|yeah|yep|sure|please|book|move|cancel|get|thursday|wednesday|today|tomorrow|morning|afternoon)\b)|(?<=\b(?:yes|yeah|yep|sure|please) )(?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge|head honcho|big cheese)\b/g, " ")
    /* handoff person frame */
    .replace(/\b(?:get someone|a human|a person|someone on the line|speak to a person|talk to a person|human please|person please|someone please)\b/g, " ")
    /* predicative / availability / suits frames on a value */
    .replace(/\b(?:thursday|wednesday|today|tomorrow|morning|afternoon)(?: (?:morning|afternoon))? is (?:possible|suitable|convenient|free|open|available|fine|good|ok|okay|perfect|great|true)\b|\b(?:thats|that is|it is) true\b|\b(?:suits|fits) (?:me|us)\b|\b(?:morning|afternoon|thursday|wednesday|today|tomorrow) suits\b|\bi am (?:free|available|open)\b|\bno (?:problem|problems|worries)\b|\bfor real\b|\bfollow up\b|\bfor myself\b|\bmy own\b/g, " ")
    /* existing/current/upcoming object or matching value */
    .replace(/\b(?:existing|current|upcoming) (?:friday|thursday|wednesday|today|tomorrow|appointment|visit|booking|slot|morning|afternoon)\b/g, " ")
    .replace(/\b(?:five|ten|fifteen|twenty five|twenty|thirty five|thirty|forty five|forty|fifty five|fifty|quarter|half) minutes (?:past|to) (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|\d{1,2}) hundred hours\b|\b(?:thursday|wednesday|today|tomorrow|morning|afternoon)(?: (?:morning|afternoon))? if possible\b|\b(?:through|by|via|after|once|following) \w+ing (?:it|that|this)(?: today| tomorrow| next week)?\b|\bthat one (?:picked|included|listed|finalised|finalized|organised|organized|chosen|selected)\b|\bfree up (?:thursday|wednesday|today|tomorrow|morning|afternoon)(?: (?:morning|afternoon))?\b/g, " ")
    .replace(/\b(?:something sooner|something earlier|end of story|that is the one(?: for (?:me|us))?|put it aside(?: for (?:me|us))?|put that one in my diary|that one in my diary|bag it|tie it down|run with it|keep that one)\b/g, " ")
    /* clock frames: oclock/am/pm/hours after an hour */
    .replace(/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d{1,4}) (?:oclock|o clock|am|pm)\b|\b\d{3,4} (?:hours|hrs|hr)\b/g, " ")
    /* choose/pick a stated value oneself */
    .replace(/\b(?:i|we) (?:would )?(?:pick|choose|prefer) (?:thursday|wednesday|today|tomorrow|morning|afternoon)\b|\bpick (?:thursday|wednesday|today|tomorrow|morning|afternoon)\b/g, " ")
    /* willingness / action-synonym verb + object/value */
    .replace(/\b(?:reserve|save|secure|fix|plan|organise|organize|grab|claim|elect|settle|finalise|finalize|lock|hold|stick|attend|arrive|show|turn|mark|note|ink|nail|snap|scoop|bag|nab|register|enrol|enroll|pencil|slot|tee|chalk|pop|squeeze|snag|diarise|diarize|sort|jot|shift|push|count|sign|put|add|write|book|move|cancel|change|reschedule|rebook|confirm|keep) (?:me|us|it|that|this|thursday|wednesday|friday|today|tomorrow|morning|afternoon|in|up|down|for|to)\b/g, " ");
  const x = explainClearFrames(text);
  if (x.split(" ").some((tok) => DANGEROUS_TOKENS.has(tok))) return false;
  /* The correction rewrite can strip an unexplained final
     segment (handoff tails); judge the original utterance
     by the same explanations so a stripped unknown frame
     still clarifies. Marker-superseded prefixes and
     recognised clear frames are explained above. */
  if (original !== text) {
    const y = explainClearFrames(original);
    if (y.split(" ").some((tok) => DANGEROUS_TOKENS.has(tok))) return false;
  }
  return true;
}

export function matchSpeechToChoice(spoken: string, choices: Choice[]): Choice | null {
  /* Fix round 2: an anchored clear frame carrying the
     matching value ("sure, please book it", "i can do
     thursday morning", "alright", "a real person please")
     rewrites to the canonical form the pipeline already
     commits; anything else is untouched and every guard
     below still applies. */
  const norm = clearFrameRewrite(normSpeech(spoken), choices) ?? normSpeech(spoken);
  /* D-15: self-corrections resolve to the final value before any
     rule or residue check runs; an ambiguous correction clarifies. */
  const corrected = applySelfCorrection(norm, choices);
  if (corrected === null) return null;
  if (!defaultClarifyGate(corrected, choices, norm)) return null;
  const match = matchSpeechInner(corrected, choices);
  if (!match) return null;
  return residueTokens(corrected, choices).length === 0 ? match : null;
}

