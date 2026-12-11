# PIP Rebrand — independent QA report

Date: 2026-12-11. Independent QA agent (did not build this phase;
builder claims in `docs/QA-REPORT-REBRAND.md` treated as unverified
and re-probed fresh). Branch `pip-rebrand-wholesome`, HEAD `f6ba8cc`
(code `f7f5cf7`), spec `docs/REBRAND.md`.
Preview tested: https://pip-ai-reception-desk-4z1w85pvl-rtumma756.vercel.app
(deployment `dpl_4jA8Legza4nLy19WGczYhd7DpF8E`) — HTML markers
verified by fetch (see §8). Behavioural probes ran against a local
production build of branch HEAD (`npm run build` + `next start`,
port 3123) with my own Playwright scripts (not the builder's).
**Production untouched: no deploy, no alias move/re-pin was made by
this QA; only the Preview URL was fetched read-only.**

Headless limits, plainly: no mic/speakers — voice was judged via
transcript/timer/waveform state and a stubbed `SpeechRecognition`
(+ stubbed `getUserMedia`) only; spoken audio was not heard. 390px
was viewport emulation. Real voice, iOS Safari behaviour and the
390px device experience are decided by the user's phone test.

## Verdict: CONDITIONAL SHIP

**166 pass / 3 fail / 0 blocked** across three independent probe
suites (identity/design/mascot 65/1, flows/sync/regression 74/2
after correcting one probe-side CSV parse, seeded-store/390/voice
27/0), plus `tsc` clean, `next build` clean, lint 0 errors /
7 pre-existing warnings, Preview markers, and file-size checks.

Conditions before any production merge: fix D1 and D2 below
(D3 in the same round), then a focused re-QA of activity-card
ordering and the contrast walk. The Preview is fit for the user's
phone test in parallel. No critical/high defects; nothing found
breaks a call flow, a ticket, a figure, or an honesty rule.

## Defects

### D1 — MEDIUM — Activity cards are not newest-event-first; late events on older tickets never surface

`deriveActivity` (app/hero.tsx) orders by `ticketIndex * 10 + stage`,
ignoring when each event actually happened. Two live repros:

1. Maya: book + in-call callback agreed → review approve → simulate
   outbound callback → confirm (ticket Resolved,
   `callbackCompletedAt` set). The newest event is Callback
   Completed, but the stack reads: **Review Approved** (top),
   Callback Completed, Callback Scheduled, Appointment Booked.
2. After 4 tickets exist (Maya/Jordan/Sam/handoff-Maya), approving
   Jordan (an older ticket) as the most recent action produces **no
   Review Approved card at all** — the max-4 stack stays Call
   Transferred / Service Request (PIP-1004) / Call Answered
   (PIP-1004) / Service Request (PIP-1003).

Spec §4 requires newest first and live updates; a review approval
or callback completion that doesn't surface (or surfaces under an
older event) breaks the sync claim. Fix direction: order events by
their real timestamps (timeline `at` / `reviewUpdatedAt` /
`callbackCompletedAt` / `createdAt`), stage order only as tiebreak.

### D2 — MEDIUM — Moods-strip caption pill text unreadable (contrast ~1.0:1)

The `.state-pill` inside `.mascot-caption` (concept-animation
caption, e.g. "WARM") renders muted `#5b6f88` text on the
blue→violet gradient: computed contrast 1.01:1 against the blue
end, ~1.6:1 against the violet end. Cause: `.mascot-caption span`
(specificity 0,1,1) overrides `.state-pill`'s white (0,1,0).
Confirmed visually in screenshot — the pill label is nearly
invisible. The hero pill (`.mascot-state-row`) is correctly white.
Spec §2: muted ≥4.5:1 where it carries meaning.

### D3 — LOW — Selected mood sublabel at 4.29:1

The active mood button's 12px sublabel ("A new caller" etc.) is
muted `#5b6f88` on the selected ice tint `rgb(225,235,252)` =
4.29:1, just under the 4.5:1 bar for small meaningful text. It was
the only other sub-4.5 node in a full-page contrast walk
(296 text nodes; gradient H1 phrase excluded as large display text,
endpoints 5.09:1 / 5.76:1 on white).

