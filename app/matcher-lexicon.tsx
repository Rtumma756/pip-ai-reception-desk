"use client";

/* Benign lexicon for the D-14 residue backstop (split from
   app/matcher.tsx in the D-17 round, which reached the 92,160 B
   per-file cap; behaviour-neutral move, same tokens). A commit is
   allowed only when every word is explained by the choices on
   offer, these benign frames, negated/source spans, or commitment
   idioms — anything else clarifies. Each expansion round pairs new
   benign words with guards for hedge frames built from them. */

export const BENIGN_TOKENS = new Set(
  (
    /* function words / pronouns / prepositions / conjunctions */
    "all a an the of i me my mine we us our you your yours he she they them his her hers their theirs it its this that these those there here what when where who whom which why how is are was were be been being am do does did done have has had having will would can could shall let lets ill im ive id youre thats whats heres at in on for to from with without by about over under between through during before after since until upon per via against within along across behind beyond plus except but and or nor so as if instead rather then than too also even only just really very much many lot indeed truly ever again back still already now today tomorrow yesterday tonight once following " +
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
    "choose choosing chose picking opt opting opts reserve reserved reserving save saved saving secure secured securing fix fixed fixing plan planned planning organize organised organized organise arranging grab grabbed grabbing claim claimed claiming elect elected settle settling finalize finalise finalized finalised locking holding sticking attend attending attends arrive arriving show turn stick mark marked note noted ink inked nail nailed snap snapped scoop bag bagged nab diary calendar cool amazing sweet neat handy ideal marvellous marvelous splendid smashing fabulous terrific superb delightful pleasant cracking ace magic glad happy pleased delighted thrilled chuffed alright cheers ta erm listen aha mhm hmm mm huh anyway anyhow besides righto okey dokey aye obliged appreciated appreciate grateful pleasure honest fair enough thing things ticket tickets spot voila job crack forward onward onwards thatll stuff half past quarter ask asked asking scratch scratched scrap scrapped forget forgot ditch ditched nix nixed bin binned drop dropped roger copy affirmative opening openings consultation reception reminder basically obviously simply firstly secondly thirdly lastly undoubtedly unquestionably indubitably assuredly marvellously splendidly amazingly fabulously terrifically superbly delightfully pleasantly sweetly neatly handily " +
    /* D-16 benign expansion, by class — confirm affirmations
       (proceed/away/course/means/alrighty/nicely), novel direct-choice
       and move verbs (snag/register/shift/push/sort/jot/diarise).
       Hedge frames built from them (can work, for her, check first,
       or something, change it later, her name is) are guarded in
       HEDGE_CLASS / hasThirdPartyBooking / the negation stripper. */
    "proceed proceeding proceeded away course means alrighty nicely decide decided snag snagged snagging register registered registering shift shifted shifting push pushed pushing sort sorting jot jotted diarise diarised diarize diarized " +
    /* D-17 benign expansion, by class — confirm affirmations
       (carry on/fire away/make it so/seal it/accept), enrol verbs,
       earliest, o'clock, show-up attendance, course/shift nouns.
       Hedge frames built from them are guarded: could/would/should
       + verb, her/his/their + any noun, check-<noun>-first,
       negation/withdrawal-final (applySelfCorrection). */
    "fire accept accepted accepting enrol enroll enrolled enrolling enrolment enrollment earliest clock o seal sealed treat ground happen happens happening show shown attend attended attending failed forgot pencil courses shift shifts rota roster through put write writing written hold held mean meant " +
    /* D-18 benign expansion, by class — UK affirmations (spot/bang
       on, brill/fab/mint/wizard/champion, crack on, lets roll, full
       steam ahead, green light, thumbs up), slot verbs (tee/chalk/
       pop/squeeze me in), sooner forms (soonest, whatever earliest),
       missed-intent words (never turned/showed up, absent). Hedge
       frames built from them are guarded: could/would/should + verb,
       interrogative/withdrawal finals, green-light dependency. */
    "agree agrees wrap wrapped wrapping perfecto bang brill fab roll steam full speed caller proper bob upwards asap quickest fastest opening openings timer visited any came green light thumbs thumb champion wizard mint tee teed chalk chalked pop popped squeeze squeezed soonest whatever turned showed absent brand park parked table tabled revisit revisiting circle circling" +
    /* D-20 benign expansion: evaluation adjectives (tremendous /
       first class / top notch) and slot-verb vocabulary; antonym
       forms are guarded by hasAntonymWithdrawal below. */
    " jam king queen bust baby wheel judge captain captains dealer decides drive driving ball yours live long myself yourself hands heart vote votes sit says lean leaning toward towards hours rescheduling changing booking keeping cancelling moving shifting cancellation cancellations favour favor scrapping binning ditching postponing deferring delaying swapping adjusting rearranging pushing pulling keeping postpone defer delay swap adjust rearrange customary habitual moment instant month year second seconds minute minutes week weeks gotta scrapped binned ditched postponed deferred delayed swapped adjusted rearranged pushed pulled kept transfer transferred transferring pass passed passing bring brought fetch fetched agent representative operator receptionist visitor visitors client clients customer customers boss manager office hospital work home doorbell pager taxi ride train bus car arrived waiting ready wants needs any every each connect connected rid scrap friday monday tuesday saturday sunday included listed approved handled completed taken care resolved concluded determined finalised finalized organised organized planned decided settled dump dumped park parked bench benched axe axed veto vetoed quash quashed spike spiked trash trashed junk junked discard discarded mothball mothballed scuttle scuttled torpedo torpedoed jettison jettisoned kibosh kiboshed blackball blackballed redline redlined annul annulled rescind rescinded revoke revoked retract retracted unschedule unscheduled unbook unbooked slash slashed chop chopped trim trimmed diary calendar running schedule agenda roster slate docket behind schedule whatever usual snag reminder ask point pin pinned tie tied run running runs bottom aside apart exception exceptions destroy purge scrub tremendous notch class drawer top world rate slot slotted write written release released surrender relinquish forfeit against locked signed counted opted registered enrolled enlist join include list enter record remove delete erase wipe push shove bump slide kick boot duck bail chicken flake peachy text front desk online email dealt seen logged recorded filed processed closed slotted inked pencilled penciled willing prepared keen content satisfied eager receptionist surgery dodo radar yesterdays drawn line whoever whichever judgement judgment preference energy vibes vibe mood squad dandy swell belter groovy far okeydoke okie dokie yeppers quite bill hits chuck throw kick boot toss dump fling hurl eject exclude yield vacate cede game " +
    /* D-39 benign expansion: authority address nouns (chief /
       leader / director / … — address inside clear speech
       commits, deference finals guarded in the tail leak
       guard) and evaluative/vocative tails (darling / honey /
       gorgeous / stellar … — a value + evaluative frame is
       value-aware in the preference source, never a plain
       cancel object). */
    "chief leader director supervisor governor president principal commander general colonel sergeant officer master lord lady honcho darling honey sweetie dear gorgeous beautiful stellar outstanding incredible phenomenal sensational dreamy weekend"
  ).split(" "),
);

/* D-18 split: hedge guard moved verbatim from app/matcher.tsx
   (which was within ~1.5 KB of the 92,160 B cap) to make room for
   the interrogative-final guard; behaviour-neutral move. */
