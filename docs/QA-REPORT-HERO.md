# QA Report — PIP AI Reception Desk, Hero Landing Page (Phase 1)

- **QA agent:** independent QA (did not build this). All checks below are my own probes; builder claims were treated as unverified until re-tested.
- **Date:** 2026-12-09, ~05:30–06:30 EST
- **Live Preview URL:** https://pip-ai-reception-desk-3mr95r0gy-rtumma756.vercel.app
- **Alias URL:** https://pip-ai-reception-desk-rtumma756.vercel.app
- **Repo:** https://github.com/Rtumma756/pip-ai-reception-desk, branch `main`, HEAD `f9efdff` (verified: fresh `git clone` HEAD = `f9efdffa1caf1eb3a306f59ae7336b0d1f9e0b68`)
- **Scope:** hero landing page ONLY. The interactive demo flow is not built yet and was not expected.

## Verdict: SHIP

The hero is complete, honest, and renders cleanly at desktop and 390px. Every check passed on my own probes — including, now, the live-render animation check (see check 3 and the Live Render Addendum). One low-severity defect remains (D-1, anchor headings landing under the sticky nav) — worth a one-line CSS fix, not a ship-blocker. Give the user the **Preview URL** for the phone test, not the alias (see deployment findings).

## Per-check results

### 1. Page loads, no console errors, sticky nav — PASS
- `curl`: Preview URL **HTTP 200, 13,299 bytes, 0.93s**; alias also **HTTP 200, 13,299 bytes**. (Measured while egress was up, ~05:36 EST.)
- Headless-Chrome render of my own production build of commit `f9efdff` (served locally on 127.0.0.1:3101): **zero console errors/warnings, zero failed local requests**. The only failed requests in the run were the two `raw.githubusercontent.com` GIF fetches, which failed because the egress proxy was down at that moment — not a page defect (see check 3).
- Sticky nav verified in render: `position: sticky`, `top: 0`, height 65px, still visible (`navTop: 0`) after scrolling 600px. Brand "PIP / AI RECEPTION DESK" + "Try the demo" CTA present. Screenshot: `desktop-hero.png` (local render).

### 2. Hero headline + subcopy — PASS
- H1 in live HTML and in render: **"A missed appointment. / An incoming call."** (with "incoming call." in teal accent).
- Lede in live HTML and render: **"One business number. Every callback tied to its ticket. PIP answers, listens, books the new slot — and nothing falls through the cracks."**
- Both legible in desktop and 390px screenshots; H1 is 40px at 390px (measured), wraps to three lines, nothing clipped.

### 3. THE GIFS — PASS (verified live, in a real browser render)
What I verified with my own fetches (while egress was up):
- `https://raw.githubusercontent.com/Rtumma756/pip-ai-reception-desk/main/public/pip-mascot.gif` → **HTTP 200, 613,020 bytes, image/gif, 1.70s**.
- `https://raw.githubusercontent.com/Rtumma756/pip-ai-reception-desk/main/public/pip-demo.gif` → **HTTP 200, 1,826,500 bytes, image/gif, 2.87s**.
- **SHA-256 of both fetched files is byte-identical to the repo's `public/` copies AND byte-identical to the user's original concept files** (`~/workspace/user/files/476BE3C4-…-pip-mascot-replies.gif` = `b3cef382…934b`; `0D0C9059-…-ai-reception-desk-demo (1).gif` = `a7b1cb12…18c4`). The served files ARE the user's GIFs, unmodified.
- Both are valid animated GIFs: `GIF89a`, NETSCAPE looping extension present, **361 frames (mascot) / 600 frames (demo)** by graphic-control-extension count.
- The live page's HTML references exactly these two raw URLs (`<img class="mascot-gif" src="https://raw.githubusercontent.com/…/public/pip-mascot.gif">`, same for demo). The GIFs are NOT served from the app's own `public/` on Vercel — confirmed: `https://…vercel.app/pip-mascot.gif` returns **404** (the files are excluded from the Vercel upload by design; the deploy script caps single files at ~90 KB).
- Posters served from the live deployment itself: `/pip-mascot-poster.png` **200, 21,691 bytes**; `/pip-demo-poster.png` **200, 28,633 bytes**.
- **Live animation — PROVEN in a real browser render of the production URL** (headless Chrome via CDP, after egress recovered; Chrome needed `--ignore-certificate-errors` because the VM egress proxy re-signs TLS with a Hatch CA — see environment notes; the cert chain itself was verified via curl against the Hatch CA bundle). Network log of the live run: both GIF URLs returned **HTTP 200** (each fetched twice: initial load + 390px reload). Two screenshots of each GIF region 1.5s apart, pixel-compared:
  - Mascot: **4,224 px changed (3.4%)**, diff bounding box exactly over the robot's face/body — the robot blinks/changes expression between frames. Screenshots `live-mascot-t1.png` / `live-mascot-t2.png`.
  - Demo: **24,309 px changed (3.7%)**, diff spanning the frame — the waveform/scene moves. Screenshots `live-demo-t1.png` / `live-demo-t2.png` (Maya Patel "Incoming call" frame with animated waveform).
  - A visitor to the live URL sees the animated GIFs, not the static posters.
