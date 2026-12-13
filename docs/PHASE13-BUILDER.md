# PIP Phase 13 — Builder report (call-center operations)

Date: 2026-12-13. Branch `pip-phase13`, worktree
`~/workspace/pip-phase13-wt`, base `pip-phase12` @ `5c97df8`.
Code commit `106734b`. Spec-first: `docs/PHASE13.md` (roadmap wording
quoted; deviations recorded there and below).

## Scope vs roadmap

All eight roadmap items built, simulated and labelled:

1. **Overflow queue + virtual hold** — emergency screen first, honest
   position/wait, join / callback-when-free / voicemail alternatives,
   keep-holding, abandon → callback promise kept in staff queue;
   staff reached / callback-completed / no-answer-retry actions.
2. **Voicemail inbox** — greeting script, categories, urgent category
   leaves to Phase 9, safe-to-leave-message choice honoured,
   synthetic sample summaries, red-flag seeded message jumps first
   for urgent human callback (PIP did not assess), callback aging
   labels, staff schedule (Phase 7 callback scene on the same
   ticket) / complete.
3. **Provider schedule-change board** — fictional Dr. Lee Thursday
   day list, staff-assigned contact tiers (explicitly not clinical),
   batch awaiting staff approval, offers only after approval,
   accept/waitlist/callback/decline outcomes in-call and on board,
   partial responses keep the batch open, nobody left
   "cancelled, unknown", never silently cancels.
4. **Complaints/feedback** — service/care/safety/feedback, empathetic
   intake, no admission/liability language, manager queue + callback
   promise, CPSO information given neutrally, urgent safety →
   Urgent ticket + Phase 9 human guidance immediately.
5. **Non-patient callers** — wrong number (polite close, nothing
   disclosed, no ticket), vendor/delivery office message,
   sales/solicitor declined, insurer/lawyer/employer consent gate
   (confirms nobody is a patient), other clinic/lab circle-of-care
   staff verification.
6. **Caregiver/proxy consent** — recorded simulated consent with
   scope; present → scope-honoured help (messages-only scope offers
   no appointment help); absent/revoked/pending → message-taking
   only + staff review, nothing disclosed or changed; consent
   capture behind identity gate, pending until staff confirm;
   staff confirm/revoke, revocation honoured immediately.
7. **Language/interpreter** — preference capture + human interpreter
   booking task (visit/callbacks/preference-only); PIP does not
   interpret; preference persists on file after the task closes.
8. **Accessibility** — large print, plain language, TTY/relay note,
   support person, quiet waiting area; format/support staff task;
   no fake TTY/relay/ASL service; preference persists.

Entry chip "Queue, messages & preferences" in-call; operations
section with all eight queues; Command Center summary; ticket
fields `opsKind/opsState/opsQueue/opsDetail/opsTurnaround` synced
panel = inbox = search = CSV/JSON = timeline = Command Center =
hero activity; generic inbox resolve closes the linked record
without implying any complaint-review/consent/cancellation decision;
persistence + two-tab sync; `?fresh=1` / clear resets the store.
Matcher frozen (`git diff 5c97df8 -- app/matcher.tsx` = 0 bytes);
voice commits only on exact whitelist replies, urgent interrupts
to Phase 9.

## Deviations (honest shape, from spec)

- Mass-reschedule day list is a fictional operations-store list; it
  never mutates/cancels lifecycle-board appointments.
- Wrong-number call files no ticket (no patient, nothing to
  action); the closed record stays visible in the section.
- Manager queue is owned by the existing reception identity (no
  separate manager in the demo staff list), labelled as such.
- Voicemail messages are synthetic sample summaries by chip; no
  audio is recorded; aging labels are simulated sample values.

## Files

New: `app/operations.tsx` (77,824 B), `app/operations-board.tsx`,
`docs/PHASE13.md`, `scripts/verify-phase13.mjs`,
`scripts/gen-voices-phase13.py`, 27 Kokoro MP3s
(9 lines × warm-us/warm-uk/calm, 47,853–82,797 B, speak =
on-screen). Modified: `app/demo.tsx` (91,768 B; inbox search/filter
toolbar moved verbatim to `app/panels.tsx` as `TicketSearchBar` to
fund wiring), `app/admin.tsx`, `app/business.tsx`, `app/hero.tsx`,
`app/panels.tsx`, `app/review.tsx`. All files ≤ 92,160 B cap.

## Tests (local production build, port 3198)

- Build clean; lint 0 errors, 7 pre-existing warnings.
- Phase 13 probe `scripts/verify-phase13.mjs`: **103/103 passed**
  on the shipped build (all flows + branches + negatives: consent
  absent/present/revoked/pending, identity-fail capture, mass
  partial responses + double-approve, voicemail duplicate/double
  schedule + Phase 7 callback scene, hold abandon→callback,
  urgent safety complaint, non-patient paths, preference
  persistence/update, generic resolve, search/CSV/JSON/downloads,
  reload, two-tab, fresh reset, Kokoro sizes, 1440/834/390 zero
  overflow, zero console errors).
- Regression all green: whitelist 630/630, Phase 9 57/57 + 20/20,
  rebrand 39/39 + 26/26, merge 20/20, Phase 10 70/70, 12/12,
  26/26, 91/91, 53/53, Phase 11 66/66 + 86/86, Phase 12 88/88 +
  independent 97/97 (plus fixround-independent 55/55). One
  wording regression found and fixed en route (generic-resolve
  outcome phrase restored verbatim, then Phase 12 reran green).

## Preview / production

- Preview (one attempt, `scripts/deploy-vercel.mjs`, target null):
  deployment `dpl_Go9VHmkFyBJyn8THdKgwyXZz86EH`,
  https://pip-ai-reception-desk-8r8b2mt31-rtumma756.vercel.app —
  verified HTTP 200 with Phase 13 operations copy in served HTML.
- Production untouched: no production deploy, no alias moved,
  never re-pinned to `dpl_Aou9dSGL3XwghmgRJmcLygbe4RTN`.
- Independent QA and the batched phone test remain parent-sequenced;
  not claimed here.