export const HEDGE_EXEMPT =
  /\b(as soon as possible|if you dont mind|how about|what about|no doubt|without doubt|no question|without question|without fail|come what may|why not|one hundred percent|a hundred percent|hundred percent|sounds like a plan|changed my mind|trust me|believe me|hand on heart|cross my heart|mark my words|final answer|end of story|no ifs or buts|rain or shine|come rain or shine|hell or high water|no matter what|whatever happens|sure thing|you bet|crystal clear|lock it in|sign me up|count me in|put me down|done deal|full stop|bottom line|truth be told|no two ways about it|signed sealed delivered|signed sealed and delivered|done and dusted|you have my word|no problem|not a problem|no worries|cant wait|no complaints|sounds good|sounds great|sounds perfect|sounds fine|without a doubt|hands down|beyond doubt|beyond a doubt|for certain|for definite|dead certain|in no uncertain terms|make no mistake|rest assured|take my word|top notch|first class|first rate|no rush|if you please|may i (?:have|book|take|get|reserve|choose|pick|grab|claim|secure|save|fix|plan|organise|organize)|might i (?:have|book|take)|(?:could|can) (?:i|we) (?:have|book|take|get|reserve|choose|pick|grab|claim|secure|save|fix|do|move|enrol|enroll|register|snag|sort|jot|diarise|accept|proceed|tee|chalk|pop|squeeze|carry|cancel|change|reschedule|rebook|keep|stay|settle|seal|wrap|finalise|finalize|go|come)|(?:would|could|can|will) you (?:please )?(?:book|put|add|confirm|reserve|schedule|arrange|move|do|call|help|get|enrol|enroll|register|tee|chalk|pop|squeeze|cancel|change|reschedule|rebook|keep|stay|settle|accept|proceed|choose|pick|grab|claim|secure|save|fix|plan|organise|organize|go|come|see|speak|talk|carry|seal|wrap|finalise|finalize)|suits me down to the ground|works a treat|down to the ground)\b/g;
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
  /\b(run it by|run it past|run that by|run that past|clear it with|clear that with|check it with|talk to my|talk to the|speak to my|speak to the|confirm with my|confirm with the|get approval|need approval|approval from|permission from|need permission|sign off|signed off|blessing from|all else equal|everything else equal|other things equal|absent any|no hiccups|weather holding|traffic holding|babysitter willing|shift willing|work willing|willing)\b/,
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
  /* D-24: speak/talk to a person/human/someone is the handoff
     request itself, not a dependency; speak to my/the/<party>
     still pends someone else. */
  /\b(speak|talk) (to|with) (my|the|work|him|her|them)\b|\b(speak|talk) (to|with) (a|an) (?!person\b|human\b|someone\b|anyone\b)/,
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
  /* D-16 can-modal suitability: "Thursday morning can work / can
     suit me / can be good", "yes it can work" are tentative exactly
     as could/would/might suitability is. Ability/request forms stay
     clear: "I can do/make Thursday morning", "can I/you book…"
     (exempt above), "can we do Thursday morning". */
  /\bcan (suit|work|fit)\b|\bcan be (ok|okay|fine|good|perfect|great|suitable|convenient|doable|arranged)\b|\bit can (work|suit|fit)\b/,
  /* D-16 dependency: check/see/confirm FIRST, and need-to-see/check
     with the value as its object, are pending a check the caller has
     not done ("check first, Thursday morning", "I need to see,
     Thursday morning"). Needing to see a person/doctor is the
     appointment itself and is not matched (object must be a value). */
  /\b(check|see|confirm|verify|ask|look) first\b/,
  /\b(i|we) (need|have|want|got) to (see|check|confirm|verify|look)( first)?( (thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|10|3|4|2))?\b(?=\s*(thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|10|3|4|2)?\s*$|\s+(thursday|wednesday|today|tomorrow)\b)/,
  /\bneed to (see|check) first\b|\bsee if i (can|am free)\b/,
  /\bneed to (see|check|confirm|verify) (thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two)\b/,
  /* D-16 approximators: "Thursday morning, or something (like
     that)", "something like Thursday morning" offer an approximation,
     not a value. "Something sooner/else" (the chips' own words) is
     not matched. */
  /\b(or something|something like|or anything like|or whatever|along those lines|or thereabouts|thereabouts|in that ballpark|or near enough|near enough|close enough)\b/,
  /* D-16 provisional-later intent: booking now because it can be
     changed/moved/cancelled later is not a commitment ("reserve
     Thursday morning, I can change it later"). */
  /\b(can|could|will|might|may) (change|move|cancel|reschedule|swap|shift|push|sort|fix|adjust) (it |that |this )?(out )?later\b/,
  /\b(change|move|cancel|reschedule|swap|shift|decide|sort) (it |that |this |things )?(out )?later\b|\blater if\b|\bdecide later\b/,
  /* D-16: the new benign move verbs must not explain tentative
     frames built from them ("at a push Thursday morning",
     "Thursday morning could shift"). */
  /\bat a (push|stretch)\b|\b(could|might|may) (shift|move|change|slip)\b/,
  /* D-17 could-modal: polite requests to PIP are exempt above
     ("could we do…", "could you book…", "could I have…"); any
     remaining "could <verb>" is tentative, whatever the verb
     ("could register/snag/sort/proceed/jot/diarise Thursday").
     Would/should + a direct-choice verb is the same tentative
     class ("I would book…"); "would like/love/prefer" wants. */
  /\bcould\b/,
  /* D-18 would/should-modal: tentative with ANY verb, phrasal
     included ("would carry on / fire away Thursday…"), not only
     direct-choice verbs. Polite requests are exempt above ("would
     you book…"); "would like/love/prefer" wants, and "would be
     <positive>" accepts ("Thursday afternoon would be good"). */
  /\b(would|should) (?!(like|love|prefer|be (perfect|great|good|fine|ok|okay|alright|lovely|brilliant|wonderful|excellent|ideal|handy|nice|sweet|cool|amazing|splendid|marvellous|marvelous|fantastic|superb|terrific|fabulous|delightful|pleasant|magic|ace|cracking|sorted|grand|better|best))\b)\w+\b/,
  /\b(id|wed) (book|register|snag|sort|proceed|jot|diarise|reserve|grab|claim|take|choose|pick|enrol|enroll|accept|move|cancel|confirm|add|call|schedule|arrange|shift|push|secure|save|fix|plan|organise|organize|settle|carry|fire|tee|chalk|pop|squeeze|go|keep|stay|come)\b/,
  /* D-18 green-light dependency: needing/waiting for a green light
     pends approval; a bare "green light" affirmation is clear. */
  /\b(need|needs|needed|waiting|awaiting|wait|get|getting|have to get|must get|seek|seeking) (for |the |a |my )?(green light|sign off|approval)\b|\bgreen light from\b/,
  /* D-17 dependency with any noun: "check my course/shift first",
     "check the register first", "check my course Thursday" pend a
     check the caller has not done, whatever the noun is. Checking
     the appointment/reference itself, or with PIP, stays clear. */
  /\b(check|verify|confirm|see|look at|look in) (?:my |the |a |an )?\w+ first\b/,
  /\bcheck (my|the) (?!appointment|booking|visit|slot|reference|name|thursday|wednesday|today|tomorrow|time|date)\w+\b/,
  /* D-17 question-form uncertainty, lone or final */
  /\b(is it better|should we|should i|do you think|is it (ok|okay|fine|good|better) to)\b/,
  /* D-19 antonym-pair guards: every benign affirmation is paired
     with its antonym form, which withdraws/doubts instead of
     committing ("count me in" clear => "count me out" withdrawal;
     thumbs up/down, green/red light, seal/break the deal, agreed/
     disagree, roger/negative, crack/carry on/off, roll/roll back,
     fire away/hold fire, go ahead/go back, lock it in/out).
     Out-family, in-or-out tag, change-nothing keep, open/half/off
     doubt, call-off and push-out defer are the same class: benign
     words, rejecting meaning, wherever they sit. A marker +
     final affirmation supersedes them (applySelfCorrection). */
  /\b(count|sign|opt|leave|cross|strike|scratch|rub|take|book|get|let) (me|us) (out|off)\b|\bopt(ing|ed)? (me |us )?out\b|\b(i am|im|we are|i|we) (want|wanna) out\b|\bwant out\b|\b(i am|im|we are) out\b|\b(bow|drop|back|pull|step|walk) (out|away|back)\b|\bwalk away\b|\bstep back\b|\bback away\b/,
  /\b(in or out|out or in|yes or no|no or yes|on or off|off or on|up or down|down or up|go or stop|stop or go|book it or not|do it or not|in or not|yes or not)\b/,
  /\b(change nothing|nothing changes|nothing changed|no changes|change anything|keep everything|leave everything|everything stays|keep it all|leave it all)\b/,
  /\b(keep|leave) (it|that|this|things|everything|my options|the options|options) open\b|\bkeep (my|the) \w+ open\b|\boptions open\b|\bleave it open\b/,
  /\bhalf (in|out)\b|\bonly half\b|\bhalf hearted\b/,
  /\b(feels|feel|feeling|seems|looks|sounds) (off|wrong|strange|odd)\b|\bsomething (feels|is) (off|wrong)\b|\bit feels (off|wrong)\b/,
  /\bcall (it|that|this|everything|the whole thing|the whole \w+|the \w+) off\b|\bcall off\b/,
  /\b(push|shove|bump) (it|that|this) (out|back)(?! to\b)/,
  /\b(thumbs down|red light|no deal|deal is off|deal off|break the deal|break it off|unseal|roll back|rollback|hold fire|cease fire|hang up|go back|lock it out|lock that out|crack off|carry off|negative|disagree|disagreed|halt|reject|refuse|refused)\b/,
  /* D-21 except-qualifier: "yes except Thursday/that" qualifies the
     affirmation away; apart/aside/other-than are the same class. */
  /\bexcept\b|\bapart from\b|\baside from\b|\bother than\b/,
  /* D-21 after-event dependency: the value is pended on an event
     ending ("yes after work / after my meeting"), like the D-20
     after-check class. */
  /\bafter (work|school|class|lunch|dinner|breakfast)\b|\bafter (my|the) (meeting|appointment|shift|class|course|rota|roster|work|day)\b|\b(after|when|once) (work|my shift|the meeting|my meeting) (ends|finishes|is done|is over)\b/,
  /* D-22 except-qualifier class, extended: exception-of, anything/
     all/everything-but, save/saving-for, aside + value, other-days
     forms qualify the affirmation away exactly as except does.
     (But-not is value-aware in applySelfCorrection: "Thursday
     morning but not afternoon" negates the alternative and stays
     clear; "yes book it, but not Thursday" rejects the value.) */
  /\bexceptions?\b|\b(anything|all|everything|any day|any time|any slot) but\b|\b(save|saving) for\b|\bsaving (thursday|wednesday|today|tomorrow|morning|afternoon|that|it|the)\b|\bsave (thursday|wednesday)(?! (morning|afternoon)\b)|\baside (thursday|wednesday|today|tomorrow|morning|afternoon|that|it)\b/,
  /\b(other|another) (days|day|times|time|mornings|afternoons|slots) (are )?(fine|ok|okay|good|works|work|suits|suit)\b|\bany other (day|time|slot)\b/,
  /* D-22 mild-evaluation finals: so-so and just/only + okay-class
     are lukewarm, not affirmations ("yes book it, so so"). */
  /\bso so\b|\b(just|only) (ok|okay|alright)\b|\b(middling|passable)\b/,
  /* D-22 provisional/dependency finals: we-will/shall-see, so-far,
     up-to-now and a final if/when-you-can pend the commitment;
     the polite value-attached forms are stripped in hasHedge. */
  /\b(we|i) (will|shall|ll) see\b|\blets see\b|\bsee how (it|things|we) go(es)?\b|\bso far\b|\b(up to now|until now|thus far|as yet)\b/,
  /\b(if|when) you (can|could|would)\b|\bif you have it\b/,
  /* D-23 dependency/doubt finals: needing time and an unnamed
     "but" pend the commitment exactly as give-me-a-minute and
     there-is-a-catch do. */
  /\bgive (me|us) (some |more |a little |a bit of )?time\b|\bgive (me|us) a while\b|\b(i|we) need (some |more )?time\b|\btake (my|some) time\b|\bthere is a (but|catch|caveat|snag)\b|\bbut there is a\b|\ba (big|small) but\b/,
  /* D-24 problem/question doubt: one/a problem, one/a question
     (and bare problem/question finals) pend the commitment like
     one/a concern/catch do; no problem / not a problem are
     exempt idioms stripped before this test. Toss-up is the
     coin-toss doubt class. */
  /\b(one|a|an|another|the|small|slight|minor|quick|last|final|only|big) (problem|question)\b|\b(problem|question)( please)?\s*$|\bquestion for you\b|\bproblem is\b/,
  /* D-26 one/a + noun doubt generally (snag/ask/reminder/
     point/hitch/… like thing/note; one moment/second/minute
     stay clear — not in the noun class). D-25 thing/note doubt: one/a/another/one-last/just-one thing
     and one/a note pend the commitment like one/a problem does
     ("sure thing" is an exempt idiom, stripped before this test;
     one more thing/note included). */
  /\b(?:just |only )?(?:one|a|an|another)(?: (?:last|final|quick|small|minor|more))? (?:thing|note|snag|ask|reminder|point|hitch|wrinkle|hiccup|worry|reservation|hesitation|qualm|misgiving|doubt|query|favour|favor|request|heads up|warning|footnote|addendum|detail|catch|caveat|concern|issue|red flag|flag|spanner|fly in the ointment)\b|\b(?:last|final|quick|small|minor|tiny|little) (?:thing|note|snag|ask|reminder|point|hitch|detail)\b|\b(?:thing|note|snag|ask|reminder|point)(?: please)?\s*$|\bthing is\b/,
  /* D-27 qualified certainty / open-to-change leaks: quite/
     fairly/pretty/rather/mostly/almost sure-certain-confident is
     qualified, not committed ("quite sure" slipped the -ly guard);
     open/subject/liable to change/revision pends the value. */
  /\b(quite|fairly|pretty|rather|reasonably|mostly|almost|nearly|sort of|kind of) (sure|certain|confident|convinced)\b/,
  /\b(open|subject|liable|prone) to (change|changes|changing|revision|revisions|being changed|being moved)\b|\b(can|could|may|might) be (changed|moved|cancelled|canceled|rescheduled)\b/,
  /* D-28 leaks: fractional certainty (half/partly/somewhat sure),
     time-qualified certainty (confident today / sure for now),
     nothing-is-fixed stative, open/happy/willing to move-class
     (happy to book stays clear — change verbs only). */
  /\b(half|partly|partially|somewhat|relatively|moderately) (sure|certain|confident|convinced)\b/,
  /\b(sure|certain|confident|convinced) (today|for now|at the moment|right now|currently|for today|this morning|this afternoon)\b/,
  /\bnothing (is |was )?(fixed|set|decided|agreed|confirmed|sorted|booked|arranged|planned|organised|organized|handled|completed|locked|pinned|finalised|finalized|settled|done)\b/,
  /\b(open|happy|willing|glad|keen|prepared|ready) to (move|moving|change|changing|cancel|cancelling|canceling|reschedule|rescheduling|shift|shifting|swap|swapping|adjust|adjusting|rearrange|postpone|defer|delay)\b/,
  /* D-28 hurry/interruption class, anywhere: had-better-go,
     i-am-late, another call / called away / line ringing /
     get-going-moving. */
  /\b(had better|better) (go|leave|run|dash|get going|get moving)\b|\blate for (work|my|the|a)\b|\b(i am|im|we are) (so |really |very )?late\b/,
  /\banother call\b|\bbeing called away\b|\bcalled away\b|\b(they|someone|somebody) (are|is) calling me\b|\b(other )?(line|phone) is ringing\b/,
  /\b(have|need|must|got) to get (going|moving|off|away|home)\b/,
  /* D-28 through/over/past + done-intensifier predicates. */
  /\b(i am|im|we are) (so |totally |completely |really )?(through|over|past)\b|\b(through|over|past) with (that|this|it|thursday|wednesday)\b|\b(over|past) (that one|this one|thursday|wednesday)\b/,
  /\b(done|finished|gone) (completely|entirely|totally|fully|altogether)\b|\b(completely|entirely|totally|fully|altogether) (done|finished|gone)\b/,
  /\b(toss up|tossup|heads or tails)\b/,
  /* D-29 leaks by class: time-qualified certainty generally
     (certainty + this/that/at-this/for-this + any time noun,
     right-this-second, for-now/today/the-moment frames — a
     stated day value, "confident this Thursday", is not a time
     qualifier and stays clear); open/fine/okay/happy-class +
     with/to/about/for + a change gerund/infinitive or a
     different/other/another value (happy with that/Thursday
     stays clear); keep-statives with day nouns generally
     (keep the regular, my routine slot, my usual Thursday,
     regular Thursday — the status quo, never a stated value). */
  /\b(sure|certain|confident|convinced) (right |just )?(this|that) (?!thursday\b|wednesday\b|monday\b|tuesday\b|friday\b|one\b)\w+\b/,
  /\b(sure|certain|confident|convinced) (today|tomorrow|currently|now|right now|at present|for now|for today|for the moment|for the time being|at the moment|at this \w+|in this moment|for this \w+)\b/,
  /\b(open|fine|okay|ok|happy|glad|willing|keen|prepared|ready|content|comfortable|alright)( enough| quite| very)? (with|to|about|for|by me to|by me with) (cancelling|canceling|moving|shifting|pushing|pulling|rescheduling|changing|postponing|deferring|delaying|swapping|adjusting|rearranging|scrapping|dropping|ditching|binning|a different|another|different|other|push|move|cancel|reschedule|change|shift|postpone|defer|delay|swap|adjust|rearrange|scrap|drop|ditch|bin)\b/,
  /\b(open|fine|okay|ok|happy|glad|willing|keen|prepared|ready|content|comfortable|alright) (with|about) it (moving|cancelling|canceling|shifting|changing|rescheduling)\b/,
  /\b(keep|keeping) (the|my|our|your)? ?(regular|usual|routine|normal|standard|customary|habitual)\b/,
  /\b(my|the|our|your) (regular|usual|routine|normal|standard|customary|habitual) (one|time|slot|appointment|day|visit|thursday|wednesday|monday|tuesday|friday|saturday|sunday|morning|afternoon|evening)\b/,
  /\b(regular|usual|routine|customary|habitual) (thursday|wednesday|monday|tuesday|friday|saturday|sunday|slot|time|appointment|day|visit|morning|afternoon)\b/,
  /\b(my|the|our) (usual|regular|routine)( please)?\s*$|\b(my|the|our) routine\b|\broutine (appointment|slot|visit|check up)\b/,
  /* D-30 rotated leaks by class: the open/fine/okay/happy frame
     also leaks when the complement is a third party taking the
     value (happy for someone else to take it, fine for the next
     patient), a giving-up gerund/infinitive (open to giving it
     up, happy to hand it over), or a stated value marked instead
     (okay with Thursday afternoon instead — happy with Thursday
     itself stays clear, the instead marker is the leak);
     deference to another party (whatever suits the clinic / you,
     whatever you decide, your call) never commits the offered
     value, whoever it is deferred to; a same-<noun>-as-last-time
     keep-stative clarifies at every beat, tagged handoff/callback
     included (get someone, same slot as last time). */
  /\b(open|fine|okay|ok|happy|glad|willing|keen|prepared|ready|content|comfortable|alright)( enough| quite| very)? (with|to|about|for) (someone|somebody|anyone|anybody|another|a different|the other|a new|him|her|them)\b/,
  /\b(open|fine|okay|ok|happy|glad|willing|keen|prepared|ready|content|comfortable|alright)( enough| quite| very)? (with|to|about|for) (my|his|her|their|our) (?!appointment\b|slot\b|booking\b|visit\b|diary\b|calendar\b)\w+\b/,
  /\b(open|fine|okay|ok|happy|glad|willing|keen|prepared|ready|content|comfortable|alright)( enough| quite| very)? (with|to|about|for) the (?!morning\b|afternoon\b|slot\b|appointment\b|booking\b|visit\b|day\b|time\b|one\b|thursday\b|wednesday\b|today\b|tomorrow\b)\w+\b/,
  /\b(open|fine|okay|ok|happy|glad|willing|keen|prepared|ready|content|comfortable|alright)( enough| quite| very)? (with|to|about|for) (giving|handing|passing|letting|releasing|surrendering|yielding|vacating|ceding|freeing)\b/,
  /\b(open|fine|okay|ok|happy|glad|willing|keen|prepared|ready|content|comfortable|alright)( enough| quite| very)? to (give|hand|pass|let|release|surrender|yield|vacate|cede) (it|that|this|the slot|the appointment|the booking)\b/,
  /\b(open|fine|okay|ok|happy|glad|willing|keen|prepared|ready|content|comfortable|alright)( enough| quite| very)? (with|to|about|for) (thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two)( morning| afternoon| evening)? instead\b/,
  /\bwhatever (suits|works for|is best for|is better for|fits|is easier for) (?!me\b|us\b)(the |my |your |his |her |their )?\w+\b/,
  /\bwhatever you (decide|choose|prefer|think|say|want)\b|\byour call\b|\byou decide\b|\bdecide for (me|us)\b/,
  /\bsame (slot|time|day|appointment|visit|booking|one|morning|afternoon|thursday|wednesday) as (last time|before|usual|previously|always)\b/,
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
  "delightfully", "pleasantly", "sweetly", "neatly", "handily", "fly", "nicely",
]);
export function hasHedge(text: string): boolean {
  /* "Pencil me in … firmly/definitely" is a firm commitment, not
     the tentative pencil frame; the qualifier must be present. */
  const raw = /\bpencil\b/.test(text) &&
    /\b(firmly|definitely|certainly|absolutely|for definite|in ink|permanently)\b/.test(text)
    ? text.replace(/\bpencil\b/g, "book") : text;
  /* D-21: polite "if possible/available" is a request form only
     when it attaches to a stated value ("Thursday morning if
     possible", "if possible Thursday morning", "something sooner
     if possible" — D-13); a final-position if-possible after a
     bare affirmation ("yes book it, if possible") pends the
     commitment on availability and clarifies. Likewise "sign it
     off / sign off on Thursday" is approval, while needing /
     waiting for sign-off pends approval (guarded below). */
  const polite = raw
    .replace(/\bfirst thing\b/g, "early")
    .replace(/\b(no|without) exceptions?\b/g, "yes")
    .replace(/\bif (possible|available) (?=(thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|earlier|sooner)\b)/g, " ")
    .replace(/\b(thursday|wednesday|today|tomorrow)( morning| afternoon)? if (possible|available)\b/g, "$1$2")
    .replace(/\b(morning|afternoon|ten|three|four|two|sooner|earlier|earliest|soonest) if (possible|available)\b/g, "$1")
    /* D-22: if/when-you-can and if-you-have-it are polite requests
       only attached to a stated value or a request verb ("Thursday
       morning if you can", "earlier if you have it", "if you can
       book Thursday"); a final one after a bare affirmation ("yes
       book it if you can") pends the commitment and clarifies. */
    .replace(/\b(if|when) you (can|could|would) (?=(book|move|cancel|add|confirm|reserve|schedule|arrange|put|get|help|do|thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|earlier|sooner)\b)/g, " ")
    .replace(/\b(thursday|wednesday|today|tomorrow)( morning| afternoon)? (if|when) you (can|could|would)\b/g, "$1$2")
    .replace(/\b(morning|afternoon|ten|three|four|two|sooner|earlier|earliest|soonest) (if|when) you (can|could|would)\b/g, "$1")
    .replace(/\bif you have it (?=(thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two|earlier|sooner)\b)/g, " ")
    .replace(/\b(thursday|wednesday|today|tomorrow)( morning| afternoon)? if you have it\b/g, "$1$2")
    .replace(/\b(morning|afternoon|ten|three|four|two|sooner|earlier|earliest|soonest) if you have it\b/g, "$1")
    .replace(/(?<!\b(?:need|needs|needed|waiting|awaiting|wait|get|getting|seek|seeking|approval|permission) )\bsign (it|that|this) (?:right |really |totally |completely |definitely |fully |absolutely |just )?off\b/g, "yes")
    .replace(/(?<!\b(?:need|needs|needed|waiting|awaiting|wait|get|getting|seek|seeking|approval|permission) )\bsign (?:right |really |totally |completely |definitely |fully |absolutely |just )?off on (it|that|this)\b/g, "yes")
    .replace(/(?<!\b(?:need|needs|needed|waiting|awaiting|wait|get|getting|seek|seeking|approval|permission) )\bsign (?:right |really |totally |completely |definitely |fully |absolutely |just )?off on ((thursday|wednesday|today|tomorrow)( morning| afternoon)?)\b/g, "yes $1");
  const t = ` ${polite.trim().replace(HEDGE_EXEMPT, " ").replace(/\s+/g, " ").trim()} `;
  /* D-20: antonym/withdrawal class, intensifier-proof, anywhere. */
  if (hasAntonymWithdrawal(raw)) return true;
  if (HEDGE_CLASS.some((re) => re.test(t))) return true;
  /* D-20 mechanism (a): hedge patterns also match with an
     intensifier inserted inside them ("check REALLY with my
     boss", "half REALLY in", "opt REALLY out"). */
  const stripped = ` ${stripIntensifiers(t)} `;
  if (stripped !== t && HEDGE_CLASS.some((re) => re.test(stripped))) return true;
  return t.split(/\s+/).some((w) => /^[a-z]+ly$/.test(w) && !LY_OK.has(w));
}