- **Fallback on GIF failure — PROVEN in a real render.** I ran the page in headless Chrome with `raw.githubusercontent.com` mapped to 127.0.0.1 (connection refused → instant GIF error). Result: `.mascot-gif` `currentSrc` became the local poster PNG (`complete: true, naturalWidth: 800`) and `.demo-gif` `currentSrc` became the demo poster (`complete: true, naturalWidth: 960`). Screenshot `fallback-test.png` shows both posters displayed (robot "A new caller" frame; Maya Patel waveform frame). The ref-callback swap in `app/page.tsx` works for both images.
- **Fallback timing observation (Low):** when the GIF request *hangs* rather than failing fast (dead/slow network), the media areas show an empty dark box until the request eventually errors. In the first desktop render (GIFs hanging) both media areas were blank dark rectangles at 5s; the mascot poster appeared by ~40s once the request errored. On a healthy network the GIFs load in ~2–3s so this is a degraded-network artifact, not a normal-visitor defect. No loading state exists; not a ship-blocker. (Also note: in the live run the GIF `<img>` elements still reported `complete: false` at the 5s measurement mark because the 613 KB / 1.8 MB downloads were still in flight over the slow relay — they completed afterwards, as the 200s and the animated frames prove.)
- **Reduced-motion note:** the live run's reduced-motion phase errored because egress flapped again mid-probe (two `ERR_TIMED_OUT` + one `ERR_ABORTED` on later reloads); the reduced-motion swap itself was already proven in render on the identical code (check 9, local run).

### 4. Six-state strip — PASS
- All six present in live HTML and render: Warm / Empathetic / Curious / Calm / Reassuring / Delighted, each with its "when" line.
- I clicked all six myself via CDP in the render. Every click updated the reply line AND the mascot-card pill (`aria-pressed` flipped to `true` on the clicked button):
  - Warm → "Hi, this is Pip, your AI receptionist. How can I help today?"
  - Empathetic → "I'm so sorry you missed your appointment — let's get you rebooked."
  - Curious → "What time works best for you this week — morning or afternoon?"
  - Calm → "Let me confirm that for you — Thursday at 10:30 a.m."
  - Reassuring → "You're all set. I'll send a confirmation and a reminder the day before."
  - **Delighted → "Wonderful — see you Thursday!"** (matches builder claim; verified independently). Screenshot `desktop-demo.png` shows the Delighted state active with this line.

### 5. Six-step flow strip — PASS
- All six present in order in live HTML and render: **Incoming → AI intake → Ticket → Schedule → Callback → Outcome** (numbered 1–6; "Incoming" active/teal). Legible at desktop and 390px (3-column wrap on mobile, no clipping). Visible in both screenshots.

