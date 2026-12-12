"use client";

/* Self-correction / final-segment guard (split from app/matcher.tsx
   in the D-25 round, which reached 92,090 B against the 92,160 B
   per-file cap; behaviour-neutral move, same code). The final
   segment wins: a trailing negation / withdrawal / keep / done /
   except segment clarifies instead of committing the rejected
   value, and a marker + clear final segment supersedes doubt. */

import type { Choice } from "./scenarios";
import { applyTailGuard } from "./matcher-tail";
import { AFFIRM_RE, D19_DOUBT_RE, D19_TRAILING_SRC, D19_WITHDRAWAL_RE, hasAntonymWithdrawal, stripIntensifiers } from "./matcher-lexicon";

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
export function applySelfCorrection(text: string, choices: Choice[] = []): string | null {
  /* D-22: "no/without exception, book it" is emphatic, not the
     except-qualifier class. */
  let t = text.trim().replace(/\b(no|without) exceptions?\b/g, "yes")
    /* D-25: "sign it off" approves; the postposed-off qualifier
       below must not eat the idiom (call/write it off withdraw). */
    .replace(/\bsign (it|that|this) off\b/g, "yes")
    /* D-31 benign place/channel complement: "confirmed at
       reception", "agreed over the phone", "sorted with the
       clinic", "confirmed by text" name where/how, never a
       different action/person/value. Normalised to a benign
       time word so the except/over finals ("over the phone"
       is not "over that slot") and the tail guard see a
       benign complement; a smuggled modifier after it
       ("at reception for Friday") still clarifies. */
    .replace(/\b(?:at|with|over|by|through|via|in|on) (?:the |our )?(?:reception|clinic|front desk|desk|office|phone|text|email|online|person|receptionist|team|staff|surgery)\b/g, "today")
    .replace(/\bonline\b/g, "today")
    /* D-35: "through and through" is the every-time preference
       final; canonicalise so the through/removal finals below
       do not eat a matching value ("thursday morning through
       and through" affirms, "friday through and through"
       clarifies at every beat via the tail guard). */
    .replace(/\bthrough and through\b/g, "every time");
  /* D-35 LOW double correction: "book thursday morning, sorry
     friday, thursday morning" — the final stated value wins
     over the corrected-away middle value. */
  t = t.replace(
    /^((?:book|move|cancel) )?((?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow)(?: morning| afternoon)?) (?:sorry|actually|wait|i mean|no wait) (?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow)(?: morning| afternoon)? ((?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow)(?: morning| afternoon)?)( please)?$/,
    "$1$3$4",
  );
  /* D-36 LOW: stacked negated days before a clear stated final
     ("not friday, not monday, thursday morning book it")
     reject only the negated values — strip them here, before
     the correction rewrite can read one as the final value;
     the tail guard still compares the final stated value. */
  for (let pass = 0; pass < 3; pass++) {
    const nm = t.match(/^not (monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow)( morning| afternoon| evening)? (.+)$/);
    if (!nm) break;
    const restDay = nm[3].match(/\b(thursday|wednesday|today|tomorrow)\b/)?.[1];
    if (!restDay || restDay === nm[1] ||
        !/\b(book|move|cancel|yes|yeah|yep|sure|perfect)\b/.test(nm[3]))
      break;
    t = nm[3];
  }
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
    /^(if|when) you (can|could|would) (book|move|cancel|add|confirm|reserve|schedule|arrange|put|get|help|do)\b/.test(f) ||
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
  /* D-22 as-is keep-final: where cancel/move is on offer, the
     stative as-<participle> form (as is / as booked / as scheduled
     / as planned / as arranged / as agreed / as set / as fixed),
     same-as-<participle>, and nothing-<comparative> (nothing
     different/new/changed) keep the status quo and reject the
     cancel/move — the same-X guard keyed on an appointment noun
     and this form carries none. Scoped to cancel/move on offer:
     at callback-confirm "as is" confirms the same time. */
  /* D-23 stative keep-final, however phrased: a where/like/how
     stative clause, a staying-put participle, a change-free
     compound, or an untouched/in-place predicate keeps the status
     quo exactly as the as-<participle> form does, wherever a
     cancel/move/book/slot value is on offer. Callback-confirm and
     thank-you beats keep their benign same-time/thanks reading. */
  const keepScope = !choices.some((c) => /^(callback|handoff)-/.test(c.tag ?? "")) &&
    !choices.every((c) => /thank|great/i.test(c.label));
  const keepFinal = (f: string): boolean =>
    keepScope &&
    /^(just |exactly |precisely |right )?(as (is|it is|booked|scheduled|planned|arranged|agreed|set|fixed|confirmed|decided|settled|it was|before|originally|initially|things (are|stand|were)|matters stand)|same as (booked|scheduled|planned|arranged|agreed|set|fixed|before|it was|is)|nothing (different|new|changed|altered)|no different|not different|unchanged|status quo|(exactly |right |just |precisely )?(where|how) (it|things|that|this) (is|was|stands|stood|are|were)|(exactly |right |just )?like (before|it was|it is|previously|originally|last time)|(staying|stays|stay|remains|remaining|sits|sitting|sat) (put|in place|where (it|things) (is|are|was))|(change|alteration|movement|shift) free|free (of|from) (any )?(change|changes|alteration|alterations|movement)|without (any )?(change|changes|alteration|alterations|movement|moving)|no (change|changes|alteration|alterations|movement|shift|moving)|zero (change|changes|alterations)|not moving|unmoved|untouched|unaltered|unmodified|in place|in its (current|present) (form|state|shape)|the way (it|things) (is|was|are|were)|way things (are|were)|(?:my |the |our )?(?:regular|usual|normal|standard|routine|customary|habitual) (?:one|time|slot|appointment|day|visit|thursday|wednesday|monday|tuesday|friday|morning|afternoon|evening)|(?:regular|usual|routine|customary) (?:thursday|wednesday|slot|time|appointment|day)|keep (?:the |my |our )?(?:regular|usual|routine|normal|standard|customary)|usual time|regular time|as last time|like last time|same (?:day|time|slot|appointment) as (?:usual|last time|before)|as usual|like usual|the usual(?: one)?|my usual|regular one|my routine|the routine)\b/.test(f);
  /* D-22 done/farewell-completion final: a done segment after an
     affirmation/value ("yes book it, I have to go / that is all /
     nothing else / wrap it up / end of story") is ambiguous
     between completion and abandonment, so it clarifies. Clear
     uses are preserved: a lone "wrap it up / end of story"
     affirmation, a marker-final "actually wrap it up", a done
     prefix superseded by a final value, and thank-you beats. */
  /* D-24 done scale: completion/farewell generally (wrapping up,
     away/back-to-work/show-over/lot/full-stop/period, settled,
     toss-up) clarifies after affirmation/value; lone/marker
     wrap-it-up/done-and-dusted/final-answer stays clear.
     D-25: closure/farewell/hurry generally (talk/speak soon, got
     to run, running late, in a rush, that-is-a-wrap / bare wrap,
     wrap-it-all-up) is the same scale, not a phrase list. */
  const DONE_FINAL_SRC =
    "(?:(?:my|our|the|your) (?:next|other|following) \\w+ (?:is here|has arrived|is waiting|is ready|just arrived)|(?:next|other) (?:patient|person|caller|visitor|client|customer) (?:is here|has arrived|is waiting)|(?:the|my|our|your) \\w+ (?:is|are) (?:calling|ringing|phoning) (?:me|us)|\\w+ is calling me|no time to (?:talk|chat|stay)|(?:that one|this one|that slot|this slot|thursday|wednesday|today|tomorrow|morning|afternoon|it|that|this) (?:is )?(?:beyond (?!doubt\\b|a doubt\\b|question\\b)\\w+|(?:well and truly|well|truly|really|properly|thoroughly|utterly) (?:done|finished|gone|over|through)|(?:done|finished|gone) (?:for good|for ever|forever|once and for all)|(?:is |are )?(?:over|through|past|done|finished|gone)(?: already)?)|beyond (?!doubt\\b|a doubt\\b|question\\b)\\w+|(?:over|past|through) (?:that|this|the|my|your|our) (?:one|slot|option|appointment|booking|visit|time|day)(?: already)?|(?:i |we )?(?:had better|better) (?:go|leave|run|dash|head (?:off|out|home)|get (?:going|moving))|(?:i am|im|we are) (?:so |really |very )?late(?: for \\w+(?: \\w+)?)?|(?:i have|ive got|i got|got|there is)? ?another call(?: coming in| coming| on the line| waiting)?|(?:i am|im|we are)? ?being called away|called away|(?:they|someone|somebody) (?:are|is) calling me|calling me away|(?:my )?(?:other )?(?:line|phone) is ringing|other line ringing|(?:have|need|must|got|have got) to get (?:going|moving|off|away|home)|get (?:going|moving)|(?:i am|im|we are|i|we) (?:so |totally |completely |really )?(?:through|over|past)(?: with)?(?: (?:that one|this one|it|that|this|thursday|wednesday|today|tomorrow))?|through with (?:that one|this one|it|that|this|thursday|wednesday|today|tomorrow)|(?:over|past) (?:that one|this one|thursday|wednesday)|(?:i am|im|we are)? ?(?:done|finished|gone) (?:completely|entirely|totally|fully|altogether)|(?:completely|entirely|totally|fully|altogether) (?:done|finished|gone)|(?:i |we )?(?:have|need|must|got|have got) to (?:go|run|leave|dash|fly|shoot|head (?:off|out|home)|be (?:off|going))|(?:i am |im |we are )?done (?:with|for)(?: (?:it|that|this|that one))?|i have got to go|got to go|gotta (?:go|run|dash)|must (?:dash|run|fly)|time to go|time for me to (?:go|leave)|home time|that is all|thats all|that will be all|that is everything|thats everything|nothing else|nothing more|nothing further|no more|i am done|im done|we are done|all done|done here|done now|i am finished|all finished|finished here|wrap it up|wrap this up|wrap that up|wrap things up|wrap up|wrapping (?:things |it |this |that )?up|all wrapped up|wrapped up|closing up|shutting up shop|calling it (?:a day|quits)|call it a day|end of story|end of (?:discussion|conversation|the line|the road)|(?:our |my )?time is up|times up|out of time|we are out of time|enough for (?:today|now)|that is enough|thats enough|enough already|enough|that is plenty|plenty for (?:today|now)|that suffices|enough said|say no more|that covers it|that settles it|(?:i will|ill|let me|i should|i must|i have to|need to|have to)? ?let you go|leave you to it|i will leave you to it|i am off|im off|i am away|i am gone|i am out of here|heading (?:off|out|away|home|back)|signing (?:off|out)|logging (?:off|out)|checking out|away i go|off i go|out i go|home i go|back to (?:work|it|business|school|class)|back to the (?:grind|office|desk)|show over|the show is over|show is over|over to (?:you|him|her|them)|over and (?:done|out)|done and (?:dusted|done)|that is (?:the|your|my) lot|that is a lot|full stop|period|final answer|final word|last word|already settled|settled already|it is settled|all settled|that is settled|settled then|settled|toss up|a toss up|see you(?: later| soon| then| next time| anon| around| in a bit| tomorrow| next week)?|be seeing you|catch you later|until next time|take care|all the best|best wishes|peace out|curtains|lights out|mission complete|all complete|got to (?:go|run|dash|leave|fly)|have got to (?:go|run|dash|leave)|need to (?:run|dash|fly|head (?:off|out|home))|running (?:late|behind)|i am running (?:late|behind)|im running (?:late|behind)|in a (?:rush|hurry)|hurrying|rushing off|dashing off|must be off|better be (?:going|off)|time i was going|i should (?:go|be going|head off)|(?:talk|speak|chat) (?:to you )?(?:soon|later|again|then)|(?:talk|speak|chat) again soon|catch you soon|catch up (?:soon|later)|see you around|bye for now|bye then|later then|that is a wrap|thats a wrap|a wrap|wrap (?:it|that|this|things|everything) all up|wrap all up|wrapping (?:it|that|this|things) all up|wrap|that is it|thats it|that is me done|done for (?:today|now)|finished for today|all over|bedtime|(?:running |i am running |im running )?behind schedule|running behind schedule|late already|already late|see you next time|see you anon|whatever|things as they are|as things are|same again|the usual|adios|ciao|cheerio|so long|farewell|au revoir|clock is ticking|my (?:ride|taxi|cab|car|train|bus) is here|overdue|expected elsewhere|due elsewhere|(?:i|we)(?: have|ve| has)? (?:now |already )?moved on(?: (?:from|to) (?!thursday\\b|wednesday\\b|today\\b|tomorrow\\b|morning\\b|afternoon\\b)(?:that|this|it|the|a|an|another)(?: \\w+){0,2})?|moved on(?: (?:from|to) (?:that|this|it|the|a|an|another)(?: \\w+){0,2})?|(?:that one|this one|that slot|this slot|thursday|wednesday|today|tomorrow|morning|afternoon|it|that|this) (?:is )?(?:a )?(?:write off|lost cause|dead loss|non starter|dead end|history)|a (?:write off|lost cause|dead loss)|(?:the|that|this)? ?ship has sailed|(?:someone|somebody|anyone|anybody) (?:is )?at the door|(?:the|my|our|your) \\w+ (?:is )?at the door|(?:that one|this one|that slot|this slot|that appointment|thursday|wednesday|today|tomorrow|morning|afternoon|it|that|this) (?:is )?(?:dead to (?:me|us|you)|a dead (?:duck|dodo)|dead (?:duck|dodo)|off (?:my|our) radar|yesterdays news|in the past(?: now)?)|dead to (?:me|us)|a dead (?:duck|dodo)|(?:i |we )?(?:have |ve |has )?let (?:it|that|this|that one|this one|thursday|wednesday) go(?: completely| entirely| already)?|let (?:it|that) go completely|(?:i |we )?(?:have |ve )?let (?:it|that|this|things) (?:slide|pass|ride|rest|drop)|let (?:it|that|this) (?:slide|pass|ride|rest)|give (?:it|that|this) a (?:miss|pass|skip)|pass on (?:it|that|this)|(?:that one|this one|that slot|this slot|thursday|wednesday|it|that|this) (?:has |have )?passed (?:me|us) by|passed (?:me|us) by|(?:i |we )?(?:have |ve )?drawn a line under (?:it|that|this|thursday|wednesday|that one)|drawn a line under (?:it|that|thursday)|(?:thursday|wednesday|that one|that slot|it|that) has come and gone|closed the book on (?:that|it|this|thursday)|(?:i |we )?(?:have |ve )?closed that chapter|put (?:it|that|this) behind (?:me|us)|(?:i |we )?(?:have |ve )?put (?:it|that) behind (?:me|us))";
  const withdrawal = (f: string): boolean =>
    asIs(f) || keepFinal(f.replace(/^(yes|yeah|yep|please) /, "")) || hasAntonymWithdrawal(f) ||
    /* D-21 same-appointment keep-final: where cancel/move is on
       offer, "same/existing/current appointment/slot/time/day"
       keeps the status quo and rejects the cancel/move — the
       bare same-X form, not only "keep the same appointment". */
    (keepRejects && /^(the )?(same|existing|current|original) (appointment|slot|time|day|booking|visit)\b/.test(f)) || D19_WITHDRAWAL_RE.test(f.replace(/ (please|thanks|thank you)$/, "")) ||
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
    if (keepFinal(f)) return true;
    if (new RegExp(`^${DONE_FINAL_SRC}( please| thanks| thank you| now)*$`).test(f) &&
        !/^(wrap|end of story|done and dusted|final answer|full stop|settled)/.test(f))
      return true;
    /* D-19 keep/antonym finals reject (status quo / withdrawal). */
    if (/^(change nothing|nothing changes|no changes|keep everything|leave everything|everything stays)\b/.test(f)) return true;
    if (keepRejects && /\b(do not|dont|not|never) (change|move|reschedule)\b/.test(f)) return true;
    if (D19_WITHDRAWAL_RE.test(f)) return true;
    if (hasAntonymWithdrawal(f)) return true;
    if (/^keep\b/.test(f) && keepRejects && !/^keep going\b/.test(f)) return true;
    if (keepRejects && /\b(same|existing|current|original) (appointment|slot|time|day|booking|visit)\b/.test(f)) return true;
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
    /* D-34: a guard-class prefix superseded by a marker final
       naming an action that is not on offer at this beat
       ("in your hands, actually cancel it" at book-confirm,
       "sit this one out, actually book it" at cancel-confirm)
       clarifies — the final segment wins, and it wins nothing.
       D-36: audited generally — at a value beat ANY marker
       final naming a different action than the beat offers
       clarifies, whatever the prefix class ("do as you
       please, actually move it" booked, Sam "back to you,
       actually book it" cancelled). Intent/name beats keep
       their routing (not value beats). */
    const valueBeatChoices = choices.some(
      (c) => /^yes/i.test(c.label) || c.slotId || /^(callback|handoff)-/.test(c.tag ?? ""),
    );
    const supWrongAction =
      sup &&
      valueBeatChoices &&
      sup[1].trim().length > 0 &&
      !/\b(do not|dont|not|never) (?:book|move|cancel)\b/.test(sup[2]) &&
      ((/\bcancel (?:it|that|this)\b/.test(sup[2]) && !cancelOnOffer) ||
        (/\bmove (?:it|that|this)\b/.test(sup[2]) &&
          !choices.some((c) => /move it/i.test(c.label))) ||
        (/\bbook (?:it|that|this)\b/.test(sup[2]) &&
          !choices.some((c) => /book it/i.test(c.label) || c.slotId || c.tag === "callback-book")) ||
        (/\b(get someone|someone on the line)\b/.test(sup[2]) &&
          !choices.some((c) => c.tag === "handoff-accept" || c.tag === "callback-help")) ||
        (/\bkeep going\b/.test(sup[2]) &&
          !choices.some((c) => c.tag === "handoff-decline")));
    if (supWrongAction) return null;
    if (sup && (asIs(sup[1].trim()) || withdrawal(sup[1].trim()) || D19_DOUBT_RE.test(sup[1]) || /\b(up to you|your choice|you pick|pick for me|you choose|choose for me|you decide|decide for me|your shout|your pick|you are the boss|youre the boss|boss decides|(?:you are|youre)(?: the| my| our)? (?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge)|(?:the )?(?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge)(?: man|lady)? (?:decides|decided|chose|chooses|will decide|has spoken|knows best|says so)|let (?:the )?(?:boss|chief|captain|manager|king|queen|leader|director|supervisor|governor|president|principal|commander|general|colonel|sergeant|officer|master|lord|lady|dealer|judge) (?:decide|choose|pick)|(?:friday|monday|tuesday|wednesday|thursday|saturday|sunday|today|tomorrow)(?: morning| afternoon| evening)? (?:is )?(?:so |really |very )?(?:baby|love|darling|honey|sweetie|dear|gorgeous|beautiful|great|perfect|lovely|wonderful|amazing|brilliant|fantastic|awesome|excellent|superb|splendid|terrific|fabulous|marvellous|marvelous|delightful|pleasant|cracking|ace|magic|grand|sweet|neat|ideal|cool|stellar|outstanding|incredible|phenomenal|sensational|dreamy|good|nice|best)|(?:friday friday|thursday thursday|wednesday wednesday|monday monday|tuesday tuesday|saturday saturday|sunday sunday|today today|tomorrow tomorrow|morning morning|afternoon afternoon)|this morning|this afternoon|this evening|tonight|yesterday|this week|this weekend|end of the day|end of day|close of business|first thing|in (?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|\d+) (?:minutes?|hours?)|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) (?:thirty|fifteen|forty five|forty|fifty|twenty|ten|five)|rain check|you know best|dealers choice|surprise me|same as usual|same person|like last time|like last visit|as before|any of them|no preference|dead to me|dead duck|let that one go|passed me by|to move it|to cancel it|to book it|for friday|let it slide|let it pass|let it go|friday rather|rather friday|any time you like|pick whichever|same time as|same as my last|usual one|regular doctor|usual doctor|keep it for now|for my \w+|for his \w+|for her \w+|thursday afternoon|down to move|game to move|down to book|friday instead|instead|sit (?:this|that|it)(?: one)? out|bow out|count (?:me|us) out|(?:skip|pass|miss|leave) (?:this|that) (?:one|round|time|turn)|give (?:it|this|that)(?: one| round)? a (?:bye|miss)|rain check|in your hands|as you (?:see fit|think best|think fit|wish|prefer|like)|however you (?:see fit|think best|want|like|prefer)(?: it)?|whatever you (?:want|like|prefer)(?: it)?|over to you(?: entirely| then| now| completely| totally| fully| altogether)?|all day|my heart says|gets my vote|hands down|through and through|every time|any day|is the one|my money is on \w+|(?:friday|monday|tuesday|saturday|sunday) wins|half (?:one|two|three|four|five|six|seven|eight|nine|eleven|twelve)|\d{1,2}h\d{2}|plus (?:one|two|three|\d+)|for us (?:three|four|two)|in (?:two|three|four|\d+) (?:weeks|months)|the (?:thursday|week|month) after|next month|count (?:me|us) in to (?:move|cancel|book)|lock (?:me|us) in to (?:move|cancel|book)|sign (?:me|us) up to (?:move|cancel|book)|\d{3,4}|(?:over|back) to (?:you|the captain|the dealer|the boss)|your (?:move|turn|lead|call|choice|decision|pick|shout)|do as you (?:please|wish|like)|as you please|floor is yours|ball is in your court|after you|lead the way|is my day|has my vote|takes it|takes the day|carries the day|vote goes to|every single time|all day every day|through thick and thin|for life|is the winner|heart is set on|heart set on|mind is set on|mind set on|noon and night|(?:five|ten|fifteen|twenty five|twenty|thirty five|thirty|forty five|forty|fifty five|fifty|quarter|half) (?:minutes )?(?:past|to) (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)|\d{1,2} hundred|in the (?:morning|afternoon|evening)|ten thirty|nine fifteen|(?:ten thirty|nine fifteen|morning|afternoon|eleven|ten|two|three) something|(?:go )?team \w+|long live \w+|is my jam|is king|is queen|or bust|all the way baby|(?:friday|monday|tuesday|wednesday|thursday|saturday|sunday|today|tomorrow)(?: morning| afternoon)? (?:energy|vibes|vibe|mood|squad|world|everything|only)|only (?:friday|monday|tuesday|wednesday|thursday|saturday|sunday|today|tomorrow)|nothing but (?:friday|monday|tuesday|wednesday|thursday|saturday|sunday|today|tomorrow)|all (?:friday|monday|tuesday|wednesday|thursday|saturday|sunday) everything|\d{3,4} ?(?:hrs|hr|h)|\d{1,2} \d{2} ?(?:hrs|hr)|\d{1,2} ?(?:hrs|hr)|midday|noon|midnight|(?:the )?ball is yours|you drive|you are driving|(?:you )?take the wheel|captains call|(?:the )?dealer decides|you be the judge|(?:around|about|roughly) (?:eleven|ten|two|three|four|nine|twelve|ten thirty|thursday|wednesday|today|tomorrow|morning|afternoon)|\w+ ish|\d{1,2}(?: \d{2})?(?:am|pm)|\d{1,2} (?:am|pm)|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) (?:am|pm)|ten thirty (?:am|pm))\b/.test(sup[1]) || hasAntonymWithdrawal(sup[1]) || new RegExp(`\\b${DONE_FINAL_SRC}\\b`).test(sup[1])) && !D19_DOUBT_RE.test(sup[2]) && !hasAntonymWithdrawal(sup[2]) &&
        !/\b(do not|dont|never|not|no)\b/.test(sup[2]) &&
        (/\b(yes|yeah|yep|book|move|cancel|thursday|wednesday|morning|afternoon|today|tomorrow|ten|three|four|two|1042|1043|maya|jordan|sam|someone|person|callback|sooner|earliest|soonest|count (?:me|us) in|sign (?:me|us) up|lock (?:me|us) in|agreed|seal the deal|copy that|\d{3,4}|\d{1,2}h\d{2}|\d{1,2}(?: \d{2})?(?:am|pm)|half (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)|eleven|nine|twelve)\b/.test(sup[2]) || AFFIRM_RE.test(sup[2]) || AFFIRM_RE.test(stripIntensifiers(sup[2]))))
      /* D-33: a bare value final at a yes-confirm beat affirms
         the offered value ("book it Thursday afternoon, sorry
         Thursday morning" -> yes Thursday morning); at a slot
         beat the bare value picks its chip as before. The tail
         guard still clarifies a final naming a different part
         than the offered slot.
         D-36 LOW: a bare clock final after an action prefix
         keeps that action ("book it at 2230, sorry 1030",
         "cancel it at 2300, sorry eleven am" — the tail guard
         still compares the final clock against the combo). */
      t = /^(?:\d{3,4}|\d{1,2}h\d{2}|\d{1,2} hundred|\d{1,2}(?: \d{2})?(?:am|pm)|\d{1,2} (?:am|pm)|half (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)|(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?: (?:am|pm|o clock|oclock))?(?: in the (?:morning|afternoon|evening))?|(?:ten thirty|nine fifteen)(?: (?:am|pm))?)( please)?$/.test(sup[2].trim()) &&
          /\b(book|move|cancel)\b/.test(sup[1])
        ? `${sup[1].match(/\b(book|move|cancel)\b/)?.[1]} it at ${sup[2].trim()}`
        : choices.some((c) => /^yes/i.test(c.label)) &&
          !choices.some((c) => c.slotId) &&
          /^(?:thursday|wednesday|today|tomorrow)(?: morning| afternoon)?( please)?$|^(?:morning|afternoon)( please)?$/.test(sup[2].trim()) &&
          /\b(book|move|cancel|thursday|wednesday|morning|afternoon|today|tomorrow)\b/.test(sup[1])
        ? `yes ${sup[2].trim()}`
        : sup[2];
    /* D-37 LOW: leading discourse "cancel that, <clear final>"
       retracts the prior segment, it does not cancel the
       appointment ("cancel that, book thursday morning" at
       book-confirm); the final segment wins and the tail /
       wrong-action guards still judge it at this beat. */
    {
      const ct = t.match(/^(?:cancel|scratch|forget|ignore|scrap) that (?:actually )?((?:yes|book|move|cancel|get someone|thursday|wednesday|today|tomorrow|morning|afternoon)\b.*)$/);
      if (ct) t = ct[1];
    }
    /* D-29 wrong-action final, by class: two distinct action
       imperatives with no correction marker between them
       ("yes cancel it, move it" / "yes book it, get someone")
       is contradictory and clarifies — the first action must
       never commit over a final naming a different one. A
       negated action does not count ("book it, do not cancel
       it"), and a marker correction still resolves to the
       final action ("cancel it no move it to Thursday").
       A single action naming a beat that is not on offer,
       after an affirmation/value ("yes, get someone" at book-
       confirm), likewise clarifies instead of committing the
       affirmed chip. */
    {
      const actionRes: [string, RegExp][] = [
        ["book", /\b(book it|book that|book thursday|book wednesday|book morning|book afternoon|book me|please book)\b/g],
        ["move", /\b(move it|move that|move thursday|move to|please move)\b/g],
        ["cancel", /\b(cancel it|cancel that|cancel the|cancel my|please cancel)\b/g],
        ["handoff", /\b(get someone|connect me|put me through|speak to a person|talk to a person|someone on the line)\b/g],
        ["keep", /\bkeep going\b/g],
      ];
      const found: { cls: string; index: number }[] = [];
      for (const [cls, re] of actionRes)
        for (let m = re.exec(t); m; m = re.exec(t)) {
          const before = t.slice(Math.max(0, m.index - 24), m.index);
          if (/\b(do not|dont|not|never|no)\s+(\w+\s+){0,2}$/.test(before)) continue;
          found.push({ cls, index: m.index });
        }
      const classes = [...new Set(found.map((f) => f.cls))];
      if (classes.length >= 2) {
        const first = Math.min(...found.map((f) => f.index));
        const last = Math.max(...found.map((f) => f.index));
        if (!/\b(actually|wait|sorry|i mean|or rather|instead|but|no)\b/.test(t.slice(first, last)))
          return null;
      } else if (classes.length === 1) {
        const cls = classes[0];
        const onOffer =
          cls === "book" ? choices.some((c) => /book|slot|thursday|wednesday|morning|afternoon/i.test(c.label) || c.slotId || /^callback-/.test(c.tag ?? ""))
          : cls === "move" ? choices.some((c) => /move/i.test(c.label))
          : cls === "cancel" ? cancelOnOffer
          : cls === "handoff" ? choices.some((c) => c.tag === "handoff-accept" || c.tag === "callback-help" || /person|someone/i.test(c.label))
          : choices.some((c) => c.tag === "handoff-decline" || /keep going/i.test(c.label));
        /* D-36: a lone wrong-action imperative at a value beat
           clarifies too ("move it" alone booked at book-
           confirm); intent/name beats keep their routing.
           D-38 benign-token audit: whatever tail it carries —
           "book it five/twelve" cancelled at cancel-confirm
           and "cancel it eleven" booked at book-confirm
           because a benign hour tail slipped the exact-form
           test. A marker supersede has already rewritten t
           to its final segment above, so any remaining lone
           wrong action at a value beat is the final word. */
        if (!onOffer && (/\b(yes|yeah|yep|sure|perfect|great|ok|okay|fine|thursday|wednesday|morning|afternoon|today|tomorrow|maya|jordan|sam|agreed|confirmed)\b/.test(t) ||
            valueBeatChoices))
          return null;
      }
    }
    /* D-22 but-not except final, value-aware: "yes book it, but
       not Thursday" rejects the offered value and clarifies,
       whatever affirmed before it; "Thursday morning but not
       afternoon" negates a distinct alternative and stays clear.
       A marker + clear final supersedes it (sup above). */
    /* D-23 except-final, value-aware, however adverbialised or
       postposed: a bare/adverbial not-<value>, a besides/barring/
       without-<value>, a postposed <value> aside/excluded/out-of-it
       final rejects the offered value and clarifies, whatever
       affirmed before it; negating/excepting a distinct alternative
       ("Thursday morning, just not afternoon", "Thursday morning,
       afternoon aside") stays clear. Leading "besides <value>" is
       the discourse filler and stays clear. */
    /* D-25: clock-time referents (ten thirty / the ten thirty /
       Thursday at ten thirty) are values like any day/part. */
    const CLOCK_SRC =
      "(?:ten thirty|nine fifteen|half past ten|quarter past nine|half ten|10 30|9 15|2 00|(?:ten|nine|two|three|four|eleven|twelve) (?:o clock|oclock))";
    const EXCEPT_VALUE =
      `(?:(?:thursday|wednesday|today|tomorrow|friday|monday|tuesday|saturday|sunday)(?: (?:morning|afternoon|evening))?(?: at ${CLOCK_SRC})?|${CLOCK_SRC}|morning|afternoon|evening|ten|three|four|two|nine|eleven|twelve|1042|1043|maya|jordan|sam|new patient|first visit|check up)`;
    /* D-24: exception marker + ANY referent (that one/slot/
       option, the morning one, patel) clarifies; distinct
       alternative still resolves. */
    const EXCEPT_NP =
      `(?:${EXCEPT_VALUE}|(?:that|this|the) ${CLOCK_SRC}|(?:that|this|the|my|your|our) (?:\\w+ ){0,2}(?:one|slot|option|choice|visit|appointment|booking|time|day|thing|name|reference|callback|meeting|session|date|place|spot|itself|thursday|wednesday|morning|afternoon|today|tomorrow)|that|this|these|those|it|one|slot|option|choice|visit|appointment|booking|time|day|thing|date|callback|patel|lee|rivera)`;
    /* D-26: postposed removal qualifier by class generally —
       any referent + removal participle (parked/ditched/nixed/
       struck-through/crossed-through, open-ended -ed participle
       with clear participles exempt: confirmed/booked/sorted…),
       out-of-the-<noun> / off-the-<noun> / in-the-bin frames,
       removal verb + referent (dump that one). Distinct stated
       alternative still resolves; polite tail may repeat.
       D-25 postposed exception/rejection qualifier, by class: any
       referent + apart/scratched/gone/off-the-list/off-the-table/
       aside/excluded/… rejects that referent, at every beat
       (tagged callback/handoff included — this guard runs before
       the tagged rules). Off-the-table/list/cards is a value
       predicate generally, bare final included. Excepting a
       distinct stated alternative still resolves. */
    /* D-27: determiner-general frames (out of / off / not on /
       beyond / absent-from + ANY possessive/article + noun),
       intensified gone/done predicates (gone for good/completely,
       done with/for, over and done with), bare put/set-aside;
       clear-participle exemptions expanded (decided/finalised/
       organised/planned/handled/completed…). Reserve "put/set
       aside for me" never matches (for-me is not a qual tail). */
    const DET = "(?:the|my|your|our|his|her|their|a|an|this|that)";
    /* D-28: removal-frame object generalised — pronoun possessive
       (mine/yours/hers/theirs), quantifier + noun (any calendar),
       determiner + intervening modifiers + noun (my work diary);
       struck/crossed/removed-from, nowhere-in, behind-me/us and
       in-a-container (non-booking noun) frames join out-of/off. */
    const NP_TAIL =
      `(?:${DET} (?:\\w+ ){0,2}\\w+|(?:any|every|each|no|some|all|another) (?:\\w+ ){0,2}\\w+|mine|yours|his|hers|ours|theirs|it|that|this)`;
    const BOOK_NOUN =
      "(?:diary|calendar|book|schedule|agenda|roster|list|slate|docket|morning|afternoon|evening|running|slot|appointment|booking|visit|system)";
    const REMOVAL_FRAME =
      `(?:out of ${NP_TAIL}|off ${NP_TAIL}|not (?:on|in) ${NP_TAIL}|no longer (?:on|in) ${NP_TAIL}|beyond (?!doubt\\b|a doubt\\b|question\\b)(?:${NP_TAIL}|\\w+(?: \\w+)?)|outside ${NP_TAIL}|(?:absent|missing|gone|removed|deleted|erased|struck|crossed|taken|dropped|omitted|excluded|wiped|scratched|rubbed) (?:from|off|out of) ${NP_TAIL}|nowhere (?:in|on|near) ${NP_TAIL}|nowhere|behind (?:me|us|you|him|her|them)(?: now| then)?|(?:in|into) (?:a|an|the) (?:\\w+ )?(?!${BOOK_NOUN}\\b)\\w+|on (?:ice|hold))`;
    /* D-28 benign-expansion: a clear participle exempts only when
       its complement/tail is not itself rejecting — decided
       against, handled/settled/sorted by/on cancelling/moving,
       organised for someone else, taken care of already cancelled
       reject, whatever participle carries them. (A tail naming
       the very action the prefix affirmed — cancel-confirm
       "handled by cancelling it" — is exempted in the loop.) */
    const CLEAR_PART =
      "(?:confirmed|booked|sorted(?: out)?|agreed|settled|included|listed|approved|decided|resolved|concluded|determined|finalised|finalized|organised|organized|planned|handled|completed|fixed|arranged|scheduled|reserved|saved|secured|locked|pinned|noted|marked|added|registered|enrolled|accepted|taken care of|done|finished|works|suits|fits)";
    /* D-29 tail grammar generally: the participle exemption
       holds only for an empty/benign tail or a tail affirming
       THIS beat's action (exempted in the loop). Any tail naming
       a different action voids it, however phrased — prep +
       any gerund (through/by/via/on/to/with/in-favour-of/
       instead-of + cancelling/shifting/booking/…), already +
       any completed-action participle (already moved/shifted/
       booked, with its object), a bare action participle/
       gerund, for + a different person (someone different/
       else, another person, him/her/them, my sister), a
       different/another day-time value, against, instead. */
    /* D-30 tail grammar, second layer (the general participle-
       tail guard below is the backstop): after/once/following +
       gerund or participle (handled after cancelling it), the
       infinitive to + base verb + object/particle (decided to
       move/book/cancel/shift it — symmetric for every action
       verb), for + the/my/next-party noun generally (sorted for
       the next patient / for the clinic; for Thursday/morning
       value complements stay benign), a bare different/another/
       other + ANY noun (a different clinic/week, another
       doctor/month), already + participle + object + particle
       (already passed it on, already freed it up). A tail naming
       this beat's action still affirms in the loop; a yes-prefix
       never re-exempts a voiding tail. */
    const REJECT_TAIL =
      `(?:(?:already )?against(?: \\w+ing(?: it| that| this| everything| ${EXCEPT_NP})?| it| that| this| ${EXCEPT_NP})?|(?:already )?(?:through|by|via|on|to|with|after|once|following|before|in favour of|in favor of|instead of|rather than|for) (?:\\w+ly )?(?:\\w+ing|cancelled|canceled|moved|shifted|booked|kept|cancellation|a cancellation|a move|a change|a different \\w+|another \\w+|different \\w+)(?: it| that| this| everything| things| all| ${EXCEPT_NP}| back| out| forward| on| up| over| away| off)?|to (?:\\w+ly )?(?:cancel|move|book|shift|keep|change|reschedule|postpone|defer|delay|swap|adjust|rearrange|push|pull|scrap|bin|ditch|drop|reserve|confirm|call off|give up|hand over|pass on)(?: it| that| this| everything| things| ${EXCEPT_NP})?(?: back| out| forward| on| up| over| away| off)?|(?:already )?(?:\\w+ly )?(?:cancelled|canceled|moved|shifted|changed|rescheduled|booked|kept|pushed|pulled|scrapped|dropped|ditched|binned|postponed|deferred|delayed|swapped|adjusted|rearranged|called off)(?: it| that| this| everything| things| ${EXCEPT_NP})?(?: on| up| away| back| over| out| off| forward)?|already (?:\\w+ly )?(?!(?:sorted|handled|settled|decided|organised|organized|planned|completed|fixed|arranged|agreed|approved|listed|included|finalised|finalized|done|taken|care)\\b)\\w+ed(?: it| that| this| everything)?(?: on| up| away| back| over| out| off| forward)?|(?:cancelling|canceling|moving|shifting|booking|keeping|scrapping|binning|ditching|dropping|rescheduling|changing|postponing|pushing|pulling)(?: it| that| this)?|for (?:someone|somebody|anyone|anybody|another|a different|the other|a new)(?: else| different| other| person| patient| caller| one| day| time| slot)?|for (?:him|her|them)(?: instead)?|for (?:my|his|her|their|our) (?!appointment\\b|slot\\b|booking\\b|visit\\b|diary\\b|calendar\\b)\\w+(?: instead)?|for the (?!morning\\b|afternoon\\b|evening\\b|slot\\b|appointment\\b|booking\\b|visit\\b|day\\b|time\\b|one\\b|thursday\\b|wednesday\\b|today\\b|tomorrow\\b)(?:next |other |following )?\\w+(?: instead)?|for (?:friday|monday|tuesday|saturday|sunday)(?: morning| afternoon| evening)?|instead(?: of (?:it|that|this|${EXCEPT_NP}))?|(?:a |an )?(?:different|another|other) \\w+)`;
    const EXCEPT_QUAL =
      `(?:aside|apart|excluded|excepted|${REMOVAL_FRAME}|left out|omitted|removed|dropped|ruled out|crossed (?:out|off|through)|struck (?:out|off|through)|taken out|scratched(?: out| off)?|gone(?: (?:for good|for ever|forever|completely|entirely|totally|altogether|now|already|for sure|for certain))?|over and done with|(?:well and truly|well|truly|really|properly|thoroughly|utterly|absolutely|definitely|finally) (?:done|finished|gone|over|through)|(?:done|finished|gone) (?:for good|for ever|forever|once and for all|good and proper)|already (?:over|through|past|done|finished|gone)|(?:over|through|past|done|finished|gone) already|done and (?:dusted|done)|over|through|past|(?:done|finished|gone) (?:completely|entirely|totally|fully|altogether)|(?:completely|entirely|totally|fully|altogether) (?:done|finished|gone)|done (?:with|for)|finished (?:with|for)(?: good)?|over with|${CLEAR_PART} ${REJECT_TAIL}|(?:put|set|laid) aside|in the (?:bin|trash|rubbish|skip)|down the (?:drain|pan|toilet)|dead and buried|ship has sailed|moved on(?: (?:from|to) (?:that|this|it|the|a|an|another)(?: \\w+){0,2})?|a (?:write off|lost cause|dead loss|non starter|dead duck|dead dodo)|dead to (?:me|us|you)|dead (?:duck|dodo)|passed (?:me|us) by|off (?:my|our) radar|yesterdays news|in the past|off limits|out of the question|not an option|deleted|erased|wiped|void|vetoed|rejected|eliminated|dismissed|shelved|binned|canned|scrapped|dead|finished|history|toast|kaput|a goner|shut|closed|rubbed out|whited out|(?:parked|ditched|nixed|benched|dumped|jettisoned|torpedoed|axed|kiboshed|quashed|spiked|blackballed|redlined|voided|annulled|rescinded|revoked|withdrawn|retracted|unscheduled|unbooked|tabled|mothballed|scuttled|trashed|junked|discarded|buried|killed|slashed|chopped|trimmed|cut)|(?!(?:confirmed|booked|sorted|agreed|settled|fixed|arranged|scheduled|reserved|saved|secured|locked|pinned|noted|marked|included|added|listed|registered|enrolled|accepted|approved|wanted|needed|preferred|chosen|picked|selected|decided|finalised|finalized|organised|organized|planned|handled|completed|done|taken|care|hundred)\\b)[a-z]{3,}ed|out|off)`;
    /* D-30: a voiding tail may carry a trailing time phrase
       (through cancelling it tomorrow morning, already moved it
       to Friday afternoon) — the anchor must not let it escape. */
    const QUAL_TAIL =
      `(?: from (?:${DET} \\w+|that|it|this|everything))?(?: (?:to )?(?:friday|monday|tuesday|saturday|sunday|tomorrow|today|tonight)(?: morning| afternoon| evening)?| (?:next|this) (?:week|month))?(?: please| thanks| thank you| now| then| today| quickly| promptly| already| finally)*`;
    const exceptFinals: [RegExp, boolean, boolean][] = [
      [new RegExp(`^(.*?)\\b(?:just |simply |only |merely |really |but |except )?(?:not|no|never) (?:on |for |in |at )?(${EXCEPT_NP})(?: please| thanks| thank you)*$`), false, false],
      [new RegExp(`^(.*?)\\b(?:besides|barring|excepting|excluding|omit|omitting|leave out|leaving out|skip|exclude) (${EXCEPT_NP})(?: please| thanks| thank you)*$`), true, true],
      [new RegExp(`^(.*?)\\bwithout (?!(?:a |any )?(?:doubt|question|problem|hesitation|delay|fail)\\b)(${EXCEPT_NP})(?: please| thanks| thank you)*$`), true, true],
      [new RegExp(`^(.*?)\\bwith (${EXCEPT_NP}) ${EXCEPT_QUAL}${QUAL_TAIL}$`), false, true],
      [new RegExp(`^(.*?)\\b(${EXCEPT_NP}) (?:(?:is|are|was|were|has|have) (?:now )?|now |got |gets |getting )?${EXCEPT_QUAL}${QUAL_TAIL}$`), false, true],
      [new RegExp(`^(.*?)\\b(?:(?!(?:thursday|wednesday|morning|afternoon|today|tomorrow|ten|three|four|two|yes)\\b)\\w+ (${EXCEPT_NP}) (?:aside|apart|out|through|off(?: the \\w+)?)|(?!book\\b)\\w+ (${EXCEPT_NP}) away)${QUAL_TAIL}$`), false, true],
      [new RegExp(`^(.*?)\\b(?!book\\b|fire\\b|thursday\\b|wednesday\\b|morning\\b|afternoon\\b|today\\b|tomorrow\\b)\\w+ (?:away|apart|aside) (${EXCEPT_NP})${QUAL_TAIL}$`), false, true],
      /* D-26 removal verb + referent final ("dump that one",
         "ditch thursday", "axe the slot", "get rid of that one"):
         the removal-verb class generally, distinct alternative
         still resolves. Confirm/book/keep/take that-one stay clear
         (not removal verbs). */
      [new RegExp(`^(.*?)\\b(?:dump|drop|ditch|bin|axe|nix|park|bench|scrap|scratch|strike|cross|rub|wipe|knock|clear|push|shove|toss|chuck|throw|fling|hurl|eject|jettison|torpedo|veto|quash|spike|redline|void|annul|rescind|revoke|withdraw|retract|delete|erase|remove|exclude|omit|skip|forget|abandon|shelve|table|kill|bury|can|blackball|kibosh|unschedule|unbook|mothball|scuttle|trash|junk|discard|slash|chop|cut|trim|deep six|eighty six|get rid of|do away with) (${EXCEPT_NP})(?: (?:through|out|off|away|aside|apart))?${QUAL_TAIL}$`), false, true],
      [new RegExp(`^(.*?)\\b(?:dump|drop|ditch|bin|axe|nix|park|bench|scrap|scratch|strike|cross|rub|wipe|knock|clear|toss|chuck|throw|jettison|torpedo|veto|quash|spike|void|delete|erase|remove|exclude|omit|skip|shelve|table|trash|junk|discard) (?:through|out|off) (${EXCEPT_NP})${QUAL_TAIL}$`), false, true],
      /* D-29 over/past/through + value (+ already) final
         ("over that slot already", "past thursday already"):
         the caller is past the offered value; excepting a
         distinct stated alternative still resolves. */
      [new RegExp(`^(.*?)\\b(?:over|past|through) (${EXCEPT_NP})(?: already| now| then)?${QUAL_TAIL}$`), false, true],
      /* D-31 let-go final: "(I have) let that one/it go" is a
         moved-on final; excepting a distinct stated alternative
         still resolves ("Thursday morning, let afternoon go"). */
      [new RegExp(`^(.*?)\\b(?:i |we )?(?:have |ve |has )?let (${EXCEPT_NP}) (?:go|slide|pass)(?: completely| entirely| already)?${QUAL_TAIL}$`), false, true],
      /* Bare rejection-predicate final ("yes book it, off the
         table / apart / scratched / gone") rejects the affirmed
         value with no referent stated. */
      [new RegExp(`^(.*?)\\b(?:i am |im |we are )?(?:done|finished) with (${EXCEPT_NP})${QUAL_TAIL}$`), false, true],
      /* D-28 put-aside container frame: put/stick/shove/tuck +
         referent + in/into/on/under a non-booking container
         ("stick that one in a drawer"); in-my-diary/on-the-list
         reserve readings stay clear (booking nouns excluded),
         as does put/set aside for me. */
      [new RegExp(`^(.*?)\\b(?:put|stick|shove|tuck|stash|file|pack|hide|bury|shelve|store|chuck|throw|toss|dump|drop|slide|push|move|set|lay|leave) (${EXCEPT_NP}) (?:in|into|on|under) (?:a|an|the|my|your|our) (?:\\w+ )?(?!${BOOK_NOUN}\\b)(?!\\d)\\w+${QUAL_TAIL}$`), false, true],
      [new RegExp(`^(.*?)\\b(?:is |are |was |were )?(?:${REMOVAL_FRAME}|gone(?: (?:for good|for ever|forever|completely|entirely|totally|altogether|now|already|for sure|for certain))?|over and done with|(?:well and truly|well|truly|really|properly|thoroughly|utterly|absolutely|definitely|finally) (?:done|finished|gone|over|through)|(?:done|finished|gone) (?:for good|for ever|forever|once and for all|good and proper)|already (?:over|through|past|done|finished|gone)|(?:over|through|past|done|finished|gone) already|(?:done|finished|gone) (?:completely|entirely|totally|fully|altogether)|(?:completely|entirely|totally|fully|altogether) (?:done|finished|gone)|done (?:with|for)|finished (?:with|for)(?: good)?|over with|${CLEAR_PART} ${REJECT_TAIL}|(?:well and truly|well|truly|really|properly|thoroughly|utterly) (?:done|finished|gone|over|through)|(?:done|finished|gone) (?:for good|for ever|forever|once and for all)|(?:put|set) aside|in the (?:bin|trash|rubbish)|down the drain|dead and buried|apart|scratched|parked|ditched|nixed|benched|dumped|axed|jettisoned|torpedoed|kiboshed|quashed|spiked|blackballed|redlined|voided|annulled|rescinded|revoked|withdrawn|retracted|unscheduled|unbooked|tabled|mothballed|scuttled|trashed|junked|discarded|struck through|crossed through|rubbed out|whited out)${QUAL_TAIL}$`), false, false],
    ];
    for (const [re, besidesClass, stripDistinct] of exceptFinals) {
      const m = t.match(re);
      if (!m) continue;
      /* D-33: a minutes-past clock ("half past ten", "twenty
         past ten") is a stated clock time, not an except/past
         segment rejecting the hour — the tail guard compares
         it against the offered combo. */
      if (/\b(?:five|ten|fifteen|twenty five|twenty|thirty five|thirty|forty five|forty|fifty five|fifty|quarter|half) (?:minutes )?past (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)( please| thanks| thank you)?$/.test(t) &&
          /\bpast (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)( please| thanks| thank you)?$/.test(t.slice(m[1].length).trim()))
        continue;
      /* D-35: a "through and through" preference final and a
         bare half-<hour> clock are value statements for the
         tail guard's value-aware comparison, not a through/
         removal rejection of the stated value. */
      if (/\bthrough and through( please| thanks| thank you)?$/.test(t))
        continue;
      if (/\bhalf (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)( please| thanks| thank you)?$/.test(t))
        continue;
      const prefix = m[1].trim();
      const seg = (m[2] ?? m[3] ?? "").trim();
      /* D-29: a participle tail affirms only when it names
         exactly THIS beat's action and nothing else rejecting
         (no different person/day, against, instead, and no
         second action class) — "handled through cancelling"
         affirms at cancel-confirm, clarifies at book/move
         confirm; "sorted already moved it" affirms only at
         move-confirm. The tail is the text after the prefix,
         never the whole utterance, so a prefix affirming a
         different action ("yes cancel it, handled by moving
         it") cannot exempt a wrong-action tail. A move tail
         at a beat with two move chips affirms only with a
         stated slot; a book/keep tail affirms only where no
         cancel/move chip makes it the wrong action. */
      const rest = t.slice(m[1].length).trim();
      const tailCancel = /\b(cancelling|canceling|cancelled|canceled|cancellation|scrapping|scrapped|binning|binned|ditching|ditched|dropping|dropped|getting rid of|get rid of|calling off|called off|cancel|scrap|bin|ditch|drop)\b/.test(rest) ||
        /\bto (cancel|scrap|bin|ditch|drop|call off)\b/.test(rest) ||
        /\b(scrap|bin|ditch|drop) (that|this|the|my|your) (\w+ )?(appointment|visit|booking|slot)\b/.test(rest);
      const tailMove = /\b(a move|a change)\b/.test(rest) || /\b(moving|moved|shifting|shifted|rescheduling|rescheduled|postponing|postponed|pushing|pushed|pulling|pulled|changing|changed|swapping|swapped|adjusting|adjusted|rearranging|rearranged|deferring|deferred|delaying|delayed)\b/.test(rest) ||
        /\bto (move|shift|reschedule|postpone|change|swap|adjust|rearrange|defer|delay|push|pull)\b/.test(rest);
      const tailBook = /\b(booking|booked|keeping|kept|confirming)\b/.test(rest) ||
        /\bto (book|keep|reserve|confirm)\b/.test(rest);
      const tailOther = /\b(against|instead|different|another|someone else|somebody else|anyone else)\b/.test(rest) ||
        /\bfor (someone|somebody|anyone|anybody|him|her|them)\b/.test(rest) ||
        /\bfor (my|his|her|their|our) (?!appointment\b|slot\b|booking\b|visit\b)\w+\b/.test(rest) ||
        /\bfor the (?!morning\b|afternoon\b|slot\b|appointment\b|booking\b|visit\b|day\b|time\b|one\b|thursday\b|wednesday\b|today\b|tomorrow\b)(next |other |following )?\w+\b/.test(rest) ||
        /\bfor (friday|monday|tuesday|saturday|sunday)\b/.test(rest);
      const moveChips = choices.filter((c) => /move it/i.test(c.label)).length;
      const slotStated = /\b(thursday|wednesday|morning|afternoon|ten thirty|nine fifteen)\b/.test(rest);
      const affirmTailForm =
        /\b(confirmed|booked|sorted|agreed|settled|included|listed|approved|decided|resolved|concluded|finalised|finalized|organised|organized|planned|handled|completed|fixed|arranged|scheduled|reserved|taken care of)\b/.test(rest) ||
        /^(already )?(cancelled|canceled|moved|shifted|booked|kept|scrapped|postponed|rescheduled|cancelling|moving|booking|scrapping|shifting)\b/.test(rest) ||
        /\b(it|that|this) (cancelled|canceled|moved|shifted|booked|kept|rescheduled|postponed)\b/.test(rest) ||
        /\b(get rid of|scrap|bin|ditch|drop) (that|this|the|my|your) (\w+ )?(appointment|visit|booking|slot)\b/.test(rest) ||
        /* D-30: the head may sit immediately before the matched
           segment ("decided to scrap it" — removal-verb pattern
           puts head + to in the prefix). */
        /\b(confirmed|booked|sorted|agreed|settled|decided|organised|organized|planned|handled|completed|taken care of|resolved|finalised|finalized|arranged|scheduled)( already)?( to)?\s*$/.test(prefix);
      if (!tailOther && affirmTailForm &&
          ((tailCancel && !tailMove && !tailBook && cancelOnOffer &&
            !/\b(move|book|moving|booking)\b/.test(prefix)) ||
           (tailMove && !tailCancel && !tailBook && moveChips > 0 &&
            (moveChips === 1 || slotStated) &&
            !/\b(cancel|book|cancelling|booking)\b/.test(prefix)) ||
           (tailBook && !tailCancel && !tailMove &&
            choices.some((c) => /book it/i.test(c.label)) &&
            !choices.some((c) => /cancel|move it/i.test(c.label)) &&
            !/\b(cancel|move|cancelling|moving)\b/.test(prefix))))
        continue;
      if (besidesClass && (!prefix || fillerOnly(prefix)) && /\bbesides\b/.test(t) &&
          !/\b(barring|excepting|excluding|without|omit|omitting|leave out|leaving out|skip)\b/.test(t))
        continue;
      /* D-38 LOW: a bare-"no" correction between two single
         stated values resolves to the final value ("friday,
         no thursday morning" at the slot beat clarified
         because the except-final read "no thursday morning"
         as rejecting Thursday; "friday actually thursday
         morning" already resolved). An affirmation prefix
         ("yes book it, no thursday morning") still clarifies. */
      if (/^no /.test(rest) &&
          /^(?:only |nothing but |team |go team |long live )?(?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow)(?: morning| afternoon| evening)?(?: (?:energy|vibes only|vibes|vibe|mood|squad|world|everything|only))?$|^(?:morning|afternoon|evening)$/.test(prefix) &&
          /^(?:thursday|wednesday|monday|tuesday|friday|saturday|sunday|today|tomorrow)(?: morning| afternoon| evening)?$|^(?:morning|afternoon|evening)$/.test(seg) &&
          prefix !== seg) {
        t = choices.some((c) => /^yes/i.test(c.label)) &&
            !choices.some((c) => c.slotId)
          ? `yes ${seg}`
          : seg;
        break;
      }
      if (prefix && !fillerOnly(prefix) && distinctValue(prefix, seg)) {
        /* Distinct alternative excepted: drop the except segment
           so the asserted value stands alone ("Thursday morning,
           afternoon aside" -> "Thursday morning"). */
        if (stripDistinct) t = prefix.replace(/\b(leave|take|move|slide|roll|exclude|omit|skip|count|rule|cross|strike|scratch|knock|put|set|with|dump|drop|ditch|bin|axe|nix|park|bench|scrap|rub|wipe|clear|toss|chuck|throw|veto|delete|erase|remove|forget|shelve|table|kill|bury|trash|junk|discard) ?$/, "");
        break;
      }
      /* A postposed form whose prefix is only the value's own day
         ("Thursday morning aside") still excepts that value. */
      return null;
    }
    /* D-22 done/farewell-completion trailing final (see
       DONE_FINAL_SRC): substantive prefix + done segment clarifies;
       lone/marker-final wrap-it-up and thank-you beats stay clear. */
    const doneTrail = t.match(
      new RegExp(`^(.*?)\\b(${DONE_FINAL_SRC})( please| thanks| thank you| now)*$`),
    );
    if (doneTrail && doneTrail[1].trim() && !fillerOnly(doneTrail[1]) &&
        /* D-27: referent + settled is the clear participle, not the
           bare settled done-final ("that one settled" commits). */
        !(/^settled$/.test(doneTrail[2]) &&
          /\b(that one|this one|that|this|it|thursday|wednesday|morning|afternoon|slot|booking|appointment)( is| are| was)?\s*$/.test(doneTrail[1])) &&
        !choices.every((c) => /thank|great/i.test(c.label)) &&
        !(/^(wrap|end of story|done and dusted|final answer|full stop|settled)/.test(doneTrail[2]) &&
          /\b(actually|wait|sorry|i mean|or rather|no wait)\s*$/.test(doneTrail[1])))
      return null;
    /* D-27 keep-final trailing ("yes book it, as before please"):
       a stative keep segment after an affirmation/value clarifies
       wherever keepFinal scopes (callback/thanks excluded there). */
    const keepTrail = t.match(/^(.*?)\b((?:just |exactly |precisely |right )?(?:as (?:is|it is|booked|scheduled|planned|arranged|agreed|set|fixed|confirmed|decided|settled|it was|before|originally|initially)|same as (?:booked|scheduled|planned|arranged|agreed|set|fixed|before|it was|is)|nothing (?:different|new|changed|altered)|unchanged|status quo|(?:my |the |our )?(?:regular|usual|normal|standard|routine|customary|habitual) (?:one|time|slot|appointment|day|visit|thursday|wednesday|monday|tuesday|friday|morning|afternoon|evening)|(?:regular|usual|routine|customary) (?:thursday|wednesday|slot|time|appointment|day)|keep (?:the |my |our )?(?:regular|usual|routine|normal|standard|customary)|usual time|regular time|as last time|like last time|same (?:day|time|slot|appointment) as (?:usual|last time|before)|as usual|like usual|the usual(?: one)?|my usual|regular one|my routine|the routine))( please| thanks| thank you)*$/);
    if (keepTrail && keepTrail[1].trim() && !fillerOnly(keepTrail[1]) && keepFinal(keepTrail[2]))
      return null;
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
      /^(park|table|scrap|scratch|forget|drop|hold off|leave|skip) (it|that|this) (thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|1042|1043|yes|book)\b/.test(lone) ||
      /* D-28: scrap/get-rid-of the appointment at a cancel beat
         affirms cancelling, it does not withdraw. */
      (cancelOnOffer && /^(yes )?(scrap|get rid of)\b.*\b(appointment|visit|booking|slot)\b/.test(lone));
    if (
      !loneCorrection &&
      !/^(actually|wait|sorry|no wait|hang on|hold on|i mean|or rather)\b/.test(lone) &&
      !/\b(actually|wait|sorry|i mean|or rather) \w/.test(lone) &&
      (interrogative(lone) ||
        (new RegExp(`^${DONE_FINAL_SRC}( please| thanks| thank you| now)*$`).test(lone) &&
          !/^(wrap|end of story|done and dusted|final answer|full stop|settled)/.test(lone) &&
          !choices.every((c) => /thank|great/i.test(c.label))) ||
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
      /* D-22: "earlier / Thursday morning if you have it" is a
         polite request attached to a value, not a question final. */
      if (/^have it\b/.test(seg) && /\bif you$/.test(prefix)) continue;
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
    /* D-25 trailing hesitation filler: "yes book it, hmm/um/er"
       is doubt after the affirmation, never a commit. A leading
       filler before a clear final value stays clear. */
    const fillerTrail = t.match(/^(.*?)\b(?:hmm+|hm|umm*|uh+|erm?)(?: (?:hmm+|hm|umm*|uh+|erm?))*( please)?$/);
    if (fillerTrail && fillerTrail[1].trim() && !fillerOnly(fillerTrail[1]))
      return null;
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
      `\\b(hold off|scrap|drop|ditch|shelve|pause|abandon|forget|leave|skip|scratch|strike|bin|nix|undo|withdraw|retract|never mind|call it off|back out|pull out|cancel|changed my mind|later|another time|stay|remain|table|park|postpone|defer|delay|freeze|reverse|revert|rethink|reconsider|decline|as you were|come back to (?:it|that|this)|circle back|revisit|take (?:it|that|this) back|keep (?:it|that|this|things|everything|the \\w+|my \\w+|\\w+)|leave (?:it|that|this|things|everything)|let (?:it|that|this|things) be|lets (?:table|park|come back|leave|keep)|let us (?:table|park|come back|leave|keep)|as (?:you|we) were|not today|another day|some other day|another week|next week|on another day|push (?:it|that|this) back|hold (?:it|that|this)|hold (?:my|the|that|this) (?:slot|appointment|booking|visit)|wait a (?:second|moment|minute)|same as before|same as it was|tomorrow instead|(?:the )?(?:same|existing|current|original) (?:appointment|slot|time|day|booking|visit)|(?:just |exactly |right )?(?:as (?:is|it is|booked|scheduled|planned|arranged|agreed|set|fixed|confirmed|decided|settled|it was|before|things (?:are|stand|were))|same as (?:booked|scheduled|planned|arranged|agreed|set|fixed|before)|nothing (?:different|new|changed|altered)|unchanged|status quo|(?:exactly |right |just )?(?:where|how) (?:it|things|that|this) (?:is|was|stands|are|were)|(?:exactly |right |just )?like (?:before|it was|it is|previously|originally)|(?:staying|stays|stay|remains|remaining|sits|sitting) (?:put|in place)|(?:change|alteration|movement) free|free (?:of|from) (?:any )?(?:change|changes|alteration|alterations)|without (?:any )?(?:change|changes|alteration|alterations|moving)|no (?:change|changes|alteration|alterations|movement|moving)|zero (?:change|changes)|not moving|unmoved|untouched|unaltered|in place|in its (?:current|present) (?:form|state)|the way (?:it|things) (?:is|was|are|were))|${D19_TRAILING_SRC})(?: \\w+){0,5}$`,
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
        !(cancelOnOffer && /^(scrap|get rid of)\b.*\b(appointment|visit|booking|slot)\b/.test(wd[0])) &&
        /* D-30: a next-week/month time phrase trailing an
           affirming participle tail ("decided through moving it
           next week") is the tail's time, not a deferral final. */
        /* D-30: an action word trailing a participle head +
           prep/infinitive ("decided to scrap it") is the
           affirming tail, not a withdrawal final, where it
           names this beat's action. */
        !(/\b(confirmed|booked|sorted|agreed|settled|decided|organised|organized|planned|handled|completed|taken care of|resolved|finalised|finalized|arranged|scheduled)( already)?( to| through| by| via| after| once)?\s*$/.test(t.slice(0, wd.index)) &&
          ((/\b(scrap|drop|ditch|bin|cancel)\b/.test(wd[0]) && cancelOnOffer) ||
           (/\b(move|shift|reschedule|postpone|change)\b/.test(wd[0]) && choices.some((c) => /move it/i.test(c.label))) ||
           (/\b(book|keep|reserve)\b/.test(wd[0]) && choices.some((c) => /book it/i.test(c.label)) &&
            !choices.some((c) => /cancel|move it/i.test(c.label))))) &&
        !(/^(next week|next month)\b/.test(wd[0]) &&
          /\b(confirmed|booked|sorted|agreed|settled|decided|organised|organized|planned|handled|completed|taken care of|resolved|finalised|finalized|arranged|scheduled)\b.*\b(cancelling|moving|booking|shifting|rescheduling|scrapping|cancelled|moved|booked)\b/.test(t.slice(0, wd.index))) &&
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
  /* D-29: negation scopes over every clear-addition frame,
     not only book/move/cancel — connect/transfer/pass/put-
     through a person, reserve/save/secure/take that slot for
     me, bring/fetch a person. A lone negated connect/reserve
     clarifies (never commits the affirmed action, never
     guesses the opposite chip); callback-decline wording
     ("do not add it") keeps its tagged decline handling. */
  const negFinal = t.match(
    /\b(?:actually|wait|sorry|hang on|hold on|i mean|or rather|no|but)? ?(?:i )?(?:do not|dont|never|not) (?:want (?:to )?(?:book|move|cancel|change|reschedule|rebook|confirm|add|call|reserve|schedule|get|do|connect|transfer|pass|put|bring|fetch|save|secure|take)? ?|need (?:to )?(?:book|move|cancel|change|reschedule|rebook|confirm|add|call|connect|transfer|reserve)? ?)?(?:please )?(?:book|move|cancel|change|reschedule|rebook|confirm|add|call|reserve|schedule|arrange|get|keep|do|proceed|go ahead|connect|transfer|pass|put|bring|fetch|save|secure|grab|claim|take|choose|pick)? ?(?:(?:me|us) (?:to|with) (?:a|an|the) (?:person|human|agent|representative|operator|someone|anyone)|(?:me|us) through|(?:that|this|the) (?:slot|one|appointment|visit|booking|time|day)(?: for (?:me|us))?|(?:that|this|it) for (?:me|us)|it|that|this|me|us|him|her|them|someone|anyone|a person|the person|a human|an agent|my appointment|the appointment|your appointment|my visit|the visit|my booking|the booking|the callback|a callback|going|to (?:thursday|wednesday|today|tomorrow)(?: (?:morning|afternoon))?|(?:thursday|wednesday|today|tomorrow)(?: (?:morning|afternoon))?|morning|afternoon|ten|three|four|two|10|3|4|2)? ?(?:please|thanks|thank you)?$/,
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
    } else if (!prefix &&
        /\b(connect|transfer|pass|put|bring|fetch|reserve|save|secure|grab|claim|take|choose|pick)\b/.test(negMatch[0]) &&
        !choices.some((c) => /^callback-/.test(c.tag ?? "")))
      return null;
    else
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
  const tailGuarded = applyTailGuard(t, choices, cancelOnOffer);
  if (tailGuarded === null) return null;
  t = tailGuarded;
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