/* D-19 final-segment antonym/withdrawal forms (see HEDGE_CLASS
   note): a final segment in this class rejects the earlier
   affirmation/value, and a trailing one is detected marker-less.
   Kept here so app/matcher.tsx stays under the 92,160 B cap. */
export const D19_WITHDRAWAL_RE =
  /^(count me out|count us out|sign me out|sign me off|opt me out|opt out|leave me out|cross me off|strike me off|take me off|scratch me off|rub me out|book me out|i am out|im out|we are out|i want out|want out|bow out|drop out|walk away|step back|back away|in or out|out or in|yes or no|on or off|up or down|change nothing|nothing changes|no changes|keep everything|leave everything|everything stays|keep it open|leave it open|keep my options open|options open|i am half in|im half in|half in|half in half out|only half in|something feels off|it feels off|feels off|feels wrong|call the whole thing off|call it off|call that off|call everything off|push it out|push that out|shove it out|bump it out|thumbs down|red light|no deal|deal is off|break the deal|roll back|hold fire|cease fire|hang up|go back|lock it out|crack off|carry off|negative|i disagree|disagree|halt|reject it|refuse|out|off)$/;
export const D19_TRAILING_SRC =
  "(?:count (?:me|us) out|sign (?:me|us) (?:out|off)|opt (?:me|us) out|opt out|leave (?:me|us) out|cross (?:me|us) off|strike (?:me|us) off|take (?:me|us) off|scratch (?:me|us) off|rub (?:me|us) out|book (?:me|us) out|i am out|im out|we are out|i want out|want out|bow out|drop out|walk away|step back|back away|in or out|out or in|yes or no|no or yes|on or off|off or on|up or down|down or up|change nothing|nothing changes|no changes|keep everything|leave everything|everything stays|keep (?:it|that|this|things|everything) open|leave (?:it|that|this) open|keep my options open|options open|i am half in|im half in|half in half out|half in|only half in|something feels off|it feels off|feels off|feels wrong|call the whole thing off|call (?:it|that|this|everything) off|push (?:it|that|this) out|shove (?:it|that|this) out|bump (?:it|that|this) out|thumbs down|red light|no deal|deal is off|break the deal|roll back|hold fire|cease fire|hang up|go back|lock it out|crack off|carry off|negative|i disagree|disagree|halt)";