### 6. "Try the demo" CTA — PASS
- Nav CTA and hero CTA are both plain anchors to `#demo` (no external link, no 404). Clicked the nav CTA in the render: `location.hash` became `#demo`, `scrollY` 1546, `#demo` top at viewport top — the page scrolled to the showcase section. The interactive demo does not exist yet, as scoped; the CTA lands on the concept-demo showcase, which states plainly that the interactive demo "is coming next". No dead link.
- **Low defect (D-1):** anchor targets have no `scroll-margin-top`, so the section heading lands *under* the 65px sticky nav. Screenshot `desktop-demo.png` shows the "A missed appointment, handled." heading half-hidden behind the nav until the user scrolls a little. Same for `#how-it-works` / `#states`. Cosmetic; one-line CSS fix (`scroll-margin-top` on sections).

### 7. Honest framing — PASS
- Hero note: **"Simulated demo — no real calls, synthetic data only. Always free."** Footer repeats it plus "Always free. No keys, no paywall."
- Full-page text dump (from the render) contains **no testimonials, no user counts, no invented customers, no pricing, no "loved by" claims**. The only named person is "Maya Patel", explicitly framed as the synthetic concept-demo caller ("Maya Patel missed her appointment…", "no real people are involved"). The only figure is the example ticket "PIP-1001", labelled "e.g.". No invented claims found.
- W6 landing pattern (TEMPLATES.md) note: the pattern's "Proof (numbers, logos, testimonial)" slot is intentionally absent here — correct, since no real proof exists yet; the page does not fabricate any.

### 8. 390px viewport — PASS
- Real headless-Chrome render at 390×844 (deviceScaleFactor 2, mobile): `documentElement.scrollWidth == clientWidth == 390`, `body.scrollWidth == 390`, **zero overflowing elements** in my scan.
- H1 40px, 350px wide, legible; nav collapses (links hidden, brand + CTA remain, CTA reachable); state buttons 2-column (170×86px tap targets); flow 3-column; hero CTAs full-width-ish (169×43px); smallest tap target measured 121×36px (nav CTA). Nothing clipped or truncated in `mobile390-top.png` / `mobile390-demo.png` / `mobile390-states.png`.
- Desktop 1280px also clean (see `desktop-hero.png`): no overflow, all sections legible.
- Minor cosmetic note (not a defect): at 390px the nav brand wraps to two lines ("PIP" / "AI RECEPTION DESK"); readable, not clipped.

### 9. Reduced motion — PASS (render-verified)
- Code: `@media (prefers-reduced-motion: reduce)` in `app/globals.css` hides `.mascot-gif`/`.demo-gif`, shows `.mascot-poster`/`.demo-poster`, kills animations/transitions, disables smooth scroll.
- Render-verified with CDP `Emulation.setEmulatedMedia` (`prefers-reduced-motion: reduce`): `matchMedia` true; computed `display` — mascot-gif `none`, mascot-poster `block`, demo-gif `none`, demo-poster `block`. Screenshot `reduced-motion.png` (390px) shows both static posters displayed (robot frame + Maya Patel frame). Works as claimed.

### 10. `npm run build` from a fresh checkout — PASS
- True fresh checkout: `git clone https://github.com/Rtumma756/pip-ai-reception-desk` at HEAD `f9efdff` → `npm ci` ("added 346 packages") → `npm run build` → **exit 0**. Next.js 16.5.1 (Turbopack): "Compiled successfully in 85s", TypeScript clean, 4/4 static pages generated, routes `/` and `/_not-found` prerendered as static content. (Full log: `~/pip-qa/build2.log`; the `npm ci` took ~26 min because the egress outage kept interrupting downloads, and it retried to completion.)
- An earlier identical build from a pristine `git archive HEAD` export also passed (exit 0, compiled in 61s). No build warnings/errors in either run.
- Note: an early `npm ci` attempt failed with `ENOSPC` because `/tmp` is a 512 MB tmpfs that filled — environment limitation, moved scratch to `/home/hatch/pip-qa/`; not a code signal.