## Observations (not defects)

- The concept GIFs/posters (moods strip + concept demo) are still
  the old dark-navy/teal artwork ("PIP / AI RECEPTION DESK") sitting
  inside the light page. Spec §3 explicitly keeps them; flagging so
  the phone test judges the look knowingly. All app surfaces
  themselves are white/ice (see §2).
- JSON export talk time tap-only: `talkTime: null` but
  `talkTimeSecs: 0`. CSV "Talk time" is blank. Honest enough, noted
  literally as read.
- Needs Attention counts "not yet approved" (includes Reviewed),
  where spec §5 wording says "unreviewed". Builder disclosed this;
  the sub-line labels it honestly ("N not yet approved"). No change
  demanded by this QA.
- Adjusting a slot to the *same* slot after approval also returns
  the ticket to Reviewed. Harmless, arguably correct.

## Evidence by area

### 1. Identity / copy — PASS
Title and lockup "PIP — AI Front Desk & Contact Center"; zero
Voxa/ReceptionAI in UI text; eyebrow + "Simulated demo" qualifier;
H1, lede, six checklist items verbatim per §1; tagline exactly once
(hero); hero note follows Maplewood default; speech bubble present
(no emoji); CTAs "Try the live demo" → `#demo` and "See how it
works" → tour overlay (opened and verified, no video promised);
no pricing/trial/login/sign-in text anywhere; no trusted-by or
testimonials; industries labelled "Example businesses" with the §6
caption; no phone-number-capture claim; no real-telephony claim;
"Simulated" present in hero, demo, activity stack, Command Center,
inbox and footer; nav is real anchors only; six feature tiles link
to `#demo/#demo/#tickets/#how-it-works/#dashboard/#industries`;
"Book & Manage" copy says "slots, callbacks and reminders" (no
calendar-sync claim).

### 2. Design system — PASS except D2/D3
Computed backgrounds: body `rgb(247,250,255)`; demo panel, inbox,
review queue, Command Center, activity cards, share button white;
stat/live panels ice `rgb(238,244,255)`; tour card white; settings
transparent over the white Command Center. No leftover dark-navy
app surfaces (mascot visor and concept media excepted, see
observations). Token contrast computed: body/white 9.51, muted/white
5.15, muted/ice 4.67, primary/white 5.09, white/primary 5.09,
success 5.34, warning 5.02, danger 6.47, info 5.93, violet 5.76,
ink/ice 15.61 (faint 3.02 is large/icons only). Full-page text walk:
only D2/D3 below 4.5:1. Focus-visible: 2px solid primary outline
verified by keyboard tabbing the nav/CTAs. Status is always
labelled text (inbox, live conversations, review queue) — never
colour alone.

### 3. Mascot — PASS
All six moods (Warm/Empathetic/Curious/Calm/Reassuring/Delighted)
produce distinct SVG expressions (six distinct hashes), correct
aria-label and state pill via the mood strip; demo drives the same
face (Maya: Warm→Empathetic→Curious→Calm→Reassuring; Sam ends
Delighted). Headset + mic boom + 5-bar voice-wave chest badge
present; badge has no animation at idle and gained the `speaking`
class during a live call (polled after Answer). Wave arm class on
Delighted. Reduced-motion context: float, activity bob, eyes and
badge animations all `none`; GIFs hidden, posters shown. Poster
elements have real size (no blank boxes) even when the GIF request
fails.

### 4. Activity cards sync — PASS except D1
Empty store: 4 seeded samples under "Sample activity — simulated",
store verified empty (`__pipTickets()` = []), samples never counted
in Command Center (0/—/0/0). Maya booking: live label replaces
sample, cards Callback Scheduled / Appointment Booked / Service
Request Created / Call Answered referencing PIP-1001. Handoff:
Call Transferred on top. Review approve on the newest ticket:
Review Approved surfaces. Max 4 enforced after 3–4 calls. Clear
tickets and `?fresh=1` both return to labelled sample. Ordering
defects are D1.