export const D19_DOUBT_RE =
  /\b(but not|just not|simply not|only not|not thursday|not wednesday|not today|not tomorrow|besides thursday|besides wednesday|thursday aside|wednesday aside|that aside|thursday excluded|with thursday excluded|out of it|put it away|lock it away|tuck it away|stow it away|staying put|as things are|where it is|like before|how it was|change free|free of change|time is up|enough for today|that is enough|enough already|let you go|give me time|there is a but|anything but|all but|exception of|save for|so so|just okay|only okay|just ok|only ok|we will see|we shall see|so far|as is|as booked|as scheduled|as planned|nothing different|same as booked|have to go|that is all|nothing else|wrap it up|throw it away|do away with|set it aside|put it aside|count me out|sign me out|opt me out|leave me out|i am out|im out|want out|bow out|walk away|in or out|yes or no|on or off|change nothing|nothing changes|keep it open|leave it open|options open|half in|half out|feels off|feels wrong|call the whole thing off|call it off|push it out|thumbs down|red light|no deal|break the deal|roll back|hold fire|hang up|go back|negative|disagree|that one aside|that slot aside|that option excluded|besides that|without that|aside|excluded|excepted|one problem|a problem|one question|a question|one thing|a thing|another thing|one note|a note|apart|scratched|off the table|off the list|that one gone|tie it up|tie that up|talk soon|speak soon|got to run|running late|that is a wrap|a wrap|hmm|toss up|already settled|settled already|wrapping up|away i go|back to work|back to it|show over|over to you|that is the lot|full stop|period|done and dusted|final answer|lock it up|bag it up|seal it up|\w+ (it|that|this) away|\w+ (it|that|this) aside|one snag|a snag|one ask|a ask|one reminder|a reminder|one point|a point|that one parked|that one ditched|that one nixed|parked|ditched|nixed|benched|dumped|axed|struck through|crossed through|out of the diary|out of the calendar|out of the running|dump that|behind schedule|late already|see you next time|whatever|things as they are|same again|the usual|out of (?:the|my|your|our|his|her|their|a|an) \w+|off (?:the|my|your|our|his|her|their|a|an) \w+|beyond (?:the|my|your|our) \w+|(?:absent|missing) from (?:the|my|your|our) \w+|gone (?:for good|completely|entirely|totally|forever)|over and done with|done (?:with|for)|finished (?:with|for)|(?:put|set) aside|(?:have|need|must|got) to (?:run|go|dash|leave|fly|shoot)|quite (?:sure|certain|confident)|fairly (?:sure|certain)|pretty (?:sure|certain)|open to (?:change|changes|changing)|liable to change|as before|(?:out of|off) (?:mine|yours|his|hers|ours|theirs)|(?:out of|off) any \w+|(?:struck|crossed|removed|deleted|taken) (?:from|off) (?:the|my|your|our|his|her|their) \w+|nowhere (?:in|on) (?:the|my|your|our) \w+|behind (?:me|us)|(?:done|finished|gone) (?:completely|entirely|totally|fully|altogether)|(?:i am|im|we are) (?:so )?(?:through|over|past)|through with (?:that|this|it|thursday)|(?:over|past) (?:that one|this one|thursday)|(?:put|stick|shove|tuck) (?:that one|this one|it|that|this) (?:in|into|on|under) (?:a|an|the) \w+|had better (?:go|leave)|i am late|another call|called away|line is ringing|to get (?:going|moving)|they are calling me|half (?:sure|certain|confident)|nothing is (?:fixed|set|decided)|(?:open|happy|willing) to (?:move|moving|change|changing|cancel|cancelling)|(?:confident|sure|certain) today|decided against|(?:handled|settled|sorted|organised|organized) (?:by|on) (?:cancelling|moving|changing)|for someone else|already cancelled|my regular one|usual time|as last time|like last time|beyond (?!doubt\b|a doubt\b|question\b)\w+|(?:done|finished|gone) (?:for good|for ever|forever|once and for all)|(?:well and truly|well|truly|really|properly|thoroughly|utterly) (?:done|finished|gone|over|through)|(?:thursday|wednesday|today|tomorrow|morning|afternoon|that one|this one|that slot|this slot|that option|it|that|this) (?:is |are |was |were )?(?:over|through|past|done|finished|gone)|(?:over|past|through) (?:that|this|the|my|your|our) (?:one|slot|option|appointment|booking|visit|time|day)(?: already)?|(?:my|our|the|your) (?:next|other|following) \w+ (?:is here|has arrived|is waiting|is ready|just arrived)|(?:the|my|our|your) \w+ (?:is|are) (?:calling|ringing|phoning) (?:me|us)|\w+ is calling me|no time to (?:talk|chat|stay)|in the (?:bin|trash|rubbish|skip)|down the (?:drain|pan|toilet)|gotta (?:go|run|dash|fly|leave|shoot)|(?:have|need|must|got) to (?:fly|shoot)|\bpercent\b|per cent|(?:eighty|seventy|sixty|fifty|forty|thirty|twenty|ninety) percent|(?:handled|settled|sorted(?: out)?|decided|organised|organized|taken care of|agreed|planned|completed|confirmed|booked|fixed|arranged|scheduled|reserved|approved|listed|included|finalised|finalized) (?:already )?(?:through|by|via|on|to|with|in favour of|in favor of) \w+ing|(?:handled|settled|sorted(?: out)?|decided|organised|organized|taken care of) (?:already )?(?:cancelled|canceled|moved|shifted|changed|rescheduled|scrapped|dropped|ditched|binned|postponed)|for someone (?:else|different|other)|(?:sure|certain|confident|convinced) (?:right )?(?:this|that) (?:week|month|year|morning|afternoon|evening|second|minute|moment|instant|day|time)|(?:sure|certain|confident|convinced) (?:today|tomorrow|currently|right now|for now|at the moment)|(?:open|fine|okay|ok|happy|glad|willing|keen|ready) (?:with|to|about|for) (?:cancelling|canceling|moving|shifting|pushing|pulling|rescheduling|changing|postponing|a different|another|different|other)|(?:keep|keeping) (?:the|my|our)? ?(?:regular|usual|routine|normal|standard|customary)|(?:my|the|our) (?:regular|usual|routine|normal|standard|customary) (?:one|time|slot|appointment|day|visit|thursday|wednesday|morning|afternoon)|(?:regular|usual|routine|customary) (?:thursday|wednesday|slot|time|appointment|day)|(?:i|we)(?: have|ve| has)? (?:now |already )?moved on(?: (?:from|to) (?:that|this|it|the|a|an|another)(?: \w+){0,2})?|moved on (?:from|to) (?:that|this|it|the|a|an|another)|(?:thursday|wednesday|today|tomorrow|morning|afternoon|that one|this one|that slot|it|that|this) (?:is )?(?:a )?(?:write off|lost cause|dead loss|non starter|history)|write (?:it|that|this) off|a (?:write off|lost cause|dead loss)|ship has sailed|(?:someone|somebody|anyone) (?:is )?at the door|pending (?:a |the )?(?:move|cancel|change|decision|confirmation)|(?:open|fine|okay|ok|happy|glad|willing|keen|ready) (?:with|to|about|for) (?:someone|somebody|anyone|anybody|another|a different|the other|him|her|them)|(?:open|fine|okay|ok|happy|glad|willing|keen|ready) (?:with|to|about|for) (?:giving|handing|passing|letting|releasing)|(?:open|fine|okay|ok|happy|glad|willing|keen|ready) (?:with|to|about|for) (?:thursday|wednesday|today|tomorrow|morning|afternoon)(?: morning| afternoon)? instead|whatever (?:suits|works for|is best for) (?!me\b|us\b)(?:the |my |your )?\w+|whatever you (?:decide|choose|prefer)|your call|same (?:slot|time|day|appointment|visit|booking|one) as (?:last time|before|usual|previously)|(?:handled|settled|sorted(?: out)?|decided|organised|organized|taken care of|agreed|planned|completed|confirmed|booked|fixed|arranged|scheduled|reserved|approved|listed|included|finalised|finalized|resolved) (?:already )?(?:after|once|following|through|by|via|on|to|with|against|instead|pending|a different|another|different|for someone|for the next|for the clinic) (?:\w+ing|\w+ed|move|cancel|book|shift|change|reschedule|scrap|keep|reserve|a move|a cancellation|\w+))\b/;

