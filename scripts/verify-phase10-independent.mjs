// Phase 10 INDEPENDENT QA probe — fresh inputs/branches, not builder's.
// Headless, stubbed SpeechRecognition, external routes aborted.
// Run: node scripts/verify-phase10-independent.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/hatch/workspace/.pwtest/package.json");
const { chromium } = require("playwright");
const BASE = process.argv[2] || "http://localhost:3198";
const results = []; const consoleErrors = [];
const check = (n, ok, d = "") => { results.push({ n, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? " — " + d : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();

async function freshPage(viewport = { width: 1440, height: 950 }) {
  const ctx = await browser.newContext({ timezoneId: "America/Toronto", viewport, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) consoleErrors.push(m.text()); });
  page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
  await page.clock.install({ time: new Date("2026-12-11T15:08:00Z") });
  await page.addInitScript(() => {
    window.__nextPhrase = "";
    class StubSR { start() { const p = window.__nextPhrase; setTimeout(() => { if (this.onresult && p) this.onresult({ results: [{ 0: { transcript: p }, isFinal: true }] }); }, 30); } stop() {} abort() {} }
    window.SpeechRecognition = StubSR; window.webkitSpeechRecognition = StubSR;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => ({ getTracks: () => [{ stop() {} }] });
  });
  await page.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page.goto(BASE + "/?fresh=1", { waitUntil: "domcontentloaded" });
  await sleep(900);
  try { await page.getByRole("button", { name: /Skip tour/ }).first().click({ timeout: 1500 }); await sleep(300); } catch {}
  const h = {
    ctx, page,
    click: async (name) => { await page.getByRole("button", { name, exact: false }).first().click(); await sleep(450); },
    clickExact: async (name) => { await page.getByRole("button", { name, exact: true }).first().click(); await sleep(450); },
    label: async (label) => { await page.getByLabel(label, { exact: false }).first().click(); await sleep(450); },
    text: () => page.evaluate(() => document.body.innerText),
    lcText: () => page.evaluate(() => document.querySelector("#lifecycle")?.innerText || ""),
    tickets: () => page.evaluate(() => window.__pipTickets()),
    store: () => page.evaluate(() => window.__pipLifecycle()),
    speak: async (phrase) => {
      const stop = page.getByRole("button", { name: /Listening… tap to stop/ }).first();
      if (await stop.count()) { await stop.click(); await sleep(300); }
      await page.evaluate((p) => { window.__nextPhrase = p; }, phrase);
      await page.getByRole("button", { name: /Tap to speak/ }).first().click(); await sleep(550);
    },
    appt: async (id) => (await h.store()).appointments.find((a) => a.id === id),
    scrollLc: async () => { await page.locator("#lifecycle").scrollIntoViewIfNeeded(); await sleep(200); },
  };
  return h;
}

/* ===== A. Seed, honesty, summary board = Command Center ===== */
{
  const h = await freshPage(); const t = await h.text(); const lc = await h.lcText();
  check("A1 seed labelled synthetic/sample", /synthetic people/.test(lc) && /Sample seed \(synthetic\)/.test(lc));
  check("A2 every reminder row honest label x3", (lc.match(/Simulated reminder — no real SMS or email was sent/g) || []).length >= 3,
    String((lc.match(/Simulated reminder — no real SMS or email was sent/g) || []).length));
  check("A3 grace rule stated 10 + staff decide", /up to 10 minutes/.test(lc) && /front desk decides/.test(lc));
  const boardSum = lc.match(/(\d+) booked · (\d+) open · (\d+) waiting · (\d+) offers? pending · (\d+) reminders? pending · (\d+) no-shows? to follow up · (\d+) late decisions? pending/);
  const cc = t.match(/Shared schedule board: (\d+) booked · (\d+) open · (\d+) on\s*the waitlist · (\d+) backfill offers? pending · (\d+) simulated reminders? awaiting a\s*response · (\d+) no-shows? awaiting\s*follow-up · (\d+) late-arrival\s*decisions? pending/);
  check("A4 board summary = CC summary", !!boardSum && !!cc && boardSum.slice(1).join() === cc.slice(1).join(),
    `board=${boardSum?.slice(1)} cc=${cc?.slice(1)}`);
  check("A5 seed counts derived (6 booked/5 open/2 wait/0 offer/3 rem/1 noshow/0 late)",
    boardSum?.slice(1).join() === "6,5,2,0,3,1,0", boardSum?.slice(1).join());
  check("A6 no invented fee amount in lifecycle", !/\$\s?\d/.test(lc));
  check("A7 waitlist fair order seeds", /#1 Elena Petrova/.test(lc) && /#2 Chris Novak/.test(lc));
  await h.ctx.close();
}

/* ===== B. Confirm overlay: voice rejection, exact voice, abandon ===== */
{
  const h = await freshPage();
  await h.click("Reschedule / cancel"); await h.click("Answer the call");
  await h.click("Confirm my appointment");
  let t = await h.text();
  check("B1 confirm ask Fri 11 + capture present", /booked for Friday at 11:00/.test(t) && /Tap to speak/.test(t));
  for (const phrase of ["No, I won't be there", "Yes but cancel it instead", "Maybe, not sure yet"]) {
    await h.speak(phrase); t = await h.text();
    check(`B2 rejection clarifies, overlay stays: "${phrase}"`, /didn't match any reply/.test(t) && /Yes, I'll be there/.test(t));
  }
  check("B3 rejections confirm nothing on board", (await h.appt("fri-1100")).status === "booked");
  await h.speak("What should I bring?");
  check("B4 bring voice exact -> settings answer", /Please bring:/.test(await h.text()));
  await h.click("Back to my call");
  t = await h.text();
  check("B5 abandon returns to exact beat", /I need to change my appointment/.test(t));
  await h.click("Confirm my appointment");
  await h.speak("Yes, I'll be there");
  t = await h.text();
  const tk = await h.tickets();
  check("B6 exact-chip voice confirms + done line", t.includes("Perfect — you're confirmed.") && (await h.appt("fri-1100")).status === "confirmed");
  check("B7 confirm ticket fields+timeline", tk.some((x) => x.lifecycleKind === "confirm" && /Confirmed on the call/.test(x.lifecycleState || "")
    && (x.timeline || []).some((e) => e.type === "appointment-confirmed")));
  await h.click("Back to my call");
  await h.ctx.close();
}

/* ===== C. Change request stays booked; then Sam reschedule frees+offers ===== */
{
  const h = await freshPage();
  await h.click("Reschedule / cancel"); await h.click("Answer the call");
  await h.click("Confirm my appointment"); await h.click("I need to change it");
  let t = await h.text(); const tk = await h.tickets();
  const ch = tk.find((x) => /Change requested/.test(x.lifecycleState || ""));
  check("C1 change line + stays booked", t.includes("stays booked until staff confirm") && (await h.appt("fri-1100")).patient === "Sam Rivera");
  check("C2 change ticket needs human Priya", !!ch && ch.needsHuman === true && /Priya/.test(ch.assignee||""), ch ? `${ch.assignee} needsHuman=${ch.needsHuman}` : "none");
  await h.click("Back to my call");
  await h.click("I need to change my appointment"); await h.click("Sam Rivera");
  await h.click("Move it to Thursday morning"); await h.click("Yes, that's perfect");
  try { await h.click("No callback needed"); } catch {}
  await h.click("Thank you!");
  await sleep(600);
  const s = await h.store();
  check("C3 Sam move frees Fri11 + offers Elena", (await h.appt("fri-1100")).status === "open"
    && s.offers.some((o) => o.status === "pending" && o.patient === "Elena Petrova" && o.apptId === "fri-1100"));
  check("C4 Sam reminder stale no buttons", /appointment already changed — no action needed/.test(await h.lcText())
    && (await h.page.getByLabel("Confirm reminder for Sam Rivera").count()) === 0);
  await h.ctx.close();
}

/* ===== D. No-booking confirm -> person branch ===== */
{
  const h = await freshPage();
  await h.click("Answer the call");
  try { await h.click("Got it"); } catch {}
  await h.click("Confirm my appointment");
  let t = await h.text();
  check("D1 confirm-none exact + no ticket", t.includes("I don't see a booked appointment on this call yet") && (await h.tickets()).length === 0);
  await h.speak("Speak to a person about it");
  t = await h.text();
  check("D2 person branch -> handoff offer", /get someone on the line|Speak to a person|human/i.test(t), t.slice(0, 0));
  await h.ctx.close();
}

/* ===== E. Reminders: confirm/reschedule-abandon/reschedule/cancel, double offer ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Confirm reminder for Nadia Hassan");
  check("E1 reminder confirm resolved+board", (await h.tickets()).some((x) => x.caller === "Nadia Hassan" && x.status === "Resolved" && x.lifecycleKind === "reminder")
    && (await h.appt("thu-0900")).status === "confirmed");
  check("E2 answered reminder buttons gone", (await h.page.getByLabel("Confirm reminder for Nadia Hassan").count()) === 0);
  await h.label("Reschedule reminder for Grace Liu"); await h.click("Keep my appointment");
  check("E3 reschedule abandon keeps Grace Fri9:30, reminder still pending",
    (await h.appt("fri-0930")).patient === "Grace Liu"
    && (await h.store()).reminders.find((r) => r.patient === "Grace Liu").status === "pending");
  await h.label("Reschedule reminder for Grace Liu");
  await h.label("Move Grace Liu to Thursday at 2:00 p.m.");
  let s = await h.store();
  check("E4 Grace moved Thu2pm, Fri9:30 offered Elena", (await h.appt("thu-pm")).patient === "Grace Liu"
    && s.offers.some((o) => o.status === "pending" && o.patient === "Elena Petrova" && o.apptId === "fri-0930"));
  await h.label("Cancel appointment from reminder for Sam Rivera");
  s = await h.store();
  const elenaPending = s.offers.filter((o) => o.status === "pending" && o.patient === "Elena Petrova");
  check("E5 one person holds at most one pending offer", elenaPending.length === 1,
    `Elena pending offers=${elenaPending.length} (${elenaPending.map((o) => o.slotLabel).join(" + ")})`);
  // accept both if present -> double-booked person?
  if (elenaPending.length > 1) {
    await h.label("Accept backfill offer for Elena Petrova");
    await h.label("Accept backfill offer for Elena Petrova");
    s = await h.store();
    const elenaAppts = s.appointments.filter((a) => a.patient === "Elena Petrova" && (a.status === "booked" || a.status === "confirmed"));
    check("E6 accepting two offers does not double-book Elena", elenaAppts.length === 1,
      `Elena holds ${elenaAppts.map((a) => a.slotLabel).join(" + ")}`);
  }
  await h.ctx.close();
}

/* ===== F. Staff cancel Thu slot: automatic offer? preference/fair order ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Mark Tom Becker Thursday at 11:30 a.m. cancelled simulated");
  let s = await h.store();
  check("F1 staff cancel frees slot + ticket", (await h.appt("thu-1130")).status === "open"
    && (await h.tickets()).some((x) => x.caller === "Tom Becker" && x.status === "Cancelled"));
  check("F2 freed slot automatically offered to waitlist head", s.offers.some((o) => o.status === "pending" && o.apptId === "thu-1130"),
    `pending=${JSON.stringify(s.offers.filter((o) => o.status === "pending"))} waitlist=${s.waitlist.filter((w) => w.status === "waiting").map((w) => w.patient + ":" + w.preference)}`);
  await h.label("Offer Thursday at 11:30 a.m. to waitlist");
  s = await h.store();
  check("F3 staff offer-again reaches Elena", s.offers.some((o) => o.status === "pending" && o.patient === "Elena Petrova" && o.apptId === "thu-1130"));
  await h.label("Decline backfill offer for Elena Petrova");
  s = await h.store();
  check("F4 decline passes to next in line (Chris)", s.offers.some((o) => o.status === "pending" && o.patient === "Chris Novak" && o.apptId === "thu-1130"),
    `pending=${JSON.stringify(s.offers.filter((o) => o.status === "pending").map((o) => o.patient))}`);
  check("F5 decliner keeps #1", /#1 Elena Petrova/.test(await h.lcText()));
  await h.ctx.close();
}

/* ===== G. Waitlist join fresh: preference, duplicate case, blank, leave ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.click("Join waitlist (simulated)");
  check("G1 blank join refused in words", /synthetic name/.test(await h.lcText()) && (await h.store()).waitlist.filter((w) => w.status === "waiting").length === 2);
  await h.page.getByLabel("Waitlist name, synthetic").fill("Zara Ahmed");
  await h.page.getByLabel("Waitlist preference").selectOption("afternoon");
  await h.page.getByLabel("Later appointment, optional").fill("Monday at 11:00 a.m.");
  await h.click("Join waitlist (simulated)");
  check("G2 Zara joins #3 afternoon", /#3 Zara Ahmed/.test(await h.lcText()));
  await h.page.getByLabel("Waitlist name, synthetic").fill("zara ahmed");
  await h.click("Join waitlist (simulated)");
  check("G3 duplicate (case-insensitive) refused", /already on the waitlist/.test(await h.lcText())
    && (await h.store()).waitlist.filter((w) => w.patient.toLowerCase() === "zara ahmed" && w.status === "waiting").length === 1);
  await h.label("Remove Zara Ahmed from waitlist");
  const tk = await h.tickets();
  check("G4 leave ticketed resolved", tk.some((x) => x.caller === "Zara Ahmed" && x.status === "Resolved" && /Left waitlist/.test(x.lifecycleState || "")));
  await h.ctx.close();
}

/* ===== H. Expiry chain + accept chain (fresh slots) ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Grace Liu");
  let s = await h.store();
  check("H1 reminder cancel offers Elena Fri9:30 keep-later stated",
    s.offers.some((o) => o.status === "pending" && o.patient === "Elena Petrova")
    && /later appointment \(Friday at 1:30 p\.m\.\) stays booked until they accept/.test(await h.lcText())
    && (await h.appt("fri-1330")).patient === "Elena Petrova");
  await h.label("Simulate offer expiry for Elena Petrova");
  s = await h.store();
  check("H2 expiry passes to Chris, Elena keeps place", s.offers.some((o) => o.status === "pending" && o.patient === "Chris Novak")
    && /#1 Elena Petrova/.test(await h.lcText()));
  await h.label("Accept backfill offer for Chris Novak");
  s = await h.store();
  check("H3 Chris accept Fri9:30, Mon freed (chain, no waiter left matching?)",
    (await h.appt("fri-0930")).patient === "Chris Novak" && (await h.appt("mon-1000")).status === "open",
    `mon offer=${JSON.stringify(s.offers.filter((o) => o.status === "pending").map((o) => o.patient + "@" + o.slotLabel))}`);
  await h.ctx.close();
}

/* ===== I. Stale accept (simulated two-tab race via store) ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Grace Liu");
  await h.page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("pip-lifecycle-v1"));
    const a = s.appointments.find((x) => x.id === "fri-0930");
    a.patient = "Walk-in Patient"; a.status = "booked";
    localStorage.setItem("pip-lifecycle-v1", JSON.stringify(s));
  });
  await h.page.reload({ waitUntil: "domcontentloaded" }); await sleep(900);
  await h.scrollLc();
  await h.label("Accept backfill offer for Elena Petrova");
  const s = await h.store();
  check("I1 stale accept refused in words + offer expired + holder kept",
    /no longer free/.test(await h.lcText()) && !s.offers.some((o) => o.status === "pending")
    && (await h.appt("fri-0930")).patient === "Walk-in Patient");
  await h.ctx.close();
}

/* ===== J. Late: settings grace edit changes rule (30 then 5) ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.page.getByLabel("Late-arrival grace period in minutes").fill("30");
  await h.click("Save profile"); await sleep(300);
  check("J1 grace 30 stated on board", /up to 30 minutes/.test(await h.lcText()));
  await h.scrollLc();
  await h.label("Report Tom Becker running 25 minutes late");
  let tk = await h.tickets();
  check("J2 25min within grace30, no staff decision", tk.some((x) => x.caller === "Tom Becker" && x.lifecycleState === "Within grace (simulated)" && !x.needsHuman));
  await h.page.getByLabel("Late-arrival grace period in minutes").fill("5");
  await h.click("Save profile"); await sleep(300); await h.scrollLc();
  await h.label("Report Grace Liu running 8 minutes late");
  tk = await h.tickets();
  check("J3 8min beyond grace5 -> staff decision needs human Priya",
    tk.some((x) => x.caller === "Grace Liu" && x.lateMinutes === 8 && x.needsHuman && /Priya/.test(x.assignee || "")),
    JSON.stringify(tk.filter((x) => x.lifecycleKind === "late").map((x) => [x.caller, x.lateMinutes, x.assignee, x.needsHuman])));
  await h.page.reload({ waitUntil: "domcontentloaded" }); await sleep(900);
  check("J4 grace setting persists reload", /up to 5 minutes/.test(await h.lcText()));
  await h.ctx.close();
}

/* ===== K. Late voice + duplicate late report + decisions ===== */
{
  const h = await freshPage();
  await h.click("Reschedule / cancel"); await h.click("Answer the call");
  await h.click("running late");
  let t = await h.text();
  check("K1 late ask + grace + capture", t.includes("How many minutes away are you?") && /Grace period: 10 minutes/.test(t) && /Tap to speak/.test(t));
  await h.speak("I'm running really late, sorry");
  check("K2 vague late voice clarifies, stores no late ticket", /didn't match any reply/.test(await h.text())
    && !(await h.tickets()).some((x) => x.lifecycleKind === "late"));
  await h.speak("About 10 minutes");
  t = await h.text();
  check("K3 exact label 10min = within grace (boundary)", t.includes("within the grace period"));
  await h.click("Back to my call"); await h.scrollLc();
  await h.label("Report Tom Becker running 25 minutes late");
  await h.label("Report Tom Becker running 25 minutes late");
  let tk = await h.tickets();
  const tomLate = tk.filter((x) => x.caller === "Tom Becker" && x.lifecycleKind === "late" && /Staff decision pending/.test(x.lifecycleState || ""));
  check("K4 duplicate late report creates one staff-decision ticket", tomLate.length === 1, `count=${tomLate.length}`);
  await h.label("See Tom Becker anyway staff override");
  tk = await h.tickets();
  check("K5 override checked-in-late + needsHuman cleared",
    (await h.appt("thu-1130")).status === "checked-in-late"
    && tk.filter((x) => x.caller === "Tom Becker" && x.lifecycleKind === "late").every((x) => !/Staff decision pending/.test(x.lifecycleState || "")),
    JSON.stringify(tk.filter((x) => x.caller === "Tom Becker").map((x) => x.lifecycleState)));
  await h.ctx.close();
}

/* ===== L. Late rebook / waitlist decisions + duplicate waitlist via late ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Report Elena Petrova running 25 minutes late");
  await h.label("Add Elena Petrova to waitlist after late arrival");
  let s = await h.store();
  const elenaWait = s.waitlist.filter((w) => w.patient === "Elena Petrova" && w.status === "waiting");
  check("L1 late->waitlist does not duplicate existing waiter", elenaWait.length === 1, `entries=${elenaWait.length}`);
  await h.label("Report Grace Liu running 25 minutes late");
  await h.label("Rebook Grace Liu after late arrival");
  s = await h.store();
  check("L2 late rebook moves Grace to open slot, old freed",
    s.appointments.some((a) => a.patient === "Grace Liu" && a.id !== "fri-0930") && (await h.appt("fri-0930")).status === "open");
  await h.ctx.close();
}

/* ===== M. No-show barriers / fee / unwell / decline ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Barrier Transport for Ruth Adler");
  await h.label("Request fee review for Ruth Adler");
  await h.label("Request fee review for Ruth Adler");
  let tk = await h.tickets();
  const ruth = tk.find((x) => x.caller === "Ruth Adler" && x.lifecycleKind === "no-show");
  const feeEvents = (ruth?.timeline || []).filter((e) => /Fee review/.test(e.label)).length;
  check("M1 fee review needs human, no amount, double-tap one event",
    !!ruth && ruth.needsHuman && !/\$\d/.test(ruth.outcome) && feeEvents === 1, `feeEvents=${feeEvents} needsHuman=${ruth?.needsHuman}`);
  await h.label("Barrier Forgot for Ruth Adler");
  tk = await h.tickets();
  const ruth2 = tk.find((x) => x.id === ruth.id);
  check("M2 barrier after fee-review keeps fee human flag", ruth2.needsHuman === true && ruth2.barrier === "Forgot",
    `needsHuman=${ruth2.needsHuman} state=${ruth2.lifecycleState}`);
  await h.label("Rebook Ruth Adler after no-show");
  await h.label("Rebook Ruth Adler to Wednesday at 9:15 a.m.");
  check("M3 Ruth rebooked Wed9:15 queue closed", (await h.appt("wed-am")).patient === "Ruth Adler"
    && (await h.appt("tue-1000")).followUp === "Closed");
  await h.ctx.close();
}
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Mark Nadia Hassan Thursday at 9:00 a.m. no-show simulated");
  check("M4 mark no-show: queue + no backfill note", /Slot time passed — no backfill/.test(await h.lcText())
    && !(await h.store()).offers.some((o) => o.apptId === "thu-0900" && o.status === "pending"));
  await h.label("Barrier Feeling unwell for Nadia Hassan");
  let tk = await h.tickets();
  const nadia = tk.find((x) => x.caller === "Nadia Hassan" && x.barrier === "Feeling unwell");
  const lc = await h.lcText();
  check("M5 unwell -> Nurse Alex needs human, no advice wording",
    !!nadia && nadia.needsHuman && nadia.assignee === "Nurse Alex"
    && !/take (a|some)|rest up|drink|medication|symptom/i.test(lc));
  await h.label("Request fee review for Nadia Hassan");
  tk = await h.tickets();
  const nadia2 = tk.find((x) => x.id === nadia.id);
  check("M6 fee review routed Priya (spec) / human retained", /Priya/.test(nadia2.assignee || "") && nadia2.needsHuman,
    `assignee=${nadia2.assignee}`);
  await h.label("Decline follow-up for Nadia Hassan");
  tk = await h.tickets();
  check("M7 decline closes, no repeat contact state, buttons gone",
    /no repeat contact/i.test(tk.find((x) => x.id === nadia.id).lifecycleState || "")
    && (await h.page.getByLabel("Decline follow-up for Nadia Hassan").count()) === 0);
  await h.ctx.close();
}
{
  const h = await freshPage(); await h.scrollLc();
  for (const b of ["Work or school", "Cost concern", "Other", "Prefer not to say"]) {
    await h.label(`Barrier ${b} for Ruth Adler`);
    const tk = await h.tickets();
    check(`M8 barrier variant captured: ${b}`, tk.some((x) => x.caller === "Ruth Adler" && x.barrier === b));
  }
  await h.label("Add Ruth Adler to waitlist after no-show");
  const s = await h.store();
  check("M9 no-show join waitlist tail", s.waitlist.some((w) => w.patient === "Ruth Adler" && w.status === "waiting")
    && /#3 Ruth Adler/.test(await h.lcText()));
  await h.ctx.close();
}

/* ===== N. Double-held scenario slot flagged ===== */
{
  const h = await freshPage();
  // Maya books Thu 10:30
  await h.click("Answer the call"); try { await h.click("Got it"); } catch {}
  await h.click("I missed my appointment"); await h.click("Maya Patel"); await h.click("It ends in 2");
  await h.click("Thursday morning works"); await h.click("Yes, that's perfect");
  try { await h.click("No callback needed"); } catch {}
  await h.click("Thank you!"); await sleep(500);
  check("N1 Maya booking lands Thu10:30 board", (await h.appt("thu-am")).patient === "Maya Patel",
    JSON.stringify(await h.appt("thu-am")));
  await h.page.evaluate(() => window.scrollTo(0, 0));
  await h.click("Try another scenario");
  await h.click("New-patient booking"); await h.click("Answer the call");
  await h.click("I'd like to book a first visit"); await h.click("Jordan Lee");
  await h.click("A check-up — Thursday morning"); await h.click("Yes, that's perfect");
  try { await h.click("No callback needed"); } catch {}
  await h.click("Thank you!"); await sleep(600);
  const a = await h.appt("thu-am"); const lc = await h.lcText();
  check("N2 second holder flagged staff review, first holder kept",
    a.patient === "Maya Patel" && /also referenced by 1 demo ticket/.test(lc), `patient=${a.patient} refs=${a.ticketRefs}`);
  const tk = await h.tickets();
  check("N3 multi-call ids unique", new Set(tk.map((x) => x.id)).size === tk.length, `${tk.length} tickets`);
  await h.ctx.close();
}

/* ===== O. Reset resurrects? Clear / fresh ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Cancel appointment from reminder for Sam Rivera");
  let s = await h.store();
  check("O1 pre-reset offer pending Elena Fri11", s.offers.some((o) => o.status === "pending" && o.patient === "Elena Petrova"));
  await h.click("Reset simulated schedule"); await sleep(400);
  s = await h.store(); const tk = await h.tickets();
  check("O2 reset restores seed board", (await h.appt("fri-1100")).patient === "Sam Rivera" && s.offers.length === 0);
  check("O3 reset leaves no orphan pending-offer ticket state",
    !tk.some((x) => x.lifecycleKind === "backfill" && /Offer pending/.test(x.lifecycleState || "")),
    JSON.stringify(tk.filter((x) => x.lifecycleKind === "backfill").map((x) => x.lifecycleState)));
  await h.page.getByLabel("Waitlist name, synthetic").fill("Reset Tester");
  await h.click("Join waitlist (simulated)"); await sleep(500);
  const tk2 = await h.tickets();
  check("O4 post-reset ticket change does not duplicate backfill offer",
    tk2.filter((x) => x.lifecycleKind === "backfill").length === tk.filter((x) => x.lifecycleKind === "backfill").length,
    `backfill tickets before=${tk.filter((x) => x.lifecycleKind === "backfill").length} after=${tk2.filter((x) => x.lifecycleKind === "backfill").length} fri11=${JSON.stringify(await h.appt("fri-1100"))}`);
  await h.click("Clear saved tickets"); await sleep(500);
  check("O5 clear resets tickets+board seed", (await h.tickets()).length === 0 && (await h.appt("fri-1100")).patient === "Sam Rivera"
    && (await h.store()).reminders.filter((r) => r.status === "pending").length === 3);
  await h.ctx.close();
}

/* ===== P. Sync: panel=inbox=search=CSV/JSON=timeline=activity ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Barrier Transport for Ruth Adler");
  await h.label("Report Tom Becker running 25 minutes late");
  await h.label("Cancel appointment from reminder for Grace Liu");
  const tk = await h.tickets();
  const late = tk.find((x) => x.lifecycleKind === "late");
  await h.click("Open ticket"); await sleep(400);
  const panelText = await h.text();
  check("P0 ticket panel lifecycle row = ticket fields", /Appointment lifecycle \(simulated\)/.test(panelText)
    && panelText.includes(late.lifecycleState) && /25 minutes late/.test(panelText));
  await h.scrollLc();
  await h.label("See Tom Becker anyway staff override").catch(() => {});
  // search barrier word + late words + backfill
  for (const q of ["Transport", "backfill", "late 25"]) {
    await h.page.getByLabel(/Search tickets/).first().fill(q); await sleep(400);
    const t = await h.text();
    check(`P1 search "${q}" finds lifecycle ticket`, /Lifecycle \(/.test(t));
  }
  await h.page.getByLabel(/Search tickets/).first().fill(""); await sleep(300);
  const csv = await h.page.evaluate(() => window.__pipExportCsv());
  const json = JSON.parse(await h.page.evaluate(() => window.__pipExportJson()));
  check("P2 CSV lifecycle cols+barrier+lateMinutes values",
    /Lifecycle,Appointment,Lifecycle state,Barrier,Late minutes/.test(csv) && /Transport/.test(csv) && /,25(\r?\n|,)/.test(csv));
  check("P3 JSON lifecycle keys incl nulls + values",
    json.some((x) => x.barrier === "Transport") && json.some((x) => x.lateMinutes === 25)
    && json.every((x) => "lifecycleKind" in x && "appointmentLabel" in x));
  for (const [label, ext] of [["CSV", ".csv"], ["JSON", ".json"]]) {
    const btn = h.page.getByRole("button", { name: new RegExp("Download " + label) }).first();
    const [dl] = await Promise.all([h.page.waitForEvent("download", { timeout: 8000 }).catch(() => null), btn.click()]);
    let content = "";
    if (dl) { const p = await dl.path(); if (p) content = fs.readFileSync(p, "utf8"); }
    check(`P4 ${label} real download contains lifecycle`, !!dl && dl.suggestedFilename().endsWith(ext)
      && /backfill|Transport/.test(content), dl?.suggestedFilename() || "none");
  }
  const t = await h.text();
  check("P5 inbox lifecycle line present", /Lifecycle \(no-show\)|Lifecycle \(backfill\)|Lifecycle \(late\)/.test(t));
  check("P6 timeline events on tickets", tk.some((x) => (x.timeline || []).some((e) => e.type === "no-show-followup"))
    && tk.some((x) => (x.timeline || []).some((e) => e.type === "backfill-offered")));
  check("P7 ids unique mixed lifecycle", new Set(tk.map((x) => x.id)).size === tk.length, `${tk.length} tickets`);
  const act = await h.page.evaluate(() => document.querySelector(".activity-stack")?.innerText || "");
  check("P8 activity cards do not claim a call for lifecycle-only tickets", !/Call Answered/.test(act), act.replace(/\n/g, " | ").slice(0, 200));
  await h.ctx.close();
}

/* ===== Q. Persistence + two-tab ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.page.getByLabel("Waitlist name, synthetic").fill("Persist Person");
  await h.click("Join waitlist (simulated)");
  const before = (await h.tickets()).length;
  await h.page.reload({ waitUntil: "domcontentloaded" }); await sleep(900);
  check("Q1 persistence reload waitlist+tickets", /Persist Person/.test(await h.lcText()) && (await h.tickets()).length === before);
  const page2 = await h.ctx.newPage();
  await page2.route("**/*", (r) => r.request().url().startsWith(BASE) ? r.continue() : r.abort());
  await page2.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await sleep(900);
  await page2.getByLabel("Mark Grace Liu Friday at 9:30 a.m. cancelled simulated").first().click(); await sleep(800);
  const lc1 = await h.lcText();
  check("Q2 two-tab board sync (Grace freed + offer in tab1)", /Offer pending \(simulated\): Friday at 9:30/.test(lc1));
  await page2.close();
  await h.ctx.close();
}

/* ===== R. Stale reminder counted pending? + overflow ===== */
{
  const h = await freshPage(); await h.scrollLc();
  await h.label("Mark Sam Rivera Friday at 11:00 a.m. cancelled simulated");
  const lc = await h.lcText();
  const sum = lc.match(/(\d+) reminders? pending/);
  check("R1 stale reminder not counted as pending in summary", !!sum && sum[1] === "2",
    `summary reminders pending=${sum?.[1]} (Nadia+Grace actionable, Sam stale)`);
  check("R2 stale row words, no buttons", /appointment already changed — no action needed/.test(lc)
    && (await h.page.getByLabel("Confirm reminder for Sam Rivera").count()) === 0);
  for (const w of [390, 834, 1440]) {
    await h.page.setViewportSize({ width: w, height: 900 }); await sleep(450);
    const ov = await h.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`R3 ${w}px zero overflow`, ov <= 0, `overflow=${ov}`);
  }
  await h.ctx.close();
}

check("Z1 zero app console errors (all contexts)", consoleErrors.length === 0, consoleErrors.slice(0, 5).join(" | "));
await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
