# PIP — Wholesome Coverage Roadmap

Status: research complete (Dec 11, 2026). Program directed by user Dec 11, ~9:22 a.m. EST:
"Keep researching on this what other flows would make sense when a clinic or front desk or
call center would need to cover all aspects and keep adding it till it's wholesome."
Advance approval for the whole program; parent sequences live UATs, production merges,
and the one batched phone test at the end.

Clinic identity is settled (Maplewood Family Clinic). Everything simulated, in-browser
localStorage, free, honestly labelled "Simulated". Boundaries that never move: no clinical
advice, diagnosis, triage decisions, prescription approvals, or results disclosure —
those route to humans with clear wording; no real telephony/SMS/email; no paid keys.

## Research basis

- Call-mix evidence: scheduling is the largest category (~26% of classified calls;
  within it new bookings ~45%, reschedules ~29%, confirmations ~17%, cancellations ~9%);
  refills ~8–18%, billing/insurance ~5–13%, results ~3–14%, referrals ~3–9%
  (CallMyDoc 494k-call analysis; FrontDesk/FamilyFirst primary-care datasets — ranges
  vary by specialty, so ordering uses relative frequency, not hard percentages).
- Ontario framing: OHIP + extended health + uninsured services; PHIPA privacy/consent;
  911 emergency, Health811 nurse advice, 988 suicide crisis, Ontario Poison Centre
  1-800-268-9017; CPSO missed-fee/uninsured-fee reasonableness + disclosure.
- Current-state audit of the codebase (HEAD = Phase 7, commit 0a47229; Phase 8 in
  flight uncommitted on branch `phase8-complete-flow`, counted as covered-in-flight).

## Coverage map (today, Phase 8 counted in-flight)

Legend: Covered = working end to end · Partial = approximated/scripted subset ·
Missing = absent.

### Appointment lifecycle
| Flow | State | Evidence / gap |
|---|---|---|
| Book appointment | Partial | Jordan new-patient + Maya rebook scripted; fixed 3 slots, no real availability, no visit-type/duration choice, no phone capture (hero copy claims it — defect to fix) |
| Reschedule | Covered (scripted) | Sam scenario; freed slot not released to anyone |
| Cancel | Covered (scripted) | Sam cancel → Cancelled terminal; no backfill |
| Confirm appointment | Missing | No "am I still booked / what do I bring" flow |
| Reminders + response | Missing | No simulated reminder inbox or confirm/cancel/reschedule response |
| No-show follow-up | Partial | Maya is a missed-appointment rebook; no outreach queue, barrier capture, or fee link |
| Waitlist + backfill | Missing | No waitlist, no offer on freed slot |
| Late-arrival handling | Missing | No grace-period / staff-decision flow |

### Intake, coverage, money
| Flow | State | Evidence / gap |
|---|---|---|
| New-patient intake/registration | Partial | Jordan books first visit; no forms checklist, coverage, pharmacy, records-transfer capture |
| Insurance/coverage/billing enquiry | Missing | No fee schedule, no OHIP/uninsured explanation, no dispute/receipt ticket |
| Missed-appointment fee + payment enquiry | Missing | No fee explanation, waiver review, or simulated payment/receipt |
| Document/form/records request | Missing | No consent/fee/turnaround checklist flow |
| Contact/demographic update | Missing | No phone/email/address/pharmacy update flow |

### Clinical-adjacent routing (never decide/disclose)
| Flow | State | Evidence / gap |
|---|---|---|
| Prescription refill request | Missing | No medication/pharmacy/run-out intake → clinician-review ticket |
| Lab/results enquiry | Missing | No results-enquiry → nurse/clinician callback ticket |
| Referrals outbound (status) | Missing | No referral status lifecycle |
| Referrals inbound | Missing | No inbound-referral completeness queue |
| Message for clinician/nurse | Partial | Decline/message-taken + handoff exist; no general clinical message intake |
| Pharmacy caller | Missing | No pharmacy clarification queue |
| Urgent-symptom escalation | Missing | Handoff exists, but no red-flag script, 911/988/811 guidance, or urgent ticket priority |