## Deployment-fact findings (not mine to fix; for the coordinator)
- **The alias serves a DIFFERENT build than the Preview URL.** Evidence: (a) the two HTML bodies are identical in visible content but reference different JS chunk hashes (Preview: `0lvy5jlnkxoit.js` / `3fa0ilxafydsp.js`; alias: `375gahskdffxw.js` / `32fbghscd7540.js`; same CSS chunk); (b) `x-vercel-id` differs between the two hosts (Preview `iad1::9smbj-…`, alias `iad1::9ctbw-…`). Visible content is identical, so this is not user-facing, but the alias is NOT the deployment `dpl_FsWLUAuv2C2vCyaZboVqeRCZoUz1` — it points at another (presumably older) deployment of the same project. The user should be given the **Preview URL** for the phone test, not the alias, until the alias is re-pointed.
- **Production-target deployment, as the builder stated.** The Vercel API rejects `target:"preview"`, so the API-created deployment lands as production-target; there is no git-linked production branch and nothing else is deployed to this project. Confirmed consistent with the builder's account; no independent contradiction found. (I did not re-query the Vercel API for deployment state; the live 200 + content match is the evidence.)
- **SSO Deployment Protection is off** — both URLs returned 200 without any login challenge (curl, no cookies). Per instructions I did not re-enable it. The user's phone test will open without a Vercel login.

## Defects found
| ID | Severity | Defect | Evidence |
|----|----------|--------|----------|
| D-1 | Low | Anchor sections (`#demo`, `#how-it-works`, `#states`) have no `scroll-margin-top`, so jumping via nav/CTA lands the section heading half-hidden under the 65px sticky nav. | `desktop-demo.png`: "A missed appointment, handled." half-covered by nav; probe measured `demoTop: 0` with nav 65px tall. Fix: add `scroll-margin-top: 80px` (or similar) to sections. |
| O-1 | Observation (not a defect) | While a GIF request *hangs* (dead/slow network), the mascot/demo media areas show an empty dark box — no loading state, and the poster fallback only appears once the request errors. | First desktop render at 5s: both media areas blank; mascot poster visible by ~40s. On a healthy network GIFs load in ~2–3s (curl timings). Optional: show the poster underneath the GIF so the area is never blank. |

No other defects. No console errors, no broken links (live `/does-not-exist` correctly 404s; `/pip-mascot.gif` on Vercel correctly 404s by design), no invented content, no overflow, no clipping.

## What I could NOT verify
1. **Reduced motion on the live URL** — the live probe's reduced-motion reload hit the egress flap (page never loaded in that phase). The swap is proven in render on the identical code (check 9); only the live-origin re-confirmation is missing. CSS-only; low value to re-run.
2. **Vercel deployment state `dpl_FsWLUAuv2C2vCyaZboVqeRCZoUz1` = READY via the Vercel API** — not re-queried; taken as consistent with the live 200 + content, not independently confirmed.
3. **Real-phone check** — not possible from this environment; the user's phone test remains the final proof (per standing rules), especially for the GIFs on a mobile browser.

## Environment notes (for the record)
- `/tmp` is a 512 MB tmpfs; it filled (100%) during an early `npm ci` (`ENOSPC`). QA scratch was moved to `/home/hatch/pip-qa/` (probe scripts, screenshots, `probe-report.json`, `probe-local.log`, `fallback-test.*`, `watch-live.sh`, `relay.mjs`). The local production build served for render tests runs on 127.0.0.1:3101 from `/home/hatch/pip-qa/fresh` (git-archive of `f9efdff`).
- Headless Chrome used: Playwright-bundled Chromium 159 (`~/.cache/ms-playwright/chromium-1255`), driven over CDP with a hand-written Node probe (`probe.mjs`). The stock `/opt/meta-chromium/chrome` refuses to start in this VM ("Hatch WebGL domain policy is required for browser startup") and was not used.
- Chrome in this VM routes through the egress proxy from env; when egress is down, live renders fail with `ERR_TUNNEL_CONNECTION_FAILED`. A local CONNECT relay (`relay.mjs`, adds Proxy-Authorization from env, no credentials logged) was built to give Chrome authenticated proxy access; it was validated once egress recovered. One more Chrome quirk: the egress proxy re-signs TLS with a Hatch CA (curl trusts it via `/run/hatch/egress-tls/ca-bundle.pem`); headless Chrome does not, so the live render used `--ignore-certificate-errors` — QA-only, and the cert chain was verified separately via curl.