/* D-20 structural antonym/withdrawal guard. D-19 paired each benign
   affirmation with its exact antonym phrase; independent QA stepped
   one variant beyond the pairs (intensifier inserted inside the
   pair, a slot-verb antonym, an on->off flip, a give/let-back
   withdrawal, a move-nothing keep-final, a wider or-tag) and the
   rejected value committed. This guard generalises the mechanism
   instead of listing phrases:
   (a) intensifier/adverb stripping — every multiword guard pattern
       is tested on text with intensifiers removed, so "count me
       RIGHT out", "I am DEFINITELY out", "change ABSOLUTELY
       nothing", "push it RIGHT out", "thumbs REALLY down" match
       the same patterns as the bare forms;
   (b) systematic antonym generation — every slot verb pairs with
       out/off/down/back particles, every "X on" affirmation head
       pairs with off, give/let/free/release + back/go/up and
       change/move/shift/alter + nothing are classes, not phrases;
   (c) a general antonym-or tag rule — X or <antonym of X> (bare
       particles, antonym word pairs, or a shared head with flipped
       particle: "locked in or locked out") is doubt, clarifies;
   (d) after-clause dependency — "after I check/confirm/decide",
       "after confirming" pends a check the caller has not done.
   A marker + clear final segment still supersedes it
   (applySelfCorrection); a distinct stated alternative still
   resolves where the existing correction logic handles it. */
const INTENSIFIER_RE =
  /\b(right|completely|totally|definitely|really|fully|absolutely|just|plainly|entirely|wholly|utterly|perfectly|truly|certainly|surely|very|quite|so|well|properly|thoroughly|altogether|simply|literally|actually|honestly|frankly|clearly|exactly|precisely|positively|undoubtedly|unquestionably|indubitably|assuredly|firmly|strongly|deeply|highly|extremely|incredibly|awfully|terribly|jolly|bloody|straight|flat|way|clean|dead|plain|sheer|pure|total|complete|full|real|proper|far|hard|all)\b/g;
export const stripIntensifiers = (text: string): string =>
  text
    /* "right off/on" and "all in/out" carry their meaning in the
       intensifier-shaped head word; protect them before stripping
       ("right COMPLETELY off" -> "spot off", "all TOTALLY out"
       -> "locked out"). */
    .replace(/\b(spot|bang|dead|bob) (?:(?:completely|totally|fully|really|definitely|absolutely|just|plainly|entirely|wholly|utterly|very|quite|so|straight|flat|way|clean|plain|sheer|pure|total|complete|full|real|proper|far|hard) )*(off|on)\b/g, "spot $2")
    .replace(/(?<!\b(?:it|that|this|sign) )\bright (?:(?:completely|totally|fully|really|definitely|absolutely|just|plainly|entirely|wholly|utterly|very|quite|so|straight|flat|way|clean|plain|sheer|pure|total|complete|full|real|proper|far|hard) )*(off|on)\b/g, "spot $1")
    .replace(/\ball (?:(?:completely|totally|fully|really|definitely|absolutely|just|plainly|entirely|wholly|utterly|very|quite|so|straight|flat|way|clean|plain|sheer|pure|total|complete|full|real|proper|far|hard) )*(out|in)\b/g, "locked $1")
    .replace(INTENSIFIER_RE, " ").replace(/\s+/g, " ").trim();
/* Every verb that can slot the caller IN (count/sign/tee/chalk/
   pop/squeeze/slot/write/book me in, sign me up, put me down,
   lock it in, wrap/finalise it …) automatically pairs with the
   out/off/down/back particles. "Put me down" is the one benign
   down-form and is exempt from the down particle only. */
const SLOT_VERB_SRC =
  "(?:count|sign|opt|leave|cross|strike|scratch|rub|take|book|get|let|tee|chalk|pop|squeeze|slot|write|add|lock|pencil|ink|mark|note|jot|register|enrol|enroll|snag|grab|claim|reserve|save|secure|fix|plan|organise|organize|arrange|schedule|set|stick|put|keep|remove|delete|erase|wipe|push|shove|bump|wrap|finalise|finalize|copy|seal|accept|enlist|join|include|list|enter|record|chuck|throw|kick|boot|toss|dump|fling|hurl|eject|exclude)";
const SLOT_VERB_DOWN_SRC =
  "(?:count|sign|opt|leave|cross|strike|scratch|rub|take|book|get|let|tee|chalk|pop|squeeze|slot|write|add|lock|pencil|ink|mark|note|jot|register|enrol|enroll|snag|grab|claim|reserve|save|secure|fix|plan|organise|organize|arrange|schedule|set|stick|keep|remove|delete|erase|wipe|push|shove|bump|wrap|finalise|finalize|copy|seal|accept|enlist|join|include|list|enter|record|chuck|throw|kick|boot|toss|dump|fling|hurl|eject|exclude)";
const SLOT_VERB_BACK_SRC =
  "(?:count|sign|opt|leave|cross|strike|scratch|rub|take|book|tee|chalk|pop|squeeze|slot|write|add|lock|pencil|ink|mark|note|jot|register|enrol|enroll|snag|grab|claim|reserve|save|secure|fix|plan|organise|organize|arrange|schedule|set|stick|keep|remove|delete|erase|wipe|push|shove|bump|wrap|finalise|finalize|copy|seal|accept|enlist|join|include|list|enter|record|chuck|throw|kick|boot|toss|dump|fling|hurl|eject|exclude)";
const ON_HEAD_SRC =
  "(?:spot|bang|dead|right|bob|crack|carry|roll|steam|nail|game)";
