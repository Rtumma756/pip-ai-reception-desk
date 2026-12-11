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
    "all a an the of i me my mine we us our you your yours he she they them his her hers their theirs it its this that these those there here what when where who whom which why how is are was were be been being am do does did done have has had having will would can could shall let lets ill im ive id youre thats whats heres at in on for to from with without by about over under between through during before after since until upon per via against within along across behind beyond plus except but and or nor so as if instead rather then than too also even only just really very much many lot indeed truly ever again back still already now today tomorrow " +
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
    "fire accept accepted accepting enrol enroll enrolled enrolling enrolment enrollment earliest clock o seal sealed treat ground happen happens happening show shown attend attended attending failed forgot pencil courses shift shifts rota roster through put write writing written hold held mean meant"
  ).split(" "),
);