### Front-desk / call-center operations
| Flow | State | Evidence / gap |
|---|---|---|
| After-hours + next-day callbacks | Missing | No closed-hours mode, tiering, or morning queue |
| Hours/directions/parking/services FAQs | Partial | Business settings hold hours/services; no caller FAQ intent answering from them |
| Complaints/feedback | Missing | No feedback ticket, category, or follow-up promise |
| Multi-language callers | Missing | No language preference / interpreter-booking capture |
| Accessibility (relay/large-print/caregiver) | Partial | App itself is accessible (focus, aria, reduced motion); no communication-support or caregiver-consent capture |
| Identity verification + privacy/consent | Partial | Case-reference beat (Maya only); no two-identifier gate, recording notice, or third-party consent rules |
| Busy/overflow queue + virtual hold | Missing | No queue position, callback-when-free, or abandonment handling |
| Provider schedule change (mass reschedule) | Missing | No clinic-initiated reschedule board |
| Voicemail handling | Missing | No voicemail inbox, categorization, or callback aging |
| Wrong-number / non-patient callers | Missing | No vendor/insurer/other-clinic routing |
| Follow-up/recall campaigns | Missing | No annual-due recall list or response flow |
| Check-in / check-out | Missing | Not a phone flow, but core front-desk; no arrival/forms/follow-up-booking simulation |

### Already covered (Phases 1–8)
Hero + mascot six states; 3 scenarios with chips + voice input/capture/talk timer/60s
cap; Kokoro lines ×3 voices + TTS fallback; tickets inbox/detail/timeline; callback
scheduling with purpose + Toronto time; simulated outbound callback; case reference;
human handoff; assign/notes/resolve; dashboard stats/history/search/CSV+JSON export;
business settings; tour; shareable fresh link; accessibility pass. Phase 8 in flight:
staff review queue + slot approval, in-call callback negotiation, intake
routing/auto-assign, polish nits.

**Verdict: not yet wholesome.** Core booking arc is strong; safety front door
(urgent/after-hours/identity), appointment-lifecycle completion (confirm/remind/
waitlist/late/no-show), clinical-adjacent routing (refill/results/referral), admin/money,
and call-center operations are missing or partial. 6 phases below close the map.

## Build roadmap (order: safety × frequency × front-desk value)

Every phase: spec-first `docs/PHASE<N>.md`; simulated notifications in-app only;
synthetic data; honest "Simulated" labelling on every new surface; new spoken lines via
offline Kokoro pipeline ×3 voices (speak text = on-screen text); voice capture + talk
timer in every new call scene; independent QA with report in docs/; full regression
(multi-call one-profile ticket integrity, real CSV/JSON downloads, search, tour/share,
390px zero overflow, zero console errors); pre-handover gate + best-layouts templates;
per-file deploy cap 92,160 bytes (split before growing — note: Phase 8 working tree
`app/demo.tsx` was over cap at audit time; verify before any deploy). Preview only;
parent merges. Code starts only on top of Phase 8's landed commit.

### Phase 9 — Safety & trust front door
Urgent-symptom escalation (fixed red-flag list → 911 script, 988/Health811/Poison Centre
branches, URGENT ticket, never triage, plain "demo cannot call for help" wording);
call-opening recording/privacy notice + "don't share real health information";
two-identifier identity gate before patient-specific disclosure (state, don't confirm;
failed verification → general info + callback to number on file); after-hours mode
(simulated clock toggle: emergency preamble → urgent tier → next-business-day queue with
promised window, morning queue view); FAQ intent answering hours/directions/parking/
services/what-to-bring from business settings (single source of truth). Fix hero
"phone number captured" copy or implement phone capture in intake.

### Phase 10 — Appointment lifecycle completion
Confirm-appointment flow; simulated reminders inbox with confirm/cancel/reschedule
response; waitlist join + backfill offer when a slot frees (cancel/reschedule), fair
order, offer expiry, keep-later-appointment-until-accepted; late-arrival flow (stated
grace rule + staff-decision ticket + override); no-show follow-up queue (barrier
capture, rebook/waitlist, fee-review link). Seeded schedule board so slots are a shared
resource across scenarios instead of fixed labels.