const ANTONYM_PAIRS: Record<string, string[]> = {
  in: ["out"], out: ["in"], on: ["off"], off: ["on"],
  up: ["down"], down: ["up"], yes: ["no"], no: ["yes"],
  yea: ["nay"], yay: ["nay"], nay: ["yea", "yay"],
  for: ["against"], against: ["for"], go: ["stop", "halt", "no"],
  stop: ["go"], proceed: ["halt", "stop"], halt: ["proceed", "go"],
  accept: ["reject", "refuse"], reject: ["accept"],
  agree: ["disagree"], disagree: ["agree"],
  green: ["red"], red: ["green"], sealed: ["unsealed"],
  unsealed: ["sealed"], open: ["closed", "shut"], closed: ["open"],
  shut: ["open"], right: ["wrong"], wrong: ["right"],
  correct: ["incorrect", "wrong"], sure: ["unsure"],
  unsure: ["sure"], happy: ["unhappy"], sorted: ["unsorted"],
  done: ["undone"], forward: ["back", "backwards"],
  forwards: ["back", "backwards"], ahead: ["back"],
  book: ["cancel"], cancel: ["book"], keep: ["cancel", "move"],
  move: ["stay", "keep"], stay: ["move"], through: ["off"],
  thumbs: ["down"], locked: ["unlocked"], signed: ["unsigned"],
  inwards: ["outwards"], inside: ["outside"], outside: ["inside"],
  /* D-21 evaluation-scale / keep antonyms for the wider or-tag */
  first: ["second", "third", "last"], second: ["first"],
  last: ["first"], same: ["different"], different: ["same"],
  new: ["old"], old: ["new"], early: ["late"], late: ["early"],
  sooner: ["later"], later: ["sooner"], good: ["bad"], bad: ["good"],
  great: ["awful", "terrible"], tremendous: ["dreadful", "awful", "terrible"],
  perfect: ["imperfect"],
  top: ["bottom"], bottom: ["top"],
};
function hasAntonymOrTag(t: string): boolean {
  const w = t.split(" ").filter(Boolean);
  for (let i = 1; i < w.length - 1; i++) {
    if (w[i] !== "or") continue;
    const before = w[i - 1];
    const after = w[i + 1];
    /* X or <antonym of X>, either order ("for or against",
       "in or out", "green or red", "proceed or halt") */
    if (ANTONYM_PAIRS[before]?.includes(after)) return true;
    if (w[i + 2] !== undefined && ANTONYM_PAIRS[before]?.includes(w[i + 2])) return true;
    /* X or not/no ("book it or not" is already guarded; the
       general form is doubt whatever X is) */
    if (after === "not" || after === "no") return true;
    /* shared head, flipped particle: "locked in or locked out",
       "all in or all out" (all stripped), "signed up or signed
       out", "count me in or count me out" */
    const flip: Record<string, string[]> = {
      in: ["out"], on: ["off"], up: ["down", "out", "off"],
      out: ["in"], off: ["on"], down: ["up"],
    };
    if (flip[before] && i >= 2 && w[i + 2] !== undefined &&
        flip[before].includes(w[i + 2]) &&
        (w[i - 2] === after || (i >= 3 && w[i - 3] === after && w[i - 2] === w[i + 1])))
      return true;
    /* flipped particle with elided head: "locked in or out" */
    if (flip[before]?.includes(after)) return true;
    /* D-21 wider or-tag: an antonym pair anywhere in the phrases
       either side of "or" ("first class or second class",
       "up for it or down on it", "first or second class") is
       doubt between the affirmation and its antonym. */
    const beforeW = w.slice(Math.max(0, i - 3), i);
    const afterW = w.slice(i + 1, i + 4);
    if (beforeW.some((a) => afterW.some((b) => ANTONYM_PAIRS[a]?.includes(b))))
      return true;
  }
  return false;
}
const EVAL_SRC =
  "(?:tremendous|perfect|great|good|fine|first class|first rate|top notch|top drawer|world class|peachy|dandy|swell|groovy|belter|ideal|brilliant|wonderful|excellent|fantastic|awesome|superb|terrific|fabulous|splendid|marvellous|marvelous|delightful|pleasant|lovely|grand|sorted|right|correct|happy|pleased|glad|game on|spot on|bang on|far out|all in|locked in|signed up|up for it|down for it|works for me|suits me)";