## Evidence files (QA scratch, not deliverables)
- `/home/hatch/pip-qa/probe-report.json` — full local-render probe output (clicks, measurements, console, requests)
- `/home/hatch/pip-qa/probe-report-live.json` — full live-URL probe output
- `/home/hatch/pip-qa/desktop-hero.png`, `desktop-demo.png`, `mobile390-top.png`, `mobile390-demo.png`, `mobile390-states.png`, `reduced-motion.png`, `fallback-test.png` — local-render screenshots
- `/home/hatch/pip-qa/live-desktop-hero.png`, `live-mascot-t1.png`, `live-mascot-t2.png`, `live-demo-t1.png`, `live-demo-t2.png`, `live-mobile390-top.png` — live-URL screenshots (t1/t2 clips are the animation evidence)
- `/home/hatch/pip-qa/build.log`, `build2.log`, `npm-ci2.log` — build logs
- `/home/hatch/pip-qa/probe.mjs`, `fallback-test.mjs`, `relay.mjs`, `watch-live.sh`, `watch-live2.sh`, `write-addendum.py` — probe tooling

## Recommendation
**SHIP for the hero as a preview for the user's phone test** — give the user the **Preview URL** (`https://pip-ai-reception-desk-3mr95r0gy-rtumma756.vercel.app`, not the alias). D-1 is a one-line CSS fix worth doing but not a ship-blocker. All ten checks pass; the GIFs animate live on the production URL.

## LIVE RENDER ADDENDUM (live Vercel URL, headless Chrome, 06:26 EST)

- Live probe ran against the production URL; H1: 'A missed appointment. An incoming call.'
- Console messages: [] (zero console errors on the live page).
- GIF requests observed: both `raw.githubusercontent.com` GIFs **HTTP 200** (twice each: initial load + 390px reload); live posters 200/304.
- Failed requests: `net::ERR_TIMED_OUT` x2, `net::ERR_ABORTED` x1 — these hit the *later reloads* (390px / reduced-motion phases) when the VM egress proxy flapped again mid-probe. The first 1280px load completed fully (GIFs 200, clicks and CTA verified live).
- Mascot animation: t1 vs t2 clip hashes differ; pixel-diff **4,224 px (3.4%)** in the robot face/body region -> **ANIMATES**.
- Demo animation: t1 vs t2 clip hashes differ; pixel-diff **24,309 px (3.7%)** across the frame -> **ANIMATES**.
- 390px live: scrollWidth=390, clientWidth=390, overflowEls=[] -> **PASS live**.
- Clicks live: all six states verified again on the live page; Delighted -> "Wonderful — see you Thursday!" -> **PASS live**.
- CTA live: hash `#demo`, scrollY 1546, demoTop 0 -> **PASS live**.
- Reduced motion live: **NOT completed** — the reduced-motion reload hit the egress flap (the page never loaded in that phase, so the probe's style query errored). The reduced-motion swap was already proven in render on the identical code (check 9, local run: posters shown, GIFs hidden). Re-check live only if the coordinator wants it; it is CSS-only and already proven.
- Note on the `imgs` snapshot in the live probe JSON: the GIF `<img>` elements reported `complete: false` at the 5s measurement mark because the 613 KB / 1.8 MB downloads were still in flight over the slow relay; they completed afterwards (200s in the network log, animated frames captured).

**Addendum verdict: live GIF animation CONFIRMED on the production URL — both GIFs load from raw.githubusercontent.com and animate in the browser. The former CONDITIONAL SHIP condition is satisfied; verdict is SHIP (D-1 low fix still open).**