### 5. Command Center — PASS
`#dashboard` anchor intact; header + "Simulated — AI online" pill.
Figures recomputed independently from the store and matched UI at
five checkpoints (after Maya, callback, Sam, handoff, Jordan
approve) and on a seeded 6-ticket edge store: Calls Today 2,
AI Resolved 75% (3 of 4 completed Resolved+Cancelled, numerator
excluding a resolved-after-handoff ticket via timeline), empty =
"—" with "No completed calls yet" (never a fake %), Appointments 3,
Needs Attention 2 as a distinct-ticket union with "1 high priority
(needs human)" subset labelled. Live Conversations shows the
in-progress call with Live elapsed pill plus recent tickets; click
opens the ticket detail. Call Activity bars matched seeded
timestamps exactly ([1,0,0,1,0,1,2] over 7 days) with a
screen-reader summary naming each day/count; honest empty states.
History, search, filters, review queue, settings, export and clear
all exercised (below).

### 6. Full regression — PASS
Three scenarios end-to-end by chips (Maya book + in-call callback
agree; Jordan book + "No callback needed"; Sam cancel → Cancelled).
Callback arc: schedule (in-call) → simulated outbound scene
(labelled simulated) → confirm → same ticket Resolved with
`callbackCompletedAt`, no phantom ticket. Review queue
New→Reviewed→Approved with approve disabled before review; adjust
slot after approval returns to Reviewed with the new slot; re-approve
works. Routing: Maya→Priya (R4), Jordan→Dr. Lee (R3),
handoff→Nurse Alex (R1); routing rules expand and read correctly.
Handoff decline continues the call with no needsHuman; accept sets
Open — needs human + routing. Multi-call one-profile integrity:
Maya's ticket byte-identical after Jordan, Sam and the handoff call;
Jordan's byte-identical after Sam/handoff; no phantoms (4 tickets
exactly). Real CSV/JSON downloads captured and read literally: all
4 ticket ids present, CSV parses (quoted timeline intact), talk
time blank in CSV / `talkTime: null` in JSON for tap-only calls.
Search finds transcript word "1042" (dashboard), no-match is honest
("0 of 4"), inbox search filters to Sam; inbox filters
Open/Resolved/Cancelled/All and review filters Approved/New/All
toggle with aria-pressed. Tour: first-visit shows, Skip dismisses,
secondary CTA reopens, `?fresh=1` re-shows it and clears tickets.
Share link copies `?fresh=1#demo` to clipboard (read back).
Voice picker (3 options) switches with aria-pressed; Pause/Play
and Voice on/muted toggle both ways. Stubbed recognition: final
result "I missed my appointment" matched the chip, filed the
ticket, heard text shown. Settings rename to "QA Dental Studio"
reflected in hero/CC; empty name refused (input restored, name
kept); original restored after.

### 7. 390px + console — PASS
Zero horizontal overflow (scrollWidth = clientWidth = 390) at hero,
demo, inbox, review queue and Command Center, empty and seeded;
no element beyond the viewport; activity cards 350×66px, stacked,
no overlap, legible (screenshots taken). Zero app console/page
errors across all suites. The only failed requests were the two
concept GIFs from GitHub raw (`ERR_TUNNEL_CONNECTION_FAILED`,
sandbox tunnel) — poster-covered, not counted as app errors.

### 8. File sizes + Preview — PASS
Every `app/*.tsx` + `globals.css` under the 92,160-byte cap:
largest demo.tsx 83,916; globals.css 55,610; business.tsx 43,890;
voice.tsx 27,683; hero.tsx 22,261. Preview HTML contains the
rebrand markers: new title, H1/lede/checklist/tagline, labelled
sample activity, industries examples, feature tiles, moods strip,
Command Center honest empty figures (0 / — / 0 / 0), Live
Conversations + Call Activity empty states, review queue, inbox,
demo. No Voxa/ReceptionAI/pricing/trial/login in the Preview text.

## Release recommendation

CONDITIONAL SHIP. Fix D1 (event-time ordering for activity cards)
and D2 (caption pill colour), D3 in the same round; re-QA those
three spots only. Then merge per parent sequencing. User phone
test on the Preview can proceed now in parallel — it is also the
only judge of real voice, iOS, the mascot's on-device quality, and
whether the dark concept media still belongs in the light page.