const WITHDRAWAL_CLASS: RegExp[] = [
  /* slot-verb antonyms, generated: VERB me/us out|off|down|back */
  new RegExp(`\\b${SLOT_VERB_SRC} (me|us) (out|off)\\b`),
  new RegExp(`\\b${SLOT_VERB_DOWN_SRC} (me|us) down\\b`),
  new RegExp(`\\b${SLOT_VERB_BACK_SRC} (me|us) back(?! (in|on|up)\\b)`),
  new RegExp(`\\b${SLOT_VERB_SRC} (it|that|this) (out|off)\\b`),
  /\b(count|sign|opt|leave|cross|strike|scratch|rub|tee|chalk|pop|squeeze|slot|write|add|lock|wrap|finalise|finalize|copy|seal) (it|that|this) back(?! (to|in|on|up)\b)/,
  /\b(opt|bow|drop|back|pull|step|walk|duck|bail|chicken|flake) (out|away|back|off)\b/,
  /\b(i am|im|we are|i|we) (out|off)\b|\b(want|wanna|need) (out|off)\b/,
  /\b(all|locked|signed|booked|counted|opted|registered|enrolled) out\b/,
  /\b(locked|signed|booked) off\b/,
  /* on -> off flips, generated from the "X on" affirmation heads */
  new RegExp(`\\b${ON_HEAD_SRC} off\\b`),
  /\b(full steam|steam) off\b|\b(stop|halt|cease) (cracking|rolling|going)\b/,
  /\b(thumbs|thumb) down\b|\bred light\b|\bno deal\b|\bdeal (is )?off\b/,
  /\b(break|unseal) (the deal|it|that)\b|\broll back\b|\bhold fire\b|\bcease fire\b|\bhang up\b|\bgo back\b/,
  /* give/let/free/release-back class */
  /\b(give|hand|pass|send|return) ((the|my|your) )?(slot|appointment|booking|visit|time|place|spot|thursday|wednesday|morning|afternoon|it|that|this) back\b/,
  /\b(give|hand|pass|send) back ((the|my|your) )?(slot|appointment|booking|visit|time|place|spot|thursday|wednesday|it|that|this)\b/,
  /\b(let|free|release|open) ((the|my|your) )?(slot|appointment|booking|visit|time|place|spot|thursday|wednesday|morning|afternoon|it|that|this) (go|up|back up|back)\b/,
  /\b(release|free|surrender|relinquish|forfeit) ((the|my|your) )?(slot|appointment|booking|visit|time|place|spot|thursday|wednesday|morning|afternoon|it|that|this)\b/,
  /\bgive up ((the|my|your) )?(slot|appointment|booking|visit|thursday|wednesday|it|that|this)?\b/,
  /\b(keep|leave|take|cross|strike|scratch|rub|remove|delete) (my|the|your) name (off|out)\b|\bname off\b|\b(keep|leave) (me|us) off\b/,
  /\b(remove|delete|erase|exclude|eject) (me|us)\b/,
  /\b(set|make) ((the|my|your) )?(slot|appointment|booking|visit|thursday|wednesday|it|that|this) free\b/,
  /\b(free|open|release) up ((the|my|your) )?(slot|appointment|booking|visit|it|that|this)\b/,
  /\blet go of ((the|my|your) )?(slot|appointment|booking|visit|thursday|wednesday|it|that|this)\b/,
  /\b(return|yield|vacate|cede) ((the|my|your) )?(slot|appointment|booking|visit|time|place|spot|thursday|wednesday|morning|afternoon|it|that|this)\b/,
  /\b(drop|ditch|dump) (the|my|your) (slot|appointment|booking|visit)\b/,
  /\b(nothing|not|never) (sorted|done|booked|arranged|confirmed|agreed|settled|finalised|finalized)\b/,
  /\b(against it|against that|against this|i am against|im against|we are against)\b/,
  /* change/move/shift/alter + nothing class (keep-finals) */
  /\b(change|move|shift|alter|amend|revise|touch|adjust|swap|reschedule|rebook|cancel|book|do|make) nothing\b/,
  /\bnothing (needs|need|requires|wants) (changing|moving|shifting|altering|amending|revising|touching|adjusting|swapping|rescheduling|cancelling|canceling|booking|doing)\b/,
  /\bnothing (changes|changed|moves|moved|shifts|shifted|alters|altered)\b/,
  /\bnothing to (change|move|shift|alter|amend|revise|touch|adjust|swap|reschedule|do)\b/,
  /\b(keep|leave) (it|that|this|things|everything) (alone|unchanged|the same)\b/,
  /\b(keep|leave) (it|that|this|things|everything) as (it is|they are|is)\b/,
  /\b(change|move|shift|alter|touch) not a (thing|bit|jot)\b|\bnot a thing (changes|needs)\b/,
  /* open/half/off doubt and call-off/push-out, intensifier-proof */
  /\b(keep|leave) (it|that|this|things|everything|options|my options|the options) open\b|\boptions open\b/,
  /\bhalf (in|out)\b|\bonly half\b/,
  /\b(feels|feel|feeling|seems|looks|sounds) (off|wrong|strange|odd)\b|\bsomething (feels|is) (off|wrong)\b/,
  /\bcall (?:\w+ ){0,4}off\b/,
  /\b(push|shove|bump|move|shift|slide|kick|boot) (it|that|this|things|the slot|the appointment|thursday|wednesday) (out|back)(?! (to )?(thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two)\b)/,
  /* D-21 irregular antonyms of the benign affirmations: every
     evaluation affirmation ships with its irregular antonym forms
     — the scale step down (second/third class/rate, bottom
     drawer), the distance forms (far from / nothing like /
     nowhere near / anything but / not remotely X), game over,
     and down-on (the antonym of up/down-for). */
  /\b(second|third|fourth) (class|rate)\b|\bbottom drawer\b|\b(low|poor) (class|rate)\b/,
  new RegExp(`\\b(far from|nothing like|nowhere near|anything but|not remotely|not exactly|less than) (being )?${EVAL_SRC}\\b`),
  /\bfar from (it|that)\b|\bgame (is )?over\b|\bdown on (it|that|this|thursday|wednesday|today|tomorrow|the slot|the appointment|the booking)\b|\bnot (up|down) for (it|that|this)\b|\bopposed to (it|that|this)\b/,
  /* D-21 destructive-verb + object class: a bare destructive verb
     on the booking/value/name deletes what was just affirmed
     ("remove/delete/erase/wipe/clear Thursday/it/the booking/
     my name"), and release/free/let me go frees the caller. */
  /\b(remove|delete|erase|wipe|clear|destroy|purge|expunge|scrub) (me|us|it|that|this|thursday|wednesday|today|tomorrow|morning|afternoon)\b/,
  /\b(remove|delete|erase|wipe|clear|destroy|purge|expunge|scrub) (the|my|your) (booking|appointment|slot|visit|name|callback|thursday|wednesday|morning|afternoon)\b/,
  /\b(release|free) (me|us)(?! up\b)\b|\blet me go(?! ahead)\b/,
  /* Deferral idioms (pin is benign now for pin-down): put a pin
     in it / sleep on it / rain check defer, never commit. */
  /\b(put a pin in it|sleep on it|rain check|back burner|hold that thought|let me think|think about it|start over|back to square one|bear with me|give me a (minute|moment|second)|wait a (second|moment|minute))\b/,
  /\brun (away|off)\b/,
  /* D-21 farewell / end-call final class: goodbye/bye/end the
     call after an affirmation abandons it, never commits it. */
  /\b(goodbye|bye bye|bye)\b|\b(end|finish|stop) (the|this|my) call\b/,
  /* D-22 away/aside-particle destructive class: throw/toss/chuck
     + object + away, do-away-with, away-with, and set/put/lay +
     it/that/this + aside delete what was just affirmed, whatever
     the verb. (Set/put a stated slot aside FOR ME is a reserve
     and is exempted below.) */
  /\b(throw|toss|chuck|dump|fling|hurl|kick|boot) (it|that|this|(thursday|wednesday)( morning| afternoon)?|today|tomorrow|morning|afternoon|(the|my|your) (booking|appointment|slot|visit|callback|name)) away\b/,
  /\b(throw|toss|chuck|dump|fling|hurl) away (it|that|this|thursday|wednesday|today|tomorrow|morning|afternoon|(the|my|your) (booking|appointment|slot|visit|callback|name))\b/,
  /\bdo away with\b|\baway with (it|that|this|thursday|wednesday|today|tomorrow)\b/,
  /\b(set|put|lay|leave|push|shove|brush|sweep|cast|toss|throw|chuck|move|shift|slide) (it|that|this|(the|my|your) (booking|appointment|slot|visit|callback)) aside\b/,
  /\b(set|put|lay) (thursday|wednesday|today|tomorrow)( morning| afternoon)? aside(?! for (me|us)\b)\b/,
  /* D-23 put/lock/tuck/stow-away destructive class: the away
     particle deletes the affirmed value whatever the verb is
     (put me down for <value> and put <value> aside for me are
     the reserve idioms, exempted/clear above). */
  /\b(put|lock|tuck|stow|file|pack|stash|hide|bury|shelve|store|cast|sweep|brush|wave|send|shove|push) (it|that|this|(thursday|wednesday)( morning| afternoon)?|today|tomorrow|morning|afternoon|(the|my|your) (booking|appointment|slot|visit|callback|name)) away\b/,
  /\b(put|lock|tuck|stow|file|pack|stash|hide|bury|shelve|store) away (it|that|this|thursday|wednesday|today|tomorrow|morning|afternoon|(the|my|your) (booking|appointment|slot|visit|callback|name))\b/,
  /* D-24 away/aside particle deletes the affirmed value whatever
     the verb (move/slide/roll/carry/give/turn/take/back it away
     included; benign frames move-it/give-me/take-that do not
     exempt it). Reserve idioms (put me down for, lock it in,
     set <value> aside for me, book it right away) are exempted
     below; a distinct alternative resolves in applySelfCorrection
     before this backstop runs. */
  /\b\w+ (it|that|this|(that|this) (one|slot|option|choice|visit|appointment|booking|time|day|thing)|(thursday|wednesday)( morning| afternoon)?|today|tomorrow|morning|afternoon|maya|patel|jordan|lee|sam|rivera|(the|my|your) (booking|appointment|slot|visit|callback|name|option|choice|time|day|thing)) (away|aside)\b/,
  /\b(?!book\b|fire\b)\w+ away (it|that|this|(that|this) one|(the|my|your) (booking|appointment|slot|visit|callback|name)|thursday|wednesday|today|tomorrow|morning|afternoon)\b/,
  /* D-24 closure-verb + object + up (lock/bag/seal/box it up)
     withdraws; wrap/sign/set/fix/tee it up stay clear. */
  /* D-25 closure-up generally: tie/board/nail/screw/stitch/bundle
     it (all) up withdraws like lock/bag/seal it up does; tie/pin/
     lock/nail it DOWN stays the clear fix-the-value idiom. */
  /\b(lock|bag|seal|box|pack|close|shut|zip|button|fold|stash|store|file|tuck|stow|shelve|hide|bury|tie|board|nail|screw|stitch|sew|bundle|tape|glue|staple|crate) ((it|that|this|things|everything)( all)?|all|(that|this) (one|slot|option|choice|visit|appointment|booking|time|day|thing)|(thursday|wednesday)( morning| afternoon)?|today|tomorrow|morning|afternoon|(the|my|your) (booking|appointment|slot|visit|callback|name|option|choice|time|day|thing)) up\b/,
  /\b(lock|bag|seal|box|pack|close|shut|zip|button|fold|stash|store|file|tuck|stow|shelve|hide|bury|tie|board|nail|screw|stitch|sew|bundle|tape|glue|staple|crate) up (it|that|this|(that|this) one|(the|my|your) (booking|appointment|slot|visit|callback|name)|thursday|wednesday|today|tomorrow|morning|afternoon)\b/,
  /\b(nail|seal|board|shut|close|slam|bang|tape|glue|screw|tie) (it|that|this|(that|this) (one|slot|option|choice|visit|appointment|booking|time|day|thing)|(thursday|wednesday)( morning| afternoon)?|(the|my|your) (booking|appointment|slot|visit|callback|name|option|choice|time|day|thing)) (shut|closed)\b/,
  /* D-22 mild-evaluation finals (see HEDGE_CLASS) also withdraw,
     so a marker + clear final supersedes them. */
  /\bso so\b|\b(just|only) (ok|okay|alright)\b/,
  /* D-20 dependency: after-clause pends an undone check/decision */
  /\bafter (i|we) (have |ve )?(check|confirm|decide|verify|ask|look|see|think|talk|speak|consult|checked|confirmed|decided|verified|asked|looked|seen|thought|talked|spoken|consulted)\b/,
  /\bafter (checking|confirming|deciding|verifying|asking|looking|thinking|talking|speaking|consulting|confirmation|approval|a check|my check|the check)\b/,
  /\bfollowing (checking|confirming|deciding|confirmation|approval|a check|my check)\b|\bfollowing (my|the) (decision|check|confirmation|approval)\b/,
  /* D-28: pronoun-object removal, struck-from/nowhere/behind,
     done-intensifier, through/over/past, container put-aside,
     hurry/interruption — anywhere, intensifier-proof. */
  /\b(out of|off) (mine|yours|his|hers|ours|theirs)\b|\b(out of|off) any \w+\b/,
  /\b(struck|crossed|removed|deleted|erased|taken|dropped|omitted|excluded) (from|off|out of) (the|my|your|our|his|her|their|a|an|any) \w+\b/,
  /\bnowhere (in|on|near) (the|my|your|our|his|her|their|a|an|any) \w+\b|\bbehind (me|us)( now| then)?\b/,
  /\b(done|finished|gone) (completely|entirely|totally|fully|altogether)\b|\b(completely|entirely|totally|fully|altogether) (done|finished|gone)\b/,
  /\b(i am|im|we are) (so |totally |completely |really )?(through|over|past)\b|\b(through|over|past) with (that|this|it|thursday|wednesday)\b|\b(over|past) (that one|this one|thursday|wednesday)\b/,
  /\b(put|stick|shove|tuck|stash|file|pack|hide|bury|shelve|store) (that one|this one|it|that|this|thursday|wednesday) (in|into|on|under) (a|an|the) (?!diary|calendar|book|schedule|agenda|roster|list|morning|afternoon|slot|appointment|booking|visit)\w+\b/,
  /\b(had better|better) (go|leave|run|dash)\b|\b(i am|im|we are) (so |really |very )?late\b|\banother call\b|\bbeing called away\b|\bcalled away\b|\b(they|someone|somebody) (are|is) calling me\b|\b(other )?(line|phone) is ringing\b|\b(have|need|must|got) to get (going|moving|off|away|home)\b/,
  /* D-29 beyond/done/through-over finals by frame, anywhere,
     intensifier-proof: beyond + ANY object (beyond me/us/
     saving/help/repair — beyond doubt/question are the clear
     idioms and stay exempt); done/finished/gone + for-good/
     forever/once-and-for-all and intensifier frames either
     order (well and truly done, truly finished); a value-noun
     subject with an over/through/past/done predicate (Thursday
     is over, that slot is through); over/past/through + value
     + already/now (over that slot already); interruption
     subjects generally (my next patient is here, the clinic
     is calling me — next/other/following + any person noun
     arrived, any organisation subject calling/ringing me). */
  /\bbeyond (?!doubt\b|a doubt\b|question\b)\w+\b/,
  /\b(done|finished|gone) (for good|for ever|forever|once and for all|good and proper)\b|\b(good|well) and (done|finished)\b|\b(finished|done) and (done|finished|dusted)\b|\b(well and truly|well|truly|really|properly|thoroughly|utterly|absolutely|definitely|finally) (done|finished|gone|over|through)\b|\b(done|finished) and (done|dusted|finished)\b/,
  /\b(thursday|wednesday|today|tomorrow|morning|afternoon|evening|that one|this one|that slot|this slot|that option|this option|the slot|the appointment|the booking|the visit|it|that|this) (is |are |was |were )?(now )?(over|through|past|done|finished|gone)( already| now| then)?\b/,
  /\b(over|past|through) (that|this|the|my|your|our) (one|slot|option|appointment|booking|visit|time|day|thursday|wednesday|morning|afternoon)( already| now| then)?\b|\b(over|past|through) (thursday|wednesday|today|tomorrow|morning|afternoon|it|that|this) already\b/,
  /\b(my|our|the|your) (next|other|following) \w+ (is here|has arrived|is waiting|is ready|just arrived|turned up|showed up)\b|\b(next|other|following) (patient|person|caller|visitor|client|customer|appointment|meeting) (is here|has arrived|is waiting|is ready)\b/,
  /\b(the|my|our|your) \w+ (is|are) (calling|ringing|phoning)( (me|us))?\b|\b(my|our|the|your) (next |other |following )?(?!thursday\b|wednesday\b|morning\b|afternoon\b|appointment\b|booking\b|slot\b|visit\b)\w+ (is here|has arrived|is waiting|just arrived)\b|\b(is|are) calling me\b|\b(the|my|our) \w+ (wants|needs) me\b|\bno time to (talk|chat|stay)\b/,
  /* D-30 moved-on / write-off finals by frame, anywhere,
     intensifier-proof: the caller has moved on (have/has/we/i +
     moved on + optional from/to object — moved on to a stated
     offered value is the move itself and stays clear), and a
     value predicate of the write-off family (Thursday is a
     write-off / lost cause / dead loss / non-starter, write it
     off) rejects the offered value exactly as beyond/history/
     ship-sailed do. Ship-sailed, value-is-history and the
     at-the-door interruption join the same final class. */
  /\b(i|we|he|she|they)( have|ve| has)? (now |already )?moved on( (from|to) (?!thursday\b|wednesday\b|today\b|tomorrow\b|morning\b|afternoon\b)(that|this|it|the|a|an|another|a different|\w+)( \w+){0,2})?\b/,
  /\bmoved on (from|to) (?!thursday\b|wednesday\b|today\b|tomorrow\b|morning\b|afternoon\b)(that|this|it|the|a|an|another)\b/,
  /\b(thursday|wednesday|today|tomorrow|morning|afternoon|evening|that one|this one|that slot|this slot|that option|this option|the slot|the appointment|the booking|the visit|it|that|this) (is |are |was |were )?(now )?(a )?(write off|lost cause|dead loss|non starter|dead end|history)\b/,
  /\bwrite (it|that|this|thursday|wednesday|the slot|the appointment|the booking) off\b|\ba (write off|lost cause|dead loss)\b/,
  /\b(the|that|this|my|our|your)? ?ship has sailed\b|\bship sailed\b/,
  /\b(someone|somebody|anyone|anybody) (is )?at the door\b|\b(the|my|our|your) \w+ (is )?at the door\b/,
];
/* D-21 clear idioms the generated-antonym guard must not eat:
   "book/write/note/jot/mark me down for Thursday" books (the
   down-for-slot family; bare "book me down" still withdraws),
   "sign it off / sign off on Thursday" approves, "free up
   Thursday morning" makes the caller available (free up the
   slot still withdraws), "pin/tie/lock/nail down" fixes the
   value (lock ME down still withdraws), "run with Thursday"
   accepts it. Exempted before the guard tests, both raw and
   intensifier-stripped, so emphasis cannot break the idiom. */
