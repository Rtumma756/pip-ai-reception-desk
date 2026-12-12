# Phase 8 D-31 fix round (builder)

Date: Dec 12, 2026. Builder fix round for D-31 from
independent D-30 re-QA (`docs/QA-REPORT-PHASE8-D30-INDEPENDENT.md`,
NO-SHIP), fresh worktree `~/workspace/pip-d31-wt` on branch
`phase8-d31-fix` from `origin/phase8-complete-flow` tip
`091fd42`, local build only. No Vercel calls (upload API 429
`api-upload-free`); Preview deploy pending the rate limit,
to be re-run by the parent. Production checked by plain HTTPS
GET only, alias untouched, never re-pinned to
`dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`. User approval on record
Dec 11 ~1:08 p.m. EST ("Go ahead — fix it, and all later
rounds too") covers processing this checkout for
fix/test/push/QA. Simulated demo, no real calls; recognition
stubbed in E2E, no mic claimed.

## Fix by structural class

1. **Value-aware affirming-tail exemption.** A smuggled
   modifier voids the exemption however phrased: other/
   another/different + any noun, a non-offered day as a time,
   next/last month/year (next week at a non-move beat),
   yesterday/tonight/evening (already + past participle +
   yesterday is a completed action and still affirms), until/
   till <anything>, a later date, somewhere else, a different
   person, or negation of the affirming verb (without/rather-
   than/instead-of + gerund, not/never + infinitive/gerund;
   negating the opposite action still affirms). After the
   affirming verb/object only a benign complement may follow
   (offered value, place/channel, for me/us, diary, particle);
   any other substantive remainder clarifies. The same check
   applies to a bare affirming action with no head ("book it
   on Monday", "move it to the other clinic"). Friday named
   as the existing appointment at a cancel/move beat is the
   object itself, not a smuggled time.
2. **Soft affirmation heads under the same guard.** All set,
   ready, willing, prepared, keen, glad, pleased, content,
   happy, fine, okay, perfect, great, sure, certain, set,
   good, signed up/off, wrapped up, sealed, closed, logged,
   recorded, filed, processed, dealt with, seen to, slotted/
   inked/pencilled in, in the diary, evaluation adjectives
   and idiom heads (cool, lovely, brilliant, count me in,
   sign me up, lock it in, done deal, green light, thumbs up,
   put me down, book me in) take the same value-aware tail
   guard. Bare soft affirmations still commit; a soft head
   naming this beat's action ("ready/glad to cancel/move/
   book it") is clear direct speech, normalised beat-aware in
   the inner matcher. The guard is scoped to value beats so
   intent/name fillers still resolve.
3. **Moved-on finals generalised.** Dead to me/us, dead
   duck/dodo, let (it/that one) go, passed me/us by, drawn a
   line under, off my radar, yesterday's news, come and gone,
   closed that chapter/book clarify at every beat; excepting
   a distinct stated alternative still resolves, and a marker
   + clear final supersedes.
4. **Instead-value / deference / same-as / third-party-pass
   finals.** A stated value marked instead after an
   affirmation, or with no chip on offer at this beat,
   clarifies; a counter-offer naming a distinct chip on offer
   still resolves. Deference, same-as and third-party-pass
   finals clarify at every beat, handoff and negotiation
   included; a marker + clear final supersedes ("up to you,
   actually yes book it").
5. **Benign complements widened.** Place/channel complements
   (at/with/over/by/through/via/in/on + reception/clinic/front
   desk/desk/office/phone/text/email/online/person …), for/on
   a stated offered value, in-for/down-for/up-for a value, and
   value + place in either order commit; inner rules cover
   benign participle/soft heads, bare soft affirmations, soft
   head + this beat's action, and "Thursday morning is
   perfect".

## Verification (local build, stubbed recognition)

- Builder probe `scripts/verify-phase8-d31-fixround.mjs`:
  **2265/2265** — all D-31 QA examples at confirm/cancel/move
  + rotated beats; 12 participle heads × smuggled-modifier
  tails (40 confirm / 21 cancel / 20 move) plus wrong-action
  rotations; 50 soft heads × 13 wrong-action/different-value
  tails; 28 moved-on finals × 5 beats; instead/deference/
  same-as/third-party rotations; several hundred fresh unseen
  phrasings; zero rejected/wrong-action commits; clear speech
  **135/135** including benign complements; marker corrections
  and distinct alternatives resolve.
- Independent D-30 QA probe on the same build: **2968/2968**,
  clear rate 64/64, benign complements 39/39 (was 13/39).
- Regression: D-30 **2956/2956**, D-29 **2154/2154**, D-28
  **885/885**, D-27 **773/773**, D-26 **679/679**, D-25
  **570/570**.
- E2E (headless, stubbed SpeechRecognition, no mic claimed):
  Maya confirm — "decided to book it on monday", "decided
  booking the other slot", "decided without booking it",
  "decided to book it yesterday", "all set to move it", "yes
  book it, friday instead please", "yes book it, thursday is
  dead to me" each stay + clarify, nothing stored/advanced;
  clear "yes please book it" advances and stores. Sam
  cancel-confirm — "decided without cancelling it", "decided
  to scrap it next month", "decided cancelling the other
  appointment", "ready to book it", "yes cancel it, i have
  let that one go" cancel nothing; clear "yes please cancel
  it" cancels. Callback scene — same-as/deference/dead-to-me/
  without-booking/up-to-you stay Scheduled, nothing stored;
  clear "count me in" resolves. Negotiation clear "today at
  three please" stores the callback. 390 px zero overflow;
  zero console/page errors.
- Lint 0 errors (7 pre-existing warnings), build clean.
- File sizes: matcher-correction.tsx 92,112 B (48 B under the
  92,160 B cap — split before growing next round),
  matcher-lexicon.tsx 84,913 B, demo.tsx 83,084 B, matcher.tsx
  71,138 B — all under cap.
- Production https://pip-ai-reception-desk-rtumma756.vercel.app
  unchanged (plain HTTPS GET, no Vercel API): md5
  `f08c92a6c5621a08eeb24cdbcd836f8d`.

## Residual risks

- Preview deploy still pending the Vercel upload rate limit;
  no Preview URL this round, production untouched.
- matcher-correction.tsx is 48 B under the per-file cap; the
  next fix round should split it first.
- Friday/next-week/already-yesterday affirming conventions
  from D-30 clear speech are preserved by form (existing-
  appointment object, move-beat next week, already + past
  participle + yesterday); one-step-beyond variants of those
  forms are the obvious next QA attack surface, as are new
  soft-head idioms and benign-complement nouns.
- Independent re-QA required before any production merge, as
  in prior rounds. Parent merges; builder does not hand over.