### Phase 11 — Clinical-adjacent request routing
Refill request intake (medication as on bottle, pharmacy, run-out date →
clinician-review ticket, approval never promised); results enquiry (→ nurse/clinician
callback, nothing disclosed, missing-requisition branch); referral outbound status
lifecycle (requested→sent→received→info needed→booked→consult note) + inbound referral
completeness queue; general message for clinician/nurse; pharmacy caller queue
(clarification → prescriber/nurse, front desk never authorizes).

### Phase 12 — Admin, coverage & money
New-patient intake checklist (demographics, coverage status with obviously-fake values,
pharmacy, records-transfer task, forms list — never ask for a real health-card number);
coverage/billing enquiry with seeded fee schedule (insured vs uninsured, quote vs
staff-review, dispute/receipt tickets); missed-fee enquiry/dispute/waiver review
(human decision, simulated payment + receipt, no card data); document/form/records
request (consent/ID steps, fee, turnaround, delivery method, disclosure log);
contact/demographic update flow.

### Phase 13 — Call-center operations resilience
Overflow queue + virtual hold (emergency screen first, position, callback-when-free
promise kept in staff queue); voicemail inbox (greeting script, categorize, red-flag
jump, callback aging, safe-to-leave-message rules); provider schedule-change board
(fictional day list, pre-assigned tiers, per-patient contact outcomes, nobody left
"cancelled, unknown"); complaints/feedback (service vs care vs safety categories,
callback promise, CPSO info given neutrally); non-patient callers (wrong number,
vendor, insurer/lawyer/employer → consent gate, other clinic/lab circle-of-care);
caregiver/third-party consent capture; language preference + interpreter-for-visit
booking; accessibility preference capture (large print/plain language/relay note,
format-request task).

### Phase 14 — Recalls, check-in/out & wholesome verification
Recall campaigns (annual check-up due list, booked/declined/completed-elsewhere/
opted-out, no repeat contact after opt-out); check-in/check-out simulation (arrival,
forms outstanding, follow-up booking, simulated payment/receipt); final coverage
verification against the checklist below with independent QA; docs + tour updated to
the complete flow set.

## Excluded-with-reason (cannot be done simulated/free/honestly)
Real EMR booking/chart/schedule sync; real identity proofing or OHIP/extended-health
eligibility; diagnosis/triage/clinical prioritization; prescription approval or pharmacy
transmission; lab disclosure/interpretation; real SMS/email/fax/eReferral/portal
delivery; real payment processing or card storage; real records release or form signing;
calling 911/988/Health811 or warm transfer to a clinician; qualified interpretation,
ASL, or TTY/relay connection; real telephony queue/hold/outbound dialling; PHIPA/HIPAA
compliance claims. Each excluded item is labelled "not performed" in-product where a
caller might otherwise assume it happens.

## Wholesome done-checklist (completion is judgeable against this)
- [ ] Every flow in the coverage map is Covered (Phase 8 + Phases 9–14), verified live
      on a Preview by independent QA, not just present in code.
- [ ] Appointment lifecycle closes the loop: book → confirm → remind → reschedule/
      cancel → waitlist backfill → late/no-show follow-up, on one shared schedule.
- [ ] Safety front door: urgent script, after-hours tiers, identity/consent gate work
      before any patient-specific disclosure; PIP never triages/diagnoses/approves/
      discloses, with wording that says so.
- [ ] Clinical-adjacent requests (refill/results/referral/message/pharmacy) each land
      as a complete, routed ticket staff can act on without a clarifying callback.
- [ ] Admin/money flows state fee/consent/turnaround honestly; waiver/payment decisions
      are human/simulated, never automatic.
- [ ] Operations flows (overflow, voicemail, mass reschedule, complaints, non-patient,
      caregiver, language, accessibility) each have an owner, a due promise, and a
      closed loop in the staff queues.
- [ ] Recalls + check-in/out complete the front-desk day; opt-outs are honoured.
- [ ] Every new surface: Simulated labelling, voice capture + talk timer in call scenes,
      Kokoro lines ×3 voices with speak text = on-screen text, search/export/timeline
      include new fields, 390px zero overflow, zero console errors, full regression
      green including multi-call ticket integrity.
- [ ] Excluded list remains excluded and labelled; no surface implies real telephony,
      real records, real payment, or clinical judgement.
- [ ] Parent live UAT + production merge + user's batched phone test in real Safari
      pass on the final build.