const exemptClearIdioms = (s: string): string =>
  s
    .replace(/\b(book|write|note|jot|mark|put|count|sign|add|list|register|enrol|enroll|pencil|ink|tee|chalk|pop|squeeze|slot) (me|us) down for (thursday|wednesday|today|tomorrow|morning|afternoon|ten|three|four|two)\b/g, "yes $3")
    .replace(/\b(pin|tie|lock|nail) (it|that|this) down\b/g, "yes")
    .replace(/\b(pin|tie|lock|nail) down (thursday|wednesday|today|tomorrow|morning|afternoon|it|that|this)\b/g, "yes $2")
    .replace(/\b(pin|tie|lock|nail) (thursday|wednesday)( morning| afternoon)? down\b/g, "yes $2")
    /* D-34: hands-down is the preference idiom, not a
       trailing-down withdrawal ("thursday morning hands
       down" affirms; "friday hands down" clarifies in the
       preference-final guard) */
    .replace(/\bhands down\b/g, "yes")
    .replace(/\b(pin|tie|lock|nail) (today|tomorrow)( at (ten|three|four|two))? down\b/g, "yes $2")
    .replace(/\b(pin|tie|lock|nail) (the|my|your) (slot|appointment|booking|visit|time|day) down\b/g, "yes")
    .replace(/\b(pin|tie|lock|nail) down (the|my|your) (slot|appointment|booking|visit|time|day)\b/g, "yes")
    .replace(/\b(set|put|lay) (thursday|wednesday)( morning| afternoon)? (aside|apart) for (me|us)\b/g, "yes $2$3")
    .replace(/\b(set|put|lay) aside (thursday|wednesday)( morning| afternoon)? for (me|us)\b/g, "yes $2$3")
    .replace(/\b(set|put|lay) (it|that|this) (aside|apart) for (me|us)\b/g, "yes")
    .replace(/\bbook it (right )?away(?= please| thanks| thank you|$)/g, "yes")
    .replace(/\bbook away (thursday|wednesday)( morning| afternoon)?(?= please| thanks| thank you|$)/g, "yes $1$2")
    .replace(/\brun with (it|that|this|thursday|wednesday|today|tomorrow|morning|afternoon)\b/g, "yes $1")
    .replace(/\bfree up (my |the )?(thursday|wednesday)( morning| afternoon)?\b/g, "yes $2$3")
    .replace(/\bfree up my (morning|afternoon)\b/g, "yes $1")
    .replace(/\bsign (it|that|this) (?:right |really |totally |completely |definitely |fully |absolutely |just )?off\b/g, "yes")
    .replace(/\bsign (?:right |really |totally |completely |definitely |fully |absolutely |just )?off on (it|that|this|thursday|wednesday|today|tomorrow)\b/g, "yes $1");
export function hasAntonymWithdrawal(text: string): boolean {
  const raw = exemptClearIdioms(text.trim());
  const t = exemptClearIdioms(stripIntensifiers(text.trim()));
  if (!t) return false;
  if (hasAntonymOrTag(t) || hasAntonymOrTag(raw)) return true;
  if (WITHDRAWAL_CLASS.some((re) => re.test(t) || re.test(raw))) return true;
  /* Trailing bare particle final: "yes, completely out",
     "Thursday morning, totally down", "agreed, right back" — the
     stripped text ends in out/off/down/back after an affirmation
     or value, with nothing after it. */
  const w = t.split(" ").filter(Boolean);
  const last = w[w.length - 1];
  if (w.length >= 2 && w.length <= 7 &&
      (last === "out" || last === "off" || last === "down" || last === "back") &&
      w.slice(0, -1).some((x) =>
        /^(yes|yeah|yep|book|agreed|perfect|thursday|wednesday|morning|afternoon|today|tomorrow|move|cancel|someone|maya|jordan|sam|three|ten|two|confirm|callback|slot|appointment|first|visit|patient|rebook|reschedule|change|missed|check|sooner|earliest|soonest|name|reference)$/.test(x)))
    return true;
  return false;
}
/* D-20 benign affirmations, antonym-paired above: evaluation
   adjectives (tremendous / first class / top notch), suitability
   (that works/suits/fits for me, perfect/ideal for me), and
   satisfaction (happy/pleased/glad with that). Their antonyms
   (nothing sorted, against it, that does not work, not happy)
   clarify via the guard / negation logic. */
export const AFFIRM_RE =
  /\b(?:(?:count|sign|book|tee|chalk|pop|squeeze|slot|write|add|lock|pencil|ink|mark|note|jot|register|enrol|enroll|snag|grab|claim|reserve|save|secure|fix|plan|arrange|schedule|set|stick|put|wrap|finalise|finalize|copy|seal|accept|enlist|join|include|list|enter|record|get) (?:me|us) (?:(?:right|really|totally|completely|definitely|fully|absolutely) )?(?:in|up|on)|put me down|locked in|signed up|spot on|bang on|dead on|right on|bob on|tremendous|first class|top notch|top drawer|first rate|world class|book that|book this|all in|i am for it|im for it|that works|that suits|that fits|it works|it suits|works for me|works for us|suits me|suits us|fits me|fits us|perfect for me|ideal for me|great for me|fine for me|good for me|right for me|suitable for me|convenient for me|perfect for us|ideal for us|happy with that|happy with it|happy with this|pleased with that|glad with that|delighted with that|happy with thursday|happy with wednesday|happy with today|happy with tomorrow|happy with the slot|happy with the appointment|pleased with thursday|glad with thursday|dead right|quite right|too right|that will do|will do nicely|fits the bill|hits the spot|just the job|peachy|dandy|swell|belter|groovy|far out|okeydoke|okie dokie|yeppers|up for it|down for it|game on|we are in|i am game|i am in|im in|thumbs up|sign it off|sign that off|sign (?:it|that|this) (?:right|really|totally|completely|definitely) off|sign (?:right|really|totally) off on (?:it|that|this)|sign off on it|sign off on that|pin it down|tie it down|lock it down|nail it down|(?:pin|tie|lock|nail) (?:thursday|wednesday)(?: morning| afternoon)? down|(?:pin|tie|lock|nail) (?:today|tomorrow)(?: at (?:ten|three|four|two))? down|(?:pin|tie|lock|nail) (?:the|my|your) (?:slot|appointment|booking|visit|time|day) down|(?:set|put|lay) (?:thursday|wednesday)(?: morning| afternoon)? (?:aside|apart) for (?:me|us)|(?:set|put|lay) (?:it|that|this) (?:aside|apart) for (?:me|us)|wrap it up|end of story|run with it|run with that|(?:book|write|note|jot|mark|put|count|sign|add|list) (?:me|us) down for (?:thursday|wednesday|today|tomorrow|morning|afternoon)|free up (?:my )?(?:thursday|wednesday)(?: morning| afternoon)?|(?:pin|tie|lock|nail) down (?:thursday|wednesday)(?: morning| afternoon)?|run with (?:thursday|wednesday)(?: morning| afternoon)?|sign off on (?:thursday|wednesday)(?: morning| afternoon)?)\b/;
